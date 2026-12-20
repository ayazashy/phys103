#!/usr/bin/env python3
"""Validate chapter lesson JSON files and build public/data/lessons.json atomically."""

from __future__ import annotations

import argparse
import importlib.util
import re
import sys
from pathlib import Path
from typing import Any

PIPELINE_DIR = Path(__file__).resolve().parent
if str(PIPELINE_DIR) not in sys.path:
    sys.path.insert(0, str(PIPELINE_DIR))

from config import REPO_ROOT, atomic_write_json, load_json

LESSONS_DIR = PIPELINE_DIR / "lessons"
EXAM_NIGHT_PATH = PIPELINE_DIR / "exam_night_data.json"
PUBLIC_DIR = REPO_ROOT / "public"
PHYS_DATA_PATH = PUBLIC_DIR / "data" / "phys103.json"
OUT_PATH = PUBLIC_DIR / "data" / "lessons.json"

DISPLAY_MATH_RE = re.compile(r"\$\$([^$]+)\$\$", re.S)
INLINE_MATH_RE = re.compile(r"(?<!\$)\$(?!\$)([^$\n]+)(?<!\$)\$(?!\$)")
EXPECTED_CHAPTERS = [f"ch{i}" for i in range(1, 11)]
ALLOWED_MINI_LABS = {"kinematics", "projectile", "incline", "collision"}


