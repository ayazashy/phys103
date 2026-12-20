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
from foundations_rich import (
    CHAPTER_FORMULAS_RICH,
    CHAPTER_GLOSSARIES,
    CONSTANTS_AND_CONVERSIONS,
    SKILL_BILINGUAL_EXTRAS,
)
from skills_taxonomy import CHAPTER_MAP, OFFICIAL_CHAPTERS, SKILL_MAP, SKILLS_CATALOG

val_mod = importlib.import_module("05_validate")
cls_mod = importlib.import_module("06_classify_skills")

CLASSIFIED_PATH = PIPELINE_DIR / "classified_questions.json"
SOLUTIONS_PATH = PIPELINE_DIR / "solutions_last5.json"
SOLUTIONS_6_TO_10_PATH = PIPELINE_DIR / "solutions_1438_1442.json"
SOLUTIONS_OLDER_PATH = PIPELINE_DIR / "solutions_older.json"
LAST5_YEARS = {"1443", "1444", "1445", "1446", "1447"}
LAST10_YEARS = {"1438", "1439", "1440", "1441", "1442"} | LAST5_YEARS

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
        if not text:
            return
        if text.count("$") % 2 != 0:
            raise SystemExit(f"Unbalanced $ delimiter in {prefix}: {text[:80]}")
        parts = text.split("$")
        for i in range(1, len(parts), 2):
            expr = parts[i].strip()
            if expr:
                katex_items.append({"id": f"{prefix}:{i}", "expr": expr, "displayMode": False})

    # Validate global constants
    for idx, c in enumerate(CONSTANTS_AND_CONVERSIONS):
        katex_items.append({"id": f"const_sym:{idx}", "expr": c["symbol"], "displayMode": False})
        katex_items.append({"id": f"const_val:{idx}", "expr": c["valueTex"], "displayMode": True})

    for ch in OFFICIAL_CHAPTERS:
        cid = ch["id"]
        assert cid in CHAPTER_FOUNDATIONS, f"Missing chapter foundation for {cid}"
        assert cid in CHAPTER_GLOSSARIES, f"Missing chapter glossary for {cid}"
        assert cid in CHAPTER_FORMULAS_RICH, f"Missing rich formulas for {cid}"
        cf = CHAPTER_FOUNDATIONS[cid]
        collect_inline_math(f"ch_found:{cid}:summary", cf["summaryAr"])
        collect_inline_math(f"ch_found:{cid}:focus", cf["examFocusAr"])
        for idx, kp in enumerate(cf["keyPointsAr"]):
            collect_inline_math(f"ch_found:{cid}:kp{idx}", kp)
        for idx, g in enumerate(CHAPTER_GLOSSARIES[cid]):
            katex_items.append({"id": f"glos_sym:{cid}:{idx}", "expr": g["symbol"], "displayMode": False})
            if "\\" in g["unit"] or "^" in g["unit"]:
                katex_items.append({"id": f"glos_unit:{cid}:{idx}", "expr": g["unit"], "displayMode": False})
        for idx, f in enumerate(CHAPTER_FORMULAS_RICH[cid]):
            katex_items.append({"id": f"formula:{cid}:{idx}", "expr": f["tex"], "displayMode": True})
            collect_inline_math(f"formula_when:{cid}:{idx}", f.get("whenAr", ""))
            for vidx, v in enumerate(f.get("variables", [])):
                katex_items.append({"id": f"formula_var:{cid}:{idx}:{vidx}", "expr": v["symbol"], "displayMode": False})

    for sk in SKILLS_CATALOG:
        sid = sk["id"]
        assert sid in SKILL_FOUNDATIONS, f"Missing skill foundation for {sid}"
        assert sid in SKILL_BILINGUAL_EXTRAS, f"Missing skill bilingual extras for {sid}"
        sf = SKILL_FOUNDATIONS[sid]
        sb = SKILL_BILINGUAL_EXTRAS[sid]
        collect_inline_math(f"sk_found:{sid}:concept", sf["conceptAr"])
        collect_inline_math(f"sk_found:{sid}:pitfall", sf["pitfallAr"])
        for idx, st in enumerate(sf["stepsAr"]):
            collect_inline_math(f"sk_found:{sid}:step{idx}", st)
        ex = sf["example"]
        collect_inline_math(f"sk_found:{sid}:ex_prob", ex["problemAr"])
        collect_inline_math(f"sk_found:{sid}:ex_ans", ex["answerAr"])
        for idx, st in enumerate(ex["stepsAr"]):
            collect_inline_math(f"sk_found:{sid}:ex_step{idx}", st)
        for tidx, term in enumerate(sb.get("terms", [])):
            if term.get("symbol"):
                katex_items.append({"id": f"sk_term_sym:{sid}:{tidx}", "expr": term["symbol"], "displayMode": False})
        for fc_idx, fc in enumerate(sb.get("formulaCards", [])):
            katex_items.append({"id": f"sk_fc:{sid}:{fc_idx}", "expr": fc["tex"], "displayMode": True})
            for vidx, v in enumerate(fc.get("variables", [])):
                katex_items.append({"id": f"sk_fcv:{sid}:{fc_idx}:{vidx}", "expr": v["symbol"], "displayMode": False})
        for idx, tex in enumerate(sk.get("formulas", [])):
            katex_items.append({"id": f"skill:{sid}:{idx}", "expr": tex, "displayMode": True})

    # Load verified written solutions (1443-1447 H, 1438-1442 H, and older) if present
    solutions_map: dict[str, dict] = {}
    for spath in (SOLUTIONS_PATH, SOLUTIONS_6_TO_10_PATH, SOLUTIONS_OLDER_PATH):
        if not spath.exists():
            continue
        raw_sols = load_json(spath, {})
        if isinstance(raw_sols, dict) and "solutions" in raw_sols:
            raw_sols = raw_sols["solutions"]
        if isinstance(raw_sols, dict):
            for k, v in raw_sols.items():
                if k not in solutions_map:
                    solutions_map[k] = v

    # Index solved questions by (normalized_stem, tuple_of_options, correctOption) for safe repeat propagation
    repeat_sol_index: dict[tuple, dict] = {}
    if solutions_map:
        for q in questions:
            sol = solutions_map.get(q["id"])
            if sol:
                sig = (
                    " ".join(q["stem"].split()).lower(),
                    tuple(" ".join(o.get("text", "").split()).lower() for o in q["options"]),
                    q["correctOption"],
                )
                repeat_sol_index.setdefault(sig, sol)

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

        sol_obj = solutions_map.get(q["id"])
        if not sol_obj and repeat_sol_index:
            sig = (
                " ".join(q["stem"].split()).lower(),
                tuple(" ".join(o.get("text", "").split()).lower() for o in q["options"]),
                q["correctOption"],
            )
            sol_obj = repeat_sol_index.get(sig)

        q_record = {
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
        }
        if sol_obj:
            sol_clean = {
                "hintAr": str(sol_obj.get("hintAr", "")).strip(),
                "formula": str(sol_obj.get("formula", "")).strip(),
                "stepsAr": [str(s).strip() for s in sol_obj.get("stepsAr", []) if str(s).strip()],
                "finalAr": str(sol_obj.get("finalAr", "")).strip(),
            }
            root_formula = str(sol_obj.get("rootFormula", "") or "").strip()
            if root_formula:
                sol_clean["rootFormula"] = root_formula
                katex_items.append({"id": f"sol_root_formula:{q['id']}", "expr": root_formula, "displayMode": True})
            if q["correctOption"] not in sol_clean["finalAr"]:
                raise SystemExit(
                    f"Solution finalAr mismatch on {q['id']}: correctOption={q['correctOption']} not in finalAr={sol_clean['finalAr']}"
                )
            collect_inline_math(f"sol_hint:{q['id']}", sol_clean["hintAr"])
            collect_inline_math(f"sol_final:{q['id']}", sol_clean["finalAr"])
            if sol_clean["formula"]:
                katex_items.append({"id": f"sol_formula:{q['id']}", "expr": sol_clean["formula"], "displayMode": True})
            for s_idx, step_txt in enumerate(sol_clean["stepsAr"]):
                collect_inline_math(f"sol_step:{q['id']}:{s_idx}", step_txt)
            q_record["solution"] = sol_clean

        clean_questions.append(q_record)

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
            "formulas": CHAPTER_FORMULAS_RICH[cid],
            "glossary": CHAPTER_GLOSSARIES[cid],
            "foundation": CHAPTER_FOUNDATIONS[cid],
            "skillIds": skills_by_ch[cid],
            "questionCount": ch_counts[cid],
            "repeatQuestionCount": ch_repeats[cid],
            "mid1Count": ch_mid1[cid],
            "mid2Count": ch_mid2[cid],
            "finalCount": ch_final[cid],
        })

    # Honest chapter-coverage denominators for Final exams: max_chapter_in_exam >= k
    total_exams_count = len(sorted_exam_items)
    exam_type_by_id = {eid: qs[0]["examType"] for eid, qs in sorted_exam_items}
    exam_max_ch: dict[str, int] = defaultdict(int)
    for q in clean_questions:
        chn = int(q["chapterId"][2:])
        if chn > exam_max_ch[q["examId"]]:
            exam_max_ch[q["examId"]] = chn
    chapter_finals_map = {
        f"ch{i}": sum(1 for eid, et in exam_type_by_id.items() if et == "final" and exam_max_ch[eid] >= i)
        for i in range(1, 11)
    }

    # Build 35-skill priority analytics table (matching math106 tie-breaker)
    skills_out = []
    for sk in SKILLS_CATALOG:
        sid = sk["id"]
        cid = sk["chapterId"]
        f_list = sk_final[sid]
        rf_list = sk_rec_final[sid]
        f_cnt = len(f_list)
        all_exams_cnt = len({q["examId"] for q in sk_all[sid]})
        distinct_finals_cnt = len({q["examId"] for q in f_list})
        ch_finals = chapter_finals_map[cid]
        skills_out.append({
            **sk,
            "foundation": {**SKILL_FOUNDATIONS[sid], **SKILL_BILINGUAL_EXTRAS[sid]},
            "allCount": len(sk_all[sid]),
            "allExamsCount": all_exams_cnt,
            "allExamsRatePct": round(100 * all_exams_cnt / total_exams_count) if total_exams_count > 0 else 0,
            "mid1Count": sk_mid1[sid],
            "mid2Count": sk_mid2[sid],
            "finalCount": f_cnt,
            "distinctFinals": distinct_finals_cnt,
            "chapterFinals": ch_finals,
            "finalProbabilityPct": round(100 * distinct_finals_cnt / ch_finals) if ch_finals > 0 else 0,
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
    last5_total = sum(1 for q in clean_questions if q["term"].split("-")[0] in LAST5_YEARS)
    last5_solved = sum(
        1 for q in clean_questions if q["term"].split("-")[0] in LAST5_YEARS and "solution" in q
    )
    last10_total = sum(1 for q in clean_questions if q["term"].split("-")[0] in LAST10_YEARS)
    last10_solved = sum(
        1 for q in clean_questions if q["term"].split("-")[0] in LAST10_YEARS and "solution" in q
    )
    solved_total = sum(1 for q in clean_questions if "solution" in q)
    if SOLUTIONS_PATH.exists() and last5_solved != last5_total:
        missing_l5 = [
            q["id"]
            for q in clean_questions
            if q["term"].split("-")[0] in LAST5_YEARS and "solution" not in q
        ]
        raise SystemExit(f"Incomplete last-5-years solutions: {last5_solved}/{last5_total}, missing={missing_l5[:15]}")
    if SOLUTIONS_6_TO_10_PATH.exists() and last10_solved != last10_total:
        missing_l10 = [
            q["id"]
            for q in clean_questions
            if q["term"].split("-")[0] in LAST10_YEARS and "solution" not in q
        ]
        raise SystemExit(f"Incomplete last-10-years solutions: {last10_solved}/{last10_total}, missing={missing_l10[:15]}")
    if SOLUTIONS_OLDER_PATH.exists() and solved_total != len(clean_questions):
        missing_all = [q["id"] for q in clean_questions if "solution" not in q]
        raise SystemExit(
            f"Incomplete total solutions with solutions_older.json present: {solved_total}/{len(clean_questions)}, missing={missing_all[:15]}"
        )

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
            "solvedQuestionsCount": solved_total,
            "last5YearsTotal": last5_total,
            "last5YearsSolved": last5_solved,
            "last10YearsTotal": last10_total,
            "last10YearsSolved": last10_solved,
        },
        "constants": CONSTANTS_AND_CONVERSIONS,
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
        f"solved={solved_total} (last5={last5_solved}/{last5_total}, last10={last10_solved}/{last10_total}), "
        f"katex_checked={len(katex_items)} (0 errors)"
    )


if __name__ == "__main__":
    main()
