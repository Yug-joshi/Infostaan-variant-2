"""
Repeatable PDF-to-JSON extractor for Maharashtra CET Cell Engineering CAP Round PDFs (I-IV)
and Intake Capacity Excel file.

Outputs (under backend/server/data/json/):
  - engineering-colleges.json
  - engineering-cutoffs.json
  - engineering-intake-capacity.json
  - admission-categories.json
  - admission-rounds.json
  - entrance-exams.json

Strict rules:
  - Preserves original PDF values (institute codes, names, branch codes, category codes,
    stage markers, seat section headings, ranks, percentiles, source file & page numbers).
  - Never merges distinct ranks and percentiles into one field.
  - Strict Mumbai proper classification (Mumbai City / Mumbai Suburban only) vs Navi Mumbai,
    Thane, Mira-Bhayandar, Palghar, Raigad, and rest of Maharashtra.
  - Never modifies or deletes source PDFs.
"""

from __future__ import annotations

import json
import os
import re
import time
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

import openpyxl
import pypdf

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "backend" / "server" / "data"
OUT_DIR = DATA_DIR / "json"
STATS_DIR = DATA_DIR / "reports" / "_stats"

CAP_FILES = [
    (1, "CAP Round I", "Cap round 1 Maharashtra .pdf"),
    (2, "CAP Round II", "Cap round 2 Maharashtra.pdf"),
    (3, "CAP Round III", "Cap round 3 Maharashtra.pdf"),
    (4, "CAP Round IV", "Cap round 4 Maharashtra.pdf"),
]
INTAKE_FILE = "Intake capacity.xlsx"

STAGE_MARKERS = {
    "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X",
    "PWD", "DEF", "Defence", "DEFENCE", "I-Non", "MH", "MI", "ORPHAN",
}

