#!/usr/bin/env python3
"""Track A: Geometry-aware native PDF extractor for digital PHYS 103 exams and answer-key grids."""

import argparse
import importlib
import re
from collections import Counter
from pathlib import Path
from typing import Any

import numpy as np
import pymupdf
from PIL import Image

from config import (
    ARCHIVE_DIR,
    FIGURES_DIR,
    MANIFEST_PATH,
    PARSED_DIR,
    atomic_write_json,
    load_json,
    select_manifest_entries,
)

parse_mod = importlib.import_module("04_parse")

Q_INLINE_START_RE = re.compile(r"^\s*(?:Q\.?\s*)?(\d{1,2})\s*[\)\.\-]\s*(.*\S)\s*$", re.I)
Q_NUM_ONLY_RE = re.compile(r"^\s*(\d{1,2})\.?\s*$")
KEY_CELL_RE = re.compile(r"\bQ\.?\s*(\d{1,2})\b", re.I)
OPT_TOKEN_RE = re.compile(r"^([A-Ea-e])\s*[\)\.]\s*(.*)$")
OPT_HYPHEN_TOKEN_RE = re.compile(r"^([A-Ea-e])\s*-\s*(.+)$")
OPT_INLINE_RE = re.compile(r"(?:^|\s)([A-Ea-e])\s*[\)\.]\s*")
OPT_HYPHEN_INLINE_RE = re.compile(r"(?:^|\s)([A-Ea-e])\s*-(?=\s*[\d\-+\(A-Za-z])")
CONST_LINE_RE = re.compile(r"(Take\s+g\s*=.*|Constants?\s*:.*|1\s*mi\s*=\s*1609\s*m.*)", re.I)

# Broken CID/Symbol/Equation font detectors (excludes standard Latin, Arabic 0600-06FF, math/punct 2000-2BFF)
GARBLED_UNICODE_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ufffd\uf000-\uf8ff\u0700-\u1fff]")
GARBLED_EQ_RE = re.compile(
    r"(?:\"\s*\$\s*%|\$\s*=\s*&|&\s*'\s*\(|'\s*\(\s*\)|"
    r"'?\s*=\s*\(\s*\*\.|\(\*\.\s*,|−\.\.\s*,|"
    r"[=+\-]\s*[\"#$%&']{2,}|[\"'`]\s*[+\-−]\s*[\"'`])"
)
MISSING_EXPR_RE = re.compile(r"(?:given\s+by|equation|position|velocity|acceleration)\s*[:=]?\s*(?:,|and\s*,|\.\s*What)", re.I)
SPACED_GARBLE_RE = re.compile(r"(?:\b[A-Za-z]\s+){4,}[A-Za-z]\b")


def has_garbled_math(text: str) -> bool:
    """Return True if text contains broken Symbol/CID math glyphs or missing inline formulas."""
    if not text:
        return False
    # Allow Arabic block 0600-06FF; check anything in 0700-1FFF or private use / replacement
    if GARBLED_UNICODE_RE.search(text):
        return True
    if GARBLED_EQ_RE.search(text):
        return True
    if MISSING_EXPR_RE.search(text):
        return True
    if SPACED_GARBLE_RE.search(text):
        return True
    return False


def is_red_rgb(color_int: int) -> bool:
    r = (color_int >> 16) & 0xFF
    g = (color_int >> 8) & 0xFF
    b = color_int & 0xFF
    return r >= 155 and g <= 85 and b <= 85


def get_yellow_rects(page: pymupdf.Page) -> list[pymupdf.Rect]:
    """Collect yellow highlight rectangles from vector fills and PDF highlight annotations."""
    rects: list[pymupdf.Rect] = []
    for d in page.get_drawings() or []:
        fill = d.get("fill")
        rect = d.get("rect")
        if fill and len(fill) == 3 and rect:
            rf, gf, bf = fill
            if rf >= 0.78 and gf >= 0.68 and bf <= 0.45 and rect.width > 8 and rect.height > 6:
                rects.append(pymupdf.Rect(rect))
    for annot in page.annots() or []:
        if annot.type[0] == 8:
            rects.append(pymupdf.Rect(annot.rect))
    return rects


