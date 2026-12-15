#!/usr/bin/env python3
"""Stage 1: Resumable Unlimited-OCR 2 batch runner (Colab T4, SGLang, or HF Space)."""

import argparse
import base64
import json
import os
import re
import sys
import time
from pathlib import Path

import requests

from config import (
    MANIFEST_PATH,
    PAGES_DIR,
    RAW_CHUNKS_DIR,
    RAW_DIR,
    STATE_PATH,
    UOCR_DIR,
    atomic_write_json,
    atomic_write_text,
    load_json,
    select_manifest_entries,
)

HF_SPACE_URL = "https://baidu-unlimited-ocr-2.hf.space"
RE_SGLANG_COUNTS = re.compile(
    r"total of\s+(\d+)\s+tokens:\s*(\d+)\s+tokens from the input messages"
    r"\s*and\s*(\d+)\s+tokens for the completion",
    re.I,
)


def list_rendered_pages(exam_id: str) -> list[Path]:
    page_dir = PAGES_DIR / exam_id
    if not page_dir.is_dir():
        raise SystemExit(f"Rendered pages missing for {exam_id}. Run 01_render.py first.")
    files = sorted(
        (p for p in page_dir.iterdir() if re.match(r"page_\d+\.(jpg|jpeg|png)$", p.name, re.I)),
        key=lambda p: int(re.search(r"page_(\d+)", p.name).group(1)),
    )
    if not files:
        raise SystemExit(f"No page_*.jpg files found in {page_dir}")
    return files


def encode_b64(path: Path, with_data_uri: bool = False) -> str:
    raw = path.read_bytes()
    b64 = base64.b64encode(raw).decode("utf-8")
    if with_data_uri:
        mime = "image/png" if path.suffix.lower() == ".png" else "image/jpeg"
        return f"data:{mime};base64,{b64}"
    return b64


def ensure_page_markers(raw_text: str, expected_pages: int) -> str:
    """Normalize chunk output so single-page outputs without <PAGE> do not shift page indices."""
    txt = (raw_text or "").strip()
    if not txt:
        return "<PAGE>" * expected_pages
    count = txt.count("<PAGE>")
    if count == 0 and expected_pages == 1:
        return "<PAGE>" + txt
    if not txt.startswith("<PAGE>"):
        idx = txt.find("<PAGE>")
        if idx > 0:
            # Drop model chatter before first <PAGE>
            txt = txt[idx:]
    return txt


def check_colab_health(base_url: str, timeout: int = 15) -> dict:
    url = base_url.rstrip("/") + "/health"
    try:
        r = requests.get(url, timeout=timeout)
        r.raise_for_status()
        data = r.json()
        if not data.get("ok"):
            raise RuntimeError(f"Unhealthy response: {data}")
        return data
    except Exception as exc:
        raise SystemExit(
            f"Colab OCR server unreachable at {url}: {exc}\n"
            "Ensure scripts/colab.ipynb Cells 1-3 are running and pass the printed PUBLIC_OCR_URL."
        )


def call_colab(base_url: str, doc_id: str, pages: list[Path], crop_mode: str, max_page_tokens: int, timeout: int) -> dict:
    crop_val = {"gundam": True, "base": False, "auto": None}[crop_mode]
    payload = {
        "doc_id": doc_id,
        "pages_b64": [encode_b64(p, with_data_uri=False) for p in pages],
        "crop_mode": crop_val,
        "max_page_tokens": max_page_tokens,
        "prompt": "",
    }
    base = base_url.rstrip("/")

    # Submit async job (retries only on submit failure, never re-submits once accepted)
    submit_resp = run_with_retries(
        lambda: _post_json(f"{base}/v1/jobs", payload, timeout=60),
        retries=3,
    )
    job_id = submit_resp["job_id"]
    print(f"      job {job_id} queued -> polling", flush=True)

    t0 = time.time()
    next_log = 30.0
    transient_errs = 0
    while True:
        elapsed = time.time() - t0
        if elapsed > timeout:
            raise TimeoutError(f"Colab OCR job {job_id} timed out after {timeout}s")
        time.sleep(3.0)
        try:
            poll = requests.get(f"{base}/v1/jobs/{job_id}", timeout=30)
            if poll.status_code >= 500:
                raise RuntimeError(f"HTTP {poll.status_code}")
            poll.raise_for_status()
            data = poll.json()
            transient_errs = 0
        except Exception as exc:
            transient_errs += 1
            if transient_errs > 5:
                raise RuntimeError(f"Polling job {job_id} failed 5x: {exc}")
            continue

        status = data.get("status")
        if status == "done":
            return data["result"]
        if status == "error":
            raise RuntimeError(f"Remote OCR error: {data.get('error')}")
        if elapsed >= next_log:
            print(f"      ... {status} ({int(elapsed)}s)", flush=True)
            next_log += 30.0