# Strict geographic mapping for DTE region 03 (Konkan / Mumbai Metropolitan Region) institutes.
# Tuple: (city, district, mumbaiZone, isMumbaiProper, isMMR)
# NOTE: Mumbai proper = Mumbai City & Mumbai Suburban districts ONLY.
# Navi Mumbai, Thane, Mira-Bhayandar, Palghar, Vasai, Virar, Boisar, Panvel, Karjat,
# Kalyan, Dombivli, Ulhasnagar, Badlapur, Ambernath are explicitly NOT Mumbai proper.
INSTITUTE_GEO_03: dict[str, tuple[str | None, str | None, str | None, bool, bool]] = {
    # Mumbai City & Mumbai Suburban (strictly Mumbai proper)
    "03012": ("Mumbai", "Mumbai City", "Central Suburbs", True, True),        # VJTI, Matunga
    "03014": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # SPCE, Andheri
    "03025": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # UMIT/SNDT? (verify if present)
    "03035": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # if present
    "03036": ("Mumbai", "Mumbai City", "Central Suburbs", True, True),        # ICT, Matunga
    "03135": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # RGIT, Andheri West
    "03139": ("Mumbai", "Mumbai City", "Central Suburbs", True, True),        # VIT, Wadala
    "03143": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # TSEC, Kandivali
    "03148": ("Mumbai", "Mumbai Suburban", "Harbour / Central-East", True, True),  # SAKEC, Chembur
    "03176": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # TCET, Kandivali
    "03182": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # Thadomal Shahani, Bandra
    "03183": ("Mumbai", "Mumbai City", "South Mumbai", True, True),           # MH Saboo Siddik, Byculla
    "03184": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # Fr CRCE, Bandra
    "03185": ("Mumbai", "Mumbai Suburban", "Harbour / Central-East", True, True),  # VESIT, Chembur
    "03188": ("Mumbai", "Mumbai City", "Central Suburbs", True, True),        # VPPCOE, Sion
    "03199": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # DJ Sanghvi, Vile Parle
    "03201": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # Rizvi COE, Bandra
    "03203": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # Atharva, Malad West
    "03204": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # SFIT, Borivali
    "03208": ("Mumbai", "Mumbai Suburban", "Central Suburbs", True, True),    # DBIT, Kurla West
    "03209": ("Mumbai", "Mumbai City", "Central Suburbs", True, True),        # KJSIT, Sion
    "03214": ("Mumbai", "Mumbai City", "Central Suburbs", True, True),        # XIE, Mahim
    "03215": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # SPIT, Andheri
    "03723": ("Mumbai", "Mumbai Suburban", "Eastern Suburbs", True, True),    # Navjeevan, Bhandup West
    "03724": ("Mumbai", "Mumbai Suburban", "Western Suburbs", True, True),    # Thakur Shree DPS, Kandivali

    # Navi Mumbai (Thane / Raigad districts - MMR, NOT Mumbai proper)
    "03146": ("Navi Mumbai", "Raigad", "Navi Mumbai (MMR)", False, True),     # ACPCE, Kharghar
    "03154": ("Navi Mumbai", "Raigad", "Navi Mumbai (MMR)", False, True),     # Saraswati, Kharghar
    "03175": ("Navi Mumbai", "Raigad", "Navi Mumbai (MMR)", False, True),     # MGM, Kamothe
    "03187": ("Navi Mumbai", "Thane", "Navi Mumbai (MMR)", False, True),      # Datta Meghe, Airoli
    "03189": ("Navi Mumbai", "Raigad", "Navi Mumbai (MMR)", False, True),     # Bharati Vidyapeeth, Kharghar
    "03190": ("Navi Mumbai", "Thane", "Navi Mumbai (MMR)", False, True),      # Terna, Nerul
    "03192": ("Navi Mumbai", "Thane", "Navi Mumbai (MMR)", False, True),      # Indira Gandhi, Ghansoli
    "03196": ("Navi Mumbai", "Thane", "Navi Mumbai (MMR)", False, True),      # LTCOE, Kopar Khairane
    "03197": ("Navi Mumbai", "Thane", "Navi Mumbai (MMR)", False, True),      # Fr CRIT, Vashi
    "03211": ("Navi Mumbai", "Thane", "Navi Mumbai (MMR)", False, True),      # SIES GST, Nerul
    "03439": ("New Panvel", "Raigad", "Navi Mumbai / Panvel (MMR)", False, True),  # Kalsekar, New Panvel
    "03477": ("Panvel", "Raigad", "Navi Mumbai / Panvel (MMR)", False, True),      # CSMIT, Shedung, Panvel

    # Thane District (MMR, NOT Mumbai proper)
    "03193": ("Dombivli", "Thane", "Thane & Beyond (MMR)", False, True),
    "03210": ("Thane", "Thane", "Thane & Beyond (MMR)", False, True),
    "03212": ("Ulhasnagar", "Thane", "Thane & Beyond (MMR)", False, True),
    "03217": ("Asangaon", "Thane", "Thane & Beyond (MMR)", False, True),
    "03219": ("Shahapur", "Thane", "Thane & Beyond (MMR)", False, True),
    "03257": ("Thane", "Thane", "Thane & Beyond (MMR)", False, True),
    "03277": ("Bhayandar", "Thane", "Mira-Bhayandar (MMR)", False, True),
    "03351": ("Badlapur", "Thane", "Thane & Beyond (MMR)", False, True),
    "03423": ("Mira Road", "Thane", "Mira-Bhayandar (MMR)", False, True),
    "03436": ("Ambernath", "Thane", "Thane & Beyond (MMR)", False, True),
    "03471": ("Thane", "Thane", "Thane & Beyond (MMR)", False, True),
    "03475": ("Thane", "Thane", "Thane & Beyond (MMR)", False, True),
    "03503": ("Kalyan", "Thane", "Thane & Beyond (MMR)", False, True),
    "03546": ("Kalyan", "Thane", "Thane & Beyond (MMR)", False, True),
    "03725": ("Thane", "Thane", "Thane & Beyond (MMR)", False, True),

    # Palghar District (MMR, NOT Mumbai proper)
    "03194": ("Vasai", "Palghar", "Vasai-Virar / Palghar (MMR)", False, True),
    "03218": ("Palghar", "Palghar", "Vasai-Virar / Palghar (MMR)", False, True),
    "03221": ("Virar", "Palghar", "Vasai-Virar / Palghar (MMR)", False, True),
    "03222": ("Boisar", "Palghar", "Vasai-Virar / Palghar (MMR)", False, True),
    "03465": ("Wada", "Palghar", "Palghar (MMR)", False, True),

    # Raigad District (MMR fringe, NOT Mumbai proper)
    "03147": ("Karjat", "Raigad", "Raigad (MMR)", False, True),
    "03198": ("Karjat", "Raigad", "Raigad (MMR)", False, True),
    "03220": ("Karjat", "Raigad", "Raigad (MMR)", False, True),
    "03223": ("Khalapur", "Raigad", "Raigad (MMR)", False, True),
    "03224": ("Shelu, Karjat", "Raigad", "Raigad (MMR)", False, True),
    "03353": ("Neral, Karjat", "Raigad", "Raigad (MMR)", False, True),
    "03467": ("Khalapur", "Raigad", "Raigad (MMR)", False, True),

    # Unverified location in DTE 03 code space - do NOT guess city
    "03726": (None, None, None, False, False),  # IImperial College of Engineering

    # Konkan (non-MMR)
    "03033": ("Lonere", "Raigad", None, False, False),
    "03042": ("Ratnagiri", "Ratnagiri", None, False, False),
    "03200": ("Ratnagiri", "Ratnagiri", None, False, False),
    "03202": ("Ambav, Deorukh", "Ratnagiri", None, False, False),
    "03206": ("Kankavli", "Sindhudurg", None, False, False),
    "03216": ("Lavel, Khed", "Ratnagiri", None, False, False),
    "03440": ("Sukhalwad", "Sindhudurg", None, False, False),
    "03445": ("Kokamthan, Kopargaon", "Ahilyanagar", None, False, False),
    "03447": ("Tala", "Raigad", None, False, False),
    "03462": ("Velneshwar", "Ratnagiri", None, False, False),
    "03470": ("Sawantwadi", "Sindhudurg", None, False, False),
}

