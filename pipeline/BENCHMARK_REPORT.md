# PHYS 103 OCR Benchmark Report: Traditional Tools vs. Infinity OCR (Unlimited-OCR 2)

## 1. Archive Workload Breakdown (61 PDFs · 327 Pages)
- **Pure / Smartphone Scans (`chars < 50/page`):** 30 PDFs (**167 pages**, 51%)
- **Digital PDFs with Heavy Raster Equations/Diagrams (`imgs > 2×pages`):** 14 PDFs (**90 pages**, 28%)
- **Clean Digital Text PDFs (`imgs ≤ 2×pages`):** 17 PDFs (**70 pages**, 21%)

## 2. Measured Head-to-Head Comparison (3 Pilot Pages)

| Metric | PyMuPDF + `pymupdf4llm` (Traditional Digital) | RapidOCR CPU ONNX (Traditional OCR) | Unlimited-OCR 2 (Infinity OCR) |
|---|---|---|---|
| **Speed / Page (Measured)** | **1.49s – 4.32s** | **4.45s – 8.87s** | **52.71s** (T4 `gundam` sparse p1) / **>100s** (T4 `gundam` dense p2); HF Space **ZeroGPU quota exceeded** |
| **Projected 327-Page Time** | **~12–18 min** (CPU, offline) | **~35–45 min** (CPU, offline) | **~7–11 hrs** on Colab T4 `eager` (faster on L4/A100 SGLang) |
| **Clean Digital PDF (`Answer_PastFinalExam` p1)** | **Excellent:** exact tables, superscripts (`MLT<sup>-2</sup>`), **32 red answer spans detected** | **Poor:** scrambles 2-col options (`d, b, a, c`), `MT?`, `O.2 km/s`, no red-text detection | **High** (block tables + LaTeX), still needs OpenCV/PyMuPDF for red text |
| **Broken-Font Digital PDF (`40-2` p2)** | **Broken math:** drops `x = 1/2 at^2 + bt^3` → `2 + bt3`, drops `v`/`r`/`i` (`100i` → `1001`), detects 8 yellow highlights | **Corrupts physics:** drops Q1 equation completely, `1.6 × 10^6` → `1.6 × 10`, `O0.5 s` | **High** (visual LaTeX blocks + `0–1000` figure bboxes; tested on `40-2` p1: `\mathrm{g} = 9.8 \mathrm{m}/\mathrm{s}^2`) |
| **Smartphone Scan + Handwriting (`47-2-mid2` p2)** | **0 native chars** (falls back to RapidOCR internally) | **Unusable without heavy manual repair:** drops Q numbers `1..6`, scrambles `C,B,A,D`, leaks pen notes (`-0)145`), `30°`→`300`, `0 N`→`ON`, `velocity`→`weeity` | **Designed for this** (layout `<BLOCK>table` + figure bboxes), **but >100s/page on T4** |
| **Diagram Bounding Boxes (`0–1000`)** | Embedded images only (misses vector-drawn diagrams) | **None** | **Yes** (`<BLOCK>image[x1,y1,x2,y2]`) |
| **Answer-Key Color Detection** | **Yes** (yellow rects + red RGB text spans natively) | **No** | **No** (text-only; requires OpenCV/PyMuPDF companion) |

## 3. Concrete Failure Excerpts Observed

### Case A — `mid1_40-2` p.2 (Broken-Font Digital PDF)
- **PyMuPDF `get_text`:** `1) The equation for the change of position of a train is given by , the dimensions of b are:` *(equation vanishes)*; `3) ... given by and , So the plane is:` *(both vectors vanish)*.
- **pymupdf4llm:** `2 + bt3`, `1001 m/s` (`î` turns into `1`), though it **did** capture yellow highlights via `<mark>...</mark>`.
- **RapidOCR:** Drops the entire `x = 1/2 at^2 + bt^3` equation on Q1; turns `1.6 × 10^6` into `1.6 × 10` on Q3; turns `0.5 s` into `O0.5 s` on Q4.

### Case B — `mid2_47-2-mid2-103` p.2 (Smartphone Photo Scan + Pen Notes)
- **PyMuPDF `get_text`:** `0 chars`.
- **RapidOCR:** Missing Q numbers `1..6`; options scrambled (`C) 0.52 KN`, `A) 0.64 KN`, `B) 0.22 KN`, `D) 0.73 KN`); `30°` → `300`; `0 N` → `ON`; `velocity` → `weeity`; handwritten `r=0.145` leaked into Q3 stem as `is:-0)145`; **0 diagram boxes**.