def _post_json(url: str, payload: dict, timeout: int) -> dict:
    resp = requests.post(url, json=payload, timeout=timeout)
    if resp.status_code != 200:
        raise RuntimeError(f"HTTP {resp.status_code}: {resp.text[:500]}")
    return resp.json()


def call_sglang(base_url: str, doc_id: str, pages: list[Path], crop_mode: str, max_page_tokens: int, timeout: int) -> dict:
    sys.path.insert(0, str(UOCR_DIR))
    from sglang.srt.sampling.custom_logit_processor import DeepseekOCRNoRepeatNGramLogitProcessor

    processor = DeepseekOCRNoRepeatNGramLogitProcessor.to_str()
    content = [{"type": "image_url", "image_url": {"url": encode_b64(p, with_data_uri=True)}} for p in pages]
    content.append({"type": "text", "text": "<PAGE><image>" * len(pages) + "Multi page parsing."})
    max_model_len = 131072
    payload = {
        "model": "Unlimited-OCR-2",
        "messages": [{"role": "user", "content": content}],
        "max_tokens": min(max_page_tokens * len(pages), int(max_model_len * 0.4)),
        "temperature": 0.0,
        "skip_special_tokens": False,
        "images_config": {"crop_mode": crop_mode != "base"},
        "custom_logit_processor": processor,
        "custom_params": {"ngram_size": 35, "window_size": 1024 if len(pages) > 1 else 128},
    }
    endpoint = f"http://{base_url.replace('http://', '').replace('https://', '').rstrip('/')}/v1/chat/completions"
    if base_url.startswith("https://"):
        endpoint = base_url.rstrip("/") + "/v1/chat/completions"
    for attempt in range(2):
        t0 = time.time()
        resp = requests.post(endpoint, json=payload, timeout=timeout, headers={"Content-Type": "application/json"})
        if resp.status_code != 200:
            m = RE_SGLANG_COUNTS.search(resp.text[:1000])
            if m and attempt == 0:
                payload["max_tokens"] = max(1, max_model_len - int(m.group(2)) - 64)
                continue
            raise RuntimeError(f"HTTP {resp.status_code}: {resp.text[:500]}")
        data = resp.json()
        choice = data["choices"][0]
        return {
            "doc_id": doc_id,
            "raw": choice["message"].get("content") or "",
            "tokens": (data.get("usage") or {}).get("completion_tokens"),
            "finish_reason": choice.get("finish_reason"),
            "elapsed": round(time.time() - t0, 2),
        }
    raise RuntimeError(f"{doc_id}: SGLang refit exhausted")


