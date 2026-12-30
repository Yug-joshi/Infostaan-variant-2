"""
Repeatable PDF-to-JSON extractor for FYJC (11th Junior College) Cutoff PDFs.

Source PDFs (under frontend/public/pdfs/):
  - Arts (Mumbai).pdf (26 pages)
  - Commerce Mumbai1).pdf (63 pages)
  - Science (Mumbai).pdf (39 pages)
  - Arts.pdf (351 pages)
  - Commerce.pdf (193 pages)
  - Science.pdf (414 pages)

Outputs (under backend/server/data/json/):
  - junior-colleges.json
  - fyjc-cutoffs.json

Columns present in all 6 PDFs:
  Region | College Name | Status | Medium | Choice Code | General | General %

Note: These PDFs contain ONLY the General category (marks out of 500 and percentage).
They do NOT contain an explicit academic year header (PDF creation date is 2026-07-04),
so academicYear is set to null honestly.
"""

from __future__ import annotations

import json
import re
import time
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

import pdfplumber
import pypdf

ROOT = Path(__file__).resolve().parents[2]
PDF_DIR = ROOT / "frontend" / "public" / "pdfs"
DATA_DIR = ROOT / "backend" / "server" / "data"
OUT_DIR = DATA_DIR / "json"
STATS_DIR = DATA_DIR / "reports" / "_stats"

FYJC_FILES = [
    ("Arts", "mumbai_division", "Arts (Mumbai).pdf"),
    ("Commerce", "mumbai_division", "Commerce Mumbai1).pdf"),
    ("Science", "mumbai_division", "Science (Mumbai).pdf"),
    ("Arts", "maharashtra", "Arts.pdf"),
    ("Commerce", "maharashtra", "Commerce.pdf"),
    ("Science", "maharashtra", "Science.pdf"),
]

# Known non-Mumbai-proper towns/cities commonly appearing inside FYJC "Mumbai" division PDFs
NON_MUMBAI_MARKERS = re.compile(
    r"\b(NAVI\s+MUMBAI|VASHI|NERUL|BELAPUR|KHARGHAR|KAMOTHE|AIROLI|GHANSOLI|"
    r"KOPAR\s*KHAIRANE|PANVEL|NEW\s+PANVEL|KALAMBOLI|ULWE|SANPADA|TURBHE|SEAWOODS|"
    r"THANE|KALWA|KALAWA|MUMBRA|DIVA|DOMBIVLI|DOMBIVALI|KALYAN|ULHASNAGAR|AMBERNATH|"
    r"BADLAPUR|BHIWANDI|MIRA\s*ROAD|BHAYANDAR|BHAYANDER|SHAHAPUR|MURBAD|ASANGAON|"
    r"TITWALA|VANGANI|PALGHAR|VASAI|VIRAR|NALLASOPARA|NALASOPARA|BOISAR|DAHANU|WADA|"
    r"JAWHAR|MOKHADA|TALASARI|VIKRAMGAD|KARJAT|KHOPOLI|KHALAPUR|PEN|ALIBAG|ALIBAUG|"
    r"URAN|ROHA|RASAYANI|SHILPHATA|KHODALA|NILAJE|TALOJA|KOPROLI|SHEDUNG|NERAL|"
    r"MAHAD|MANGAON|PALI|SUDHAGAD|MATHERAN|SHIVKAR|MOHPADA)\b",
    re.IGNORECASE,
)

MUMBAI_PROPER_MARKERS = re.compile(
    r"\b(MUMBAI|FORT|COLABA|CHURCHGATE|MARINE\s+LINES|CHARNI\s+ROAD|GRANT\s+ROAD|"
    r"GIRGAON|GIRGAUM|BYCULLA|DADAR|MATUNGA|SION|WADALA|PAREL|LOWER\s+PAREL|WORLI|"
    r"MAHIM|BANDRA|KHAR|SANTACRUZ|VILE\s+PARLE|ANDHERI|JOGESHWARI|GOREGAON|MALAD|"
    r"KANDIVALI|BORIVALI|DAHISAR|KURLA|GHATKOPAR|VIKHROLI|KANJURMARG|BHANDUP|MULUND|"
    r"POWAI|CHEMBUR|GOVANDI|MANKHURD|TROMBAY|VIDYAVIHAR|TARDEO|MALABAR\s+HILL|"
    r"NAVPADA|PRABHADEVI|CHINCHPOKLI|SEWRI|MAZGAON|DONGARI|DONGRI|KALBADEVI|"
    r"MULUND\s*WEST|MULUND\s*EAST|VERSOVA|JUHU|MAROL|SAKINAKA|CHANDIVALI|ANTROP\s+HILL|ANTOP\s+HILL)\b",
    re.IGNORECASE,
)

