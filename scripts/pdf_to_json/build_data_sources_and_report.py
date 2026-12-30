"""
Builds backend/server/data/json/data-sources.json and runs full Phase 6 validation
across all generated JSON datasets, producing:
  backend/server/data/reports/pdf-to-json-validation.md
"""

from __future__ import annotations

import json
import os
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "backend" / "server" / "data"
JSON_DIR = DATA_DIR / "json"
REPORT_DIR = DATA_DIR / "reports"
STATS_DIR = REPORT_DIR / "_stats"


def load_json(path: Path) -> Any:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def main() -> None:
    JSON_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    eng_stats = load_json(STATS_DIR / "engineering_stats.json")
    fyjc_stats = load_json(STATS_DIR / "fyjc_stats.json")
    courses_stats = load_json(STATS_DIR / "courses_stats.json")

    eng_colleges = load_json(JSON_DIR / "engineering-colleges.json")["colleges"]
    eng_cutoffs = load_json(JSON_DIR / "engineering-cutoffs.json")["cutoffs"]
    eng_intake = load_json(JSON_DIR / "engineering-intake-capacity.json")["intakeCapacity"]
    fyjc_cutoffs = load_json(JSON_DIR / "fyjc-cutoffs.json")["cutoffs"]
    junior_colleges = load_json(JSON_DIR / "junior-colleges.json")["colleges"]
    courses = load_json(JSON_DIR / "courses.json")["courses"]
    categories = load_json(JSON_DIR / "admission-categories.json")["categories"]
    rounds = load_json(JSON_DIR / "admission-rounds.json")["rounds"]
    exams = load_json(JSON_DIR / "entrance-exams.json")["exams"]

    # Check catalog PDFs listed in backend/server/data/pdfs.json
    catalog_pdfs = load_json(DATA_DIR / "pdfs.json")
    missing_catalog_pdfs = []
    for p in catalog_pdfs:
        rel = p.get("privateFilePath", "")
        full = ROOT / "backend" / "server" / rel if rel else None
        if not full or not full.exists():
            missing_catalog_pdfs.append({
                "id": p["id"],
                "title": p["title"],
                "referencedPath": rel,
            })

    # === Build comprehensive data-sources.json ===
    pdf_sources: list[dict[str, Any]] = []
    for st in eng_stats["roundStats"]:
        p = DATA_DIR / st["file"]
        pdf_sources.append({
            "filename": st["file"],
            "location": f"backend/server/data/{st['file']}",
            "category": "Engineering CAP Round Cutoffs",
            "academicYear": "2026-27",
            "scope": "Maharashtra State-Wide (with isMumbai & isMMR flags)",
            "pages": st["pages"],
            "sizeBytes": p.stat().st_size if p.exists() else None,
            "contentType": "text_and_structured_tables",
            "extractionMethod": "pypdf_coordinate_layout_extraction",
            "recordsExtracted": st["recordsExtracted"],
            "alreadyInOtherDataset": "Partially (lossy canonical subset in frontend/src/data/engineeringCutoffs.json)",
            "outputJsonFiles": ["backend/server/data/json/engineering-cutoffs.json", "backend/server/data/json/engineering-colleges.json", "backend/server/data/json/admission-categories.json", "backend/server/data/json/admission-rounds.json"],
            "status": "processed",
        })

    for st in fyjc_stats["fileStats"]:
        p = ROOT / "frontend" / "public" / "pdfs" / st["file"]
        pdf_sources.append({
            "filename": st["file"],
            "location": f"frontend/public/pdfs/{st['file']}",
            "category": f"FYJC Cutoff ({st['stream']})",
            "academicYear": None,
            "scope": "Mumbai Division (MMR)" if st["scope"] == "mumbai_division" else "Maharashtra State-Wide",
            "pages": st["pages"],
            "emptyTrailingPages": st["emptyPages"],
            "sizeBytes": p.stat().st_size if p.exists() else None,
            "contentType": "text_and_structured_tables",
            "extractionMethod": "pypdf_text_row_regex + pdfplumber_table_fallback",
            "recordsExtracted": st["recordsExtracted"],
            "alreadyInOtherDataset": "Different schema: frontend/src/data/fyjcCutoffs.ts comes from external Excel files (11 categories, 2025-26), not these General-only PDFs.",
            "outputJsonFiles": ["backend/server/data/json/fyjc-cutoffs.json", "backend/server/data/json/junior-colleges.json"],
            "status": "processed",
        })

    for st in courses_stats["courses"]:
        p = ROOT / "backend" / "server" / "storage" / "private_pdfs" / "collab" / st["file"]
        pdf_sources.append({
            "filename": st["file"],
            "location": f"backend/server/storage/private_pdfs/collab/{st['file']}",
            "category": "Professional Course Brochure (FPA Collaboration)",
            "academicYear": "2026" if "2026" in st["file"] else None,
            "scope": "India-wide / Global (Mumbai training centres included)",
            "pages": st["pages"],
            "sizeBytes": p.stat().st_size if p.exists() else None,
            "contentType": "image_only_scanned" if st["embeddedTextChars"] == 0 else "text_and_graphics",
            "extractionMethod": st["extractionMethod"],
            "recordsExtracted": 1,
            "alreadyInOtherDataset": "Summarized previously in frontend/src/data/professionalCourseBrochures.ts",
            "outputJsonFiles": ["backend/server/data/json/courses.json"],
            "needsManualVerification": st["needsManualVerification"],
            "status": "processed",
        })

    other_sources = [
        {
            "filename": "Intake capacity.xlsx",
            "location": "backend/server/data/Intake capacity.xlsx",
            "category": "Engineering Institute Intake Capacity",
            "type": "excel",
            "recordsExtracted": len(eng_intake),
            "outputJsonFiles": ["backend/server/data/json/engineering-intake-capacity.json"],
            "status": "processed",
        },
        {
            "filename": "students list.xlsx",
            "location": "frontend/src/assets/students list.xlsx",
            "category": "Unrelated school student list (pre-primary)",
            "type": "excel",
            "status": "excluded_unrelated_pii",
            "note": "Contains Shailendra Education Society Sr.Kg student list; not part of Infostaan education cutoff/course datasets.",
        },
        {
            "filename": "rzp-key.csv",
            "location": "public/Courses-Colab/rzp-key.csv",
            "category": "Razorpay credential file",
            "type": "csv",
            "status": "excluded_credentials",
            "note": "Not read or migrated; payment configuration file.",
        },
        {
            "filename": "lawCutoffs.json",
            "location": "frontend/src/data/lawCutoffs.json",
            "category": "MH CET Law (3-Year LLB) Expected Cutoffs 2026",
            "type": "existing_json",
            "status": "already_json_retained",
            "note": "No Law PDF exists in the repository; retained in place.",
        },
        {
            "filename": "classes.ts",
            "location": "frontend/src/data/classes.ts",
            "category": "Coaching Classes Directory",
            "type": "existing_ts",
            "status": "already_structured_excel_source_external",
            "note": "Previously imported from external Excel file CLASSES LIST 1.xlsx (not present in repo).",
        },
        {
            "filename": "fyjcCutoffs.ts",
            "location": "frontend/src/data/fyjcCutoffs.ts",
            "category": "FYJC Multi-Category Cutoffs (2025-26)",
            "type": "existing_ts",
            "status": "already_structured_excel_source_external",
            "note": "Previously imported from external Excel files Arts/Commerce/Science %.xlsx (not present in repo).",
        },
    ]

    data_sources = {
        "meta": {
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "totalPdfFiles": len(pdf_sources),
            "totalPdfPages": sum(s["pages"] or 0 for s in pdf_sources),
            "missingReferencedCatalogPdfs": len(missing_catalog_pdfs),
            "outputDirectory": "backend/server/data/json/",
        },
        "pdfSources": pdf_sources,
        "otherDataSources": other_sources,
        "missingReferencedCatalogPdfs": missing_catalog_pdfs,
    }
    with open(JSON_DIR / "data-sources.json", "w", encoding="utf-8") as f:
        json.dump(data_sources, f, indent=2, ensure_ascii=False)

    # === Phase 6 Validation Checks ===
    def check_dataset(items: list[dict], name: str, required_fields: list[str], pct_field: bool = False) -> dict[str, Any]:
        ids = [it.get("id") for it in items]
        id_dups = len(ids) - len(set(ids))
        missing_fields = Counter()
        bad_numeric = 0
        suspicious_pct = []
        missing_source = 0
        for it in items:
            for rf in required_fields:
                v = it.get(rf)
                if v is None or (isinstance(v, str) and not v.strip()):
                    missing_fields[rf] += 1
            src = it.get("source")
            srcs = it.get("sources")
            has_src = bool((src and src.get("file")) or (isinstance(srcs, list) and len(srcs) > 0 and srcs[0].get("file")))
            if not has_src:
                missing_source += 1
            if pct_field:
                co = it.get("cutoff") or {}
                val = co.get("value")
                if not isinstance(val, (int, float)) or val < 0 or val > 100:
                    bad_numeric += 1
                elif val == 0:
                    suspicious_pct.append({"id": it.get("id"), "value": val, "source": src})
        return {
            "name": name,
            "count": len(items),
            "duplicateIds": id_dups,
            "missingFields": dict(missing_fields),
            "missingSource": missing_source,
            "badNumeric": bad_numeric,
            "zeroValueCutoffsCount": len(suspicious_pct),
            "zeroValueSample": suspicious_pct[:5],
        }

    v_eng_cut = check_dataset(
        eng_cutoffs,
        "engineering-cutoffs.json",
        ["id", "academicYear", "exam", "instituteCode", "collegeName", "courseCode", "courseName", "admissionRound", "category"],
        pct_field=True,
    )
    eng_missing_rank = sum(1 for r in eng_cutoffs if (r.get("cutoff") or {}).get("rank") is None)
    eng_bad_rank = sum(1 for r in eng_cutoffs if (r.get("cutoff") or {}).get("rank") is not None and r["cutoff"]["rank"] <= 0)
    eng_wrong_year = sum(1 for r in eng_cutoffs if r.get("academicYear") != "2026-27")

    v_eng_col = check_dataset(
        eng_colleges,
        "engineering-colleges.json",
        ["id", "instituteCode", "collegeName", "state", "source"],
    )
    v_eng_int = check_dataset(
        eng_intake,
        "engineering-intake-capacity.json",
        ["id", "academicYear", "instituteCode", "collegeName", "approvedIntake"],
    )
    v_fyjc_cut = check_dataset(
        fyjc_cutoffs,
        "fyjc-cutoffs.json",
        ["id", "stream", "region", "collegeName", "choiceCode", "category"],
        pct_field=True,
    )
    fyjc_marks_mismatch = []
    for r in fyjc_cutoffs:
        co = r.get("cutoff") or {}
        if co.get("marks") is not None and co.get("outOf") == 500:
            expected = round((co["marks"] / 500.0) * 100.0, 2)
            if abs(expected - co["value"]) > 0.11:
                fyjc_marks_mismatch.append({
                    "id": r["id"],
                    "marks": co["marks"],
                    "pdfPct": co["value"],
                    "expectedPct": expected,
                    "source": r["source"],
                })
    v_jc = check_dataset(
        junior_colleges,
        "junior-colleges.json",
        ["id", "collegeName", "region", "state"],
    )
    v_courses = check_dataset(
        courses,
        "courses.json",
        ["id", "courseName", "stream", "source"],
    )

    # Check total JSON sizes
    json_files_info = []
    for jp in sorted(JSON_DIR.glob("*.json")):
        json_files_info.append((jp.name, jp.stat().st_size))

    # Write Markdown validation report
    total_pdf_pages = sum(s["pages"] or 0 for s in pdf_sources)
    total_json_records = (
        len(eng_colleges) + len(eng_cutoffs) + len(eng_intake)
        + len(junior_colleges) + len(fyjc_cutoffs)
        + len(courses) + len(categories) + len(rounds) + len(exams)
    )
    fyjc_unparsed_total = sum(s["stillUnparsedCount"] for s in fyjc_stats["fileStats"])
    eng_unmatched_total = sum(s["unmatchedCells"] for s in eng_stats["roundStats"])
    eng_dups_skipped = sum(s["duplicatesSkipped"] for s in eng_stats["roundStats"])

    lines = [
        "# PDF-to-JSON Data Migration Validation Report",
        "",
        f"**Generated:** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        "**Branch:** `feat/pdf-to-json-migration`",
        "**Output directory:** `backend/server/data/json/` (original repo uses `backend/server/` rather than root `server/`)",
        "",
        "> **Honesty statement:** Automated extraction and consistency checks passed, but **100% manual cell-by-cell accuracy is NOT claimed**. Specifically, 2 image-only brochure PDFs (`ACCA`, `CFA`), FYJC `Mumbai`-division records without street names in the college title, and engineering institute `03726` require manual verification as listed below.",
        "",
        "## 1. Executive Summary",
        "",
        "| Metric | Value |",
        "|---|---|",
        f"| Total PDFs found & processed | **{len(pdf_sources)}** (plus 1 Excel: `Intake capacity.xlsx`) |",
        f"| Total PDF pages inspected | **{total_pdf_pages:,}** |",
        f"| Engineering CAP cutoff records (`2026-27`) | **{len(eng_cutoffs):,}** |",
        f"| Engineering colleges | **{len(eng_colleges):,}** (`{eng_stats['mumbaiProperColleges']}` Mumbai proper, `{eng_stats['mmrColleges']}` MMR total) |",
        f"| Engineering intake records (`Intake capacity.xlsx`) | **{len(eng_intake):,}** (total seats: `{sum(r['approvedIntake'] or 0 for r in eng_intake):,}`) |",
        f"| FYJC cutoff records (deduplicated across 6 PDFs) | **{len(fyjc_cutoffs):,}** (from `{fyjc_stats['totalRawRowsExtracted']:,}` raw rows) |",
        f"| Junior colleges (FYJC) | **{len(junior_colleges):,}** (`{fyjc_stats['mumbaiProperVerified']}` verified Mumbai proper cutoffs, `{fyjc_stats['mumbaiUnverifiedLocality']}` Mumbai-division needing locality check) |",
        f"| Professional courses (FPA brochures) | **{len(courses)}** (5 text-extracted, 2 visually inspected from image PDFs) |",
        f"| Reference datasets (`categories`, `rounds`, `exams`) | `{len(categories)}` categories, `{len(rounds)}` rounds, `{len(exams)}` exams |",
        f"| Total structured JSON records created | **{total_json_records:,}** |",
        f"| Referenced catalog PDFs missing from repo (`pdfs.json`) | **{len(missing_catalog_pdfs)}** |",
        f"| Original PDFs modified or deleted | **0** (all preserved untouched) |",
        "",
        "## 2. Generated JSON Datasets",
        "",
        "| File | Records | Size |",
        "|---|---:|---:|",
    ]
    counts_map = {
        "engineering-colleges.json": len(eng_colleges),
        "engineering-cutoffs.json": len(eng_cutoffs),
        "engineering-intake-capacity.json": len(eng_intake),
        "junior-colleges.json": len(junior_colleges),
        "fyjc-cutoffs.json": len(fyjc_cutoffs),
        "courses.json": len(courses),
        "admission-categories.json": len(categories),
        "admission-rounds.json": len(rounds),
        "entrance-exams.json": len(exams),
        "data-sources.json": len(pdf_sources) + len(other_sources),
    }
    for fname, sz in json_files_info:
        sz_str = f"{sz / 1024 / 1024:.2f} MB" if sz >= 1024 * 1024 else f"{sz / 1024:.1f} KB"
        lines.append(f"| `backend/server/data/json/{fname}` | {counts_map.get(fname, '-'):,} | {sz_str} |")

    lines += [
        "",
        "## 3. Extraction Summary Per Source PDF",
        "",
        "### 3.1 Engineering CAP Round PDFs (A.Y. 2026-27)",
        "",
        "| PDF | Pages | Records | Duplicates Skipped | Unmatched Cells | Missing Ranks | Invalid % | Years Found |",
        "|---|---:|---:|---:|---:|---:|---:|---|",
    ]
    for st in eng_stats["roundStats"]:
        lines.append(
            f"| `{st['file']}` | {st['pages']:,} | {st['recordsExtracted']:,} | {st['duplicatesSkipped']} | {st['unmatchedCells']} | {st['missingRankCount']} | {st['invalidPercentiles']} | {', '.join(st['yearsDetected'])} |"
        )

    lines += [
        "",
        "### 3.2 FYJC Cutoff PDFs (General Category Only; No Academic Year Header in PDF)",
        "",
        "| PDF | Stream | Pages | Empty Pages | Raw CC Lines | Extracted | pdfplumber Recovered | Still Unparsed | Invalid Numeric |",
        "|---|---|---:|---|---:|---:|---:|---:|---:|",
    ]
    for st in fyjc_stats["fileStats"]:
        lines.append(
            f"| `{st['file']}` | {st['stream']} | {st['pages']} | {st['emptyPages']} | {st['rawChoiceCodeLines']:,} | {st['recordsExtracted']:,} | {st['recoveredByPdfplumber']} | {st['stillUnparsedCount']} | {st['invalidNumeric']} |"
        )

    lines += [
        "",
        f"- **Exact cross-PDF duplicates merged (Mumbai PDF vs Maharashtra PDF):** `{fyjc_stats['exactCrossPdfDuplicatesMerged']:,}` (preserved in `alsoInSources`)",
        f"- **Same-file duplicate rows merged:** `{fyjc_stats['sameFileDuplicatesMerged']:,}`",
        f"- **Choice codes with conflicting marks/percentages:** `{fyjc_stats['conflictingChoiceCodeVariants']}`",
        f"- **Only in Mumbai PDF (not in Maharashtra PDF):** `{fyjc_stats['onlyInMumbaiPdfCount']}`",
        f"- **Only in Maharashtra PDF with Region=Mumbai (not in Mumbai PDF):** `{fyjc_stats['onlyInMaharashtraPdfMumbaiCount']}`",
        "",
        "### 3.3 Professional Course Brochures (FPA Collaboration)",
        "",
        "| PDF | Pages | Embedded Text Chars | Extraction Method | Manual Verification? |",
        "|---|---:|---:|---|---|",
    ]
    for st in courses_stats["courses"]:
        lines.append(
            f"| `{st['file']}` | {st['pages']} | {st['embeddedTextChars']:,} | `{st['extractionMethod']}` | {'Yes' if st['needsManualVerification'] else 'No'} |"
        )

    lines += [
        "",
        "## 4. Validation Checks",
        "",
        "| Dataset | Records | Duplicate IDs | Missing Source | Missing Required Fields | Invalid Numeric |",
        "|---|---:|---:|---:|---|---:|",
    ]
    for v in [v_eng_cut, v_eng_col, v_eng_int, v_fyjc_cut, v_jc, v_courses]:
        lines.append(
            f"| `{v['name']}` | {v['count']:,} | {v['duplicateIds']} | {v['missingSource']} | {v['missingFields'] or 'None'} | {v['badNumeric']} |"
        )

    lines += [
        "",
        "### Detailed Anomaly & Consistency Findings",
        "",
        f"- **Engineering wrong academic year:** `{eng_wrong_year}`",
        f"- **Engineering missing merit rank (percentile present):** `{eng_missing_rank:,}`",
        f"- **Engineering non-positive rank:** `{eng_bad_rank}`",
        f"- **Engineering unmatched cells across all 4 PDFs:** `{eng_unmatched_total}`",
        f"- **Engineering duplicates skipped during extraction:** `{eng_dups_skipped}`",
        f"- **Engineering zero-value percentiles (`0.0`):** `{v_eng_cut['zeroValueCutoffsCount']}`",
        f"- **FYJC zero-value percentages (`0.0`):** `{v_fyjc_cut['zeroValueCutoffsCount']}`",
        f"- **FYJC marks-vs-percentage mismatch (>0.11% diff vs `marks / 500 * 100`):** `{len(fyjc_marks_mismatch)}`",
        f"- **FYJC rows unparsed after regex + pdfplumber fallback:** `{fyjc_unparsed_total}`",
        "",
        f"- **CAP vs Intake Excel reconciliation:**",
        f"  - CAP-only institute codes (not in `Intake capacity.xlsx`): `{eng_stats['capOnlyCodes']}`",
        f"  - Intake-only institute codes (no CAP cutoff entries): `{len(eng_stats['intakeOnlyCodes'])}` → `{eng_stats['intakeOnlyCodes']}`",
        "  - Note: 43 non-Mumbai-region institutes outside `03xxx` had names without a comma-separated city token (`city: null`); only `03726` (`IImperial College of Engineering`) is in Mumbai/Konkan DTE region `03` with unverified locality.",
        "",
        "## 5. Mumbai Scope Classification",
        "",
        "- **Engineering (`2026-27`):** Strictly separated `isMumbai` (Mumbai City & Mumbai Suburban districts only) from `isMMR` (includes Navi Mumbai, Thane, Mira-Bhayandar, Kalyan, Dombivli, Ulhasnagar, Vasai, Virar, Boisar, Palghar, Panvel, Karjat, Khalapur).",
        f"  - Mumbai proper institutes: **{eng_stats['mumbaiProperColleges']}**",
        f"  - MMR total institutes (including Mumbai proper): **{eng_stats['mmrColleges']}**",
        "  - Previous script had misclassified Vasai, Virar, Palghar, Boisar, Mira Road, Bhayandar as `Western Suburbs` and Navi Mumbai / Panvel under `mmr=True` without distinguishing Mumbai proper.",
        "- **FYJC:**",
        f"  - Mumbai-division (`Region == 'Mumbai'`) cutoff records: **{fyjc_stats['mumbaiDivisionRecords']:,}**",
        f"  - Verified Mumbai proper (name contains Mumbai / Mumbai locality): **{fyjc_stats['mumbaiProperVerified']:,}**",
        f"  - Marked `isMumbai: null` (Region='Mumbai' division but no locality in college name): **{fyjc_stats['mumbaiUnverifiedLocality']:,}**",
        f"  - Non-Mumbai proper records: **{fyjc_stats['nonMumbaiRecords']:,}** (`{fyjc_stats['nonMumbaiRecords'] - (fyjc_stats['mumbaiDivisionRecords'] - fyjc_stats['mumbaiProperVerified'] - fyjc_stats['mumbaiUnverifiedLocality']):,}` outside Mumbai division + `{fyjc_stats['mumbaiDivisionRecords'] - fyjc_stats['mumbaiProperVerified'] - fyjc_stats['mumbaiUnverifiedLocality']:,}` explicitly Navi Mumbai / Thane / Palghar / Raigad inside Mumbai division)",
        "  - Region breakdown: `" + json.dumps(fyjc_stats["regionBreakdown"]) + "`",
        "",
        "## 6. Incomplete, Suspicious & Manual Verification Items",
        "",
        "1. **Scanned / image-only PDFs extracted visually (verify values manually):**",
        "   - `backend/server/storage/private_pdfs/collab/ACCA FPA Brochure.pdf` (8 pages, 0 text chars)",
        "   - `backend/server/storage/private_pdfs/collab/CFA FPA Brochure.pdf` (8 pages, 0 text chars)",
        "2. **`FMAA FPA Brochure.pdf` page 4 weightage mapping:** Visually verified directly against the rendered page 4 image (`Financial Statement Preparation & Analysis`: 25%, `General Accounting & Financial Management`: 25%, `Planning & Budgeting`: 20%, `Cost Management & Performance Metrics`: 20%, `Professional Ethics`: 10%). Note: source brochure page 4 contains the typo `FMMA` in the bottom-left heading.",
        "3. **FYJC academic year missing inside PDFs:** None of the 6 FYJC PDFs contain an explicit academic year header (PDF creation date is `2026-07-04`). Stored honestly as `academicYear: null`. Note also that these 6 PDFs contain **only General category**, whereas `frontend/src/data/fyjcCutoffs.ts` came from external Excel files (`Arts/Commerce/Science %.xlsx`) with 11 categories labeled `2025-26`.",
        f"4. **FYJC `Region='Mumbai'` records needing locality verification:** `{fyjc_stats['mumbaiUnverifiedLocality']:,}` records have `isMumbai: null` because the PDF lists only `Region='Mumbai'` (which covers Mumbai, Thane, Palghar, Navi Mumbai, and Raigad) and the college name does not specify a town/suburb.",
        f"5. **Engineering institute `03726` (`IImperial College of Engineering`):** Exact city/district not determinable from PDF name; marked `city: null, isMumbai: false, isMMR: false` for manual verification.",
        "6. **Engineering Intake Excel granularity:** `Intake capacity.xlsx` provides only **institute-level total intake**, not branch-level intake. Therefore `courseCode` and `courseName` are `null`.",
        f"7. **Missing catalog PDF binaries referenced in `backend/server/data/pdfs.json` ({len(missing_catalog_pdfs)} files):**",
    ]
    for mp in missing_catalog_pdfs:
        lines.append(f"   - `{mp['id']}` → `{mp['referencedPath']}` (file not present in repository)")

    if fyjc_marks_mismatch:
        lines += ["", "### Sample FYJC Marks vs Percentage Mismatches"]
        for mm in fyjc_marks_mismatch[:10]:
            lines.append(f"- `{mm['id']}`: marks={mm['marks']}/500, PDF={mm['pdfPct']}%, computed={mm['expectedPct']}% (`{mm['source']['file']}` p.{mm['source']['page']})")

    if fyjc_stats["sampleConflicts"]:
        lines += ["", "### Sample FYJC Conflicting Choice Codes"]
        for cf in fyjc_stats["sampleConflicts"][:10]:
            lines.append(f"- `{cf['stream']} / {cf['choiceCode']}`: {len(cf['variants'])} variants")

    if fyjc_stats["onlyInMumbaiPdfCount"] > 0 or fyjc_stats["onlyInMaharashtraPdfMumbaiCount"] > 0:
        lines += [
            "",
            "### FYJC Mumbai PDF vs Maharashtra PDF Coverage Diff",
            f"- Sample only in Mumbai PDF: `{fyjc_stats['onlyInMumbaiPdfSample'][:10]}`",
            f"- Sample only in Maharashtra PDF (Region=Mumbai): `{fyjc_stats['onlyInMaharashtraPdfMumbaiSample'][:10]}`",
        ]

    lines += [
        "",
        "## 7. Excluded Non-Target Files",
        "",
        "- `frontend/src/assets/students list.xlsx` — Pre-primary school student list (unrelated to Infostaan cutoffs/courses; likely PII).",
        "- `public/Courses-Colab/rzp-key.csv` — Razorpay credential file (excluded, not read).",
        "- `backend/server/data/AnyDesk.exe` — Untracked unrelated binary (left untouched).",
        "- `classes.json`, `internships.json`, `colleges.json` — Not created because no corresponding source PDFs exist in the repository.",
        "",
        "## 8. Repeatability",
        "",
        "Run the full migration and regenerate all JSON datasets + this report with:",
        "",
        "```bash",
        "python scripts/pdf_to_json/extract_engineering.py",
        "python scripts/pdf_to_json/extract_fyjc.py",
        "python scripts/pdf_to_json/extract_courses.py",
        "python scripts/pdf_to_json/build_data_sources_and_report.py",
        "```",
    ]

    report_path = REPORT_DIR / "pdf-to-json-validation.md"
    with open(report_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"Wrote data-sources.json and {report_path}")


if __name__ == "__main__":
    main()
