import json
import os
import re
from collections import defaultdict
import openpyxl
import pypdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "backend", "server", "data")
OUT_FILE = os.path.join(ROOT, "frontend", "src", "data", "engineeringCutoffs.json")

CAP_FILES = [
    (1, "Cap round 1 Maharashtra .pdf"),
    (2, "Cap round 2 Maharashtra.pdf"),
    (3, "Cap round 3 Maharashtra.pdf"),
    (4, "Cap round 4 Maharashtra.pdf"),
]

ROMAN_ORDER = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6, "VII": 7, "VIII": 8}

# Canonical branch grouping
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


def simplify_status(status: str) -> str:
    s = status.lower()
    if "government-aided" in s or "government aided" in s:
        return "Government-Aided"
    if "government" in s:
        return "Government"
    if "university" in s:
        return "University Dept."
    if "deemed" in s:
        return "Deemed Univ."
    if "minority" in s:
        return "Minority"
    if "autonomous" in s:
        return "Autonomous"
    return "Un-Aided"


# Explicit zone overrides for Mumbai / MMR codes where name might omit locality
MMR_ZONE_OVERRIDES = {
    "03012": ("Central Suburbs", "Matunga, Mumbai", True),
    "03014": ("Western Suburbs", "Andheri, Mumbai", True),
    "03025": ("Western Suburbs", "Vile Parle, Mumbai", True),
    "03033": ("Konkan (Raigad)", "Lonere, Raigad", False),
    "03035": ("Western Suburbs", "Santacruz, Mumbai", True),
    "03036": ("Central Suburbs", "Matunga, Mumbai", True),
    "03042": ("Konkan (Ratnagiri)", "Ratnagiri", False),
    "03135": ("Western Suburbs", "Andheri West, Mumbai", True),
    "03139": ("Central Suburbs", "Wadala, Mumbai", True),
    "03143": ("Western Suburbs", "Kandivali, Mumbai", True),
    "03146": ("Harbour / Central-East", "Kharghar, Navi Mumbai", True),
    "03147": ("Thane & Beyond (MMR)", "Karjat", True),
    "03148": ("Harbour / Central-East", "Chembur, Mumbai", True),
    "03154": ("Harbour / Central-East", "Kharghar, Navi Mumbai", True),
    "03175": ("Harbour / Central-East", "Kamothe, Navi Mumbai", True),
    "03176": ("Western Suburbs", "Kandivali, Mumbai", True),
    "03182": ("Western Suburbs", "Bandra, Mumbai", True),
    "03183": ("South Mumbai", "Byculla, Mumbai", True),
    "03184": ("Western Suburbs", "Bandra, Mumbai", True),
    "03185": ("Harbour / Central-East", "Chembur, Mumbai", True),
    "03187": ("Harbour / Central-East", "Airoli, Navi Mumbai", True),
    "03188": ("Central Suburbs", "Sion, Mumbai", True),
    "03189": ("Harbour / Central-East", "Kharghar, Navi Mumbai", True),
    "03190": ("Harbour / Central-East", "Nerul, Navi Mumbai", True),
    "03192": ("Harbour / Central-East", "Ghansoli, Navi Mumbai", True),
    "03193": ("Thane & Beyond (MMR)", "Dombivli", True),
    "03194": ("Western Suburbs", "Vasai", True),
    "03196": ("Harbour / Central-East", "Kopar Khairane, Navi Mumbai", True),
    "03197": ("Harbour / Central-East", "Vashi, Navi Mumbai", True),
    "03198": ("Thane & Beyond (MMR)", "Karjat", True),
    "03199": ("Western Suburbs", "Vile Parle, Mumbai", True),
    "03200": ("Konkan (Ratnagiri)", "Ratnagiri", False),
    "03201": ("Western Suburbs", "Bandra, Mumbai", True),
    "03202": ("Konkan (Ratnagiri)", "Ambav, Ratnagiri", False),
    "03203": ("Western Suburbs", "Malad West, Mumbai", True),
    "03204": ("Western Suburbs", "Borivali, Mumbai", True),
    "03206": ("Konkan (Sindhudurg)", "Kankavli", False),
    "03208": ("Central Suburbs", "Kurla West, Mumbai", True),
    "03210": ("Thane & Beyond (MMR)", "Thane East", True),
    "03211": ("Harbour / Central-East", "Nerul, Navi Mumbai", True),
    "03212": ("Thane & Beyond (MMR)", "Ulhasnagar", True),
    "03214": ("Central Suburbs", "Mahim, Mumbai", True),
    "03215": ("Western Suburbs", "Andheri, Mumbai", True),
    "03216": ("Konkan (Ratnagiri)", "Lavel, Khed, Ratnagiri", False),
    "03217": ("Thane & Beyond (MMR)", "Asangaon, Thane", True),
    "03218": ("Western Suburbs", "Palghar", True),
    "03219": ("Thane & Beyond (MMR)", "Shahapur, Thane", True),
    "03220": ("Thane & Beyond (MMR)", "Karjat", True),
    "03221": ("Western Suburbs", "Virar", True),
    "03222": ("Western Suburbs", "Boisar", True),
    "03223": ("Thane & Beyond (MMR)", "Khalapur, Raigad", True),
    "03224": ("Thane & Beyond (MMR)", "Shelu, Karjat", True),
    "03257": ("Thane & Beyond (MMR)", "Thane", True),
    "03277": ("Western Suburbs", "Bhayandar", True),
    "03351": ("Thane & Beyond (MMR)", "Badlapur", True),
    "03353": ("Thane & Beyond (MMR)", "Neral, Karjat", True),
    "03423": ("Western Suburbs", "Mira Road, Mumbai", True),
    "03436": ("Thane & Beyond (MMR)", "Ambernath", True),
    "03439": ("Harbour / Central-East", "New Panvel, Navi Mumbai", True),
    "03440": ("Konkan (Sindhudurg)", "Sindhudurg", False),
    "03445": ("Nashik Region", "Kokamthan, Kopargaon", False),
    "03447": ("Konkan (Raigad)", "Tala, Raigad", False),
    "03462": ("Konkan (Ratnagiri)", "Velneshwar, Ratnagiri", False),
    "03465": ("Thane & Beyond (MMR)", "Wada, Palghar", True),
    "03467": ("Thane & Beyond (MMR)", "Khalapur, Raigad", True),
    "03470": ("Konkan (Sindhudurg)", "Sawantwadi, Sindhudurg", False),
    "03471": ("Thane & Beyond (MMR)", "Thane", True),
    "03475": ("Thane & Beyond (MMR)", "Thane", True),
    "03477": ("Harbour / Central-East", "Panvel, Navi Mumbai", True),
    "03503": ("Thane & Beyond (MMR)", "Kalyan", True),
    "03546": ("Thane & Beyond (MMR)", "Kalyan / Thane", True),
    "03723": ("Eastern Suburbs", "Bhandup West, Mumbai", True),
    "03724": ("Western Suburbs", "Kandivali, Mumbai", True),
    "03725": ("Thane & Beyond (MMR)", "Thane", True),
    "03726": ("Thane & Beyond (MMR)", "MMR", True),
}


