#!/usr/bin/env python3
"""Stage 4: Run zero-hallucination validation gates, cluster repeats, and emit review reports."""

import argparse
import json
import re
import subprocess
from collections import defaultdict

from config import (
    MANIFEST_PATH,
    PARSED_DIR,
    REPO_ROOT,
    REVIEW_QUEUE_PATH,
    REVIEW_REPORT_PATH,
    VERIFIED_PATH,
    atomic_write_json,
    atomic_write_text,
    load_json,
    select_manifest_entries,
    term_sort_key,
)

STRAY_TOKEN_RE = re.compile(r"<\s*/?\s*(?:BLOCK|FORK|PAGE|LEVEL)\b[^>]*>|<\s*/?\s*MERGE\s*>", re.I)
GARBLED_SYM_RE = re.compile(r"###|/⃗|#⃗|ǀ|\ufffd|\(cid:|[\x00-\x08]|(?:^|\s)\.\s*=\s*\[")
STEM_OPT_BLEED_RE = re.compile(r"\bA\)\s+.*?\bB\)\s+", re.S)
DIAGRAM_CUE_RE = re.compile(r"\b(?:figure|fig\.?|as shown|graph|diagram|illustrated)\b", re.I)
DISPLAY_MATH_RE = re.compile(r"\$\$([^$]+)\$\$", re.S)
INLINE_MATH_RE = re.compile(r"(?<!\$)\$(?!\$)([^$\n]+)(?<!\$)\$(?!\$)")
OPT_BLEED_RE = re.compile(r"(?:\b(?:what is|find the|calculate the|determine the|how many|how much|how far)\b|\b\d{1,2}\s*[\)\.\-]\s*[A-Z]|(?<!\()\b[A-E]\)\s)", re.I)

TRUSTED_KEY_SOURCES = {
    "official_key_pdf",
    "official_key_verified",
    "highlight_yellow",
    "red_text",
    "yellow_highlight",
    "red_box",
    "red_circle",
    "page1_key_table",
    "red_underline",
    "verified_solution",
}


def check_katex_batch(items: list[dict]) -> dict[str, str]:
    """Validate all math spans in one Node KaTeX batch call."""
    if not items:
        return {}
    proc = subprocess.run(
        ["node", str(REPO_ROOT / "pipeline" / "check_katex.mjs")],
        input=json.dumps(items, ensure_ascii=False),
        capture_output=True,
        text=True,
        encoding="utf-8",
        cwd=str(REPO_ROOT),
    )
    if proc.returncode != 0:
        raise RuntimeError(f"check_katex.mjs failed: {proc.stderr}")
    res = json.loads(proc.stdout)
    return {err["id"]: f"{err['expr']} -> {err['message']}" for err in res.get("errors", [])}


def extract_math_spans(q: dict) -> tuple[list[dict], list[str]]:
    spans = []
    errors = []
    fields = [("stem", q.get("stem", ""))]
    for opt in q.get("options", []):
        fields.append((f"opt_{opt['key']}", opt.get("text", "")))

    for fname, text in fields:
        if not text:
            continue
        clean = text.replace("\\$", "")
        without_display = DISPLAY_MATH_RE.sub("", clean)
        if without_display.count("$") % 2 != 0:
            errors.append(f"unbalanced_dollar:{fname}")
            continue
        for idx, m in enumerate(DISPLAY_MATH_RE.finditer(clean)):
            spans.append({"id": f"{q['id']}:{fname}:d{idx}", "expr": m.group(1).strip(), "displayMode": True})
        for idx, m in enumerate(INLINE_MATH_RE.finditer(without_display)):
            spans.append({"id": f"{q['id']}:{fname}:i{idx}", "expr": m.group(1).strip(), "displayMode": False})
    return spans, errors


def normalize_fingerprint(stem: str) -> str:
    txt = re.sub(r"\d+(?:\.\d+)?", "#", stem.lower())
    txt = re.sub(r"[^a-z#]+", " ", txt).strip()
    return txt[:180]


