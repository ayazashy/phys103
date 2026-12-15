#!/usr/bin/env python3
"""Head-to-head 3-page benchmark: PyMuPDF vs. RapidOCR (CPU) vs. Unlimited-OCR 2 (Infinity OCR)."""

import importlib
import json
import re
import time
from pathlib import Path

import pymupdf
import pymupdf4llm
from rapidocr_onnxruntime import RapidOCR

from config import (
    ARCHIVE_DIR,
    MANIFEST_PATH,
    PAGES_DIR,
    PARSED_DIR,
    PIPELINE_DIR,
    atomic_write_json,
    atomic_write_text,
    load_json,
)

ocr_mod = importlib.import_module("02_ocr")
post_mod = importlib.import_module("03_postprocess")

BENCH_PAGES = [
    {
        "exam_id": "mid1_40-2",
        "page": 2,
        "label": "Digital PDF (broken vector fonts + yellow highlights + Q8 option diagrams)",
    },
    {
        "exam_id": "mid2_47-2-mid2-103",
        "page": 2,
        "label": "Smartphone Photo Scan (boxed table + handwritten ink + diagrams)",
    },
    {
        "exam_id": "final_answer-past-final",
        "page": 1,
        "label": "Digital Boxed Table (5 options a-e + red-text keys + equations + diagrams)",
    },
]


def inspect_native_pdf(pdf_path: Path, page_1idx: int) -> dict:
    """Run Tool A: PyMuPDF native text, drawings/color metadata, and pymupdf4llm markdown."""
    t0 = time.time()
    doc = pymupdf.open(pdf_path)
    try:
        page = doc[page_1idx - 1]
        plain_text = page.get_text("text") or ""
        text_dict = page.get_text("dict") or {}
        drawings = page.get_drawings() or []
        images = page.get_images(full=False)

        # Detect colored text spans (e.g. red answer text) and yellow highlight fills
        red_spans = []
        for blk in text_dict.get("blocks", []):
            for line in blk.get("lines", []):
                for sp in line.get("spans", []):
                    c = sp.get("color", 0)
                    r = (c >> 16) & 0xFF
                    g = (c >> 8) & 0xFF
                    b = c & 0xFF
                    if r >= 160 and g <= 80 and b <= 80 and sp.get("text", "").strip():
                        red_spans.append(sp["text"].strip())

        yellow_rects = 0
        for d in drawings:
            fill = d.get("fill")
            if fill and len(fill) == 3:
                rf, gf, bf = fill
                if rf >= 0.8 and gf >= 0.7 and bf <= 0.4:
                    yellow_rects += 1
        annot_highlights = sum(1 for a in (page.annots() or []) if a.type[0] == 8)
    finally:
        doc.close()

    md_text = pymupdf4llm.to_markdown(str(pdf_path), pages=[page_1idx - 1])
    elapsed = round(time.time() - t0, 3)

    return {
        "seconds": elapsed,
        "plain_chars": len(plain_text.strip()),
        "md_chars": len(md_text.strip()),
        "embedded_images": len(images),
        "yellow_drawings": yellow_rects,
        "annot_highlights": annot_highlights,
        "red_spans_count": len(red_spans),
        "red_spans_sample": red_spans[:10],
        "plain_text": plain_text,
        "md_text": md_text,
    }


def run_rapidocr(engine: RapidOCR, img_path: Path) -> dict:
    """Run Tool B: RapidOCR ONNX (PP-OCRv4) on rendered page image."""
    t0 = time.time()
    result, elapse_parts = engine(str(img_path))
    elapsed = round(time.time() - t0, 3)
    lines = []
    confs = []
    if result:
        for box, txt, score in result:
            lines.append(txt)
            confs.append(float(score))
    joined = "\n".join(lines)
    return {
        "seconds": elapsed,
        "boxes": len(lines),
        "avg_conf": round(sum(confs) / len(confs), 3) if confs else 0.0,
        "chars": len(joined),
        "text": joined,
    }


def run_infinity_ocr(img_path: Path, doc_tag: str, crop_mode: str, uocr) -> dict:
    """Run Tool C: Baidu Unlimited-OCR 2 via live HF Space API."""
    t0 = time.time()
    try:
        res = ocr_mod.call_hf_space(doc_tag, [img_path], crop_mode=crop_mode, max_page_tokens=10000, timeout=300)
        raw = ocr_mod.ensure_page_markers(res.get("raw", ""), 1)
        md = uocr.convert(raw)
        blocks = uocr._parse_blocks(raw, page_base=1)
        fig_blocks = [b for b in blocks if uocr._base_type(b["label"]) in post_mod.IMAGE_LABELS and b.get("bbox")]
        table_blocks = [b for b in blocks if uocr._base_type(b["label"]) == "table"]
        eq_blocks = [b for b in blocks if uocr._base_type(b["label"]) == "equation"]
        return {
            "ok": True,
            "crop_mode": crop_mode,
            "seconds": round(time.time() - t0, 2),
            "api_elapsed": res.get("elapsed"),
            "tokens": res.get("tokens"),
            "finish_reason": res.get("finish_reason"),
            "blocks": len(blocks),
            "figure_bboxes": [b["bbox"] for b in fig_blocks],
            "table_blocks": len(table_blocks),
            "equation_blocks": len(eq_blocks),
            "raw": raw,
            "md": md,
        }
    except Exception as exc:
        return {
            "ok": False,
            "crop_mode": crop_mode,
            "seconds": round(time.time() - t0, 2),
            "error": str(exc)[:500],
        }