def get_region_info(code: str, name: str):
    if code in MMR_ZONE_OVERRIDES:
        zone, loc, is_mmr = MMR_ZONE_OVERRIDES[code]
        return ("Mumbai / MMR" if is_mmr else zone, zone if is_mmr else "", loc, is_mmr)

    pfx = code[:2]
    dte_map = {
        "01": "Amravati Region",
        "02": "Aurangabad Region",
        "03": "Mumbai / MMR",
        "04": "Nagpur Region",
        "05": "Nashik Region",
        "06": "Pune Region",
        "14": "Nagpur Region",
        "16": "Pune Region",
    }
    dte_reg = dte_map.get(pfx, "Maharashtra")
    # Try extracting city from name after last comma
    parts = [p.strip() for p in name.split(",") if p.strip()]
    city = parts[-1] if len(parts) > 1 else dte_reg
    return (dte_reg, "", city, False)


def map_cat_to_canonical(raw_cat: str):
    c = raw_cat.upper()
    if c in ("TFWS", "EWS", "MI"):
        return c
    if c.startswith("GOPEN"):
        return "OPEN"
    if c.startswith("LOPEN"):
        return "LOPEN"
    if c.startswith("GOBC") or c.startswith("LOBC"):
        return "OBC"
    if c.startswith("GSC") or c.startswith("LSC"):
        return "SC"
    if c.startswith("GST") or c.startswith("LST"):
        return "ST"
    if c.startswith(("GVJ", "LVJ", "GNT", "LNT")):
        return "VJNT"
    if c.startswith("GSEBC") or c.startswith("LSEBC"):
        return "SEBC"
    if c == "AI":
        return "AI"
    return None


