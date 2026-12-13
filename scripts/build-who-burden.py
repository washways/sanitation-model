"""Build data/whoBurden.json from the WHO web annex of
"Burden of disease from unsafe drinking-water, sanitation and hygiene: levels and trends, 2000-2023" (WHO 2026).

    python scripts/build-who-burden.py data/WASH_burden_of_disease_2000-2023_web_annex.xlsx

For each country in data/countries.json and each year from FIRST_YEAR to 2023 (both sexes):
- diarrhoeaDeaths: all diarrhoea deaths (WHO Global Health Estimates), all ages and under 5
- sanitationDeaths, sanitationDalys: diarrhoea deaths / DALYs attributable to unsafe sanitation, all ages and under 5
- sanitationPaf: share of diarrhoea attributable to unsafe sanitation (applies to all ages)
- sthDeaths, sthDalys: soil-transmitted helminth deaths / DALYs, all ages (WHO counts all of them as attributable to
  unsafe WASH in low- and middle-income countries)
- basic, sewer: share of the population with basic sanitation, and with basic sanitation connected to a sewer
  (WHO's exposure estimates for SDG 3.9.2, which can differ from JMP)
Each value is [estimate, lower, upper] (95% uncertainty interval). Countries WHO does not cover are left out.
Needs openpyxl.
"""
import json
import sys
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
FIRST_YEAR = 2018  # the analysis year is the latest year with core World Bank data, so earlier years are not needed

countries = json.loads((ROOT / "data" / "countries.json").read_text(encoding="utf-8"))
code_by_iso3 = {c["iso3"]: c["code"] for c in countries}
wb = load_workbook(sys.argv[1], read_only=True, data_only=True)


def columns(ws):
    """Map 'group|Value', 'group|Lower', 'group|Upper' to column indexes using header rows 5 and 6."""
    rows = ws.iter_rows(min_row=5, max_row=6, values_only=True)
    groups, labels = next(rows), next(rows)
    out, last = {}, None
    for i, (g, l) in enumerate(zip(groups, labels)):
        last = g if g is not None else last
        out[f"{last}|{l}" if last else str(l)] = i
    return out


def triple(row, cols, group):
    vals = [row[cols[f"{group}|{k}"]] for k in ("Value", "Lower", "Upper")]
    if not all(isinstance(v, (int, float)) for v in vals):
        return None
    return [round(v, 6) for v in vals]


def country_rows(ws):
    for row in ws.iter_rows(min_row=7, values_only=True):
        if row[0] == "Country" and row[2] in code_by_iso3 and isinstance(row[3], int) and row[3] >= FIRST_YEAR:
            yield row


out = {}


def entry(row):
    return out.setdefault(code_by_iso3[row[2]], {}).setdefault(str(row[3]), {})


ws = wb["Deaths"]
cols = columns(ws)
for row in country_rows(ws):
    if row[4] != "Both sexes" or row[5] not in ("All ages", "Under 5"):
        continue
    suffix = "" if row[5] == "All ages" else "Under5"
    e = entry(row)
    e[f"diarrhoeaDeaths{suffix}"] = triple(row, cols, "Diarrhoeal diseases")
    e[f"sanitationDeaths{suffix}"] = triple(row, cols, "Diarrhoea: unsafe sanitation")
    if row[5] == "All ages":
        e["population"] = round(row[cols["Population (thousands)"]] * 1000)
        e["sthDeaths"] = triple(row, cols, "Soil-transmitted helminth infections: WASH")

ws = wb["DALYs"]
cols = columns(ws)
for row in country_rows(ws):
    if row[4] != "Both sexes" or row[5] not in ("All ages", "Under 5"):
        continue
    suffix = "" if row[5] == "All ages" else "Under5"
    entry(row)[f"sanitationDalys{suffix}"] = triple(row, cols, "Diarrhoea: unsafe sanitation")
    if row[5] == "All ages":
        # WHO counts all STH in low- and middle-income countries as attributable to unsafe WASH (PAF 100%).
        entry(row)["sthDalys"] = triple(row, cols, "Soil-transmitted helminth infections: WASH")

ws = wb["PAF"]
cols = columns(ws)
for row in country_rows(ws):
    if row[4] == "Both sexes" and row[5] == "All ages":
        entry(row)["sanitationPaf"] = triple(row, cols, "Diarrhoea: unsafe sanitation")

ws = wb["Exposure"]
cols = columns(ws)
for row in country_rows(ws):
    e = entry(row)
    e["basic"] = triple(row, cols, "Basic sanitation")
    e["sewer"] = triple(row, cols, "Basic sanitation connected to a sewer")

# Keep only country-years with the core figures.
clean = {}
for code, years in out.items():
    keep = {y: e for y, e in years.items() if e.get("sanitationPaf") and e.get("diarrhoeaDeaths") and e.get("basic") and e.get("sewer")}
    if keep:
        clean[code] = dict(sorted(keep.items()))
missing = sorted(set(code_by_iso3.values()) - set(clean))
print("countries:", len(clean), " not covered by WHO:", missing)

result = {
    "source": "WHO (2026). Burden of disease from unsafe drinking-water, sanitation and hygiene: levels and trends, 2000-2023. Web annex, launch version, 7 December 2026.",
    "notes": "Both sexes. Values are [estimate, lower, upper] (95% uncertainty interval). Deaths and DALYs are counts; sanitationPaf, basic and sewer are fractions.",
    "countries": dict(sorted(clean.items())),
}
(ROOT / "data" / "whoBurden.json").write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
