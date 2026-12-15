#!/usr/bin/env python3
"""Stage 3: Parse Unlimited-OCR 2 Markdown/blocks into structured questions and extract visual answer keys."""

import argparse
import re
from pathlib import Path
from typing import Any

import cv2
import numpy as np
from bs4 import BeautifulSoup

from config import (
    MANIFEST_PATH,
    MD_DIR,
    PAGES_DIR,
    PARSED_DIR,
    atomic_write_json,
    load_json,
    select_manifest_entries,
)

# Regex helpers for numbered questions and inline/multiline MCQ options
Q_START_RE = re.compile(r"^\s*(\d{1,2})\s*[\)\.\-]\s+(.*\S)\s*$")
OPT_MARKER_RE = re.compile(r"(?:^|\s)([A-Ea-e])\s*[\)\.]\s+")
IMG_MD_RE = re.compile(r"!\[\]\((page\d+_\d+_\d+_\d+_\d+\.jpg)\)")
KEY_CELL_RE = re.compile(r"\bQ\.?\s*(\d{1,2})\b", re.I)
CONST_LINE_RE = re.compile(r"(Take\s+g\s*=.*|Constants?\s*:.*|1\s*mi\s*=\s*1609\s*m.*)", re.I)

CHAPTER_RULES: list[tuple[str, list[str]]] = [
    ("ch1", ["dimension", "mlt", "unit", "km/h", "convert", "significant figure"]),
    ("ch3", ["vector", "east of", "north of", "quadrant", "magnitude and direction", "resultant", "i +", "j)", "î", "ĵ"]),
    ("ch4", ["projectile", "cliff", "volcano", "horizontal distance", "time of flight", "trajectory", "centripetal acceleration", "moves in the xy"]),
    ("ch2", ["initial velocity", "accelerates uniformly", "thrown vertically", "thrown straight", "dropped", "balloon", "runway", "maximum height", "stops", "x =", "x_0"]),
    ("ch6", ["banked", "unbanked", "conical pendulum", "circular path", "circular motion", "horizontal frictionless table", "centripetal force"]),
    ("ch5", ["inclined", "frictionless", "pulley", "tension", "coefficient of", "static friction", "kinetic friction", "blocks are connected", "normal force", "massless rope"]),
    ("ch8", ["mechanical energy", "conserved", "isolated system", "power", "motor", "conservative", "nonconservative", "skier", "pendulum", "bottom of the ramp"]),
    ("ch7", ["work done", "spring", "hooke", "force acting on a particle varies", "force constant", "compression", "kinetic energy"]),
    ("ch9", ["impulse", "momentum", "collision", "elastic", "inelastic", "sticks to", "recoil", "billiard", "racquet"]),
    ("ch11", ["seesaw", "angular momentum", "balance", "equilibrium", "torque", "stubborn screw", "moment of inertia"]),
    ("ch10", ["angular velocity", "angular acceleration", "angular speed", "rotating", "rev/min", "rad/s", "wheel", "rotates through"]),
]


def classify_chapter(stem: str, exam_type: str) -> tuple[str, str]:
    """Classify a question into ch1..ch11 using physics keyword heuristics."""
    low = stem.lower()
    scores: dict[str, int] = {}
    for ch, kws in CHAPTER_RULES:
        hits = sum(1 for kw in kws if kw in low)
        if hits:
            scores[ch] = hits
    if not scores:
        fallback = {"mid1": "ch2", "mid2": "ch5", "final": "ch9"}.get(exam_type, "ch1")
        return fallback, "low"
    best_ch = max(scores, key=lambda c: scores[c])
    conf = "high" if scores[best_ch] >= 2 else "medium"
    return best_ch, conf


def split_stem_and_options(text_block: str, fig_map: dict[str, str]) -> tuple[str, list[dict], list[str]]:
    """Separate stem text, attached figures, and A-E options from a question block."""
    stem_figs: list[str] = []
    # Extract markdown image refs first
    def _collect_img(m: re.Match) -> str:
        ref = m.group(1)
        if ref in fig_map:
            stem_figs.append(fig_map[ref])
        return ""

    cleaned = IMG_MD_RE.sub(_collect_img, text_block).strip()
    matches = list(OPT_MARKER_RE.finditer(cleaned))
    if len(matches) < 2:
        return cleaned, [], stem_figs

    # Keep only ascending option sequences (A, B, C, D[, E])
    seq: list[re.Match] = []
    expected_ord = ord("A")
    for m in matches:
        ch = m.group(1).upper()
        if ord(ch) == expected_ord:
            seq.append(m)
            expected_ord += 1
        elif ch == "A" and not seq:
            seq = [m]
            expected_ord = ord("B")

    if len(seq) < 3:
        return cleaned, [], stem_figs

    stem = cleaned[: seq[0].start()].strip()
    options = []
    for idx, m in enumerate(seq):
        start = m.end()
        end = seq[idx + 1].start() if idx + 1 < len(seq) else len(cleaned)
        opt_txt = re.sub(r"\s+", " ", cleaned[start:end]).strip()
        options.append({"key": m.group(1).upper(), "text": opt_txt})
    return stem, options, stem_figs