def cat_priority(raw_cat: str) -> int:
    # Lower number = higher priority when picking representative value for a canonical bucket
    c = raw_cat.upper()
    if c.endswith("S"):
        return 1  # State-level
    if c.endswith("H"):
        return 2  # Home University
    if c.endswith("O"):
        return 3  # Other than Home University
    return 4


def parse_intake():
    wb = openpyxl.load_workbook(os.path.join(DATA_DIR, "Intake capacity.xlsx"), read_only=True)
    ws = wb.active
    intake = {}
    for row in ws.iter_rows(values_only=True):
        if row and len(row) >= 7 and isinstance(row[3], int):
            code = f"{row[3]:05d}"
            intake[code] = {
                "name": re.sub(r"\s+", " ", str(row[4]).strip()),
                "status": str(row[5]).strip() if row[5] else "",
                "intake": int(row[6]) if row[6] else 0,
            }
    return intake


def parse_cap_pdf(round_num: int, filename: str, institutes: dict, branches_map: dict):
    path = os.path.join(DATA_DIR, filename)
    print(f"Parsing CAP Round {round_num}: {filename}...")
    reader = pypdf.PdfReader(path)

    cur_inst = None
    cur_branch_code = None
    cur_branch_name = None
    cur_status = ""
    cur_hu = ""
    cur_cols = []
    cur_base_x = 73.0

    # Store raw candidates per (inst, branch_code, canonical_cat) -> (priority, stage_num, pct)
    best_candidates = {}

    def record_cell(col_idx: int, stage_num: int, pct: float):
        if not cur_inst or not cur_branch_code or col_idx < 0 or col_idx >= len(cur_cols):
            return
        raw_cat = cur_cols[col_idx]
        canon = map_cat_to_canonical(raw_cat)
        if not canon:
            return
        # Skip Ladies OBC/SC/ST/etc overriding General unless no G* exists
        is_ladies_reserved = raw_cat.startswith(("LOBC", "LSC", "LST", "LVJ", "LNT", "LSEBC"))
        prio = (cat_priority(raw_cat) + (10 if is_ladies_reserved else 0), stage_num)
        key = (cur_inst, cur_branch_code, canon)
        prev = best_candidates.get(key)
        if prev is None or prio < prev[0]:
            best_candidates[key] = (prio, pct)

    for page_idx, page in enumerate(reader.pages):
        items = []
        page.extract_text(
            visitor_text=lambda t, cm, tm, f, s: items.append(
                (round(tm[4], 1), round(tm[5], 1), t.strip())
            )
            if t and t.strip()
            else None
        )

        # Group items into visual lines by y (within 1.8pt), top-to-bottom (y is negative, descending from 0)
        items.sort(key=lambda it: (-it[1], it[0]))
        lines = []
        for x, y, t in items:
            if not lines or abs(y - lines[-1][0]) > 1.8:
                lines.append([y, [(x, t)]])
            else:
                lines[-1][1].append((x, t))

        cur_stage_num = 1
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
                or "Maharashtra State Seats" in joined
                or "All India Seats" in joined
                or ("Minority Seats" in joined and first_x > 100)
                or joined == "Stage"
            ):
                i += 1
                continue

            # If "Stage" got grouped with category header, strip it and use the header item's x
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
                        "status": "",
                        "homeUniversity": "",
                    }
                i += 1
                continue

            # Branch line: 0321524210 - ...
            m_br = re.match(r"^(\d{10})\s*-\s*(.+)$", joined)
            if m_br and first_x < 30:
                cur_branch_code = m_br.group(1)
                cur_branch_name = re.sub(r"\s+", " ", m_br.group(2).strip())
                # Check if next line is wrapped continuation of branch name (x < 30 and not Status:)
                if i + 1 < len(lines):
                    _, next_items = lines[i + 1]
                    next_items.sort(key=lambda it: it[0])
                    nx, nt = next_items[0]
                    njoined = " ".join(t for _, t in next_items)
                    if nx < 30 and not njoined.startswith("Status:") and not re.match(r"^\d{5,10}\s*-", njoined):
                        cur_branch_name = re.sub(r"\s+", " ", cur_branch_name + " " + njoined)
                        i += 1

                if cur_inst:
                    branches_map[(cur_inst, cur_branch_code)] = cur_branch_name
                cur_cols = []
                i += 1
                continue

            # Status / Home University line
            if joined.startswith("Status:"):
                m_st = re.match(r"^Status:\s*(.+?)\s+Home University\s*:\s*(.+)$", joined)
                if m_st:
                    cur_status = m_st.group(1).strip()
                    cur_hu = m_st.group(2).strip()
                    if cur_inst and not institutes[cur_inst]["status"]:
                        institutes[cur_inst]["status"] = cur_status
                        institutes[cur_inst]["homeUniversity"] = cur_hu
                i += 1
                continue

            # Category header line (e.g. "GOPENS GSCS ...")
            if re.match(
                r"^([GL](?:OPEN|SC|ST|VJ|NT[123]|OBC|SEBC)[A-Z]*|TFWS|EWS|MI|AI|PWD[A-Z]*|DEF[A-Z]*|ORPHAN[A-Z]*)(\s+|$)",
                header_joined,
            ):
                cur_cols = header_joined.split()
                cur_base_x = header_first_x - 9.8
                cur_stage_num = 1
                i += 1
                continue

            # Stage + rank row (or percentile row)
            # Check if first item is a Roman stage marker (x around 38-48)
            row_start_idx = 0
            if first_t in ROMAN_ORDER and 35 <= first_x <= 52:
                cur_stage_num = ROMAN_ORDER[first_t]
                row_start_idx = 1

            # Extract any percentile values "(99.8803597)" on this line
            for cx, ct in row_items[row_start_idx:]:
                if ct.startswith("(") and ct.endswith(")"):
                    try:
                        pct = round(float(ct[1:-1]), 2)
                        col_idx = round((cx - cur_base_x) / 55.9)
                        record_cell(col_idx, cur_stage_num, pct)
                    except ValueError:
                        pass

            i += 1

    print(f"  -> Extracted {len(best_candidates)} category-round cells for CAP {round_num}")
    return {k: v[1] for k, v in best_candidates.items()}


