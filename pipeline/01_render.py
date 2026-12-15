#!/usr/bin/env python3
"""Stage 0: Inventory all archive PDFs into pipeline/manifest.json and render pages to JPEG."""

import argparse
import hashlib
import os
from pathlib import Path

import pymupdf as fitz  # PyMuPDF

from config import (
    ARCHIVE_DIR,
    CATEGORY_MAP,
    MANIFEST_PATH,
    PAGES_DIR,
    PILOT_IDS,
    atomic_write_json,
    infer_term_label,
    is_standalone_key_pdf,
    make_exam_id,
    select_manifest_entries,
)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def build_manifest() -> dict:
    """Scan ARCHIVE_DIR with PyMuPDF and build deterministic metadata for every PDF."""
    if not ARCHIVE_DIR.is_dir():
        raise SystemExit(f"Archive directory not found: {ARCHIVE_DIR}")

    exams = []
    seen_ids = set()
    for folder_name, exam_type in CATEGORY_MAP.items():
        cat_dir = ARCHIVE_DIR / folder_name
        if not cat_dir.is_dir():
            raise SystemExit(f"Expected category folder missing: {cat_dir}")
        for fn in sorted(os.listdir(cat_dir)):
            if not fn.lower().endswith(".pdf"):
                continue
            fp = cat_dir / fn
            exam_id = make_exam_id(exam_type, fn)
            if exam_id in seen_ids:
                raise SystemExit(f"Duplicate exam_id generated: {exam_id} for {fp}")
            seen_ids.add(exam_id)

            doc = fitz.open(fp)
            try:
                page_count = doc.page_count
                text_chars = 0
                image_count = 0
                pages_meta = []
                for idx in range(page_count):
                    page = doc[idx]
                    rect = page.rect
                    text_chars += len(page.get_text("text").strip())
                    image_count += len(page.get_images(full=False))
                    pages_meta.append({
                        "page": idx + 1,
                        "width_pt": round(rect.width, 1),
                        "height_pt": round(rect.height, 1),
                    })
            finally:
                doc.close()

            exams.append({
                "exam_id": exam_id,
                "exam_type": exam_type,
                "term": infer_term_label(fn),
                "filename": fn,
                "rel_path": str(fp.relative_to(ARCHIVE_DIR.parent.parent)).replace("\\", "/"),
                "sha256": sha256_file(fp),
                "size_bytes": fp.stat().st_size,
                "page_count": page_count,
                "is_answer_key": is_standalone_key_pdf(fn),
                "is_pilot": exam_id in PILOT_IDS,
                "embedded_text_chars": text_chars,
                "embedded_image_count": image_count,
                "pages": pages_meta,
            })

    return {
        "total_pdfs": len(exams),
        "total_pages": sum(e["page_count"] for e in exams),
        "pilot_ids": PILOT_IDS,
        "exams": exams,
    }


def render_exam(entry: dict, dpi: int, max_dim: int, force: bool) -> int:
    """Render all pages of one exam PDF to pipeline/pages/<exam_id>/page_XXXX.jpg."""
    exam_id = entry["exam_id"]
    out_dir = PAGES_DIR / exam_id
    meta_file = out_dir / "_render_meta.json"
    expected_pages = entry["page_count"]

    if not force and meta_file.exists():
        import json
        try:
            prev = json.loads(meta_file.read_text(encoding="utf-8"))
            if (
                prev.get("sha256") == entry["sha256"]
                and prev.get("dpi") == dpi
                and prev.get("max_dim") == max_dim
                and all((out_dir / f"page_{i:04d}.jpg").exists() for i in range(1, expected_pages + 1))
            ):
                return 0
        except Exception:
            pass

    out_dir.mkdir(parents=True, exist_ok=True)
    pdf_path = ARCHIVE_DIR.parent.parent / entry["rel_path"]
    doc = fitz.open(pdf_path)
    rendered_sizes = []
    try:
        for i in range(doc.page_count):
            page = doc[i]
            rect = page.rect
            scale = dpi / 72.0
            max_side = max(rect.width * scale, rect.height * scale)
            if max_dim and max_side > max_dim:
                scale *= max_dim / max_side
            mat = fitz.Matrix(scale, scale)
            pix = page.get_pixmap(matrix=mat, alpha=False)
            out_path = out_dir / f"page_{i + 1:04d}.jpg"
            pix.save(str(out_path), jpg_quality=92)
            rendered_sizes.append({"page": i + 1, "width": pix.width, "height": pix.height})
    finally:
        doc.close()

    atomic_write_json(meta_file, {
        "exam_id": exam_id,
        "sha256": entry["sha256"],
        "dpi": dpi,
        "max_dim": max_dim,
        "pages": rendered_sizes,
    })
    return len(rendered_sizes)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--pilot", action="store_true", help="Render only pilot exams")
    ap.add_argument("--all", action="store_true", help="Render all archive exams")
    ap.add_argument("--id", action="append", dest="ids", help="Render specific exam_id (repeatable)")
    ap.add_argument("--manifest-only", action="store_true", help="Build manifest.json without rendering images")
    ap.add_argument("--dpi", type=int, default=250, help="Target render DPI (default: 250)")
    ap.add_argument("--max-dim", type=int, default=2200, help="Cap longest image side in px (default: 2200)")
    ap.add_argument("--force", action="store_true", help="Re-render even if cached")
    args = ap.parse_args()

    manifest = build_manifest()
    atomic_write_json(MANIFEST_PATH, manifest)
    print(f"[manifest] {manifest['total_pdfs']} PDFs | {manifest['total_pages']} exact pages -> {MANIFEST_PATH}")

    if args.manifest_only:
        return

    selected = select_manifest_entries(manifest, pilot=args.pilot, all_docs=args.all, ids=args.ids)
    total_rendered = 0
    for entry in selected:
        n = render_exam(entry, dpi=args.dpi, max_dim=args.max_dim, force=args.force)
        status = f"rendered {n} pages" if n else "cached"
        print(f"  {entry['exam_id']:<28} ({entry['page_count']:2d}p) -> {status}")
        total_rendered += n
    print(f"[render] Done. Newly rendered pages: {total_rendered} across {len(selected)} exam(s).")


if __name__ == "__main__":
    main()
