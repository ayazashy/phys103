#!/usr/bin/env python3
"""Export classified PHYS 103 questions, official 1448 chapters, 35 skills, and exam metadata to public/data/phys103.json."""

import importlib
from collections import defaultdict

from config import (
    MANIFEST_PATH,
    PIPELINE_DIR,
    REPO_ROOT,
    REVIEW_QUEUE_PATH,
    atomic_write_json,
    load_json,
    term_sort_key,
)
from foundations_content import CHAPTER_FOUNDATIONS, SKILL_FOUNDATIONS
from skills_taxonomy import CHAPTER_MAP, OFFICIAL_CHAPTERS, SKILL_MAP, SKILLS_CATALOG

val_mod = importlib.import_module("05_validate")
cls_mod = importlib.import_module("06_classify_skills")

CLASSIFIED_PATH = PIPELINE_DIR / "classified_questions.json"

SCOPES = [
    {"id": "mid1", "titleAr": "النصفي 1", "titleEn": "Midterm 1", "chapters": ["ch1", "ch2", "ch3", "ch4"], "mockCount": 15, "durationMin": 90},
    {"id": "mid2", "titleAr": "النصفي 2", "titleEn": "Midterm 2", "chapters": ["ch5", "ch6", "ch7", "ch8"], "mockCount": 15, "durationMin": 90},
    {"id": "final", "titleAr": "النهائي", "titleEn": "Final", "chapters": [f"ch{i}" for i in range(1, 11)], "mockCount": 27, "durationMin": 120},
]

EXAM_TYPE_AR = {"mid1": "النصفي 1", "mid2": "النصفي 2", "final": "النهائي"}
EXAM_TYPE_EN = {"mid1": "Midterm 1", "mid2": "Midterm 2", "final": "Final"}


def exam_display_titles(exam_id: str, exam_type: str, term: str) -> tuple[str, str]:
    if exam_id == "final_answer-past-final":
        return ("نهائي سابق محلول", "Archived Final")
    base_ar = EXAM_TYPE_AR.get(exam_type, exam_type)
    base_en = EXAM_TYPE_EN.get(exam_type, exam_type)
    return (f"{term} · {base_ar}", f"{term} · {base_en}")


def compute_tier(final_count: int) -> int:
    if final_count >= 20:
        return 1
    if final_count >= 11:
        return 2
    if final_count >= 5:
        return 3
    if final_count >= 1:
        return 4
    return 0


def missing_reason_ar(q: dict) -> str:
    reasons = set(q.get("quarantineReasons", []))
    if q.get("kind") == "written" or "written_question_needs_key" in reasons:
        return "مقالي"
    if any(r.startswith("empty_option") for r in reasons):
        return "ناقص بالمسح"
    note = str(q.get("solutionNote") or q.get("note") or q.get("derivation") or "").lower()
    if any(w in note for w in ("cut off", "cut-off", "omitting", "missing option", "cropped", "illegible")):
        return "ناقص بالمسح"
    if any(
        w in r
        for r in reasons
        for w in ("discrepancy", "contradiction", "ambiguous", "typo", "unverified_visual", "unverified_unverified")
    ):
        return "خطأ بالنسخة"
    return "غير مؤكد"


