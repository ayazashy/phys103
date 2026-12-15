#!/usr/bin/env python3
"""Stage 3b: Collect verified visual agent transcriptions/repairs, crop figures, and update parsed JSONs."""

import importlib.util
import json
import sys
from pathlib import Path

from config import (
    FIGURES_DIR,
    MANIFEST_PATH,
    PAGES_DIR,
    PARSED_DIR,
    PIPELINE_DIR,
    atomic_write_json,
    load_json,
)


def _load_mod(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, str(path))
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load module {path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# All research agent conversation IDs paired with their role tags.
AUDIT_AGENT_IDS = [
    ("audit_1", "a3f2d5e4-a5db-4195-8b82-4c41c050c82b"),
    ("audit_2", "24e5204b-afca-4050-bd35-2cdc7e2054f6"),
]

DATA_AGENT_IDS = [
    ("trackb_1", "42bd227f-c41f-4ba7-aa56-10658596c1be"),
    ("trackb_2", "f428f600-a5bd-4e9d-8871-e8d9bcceaf7a"),
    ("mid1_1", "63539908-c56e-45bd-8f50-0b7cdcbbb8f5"),
    ("mid1_2", "2514b068-279a-4d55-ac6a-1d2680b54994"),
    ("mid2", "de9507ab-a4e9-4c7b-8786-5c283841cb01"),
    ("final", "ce43dcd7-e243-49d9-9f95-843f68493564"),
    ("trackb_f1", "2734ca52-bc1d-4ca3-be05-aea337021311"),
    ("trackb_f2", "a9f92f49-cba7-411b-ba8a-7665ebe26f6e"),
    ("trackb_m3", "41fe244f-d7af-402e-b7c1-7c7c30fcccf1"),
    ("trackb_m4", "e7297ecf-2e75-4144-9dfb-5380e5628b0f"),
    ("trackb_36_1", "77670661-86f5-49c7-aed1-b92abf73ed1d"),
    ("repair_m1", "4384fdda-e323-4a74-a4fa-87c1d6c13901"),
    ("repair_m2", "6a438458-ee31-42e9-83a4-e10351240f56"),
    ("final_45_1", "06aaa0ed-a53d-437d-9879-2ebdcc9f280d"),
    ("final_46_1", "1d0f49a5-d1f6-4d8e-b35d-763cfb518263"),
    ("w1_47_2", "7fd6a098-9a6a-4f1d-aa49-68c1526b00b4"),
    ("w1_47_1_46_2", "85ee4fa5-075a-4112-839e-6781ef543e36"),
    ("w1_44_1", "a9f06831-015a-4923-9507-3da16e2abef2"),
    ("w2_43_42", "c97348af-25bd-43ad-b53b-2cc18215caf2"),
    ("w2_40_38", "ee50add6-435a-4c6e-8e4e-78408362af48"),
    ("w2_37", "26503577-1730-4b07-98dc-6621445a5b1b"),
    ("w3_36_34", "7dab7b03-2667-43c9-bd24-e45f15ad8e03"),
    ("w3_33_30", "932e987c-ac67-4b02-b61f-1dec8ddf8d59"),
]

# Track A items where an earlier parser attached figures belonging to neighboring merged questions.
EXPLICIT_STEM_FIGURE_OVERRIDES: dict[str, list[str]] = {
    "mid1_42-2_q14": [],
    "mid1_44-1_q8": [],
    "mid1_44-3_q8": [],
    "mid1_44-3_q15": ["/figures/mid1_44-3/p5_1.webp"],
    "mid1_45-2_q7": [],
    "mid1_46-1_q7": [],
    "mid1_46-2_q7": [],
    "mid2_45-1_q10": ["/figures/mid2_45-1/p4_1.webp"],
    "mid2_45-2_q9": ["/figures/mid2_45-2/p3_1.webp"],
    "mid2_47-1_q11": [],
    "mid2_47-1_q13": [],
    "final_39-2_q5": [],
    "final_40-1_q19": [],
    "final_43-2_q9": [],
    "final_43-2_q16": ["/figures/final_43-2/p3_1.webp"],
    "final_45-1_q13": [],
}


def find_send_messages(obj) -> list[str]:
    out: list[str] = []
    if isinstance(obj, dict):
        if obj.get("name") == "send_message" and isinstance(obj.get("args"), dict) and "Message" in obj["args"]:
            out.append(obj["args"]["Message"])
        for v in obj.values():
            out.extend(find_send_messages(v))
    elif isinstance(obj, list):
        for item in obj:
            out.extend(find_send_messages(item))
    return out


def extract_agent_messages(agent_list: list[tuple[str, str]]) -> tuple[list[dict], list[str]]:
    brain_root = Path.home() / ".gemini" / "antigravity" / "brain"
    extracted: list[dict] = []
    missing_agents: list[str] = []
    for tag, cid in agent_list:
        tf_full = brain_root / cid / ".system_generated" / "logs" / "transcript_full.jsonl"
        tf = brain_root / cid / ".system_generated" / "logs" / "transcript.jsonl"
        src = tf_full if tf_full.exists() else tf
        if not src.exists():
            missing_agents.append(f"{tag}:{cid} (no transcript)")
            continue
        msgs: list[str] = []
        for line in src.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            msgs.extend(find_send_messages(json.loads(line)))
        if not msgs:
            missing_agents.append(f"{tag}:{cid} (no send_message)")
            continue
        # Use the last valid JSON send_message
        parsed_any = False
        for msg in reversed(msgs):
            txt = msg.strip()
            if "```json" in txt:
                txt = txt.split("```json", 1)[1].rsplit("```", 1)[0].strip()
            elif "```" in txt and txt.startswith("```"):
                txt = txt.split("\n", 1)[1].rsplit("```", 1)[0].strip()
            try:
                payload = json.loads(txt)
            except Exception as exc:
                continue
            if isinstance(payload, list):
                for item in payload:
                    if isinstance(item, dict):
                        item["_agent_tag"] = tag
                        extracted.append(item)
                parsed_any = True
                break
            elif isinstance(payload, dict):
                if isinstance(payload.get("exams"), list):
                    for item in payload["exams"]:
                        if isinstance(item, dict):
                            item["_agent_tag"] = tag
                            extracted.append(item)
                else:
                    payload["_agent_tag"] = tag
                    extracted.append(payload)
                parsed_any = True
                break
        if not parsed_any:
            missing_agents.append(f"{tag}:{cid} (unparseable payload)")
    return extracted, missing_agents


def crop_bboxes_for_question(
    postproc,
    exam_id: str,
    q: dict,
    existing_stem_figs: list[str],
    stats: dict,
) -> tuple[list[str], list[dict]]:
    qid = q["id"]
    q_page = int(q.get("page") or q.get("sourcePage") or 1)
    fig_page = int(q.get("figurePage") or q_page)
    qnum = int(q["qNumber"])

    bboxes = q.get("figure_bboxes") or []
    if qid in EXPLICIT_STEM_FIGURE_OVERRIDES:
        stem_figs = list(EXPLICIT_STEM_FIGURE_OVERRIDES[qid])
    elif q.get("dropExistingFigures") or (exam_id == "final_37-1" and bboxes):
        stem_figs = []
    elif q.get("keepExistingFigures") is not None:
        stem_figs = list(q["keepExistingFigures"])
    elif q.get("stemFigures"):
        stem_figs = [p for p in q["stemFigures"] if (FIGURES_DIR.parent / p.lstrip("/")).exists()]
    elif bboxes:
        stem_figs = []
    else:
        stem_figs = list(existing_stem_figs)

    if not stem_figs:
        for idx, bbox_item in enumerate(bboxes, 1):
            item_page = fig_page
            if isinstance(bbox_item, dict) and isinstance(bbox_item.get("bbox"), list):
                bbox = bbox_item["bbox"]
                if bbox_item.get("page"):
                    item_page = int(bbox_item["page"])
            else:
                bbox = bbox_item
            if not (isinstance(bbox, list) and len(bbox) == 4):
                continue
            src_img = PAGES_DIR / exam_id / f"page_{item_page:04d}.jpg"
            if not src_img.exists():
                print(f"[warn] Missing rendered page {src_img} for {qid}", file=sys.stderr)
                continue
            out_name = f"p{item_page}_q{qnum}_{idx}.webp"
            out_path = FIGURES_DIR / exam_id / out_name
            res = postproc.crop_figure(src_img, tuple(bbox), out_path, pad_px=8)
            if not res.get("ok") or res.get("is_blank"):
                print(f"[warn] Skipped blank/invalid stem crop {out_path}: {res}", file=sys.stderr)
                if out_path.exists():
                    out_path.unlink()
                continue
            rel = f"/figures/{exam_id}/{out_name}"
            if rel not in stem_figs:
                stem_figs.append(rel)
            stats["cropped"] += 1

    # Handle option figures (e.g. mid1_36-2 Q6, mid1_40-2 Q8)
    new_opts = []
    for o in q.get("options", []):
        o_clean = {k: v for k, v in o.items() if k != "figure_bbox"}
        fb = o.get("figure_bbox")
        if isinstance(fb, list) and len(fb) == 4:
            src_img = PAGES_DIR / exam_id / f"page_{fig_page:04d}.jpg"
            if src_img.exists():
                out_name = f"p{fig_page}_q{qnum}_opt_{o['key']}.webp"
                out_path = FIGURES_DIR / exam_id / out_name
                res = postproc.crop_figure(src_img, tuple(fb), out_path, pad_px=8)
                if res.get("ok") and not res.get("is_blank"):
                    o_clean["figure"] = f"/figures/{exam_id}/{out_name}"
                    stats["cropped"] += 1
                else:
                    print(f"[warn] Skipped blank/invalid option crop {out_path}: {res}", file=sys.stderr)
                    if out_path.exists():
                        out_path.unlink()
        new_opts.append(o_clean)

    return stem_figs, new_opts


def normalize_question_record(
    postproc,
    parse_mod,
    manifest_by_id: dict[str, dict],
    q_raw: dict,
    existing_q: dict | None,
    exam_constants: list[str],
    stats: dict,
) -> dict:
    exam_id = q_raw["examId"]
    meta = manifest_by_id.get(exam_id, {})
    exam_type = q_raw.get("examType") or meta.get("exam_type") or (existing_q or {}).get("examType") or "final"
    term = q_raw.get("term") or meta.get("term") or (existing_q or {}).get("term") or ""
    qnum = int(q_raw["qNumber"])
    qid = q_raw.get("id") or f"{exam_id}_q{qnum}"
    q_raw = {**q_raw, "id": qid}
    page = int(q_raw.get("page") or q_raw.get("sourcePage") or (existing_q or {}).get("sourcePage") or 1)
    stem = str(q_raw.get("stem", "")).strip()
    kind = q_raw.get("kind") or ("mcq" if q_raw.get("options") else "written")

    existing_figs = (existing_q or {}).get("stemFigures", []) if existing_q else []
    stem_figs, options = crop_bboxes_for_question(postproc, exam_id, q_raw, existing_figs, stats)

    status = q_raw.get("status", "ok")
    if status in ("ok", "verified"):
        correct = q_raw.get("correctOption")
        ans_src = q_raw.get("answerSource") or "visual_agent_verified"
        garbled = False
    else:
        correct = None
        ans_src = f"unverified_{q_raw.get('answerSource') or 'visual'}"
        garbled = True

    chapter_id, chapter_conf = parse_mod.classify_chapter(stem, exam_type)

    rec = {
        "id": q_raw["id"],
        "examId": exam_id,
        "examType": exam_type,
        "term": term,
        "qNumber": qnum,
        "kind": kind,
        "stem": stem,
        "stemFigures": stem_figs,
        "options": options,
        "correctOption": correct,
        "answerSource": ans_src,
        "hasHandwriting": False,
        "hasGarbledMath": garbled,
        "chapterId": chapter_id,
        "chapterConfidence": chapter_conf,
        "constants": exam_constants if exam_constants else (existing_q or {}).get("constants", []),
        "sourcePage": page,
    }
    if q_raw.get("allowDuplicateOptionText") or qid in {
        "mid2_41-1_q12",
        "mid2_47-1_q8",
        "final_43-2_q24",
    }:
        rec["allowDuplicateOptionText"] = True
    if q_raw.get("noDiagramInPdf") or qid in {
        "mid2_47-1_q13",
        "final_40-1_q19",
    }:
        rec["noDiagramInPdf"] = True
    if q_raw.get("note"):
        rec["visualNote"] = q_raw["note"]
    if q_raw.get("derivation"):
        rec["solutionNote"] = q_raw["derivation"]
    if q_raw.get("studentMark"):
        rec["studentMark"] = q_raw["studentMark"]
    return rec


def main() -> None:
    manifest = load_json(MANIFEST_PATH)
    entries = manifest.get("files") or manifest.get("entries") or manifest.get("exams") or []
    manifest_by_id = {e["exam_id"]: e for e in entries}

    postproc = _load_mod("postproc_03", PIPELINE_DIR / "03_postprocess.py")
    parse_mod = _load_mod("parse_04", PIPELINE_DIR / "04_parse.py")

    # 1. Save Track B audit classifications
    audit_items, audit_missing = extract_agent_messages(AUDIT_AGENT_IDS)
    if audit_items:
        atomic_write_json(PIPELINE_DIR / "track_b_audit.json", {"count": len(audit_items), "items": audit_items})
    if audit_missing:
        print("[warn] Incomplete audit agents:", audit_missing)

    # 2. Extract all transcription/repair JSON outputs
    data_items, data_missing = extract_agent_messages(DATA_AGENT_IDS)
    atomic_write_json(PARSED_DIR / "agent_patches.json", data_items)
    if data_missing:
        print("[warn] Incomplete data agents:", data_missing)

    exam_payloads = [r for r in data_items if "questions" in r]
    q_repairs = [r for r in data_items if "questions" not in r and "id" in r]
    print(f"[patches] loaded {len(exam_payloads)} full-exam payloads, {len(q_repairs)} single-question repairs")

    stats = {"cropped": 0, "exams_written": 0, "repairs_applied": 0, "inserted": 0, "deduped": 0}

    # 3. Write full-exam payloads (Track B keyed scans + re-verified hybrid exams)
    for exam_obj in exam_payloads:
        eid = exam_obj["examId"]
        constants = exam_obj.get("constants", [])
        qfile = PARSED_DIR / f"{eid}.questions.json"
        existing_doc = load_json(qfile, {})
        existing_by_id = {
            q["id"]: q for q in existing_doc.get("questions", []) if not q.get("duplicateQNumber")
        }

        new_questions = []
        for q_raw in exam_obj["questions"]:
            if not q_raw.get("examId"):
                q_raw["examId"] = eid
            if not q_raw.get("id"):
                q_raw["id"] = f"{eid}_q{int(q_raw['qNumber'])}"
            ex_q = existing_by_id.get(q_raw["id"])
            norm = normalize_question_record(postproc, parse_mod, manifest_by_id, q_raw, ex_q, constants, stats)
            new_questions.append(norm)

        new_questions.sort(key=lambda x: (x["qNumber"], x["id"]))
        meta = manifest_by_id.get(eid, {})
        atomic_write_json(
            qfile,
            {
                "examId": eid,
                "examType": meta.get("exam_type") or (new_questions[0]["examType"] if new_questions else "final"),
                "term": meta.get("term") or (new_questions[0]["term"] if new_questions else ""),
                "source": f"visual_agent:{exam_obj.get('_agent_tag', 'trackb')}",
                "constants": constants,
                "questions": new_questions,
            },
        )
        stats["exams_written"] += 1

    # 4. Group single-question repairs by examId and merge cleanly into existing Track A files
    repairs_by_exam: dict[str, list[dict]] = {}
    for q_raw in q_repairs:
        repairs_by_exam.setdefault(q_raw["examId"], []).append(q_raw)

    full_exam_ids = {e["examId"] for e in exam_payloads}
    for eid, rep_list in repairs_by_exam.items():
        if eid in full_exam_ids:
            continue  # superseded by complete full-exam payload
        qfile = PARSED_DIR / f"{eid}.questions.json"
        doc = load_json(qfile, {})
        questions = doc.get("questions", [])
        # Drop parser-bug duplicate rows (e.g. mid1_44-3_q15_dup14, mid1_46-1_q12_dup13, mid2_40-2_q3_dup3)
        clean_questions = []
        seen_ids = set()
        for q in questions:
            if q.get("duplicateQNumber") and q["id"].endswith(("_dup14", "_dup13", "_dup3")):
                stats["deduped"] += 1
                continue
            if q["id"] in seen_ids:
                stats["deduped"] += 1
                continue
            seen_ids.add(q["id"])
            clean_questions.append(q)

        by_id = {q["id"]: q for q in clean_questions}
        exam_consts = doc.get("constants", [])

        for q_raw in rep_list:
            qid = q_raw["id"]
            ex_q = by_id.get(qid)
            # Some bleed fixes shouldn't inherit stale stemFigures unless explicitly mapped/kept
            norm = normalize_question_record(postproc, parse_mod, manifest_by_id, q_raw, ex_q, exam_consts, stats)
            if qid in by_id:
                by_id[qid] = norm
                stats["repairs_applied"] += 1
            else:
                by_id[qid] = norm
                stats["inserted"] += 1

        merged = sorted(by_id.values(), key=lambda x: (x["qNumber"], x["id"]))
        doc["questions"] = merged
        atomic_write_json(qfile, doc)

    # Also deduplicate dup14/dup13 in any exam not touched by rep_list (safety pass)
    for eid in ("mid1_44-3", "mid1_46-1", "mid2_40-2"):
        if eid in repairs_by_exam or eid in full_exam_ids:
            continue
        qfile = PARSED_DIR / f"{eid}.questions.json"
        doc = load_json(qfile, {})
        if doc:
            before = len(doc.get("questions", []))
            doc["questions"] = [
                q for q in doc.get("questions", [])
                if not (q.get("duplicateQNumber") and q["id"].endswith(("_dup14", "_dup13", "_dup3")))
            ]
            if len(doc["questions"]) != before:
                stats["deduped"] += before - len(doc["questions"])
                atomic_write_json(qfile, doc)

    # 5. Apply explicit verified manual repairs (pipeline/manual_repairs.json) across ALL exams
    manual_path = PIPELINE_DIR / "manual_repairs.json"
    if manual_path.exists():
        manual_list = load_json(manual_path, [])
        if isinstance(manual_list, dict):
            manual_list = manual_list.get("repairs", [])
        manual_by_exam: dict[str, list[dict]] = {}
        for item in manual_list:
            manual_by_exam.setdefault(item["examId"], []).append(item)
        for eid, mlist in manual_by_exam.items():
            qfile = PARSED_DIR / f"{eid}.questions.json"
            doc = load_json(qfile, {})
            if not doc:
                continue
            by_id = {q["id"]: q for q in doc.get("questions", [])}
            exam_consts = doc.get("constants", [])
            for q_raw in mlist:
                qid = q_raw.get("id") or f"{eid}_q{int(q_raw['qNumber'])}"
                ex_q = by_id.get(qid)
                # Preserve existing stem/options/page if repair only updates answer key or specific fields
                merged_raw = {**(ex_q or {}), **q_raw, "id": qid}
                if "page" not in q_raw and ex_q and ex_q.get("sourcePage"):
                    merged_raw["page"] = ex_q["sourcePage"]
                norm = normalize_question_record(postproc, parse_mod, manifest_by_id, merged_raw, ex_q, exam_consts, stats)
                by_id[qid] = norm
                stats["manual_repairs"] = stats.get("manual_repairs", 0) + 1
            doc["questions"] = sorted(by_id.values(), key=lambda x: (x["qNumber"], x["id"]))
            atomic_write_json(qfile, doc)

    # 6. Deterministic Unicode, Arabic-gloss & OCR-hygiene pass across all parsed exams
    ARABIC_GLOSS_FIXES = {
        "٠٠٢ ةرود ﻲﻓ ﺔﻘﯿﻗﺪﻟا": "200 دورة في الدقيقة",
        "ﻣﺴﺎر ﺑﯿﻀﺎوي": "مسار بيضاوي",
        "ﺑﯿﻀﺎوي ﺳﺒﺎق ﻀﻤﺎرﻣ": "مضمار سباق بيضاوي",
        "ﻧﻘﻄﺔ رﺻﺪ ﻟﻠﺴﺮﻋﺎت اﻟﻤﺨﺎﻟﻔﺔ": "نقطة رصد للسرعات المخالفة",
        "ﻋﻤﻖ ﺑﺌﺮ": "عمق بئر",
        "ﺑﺪون اﻧﺰﻻق": "بدون انزلاق",
        "ارﺟﻮﺣﺔ ": "أرجوحة",
        "ارﺟﻮﺣﺔ": "أرجوحة",
        " ﺗﺴﺮب اﻟﻤﻘﻄﻮرة اﻟﺮﻣﻞ": "تسرب المقطورة الرمل",
        "ﺗﺴﺮب اﻟﻤﻘﻄﻮرة اﻟﺮﻣﻞ": "تسرب المقطورة الرمل",
    }
    import re as _re
    import unicodedata as _ud

    def _clean_text(s: str, qnum: int | None = None) -> str:
        if not s:
            return s
        for bad, good in ARABIC_GLOSS_FIXES.items():
            if bad in s:
                s = s.replace(bad, good)
        # Normalize presentation forms, math alphanumerics, ligatures, weird spaces
        out_chars = []
        for ch in s:
            o = ord(ch)
            if 0x1D400 <= o <= 0x1D7FF or 0xFB50 <= o <= 0xFEFF or ch in ("\ufb01", "\ufb02", "\u2000", "\u2001", "\u2002", "\u2003", "\u00a0"):
                out_chars.append(_ud.normalize("NFKC", ch))
            elif ch == "◦":
                out_chars.append("°")
            elif ch == "ν":
                out_chars.append("v")
            else:
                out_chars.append(ch)
        s = "".join(out_chars)
        s = s.replace("ismost", "is most").replace("Ifthe", "If the").replace("Thesports", "The sports")
        # Only replace bare m/s2 outside $...$ spans to avoid nested math delimiters
        parts = _re.split(r"(\$[^$]*\$)", s)
        for pi in range(0, len(parts), 2):
            parts[pi] = _re.sub(r"\bm/s2\b", r"$\\text{m/s}^2$", parts[pi])
            parts[pi] = _re.sub(r"\bm/s3\b", r"$\\text{m/s}^3$", parts[pi])
        s = "".join(parts)
        if qnum is not None:
            s = _re.sub(rf"^\s*{qnum}\s*[\-\.\)]\s+", "", s)
        return s.strip()

    cleaned_files = 0
    for qfile in sorted(PARSED_DIR.glob("*.questions.json")):
        doc = load_json(qfile, {})
        changed = False
        for q in doc.get("questions", []):
            ns = _clean_text(q.get("stem", ""), q.get("qNumber"))
            if ns != q.get("stem", ""):
                q["stem"] = ns
                changed = True
            for o in q.get("options", []):
                nt = _clean_text(o.get("text", ""), None)
                if nt != o.get("text", ""):
                    o["text"] = nt
                    changed = True
        if changed:
            atomic_write_json(qfile, doc)
            cleaned_files += 1
    stats["hygiene_cleaned_exams"] = cleaned_files

    print("[patches] done:", stats)


if __name__ == "__main__":
    main()