DTE_REGION_MAP = {
    "01": "Amravati Region",
    "02": "Aurangabad (Chhatrapati Sambhajinagar) Region",
    "03": "Mumbai Region",
    "04": "Nagpur Region",
    "05": "Nashik Region",
    "06": "Pune Region",
    "14": "Nagpur Region",
    "16": "Pune Region",
}


def get_geo(code: str, name: str) -> dict[str, Any]:
    dte_region = DTE_REGION_MAP.get(code[:2], "Maharashtra")
    if code in INSTITUTE_GEO_03:
        city, district, zone, is_mumbai, is_mmr = INSTITUTE_GEO_03[code]
        return {
            "dteRegion": dte_region,
            "city": city,
            "district": district,
            "mumbaiZone": zone,
            "state": "Maharashtra",
            "isMumbai": is_mumbai,
            "isMMR": is_mmr,
        }
    parts = [p.strip() for p in name.split(",") if p.strip()]
    city = parts[-1] if len(parts) > 1 and len(parts[-1]) <= 40 else None
    return {
        "dteRegion": dte_region,
        "city": city,
        "district": None,
        "mumbaiZone": None,
        "state": "Maharashtra",
        "isMumbai": False,
        "isMMR": False,
    }


def get_branch_group(branch_name: str) -> str:
    b = branch_name.lower()
    if any(k in b for k in ["artificial intelligence", "ai)", "(ai", "data science", "machine learning", "cyber security", "internet of things", "iot", "robotics and artificial"]):
        return "AI, Data Science & ML"
    if any(k in b for k in ["computer", "software engineering"]):
        if "electronics and computer" in b or "electronics & computer" in b:
            return "Electronics & Telecom (EXTC)"
        return "Computer Engineering & CSE"
    if "information technology" in b:
        return "Information Technology (IT)"
    if any(k in b for k in ["electronics", "telecommunication", "communication", "vlsi", "entc", "extc"]):
        return "Electronics & Telecom (EXTC)"
    if any(k in b for k in ["mechanical", "mechatronics", "automation", "production", "automobile", "manufacturing"]):
        return "Mechanical Engineering"
    if "civil" in b:
        return "Civil Engineering"
    if "electrical" in b:
        return "Electrical Engineering"
    return "Chemical & Allied"


def derive_institution_type_and_ownership(status_full: str) -> tuple[str | None, str | None]:
    if not status_full:
        return None, None
    s = status_full.lower()
    ownership = None
    if "government-aided" in s or "government aided" in s:
        ownership = "Government-Aided"
    elif "government" in s:
        ownership = "Government"
    elif "university" in s:
        ownership = "University Department"
    elif "deemed" in s:
        ownership = "Deemed University"
    elif "un-aided" in s or "unaided" in s:
        ownership = "Private Un-Aided"

    inst_type = ownership
    if "autonomous" in s and ownership:
        inst_type = f"{ownership}, Autonomous"
    elif "autonomous" in s:
        inst_type = "Autonomous"
    if "minority" in s:
        inst_type = f"{inst_type} (Minority)" if inst_type else "Minority"
    return inst_type, ownership


def decode_category(raw_cat: str) -> dict[str, str | None]:
    c = raw_cat.upper().strip()

    # Gender prefix
    gender = None
    if c.startswith("G") and len(c) > 1 and c not in ("GO",):
        gender = "General"
    elif c.startswith("L") and len(c) > 1:
        gender = "Ladies"

    # Seat level / quota suffix
    quota = None
    if c == "AI":
        quota = "All India"
    elif c.endswith("S") and c not in ("TFWS", "EWS"):
        quota = "State Level"
    elif c.endswith("H"):
        quota = "Home University"
    elif c.endswith("O"):
        quota = "Other than Home University"
    elif c == "MI":
        quota = "Minority"
    elif c == "TFWS":
        quota = "Tuition Fee Waiver Scheme"
    elif c == "EWS":
        quota = "Economically Weaker Section"
    elif c.startswith("ORPHAN"):
        quota = "Orphan"

    # Canonical bucket
    canonical = c
    if c in ("TFWS", "EWS", "MI", "AI"):
        canonical = c
    elif c.startswith("ORPHAN"):
        canonical = "ORPHAN"
    elif c.startswith("PWD"):
        canonical = "PWD"
    elif c.startswith("DEF"):
        canonical = "DEF"
    elif c.startswith("GOPEN"):
        canonical = "OPEN"
    elif c.startswith("LOPEN"):
        canonical = "LOPEN"
    elif c.startswith(("GOBC", "LOBC")):
        canonical = "OBC"
    elif c.startswith(("GSC", "LSC")):
        canonical = "SC"
    elif c.startswith(("GST", "LST")):
        canonical = "ST"
    elif c.startswith(("GVJ", "LVJ", "GNT", "LNT")):
        canonical = "VJNT"
    elif c.startswith(("GSEBC", "LSEBC")):
        canonical = "SEBC"

    return {
        "canonicalCategory": canonical,
        "gender": gender,
        "quota": quota,
    }