def snippet_around(text: str, needle: str, width: int = 380) -> str:
    idx = text.lower().find(needle.lower())
    if idx < 0:
        return text[:width].replace("\n", " / ")
    start = max(0, idx - 30)
    return text[start : start + width]


def main() -> None:
    manifest = load_json(MANIFEST_PATH)
    by_id = {e["exam_id"]: e for e in manifest["exams"]}
    rapid_engine = RapidOCR()
    uocr = post_mod.load_uocr_processor()

    results = []
    for item in BENCH_PAGES:
        eid = item["exam_id"]
        pg = item["page"]
        entry = by_id[eid]
        pdf_path = ARCHIVE_DIR.parent.parent / entry["rel_path"]
        img_path = PAGES_DIR / eid / f"page_{pg:04d}.jpg"

        print(f"\n=== Benchmarking {eid} p.{pg} ({item['label']}) ===", flush=True)
        native = inspect_native_pdf(pdf_path, pg)
        print(f"  [PyMuPDF]   {native['seconds']}s | chars={native['plain_chars']} | imgs={native['embedded_images']} | yellow={native['yellow_drawings']} | red_spans={native['red_spans_count']}")

        rapid = run_rapidocr(rapid_engine, img_path)
        print(f"  [RapidOCR]  {rapid['seconds']}s | boxes={rapid['boxes']} | avg_conf={rapid['avg_conf']} | chars={rapid['chars']}")

        uocr_gundam = run_infinity_ocr(img_path, f"bench_{eid}_p{pg}_gundam", "gundam", uocr)
        if uocr_gundam["ok"]:
            print(f"  [UOCR-gund] {uocr_gundam['seconds']}s | tok={uocr_gundam['tokens']} | figs={len(uocr_gundam['figure_bboxes'])} | tables={uocr_gundam['table_blocks']} | eqs={uocr_gundam['equation_blocks']}")
        else:
            print(f"  [UOCR-gund] FAILED ({uocr_gundam['seconds']}s): {uocr_gundam['error']}")

        uocr_base = None
        if eid == "mid1_40-2" and uocr_gundam["ok"]:
            uocr_base = run_infinity_ocr(img_path, f"bench_{eid}_p{pg}_base", "base", uocr)
            if uocr_base["ok"]:
                print(f"  [UOCR-base] {uocr_base['seconds']}s | tok={uocr_base['tokens']} | figs={len(uocr_base['figure_bboxes'])}")
            else:
                print(f"  [UOCR-base] FAILED ({uocr_base['seconds']}s): {uocr_base['error']}")

        results.append({
            **item,
            "native_pdf": native,
            "rapidocr": rapid,
            "uocr_gundam": uocr_gundam,
            "uocr_base": uocr_base,
        })

    out_json = PARSED_DIR / "benchmark_results.json"
    atomic_write_json(out_json, {"pages": results})
    print(f"\nSaved full benchmark JSON -> {out_json}")

    # Build concise Markdown report
    lines = [
        "# PHYS 103 OCR Benchmark Report: Traditional Tools vs. Infinity OCR (Unlimited-OCR 2)",
        "",
        "| Page | Case | PyMuPDF (Native) | RapidOCR (CPU ONNX) | Unlimited-OCR 2 (`gundam`) |",
        "|---|---|---|---|---|",
    ]
    for r in results:
        n = r["native_pdf"]
        rp = r["rapidocr"]
        uo = r["uocr_gundam"]
        uo_col = (
            f"{uo['seconds']}s, {uo['tokens']} tok, {len(uo['figure_bboxes'])} figs"
            if uo["ok"]
            else f"ERR: {uo['error'][:60]}"
        )
        lines.append(
            f"| `{r['exam_id']}` p.{r['page']} | {r['label']} | {n['seconds']}s ({n['plain_chars']} chars, {n['embedded_images']} imgs) | {rp['seconds']}s ({rp['boxes']} boxes, conf {rp['avg_conf']}) | {uo_col} |"
        )

    lines.extend(["", "## Side-by-Side Excerpts", ""])
    for r in results:
        lines.append(f"### `{r['exam_id']}` p.{r['page']} — {r['label']}")
        lines.append("")
        lines.append("**PyMuPDF Native (`get_text`):**")
        lines.append("```text")
        lines.append(r["native_pdf"]["plain_text"][:700].strip() or "<0 characters - pure scan>")
        lines.append("```")
        lines.append("")
        lines.append("**RapidOCR (CPU PP-OCRv4):**")
        lines.append("```text")
        lines.append(r["rapidocr"]["text"][:700].strip())
        lines.append("```")
        lines.append("")
        lines.append("**Unlimited-OCR 2 (`gundam`):**")
        lines.append("```markdown")
        lines.append((r["uocr_gundam"].get("md") or r["uocr_gundam"].get("error", ""))[:1100].strip())
        lines.append("```")
        lines.append("")

    report_path = PIPELINE_DIR / "BENCHMARK_REPORT.md"
    atomic_write_text(report_path, "\n".join(lines))
    print(f"Saved Markdown report -> {report_path}")


if __name__ == "__main__":
    main()