def main() -> None:
    if CLASSIFIED_PATH.exists():
        questions = load_json(CLASSIFIED_PATH, {}).get("questions", [])
    else:
        cls_mod.main()
        questions = load_json(CLASSIFIED_PATH, {}).get("questions", [])

    manifest = load_json(MANIFEST_PATH, {})
    if not questions:
        raise SystemExit("No classified questions found. Run 05_validate.py and 06_classify_skills.py first.")

    public_dir = REPO_ROOT / "public"
    katex_items = []

    # Validate every official chapter formula, skill formula, and foundation text in KaTeX
    def collect_inline_math(prefix: str, text: str) -> None:
        if text.count("$") % 2 != 0:
            raise SystemExit(f"Unbalanced $ delimiter in {prefix}: {text[:80]}")
        parts = text.split("$")
        for i in range(1, len(parts), 2):
            expr = parts[i].strip()
            if expr:
                katex_items.append({"id": f"{prefix}:{i}", "expr": expr, "displayMode": False})

    for ch in OFFICIAL_CHAPTERS:
        cid = ch["id"]
        assert cid in CHAPTER_FOUNDATIONS, f"Missing chapter foundation for {cid}"
        cf = CHAPTER_FOUNDATIONS[cid]
        collect_inline_math(f"ch_found:{cid}:summary", cf["summaryAr"])
        collect_inline_math(f"ch_found:{cid}:focus", cf["examFocusAr"])
        for idx, kp in enumerate(cf["keyPointsAr"]):
            collect_inline_math(f"ch_found:{cid}:kp{idx}", kp)
        for idx, f in enumerate(ch["formulas"]):
            katex_items.append({"id": f"formula:{cid}:{idx}", "expr": f["tex"], "displayMode": True})

    for sk in SKILLS_CATALOG:
        sid = sk["id"]
        assert sid in SKILL_FOUNDATIONS, f"Missing skill foundation for {sid}"
        sf = SKILL_FOUNDATIONS[sid]
        collect_inline_math(f"sk_found:{sid}:concept", sf["conceptAr"])
        collect_inline_math(f"sk_found:{sid}:pitfall", sf["pitfallAr"])
        for idx, st in enumerate(sf["stepsAr"]):
            collect_inline_math(f"sk_found:{sid}:step{idx}", st)
        ex = sf["example"]
        collect_inline_math(f"sk_found:{sid}:ex_prob", ex["problemAr"])
        collect_inline_math(f"sk_found:{sid}:ex_ans", ex["answerAr"])
        for idx, st in enumerate(ex["stepsAr"]):
            collect_inline_math(f"sk_found:{sid}:ex_step{idx}", st)
        for idx, tex in enumerate(sk.get("formulas", [])):
            katex_items.append({"id": f"skill:{sid}:{idx}", "expr": tex, "displayMode": True})

    # Determine newest 8 exams per examType via chronological term_sort_key
    exam_groups: dict[str, list[dict]] = defaultdict(list)
    for q in questions:
        assert q["chapterId"] in CHAPTER_MAP, f"Invalid chapter {q['chapterId']} on {q['id']}"
        assert q["skillId"] in SKILL_MAP, f"Invalid skill {q['skillId']} on {q['id']}"
        exam_groups[q["examId"]].append(q)

    sorted_exam_items = sorted(exam_groups.items(), key=lambda kv: term_sort_key(kv[1][0]["term"], kv[0]))
    by_type_ids: dict[str, list[str]] = defaultdict(list)
    for eid, qs in sorted_exam_items:
        by_type_ids[qs[0]["examType"]].append(eid)

    recent_final_ids = set(by_type_ids["final"][:8])
    recent_mid1_ids = set(by_type_ids["mid1"][:8])
    recent_mid2_ids = set(by_type_ids["mid2"][:8])
    recent_any_ids = recent_final_ids | recent_mid1_ids | recent_mid2_ids

    ch_counts: dict[str, int] = defaultdict(int)
    ch_repeats: dict[str, int] = defaultdict(int)
    ch_mid1: dict[str, int] = defaultdict(int)
    ch_mid2: dict[str, int] = defaultdict(int)
    ch_final: dict[str, int] = defaultdict(int)

    sk_all: dict[str, list[dict]] = defaultdict(list)
    sk_mid1: dict[str, int] = defaultdict(int)
    sk_mid2: dict[str, int] = defaultdict(int)
    sk_final: dict[str, list[dict]] = defaultdict(list)
    sk_rec_final: dict[str, list[dict]] = defaultdict(list)
    sk_rec_mid1: dict[str, int] = defaultdict(int)
    sk_rec_mid2: dict[str, int] = defaultdict(int)

    unique_figures: set[str] = set()
    clean_questions = []

    for q in questions:
        for fig in q.get("stemFigures", []):
            fp = public_dir / fig.lstrip("/")
            if not fp.exists():
                raise SystemExit(f"Missing figure file on disk for {q['id']}: {fp}")
            unique_figures.add(fig)
        for opt in q.get("options", []):
            if opt.get("figure"):
                fp = public_dir / opt["figure"].lstrip("/")
                if not fp.exists():
                    raise SystemExit(f"Missing option figure on disk for {q['id']}: {fp}")
                unique_figures.add(opt["figure"])

        spans, errs = val_mod.extract_math_spans(q)
        if errs:
            raise SystemExit(f"Delimiter error in verified question {q['id']}: {errs}")
        katex_items.extend(spans)

        cid = q["chapterId"]
        sid = q["skillId"]
        etype = q["examType"]
        eid = q["examId"]
        is_final = etype == "final"
        is_recent = eid in recent_any_ids

        ch_counts[cid] += 1
        if q.get("repeatCount", 1) > 1:
            ch_repeats[cid] += 1
        if etype == "mid1":
            ch_mid1[cid] += 1
            sk_mid1[sid] += 1
            if eid in recent_mid1_ids:
                sk_rec_mid1[sid] += 1
        elif etype == "mid2":
            ch_mid2[cid] += 1
            sk_mid2[sid] += 1
            if eid in recent_mid2_ids:
                sk_rec_mid2[sid] += 1
        elif is_final:
            ch_final[cid] += 1
            sk_final[sid].append(q)
            if eid in recent_final_ids:
                sk_rec_final[sid].append(q)

        sk_all[sid].append(q)

        clean_questions.append({
            "id": q["id"],
            "examId": eid,
            "examType": etype,
            "term": q["term"],
            "qNumber": q["qNumber"],
            "chapterId": cid,
            "skillId": sid,
            "section": q.get("section") or SKILL_MAP[sid]["section"],
            "isFinal": is_final,
            "isRecent": is_recent,
            "stem": q["stem"],
            "stemFigures": q.get("stemFigures", []),
            "options": q["options"],
            "correctOption": q["correctOption"],
            "isOfficialKey": q.get("answerSource") != "verified_solution",
            "constants": q.get("constants", []),
            "repeatCount": q.get("repeatCount", 1),
            "occurrences": q.get("occurrences", []),
        })

    katex_errs = val_mod.check_katex_batch(katex_items)
    if katex_errs:
        raise SystemExit(f"KaTeX export check failed: {katex_errs}")

    clean_questions.sort(key=lambda q: (term_sort_key(q["term"], q["examId"]), q["qNumber"], q["id"]))

    # Build official 10-chapter list
    skills_by_ch: dict[str, list[str]] = defaultdict(list)
    for sk in SKILLS_CATALOG:
        skills_by_ch[sk["chapterId"]].append(sk["id"])

    chapters_out = []
    for ch in OFFICIAL_CHAPTERS:
        cid = ch["id"]
        chapters_out.append({
            **ch,
            "foundation": CHAPTER_FOUNDATIONS[cid],
            "skillIds": skills_by_ch[cid],
            "questionCount": ch_counts[cid],
            "repeatQuestionCount": ch_repeats[cid],
            "mid1Count": ch_mid1[cid],
            "mid2Count": ch_mid2[cid],
            "finalCount": ch_final[cid],
        })

    # Build 35-skill priority analytics table (matching math106 tie-breaker)
    skills_out = []
    for sk in SKILLS_CATALOG:
        sid = sk["id"]
        f_list = sk_final[sid]
        rf_list = sk_rec_final[sid]
        f_cnt = len(f_list)
        skills_out.append({
            **sk,
            "foundation": SKILL_FOUNDATIONS[sid],
            "allCount": len(sk_all[sid]),
            "mid1Count": sk_mid1[sid],
            "mid2Count": sk_mid2[sid],
            "finalCount": f_cnt,
            "distinctFinals": len({q["examId"] for q in f_list}),
            "recentFinalCount": len(rf_list),
            "distinctRecentFinals": len({q["examId"] for q in rf_list}),
            "recentMid1Count": sk_rec_mid1[sid],
            "recentMid2Count": sk_rec_mid2[sid],
            "finalTier": compute_tier(f_cnt),
            "finalRank": None,
        })

    ranked = sorted(
        [s for s in skills_out if s["finalCount"] > 0],
        key=lambda s: (-s["finalCount"], -s["distinctRecentFinals"], -s["distinctFinals"], -s["allCount"], s["id"]),
    )
    rank_map = {s["id"]: i for i, s in enumerate(ranked, 1)}
    for s in skills_out:
        s["finalRank"] = rank_map.get(s["id"], None)

    # Group quarantined/excluded questions per exam (excluding final_unknown random compilation)
    review_queue = load_json(REVIEW_QUEUE_PATH, {}).get("questions", [])
    missing_by_exam: dict[str, list[dict]] = defaultdict(list)
    for rq in review_queue:
        reid = rq.get("examId", "")
        if not reid or reid == "final_unknown":
            continue
        missing_by_exam[reid].append({
            "qNumber": int(rq["qNumber"]),
            "reasonAr": missing_reason_ar(rq),
        })
    for reid in missing_by_exam:
        missing_by_exam[reid].sort(key=lambda x: x["qNumber"])

    # Exams list (newest first)
    exams_out = []
    for eid, qs in sorted_exam_items:
        qs_sorted = sorted(qs, key=lambda q: (q["qNumber"], q["id"]))
        first = qs_sorted[0]
        title_ar, title_en = exam_display_titles(eid, first["examType"], first["term"])
        miss_list = missing_by_exam.get(eid, [])
        exams_out.append({
            "id": eid,
            "examType": first["examType"],
            "term": first["term"],
            "titleAr": title_ar,
            "titleEn": title_en,
            "questionCount": len(qs_sorted),
            "expectedCount": len(qs_sorted) + len(miss_list),
            "missingQuestions": miss_list,
            "questionIds": [q["id"] for q in qs_sorted],
            "isOfficialKey": all(q.get("answerSource") != "verified_solution" for q in qs_sorted),
            "isRecent": eid in recent_any_ids,
            "constants": first.get("constants", []),
        })

    total_missing = sum(len(ex["missingQuestions"]) for ex in exams_out)
    complete_exams = sum(1 for ex in exams_out if len(ex["missingQuestions"]) == 0)

    out_payload = {
        "meta": {
            "totalQuestions": len(clean_questions),
            "totalExpectedQuestions": len(clean_questions) + total_missing,
            "totalMissingQuestions": total_missing,
            "completeExamsCount": complete_exams,
            "totalExams": len(exams_out),
            "totalSkills": len(skills_out),
            "totalMid1Questions": sum(1 for q in clean_questions if q["examType"] == "mid1"),
            "totalMid2Questions": sum(1 for q in clean_questions if q["examType"] == "mid2"),
            "totalFinalQuestions": sum(1 for q in clean_questions if q["examType"] == "final"),
            "totalMid1Exams": len(by_type_ids["mid1"]),
            "totalMid2Exams": len(by_type_ids["mid2"]),
            "totalFinalExams": len(by_type_ids["final"]),
            "recentFinalCount": len(recent_final_ids),
            "recentMid1Count": len(recent_mid1_ids),
            "recentMid2Count": len(recent_mid2_ids),
            "totalRepeats": sum(1 for q in clean_questions if q["repeatCount"] > 1),
            "totalFigures": len(unique_figures),
            "chaptersCovered": sum(1 for c in chapters_out if c["questionCount"] > 0),
            "archiveTotalPdfs": manifest.get("total_pdfs", 61),
        },
        "scopes": SCOPES,
        "chapters": chapters_out,
        "skills": skills_out,
        "exams": exams_out,
        "questions": clean_questions,
    }

    out_path = public_dir / "data" / "phys103.json"
    atomic_write_json(out_path, out_payload)
    print(
        f"[export] Wrote {out_path} -> questions={len(clean_questions)}, exams={len(exams_out)}, "
        f"chapters={len(chapters_out)}, skills={len(skills_out)}, figures={len(unique_figures)}, "
        f"katex_checked={len(katex_items)} (0 errors)"
    )


if __name__ == "__main__":
    main()
