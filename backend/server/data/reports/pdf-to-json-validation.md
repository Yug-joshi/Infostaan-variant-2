# PDF-to-JSON Data Migration Validation Report

**Generated:** 2026-12-30 03:43:17 UTC
**Branch:** `feat/pdf-to-json-migration`
**Output directory:** `backend/server/data/json/` (original repo uses `backend/server/` rather than root `server/`)

> **Honesty statement:** Automated extraction and consistency checks passed, but **100% manual cell-by-cell accuracy is NOT claimed**. Specifically, 2 image-only brochure PDFs (`ACCA`, `CFA`), FYJC `Mumbai`-division records without street names in the college title, and engineering institute `03726` require manual verification as listed below.

## 1. Executive Summary

| Metric | Value |
|---|---|
| Total PDFs found & processed | **17** (plus 1 Excel: `Intake capacity.xlsx`) |
| Total PDF pages inspected | **6,961** |
| Engineering CAP cutoff records (`2026-27`) | **104,815** |
| Engineering colleges | **387** (`25` Mumbai proper, `64` MMR total) |
| Engineering intake records (`Intake capacity.xlsx`) | **387** (total seats: `194,330`) |
| FYJC cutoff records (deduplicated across 6 PDFs) | **16,697** (from `19,309` raw rows) |
| Junior colleges (FYJC) | **9,083** (`272` verified Mumbai proper cutoffs, `1902` Mumbai-division needing locality check) |
| Professional courses (FPA brochures) | **7** (5 text-extracted, 2 visually inspected from image PDFs) |
| Reference datasets (`categories`, `rounds`, `exams`) | `97` categories, `4` rounds, `2` exams |
| Total structured JSON records created | **131,479** |
| Referenced catalog PDFs missing from repo (`pdfs.json`) | **8** |
| Original PDFs modified or deleted | **0** (all preserved untouched) |

## 2. Generated JSON Datasets

| File | Records | Size |
|---|---:|---:|
| `backend/server/data/json/admission-categories.json` | 97 | 46.3 KB |
| `backend/server/data/json/admission-rounds.json` | 4 | 2.2 KB |
| `backend/server/data/json/courses.json` | 7 | 36.0 KB |
| `backend/server/data/json/data-sources.json` | 23 | 17.9 KB |
| `backend/server/data/json/engineering-colleges.json` | 387 | 883.5 KB |
| `backend/server/data/json/engineering-cutoffs.json` | 104,815 | 66.17 MB |
| `backend/server/data/json/engineering-intake-capacity.json` | 387 | 290.6 KB |
| `backend/server/data/json/entrance-exams.json` | 2 | 1.3 KB |
| `backend/server/data/json/fyjc-cutoffs.json` | 16,697 | 8.57 MB |
| `backend/server/data/json/junior-colleges.json` | 9,083 | 6.40 MB |

## 3. Extraction Summary Per Source PDF

### 3.1 Engineering CAP Round PDFs (A.Y. 2026-27)

| PDF | Pages | Records | Duplicates Skipped | Unmatched Cells | Missing Ranks | Invalid % | Years Found |
|---|---:|---:|---:|---:|---:|---:|---|
| `Cap round 1 Maharashtra .pdf` | 1,580 | 35,925 | 114 | 20 | 79 | 0 | 2026-27 |
| `Cap round 2 Maharashtra.pdf` | 1,540 | 34,336 | 54 | 1 | 53 | 0 | 2026-27 |
| `Cap round 3 Maharashtra.pdf` | 1,415 | 19,814 | 24 | 1 | 24 | 0 | 2026-27 |
| `Cap round 4 Maharashtra.pdf` | 1,275 | 14,740 | 24 | 0 | 24 | 0 | 2026-27 |

### 3.2 FYJC Cutoff PDFs (General Category Only; No Academic Year Header in PDF)

| PDF | Stream | Pages | Empty Pages | Raw CC Lines | Extracted | pdfplumber Recovered | Still Unparsed | Invalid Numeric |
|---|---|---:|---|---:|---:|---:|---:|---:|
| `Arts (Mumbai).pdf` | Arts | 26 | [26] | 525 | 525 | 0 | 0 | 0 |
| `Commerce Mumbai1).pdf` | Commerce | 63 | [63] | 1,175 | 1,175 | 0 | 0 | 0 |
| `Science (Mumbai).pdf` | Science | 39 | [39] | 912 | 912 | 0 | 0 | 0 |
| `Arts.pdf` | Arts | 351 | [351] | 5,866 | 5,866 | 1 | 0 | 0 |
| `Commerce.pdf` | Commerce | 193 | [193] | 3,690 | 3,690 | 3 | 0 | 0 |
| `Science.pdf` | Science | 414 | [414] | 7,141 | 7,141 | 3 | 0 | 0 |