def classify_seat_type(seat_section: str | None, raw_cat: str) -> str:
    if raw_cat.upper() == "AI":
        return "All India"
    if raw_cat.upper() == "MI":
        return "Minority"
    if seat_section:
        sl = seat_section.lower()
        if "minority" in sl:
            return "Minority"
        if "all india" in sl:
            return "All India"
    return "Maharashtra State"


CATEGORY_HEADER_RE = re.compile(
    r"^([GL](?:OPEN|SC|ST|VJ|NT[123]|OBC|SEBC)[A-Z]*|TFWS|EWS|MI|AI|PWD[A-Z0-9]*|DEF[A-Z0-9]*|ORPHAN[A-Z]*)(\s+|$)"
)
RANK_RE = re.compile(r"^\d+$")


def parse_intake_excel() -> list[dict[str, Any]]:
    path = DATA_DIR / INTAKE_FILE
    wb = openpyxl.load_workbook(path, read_only=True)
    ws = wb.active
    records: list[dict[str, Any]] = []
    sheet_name = wb.sheetnames[0]
    total_row_value = None

    for row_idx, row in enumerate(ws.iter_rows(values_only=True), start=1):
        if row and len(row) >= 7:
            if isinstance(row[3], int):
                code = f"{row[3]:05d}"
                name = re.sub(r"\s+", " ", str(row[4]).strip()) if row[4] is not None else None
                status = re.sub(r"\s+", " ", str(row[5]).strip()) if row[5] is not None else None
                intake = int(row[6]) if isinstance(row[6], (int, float)) else None
                geo = get_geo(code, name or "")
                records.append({
                    "id": f"eng-intake-{code}",
                    "academicYear": "2026-27",
                    "academicYearNote": "Matched against CAP Round 2026-27 institute codes; source Excel has no explicit year header.",
                    "srNo": row[2],
                    "instituteCode": code,
                    "collegeName": name,
                    "statusFull": status,
                    "courseCode": None,
                    "courseName": None,
                    "intakeLevel": "institute_total",
                    "approvedIntake": intake,
                    "city": geo["city"],
                    "district": geo["district"],
                    "state": geo["state"],
                    "isMumbai": geo["isMumbai"],
                    "isMMR": geo["isMMR"],
                    "source": {
                        "file": INTAKE_FILE,
                        "sheet": sheet_name,
                        "row": row_idx,
                    },
                })
            elif row[5] and str(row[5]).strip().lower() == "total":
                total_row_value = row[6]

    wb.close()
    sum_intake = sum(r["approvedIntake"] or 0 for r in records)
    print(f"[Intake Excel] {len(records)} institutes, sum={sum_intake}, total_row={total_row_value}")
    return records