### Case C — `final_answer-past-final` p.1 (Clean Digital Boxed Table)
- **PyMuPDF + `pymupdf4llm`:** **Cleanest & fastest (1.49s)** — full Markdown table, intact subscripts/superscripts, and **32/32 red answer spans** extracted natively from PDF span RGB color.
- **RapidOCR:** 8.87s, scrambles 2-column options (`d) 3.0 / b) 4.1 / a) 5.0`), `MT²` → `MT?`, loses red color.

### Observed Unlimited-OCR 2 Output (`mid1_40-2` p.1 — Colab T4, 52.71s, 499 tokens)
```text
<PAGE><BLOCK>header[165, 103, 348, 146]<FORK>College of Sciences
Department of
Physics and Astronomy
<BLOCK>header[450, 105, 570, 136]<FORK>كلية العلوم
قسم الفيزياء والفلت
<BLOCK>header[675, 104, 875, 155]<FORK>جامعة الملك سعود
King Saud University
<BLOCK>title<LEVEL1>[428, 201, 581, 214]<FORK>First Midterm Exam
<BLOCK>table[150, 267, 860, 299]<FORK><table><tr><td>Monday, February 18, 2019</td><td>PHYS 103</td><td>Academic year 1439-40 H</td></tr><tr><td>3:00 p.m. – 5:00 p.m.</td><td>General Physics (I)</td><td>Second Semester</td></tr></table>
<BLOCK>table[159, 311, 833, 427]<FORK><table><tr><td>Student&#x27;s Name</td><td></td><td>اسم الطالب</td></tr><tr><td>ID number</td><td></td><td>الرقم الجامعي</td></tr><tr><td>Section No.</td><td></td><td>رقم الشعبة</td></tr><tr><td>Classroom No.</td><td></td><td>رقم قاعة الاختبار</td></tr><tr><td>Teacher&#x27;s Name</td><td></td><td>اسم أستاذ المقرر</td></tr><tr><td>Roll Number</td><td></td><td>رقم التحضير</td></tr></table>
<BLOCK>text[232, 441, 669, 456]<FORK>The answer using pencils or erasable pens is not allowed
<BLOCK>text[390, 472, 776, 487]<FORK>لا يسمح بالإجابة باستخدام الأقلام الرصاص أو الحبر القابل للازالة
<BLOCK>image[429, 592, 593, 698]<FORK>
<BLOCK>title<LEVEL2>[198, 734, 279, 747]<FORK>Constants:
<BLOCK>equation[202, 760, 283, 776]<FORK>$$
\mathrm{g} = 9. 8 \mathrm{m} / \mathrm{s} ^ {2}
$$
<BLOCK>footer[149, 892, 406, 905]<FORK>1 $ ^{st} $ Midterm Exam_PHYS 103_Spring_2019
<BLOCK>page_number[775, 892, 843, 904]<FORK>Page 1 of 3
```

## 4. Verdict: Is Infinity OCR Worth It?
- **For the 17 clean digital PDFs (~70p):** **No.** PyMuPDF + `pymupdf4llm` is 30× faster (1.5s/page), offline, and extracts tables + exact red/yellow answer colors without OCR errors.
- **For the 44 scanned or font-broken PDFs (~257p):** **RapidOCR is NOT a viable substitute** — it silently drops equations (`10^6` → `10`), drops question numbers, scrambles multi-column options, merges student handwriting into stems, and produces no diagram bboxes.
- **However, running Unlimited-OCR 2 on Colab T4 (`eager` + `gundam`) is too slow (~7–11h) and HF Space is quota-blocked.**

### Recommended Paths Forward
1. **Hybrid + Base-Mode / Faster GPU Unlimited-OCR 2:** Use **PyMuPDF** directly on clean digital PDFs (~70p, ~2 min total) for text + exact red/yellow keys, and use **Unlimited-OCR 2** (ideally `base` mode `crop_mode=False` or an L4/A100/SGLang GPU instead of T4 `eager`) ONLY on the ~257 scanned/font-broken pages.
2. **Or (if you prefer not to manage any remote GPU server at all):** Explicitly approve switching OCR for the ~257 scanned/broken pages to an API/multimodal or alternative OCR workflow — noting that current project rules require `!usable/` (Infinity OCR) unless you decide to change that constraint.
