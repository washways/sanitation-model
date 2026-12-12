"""Build data/sanitationLadder.json from the JMP world household file.

Download the file from https://washdata.org/data/downloads (World, Household: JMP_<year>_WLD.xlsx, or
https://washdata.org/data/country/WLD/household/download), then run:

    python scripts/build-sanitation-ladder.py <path to JMP world xlsx> "<source note>"

Reads sheet `san`: at least basic (san_basal), limited (san_lim), unimproved (san_unimp), open defecation (san_ns),
safely managed (san_sm) and sewer connections (san_sew), urban (_u) and rural (_r), % of population, 2015-2024,
for the countries in data/countries.json. Needs openpyxl.
"""
import json
import sys
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
FIELDS = {
    "basic": "san_basal",
    "limited": "san_lim",
    "unimproved": "san_unimp",
    "openDefecation": "san_ns",
    "safelyManaged": "san_sm",
    "sewer": "san_sew",
}
YEARS = range(2015, 2025)

countries = json.loads((ROOT / "data" / "countries.json").read_text(encoding="utf-8"))
code_by_iso3 = {c["iso3"]: c["code"] for c in countries}

wb = load_workbook(sys.argv[1], read_only=True, data_only=True)
rows = wb["san"].iter_rows(values_only=True)
header = list(next(rows))
col = {name: header.index(name) for name in header if name}


def value(row, name):
    v = row[col[name]]
    return round(float(v), 2) if isinstance(v, (int, float)) else None


out = {}
for row in rows:
    iso3 = row[col["iso3"]]
    year = row[col["year"]]
    if iso3 not in code_by_iso3 or year not in YEARS:
        continue
    out.setdefault(code_by_iso3[iso3], {})[str(int(year))] = {
        area: {key: value(row, f"{field}_{area}") for key, field in FIELDS.items()} for area in ("u", "r")
    }

missing = sorted(set(code_by_iso3.values()) - set(out))
if missing:
    print("No JMP rows for:", missing)
result = {
    "source": sys.argv[2] if len(sys.argv) > 2 else "WHO/UNICEF JMP world household file (sheet san), washdata.org",
    "units": "% of urban (u) or rural (r) population",
    "countries": {code: out[code] for code in sorted(out)},
}
(ROOT / "data" / "sanitationLadder.json").write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
print("countries:", len(out))