- **Exact cross-PDF duplicates merged (Mumbai PDF vs Maharashtra PDF):** `2,612` (preserved in `alsoInSources`)
- **Same-file duplicate rows merged:** `0`
- **Choice codes with conflicting marks/percentages:** `0`
- **Only in Mumbai PDF (not in Maharashtra PDF):** `0`
- **Only in Maharashtra PDF with Region=Mumbai (not in Mumbai PDF):** `0`

### 3.3 Professional Course Brochures (FPA Collaboration)

| PDF | Pages | Embedded Text Chars | Extraction Method | Manual Verification? |
|---|---:|---:|---|---|
| `ACCA FPA Brochure.pdf` | 8 | 0 | `visual_image_inspection` | Yes |
| `AI Certification in Business  & Finance - BFSI FPA Brochure.pdf` | 9 | 15,163 | `pypdf_text_extraction` | No |
| `CFA FPA Brochure.pdf` | 8 | 0 | `visual_image_inspection` | Yes |
| `CFP Brochure 2026 FPA.pdf` | 10 | 17,646 | `pypdf_text_extraction` | No |
| `CMA (US)_Brochure_2026 FPA.pdf` | 12 | 21,088 | `pypdf_text_extraction` | No |
| `FMAA FPA Brochure.pdf` | 8 | 11,942 | `pypdf_text_extraction_and_visual_check` | No |
| `IBOC_CISI FPA brochure.pdf` | 10 | 15,231 | `pypdf_text_extraction` | No |

## 4. Validation Checks

| Dataset | Records | Duplicate IDs | Missing Source | Missing Required Fields | Invalid Numeric |
|---|---:|---:|---:|---|---:|
| `engineering-cutoffs.json` | 104,815 | 0 | 0 | None | 0 |
| `engineering-colleges.json` | 387 | 0 | 0 | None | 0 |
| `engineering-intake-capacity.json` | 387 | 0 | 0 | None | 0 |
| `fyjc-cutoffs.json` | 16,697 | 0 | 0 | None | 0 |
| `junior-colleges.json` | 9,083 | 0 | 0 | None | 0 |
| `courses.json` | 7 | 0 | 0 | None | 0 |

### Detailed Anomaly & Consistency Findings

- **Engineering wrong academic year:** `0`
- **Engineering missing merit rank (percentile present):** `0`
- **Engineering non-positive rank:** `0`
- **Engineering unmatched cells across all 4 PDFs:** `22`
- **Engineering duplicates skipped during extraction:** `216`
- **Engineering zero-value percentiles (`0.0`):** `0`
- **FYJC zero-value percentages (`0.0`):** `0`
- **FYJC marks-vs-percentage mismatch (>0.11% diff vs `marks / 500 * 100`):** `0`
- **FYJC rows unparsed after regex + pdfplumber fallback:** `0`

- **CAP vs Intake Excel reconciliation:**
  - CAP-only institute codes (not in `Intake capacity.xlsx`): `[]`
  - Intake-only institute codes (no CAP cutoff entries): `0` → `[]`
  - Note: 43 non-Mumbai-region institutes outside `03xxx` had names without a comma-separated city token (`city: null`); only `03726` (`IImperial College of Engineering`) is in Mumbai/Konkan DTE region `03` with unverified locality.

## 5. Mumbai Scope Classification

- **Engineering (`2026-27`):** Strictly separated `isMumbai` (Mumbai City & Mumbai Suburban districts only) from `isMMR` (includes Navi Mumbai, Thane, Mira-Bhayandar, Kalyan, Dombivli, Ulhasnagar, Vasai, Virar, Boisar, Palghar, Panvel, Karjat, Khalapur).
  - Mumbai proper institutes: **25**
  - MMR total institutes (including Mumbai proper): **64**
  - Previous script had misclassified Vasai, Virar, Palghar, Boisar, Mira Road, Bhayandar as `Western Suburbs` and Navi Mumbai / Panvel under `mmr=True` without distinguishing Mumbai proper.