def main():
    intake_map = parse_intake()
    institutes = {}
    branches_map = {}
    round_cells = {}

    for rnum, fname in CAP_FILES:
        round_cells[rnum] = parse_cap_pdf(rnum, fname, institutes, branches_map)

    # Assemble structured dataset
    inst_records = []
    # Group branches by institute code
    inst_branches = defaultdict(list)
    for (inst_code, br_code), br_name in sorted(branches_map.items()):
        inst_branches[inst_code].append((br_code, br_name))

    # Faster lookup: index round_cells by (inst_code, br_code)
    indexed_rounds = defaultdict(lambda: defaultdict(dict))
    for rnum in (1, 2, 3, 4):
        for (ic, bc, canon), pct in round_cells[rnum].items():
            indexed_rounds[(ic, bc)][str(rnum)][canon] = pct

    for code, info in sorted(institutes.items()):
        inc = intake_map.get(code)
        raw_name = info["name"]
        dte_reg, mumbai_zone, loc, is_mmr = get_region_info(code, raw_name)
        status_raw = info["status"] or (inc["status"] if inc else "")
        status_short = simplify_status(status_raw)
        total_intake = inc["intake"] if inc else 0

        br_list = []
        for br_code, br_name in inst_branches.get(code, []):
            r_data = dict(indexed_rounds.get((code, br_code), {}))
            if not r_data:
                continue
            br_list.append({
                "cc": br_code,
                "name": br_name,
                "grp": get_branch_group(br_name),
                "r": r_data,
            })

        if not br_list:
            continue

        inst_records.append({
            "code": code,
            "slug": f"eng-{code}",
            "name": raw_name,
            "status": status_short,
            "statusFull": status_raw,
            "hu": info["homeUniversity"],
            "intake": total_intake,
            "region": dte_reg,
            "zone": mumbai_zone,
            "loc": loc,
            "mmr": is_mmr,
            "branches": br_list,
        })

    payload = {
        "year": "2026-27",
        "institutes": inst_records,
    }

    os.makedirs(os.path.dirname(OUT_FILE), exist_ok=True)
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        json.dump(payload, f, separators=(",", ":"), ensure_ascii=False)

    size_kb = round(os.path.getsize(OUT_FILE) / 1024, 1)
    total_branches = sum(len(x["branches"]) for x in inst_records)
    mmr_count = sum(1 for x in inst_records if x["mmr"])
    print(f"Done! Wrote {len(inst_records)} institutes ({mmr_count} MMR), {total_branches} branches -> {OUT_FILE} ({size_kb} KB)")


if __name__ == "__main__":
    main()