CHOICE_CODE_RE = re.compile(r"\b([A-Z]{2}\d+[A-Z0-9]{3})\b")
KNOWN_REGIONS = {
    "Mumbai", "Pune", "Nagpur", "Nashik", "Amravati", "Aurangabad",
    "Chhatrapati Sambhajinagar", "Kolhapur", "Latur", "Konkan",
}
KNOWN_STATUSES = [
    "Self Financed",
    "Un-Aided",
    "Aided",
    "Government",
    "Govt.",
    "Partial Aided",
    "Permanently Unaided",
    "Minority",
    "BMC",
    "Municipal",
]
ROW_RE = re.compile(
    r"^(?P<region>Mumbai|Pune|Nagpur|Nashik|Amravati|Aurangabad|Chhatrapati Sambhajinagar|Chhatrapati|Sambhajinagar|Kolhapur|Latur|Konkan)\s+"
    r"(?P<college>.+?)\s+"
    r"(?P<status>Partially Aided\s*\([^)]*\)|Partially Aided|Partial Aided|Government\s*/\s*Local Body|Self Financed|Permanently Unaided|Un-Aided|UnAided|Government|Aided|BMC)\s+"
    r"(?P<medium>[A-Za-z]+(?:-[A-Za-z]+)?)\s+"
    r"(?P<choice>[A-Z]{2}\d+[A-Z0-9]{3})\s+"
    r"(?P<marks>\d{1,3})\s+"
    r"(?P<pct>\d{1,3}(?:\.\d+)?)\s*%$"
)


def classify_fyjc_mumbai_scope(region: str, college_name: str) -> tuple[bool | None, str]:
    """
    Strictly classify whether a junior college row is inside Mumbai proper (Mumbai City / Suburban)
    based ONLY on explicit PDF Region and college name evidence.
    Returns (isMumbaiProper_or_None, note).
    """
    if region != "Mumbai":
        return False, f"FYJC division is {region}, outside Mumbai."
    if NON_MUMBAI_MARKERS.search(college_name):
        return False, "College name indicates Navi Mumbai / Thane / Palghar / Raigad (outside Mumbai proper)."
    if MUMBAI_PROPER_MARKERS.search(college_name):
        return True, "Mumbai proper locality or 'Mumbai' explicitly present in college name."
    return None, "FYJC PDF specifies Region='Mumbai' (MMR division) without a street/locality in the college name; manual verification needed for Mumbai proper vs Thane/Palghar/Navi Mumbai/Raigad."


def extract_fyjc_pdf(stream: str, scope: str, filename: str) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    path = PDF_DIR / filename
    t0 = time.time()
    records: list[dict[str, Any]] = []
    empty_pages: list[int] = []
    unparsed_lines: list[dict[str, Any]] = []
    pdf_meta_created = None

    with pypdf.PdfReader(str(path)) as reader:  # type: ignore
        pdf_meta_created = str(reader.metadata.get("/CreationDate", "")) if reader.metadata else None
        total_pages = len(reader.pages)
        # Fallback: pypdf PdfReader isn't a context manager in all versions
        raise RuntimeError("unused")
    return records, {}


