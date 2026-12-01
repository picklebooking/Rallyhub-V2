"""Builds apps/web/lib/ph/psgc.json from the PSA PSGC publication datafile.

Source: https://psa.gov.ph/classification/psgc/ (3Q 2026 release, file
PSGC-3Q-2026-Publication-Datafile.xlsx). The .xlsx is not committed; download it
from the PSA and save it next to this script.

Usage (stdlib only, from the repo root):
  python3 -I docs/data/psgc/build-psgc-json.py \
    docs/data/psgc/PSGC-3Q-2026-Publication-Datafile.xlsx apps/web/lib/ph/psgc.json

Keeps regions, provinces and cities/municipalities. Barangays and the Manila
sub-municipalities are dropped. The PSGC sheet has the columns "10-digit PSGC",
"Name" and "Geographic Level" (located by header text) (Reg, Prov, City, Mun, SubMun, Bgy).
A 10-digit code reads RR PPP MM BBB: region, province, city/municipality, barangay.
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

NS = {
    "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}


def read_sheet(path, sheet_name):
    z = zipfile.ZipFile(path)
    shared = [
        "".join(t.text or "" for t in si.iter("{%s}t" % NS["m"]))
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS)
    ]
    rels = {
        r.get("Id"): r.get("Target")
        for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    }
    wb = ET.fromstring(z.read("xl/workbook.xml"))
    target = next(
        rels[s.get("{%s}id" % NS["r"])]
        for s in wb.find("m:sheets", NS)
        if s.get("name") == sheet_name
    )
    rows = []
    for row in ET.fromstring(z.read("xl/" + target)).iter("{%s}row" % NS["m"]):
        cells = {}
        for c in row.findall("m:c", NS):
            col = "".join(ch for ch in c.get("r") if ch.isalpha())
            v = c.find("m:v", NS)
            if v is None:
                inline = c.find("m:is", NS)
                value = "".join(t.text or "" for t in inline.iter("{%s}t" % NS["m"])) if inline is not None else ""
            elif c.get("t") == "s":
                value = shared[int(v.text)]
            else:
                value = v.text or ""
            cells[col] = value.strip()
        rows.append(cells)
    return rows


def clean_name(name):
    """Drops PSA footnote marks ("Lucenaa/") and writes "City of Cebu" as "Cebu City"."""
    name = re.sub(r"(?<=[a-z])[a-z]/$", "", name).strip()
    match = re.fullmatch(r"City of (.+)", name)
    return f"{match.group(1)} City" if match else name


def main(src, dest):
    rows = read_sheet(src, "PSGC")
    # Find columns by header text: the sheet may start a column or two to the right.
    columns = {text.replace("\n", " "): col for col, text in rows[0].items() if text}
    code_col = next(c for t, c in columns.items() if t.startswith("10-digit"))
    name_col, level_col = columns["Name"], columns["Geographic Level"]
    regions, provinces, cities = [], [], []
    for row in rows[1:]:
        code = row.get(code_col, "").zfill(10)
        name, level = clean_name(row.get(name_col, "")), row.get(level_col, "")
        if not code.strip("0") or not name:
            continue
        if level == "Reg":
            regions.append([code[:2], name])
        elif level == "Prov":
            provinces.append([code[:5], name, code[:2]])
        elif level in ("City", "Mun"):
            cities.append([code[:7], name, code[:5], code[:2], "C" if level == "City" else "M"])
    province_codes = {p[0] for p in provinces}
    # A city whose 5-digit prefix is not a province (NCR, some independent cities) has no province.
    for city in cities:
        if city[2] not in province_codes:
            city[2] = ""
    out = {"release": "PSGC 3Q 2026", "regions": regions, "provinces": provinces, "cities": cities}
    with open(dest, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(len(regions), "regions,", len(provinces), "provinces,", len(cities), "cities/municipalities")
    print("without province:", sum(1 for c in cities if not c[2]))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