def validate(manifest: dict, selected: list[dict]) -> None:
    all_questions: list[dict] = []
    processed_exams: set[str] = set()
    track_b_queued: list[dict] = []

    for entry in selected:
        if entry.get("is_answer_key"):
            continue
        qfile = PARSED_DIR / f"{entry['exam_id']}.questions.json"
        if not qfile.exists():
            track_b_queued.append(entry)
            continue
        processed_exams.add(entry["exam_id"])
        data = load_json(qfile, {})
        all_questions.extend(data.get("questions", []))

    katex_inputs: list[dict] = []
    pre_reasons: dict[str, list[str]] = defaultdict(list)

    for q in all_questions:
        qid = q["id"]
        stem = q.get("stem", "").strip()
        if len(stem) < 18 or len(stem) > 1400:
            pre_reasons[qid].append(f"stem_length_out_of_bounds:{len(stem)}")
        if re.match(r"^(?:[,\.;:]|(?:and|or|but|where|when|which|that|to|of|is|are|was|were|with|from|by|for|then|so)\b)", stem):
            pre_reasons[qid].append("stem_truncated_start")
        if STRAY_TOKEN_RE.search(stem) or any(STRAY_TOKEN_RE.search(o.get("text", "")) for o in q.get("options", [])):
            pre_reasons[qid].append("stray_ocr_token")
        if STEM_OPT_BLEED_RE.search(stem):
            pre_reasons[qid].append("stem_has_options_bleed")
        if GARBLED_SYM_RE.search(stem) or any(GARBLED_SYM_RE.search(o.get("text", "")) for o in q.get("options", [])):
            pre_reasons[qid].append("garbled_math_needs_uocr")
        if "undefined" in stem.lower() or "nan" in stem.lower().split():
            pre_reasons[qid].append("undefined_or_nan_text")
        if q.get("hasGarbledMath"):
            pre_reasons[qid].append("garbled_math_needs_uocr")
        if q.get("duplicateQNumber"):
            pre_reasons[qid].append("duplicate_question_number")

        if q.get("kind") == "mcq":
            opts = q.get("options", [])
            if len(opts) not in (4, 5):
                pre_reasons[qid].append(f"invalid_option_count:{len(opts)}")
            opt_keys = [o["key"] for o in opts]
            if len(opt_keys) != len(set(opt_keys)):
                pre_reasons[qid].append("duplicate_option_keys")
            non_empty_texts = [o.get("text", "").strip().lower() for o in opts if o.get("text", "").strip()]
            if len(non_empty_texts) != len(set(non_empty_texts)) and not q.get("allowDuplicateOptionText"):
                pre_reasons[qid].append("duplicate_option_text")
            for o in opts:
                otxt = o.get("text", "").strip()
                if not otxt and not o.get("figure"):
                    pre_reasons[qid].append(f"empty_option:{o['key']}")
                if len(otxt) > 150 or OPT_BLEED_RE.search(otxt):
                    pre_reasons[qid].append(f"option_bleed:{o['key']}")
            valid_keys = set(opt_keys)
            if q.get("answerSource") not in TRUSTED_KEY_SOURCES or q.get("correctOption") not in valid_keys:
                pre_reasons[qid].append(f"unverified_answer_key:{q.get('answerSource')}")
        else:
            pre_reasons[qid].append("written_question_needs_key")

        # Diagram integrity check
        combined_txt = stem + " " + " ".join(o.get("text", "") for o in q.get("options", []))
        has_fig = bool(q.get("stemFigures")) or any(o.get("figure") for o in q.get("options", []))
        if DIAGRAM_CUE_RE.search(combined_txt) and not has_fig and not q.get("noDiagramInPdf"):
            pre_reasons[qid].append("missing_referenced_diagram")

        spans, delim_errs = extract_math_spans(q)
        pre_reasons[qid].extend(delim_errs)
        katex_inputs.extend(spans)

    katex_errs = check_katex_batch(katex_inputs)
    for span_id, msg in katex_errs.items():
        qid = span_id.split(":", 1)[0]
        pre_reasons[qid].append(f"katex_error:{msg}")

    verified: list[dict] = []
    quarantined: list[dict] = []
    fp_groups: dict[str, list[dict]] = defaultdict(list)

    for q in all_questions:
        reasons = pre_reasons.get(q["id"], [])
        if reasons:
            quarantined.append({**q, "quarantineReasons": sorted(set(reasons))})
        else:
            verified.append(q)
            fp_groups[normalize_fingerprint(q["stem"])].append(q)

    # Order verified, quarantined, and queued exams most recent first
    verified.sort(key=lambda q: (term_sort_key(q.get("term", ""), q["examId"]), q["qNumber"], q["id"]))
    quarantined.sort(key=lambda q: (term_sort_key(q.get("term", ""), q["examId"]), q["qNumber"], q["id"]))
    track_b_queued.sort(key=lambda e: term_sort_key(e.get("term", ""), e["exam_id"]))

    # Populate cross-exam repeat counts on verified questions
    for q in verified:
        group = fp_groups[normalize_fingerprint(q["stem"])]
        q["repeatCount"] = len(group)
        q["occurrences"] = [{"examId": g["examId"], "term": g["term"], "qNumber": g["qNumber"]} for g in group]

    atomic_write_json(VERIFIED_PATH, {"count": len(verified), "questions": verified})
    atomic_write_json(REVIEW_QUEUE_PATH, {"count": len(quarantined), "questions": quarantined})

    # Per-exam & per-chapter summary
    by_exam = defaultdict(int)
    exam_terms: dict[str, str] = {}
    by_ch = defaultdict(int)
    for q in verified:
        by_exam[q["examId"]] += 1
        exam_terms[q["examId"]] = q.get("term", "")
        by_ch[q["chapterId"]] += 1

    lines = [
        "# PHYS 103 Pipeline Review Report",
        "",
        f"- **Archive Total PDFs:** {manifest.get('total_pdfs')} ({manifest.get('total_pages')} pages)",
        f"- **Exams Processed:** {len(processed_exams)}",
        f"- **Total Parsed Questions:** {len(all_questions)}",
        f"- **Verified & Publishable:** {len(verified)}",
        f"- **Quarantined (Review Queue):** {len(quarantined)}",
        f"- **Track B — Unprocessed Scans:** {len(track_b_queued)} PDFs ({sum(e['page_count'] for e in track_b_queued)} pages)",
        "",
        "## Verified Questions by Exam (Recent First)",
        "",
    ]
    for eid, cnt in sorted(by_exam.items(), key=lambda kv: term_sort_key(exam_terms.get(kv[0], ""), kv[0])):
        lines.append(f"- `{eid}`: {cnt} verified")

    lines.extend(["", "## Verified Questions by Chapter", ""])
    for ch in [f"ch{i}" for i in range(1, 12)]:
        lines.append(f"- `{ch}`: {by_ch[ch]}")

    lines.extend(["", "## Quarantine Breakdown", ""])
    reason_counts: dict[str, int] = defaultdict(int)
    for item in quarantined:
        for r in item["quarantineReasons"]:
            reason_counts[r.split(":", 1)[0]] += 1
    for r, cnt in sorted(reason_counts.items(), key=lambda kv: (-kv[1], kv[0])):
        lines.append(f"- `{r}`: {cnt}")

    audit_data = load_json(REPO_ROOT / "pipeline" / "track_b_audit.json", {})
    audit_by_id = {x["examId"]: x for x in audit_data.get("items", [])}

    lines.extend(["", "## Track B — Excluded / Unkeyed Scans", ""])
    for e in track_b_queued:
        aud = audit_by_id.get(e["exam_id"])
        status_note = f" — **{aud['keyStatus']}**: {aud['evidence']}" if aud else ""
        lines.append(f"- `{e['exam_id']}` ({e['page_count']}p — `{e['filename']}`){status_note}")

    lines.extend(["", "## Quarantined Digital Items", ""])
    for item in quarantined[:250]:
        lines.append(f"- **{item['id']}** (p.{item.get('sourcePage')}): `{', '.join(item['quarantineReasons'])}`")

    atomic_write_text(REVIEW_REPORT_PATH, "\n".join(lines) + "\n")
    print(f"[validate] total={len(all_questions)} | verified={len(verified)} | quarantined={len(quarantined)} | track_b_queued={len(track_b_queued)} PDFs")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pilot", action="store_true", help="Validate pilot exams")
    ap.add_argument("--all", action="store_true", help="Validate all archive exams")
    ap.add_argument("--id", action="append", dest="ids", help="Validate specific exam_id")
    args = ap.parse_args()

    manifest = load_json(MANIFEST_PATH)
    if not manifest:
        raise SystemExit("manifest.json missing. Run 01_render.py first.")
    selected = select_manifest_entries(manifest, pilot=args.pilot, all_docs=args.all, ids=args.ids)
    validate(manifest, selected)


if __name__ == "__main__":
    main()