def extract_fyjc_pdf_plumbing(stream: str, scope: str, filename: str) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    path = PDF_DIR / filename
    t0 = time.time()
    reader = pypdf.PdfReader(str(path))
    total_pages = len(reader.pages)
    pdf_meta_created = str(reader.metadata.get("/CreationDate", "")) if reader.metadata else None

    records: list[dict[str, Any]] = []
    empty_pages: list[int] = []
    unparsed_choice_lines: list[dict[str, Any]] = []
    invalid_numeric = 0
    raw_choice_code_count = 0

    for page_idx, page in enumerate(reader.pages):
        page_num = page_idx + 1
        txt = page.extract_text() or ""
        if not txt.strip():
            empty_pages.append(page_num)
            continue

        # Join wrapped multi-line rows: a row begins with a known Region and ends with "%".
        buf: list[str] = []
        raw_lines = [ln.strip() for ln in txt.splitlines() if ln.strip()]
        for ln in raw_lines:
            if "Region College Name Status" in ln:
                continue
            if CHOICE_CODE_RE.search(ln):
                raw_choice_code_count += 1
            starts_new = any(ln.startswith(r + " ") or ln == r for r in KNOWN_REGIONS) or ln.startswith("Chhatrapati ") or ln.startswith("Sambhajinagar ")
            if starts_new and buf and not (buf[-1].endswith("Chhatrapati") and ln.startswith("Sambhajinagar")):
                joined = re.sub(r"\s+", " ", " ".join(buf)).strip()
                m = ROW_RE.match(joined)
                if m:
                    rec = _build_row(m, stream, scope, filename, page_num)
                    if rec["cutoff"]["value"] < 0 or rec["cutoff"]["value"] > 100:
                        invalid_numeric += 1
                    records.append(rec)
                elif CHOICE_CODE_RE.search(joined):
                    unparsed_choice_lines.append({"page": page_num, "line": joined[:200]})
                buf = [ln]
            else:
                buf.append(ln)

            if buf and buf[-1].endswith("%") and CHOICE_CODE_RE.search(" ".join(buf)):
                joined = re.sub(r"\s+", " ", " ".join(buf)).strip()
                m = ROW_RE.match(joined)
                if m:
                    rec = _build_row(m, stream, scope, filename, page_num)
                    if rec["cutoff"]["value"] < 0 or rec["cutoff"]["value"] > 100:
                        invalid_numeric += 1
                    records.append(rec)
                elif CHOICE_CODE_RE.search(joined):
                    unparsed_choice_lines.append({"page": page_num, "line": joined[:200]})
                buf = []

        if buf:
            joined = re.sub(r"\s+", " ", " ".join(buf)).strip()
            m = ROW_RE.match(joined)
            if m:
                rec = _build_row(m, stream, scope, filename, page_num)
                records.append(rec)
            elif CHOICE_CODE_RE.search(joined):
                unparsed_choice_lines.append({"page": page_num, "line": joined[:200]})

    # Cross-check unparsed pages using pdfplumber table extraction (fast when regex catches >99%)
    recovered_by_plumber = 0
    still_unparsed: list[dict[str, Any]] = []
    if unparsed_choice_lines:
        pages_needed = sorted(set(u["page"] for u in unparsed_choice_lines))
        if len(pages_needed) <= 60:
            with pdfplumber.open(str(path)) as pdf:
                for pnum in pages_needed:
                    tbls = pdf.pages[pnum - 1].extract_tables() or []
                    for tbl in tbls:
                        for row in tbl:
                            if not row or len(row) < 7:
                                continue
                            vals = [re.sub(r"\s+", " ", str(c or "")).strip() for c in row]
                            if vals[0] == "Region" or not vals[0]:
                                continue
                            if CHOICE_CODE_RE.fullmatch(vals[4]):
                                try:
                                    marks = int(vals[5])
                                    pct = float(vals[6].replace("%", "").strip())
                                    exists = any(
                                        r["source"]["page"] == pnum and r["choiceCode"] == vals[4] and r["cutoff"]["marks"] == marks
                                        for r in records
                                    )
                                    if not exists:
                                        region_norm = "Chhatrapati Sambhajinagar" if vals[0] == "Sambhajinagar" else vals[0]
                                        is_m, m_note = classify_fyjc_mumbai_scope(region_norm, vals[1])
                                        records.append({
                                            "id": f"fyjc-{stream.lower()}-{vals[4]}",
                                            "academicYear": None,
                                            "stream": stream,
                                            "region": region_norm,
                                            "collegeName": vals[1],
                                            "status": vals[2] or None,
                                            "medium": vals[3] or None,
                                            "choiceCode": vals[4],
                                            "category": "General",
                                            "admissionRound": None,
                                            "cutoff": {
                                                "type": "percentage",
                                                "value": pct,
                                                "marks": marks,
                                                "outOf": 500,
                                            },
                                            "isMumbaiDivision": region_norm == "Mumbai",
                                            "isMumbai": is_m,
                                            "locationNote": m_note,
                                            "source": {
                                                "file": filename,
                                                "page": pnum,
                                                "extractionMethod": "pdfplumber_table_fallback",
                                            },
                                            "pdfScope": scope,
                                        })
                                        recovered_by_plumber += 1
                                except ValueError:
                                    still_unparsed.append({"page": pnum, "row": vals})
        else:
            still_unparsed = unparsed_choice_lines

    elapsed = round(time.time() - t0, 1)
    stat = {
        "file": filename,
        "stream": stream,
        "scope": scope,
        "pages": total_pages,
        "emptyPages": empty_pages,
        "creationDate": pdf_meta_created,
        "rawChoiceCodeLines": raw_choice_code_count,
        "recordsExtracted": len(records),
        "regexUnparsedBeforePlumber": len(unparsed_choice_lines),
        "recoveredByPdfplumber": recovered_by_plumber,
        "stillUnparsed": still_unparsed[:20],
        "stillUnparsedCount": len(still_unparsed),
        "invalidNumeric": invalid_numeric,
        "elapsedSeconds": elapsed,
    }
    print(f"[FYJC] {filename} ({total_pages}p) -> {len(records)} records (raw_cc={raw_choice_code_count}, plumber_recovered={recovered_by_plumber}, unparsed={len(still_unparsed)}, empty_pages={empty_pages}) in {elapsed}s")
    return records, stat