def call_hf_space(doc_id: str, pages: list[Path], crop_mode: str, max_page_tokens: int, timeout: int) -> dict:
    headers = {}
    token = os.environ.get("HF_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    uploaded = []
    for p in pages:
        with open(p, "rb") as fp:
            r = requests.post(f"{HF_SPACE_URL}/gradio_api/upload", files={"files": (p.name, fp, "image/jpeg")}, headers=headers, timeout=60)
        r.raise_for_status()
        paths = r.json()
        uploaded.append({"path": paths[0], "orig_name": p.name, "mime_type": "image/jpeg", "meta": {"_type": "gradio.FileData"}})

    if len(uploaded) == 1:
        ep = "/gradio_api/call/parse_page"
        data = [uploaded[0], "", crop_mode, int(max_page_tokens)]
    else:
        ep = "/gradio_api/call/parse_document"
        data = [uploaded, "", crop_mode, int(max_page_tokens)]

    t0 = time.time()
    r = requests.post(f"{HF_SPACE_URL}{ep}", json={"data": data}, headers=headers, timeout=60)
    r.raise_for_status()
    event_id = r.json()["event_id"]

    stream = requests.get(f"{HF_SPACE_URL}{ep}/{event_id}", headers=headers, stream=True, timeout=timeout)
    stream.raise_for_status()
    last_payload = None
    cur_event = ""
    for line in stream.iter_lines(decode_unicode=True):
        if not line:
            continue
        if line.startswith("event:"):
            cur_event = line.split(":", 1)[1].strip()
        elif line.startswith("data:"):
            raw_json = line.split(":", 1)[1].strip()
            if cur_event == "error":
                raise RuntimeError(f"HF Space error: {raw_json}")
            try:
                parsed = json.loads(raw_json)
                if isinstance(parsed, list) and parsed and isinstance(parsed[0], dict):
                    last_payload = parsed[0]
            except Exception:
                pass
    if not last_payload or "raw" not in last_payload:
        raise RuntimeError("HF Space returned no final OCR payload")
    return {
        "doc_id": doc_id,
        "raw": last_payload["raw"],
        "tokens": last_payload.get("tokens"),
        "finish_reason": "length" if last_payload.get("truncated") else "stop",
        "elapsed": round(time.time() - t0, 2),
    }


def run_with_retries(fn, retries: int = 3) -> dict:
    delay = 3.0
    for attempt in range(1, retries + 1):
        try:
            return fn()
        except Exception as exc:
            if attempt == retries:
                raise
            print(f"    [retry {attempt}/{retries - 1}] {exc} — sleeping {delay:.0f}s", flush=True)
            time.sleep(delay)
            delay *= 2


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--backend", choices=["colab", "sglang", "hf-space"], default="colab")
    ap.add_argument("--url", default=os.environ.get("OCR_SERVER_URL", ""), help="Server URL for colab or sglang backend")
    ap.add_argument("--pilot", action="store_true", help="Run only pilot exams")
    ap.add_argument("--all", action="store_true", help="Run all archive exams")
    ap.add_argument("--id", action="append", dest="ids", help="Run specific exam_id (repeatable)")
    ap.add_argument("--chunk-size", type=int, default=1, help="Pages per OCR request (default: 1)")
    ap.add_argument("--crop-mode", choices=["gundam", "base", "auto"], default="gundam")
    ap.add_argument("--max-page-tokens", type=int, default=12000)
    ap.add_argument("--timeout", type=int, default=900)
    ap.add_argument("--force", action="store_true", help="Re-run even if already ocr_done")
    args = ap.parse_args()

    if args.backend in ("colab", "sglang") and not args.url:
        raise SystemExit(f"--url is required for --backend {args.backend}")

    manifest = load_json(MANIFEST_PATH)
    if not manifest:
        raise SystemExit("manifest.json missing. Run 01_render.py first.")
    selected = select_manifest_entries(manifest, pilot=args.pilot, all_docs=args.all, ids=args.ids)

    if args.backend == "colab":
        info = check_colab_health(args.url)
        print(f"[colab] Connected: {info.get('gpu')} | VRAM {info.get('vram_allocated_mb')}/{info.get('vram_total_mb')} MiB")

    state = load_json(STATE_PATH, {"exams": {}})
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    RAW_CHUNKS_DIR.mkdir(parents=True, exist_ok=True)

    skipped = 0
    processed = 0
    failed = 0

    for entry in selected:
        exam_id = entry["exam_id"]
        pages = list_rendered_pages(exam_id)
        if len(pages) != entry["page_count"]:
            raise SystemExit(f"{exam_id}: expected {entry['page_count']} pages, found {len(pages)}")

        raw_out = RAW_DIR / f"{exam_id}.txt"
        ex_state = state["exams"].get(exam_id, {})
        if (
            not args.force
            and ex_state.get("status") == "ocr_done"
            and raw_out.exists()
            and raw_out.read_text(encoding="utf-8").count("<PAGE>") >= len(pages)
        ):
            print(f"  [skip] {exam_id:<28} ({len(pages)}p already ocr_done)")
            skipped += 1
            continue

        chunks = [pages[i : i + args.chunk_size] for i in range(0, len(pages), args.chunk_size)]
        chunk_texts = []
        chunk_records = ex_state.get("chunks", {})
        exam_failed = False

        print(f"  [ocr]  {exam_id:<28} ({len(pages)}p in {len(chunks)} chunk(s), backend={args.backend})")
        for c_idx, c_pages in enumerate(chunks, 1):
            c_key = f"c{c_idx:02d}"
            c_file = RAW_CHUNKS_DIR / f"{exam_id}__{c_key}.txt"
            c_meta = chunk_records.get(c_key, {})

            if not args.force and c_meta.get("status") == "ocr_done" and c_file.exists():
                chunk_texts.append(c_file.read_text(encoding="utf-8"))
                print(f"    chunk {c_idx}/{len(chunks)} cached")
                continue

            chunk_records[c_key] = {"status": "running", "pages": [p.name for p in c_pages]}
            state["exams"][exam_id] = {"status": "running", "chunks": chunk_records}
            atomic_write_json(STATE_PATH, state)

            try:
                if args.backend == "colab":
                    res = call_colab(args.url, f"{exam_id}__{c_key}", c_pages, args.crop_mode, args.max_page_tokens, args.timeout)
                elif args.backend == "sglang":
                    res = run_with_retries(
                        lambda: call_sglang(args.url, f"{exam_id}__{c_key}", c_pages, args.crop_mode, args.max_page_tokens, args.timeout)
                    )
                else:
                    res = run_with_retries(
                        lambda: call_hf_space(f"{exam_id}__{c_key}", c_pages, args.crop_mode, args.max_page_tokens, args.timeout)
                    )

                norm_raw = ensure_page_markers(res.get("raw", ""), len(c_pages))
                atomic_write_text(c_file, norm_raw)
                chunk_texts.append(norm_raw)
                chunk_records[c_key] = {
                    "status": "ocr_done",
                    "pages": [p.name for p in c_pages],
                    "tokens": res.get("tokens"),
                    "finish_reason": res.get("finish_reason"),
                    "elapsed": res.get("elapsed"),
                    "page_markers": norm_raw.count("<PAGE>"),
                }
                state["exams"][exam_id] = {"status": "running", "chunks": chunk_records}
                atomic_write_json(STATE_PATH, state)
                print(
                    f"    chunk {c_idx}/{len(chunks)} OK ({res.get('elapsed')}s, "
                    f"tok={res.get('tokens')}, finish={res.get('finish_reason')}, <PAGE>={norm_raw.count('<PAGE>')})"
                )
            except Exception as exc:
                chunk_records[c_key] = {"status": "failed", "error": str(exc)[:400]}
                state["exams"][exam_id] = {"status": "failed", "chunks": chunk_records}
                atomic_write_json(STATE_PATH, state)
                print(f"    chunk {c_idx}/{len(chunks)} FAILED: {exc}")
                exam_failed = True
                failed += 1
                break

        if not exam_failed:
            combined = "\n".join(chunk_texts)
            atomic_write_text(raw_out, combined)
            marker_cnt = combined.count("<PAGE>")
            state["exams"][exam_id] = {
                "status": "ocr_done",
                "backend": args.backend,
                "pages": len(pages),
                "page_markers": marker_cnt,
                "chunks": chunk_records,
            }
            atomic_write_json(STATE_PATH, state)
            if marker_cnt != len(pages):
                print(f"    [WARN] {exam_id}: <PAGE> markers ({marker_cnt}) != page_count ({len(pages)})")
            processed += 1

    print(f"[ocr] Summary: processed={processed}, skipped={skipped}, failed={failed}")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