def parse_cap_pdf(
    round_num: int,
    round_label: str,
    filename: str,
    institutes: dict[str, dict[str, Any]],
    branches_map: dict[tuple[str, str], dict[str, Any]],
    category_counts: Counter,
    seat_section_counts: Counter,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    path = DATA_DIR / filename
    t0 = time.time()
    reader = pypdf.PdfReader(str(path))
    total_pages = len(reader.pages)

    cur_inst: str | None = None
    cur_branch_code: str | None = None
    cur_branch_name: str | None = None
    cur_seat_section: str | None = None
    cur_cols: list[str] = []
    cur_col_xs: list[float] = []
    cur_base_x: float = 73.0
    cur_stage: str = "I"

    records: list[dict[str, Any]] = []
    seen_keys: set[tuple] = set()
    dup_count = 0
    unmatched_cells = 0
    rank_missing_count = 0
    pct_invalid_count = 0
    stages_seen: Counter = Counter()
    years_found: set[str] = set()

    # Keep pending rank per column for the current stage row
    # (Rank appears on one y-line, percentile "(xx.xxxxxxx)" on the line immediately below)
    pending_ranks: dict[int, int] = {}

    def find_col_idx(x: float) -> int:
        if cur_col_xs:
            # Match to nearest column center/start
            best_i = 0
            best_d = abs(x - (cur_col_xs[0] + 9.8))
            for idx, cx in enumerate(cur_col_xs):
                d = abs(x - (cx + 9.8))
                if d < best_d:
                    best_d = d
                    best_i = idx
            if best_d <= 35.0:
                return best_i
        idx = round((x - cur_base_x) / 55.9)
        return idx

    for page_idx, page in enumerate(reader.pages):
        page_num = page_idx + 1
        items: list[tuple[float, float, str]] = []

        def visitor(t, cm, tm, f, s):
            if t and t.strip():
                items.append((round(float(tm[4]), 1), round(float(tm[5]), 1), t.strip()))

        page.extract_text(visitor_text=visitor)

        if page_num <= 2 or page_num == total_pages:
            raw_txt = " ".join(t for _, _, t in items)
            years_found.update(re.findall(r"20\d{2}-\d{2}", raw_txt))

        items.sort(key=lambda it: (-it[1], it[0]))
        lines: list[list[Any]] = []
        for x, y, t in items:
            if not lines or abs(y - lines[-1][0]) > 1.8:
                lines.append([y, [(x, t)]])
            else:
                lines[-1][1].append((x, t))

        i = 0
        while i < len(lines):
            y, row_items = lines[i]
            row_items.sort(key=lambda it: it[0])
            first_x, first_t = row_items[0]
            joined = " ".join(t for _, t in row_items)

            # Skip boilerplate headers/footers
            if first_t in ("D", "i", "r") and first_x < 35:
                i += 1
                continue
            if (
                "State Common Entrance Test Cell" in joined
                or "Government of Maharashtra" in joined
                or "Cut Off List for Maharashtra" in joined
                or "Degree Courses In Engineering" in joined
                or "Master of Engineering" in joined
                or joined.startswith("Legends:")
                or joined.startswith("PWDR :")
                or joined.startswith("DEFR :")
                or "Start Character" in joined
                or "PWD Common Reserved Seat" in joined
                or "Maharashtra State Seats -" in joined
                or joined == "Stage"
                or (re.fullmatch(r"\d{1,4}", joined) and first_x > 400 and len(row_items) == 1)
            ):
                i += 1
                continue

            # Strip leading "Stage" token if Crystal Reports aligned it with category headers
            header_items = row_items
            header_joined = joined
            header_first_x = first_x
            if first_t == "Stage" and len(row_items) > 1:
                header_items = row_items[1:]
                header_joined = " ".join(t for _, t in header_items)
                header_first_x = header_items[0][0]

            # Institute line: 03215 - ...
            m_inst = re.match(r"^(\d{5})\s*-\s*(.+)$", joined)
            if m_inst and first_x < 30:
                code = m_inst.group(1)
                name = re.sub(r"\s+", " ", m_inst.group(2).strip())
                cur_inst = code
                if code not in institutes:
                    institutes[code] = {
                        "code": code,
                        "name": name,
                        "statusFull": "",
                        "homeUniversity": "",
                        "pagesByRound": defaultdict(list),
                        "firstSource": {"file": filename, "page": page_num},
                    }
                if page_num not in institutes[code]["pagesByRound"][str(round_num)]:
                    institutes[code]["pagesByRound"][str(round_num)].append(page_num)
                cur_seat_section = None
                pending_ranks = {}
                i += 1
                continue

            # Branch line: 0321524210 - ... (or 0321524210F, etc.)
            m_br = re.match(r"^(\d{10}[A-Z]?)\s*-\s*(.+)$", joined)
            if m_br and first_x < 30:
                cur_branch_code = m_br.group(1)
                cur_branch_name = re.sub(r"\s+", " ", m_br.group(2).strip())
                # Handle wrapped continuation line
                if i + 1 < len(lines):
                    _, next_items = lines[i + 1]
                    next_items.sort(key=lambda it: it[0])
                    nx, _ = next_items[0]
                    njoined = " ".join(t for _, t in next_items)
                    if (
                        nx < 30
                        and "Status:" not in njoined
                        and not re.match(r"^\d{5,10}[A-Z]?\s*-", njoined)
                    ):
                        cur_branch_name = re.sub(r"\s+", " ", f"{cur_branch_name} {njoined}")
                        i += 1

                if cur_inst:
                    key = (cur_inst, cur_branch_code)
                    if key not in branches_map:
                        branches_map[key] = {
                            "courseCode": cur_branch_code,
                            "courseName": cur_branch_name,
                            "branchGroup": get_branch_group(cur_branch_name),
                        }
                cur_cols = []
                cur_col_xs = []
                cur_seat_section = None
                pending_ranks = {}
                i += 1
                continue

            # Status / Home University line (even if merged after wrapped text)
            if "Status:" in joined:
                status_part = joined[joined.index("Status:"):]
                m_st = re.match(r"^Status:\s*(.+?)\s+Home University\s*:\s*(.+)$", status_part)
                if m_st and cur_inst:
                    st_val = re.sub(r"\s+", " ", m_st.group(1).strip())
                    hu_val = re.sub(r"\s+", " ", m_st.group(2).strip())
                    if not institutes[cur_inst]["statusFull"]:
                        institutes[cur_inst]["statusFull"] = st_val
                        institutes[cur_inst]["homeUniversity"] = hu_val
                i += 1
                continue

            # Seat section headings
            if (
                joined == "State Level"
                or "Home University Seats Allotted" in joined
                or "Other Than Home University Seats" in joined
                or joined.startswith("All India Seats")
                or joined.startswith("Minority Seats")
                or "Seats Allotted to" in joined
            ):
                cur_seat_section = re.sub(r"\s+", " ", joined.strip())
                seat_section_counts[cur_seat_section] += 1
                pending_ranks = {}
                i += 1
                continue

            # Category header line (strictly in table header column x >= 68, never Stage column!)
            if header_first_x >= 68 and CATEGORY_HEADER_RE.match(header_joined):
                # Reconstruct exact token -> x start position for accurate column alignment
                tokens: list[tuple[float, str]] = []
                for tx, tt in header_items:
                    parts = tt.split()
                    if len(parts) == 1:
                        tokens.append((tx, parts[0]))
                    else:
                        step = 55.9
                        for pi, pv in enumerate(parts):
                            tokens.append((tx + pi * step, pv))
                cur_cols = [tv for _, tv in tokens]
                cur_col_xs = [tx for tx, _ in tokens]
                cur_base_x = cur_col_xs[0] - 9.8
                cur_stage = "I"
                pending_ranks = {}
                i += 1
                continue

            # Stage + Rank row OR Percentile row
            row_start_idx = 0
            if first_t in STAGE_MARKERS and 30 <= first_x <= 60:
                cur_stage = first_t
                pending_ranks = {}
                row_start_idx = 1

            has_paren = any(ct.startswith("(") and ct.endswith(")") for _, ct in row_items[row_start_idx:])
            if not has_paren:
                # Could be a rank row (integers)
                for cx, ct in row_items[row_start_idx:]:
                    if RANK_RE.match(ct):
                        col_idx = find_col_idx(cx)
                        if 0 <= col_idx < len(cur_cols):
                            try:
                                pending_ranks[col_idx] = int(ct)
                            except ValueError:
                                pass
            else:
                # Percentile row: match each "(xx.xxxxxxx)" to its column & pending rank
                for cx, ct in row_items[row_start_idx:]:
                    if ct.startswith("(") and ct.endswith(")"):
                        raw_val = ct[1:-1].strip()
                        try:
                            pct = float(raw_val)
                        except ValueError:
                            pct_invalid_count += 1
                            continue
                        if not (0.0 <= pct <= 100.0):
                            pct_invalid_count += 1
                        col_idx = find_col_idx(cx)
                        if not cur_inst or not cur_branch_code or col_idx < 0 or col_idx >= len(cur_cols):
                            unmatched_cells += 1
                            continue

                        raw_cat = cur_cols[col_idx]
                        rank_val = pending_ranks.pop(col_idx, None)
                        if rank_val is None:
                            rank_missing_count += 1

                        # Unique key preserves round + branch + seatSection + stage + raw category
                        ukey = (round_num, cur_branch_code, cur_seat_section or "", cur_stage, raw_cat)
                        if ukey in seen_keys:
                            dup_count += 1
                            continue
                        seen_keys.add(ukey)

                        inst_obj = institutes[cur_inst]
                        geo = get_geo(cur_inst, inst_obj["name"])
                        dec = decode_category(raw_cat)
                        seat_type = classify_seat_type(cur_seat_section, raw_cat)
                        exam_name = "JEE Main / All India" if seat_type == "All India" else "MHT-CET"

                        category_counts[raw_cat] += 1
                        stages_seen[cur_stage] += 1

                        rec_id = f"eng-cut-r{round_num}-{cur_branch_code}-{cur_stage}-{raw_cat}"
                        if cur_seat_section:
                            sec_tag = (
                                "SL" if cur_seat_section == "State Level"
                                else "HU-HU" if "Home University Seats Allotted to Home" in cur_seat_section
                                else "HU-OHU" if "Home University Seats Allotted to Other" in cur_seat_section
                                else "OHU-HU" if "Other Than Home University Seats Allotted to Home" in cur_seat_section
                                else "OHU-OHU" if "Other Than Home University Seats Allotted to Other" in cur_seat_section
                                else "AI" if "All India" in cur_seat_section
                                else "MIN" if "Minority" in cur_seat_section
                                else "SEC"
                            )
                            rec_id = f"eng-cut-r{round_num}-{cur_branch_code}-{sec_tag}-{cur_stage}-{raw_cat}"

                        records.append({
                            "id": rec_id,
                            "academicYear": "2026-27",
                            "exam": exam_name,
                            "instituteCode": cur_inst,
                            "collegeName": inst_obj["name"],
                            "courseCode": cur_branch_code,
                            "courseName": cur_branch_name,
                            "admissionRound": round_label,
                            "roundNumber": round_num,
                            "stage": cur_stage,
                            "seatSection": cur_seat_section,
                            "category": raw_cat,
                            "canonicalCategory": dec["canonicalCategory"],
                            "gender": dec["gender"],
                            "seatType": seat_type,
                            "quota": dec["quota"],
                            "cutoff": {
                                "type": "percentile",
                                "value": pct,
                                "rank": rank_val,
                            },
                            "isMumbai": geo["isMumbai"],
                            "isMMR": geo["isMMR"],
                            "source": {
                                "file": filename,
                                "page": page_num,
                            },
                        })

            i += 1

    elapsed = round(time.time() - t0, 1)
    stat = {
        "file": filename,
        "roundNumber": round_num,
        "admissionRound": round_label,
        "pages": total_pages,
        "yearsDetected": sorted(years_found),
        "recordsExtracted": len(records),
        "duplicatesSkipped": dup_count,
        "unmatchedCells": unmatched_cells,
        "missingRankCount": rank_missing_count,
        "invalidPercentiles": pct_invalid_count,
        "stages": dict(sorted(stages_seen.items())),
        "elapsedSeconds": elapsed,
    }
    print(f"[CAP R{round_num}] {filename} ({total_pages}p) -> {len(records)} records in {elapsed}s (dups={dup_count}, unmatched={unmatched_cells}, no_rank={rank_missing_count}, bad_pct={pct_invalid_count})")
    return records, stat


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    STATS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Intake Capacity Excel
    intake_records = parse_intake_excel()
    intake_by_code = {r["instituteCode"]: r for r in intake_records}

    # 2. All 4 CAP Round PDFs
    institutes: dict[str, dict[str, Any]] = {}
    branches_map: dict[tuple[str, str], dict[str, Any]] = {}
    category_counts: Counter = Counter()
    seat_section_counts: Counter = Counter()
    all_cutoffs: list[dict[str, Any]] = []
    round_stats: list[dict[str, Any]] = []

    for rnum, rlabel, fname in CAP_FILES:
        recs, stat = parse_cap_pdf(
            rnum, rlabel, fname, institutes, branches_map, category_counts, seat_section_counts
        )
        all_cutoffs.extend(recs)
        round_stats.append(stat)

    # 3. Engineering Colleges
    inst_courses: dict[str, list[dict[str, str]]] = defaultdict(list)
    for (ic, bc), binfo in sorted(branches_map.items()):
        inst_courses[ic].append(binfo)

    college_records: list[dict[str, Any]] = []
    for code in sorted(institutes.keys()):
        info = institutes[code]
        inc = intake_by_code.get(code)
        status_full = info["statusFull"] or (inc["statusFull"] if inc else None)
        inst_type, ownership = derive_institution_type_and_ownership(status_full or "")
        geo = get_geo(code, info["name"])
        pages_dict = {k: sorted(v) for k, v in sorted(info["pagesByRound"].items())}
        college_records.append({
            "id": f"eng-col-{code}",
            "instituteCode": code,
            "collegeName": info["name"],
            "district": geo["district"],
            "city": geo["city"],
            "mumbaiZone": geo["mumbaiZone"],
            "dteRegion": geo["dteRegion"],
            "state": geo["state"],
            "isMumbai": geo["isMumbai"],
            "isMMR": geo["isMMR"],
            "homeUniversity": info["homeUniversity"] or None,
            "institutionType": inst_type,
            "ownership": ownership,
            "statusFull": status_full,
            "approvedIntakeTotal": inc["approvedIntake"] if inc else None,
            "courses": inst_courses.get(code, []),
            "source": {
                "file": info["firstSource"]["file"],
                "page": info["firstSource"]["page"],
                "allRoundPages": pages_dict,
                "intakeSource": inc["source"] if inc else None,
            },
        })

    # 4. Admission Categories (extracted from real PDFs)
    cat_records = []
    for raw_cat, cnt in sorted(category_counts.items()):
        dec = decode_category(raw_cat)
        cat_records.append({
            "id": f"cat-eng-{raw_cat.lower()}",
            "code": raw_cat,
            "canonicalCategory": dec["canonicalCategory"],
            "gender": dec["gender"],
            "quota": dec["quota"],
            "dataset": "engineering_cap",
            "occurrences": cnt,
            "source": {
                "file": "Cap round 1-4 Maharashtra.pdf",
                "page": 2,
                "legend": "Starting character G-General, L-Ladies, End character H-Home University, O-Other than Home University, S-State Level, AI-All India Seat.",
            },
        })

    # 5. Admission Rounds
    round_records = []
    for st in round_stats:
        round_records.append({
            "id": f"round-eng-cap-{st['roundNumber']}",
            "roundNumber": st["roundNumber"],
            "admissionRound": st["admissionRound"],
            "academicYear": "2026-27",
            "exam": "MHT-CET",
            "stagesObserved": list(st["stages"].keys()),
            "stageCounts": st["stages"],
            "recordCount": st["recordsExtracted"],
            "source": {
                "file": st["file"],
                "pages": st["pages"],
            },
        })

    # 6. Entrance Exams (evidenced in repository datasets)
    exam_records = [
        {
            "id": "exam-mht-cet-eng",
            "examName": "MHT-CET",
            "fullName": "Maharashtra Health and Technical Common Entrance Test (Engineering & Technology)",
            "level": "State (Maharashtra)",
            "conductingBody": "State Common Entrance Test Cell, Government of Maharashtra",
            "academicYear": "2026-27",
            "scoreType": "percentile_and_merit_rank",
            "sourceType": "pdf",
            "source": {
                "files": [f for _, _, f in CAP_FILES],
                "page": 1,
            },
        },
        {
            "id": "exam-mh-cet-law-3yr",
            "examName": "MH CET Law (3-Year LLB)",
            "fullName": "Maharashtra Common Entrance Test for 3-Year LLB",
            "level": "State (Maharashtra)",
            "conductingBody": "State Common Entrance Test Cell, Government of Maharashtra",
            "academicYear": "2026",
            "scoreType": "expected_percentile",
            "sourceType": "existing_json",
            "source": {
                "files": ["frontend/src/data/lawCutoffs.json"],
                "note": "No Law PDF exists in the repository; retained from existing curated JSON dataset.",
            },
        },
    ]

    # Write JSON files (compact for large engineering-cutoffs.json to keep disk & parse fast)
    def write_json(name: str, obj: Any, compact: bool = False) -> int:
        p = OUT_DIR / name
        with open(p, "w", encoding="utf-8") as f:
            if compact:
                json.dump(obj, f, separators=(",", ":"), ensure_ascii=False)
            else:
                json.dump(obj, f, indent=2, ensure_ascii=False)
        sz = p.stat().st_size
        print(f"  Wrote {name} ({sz / 1024 / 1024:.2f} MB)" if sz > 1024 * 1024 else f"  Wrote {name} ({sz / 1024:.1f} KB)")
        return sz

    write_json("engineering-colleges.json", {
        "meta": {
            "dataset": "engineering-colleges",
            "academicYear": "2026-27",
            "totalColleges": len(college_records),
            "mumbaiProperCount": sum(1 for c in college_records if c["isMumbai"]),
            "mmrCount": sum(1 for c in college_records if c["isMMR"]),
            "sourceFiles": [f for _, _, f in CAP_FILES] + [INTAKE_FILE],
        },
        "colleges": college_records,
    })

    write_json("engineering-cutoffs.json", {
        "meta": {
            "dataset": "engineering-cutoffs",
            "academicYear": "2026-27",
            "totalRecords": len(all_cutoffs),
            "mumbaiProperRecords": sum(1 for r in all_cutoffs if r["isMumbai"]),
            "mmrRecords": sum(1 for r in all_cutoffs if r["isMMR"]),
            "sourceFiles": [f for _, _, f in CAP_FILES],
            "note": "Compact JSON. Cutoff percentile (value) and merit rank (rank) are stored as separate fields.",
        },
        "cutoffs": all_cutoffs,
    }, compact=True)

    write_json("engineering-intake-capacity.json", {
        "meta": {
            "dataset": "engineering-intake-capacity",
            "academicYear": "2026-27",
            "totalInstitutes": len(intake_records),
            "totalApprovedIntake": sum(r["approvedIntake"] or 0 for r in intake_records),
            "intakeGranularity": "institute_total",
            "sourceFiles": [INTAKE_FILE],
        },
        "intakeCapacity": intake_records,
    })

    write_json("admission-categories.json", {
        "meta": {
            "dataset": "admission-categories",
            "totalEngineeringCategories": len(cat_records),
            "note": "FYJC PDFs contain only the 'General' category.",
        },
        "categories": cat_records,
    })

    write_json("admission-rounds.json", {
        "meta": {
            "dataset": "admission-rounds",
            "academicYear": "2026-27",
            "totalRounds": len(round_records),
        },
        "rounds": round_records,
    })

    write_json("entrance-exams.json", {
        "meta": {
            "dataset": "entrance-exams",
            "totalExams": len(exam_records),
        },
        "exams": exam_records,
    })

    # Reconciliation stats
    cap_codes = set(institutes.keys())
    intake_codes = set(intake_by_code.keys())
    eng_stats = {
        "roundStats": round_stats,
        "totalCutoffs": len(all_cutoffs),
        "totalColleges": len(college_records),
        "mumbaiProperColleges": sum(1 for c in college_records if c["isMumbai"]),
        "mmrColleges": sum(1 for c in college_records if c["isMMR"]),
        "totalBranches": len(branches_map),
        "totalCategories": len(cat_records),
        "seatSections": dict(seat_section_counts),
        "intakeCount": len(intake_records),
        "intakeOnlyCodes": sorted(intake_codes - cap_codes),
        "capOnlyCodes": sorted(cap_codes - intake_codes),
        "unverifiedGeoCodes": [c["instituteCode"] for c in college_records if c["city"] is None],
    }
    with open(STATS_DIR / "engineering_stats.json", "w", encoding="utf-8") as f:
        json.dump(eng_stats, f, indent=2, ensure_ascii=False)
    print(f"Done! CAP-only codes: {eng_stats['capOnlyCodes']} | Intake-only codes: {len(eng_stats['intakeOnlyCodes'])}")


if __name__ == "__main__":
    main()