def _build_row(m: re.Match, stream: str, scope: str, filename: str, page_num: int) -> dict[str, Any]:
    region = m.group("region").strip()
    if region in ("Sambhajinagar", "Chhatrapati"):
        region = "Chhatrapati Sambhajinagar"
    college = re.sub(r"\s+", " ", m.group("college").strip())
    status = re.sub(r"\s+", " ", m.group("status").strip())
    medium = m.group("medium").strip()
    choice = m.group("choice").strip()
    marks = int(m.group("marks"))
    pct = float(m.group("pct"))
    is_m, m_note = classify_fyjc_mumbai_scope(region, college)
    return {
        "id": f"fyjc-{stream.lower()}-{choice}",
        "academicYear": None,
        "stream": stream,
        "region": region,
        "collegeName": college,
        "status": status,
        "medium": medium,
        "choiceCode": choice,
        "category": "General",
        "admissionRound": None,
        "cutoff": {
            "type": "percentage",
            "value": pct,
            "marks": marks,
            "outOf": 500,
        },
        "isMumbaiDivision": region == "Mumbai",
        "isMumbai": is_m,
        "locationNote": m_note,
        "source": {
            "file": filename,
            "page": page_num,
            "extractionMethod": "pypdf_text_row_regex",
        },
        "pdfScope": scope,
    }


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    STATS_DIR.mkdir(parents=True, exist_ok=True)

    # Extract all 6 PDFs
    all_raw: list[dict[str, Any]] = []
    file_stats: list[dict[str, Any]] = []

    # Process Mumbai PDFs first, then Maharashtra PDFs
    for stream, scope, fname in FYJC_FILES:
        recs, stat = extract_fyjc_pdf_plumbing(stream, scope, fname)
        all_raw.extend(recs)
        file_stats.append(stat)

    # Deduplicate rows that appear identically in both Mumbai-only and Maharashtra-wide PDFs
    # Keep full traceability via alsoInSources!
    merged: dict[tuple, dict[str, Any]] = {}
    discrepancies: list[dict[str, Any]] = []
    exact_cross_pdf_dups = 0
    same_file_dups = 0

    for rec in all_raw:
        key = (rec["stream"], rec["choiceCode"], rec["cutoff"]["marks"], rec["cutoff"]["value"])
        if key in merged:
            existing = merged[key]
            src = rec["source"]
            if src["file"] == existing["source"]["file"]:
                same_file_dups += 1
            else:
                exact_cross_pdf_dups += 1
            existing.setdefault("alsoInSources", [])
            if not any(s["file"] == src["file"] and s["page"] == src["page"] for s in existing["alsoInSources"]):
                existing["alsoInSources"].append({"file": src["file"], "page": src["page"]})
        else:
            merged[key] = rec

    # Check if any (stream, choiceCode) has conflicting marks/pct across sources
    by_code: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    for rec in merged.values():
        by_code[(rec["stream"], rec["choiceCode"])].append(rec)
    for (stream, cc), items in by_code.items():
        if len(items) > 1:
            discrepancies.append({
                "stream": stream,
                "choiceCode": cc,
                "variants": [
                    {
                        "collegeName": it["collegeName"],
                        "marks": it["cutoff"]["marks"],
                        "pct": it["cutoff"]["value"],
                        "source": it["source"],
                    }
                    for it in items
                ],
            })

    # Check Mumbai PDF vs Maharashtra PDF subset coverage (BEFORE popping pdfScope)
    mumbai_from_mumbai_pdf = set(
        (r["stream"], r["choiceCode"]) for r in all_raw if r.get("pdfScope") == "mumbai_division"
    )
    mumbai_from_mh_pdf = set(
        (r["stream"], r["choiceCode"]) for r in all_raw if r.get("pdfScope") == "maharashtra" and r["region"] == "Mumbai"
    )

    # Assign strictly unique IDs (append suffix if same choiceCode appears with different marks)
    id_counts: Counter = Counter()
    final_cutoffs: list[dict[str, Any]] = []
    for rec in merged.values():
        base_id = rec["id"]
        id_counts[base_id] += 1
        if id_counts[base_id] > 1:
            rec["id"] = f"{base_id}-{id_counts[base_id]}"
        # remove internal helper field
        rec.pop("pdfScope", None)
        final_cutoffs.append(rec)

    # Build deduplicated junior-colleges.json
    colleges_map: dict[tuple[str, str], dict[str, Any]] = {}
    for rec in final_cutoffs:
        # Group by (region, normalized collegeName) without merging different names
        ckey = (rec["region"], rec["collegeName"].upper().strip())
        if ckey not in colleges_map:
            colleges_map[ckey] = {
                "id": f"jc-{len(colleges_map) + 1:05d}",
                "collegeName": rec["collegeName"],
                "region": rec["region"],
                "state": "Maharashtra",
                "isMumbaiDivision": rec["isMumbaiDivision"],
                "isMumbai": rec["isMumbai"],
                "locationNote": rec["locationNote"],
                "choiceCodes": [],
                "streams": [],
                "statuses": [],
                "mediums": [],
                "sources": [],
            }
        entry = colleges_map[ckey]
        if rec["choiceCode"] not in entry["choiceCodes"]:
            entry["choiceCodes"].append(rec["choiceCode"])
        if rec["stream"] not in entry["streams"]:
            entry["streams"].append(rec["stream"])
        if rec["status"] and rec["status"] not in entry["statuses"]:
            entry["statuses"].append(rec["status"])
        if rec["medium"] and rec["medium"] not in entry["mediums"]:
            entry["mediums"].append(rec["medium"])
        src_obj = {"file": rec["source"]["file"], "page": rec["source"]["page"]}
        if src_obj not in entry["sources"]:
            entry["sources"].append(src_obj)

    junior_colleges = list(colleges_map.values())

    # Write outputs
    cutoffs_path = OUT_DIR / "fyjc-cutoffs.json"
    with open(cutoffs_path, "w", encoding="utf-8") as f:
        json.dump({
            "meta": {
                "dataset": "fyjc-cutoffs",
                "academicYear": None,
                "academicYearNote": "Source FYJC PDFs do not contain an explicit academic year header (PDF CreationDate is 2026-07-04). Existing frontend fyjcCutoffs.ts uses separate Excel files labeled 2025-26.",
                "totalRecords": len(final_cutoffs),
                "mumbaiDivisionRecords": sum(1 for r in final_cutoffs if r["isMumbaiDivision"]),
                "mumbaiProperVerified": sum(1 for r in final_cutoffs if r["isMumbai"] is True),
                "mumbaiUnverifiedLocality": sum(1 for r in final_cutoffs if r["isMumbai"] is None),
                "nonMumbaiRecords": sum(1 for r in final_cutoffs if r["isMumbai"] is False),
                "categoriesPresent": ["General"],
                "sourceFiles": [f for _, _, f in FYJC_FILES],
            },
            "cutoffs": final_cutoffs,
        }, f, separators=(",", ":"), ensure_ascii=False)

    jc_path = OUT_DIR / "junior-colleges.json"
    with open(jc_path, "w", encoding="utf-8") as f:
        json.dump({
            "meta": {
                "dataset": "junior-colleges",
                "totalColleges": len(junior_colleges),
                "mumbaiDivisionColleges": sum(1 for c in junior_colleges if c["isMumbaiDivision"]),
                "mumbaiProperVerified": sum(1 for c in junior_colleges if c["isMumbai"] is True),
                "mumbaiUnverifiedLocality": sum(1 for c in junior_colleges if c["isMumbai"] is None),
                "sourceFiles": [f for _, _, f in FYJC_FILES],
            },
            "colleges": junior_colleges,
        }, f, indent=2, ensure_ascii=False)

    print(f"  Wrote fyjc-cutoffs.json ({cutoffs_path.stat().st_size / 1024 / 1024:.2f} MB) - {len(final_cutoffs)} unique records")
    print(f"  Wrote junior-colleges.json ({jc_path.stat().st_size / 1024 / 1024:.2f} MB) - {len(junior_colleges)} colleges")

    stats = {
        "fileStats": file_stats,
        "totalRawRowsExtracted": len(all_raw),
        "totalDeduplicatedRecords": len(final_cutoffs),
        "exactCrossPdfDuplicatesMerged": exact_cross_pdf_dups,
        "sameFileDuplicatesMerged": same_file_dups,
        "conflictingChoiceCodeVariants": len(discrepancies),
        "sampleConflicts": discrepancies[:20],
        "mumbaiPdfChoiceCodes": len(mumbai_from_mumbai_pdf),
        "maharashtraPdfMumbaiChoiceCodes": len(mumbai_from_mh_pdf),
        "onlyInMumbaiPdfCount": len(mumbai_from_mumbai_pdf - mumbai_from_mh_pdf),
        "onlyInMumbaiPdfSample": sorted(mumbai_from_mumbai_pdf - mumbai_from_mh_pdf)[:20],
        "onlyInMaharashtraPdfMumbaiCount": len(mumbai_from_mh_pdf - mumbai_from_mumbai_pdf),
        "onlyInMaharashtraPdfMumbaiSample": sorted(mumbai_from_mh_pdf - mumbai_from_mumbai_pdf)[:20],
        "totalJuniorColleges": len(junior_colleges),
        "mumbaiDivisionRecords": sum(1 for r in final_cutoffs if r["isMumbaiDivision"]),
        "mumbaiProperVerified": sum(1 for r in final_cutoffs if r["isMumbai"] is True),
        "mumbaiUnverifiedLocality": sum(1 for r in final_cutoffs if r["isMumbai"] is None),
        "nonMumbaiRecords": sum(1 for r in final_cutoffs if r["isMumbai"] is False),
        "regionBreakdown": dict(Counter(r["region"] for r in final_cutoffs)),
        "streamBreakdown": dict(Counter(r["stream"] for r in final_cutoffs)),
        "statusBreakdown": dict(Counter(r["status"] for r in final_cutoffs)),
        "mediumBreakdown": dict(Counter(r["medium"] for r in final_cutoffs)),
    }
    with open(STATS_DIR / "fyjc_stats.json", "w", encoding="utf-8") as f:
        json.dump(stats, f, indent=2, ensure_ascii=False)
    print(f"Cross-PDF dupes merged: {exact_cross_pdf_dups} | Same-file dupes: {same_file_dups} | Conflicts: {len(discrepancies)} | Only-in-MumbaiPDF: {stats['onlyInMumbaiPdfCount']} | Only-in-MH-PDF(Mumbai): {stats['onlyInMaharashtraPdfMumbaiCount']}")


if __name__ == "__main__":
    main()
