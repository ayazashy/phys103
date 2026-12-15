#!/usr/bin/env python3
"""Stage 2: Post-process Unlimited-OCR 2 raw outputs via process_unlimitedOCR2.py and crop figures."""

import argparse
import importlib.util
import re
from pathlib import Path

import numpy as np
from PIL import Image

from config import (
    FIGURES_DIR,
    MANIFEST_PATH,
    MD_DIR,
    PAGES_DIR,
    PARSED_DIR,
    RAW_DIR,
    UOCR_DIR,
    atomic_write_json,
    atomic_write_text,
    load_json,
    select_manifest_entries,
)

IMG_REF_RE = re.compile(r"!\[\]\(page(\d+)_(-?\d+)_(-?\d+)_(-?\d+)_(-?\d+)\.jpg\)")
IMAGE_LABELS = {"image", "figure", "picture", "chart", "img", "seal"}


def load_uocr_processor():
    mod_path = UOCR_DIR / "utils" / "process_unlimitedOCR2.py"
    if not mod_path.exists():
        raise SystemExit(f"Missing Unlimited-OCR post-processor: {mod_path}")
    spec = importlib.util.spec_from_file_location("process_unlimitedOCR2", str(mod_path))
    if spec is None or spec.loader is None:
        raise SystemExit(f"Unable to load spec for {mod_path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def crop_figure(page_img_path: Path, bbox: tuple[int, int, int, int], out_path: Path, pad_px: int = 8) -> dict:
    """Crop a 0-1000 normalized bbox from a rendered page JPEG into a WebP figure."""
    with Image.open(page_img_path) as im:
        rgb = im.convert("RGB")
        w, h = rgb.size
        x1_n, y1_n, x2_n, y2_n = (max(0, min(1000, int(v))) for v in bbox)
        x1 = max(0, int(round(x1_n * w / 1000.0)) - pad_px)
        y1 = max(0, int(round(y1_n * h / 1000.0)) - pad_px)
        x2 = min(w, int(round(x2_n * w / 1000.0)) + pad_px)
        y2 = min(h, int(round(y2_n * h / 1000.0)) + pad_px)
        if x2 <= x1 + 4 or y2 <= y1 + 4:
            return {"ok": False, "reason": "degenerate_bbox", "pixel_bbox": [x1, y1, x2, y2]}

        crop = rgb.crop((x1, y1, x2, y2))
        arr = np.asarray(crop, dtype=np.float32)
        std_val = float(np.std(arr))
        out_path.parent.mkdir(parents=True, exist_ok=True)
        crop.save(out_path, format="WEBP", quality=92)
        return {
            "ok": True,
            "width": crop.width,
            "height": crop.height,
            "pixel_bbox": [x1, y1, x2, y2],
            "std": round(std_val, 2),
            "is_blank": std_val < 3.5,
        }


def process_exam(entry: dict, uocr) -> dict:
    exam_id = entry["exam_id"]
    raw_file = RAW_DIR / f"{exam_id}.txt"
    if not raw_file.exists():
        raise SystemExit(f"Raw OCR file missing for {exam_id}: {raw_file}. Run 02_ocr.py first.")

    raw_text = raw_file.read_text(encoding="utf-8", errors="ignore")
    md_text = uocr.convert(raw_text)
    blocks = uocr._parse_blocks(raw_text, page_base=1)

    MD_DIR.mkdir(parents=True, exist_ok=True)
    PARSED_DIR.mkdir(parents=True, exist_ok=True)
    atomic_write_text(MD_DIR / f"{exam_id}.md", md_text)
    atomic_write_json(PARSED_DIR / f"{exam_id}.blocks.json", blocks)

    # Collect unique (page, x1, y1, x2, y2) boxes from blocks and converted Markdown
    bbox_set: list[tuple[int, tuple[int, int, int, int]]] = []
    seen = set()
    for blk in blocks:
        base = uocr._base_type(blk["label"])
        if base in IMAGE_LABELS and blk.get("bbox"):
            key = (int(blk["page"]), tuple(max(0, min(1000, int(v))) for v in blk["bbox"]))
            if key not in seen:
                seen.add(key)
                bbox_set.append(key)

    for m in IMG_REF_RE.finditer(md_text):
        pg = int(m.group(1))
        bb = tuple(max(0, min(1000, int(m.group(k)))) for k in range(2, 6))
        key = (pg, bb)
        if key not in seen:
            seen.add(key)
            bbox_set.append(key)

    figures = []
    per_page_idx: dict[int, int] = {}
    for pg, bb in bbox_set:
        page_path = PAGES_DIR / exam_id / f"page_{pg:04d}.jpg"
        if not page_path.exists():
            continue
        per_page_idx[pg] = per_page_idx.get(pg, 0) + 1
        idx = per_page_idx[pg]
        fname = f"p{pg}_{idx}.webp"
        out_path = FIGURES_DIR / exam_id / fname
        info = crop_figure(page_path, bb, out_path)
        ref_tag = f"page{pg}_{bb[0]}_{bb[1]}_{bb[2]}_{bb[3]}.jpg"
        figures.append({
            "exam_id": exam_id,
            "page": pg,
            "norm_bbox": list(bb),
            "markdown_ref": ref_tag,
            "public_path": f"/figures/{exam_id}/{fname}",
            **info,
        })

    atomic_write_json(PARSED_DIR / f"{exam_id}.figures.json", figures)
    return {"exam_id": exam_id, "blocks": len(blocks), "figures": len(figures)}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pilot", action="store_true", help="Post-process pilot exams")
    ap.add_argument("--all", action="store_true", help="Post-process all OCR-done exams")
    ap.add_argument("--id", action="append", dest="ids", help="Post-process specific exam_id")
    args = ap.parse_args()

    manifest = load_json(MANIFEST_PATH)
    if not manifest:
        raise SystemExit("manifest.json missing. Run 01_render.py first.")
    selected = select_manifest_entries(manifest, pilot=args.pilot, all_docs=args.all, ids=args.ids)
    uocr = load_uocr_processor()

    for entry in selected:
        if not (RAW_DIR / f"{entry['exam_id']}.txt").exists():
            print(f"  [skip] {entry['exam_id']:<28} (no raw OCR file)")
            continue
        res = process_exam(entry, uocr)
        print(f"  [post] {res['exam_id']:<28} blocks={res['blocks']:3d} | figures={res['figures']:2d}")


if __name__ == "__main__":
    main()
