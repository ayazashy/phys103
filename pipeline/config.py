"""Shared configuration, deterministic IDs, and atomic I/O helpers for the PHYS 103 pipeline."""

import json
import os
import re
from pathlib import Path
from typing import Any

PIPELINE_DIR = Path(__file__).resolve().parent
REPO_ROOT = PIPELINE_DIR.parent
ARCHIVE_DIR = REPO_ROOT / "theo" / "الاختبارات"
UOCR_DIR = (REPO_ROOT.parent.parent / "!usable" / "Unlimited-OCR").resolve()

PAGES_DIR = PIPELINE_DIR / "pages"
RAW_DIR = PIPELINE_DIR / "raw"
RAW_CHUNKS_DIR = RAW_DIR / "chunks"
MD_DIR = PIPELINE_DIR / "md"
PARSED_DIR = PIPELINE_DIR / "parsed"
FIGURES_DIR = REPO_ROOT / "public" / "figures"

MANIFEST_PATH = PIPELINE_DIR / "manifest.json"
STATE_PATH = PIPELINE_DIR / "state.json"
VERIFIED_PATH = PIPELINE_DIR / "verified_questions.json"
REVIEW_QUEUE_PATH = PIPELINE_DIR / "review_queue.json"
REVIEW_REPORT_PATH = PIPELINE_DIR / "REVIEW_REPORT.md"

CATEGORY_MAP = {
    "النصفية الأولى": "mid1",
    "النصفية الثانية": "mid2",
    "النهائية_": "final",
}

PILOT_IDS = [
    "mid1_40-2",
    "mid2_47-2-mid2-103",
    "final_answer-past-final",
    "mid1_44-1-ans",
]

SPECIAL_EXAM_IDS = {
    ("final", "مجهولة السنة.pdf"): "final_unknown",
    ("final", "Answer_PastFinalExam.pdf"): "final_answer-past-final",
}


def make_exam_id(exam_type: str, filename: str) -> str:
    """Return a deterministic ASCII exam_id for a PDF in the archive."""
    if (exam_type, filename) in SPECIAL_EXAM_IDS:
        return SPECIAL_EXAM_IDS[(exam_type, filename)]
    stem = Path(filename).stem.lower().strip()
    slug = re.sub(r"[^a-z0-9]+", "-", stem).strip("-")
    if not slug:
        slug = "unknown"
    return f"{exam_type}_{slug}"


def infer_term_label(filename: str) -> str:
    """Extract Hijri term tag like '1440-2' or '1436-S' from exam filename."""
    stem = Path(filename).stem
    m = re.match(r"^\s*(\d{2})\s*[-_]\s*([123sS])", stem)
    if m:
        yr = f"14{m.group(1)}"
        sem = m.group(2).upper()
        return f"{yr}-{sem}"
    if "مجهولة" in stem:
        return "unknown"
    return "archive"


def is_standalone_key_pdf(filename: str) -> bool:
    """Return True only for standalone answer-key grid PDFs (e.g., 44-1-Ans.pdf)."""
    return bool(re.search(r"-ans\.pdf$", filename, re.I))


def term_sort_key(term: str, exam_id: str = "") -> tuple[int, int, int, str]:
    """Return descending sort key ordering most recent Hijri term & exam first."""
    t = (term or "").lower()
    if "unknown" in t or "unknown" in exam_id:
        return (0, 0, 0, exam_id)
    years = [int(y) for y in re.findall(r"14\d{2}", t)]
    if years:
        yr = max(years)
    else:
        m2 = re.search(r"(\d{2})", t)
        yr = (1400 + int(m2.group(1))) if m2 else 0
    sem = 0
    if re.search(r"(?:-|_)s\b", t) or "summer" in t or exam_id.endswith("-s"):
        sem = 3
    elif re.search(r"(?:-|_)3\b", t):
        sem = 3
    elif re.search(r"(?:-|_)2\b", t) or "-2-" in exam_id or exam_id.endswith("-2"):
        sem = 2
    elif re.search(r"(?:-|_)1\b", t) or "-1-" in exam_id or exam_id.endswith("-1"):
        sem = 1
    type_ord = {"final": 3, "mid2": 2, "mid1": 1}.get(exam_id.split("_", 1)[0], 0)
    return (-yr, -sem, -type_ord, exam_id)


def load_json(path: Path, default: Any = None) -> Any:
    """Read JSON from disk or return default if missing."""
    if not path.exists():
        return default
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def atomic_write_text(path: Path, content: str) -> None:
    """Write text atomically via a temporary sibling file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(content)
    os.replace(tmp, path)


def atomic_write_json(path: Path, data: Any) -> None:
    """Write JSON atomically with UTF-8 encoding."""
    atomic_write_text(path, json.dumps(data, indent=2, ensure_ascii=False))


def select_manifest_entries(manifest: dict, *, pilot: bool = False, all_docs: bool = False, ids: list[str] | None = None) -> list[dict]:
    """Filter manifest entries by --pilot, --all, or explicit --id flags."""
    entries = manifest.get("exams", [])
    if ids:
        wanted = set(ids)
        selected = [e for e in entries if e["exam_id"] in wanted]
        missing = wanted - {e["exam_id"] for e in selected}
        if missing:
            raise SystemExit(f"Unknown exam_id(s): {', '.join(sorted(missing))}")
        return selected
    if pilot:
        order = {eid: i for i, eid in enumerate(PILOT_IDS)}
        selected = [e for e in entries if e["exam_id"] in order]
        selected.sort(key=lambda e: order[e["exam_id"]])
        return selected
    if all_docs:
        return entries
    raise SystemExit("Specify --pilot, --all, or --id <exam_id>")