def detect_header_image_xrefs(doc: pymupdf.Document) -> set[int]:
    """Identify repeated header logos / tiled watermarks across pages."""
    xref_pages: dict[int, set[int]] = {}
    for pno in range(doc.page_count):
        for im in doc[pno].get_images(full=False):
            xref_pages.setdefault(im[0], set()).add(pno)
    return {
        x
        for x, pgs in xref_pages.items()
        if doc.page_count >= 2 and len(pgs) >= max(2, doc.page_count // 2)
    }


def extract_page_figures(
    page: pymupdf.Page,
    page_num: int,
    exam_id: str,
    ignore_xrefs: set[int],
) -> list[dict[str, Any]]:
    """Cluster nearby diagram images and render crisp 2.5x WebP crops."""
    pw, ph = page.rect.width, page.rect.height
    raw_rects: list[pymupdf.Rect] = []

    for im in page.get_images(full=False):
        xref = im[0]
        if xref in ignore_xrefs:
            continue
        for r in page.get_image_rects(xref):
            if r.width < 18 or r.height < 18:
                continue
            if r.width > pw * 0.75 or r.height > ph * 0.55:
                continue
            if r.y1 < 120 and page_num == 1:
                continue
            if abs(r.width - r.height) < 5 and r.width > 300:
                continue
            raw_rects.append(pymupdf.Rect(r))

    merged: list[pymupdf.Rect] = []
    for r in sorted(raw_rects, key=lambda x: (x.y0, x.x0)):
        placed = False
        for idx, m in enumerate(merged):
            if pymupdf.Rect(m.x0 - 25, m.y0 - 20, m.x1 + 25, m.y1 + 20).intersects(r):
                merged[idx] = m | r
                placed = True
                break
        if not placed:
            merged.append(r)

    figures: list[dict[str, Any]] = []
    out_dir = FIGURES_DIR / exam_id
    for idx, r in enumerate(merged, 1):
        if r.width > pw * 0.85 or r.height > ph * 0.58:
            continue
        clip = pymupdf.Rect(max(0, r.x0 - 5), max(0, r.y0 - 5), min(pw, r.x1 + 5), min(ph, r.y1 + 5))
        pix = page.get_pixmap(clip=clip, matrix=pymupdf.Matrix(2.5, 2.5), alpha=False)
        im = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        if float(np.std(np.asarray(im, dtype=np.float32))) < 4.0:
            continue
        out_dir.mkdir(parents=True, exist_ok=True)
        fname = f"p{page_num}_{idx}.webp"
        im.save(out_dir / fname, format="WEBP", quality=92)
        figures.append({
            "page": page_num,
            "rect": [round(clip.x0, 1), round(clip.y0, 1), round(clip.x1, 1), round(clip.y1, 1)],
            "cx": (clip.x0 + clip.x1) / 2.0,
            "cy": (clip.y0 + clip.y1) / 2.0,
            "public_path": f"/figures/{exam_id}/{fname}",
        })
    return figures


def collect_page_spans(page: pymupdf.Page) -> list[dict[str, Any]]:
    """Return every text span on the page with normalized superscript/subscript LaTeX and color flags."""
    yellow_rects = get_yellow_rects(page)
    out: list[dict[str, Any]] = []
    td = page.get_text("dict") or {}

    for blk in td.get("blocks", []):
        if blk.get("type") != 0:
            continue
        for line in blk.get("lines", []):
            spans = line.get("spans", [])
            if not spans:
                continue
            sizes = [sp.get("size", 10.0) for sp in spans if sp.get("text", "").strip()]
            med_size = float(np.median(sizes)) if sizes else 10.0
            l_bbox = pymupdf.Rect(line["bbox"])
            l_cy = (l_bbox.y0 + l_bbox.y1) / 2.0

            for sp in spans:
                raw_txt = sp.get("text", "")
                if not raw_txt or not raw_txt.strip():
                    continue
                sb = pymupdf.Rect(sp["bbox"])
                s_cy = (sb.y0 + sb.y1) / 2.0
                s_size = sp.get("size", med_size)
                stripped = raw_txt.strip()

                is_sup = (
                    s_size < med_size * 0.85
                    and s_cy < l_cy - 1.4
                    and len(stripped) <= 5
                    and bool(re.match(r"^(?:[+\-]?\d+|[A-Za-z])$", stripped))
                )
                is_sub = (
                    s_size < med_size * 0.85
                    and s_cy > l_cy + 1.4
                    and len(stripped) <= 3
                    and bool(re.match(r"^(?:\d+|[A-Za-z0-9])$", stripped))
                )
                norm = f"$^{{{stripped}}}$" if is_sup else (f"$_{{{stripped}}}$" if is_sub else raw_txt)
                out.append({
                    "raw": raw_txt,
                    "text": norm,
                    "x0": sb.x0,
                    "y0": sb.y0,
                    "x1": sb.x1,
                    "y1": sb.y1,
                    "cx": (sb.x0 + sb.x1) / 2.0,
                    "cy": s_cy,
                    "red": is_red_rgb(sp.get("color", 0)),
                    "yellow": any(yr.intersects(sb) for yr in yellow_rects),
                })

    out.sort(key=lambda s: (round(s["y0"], 1), round(s["x0"], 1)))
    return out


def join_spans_to_text(spans: list[dict[str, Any]]) -> str:
    """Reassemble sorted spans into clean reading-order text with merged inline math exponents."""
    if not spans:
        return ""
    # Group spans into visual baselines (within 3.5pt y-center)
    ordered = sorted(spans, key=lambda s: (round(s["cy"], 1), round(s["x0"], 1)))
    lines: list[list[dict[str, Any]]] = []
    for sp in ordered:
        if not lines or abs(sp["cy"] - lines[-1][0]["cy"]) > 3.8:
            lines.append([sp])
        else:
            lines[-1].append(sp)

    text_lines: list[str] = []
    for ln in lines:
        ln.sort(key=lambda s: s["x0"])
        parts: list[str] = []
        for idx, sp in enumerate(ln):
            if idx > 0 and sp["x0"] - ln[idx - 1]["x1"] > 2.2:
                if not sp["text"].startswith("$^") and not sp["text"].startswith("$_"):
                    parts.append(" ")
            parts.append(sp["text"])
        s = "".join(parts)
        s = re.sub(r"\$\s*\$", "", s)
        s = re.sub(r"([A-Za-z0-9/]+)\$\^\{([^}]+)\}\$", r"$\1^{\2}$", s)
        s = re.sub(r"([A-Za-z])\$_\{([^}]+)\}\$", r"$\1_{\2}$", s)
        s = re.sub(r"[ \t]+", " ", s).strip()
        if s and not re.match(r"^(?:Page\s+\d+\s+of\s+\d+|-\s*\d+\s*-|The\s+End|Wish\s+You\s+Success|Read\s+smarter\s+not\s+harder)", s, re.I):
            text_lines.append(s)

    return " ".join(text_lines).strip()


def extract_standalone_keys(pages: list[pymupdf.Page]) -> dict[int, str]:
    """Extract Q.1..Q.N -> A..E from standalone or inline answer-key grid tables."""
    keys: dict[int, str] = {}
    for page in pages:
        for tab in page.find_tables().tables:
            rows = tab.extract()
            for r_idx, row in enumerate(rows):
                cells = [re.sub(r"\s+", " ", c or "").strip() for c in row]
                q_nums = [int(KEY_CELL_RE.search(c).group(1)) if KEY_CELL_RE.search(c) else None for c in cells]
                if any(q_nums) and r_idx + 1 < len(rows):
                    next_cells = [re.sub(r"\s+", " ", c or "").strip() for c in rows[r_idx + 1]]
                    for c_idx, qn in enumerate(q_nums):
                        if qn is not None and c_idx < len(next_cells):
                            am = re.match(r"^\s*([A-E])\s*$", next_cells[c_idx], re.I)
                            if am:
                                keys[qn] = am.group(1).upper()
    return keys


def get_page_row_bands(page: pymupdf.Page, spans: list[dict[str, Any]]) -> list[tuple[int, pymupdf.Rect, str | None, float, float]]:
    """
    Determine exact per-question bounding boxes [(qNumber, box, table_key, left_cut, right_cut)].
    Uses: (1) find_tables() rows, (2) horizontal drawing dividers (hlines), (3) fallback line-start bands.
    """
    pw, ph = page.rect.width, page.rect.height

    # Strategy 1: Bordered PyMuPDF tables
    results: list[tuple[int, pymupdf.Rect, str | None, float, float]] = []
    for tab in page.find_tables().tables:
        rows = tab.extract()
        if not rows or len(tab.rows) != len(rows):
            continue
        cand = []
        for r_idx, row in enumerate(rows):
            if not row or len(row) < 2:
                continue
            q_col, qn = None, None
            for ci in (0, 1):
                if ci < len(row):
                    c_txt = re.sub(r"\s+", " ", row[ci] or "").strip()
                    if re.match(r"^\d{1,2}\.?$", c_txt):
                        val = int(c_txt.rstrip("."))
                        if 1 <= val <= 45:
                            q_col, qn = ci, val
                            break
            if qn is None or q_col is None:
                continue
            rb = pymupdf.Rect(tab.rows[r_idx].bbox)
            q_cell = tab.rows[r_idx].cells[q_col]
            left_cut = float(q_cell[2]) + 1.5 if q_cell is not None else rb.x0 + 30.0

            t_key = None
            right_cut = pw
            if len(row) >= 3:
                last_txt = re.sub(r"\s+", " ", row[-1] or "").strip()
                if re.match(r"^[A-E]$", last_txt, re.I):
                    t_key = last_txt.upper()
                    lc = tab.rows[r_idx].cells[-1]
                    if lc is not None:
                        right_cut = float(lc[0]) - 2.0
            cand.append((qn, rb, t_key, left_cut, right_cut))
        if len(cand) >= 2:
            results.extend(cand)
    if results:
        return results

    # Strategy 2: Horizontal rule lines (hlines) drawn across >55% of page width
    raw_ys = sorted({
        round(d["rect"].y0, 1)
        for d in (page.get_drawings() or [])
        if d.get("rect") and d["rect"].width > pw * 0.55 and d["rect"].height < 4.0
    })
    # Merge double-rules within 4pt
    hys: list[float] = []
    for y in raw_ys:
        if not hys or y - hys[-1] > 6.0:
            hys.append(y)
    # Include bottom page bound if last question has no bottom line
    if hys and ph - 35 - hys[-1] > 45:
        hys.append(ph - 30)

    if len(hys) >= 3:
        band_results: list[tuple[int, pymupdf.Rect, str | None, float, float]] = []
        for idx in range(len(hys) - 1):
            y0, y1 = hys[idx], hys[idx + 1]
            if y1 - y0 < 22:
                continue
            band_spans = [s for s in spans if y0 - 2 <= s["cy"] <= y1 + 2]
            if not band_spans:
                continue

            # Find question number inside left margin (x0 < 105)
            q_cand = [
                s for s in band_spans
                if s["x0"] < 105 and Q_NUM_ONLY_RE.match(s["raw"].strip())
            ]
            qn = None
            left_cut = 0.0
            if q_cand:
                q_sp = min(q_cand, key=lambda s: (s["x0"], s["y0"]))
                val = int(Q_NUM_ONLY_RE.match(q_sp["raw"].strip()).group(1))
                if 1 <= val <= 45:
                    qn = val
                    left_cut = q_sp["x1"] + 2.0
            else:
                # Check inline "1- ..." at top of band
                top_line = join_spans_to_text([s for s in band_spans if abs(s["y0"] - band_spans[0]["y0"]) < 8])
                m_inl = Q_INLINE_START_RE.match(top_line)
                if m_inl:
                    val = int(m_inl.group(1))
                    if 1 <= val <= 45:
                        qn = val

            if qn is None:
                continue

            # Check right-margin standalone key letter (x0 > pw - 95)
            right_cut = pw
            r_key = None
            r_cand = [
                s for s in band_spans
                if s["x0"] > pw - 95 and re.match(r"^[A-E]$", s["raw"].strip())
            ]
            if len(r_cand) == 1:
                r_key = r_cand[0]["raw"].strip().upper()
                right_cut = r_cand[0]["x0"] - 2.0

            band_results.append((qn, pymupdf.Rect(0, y0, pw, y1), r_key, left_cut, right_cut))

        if len(band_results) >= 2:
            return band_results

    # Strategy 3: Borderless numbered lines fallback
    ordered_lines: list[list[dict[str, Any]]] = []
    for sp in spans:
        if sp["y0"] > ph - 40:
            continue
        if not ordered_lines or abs(sp["cy"] - ordered_lines[-1][0]["cy"]) > 3.8:
            ordered_lines.append([sp])
        else:
            ordered_lines[-1].append(sp)

    starts: list[tuple[int, int]] = []
    seen_qns: set[int] = set()
    for l_idx, ln in enumerate(ordered_lines):
        ln.sort(key=lambda s: s["x0"])
        txt = join_spans_to_text(ln)
        m_num = Q_NUM_ONLY_RE.match(txt)
        if m_num and ln[0]["x0"] < 105:
            val = int(m_num.group(1))
            if 1 <= val <= 45 and val not in seen_qns:
                starts.append((l_idx, val))
                seen_qns.add(val)
                continue
        m_inl = Q_INLINE_START_RE.match(txt)
        if m_inl and ln[0]["x0"] < 115:
            val = int(m_inl.group(1))
            if 1 <= val <= 45 and val not in seen_qns:
                starts.append((l_idx, val))
                seen_qns.add(val)

    fallback: list[tuple[int, pymupdf.Rect, str | None, float, float]] = []
    for i, (l_idx, qn) in enumerate(starts):
        y0 = ordered_lines[l_idx][0]["y0"] - 4
        if i + 1 < len(starts):
            y1 = ordered_lines[starts[i + 1][0]][0]["y0"] - 3
        else:
            y1 = ph - 35
        fallback.append((qn, pymupdf.Rect(0, y0, pw, y1), None, 0.0, pw))
    return fallback


def parse_box_stem_and_options(
    box_spans: list[dict[str, Any]],
    q_rect: pymupdf.Rect,
    page_figures: list[dict[str, Any]],
    right_cut: float,
) -> dict[str, Any] | None:
    """
    Separate stem and options inside one question box using 2D span coordinates.
    Handles horizontal multi-column options (without line interleaving!), vertical stacked options,
    and diagram-as-option cells.
    """
    if not box_spans:
        return None

    # Strip leading "Q." / "1)" / "1-" prefix on the very first line if inline
    sorted_sp = sorted(box_spans, key=lambda s: (round(s["cy"], 1), round(s["x0"], 1)))
    first_cy = sorted_sp[0]["cy"]
    first_line_spans = [s for s in sorted_sp if abs(s["cy"] - first_cy) <= 3.8]
    first_line_txt = join_spans_to_text(first_line_spans)
    if Q_INLINE_START_RE.match(first_line_txt):
        # Drop only the leading number+punctuation span(s) on first line
        lead = first_line_spans[0]
        m_lead = re.match(r"^(?:Q\.?\s*)?\d{1,2}\s*[\)\.\-]\s*(.*)$", lead["text"].strip(), re.I)
        if m_lead:
            rem = m_lead.group(1).strip()
            if rem:
                lead = {**lead, "text": rem}
                sorted_sp[sorted_sp.index(first_line_spans[0])] = lead
            else:
                sorted_sp.remove(first_line_spans[0])

    # Detect all option-marker spans (A)/a)/A./a./a-)
    # Reconstruct small baseline chunks because sometimes "a" and ")" are adjacent spans
    lines: list[list[dict[str, Any]]] = []
    for sp in sorted_sp:
        if not lines or abs(sp["cy"] - lines[-1][0]["cy"]) > 3.8:
            lines.append([sp])
        else:
            lines[-1].append(sp)

    # Identify option anchor tokens with exact (key, x0, y0, cy, span_idx_in_line)
    # Use hyphen markers ONLY if paren/dot markers < 3
    anchors_dot: list[dict[str, Any]] = []
    anchors_hyph: list[dict[str, Any]] = []

    for ln in lines:
        ln.sort(key=lambda s: s["x0"])
        for i, sp in enumerate(ln):
            t = sp["raw"].strip()
            # Combine with next immediate span if it's just ")" or "." or "-"
            combined = t
            if i + 1 < len(ln) and ln[i + 1]["x0"] - sp["x1"] < 8.5 and ln[i + 1]["raw"].strip().startswith((")", ".", "-")):
                combined = t + ln[i + 1]["raw"].strip()

            m_pd = re.match(r"^([A-Ea-e])\s*[\)\.](?:\s*(.*))?$", combined)
            if m_pd:
                # Ignore lowercase "a." / uppercase "A." mid-sentence (must be either followed by space/value OR have ")")
                has_paren = ")" in combined
                is_line_or_col_start = (i == 0) or (sp["x0"] - ln[i - 1]["x1"] > 8.0)
                if has_paren or is_line_or_col_start:
                    anchors_dot.append({
                        "key": m_pd.group(1).upper(),
                        "x0": sp["x0"],
                        "y0": sp["y0"],
                        "cy": sp["cy"],
                        "marker_len": len(m_pd.group(1)) + 1,
                    })
                continue

            m_hy = re.match(r"^([A-Ea-e])\s*-\s*(.*)$", combined)
            if m_hy:
                is_col_start = (i == 0) or (sp["x0"] - ln[i - 1]["x1"] > 8.0)
                if is_col_start:
                    anchors_hyph.append({
                        "key": m_hy.group(1).upper(),
                        "x0": sp["x0"],
                        "y0": sp["y0"],
                        "cy": sp["cy"],
                        "marker_len": len(m_hy.group(1)) + 1,
                    })

    anchors = anchors_dot if len(anchors_dot) >= 3 else anchors_hyph
    # Filter to ascending sequence A -> B -> C -> D (-> E) starting from the LAST valid "A"
    # so any stray "A." in the stem is skipped!
    best_seq: list[dict[str, Any]] = []
    for start_i, anc in enumerate(anchors):
        if anc["key"] != "A":
            continue
        seq = [anc]
        exp_ord = ord("B")
        for nxt in anchors[start_i + 1 :]:
            if ord(nxt["key"]) == exp_ord:
                seq.append(nxt)
                exp_ord += 1
        if len(seq) >= 3 and len(seq) >= len(best_seq):
            best_seq = seq

    if len(best_seq) < 3:
        return None

    # Everything strictly above the first option marker's y-line is STEM!
    opt_y_cut = min(a["cy"] for a in best_seq) - 4.0
    stem_spans = [s for s in sorted_sp if s["cy"] < opt_y_cut]
    # Also include spans on the same row as option A only if they sit strictly to the LEFT of A's x0
    first_opt_row_cy = best_seq[0]["cy"]
    first_opt_x0 = min(a["x0"] for a in best_seq if abs(a["cy"] - first_opt_row_cy) <= 6.0)
    stem_spans.extend(
        s for s in sorted_sp
        if opt_y_cut <= s["cy"] <= first_opt_row_cy + 4.0 and s["x1"] < first_opt_x0 - 4.0
    )

    stem = join_spans_to_text(stem_spans)
    # Remove trailing solution-bleed if present in booklets
    sol_m = re.search(r"\b(?:Solution|Answer)\s*:", stem, re.I)
    if sol_m:
        stem = stem[: sol_m.start()].strip()

    opt_spans = [s for s in sorted_sp if s not in stem_spans and s["cy"] >= opt_y_cut]

    # Group option anchors into horizontal row bands (if multiple options share y within 7pt)
    row_bands: list[list[dict[str, Any]]] = []
    for a in sorted(best_seq, key=lambda k: (round(k["cy"], 1), round(k["x0"], 1))):
        if not row_bands or abs(a["cy"] - row_bands[-1][0]["cy"]) > 7.5:
            row_bands.append([a])
        else:
            row_bands[-1].append(a)

    options: list[dict[str, Any]] = []
    red_opts: list[str] = []
    yel_opts: list[str] = []

    box_figs = [f for f in page_figures if q_rect.y0 - 8 <= f["cy"] <= q_rect.y1 + 8]
    assigned_figs: set[str] = set()

    for r_i, band in enumerate(row_bands):
        band.sort(key=lambda a: a["x0"])
        band_y0 = min(a["cy"] for a in band) - 5.0
        band_y1 = (min(a["cy"] for a in row_bands[r_i + 1]) - 5.0) if r_i + 1 < len(row_bands) else (q_rect.y1 + 4.0)

        for c_i, anc in enumerate(band):
            x_min = anc["x0"] - 3.0
            x_max = (band[c_i + 1]["x0"] - 3.0) if c_i + 1 < len(band) else right_cut

            cell_spans = [
                s for s in opt_spans
                if band_y0 <= s["cy"] < band_y1 and x_min <= s["cx"] < x_max
            ]
            # Strip the leading "A)" / "B." marker from cell text
            cell_txt = join_spans_to_text(cell_spans)
            cell_txt = re.sub(r"^[A-Ea-e]\s*[\)\.\-]\s*", "", cell_txt).strip()

            # Stop option bleed in last option if booklet Solution starts
            if r_i == len(row_bands) - 1 and c_i == len(band) - 1:
                sm = re.search(r"\b(?:Solution|Answer|Ans)\s*[:\.]", cell_txt, re.I)
                if sm:
                    cell_txt = cell_txt[: sm.start()].strip()

            # Check for option-specific figure inside cell
            opt_fig = None
            if not cell_txt:
                for fig in box_figs:
                    if band_y0 - 4 <= fig["cy"] <= band_y1 + 4 and x_min - 8 <= fig["cx"] <= x_max + 8:
                        opt_fig = fig["public_path"]
                        assigned_figs.add(opt_fig)
                        break

            opt_obj: dict[str, Any] = {"key": anc["key"], "text": cell_txt}
            if opt_fig:
                opt_obj["figure"] = opt_fig
            options.append(opt_obj)

            # Check color flags ONLY on spans inside this option's cell (excluding marker if black)
            non_empty = [s for s in cell_spans if s["raw"].strip()]
            if sum(1 for s in non_empty if s["yellow"]) >= 1:
                yel_opts.append(anc["key"])
            if sum(1 for s in non_empty if s["red"]) >= 1:
                red_opts.append(anc["key"])

    # Sort options A..E in case row bands had unusual ordering
    options.sort(key=lambda o: o["key"])
    stem_figs = [f["public_path"] for f in box_figs if f["public_path"] not in assigned_figs]

    correct_opt = None
    ans_src = "missing"
    if len(yel_opts) == 1:
        correct_opt, ans_src = yel_opts[0], "highlight_yellow"
    elif len(yel_opts) > 1:
        ans_src = "ambiguous_highlight"
    elif len(red_opts) == 1:
        correct_opt, ans_src = red_opts[0], "red_text"
    elif len(red_opts) > 1:
        ans_src = "ambiguous_red_text"

    return {
        "stem": stem,
        "stemFigures": stem_figs,
        "options": options,
        "correctOption": correct_opt,
        "answerSource": ans_src,
    }


def process_digital_exam(entry: dict) -> dict:
    exam_id = entry["exam_id"]
    pdf_path = ARCHIVE_DIR.parent.parent / entry["rel_path"]
    doc = pymupdf.open(pdf_path)

    try:
        if entry.get("is_answer_key"):
            keys = extract_standalone_keys(list(doc))
            atomic_write_json(PARSED_DIR / f"{exam_id}.keys.json", {
                "exam_id": exam_id,
                "term": entry["term"],
                "keys": {str(k): v for k, v in sorted(keys.items())},
            })
            return {"exam_id": exam_id, "kind": "answer_key", "count": len(keys)}

        constants: list[str] = []
        for pno in range(min(2, doc.page_count)):
            txt = doc[pno].get_text("text") or ""
            for m in CONST_LINE_RE.finditer(txt):
                val = re.sub(r"\s+", " ", m.group(1)).strip()
                if val and val not in constants:
                    constants.append(val)

        ignore_xrefs = detect_header_image_xrefs(doc)
        inline_keys = extract_standalone_keys([doc[0]]) if doc.page_count >= 1 else {}

        all_questions: list[dict[str, Any]] = []
        all_figures: list[dict[str, Any]] = []

        for pno in range(doc.page_count):
            page = doc[pno]
            page_num = pno + 1
            spans = collect_page_spans(page)
            if not spans:
                continue
            # Skip cover/summary pages with < 3 option markers
            joined_all = " ".join(s["raw"] for s in spans)
            if len(OPT_INLINE_RE.findall(joined_all)) < 3 and len(OPT_HYPHEN_INLINE_RE.findall(joined_all)) < 3:
                continue

            p_figs = extract_page_figures(page, page_num, exam_id, ignore_xrefs)
            all_figures.extend(p_figs)
            row_bands = get_page_row_bands(page, spans)

            for qn, q_rect, table_key, left_cut, right_cut in row_bands:
                box_spans = [
                    s for s in spans
                    if q_rect.y0 - 3 <= s["cy"] <= q_rect.y1 + 3
                    and left_cut <= s["cx"] <= right_cut
                ]
                parsed = parse_box_stem_and_options(box_spans, q_rect, p_figs, right_cut)
                if not parsed:
                    continue

                stem = parsed["stem"]
                options = parsed["options"]
                correct_opt = parsed["correctOption"]
                ans_src = parsed["answerSource"]
                if table_key and table_key in {o["key"] for o in options}:
                    correct_opt = table_key
                    ans_src = "official_key_pdf"

                garbled = has_garbled_math(stem) or any(has_garbled_math(o["text"]) for o in options)
                ch_id, ch_conf = parse_mod.classify_chapter(stem, entry["exam_type"])

                all_questions.append({
                    "id": f"{exam_id}_q{qn}",
                    "examId": exam_id,
                    "examType": entry["exam_type"],
                    "term": entry["term"],
                    "qNumber": qn,
                    "kind": "mcq",
                    "stem": stem,
                    "stemFigures": parsed["stemFigures"],
                    "options": options,
                    "correctOption": correct_opt,
                    "answerSource": ans_src,
                    "hasHandwriting": False,
                    "hasGarbledMath": garbled,
                    "chapterId": ch_id,
                    "chapterConfidence": ch_conf,
                    "constants": constants,
                    "sourcePage": page_num,
                })
    finally:
        doc.close()

    ans_key_path = PARSED_DIR / f"{exam_id}-ans.keys.json"
    if ans_key_path.exists():
        key_map = load_json(ans_key_path, {}).get("keys", {})
        for q in all_questions:
            k = key_map.get(str(q["qNumber"]))
            if k:
                q["correctOption"] = k
                q["answerSource"] = "official_key_pdf"
    elif inline_keys:
        for q in all_questions:
            k = inline_keys.get(q["qNumber"])
            if k:
                q["correctOption"] = k
                q["answerSource"] = "official_key_pdf"

    all_questions.sort(key=lambda q: (q["qNumber"], q["sourcePage"]))
    counts = Counter(q["qNumber"] for q in all_questions)
    seen_qn: set[int] = set()
    for q in all_questions:
        qn = q["qNumber"]
        if counts[qn] > 1:
            if qn in seen_qn:
                q["id"] = f"{exam_id}_q{qn}_dup{q['sourcePage']}"
                q["duplicateQNumber"] = True
            seen_qn.add(qn)

    atomic_write_json(PARSED_DIR / f"{exam_id}.figures.json", all_figures)
    atomic_write_json(PARSED_DIR / f"{exam_id}.questions.json", {
        "exam_id": exam_id,
        "exam_type": entry["exam_type"],
        "term": entry["term"],
        "extraction_track": "digital_pymupdf_v2",
        "constants": constants,
        "question_count": len(all_questions),
        "questions": all_questions,
    })
    return {"exam_id": exam_id, "kind": "digital", "count": len(all_questions), "figs": len(all_figures)}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--id", action="append", dest="ids", help="Extract specific digital exam_id")
    args = ap.parse_args()

    manifest = load_json(MANIFEST_PATH)
    if not manifest:
        raise SystemExit("manifest.json missing. Run 01_render.py first.")

    if args.ids:
        selected = select_manifest_entries(manifest, ids=args.ids)
    else:
        selected = [
            e
            for e in manifest["exams"]
            if e.get("is_answer_key") or (e["embedded_text_chars"] >= 60 * max(1, e["page_count"]) and e["exam_id"] != "mid1_40-2")
        ]

    selected.sort(key=lambda e: (0 if e.get("is_answer_key") else 1, e["exam_id"]))
    PARSED_DIR.mkdir(parents=True, exist_ok=True)
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)

    total_qs = 0
    for entry in selected:
        res = process_digital_exam(entry)
        total_qs += res["count"] if res["kind"] == "digital" else 0
        extra = f" | figs={res['figs']}" if "figs" in res else ""
        print(f"  [digital] {res['exam_id']:<28} {res['kind']:<10} count={res['count']:2d}{extra}")
    print(f"[digital] Done: {len(selected)} PDFs processed, {total_qs} raw questions extracted.")


if __name__ == "__main__":
    main()