- **FYJC:**
  - Mumbai-division (`Region == 'Mumbai'`) cutoff records: **2,612**
  - Verified Mumbai proper (name contains Mumbai / Mumbai locality): **272**
  - Marked `isMumbai: null` (Region='Mumbai' division but no locality in college name): **1,902**
  - Non-Mumbai proper records: **14,523** (`14,085` outside Mumbai division + `438` explicitly Navi Mumbai / Thane / Palghar / Raigad inside Mumbai division)
  - Region breakdown: `{"Mumbai": 2612, "Pune": 2892, "Chhatrapati Sambhajinagar": 2427, "Amravati": 2211, "Nashik": 1737, "Latur": 1112, "Nagpur": 1939, "Kolhapur": 1767}`

## 6. Incomplete, Suspicious & Manual Verification Items

1. **Scanned / image-only PDFs extracted visually (verify values manually):**
   - `backend/server/storage/private_pdfs/collab/ACCA FPA Brochure.pdf` (8 pages, 0 text chars)
   - `backend/server/storage/private_pdfs/collab/CFA FPA Brochure.pdf` (8 pages, 0 text chars)
2. **`FMAA FPA Brochure.pdf` page 4 weightage mapping:** Visually verified directly against the rendered page 4 image (`Financial Statement Preparation & Analysis`: 25%, `General Accounting & Financial Management`: 25%, `Planning & Budgeting`: 20%, `Cost Management & Performance Metrics`: 20%, `Professional Ethics`: 10%). Note: source brochure page 4 contains the typo `FMMA` in the bottom-left heading.
3. **FYJC academic year missing inside PDFs:** None of the 6 FYJC PDFs contain an explicit academic year header (PDF creation date is `2026-07-04`). Stored honestly as `academicYear: null`. Note also that these 6 PDFs contain **only General category**, whereas `frontend/src/data/fyjcCutoffs.ts` came from external Excel files (`Arts/Commerce/Science %.xlsx`) with 11 categories labeled `2025-26`.
4. **FYJC `Region='Mumbai'` records needing locality verification:** `1,902` records have `isMumbai: null` because the PDF lists only `Region='Mumbai'` (which covers Mumbai, Thane, Palghar, Navi Mumbai, and Raigad) and the college name does not specify a town/suburb.
5. **Engineering institute `03726` (`IImperial College of Engineering`):** Exact city/district not determinable from PDF name; marked `city: null, isMumbai: false, isMMR: false` for manual verification.
6. **Engineering Intake Excel granularity:** `Intake capacity.xlsx` provides only **institute-level total intake**, not branch-level intake. Therefore `courseCode` and `courseName` are `null`.
7. **Missing catalog PDF binaries referenced in `backend/server/data/pdfs.json` (8 files):**
   - `pdf-fyjc-bk-notes` → `storage/private_pdfs/fyjc_bk_revision_notes.pdf` (file not present in repository)
   - `pdf-fyjc-ocm-notes` → `storage/private_pdfs/fyjc_ocm_revision_notes.pdf` (file not present in repository)
   - `pdf-fyjc-economics-notes` → `storage/private_pdfs/fyjc_economics_master_notes.pdf` (file not present in repository)
   - `pdf-class-11-physics-notes` → `storage/private_pdfs/class_11_physics_notes.pdf` (file not present in repository)
   - `pdf-class-11-chemistry-notes` → `storage/private_pdfs/class_11_chemistry_notes.pdf` (file not present in repository)
   - `pdf-fyjc-sp-notes` → `storage/private_pdfs/fyjc_sp_revision_notes.pdf` (file not present in repository)
   - `pdf-fyjc-maths-notes` → `storage/private_pdfs/fyjc_maths_notes.pdf` (file not present in repository)
   - `pdf-fyjc-arts-notes` → `storage/private_pdfs/fyjc_arts_notes.pdf` (file not present in repository)

## 7. Excluded Non-Target Files

- `frontend/src/assets/students list.xlsx` — Pre-primary school student list (unrelated to Infostaan cutoffs/courses; likely PII).
- `public/Courses-Colab/rzp-key.csv` — Razorpay credential file (excluded, not read).
- `backend/server/data/AnyDesk.exe` — Untracked unrelated binary (left untouched).
- `classes.json`, `internships.json`, `colleges.json` — Not created because no corresponding source PDFs exist in the repository.

## 8. Repeatability

Run the full migration and regenerate all JSON datasets + this report with:

```bash
python scripts/pdf_to_json/extract_engineering.py
python scripts/pdf_to_json/extract_fyjc.py
python scripts/pdf_to_json/extract_courses.py
python scripts/pdf_to_json/build_data_sources_and_report.py
```