def extract_standalone_keys(md_text: str) -> dict[int, str]:
    """Parse Q.1..Q.N -> answer letter from standalone answer-key grid tables."""
    keys: dict[int, str] = {}
    soup = BeautifulSoup(md_text, "html.parser")
    for table in soup.find_all("table"):
        rows = table.find_all("tr")
        for r_idx, tr in enumerate(rows):
            cells = [re.sub(r"\s+", " ", td.get_text(" ", strip=True)) for td in tr.find_all(["th", "td"])]
            q_nums = [int(KEY_CELL_RE.search(c).group(1)) if KEY_CELL_RE.search(c) else None for c in cells]
            if any(q_nums) and r_idx + 1 < len(rows):
                next_cells = [re.sub(r"\s+", " ", td.get_text(" ", strip=True)) for td in rows[r_idx + 1].find_all(["th", "td"])]
                for c_idx, qn in enumerate(q_nums):
                    if qn is not None and c_idx < len(next_cells):
                        ans_m = re.match(r"^\s*([A-E])\s*$", next_cells[c_idx], re.I)
                        if ans_m:
                            keys[qn] = ans_m.group(1).upper()
    return keys


def detect_visual_answer_and_handwriting(
    page_img_path: Path,
    norm_bbox: list[int] | None,
    options: list[dict],
) -> dict[str, Any]:
    """Inspect rendered page crop for yellow highlights, red answer text, or handwritten pen ink."""
    if not page_img_path.exists() or not options:
        return {"correctOption": None, "answerSource": "missing", "hasHandwriting": False}

    img = cv2.imread(str(page_img_path))
    if img is None:
        return {"correctOption": None, "answerSource": "missing", "hasHandwriting": False}

    h, w = img.shape[:2]
    if norm_bbox and len(norm_bbox) == 4:
        x1 = max(0, int(norm_bbox[0] * w / 1000.0))
        y1 = max(0, int(norm_bbox[1] * h / 1000.0))
        x2 = min(w, int(norm_bbox[2] * w / 1000.0))
        y2 = min(h, int(norm_bbox[3] * h / 1000.0))
        roi = img[y1:y2, x1:x2] if (x2 > x1 + 10 and y2 > y1 + 10) else img
    else:
        roi = img

    hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
    # Blue/purple ink handwriting mask
    blue_mask = cv2.inRange(hsv, np.array([95, 45, 30]), np.array([145, 255, 225]))
    blue_ratio = float(np.count_nonzero(blue_mask)) / max(1, blue_mask.size)
    has_handwriting = blue_ratio > 0.0015

    if has_handwriting:
        return {"correctOption": None, "answerSource": "unverified_handwriting", "hasHandwriting": True}

    # Check bottom option band (lower 45% of question box or full roi) across columns/rows
    rh, rw = roi.shape[:2]
    opt_roi = roi[int(rh * 0.45) :, :] if rh > 40 else roi
    opt_hsv = cv2.cvtColor(opt_roi, np.HSV if hasattr(cv2, "HSV") else cv2.COLOR_BGR2HSV)

    yellow_mask = cv2.inRange(opt_hsv, np.array([18, 65, 170]), np.array([38, 255, 255]))
    red_mask1 = cv2.inRange(opt_hsv, np.array([0, 80, 70]), np.array([10, 255, 255]))
    red_mask2 = cv2.inRange(opt_hsv, np.array([170, 80, 70]), np.array([180, 255, 255]))
    red_mask = cv2.bitwise_or(red_mask1, red_mask2)

    # Heuristic band scoring per option index when options sit side-by-side or stacked
    n_opts = len(options)
    y_total = int(np.count_nonzero(yellow_mask))
    r_total = int(np.count_nonzero(red_mask))

    def best_slice(mask: np.ndarray, min_pixels: int) -> int | None:
        if int(np.count_nonzero(mask)) < min_pixels:
            return None
        col_w = max(1, mask.shape[1] // n_opts)
        row_h = max(1, mask.shape[0] // n_opts)
        col_scores = [int(np.count_nonzero(mask[:, i * col_w : (i + 1) * col_w])) for i in range(n_opts)]
        row_scores = [int(np.count_nonzero(mask[i * row_h : (i + 1) * row_h, :])) for i in range(n_opts)]
        scores = col_scores if max(col_scores) >= max(row_scores) else row_scores
        best_i = int(np.argmax(scores))
        if scores[best_i] < min_pixels:
            return None
        # Ambiguity check: second best must not rival best
        sorted_s = sorted(scores, reverse=True)
        if len(sorted_s) > 1 and sorted_s[1] > sorted_s[0] * 0.75:
            return None
        return best_i

    if y_total >= 120:
        idx = best_slice(yellow_mask, 80)
        if idx is not None:
            return {"correctOption": options[idx]["key"], "answerSource": "highlight_yellow", "hasHandwriting": False}
        return {"correctOption": None, "answerSource": "ambiguous_highlight", "hasHandwriting": False}

    if r_total >= 40:
        idx = best_slice(red_mask, 25)
        if idx is not None:
            return {"correctOption": options[idx]["key"], "answerSource": "red_text", "hasHandwriting": False}
        return {"correctOption": None, "answerSource": "ambiguous_red_text", "hasHandwriting": False}

    return {"correctOption": None, "answerSource": "missing", "hasHandwriting": False}


def parse_exam(entry: dict) -> dict:
    exam_id = entry["exam_id"]
    md_file = MD_DIR / f"{exam_id}.md"
    blocks_file = PARSED_DIR / f"{exam_id}.blocks.json"
    figs_file = PARSED_DIR / f"{exam_id}.figures.json"

    if not md_file.exists():
        raise SystemExit(f"Markdown missing for {exam_id}. Run 03_postprocess.py first.")

    md_text = md_file.read_text(encoding="utf-8")
    blocks = load_json(blocks_file, [])
    figures = load_json(figs_file, [])
    fig_map = {f["markdown_ref"]: f["public_path"] for f in figures if f.get("ok") and not f.get("is_blank")}

    if entry.get("is_answer_key"):
        keys = extract_standalone_keys(md_text)
        out = {"exam_id": exam_id, "term": entry["term"], "keys": {str(k): v for k, v in sorted(keys.items())}}
        atomic_write_json(PARSED_DIR / f"{exam_id}.keys.json", out)
        return {"exam_id": exam_id, "kind": "answer_key", "count": len(keys)}

    constants: list[str] = []
    for m in CONST_LINE_RE.finditer(md_text):
        val = re.sub(r"\s+", " ", m.group(1)).strip()
        if val and val not in constants:
            constants.append(val)

    questions: list[dict] = []

    # 1) Parse HTML tables if present
    soup = BeautifulSoup(md_text, "html.parser")
    table_blocks = [b for b in blocks if b.get("label") in ("table", "cross_table", "append_table")]
    for t_idx, table in enumerate(soup.find_all("table")):
        t_bbox = table_blocks[t_idx].get("bbox") if t_idx < len(table_blocks) else None
        t_page = table_blocks[t_idx].get("page", 1) if t_idx < len(table_blocks) else 1
        rows = table.find_all("tr")
        for r_idx, tr in enumerate(rows):
            cells = [td.get_text(" ", strip=True) for td in tr.find_all(["th", "td"])]
            if len(cells) < 2:
                continue
            q_m = re.match(r"^\s*(\d{1,2})\s*$", cells[0])
            if not q_m:
                continue
            qn = int(q_m.group(1))
            cell_html = "".join(str(td) for td in tr.find_all(["th", "td"])[1:])
            # Preserve markdown image markers if BeautifulSoup kept them as text
            cell_txt = " ".join(cells[1:])
            stem, options, stem_figs = split_stem_and_options(cell_txt, fig_map)
            if not stem:
                continue
            ch_id, ch_conf = classify_chapter(stem, entry["exam_type"])
            # Approximate row vertical band inside table bbox
            row_bbox = None
            if t_bbox and len(rows) > 0:
                ty1, ty2 = t_bbox[1], t_bbox[3]
                span = max(1, ty2 - ty1)
                ry1 = int(ty1 + span * (r_idx / len(rows)))
                ry2 = int(ty1 + span * ((r_idx + 1) / len(rows)))
                row_bbox = [t_bbox[0], ry1, t_bbox[2], ry2]

            vis = detect_visual_answer_and_handwriting(PAGES_DIR / exam_id / f"page_{t_page:04d}.jpg", row_bbox, options)
            questions.append({
                "id": f"{exam_id}_q{qn}",
                "examId": exam_id,
                "examType": entry["exam_type"],
                "term": entry["term"],
                "qNumber": qn,
                "kind": "mcq" if len(options) >= 3 else "written",
                "stem": stem,
                "stemFigures": stem_figs,
                "options": options,
                "correctOption": vis["correctOption"],
                "answerSource": vis["answerSource"],
                "hasHandwriting": vis["hasHandwriting"],
                "chapterId": ch_id,
                "chapterConfidence": ch_conf,
                "constants": constants,
                "sourcePage": t_page,
                "rawCellHtmlLen": len(cell_html),
            })

    # 2) Parse numbered-list text blocks if table parser found none
    if not questions:
        # Remove HTML tables from plain text fallback
        plain = re.sub(r"<table\b.*?</table>", "\n", md_text, flags=re.S | re.I)
        lines = plain.splitlines()
        cur_qn = None
        cur_buf: list[str] = []

        def flush_q(qn: int | None, buf: list[str]):
            if qn is None or not buf:
                return
            joined = "\n".join(buf).strip()
            stem, options, stem_figs = split_stem_and_options(joined, fig_map)
            if not stem:
                return
            ch_id, ch_conf = classify_chapter(stem, entry["exam_type"])
            # Try matching page from stem_figs or fallback page 2
            pg = 2 if entry["page_count"] > 1 else 1
            if stem_figs:
                pm = re.search(r"/p(\d+)_", stem_figs[0])
                if pm:
                    pg = int(pm.group(1))
            vis = detect_visual_answer_and_handwriting(PAGES_DIR / exam_id / f"page_{pg:04d}.jpg", None, options)
            questions.append({
                "id": f"{exam_id}_q{qn}",
                "examId": exam_id,
                "examType": entry["exam_type"],
                "term": entry["term"],
                "qNumber": qn,
                "kind": "mcq" if len(options) >= 3 else "written",
                "stem": stem,
                "stemFigures": stem_figs,
                "options": options,
                "correctOption": vis["correctOption"],
                "answerSource": vis["answerSource"],
                "hasHandwriting": vis["hasHandwriting"],
                "chapterId": ch_id,
                "chapterConfidence": ch_conf,
                "constants": constants,
                "sourcePage": pg,
            })

        for line in lines:
            m = Q_START_RE.match(line)
            if m:
                flush_q(cur_qn, cur_buf)
                cur_qn = int(m.group(1))
                cur_buf = [m.group(2)]
            elif cur_qn is not None:
                cur_buf.append(line)
        flush_q(cur_qn, cur_buf)

    # Pair standalone answer key file if one exists (e.g., mid1_44-1-ans)
    ans_key_path = PARSED_DIR / f"{exam_id}-ans.keys.json"
    if ans_key_path.exists():
        key_map = load_json(ans_key_path, {}).get("keys", {})
        for q in questions:
            k = key_map.get(str(q["qNumber"]))
            if k:
                q["correctOption"] = k
                q["answerSource"] = "official_key_pdf"

    # Sort out-of-order pages by qNumber and detect gaps/duplicates
    questions.sort(key=lambda q: q["qNumber"])
    q_nums = [q["qNumber"] for q in questions]
    gaps = []
    if q_nums:
        expected = set(range(1, max(q_nums) + 1))
        gaps = sorted(expected - set(q_nums))

    out = {
        "exam_id": exam_id,
        "exam_type": entry["exam_type"],
        "term": entry["term"],
        "constants": constants,
        "question_count": len(questions),
        "numbering_gaps": gaps,
        "questions": questions,
    }
    atomic_write_json(PARSED_DIR / f"{exam_id}.questions.json", out)
    return {"exam_id": exam_id, "kind": "exam", "count": len(questions), "gaps": gaps}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pilot", action="store_true", help="Parse pilot exams")
    ap.add_argument("--all", action="store_true", help="Parse all post-processed exams")
    ap.add_argument("--id", action="append", dest="ids", help="Parse specific exam_id")
    args = ap.parse_args()

    manifest = load_json(MANIFEST_PATH)
    if not manifest:
        raise SystemExit("manifest.json missing. Run 01_render.py first.")
    selected = select_manifest_entries(manifest, pilot=args.pilot, all_docs=args.all, ids=args.ids)

    # Parse standalone answer keys first so paired exams can pick them up immediately
    selected.sort(key=lambda e: (0 if e.get("is_answer_key") else 1, e["exam_id"]))
    for entry in selected:
        if not (MD_DIR / f"{entry['exam_id']}.md").exists():
            print(f"  [skip] {entry['exam_id']:<28} (no markdown)")
            continue
        res = parse_exam(entry)
        extra = f" | gaps={res['gaps']}" if res.get("gaps") else ""
        print(f"  [parse] {res['exam_id']:<28} {res['kind']:<10} count={res['count']:2d}{extra}")


if __name__ == "__main__":
    main()
