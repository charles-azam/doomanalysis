# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/industry-defense.py [local-workbook] — produce the SIPRI 2025 map snapshot."""
import json
from io import BytesIO
from pathlib import Path
from sys import argv
from urllib.request import urlopen
from openpyxl import load_workbook

SOURCE = "https://www.sipri.org/sites/default/files/SIPRI-Milex-data-1949-2025_v1.2.xlsx"
ATLAS = Path("src/data/atlas")
names: dict[str, str] = {p["name"]: p["id"] for p in json.loads((ATLAS / "observations.json").read_text())["rows"]}
names.update({
    "Congo, DR": "COD", "Congo, Republic": "COG", "United States of America": "USA",
    "Korea, South": "KOR", "Korea, North": "PRK", "Timor Leste": "TLS",
    "Kyrgyz Republic": "KGZ", "Cote d'Ivoire": "CIV", "Türkiye": "TUR", "Viet Nam": "VNM",
    "Gambia, The": "GMB", "Cape Verde": "CPV", "Brunei": "BRN", "Laos": "LAO",
})
book = load_workbook(filename=Path(argv[1]) if len(argv)>1 else BytesIO(urlopen(url=SOURCE,timeout=60).read()), read_only=True, data_only=True)
records: dict[str,dict[str,float]] = {}
flags: dict[str,dict[str,str]] = {}
for sheet, metric, year, factor in [
    ("Current US$", "spend", 2025, 1_000_000),
    ("Share of GDP", "gdp", 2025, 100),
    ("Per capita", "person", 2025, 1),
    ("Constant (2024) US$", "end", 2025, 1),
    ("Constant (2024) US$", "start", 2015, 1),
]:
    position = -1
    for row in book[sheet].rows:
        place=row[0].value
        if place=="Country":
            position=[c.value for c in row].index(year)
        if position<0 or place=="Country" or place=="European Union":
            continue
        cell=row[position]
        if not isinstance(cell.value,(float,int)):
            continue
        if place not in names:
            raise ValueError(f"Unmatched country {place}")
        code=names[place]
        target=records.setdefault(code,{})
        assert metric not in target, code
        target[metric]=cell.value*factor
        colour=cell.font.color
        if colour is not None and colour.type=="indexed" and colour.indexed in (10,12):
            flags.setdefault(code,{})[metric]="estimate" if colour.indexed==12 else "uncertain"
world=book["Regional totals"]
assert world["A15"].value=="World" and str(world["AN14"].value).startswith("2025 (current")
world_usd=round(world["AN15"].value*1_000_000_000)
totals:dict[str,dict[str,float]]={}
notes:dict[str,dict[str,str]]={}
for code, row_data in records.items():
    first=row_data.pop("start",0)
    last=row_data.pop("end",None)
    qualifiers=flags.get(code,{})
    change_flags=[qualifiers.pop(k,"") for k in ("start","end")]
    if first>0 and last is not None:
        row_data["growth"]=100*(last/first-1)
        if any(change_flags):
            qualifiers["growth"]="uncertain" if "uncertain" in change_flags else "estimate"
    if row_data:
        totals[code]={m:round(v,5) for m,v in row_data.items()}
        if qualifiers:
            notes[code]=qualifiers
assert len(totals)>140 and 2.8e12<world_usd<3e12 and totals["USA"]["spend"]==954_387_000_000
assert world["AC14"].value==2015 and world["AM14"].value==2025
world_change=100*(world['AM15'].value/world['AC15'].value-1)
output={"growth":round(world_change,5),"source":SOURCE,"world":world_usd,"countries":totals,"flags":notes}
(ATLAS/"defense.json").write_text(json.dumps(obj=output,sort_keys=True,indent=2)+"\n")
print(len(totals),"countries and territories")