def _load_check_katex_batch():
    spec = importlib.util.spec_from_file_location("validate_mod", PIPELINE_DIR / "05_validate.py")
    if spec is None or spec.loader is None:
        raise RuntimeError("Could not load pipeline/05_validate.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.check_katex_batch


def _load_classify_all_questions():
    spec = importlib.util.spec_from_file_location("classify_ideas_mod", PIPELINE_DIR / "07_classify_ideas.py")
    if spec is None or spec.loader is None:
        raise RuntimeError("Could not load pipeline/07_classify_ideas.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.classify_all_questions


def _extract_prose_spans(field_id: str, text: str, spans: list[dict], errors: list[str]) -> None:
    if not isinstance(text, str) or not text:
        return
    clean = text.replace("\\$", "")
    without_display = DISPLAY_MATH_RE.sub("", clean)
    if without_display.count("$") % 2 != 0:
        errors.append(f"{field_id}: unbalanced '$' delimiter -> {text[:80]!r}")
        return
    for idx, m in enumerate(DISPLAY_MATH_RE.finditer(clean)):
        expr = m.group(1).strip()
        if expr:
            spans.append({"id": f"{field_id}:d{idx}", "expr": expr, "displayMode": True})
    for idx, m in enumerate(INLINE_MATH_RE.finditer(without_display)):
        expr = m.group(1).strip()
        if expr:
            spans.append({"id": f"{field_id}:i{idx}", "expr": expr, "displayMode": False})


def _check_figure(owner_id: str, fig_path: Any, errors: list[str]) -> None:
    if fig_path is None:
        return
    if not isinstance(fig_path, str) or not fig_path.strip():
        errors.append(f"{owner_id}: invalid figure path {fig_path!r}")
        return
    rel = fig_path.strip().lstrip("/").replace("/", "\\")
    disk_path = PUBLIC_DIR / Path(rel)
    if not disk_path.is_file():
        errors.append(f"{owner_id}: missing figure file under public/: {fig_path!r} ({disk_path})")


def _require_nonempty_str(owner_id: str, obj: dict, key: str, errors: list[str]) -> str:
    val = obj.get(key)
    if not isinstance(val, str) or not val.strip():
        errors.append(f"{owner_id}: missing or empty string field '{key}'")
        return ""
    return val


def validate_chapter(
    ch: Any,
    expected_id: str,
    questions_by_id: dict[str, dict],
    seen_step_ids: set[str],
    seen_qq_ids: set[str],
    katex_spans: list[dict],
    errors: list[str],
) -> tuple[int, int, int]:
    """Validate one chapter lesson object and collect KaTeX spans. Returns (steps, qqs, coord_qqs)."""
    ctx = expected_id
    if not isinstance(ch, dict):
        errors.append(f"{ctx}: chapter root must be an object")
        return (0, 0, 0)

    chapter_id = _require_nonempty_str(ctx, ch, "chapterId", errors)
    if chapter_id and chapter_id != expected_id:
        errors.append(f"{ctx}: chapterId '{chapter_id}' does not match filename '{expected_id}.json'")
    _require_nonempty_str(ctx, ch, "titleAr", errors)
    _require_nonempty_str(ctx, ch, "titleEn", errors)
    _require_nonempty_str(ctx, ch, "sections", errors)
    _require_nonempty_str(ctx, ch, "sourceSlides", errors)

    steps = ch.get("steps")
    if not isinstance(steps, list) or len(steps) == 0:
        errors.append(f"{ctx}: 'steps' must be a non-empty list")
        return (0, 0, 0)

    qq_total = 0
    coord_qq_total = 0

    for s_idx, step in enumerate(steps):
        s_ctx = f"{ctx}.steps[{s_idx}]"
        if not isinstance(step, dict):
            errors.append(f"{s_ctx}: step must be an object")
            continue

        step_id = _require_nonempty_str(s_ctx, step, "id", errors)
        if step_id:
            s_ctx = f"{ctx}:{step_id}"
            if step_id in seen_step_ids:
                errors.append(f"{s_ctx}: duplicate step id")
            seen_step_ids.add(step_id)

        order = step.get("order")
        if not isinstance(order, int) or isinstance(order, bool) or order < 1:
            errors.append(f"{s_ctx}: 'order' must be a positive integer")

        _require_nonempty_str(s_ctx, step, "section", errors)
        _require_nonempty_str(s_ctx, step, "skillId", errors)
        _require_nonempty_str(s_ctx, step, "titleAr", errors)
        _require_nonempty_str(s_ctx, step, "titleEn", errors)

        # pointsAr
        points = step.get("pointsAr")
        if not isinstance(points, list) or len(points) == 0:
            errors.append(f"{s_ctx}: 'pointsAr' must be a non-empty list")
        else:
            for p_idx, pt in enumerate(points):
                if not isinstance(pt, str) or not pt.strip():
                    errors.append(f"{s_ctx}.pointsAr[{p_idx}]: must be a non-empty string")
                else:
                    _extract_prose_spans(f"{s_ctx}:point{p_idx}", pt, katex_spans, errors)

        # terms
        terms = step.get("terms")
        if not isinstance(terms, list):
            errors.append(f"{s_ctx}: 'terms' must be a list")
        else:
            for t_idx, term in enumerate(terms):
                t_ctx = f"{s_ctx}.terms[{t_idx}]"
                if not isinstance(term, dict):
                    errors.append(f"{t_ctx}: must be an object")
                    continue
                sym = _require_nonempty_str(t_ctx, term, "symbol", errors)
                _require_nonempty_str(t_ctx, term, "ar", errors)
                _require_nonempty_str(t_ctx, term, "en", errors)
                if "unit" in term and term["unit"] is not None and not isinstance(term["unit"], str):
                    errors.append(f"{t_ctx}: 'unit' must be a string")
                if sym:
                    if "$" in sym:
                        errors.append(f"{t_ctx}: 'symbol' must be raw LaTeX without '$': {sym!r}")
                    else:
                        katex_spans.append({"id": f"{t_ctx}:symbol", "expr": sym.strip(), "displayMode": False})

        # optional formula
        if "formula" in step and step["formula"] is not None:
            formula = step["formula"]
            if not isinstance(formula, str) or not formula.strip():
                errors.append(f"{s_ctx}: 'formula' must be a non-empty string when present")
            elif "$" in formula:
                errors.append(f"{s_ctx}: 'formula' must be raw LaTeX without '$': {formula!r}")
            else:
                katex_spans.append({"id": f"{s_ctx}:formula", "expr": formula.strip(), "displayMode": True})

        # optional figure
        if "figure" in step and step["figure"] is not None:
            _check_figure(s_ctx, step["figure"], errors)

        # optional miniLab
        if "miniLab" in step and step["miniLab"] is not None:
            ml = step["miniLab"]
            if not isinstance(ml, str) or ml not in ALLOWED_MINI_LABS:
                errors.append(
                    f"{s_ctx}: invalid 'miniLab' {ml!r}, expected one of {sorted(ALLOWED_MINI_LABS)}"
                )

        # optional miniExample
        if "miniExample" in step and step["miniExample"] is not None:
            ex = step["miniExample"]
            ex_ctx = f"{s_ctx}.miniExample"
            if not isinstance(ex, dict):
                errors.append(f"{ex_ctx}: must be an object")
            else:
                prob = _require_nonempty_str(ex_ctx, ex, "problemAr", errors)
                if prob:
                    _extract_prose_spans(f"{ex_ctx}:problemAr", prob, katex_spans, errors)
                ex_steps = ex.get("stepsAr")
                if not isinstance(ex_steps, list) or len(ex_steps) == 0:
                    errors.append(f"{ex_ctx}: 'stepsAr' must be a non-empty list")
                else:
                    for ei, est in enumerate(ex_steps):
                        if not isinstance(est, str) or not est.strip():
                            errors.append(f"{ex_ctx}.stepsAr[{ei}]: must be a non-empty string")
                        else:
                            _extract_prose_spans(f"{ex_ctx}:step{ei}", est, katex_spans, errors)
                ans = _require_nonempty_str(ex_ctx, ex, "answerAr", errors)
                if ans:
                    _extract_prose_spans(f"{ex_ctx}:answerAr", ans, katex_spans, errors)

        # quickChecks
        qqs = step.get("quickChecks")
        if not isinstance(qqs, list):
            errors.append(f"{s_ctx}: 'quickChecks' must be a list")
        else:
            if len(qqs) > 2:
                errors.append(f"{s_ctx}: has {len(qqs)} quickChecks (max allowed is 2)")
            for q_idx, qq in enumerate(qqs):
                qq_ctx = f"{s_ctx}.quickChecks[{q_idx}]"
                if not isinstance(qq, dict):
                    errors.append(f"{qq_ctx}: must be an object")
                    continue
                qq_id = _require_nonempty_str(qq_ctx, qq, "id", errors)
                if qq_id:
                    qq_ctx = f"{ctx}:{qq_id}"
                    if qq_id in seen_qq_ids:
                        errors.append(f"{qq_ctx}: duplicate quickCheck id")
                    seen_qq_ids.add(qq_id)
                _require_nonempty_str(qq_ctx, qq, "label", errors)
                in_slides = qq.get("inCoordinatorSlides")
                if not isinstance(in_slides, bool):
                    errors.append(f"{qq_ctx}: 'inCoordinatorSlides' must be a boolean")
                stem = _require_nonempty_str(qq_ctx, qq, "stem", errors)
                if stem:
                    _extract_prose_spans(f"{qq_ctx}:stem", stem, katex_spans, errors)
                if "figure" in qq and qq["figure"] is not None:
                    _check_figure(qq_ctx, qq["figure"], errors)

                options = qq.get("options")
                opt_keys: list[str] = []
                if not isinstance(options, list) or len(options) < 2:
                    errors.append(f"{qq_ctx}: 'options' must be a list with at least 2 items")
                else:
                    for oi, opt in enumerate(options):
                        o_ctx = f"{qq_ctx}.options[{oi}]"
                        if not isinstance(opt, dict):
                            errors.append(f"{o_ctx}: must be an object")
                            continue
                        okey = _require_nonempty_str(o_ctx, opt, "key", errors)
                        if okey:
                            if okey in opt_keys:
                                errors.append(f"{o_ctx}: duplicate option key '{okey}'")
                            opt_keys.append(okey)
                        otext = opt.get("text")
                        ofig = opt.get("figure")
                        if ofig is not None:
                            _check_figure(o_ctx, ofig, errors)
                        if (not isinstance(otext, str) or not otext.strip()) and not ofig:
                            errors.append(f"{o_ctx}: option must have non-empty 'text' or 'figure'")
                        elif isinstance(otext, str) and otext.strip():
                            _extract_prose_spans(f"{o_ctx}:text", otext, katex_spans, errors)

                correct = _require_nonempty_str(qq_ctx, qq, "correctOption", errors)
                if correct and opt_keys and correct not in opt_keys:
                    errors.append(f"{qq_ctx}: correctOption '{correct}' not in options keys {opt_keys}")

                expl = _require_nonempty_str(qq_ctx, qq, "explanationAr", errors)
                if expl:
                    _extract_prose_spans(f"{qq_ctx}:explanationAr", expl, katex_spans, errors)

                qq_total += 1
                if in_slides is True:
                    coord_qq_total += 1

        # linkedQuestionIds
        linked = step.get("linkedQuestionIds")
        if not isinstance(linked, list):
            errors.append(f"{s_ctx}: 'linkedQuestionIds' must be a list")
        else:
            for li, qid in enumerate(linked):
                if not isinstance(qid, str) or not qid.strip():
                    errors.append(f"{s_ctx}.linkedQuestionIds[{li}]: must be a non-empty string")
                    continue
                q_obj = questions_by_id.get(qid)
                if q_obj is None:
                    errors.append(f"{s_ctx}: linkedQuestionId '{qid}' not found in phys103.json")
                elif q_obj.get("chapterId") != expected_id:
                    errors.append(
                        f"{s_ctx}: linkedQuestionId '{qid}' has chapterId '{q_obj.get('chapterId')}', expected '{expected_id}'"
                    )

    return (len(steps), qq_total, coord_qq_total)


def build_lessons(chapter_ids: list[str], *, dry_run: bool = False) -> None:
    phys_data = load_json(PHYS_DATA_PATH)
    if not phys_data or not isinstance(phys_data.get("questions"), list):
        raise SystemExit(f"Failed to load questions from {PHYS_DATA_PATH}")
    questions_by_id = {q["id"]: q for q in phys_data["questions"] if isinstance(q, dict) and "id" in q}

    errors: list[str] = []
    chapters: list[dict] = []
    katex_spans: list[dict] = []
    seen_step_ids: set[str] = set()
    seen_qq_ids: set[str] = set()

    total_steps = 0
    total_qqs = 0
    coord_qqs = 0

    for cid in chapter_ids:
        path = LESSONS_DIR / f"{cid}.json"
        if not path.is_file():
            errors.append(f"{cid}: missing lesson file {path}")
            continue
        ch_data = load_json(path)
        s_cnt, q_cnt, c_cnt = validate_chapter(
            ch_data, cid, questions_by_id, seen_step_ids, seen_qq_ids, katex_spans, errors
        )
        total_steps += s_cnt
        total_qqs += q_cnt
        coord_qqs += c_cnt
        if isinstance(ch_data, dict):
            chapters.append(ch_data)

    # Optional exam_night_data.json
    exam_night_out: dict[str, Any] | None = None
    if EXAM_NIGHT_PATH.is_file():
        raw_en = load_json(EXAM_NIGHT_PATH)
        if not isinstance(raw_en, dict):
            errors.append(f"exam_night_data.json: root must be an object")
        else:
            exam_night_out = {}
            for cid, cdata in raw_en.items():
                en_ctx = f"examNight.{cid}"
                if cid not in EXPECTED_CHAPTERS:
                    errors.append(f"{en_ctx}: unexpected chapter id '{cid}'")
                    continue
                if not isinstance(cdata, dict):
                    errors.append(f"{en_ctx}: must be an object")
                    continue
                traps = cdata.get("examTraps", [])
                if not isinstance(traps, list):
                    errors.append(f"{en_ctx}: 'examTraps' must be a list")
                    traps = []
                else:
                    for t_idx, trap in enumerate(traps):
                        t_ctx = f"{en_ctx}.examTraps[{t_idx}]"
                        if not isinstance(trap, dict):
                            errors.append(f"{t_ctx}: must be an object")
                            continue
                        title_ar = _require_nonempty_str(t_ctx, trap, "titleAr", errors)
                        detail_ar = _require_nonempty_str(t_ctx, trap, "detailAr", errors)
                        if title_ar:
                            _extract_prose_spans(f"{t_ctx}:titleAr", title_ar, katex_spans, errors)
                        if detail_ar:
                            _extract_prose_spans(f"{t_ctx}:detailAr", detail_ar, katex_spans, errors)
                suggested = cdata.get("suggestedProblems", [])
                if not isinstance(suggested, list) or not all(
                    isinstance(n, int) and not isinstance(n, bool) and n > 0 for n in suggested
                ):
                    errors.append(f"{en_ctx}: 'suggestedProblems' must be a list of positive integers")
                exam_night_out[cid] = {
                    "examTraps": traps,
                    "suggestedProblems": suggested,
                }

    # Batch KaTeX validation via 05_validate.check_katex_batch
    if katex_spans:
        check_katex_batch = _load_check_katex_batch()
        katex_errors = check_katex_batch(katex_spans)
        for span_id, msg in katex_errors.items():
            errors.append(f"katex_error[{span_id}]: {msg}")

    if errors:
        print(f"[build_lessons] FAILED with {len(errors)} error(s):", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        raise SystemExit(1)

    total_exams = len(phys_data.get("exams", []))
    total_finals = sum(1 for e in phys_data.get("exams", []) if e.get("examType") == "final")

    if len(chapters) == len(EXPECTED_CHAPTERS):
        classify_all_questions = _load_classify_all_questions()
        _, step_stats, chapter_stats = classify_all_questions(phys_data, chapters)
        total_assigned = 0
        for ch in chapters:
            cid = ch["chapterId"]
            ch["examStats"] = chapter_stats[cid]
            for st in ch["steps"]:
                st["examStats"] = step_stats[st["id"]]
                total_assigned += st["examStats"]["totalQuestions"]
        if total_assigned != len(phys_data["questions"]):
            raise SystemExit(
                f"[build_lessons] Idea stats mismatch: assigned={total_assigned} != total={len(phys_data['questions'])}"
            )

    payload: dict[str, Any] = {
        "meta": {
            "totalChapters": len(chapters),
            "totalSteps": total_steps,
            "totalQuickChecks": total_qqs,
            "coordinatorQuickChecks": coord_qqs,
            "totalExams": total_exams,
            "totalFinals": total_finals,
        },
        "chapters": chapters,
    }
    if exam_night_out is not None:
        payload["examNight"] = exam_night_out

    if dry_run:
        print(
            f"[build_lessons] DRY-RUN OK | chapters={len(chapters)} steps={total_steps} "
            f"quickChecks={total_qqs} coordinatorQuickChecks={coord_qqs} katexSpans={len(katex_spans)}"
        )
        return

    atomic_write_json(OUT_PATH, payload)
    print(
        f"[build_lessons] WROTE {OUT_PATH} | chapters={len(chapters)} steps={total_steps} "
        f"quickChecks={total_qqs} coordinatorQuickChecks={coord_qqs} katexSpans={len(katex_spans)}"
    )


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument(
        "--chapters",
        help="Comma-separated chapter IDs to validate (e.g. ch1,ch2). Defaults to ch1..ch10.",
    )
    ap.add_argument("--dry-run", action="store_true", help="Validate without writing public/data/lessons.json")
    args = ap.parse_args()

    if args.chapters:
        chapter_ids = [c.strip() for c in args.chapters.split(",") if c.strip()]
    else:
        chapter_ids = EXPECTED_CHAPTERS

    build_lessons(chapter_ids, dry_run=args.dry_run)


if __name__ == "__main__":
    main()
