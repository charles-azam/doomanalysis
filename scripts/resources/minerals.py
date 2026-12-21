# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf>=1.26","pycountry>=24.6"]
# ///
"""Audit USGS mineral rows against the revised publication and normalize to tonnes."""

import csv
import re
import shutil
from collections import defaultdict
from pathlib import Path
from typing import TypeAlias

import pycountry
import pymupdf

from sources import CACHE, DEST, countries, source, write

BOOK = "https://pubs.usgs.gov/periodicals/mcs2026/mcs2026.pdf"
TABLE = "https://www.sciencebase.gov/catalog/file/get/69837e43b66b01367d7ec7c7?f=__disk__d3%2Fac%2F84%2Fd3ac8466552946c5e8caa2c2c6338d9e1aff655d"
CHAPTERS = {
    "ANTIMONY": (47, "antimony"),
    "BARITE": (53, "barite"),
    "BAUXITE AND ALUMINA": (55, "bauxite"),
    "COBALT": (75, "cobalt"),
    "COPPER": (77, "copper"),
    "FLUORSPAR": (85, "fluorspar"),
    "GOLD": (95, "gold"),
    "GRAPHITE (NATURAL)": (97, "graphite"),
    "GYPSUM": (99, "gypsum"),
    "IODINE": (105, "iodine"),
    "IRON ORE": (113, "iron"),
    "LEAD": (119, "lead"),
    "LITHIUM": (123, "lithium"),
    "MANGANESE": (129, "manganese"),
    "MOLYBDENUM": (135, "molybdenum"),
    "NICKEL": (137, "nickel"),
    "NIOBIUM (COLUMBIUM)": (139, "niobium"),
    "PHOSPHATE ROCK": (147, "phosphate"),
    "PLATINUM-GROUP METALS": (149, "pgm"),
    "POTASH": (151, "potash"),
    "RARE EARTHS": (157, "rare-earths"),
    "RHENIUM": (161, "rhenium"),
    "SILVER": (177, "silver"),
    "TANTALUM": (191, "tantalum"),
    "TIN": (199, "tin"),
    "TUNGSTEN": (205, "tungsten"),
    "VANADIUM": (207, "vanadium"),
    "ZINC": (217, "zinc"),
}
NAMES = {
    "World total": "WLD",
    "Other countries": "OTH",
    "Burma": "MMR",
    "Korea, North": "PRK",
    "Korea, Republic of": "KOR",
    "Congo (Kinshasa)": "COD",
    "Côte d’Ivoire": "CIV",
    "Laos": "LAO",
    "Vietnam": "VNM",
    "Turkey": "TUR",
    "Russia": "RUS",
    "Bolivia": "BOL",
    "Syria": "SYR",
    "Iran": "IRN",
    "Tanzania": "TZA",
}
FACTORS = {"thousand metric tons": 1000, "thousand metric dry tons": 1000,
           "metric tons": 1, "million metric tons": 1000000, "kilograms": .001}
MISSING = {"s": "included", "W":"withheld", "NA":"unknown", "Large":"large", "Small":"small"}
# All discrepancies between the structured data and MCS 2026 v1.3, which takes precedence.
CHANGES = {
    ("iodine", "CHL", "mine24"): ("22400", "22000"),
    ("iodine", "WLD", "mine24"): ("33400", "33000"),
    ("manganese", "WLD", "reserve"): ("1700000", "1800000"),
    ("rare-earths", "BRA", "reserve"): ("21000000", "11000000"),
    ("rare-earths", "WLD", "reserve"): (">85000000", ">75000000"),
    ("zinc", "IND", "mine24"): ("866", "870"),
    ("zinc", "KAZ", "mine24"): ("375", "380"),
}

Value: TypeAlias = float | int | str
Numbers: TypeAlias = dict[str, dict[str, Value]]
Row: TypeAlias = dict[str,str]


def iso(*, name: str) -> str:
    if name in NAMES:
        return NAMES[name]
    return pycountry.countries.lookup(name).alpha_3


def pdf_rows(*, page: pymupdf.Page, names: list[str]) -> dict[str,list[str]]:
    """Read each row at its own baseline. This strips smaller raised footnote numerals."""
    spans = [
        (span["text"].strip(), *span["origin"])
        for block in page.get_text("dict")["blocks"]
        for line in block.get("lines", [])
        for span in line.get("spans", [])
        if span["size"]>7.5 and span["text"].strip()
    ]
    rows:dict[str,list[str]]={}
    for name in names:
        label = "Other" if page.number==156 and name=="Other countries" else name
        matches = [(x,y) for text,x,y in spans if text.removesuffix(" (rounded)")==label]
        assert len(matches)==1, (page.number, name, matches)
        x,y=matches[0]
        cells = " ".join(
            text for text,xx,yy in sorted(spans, key=lambda span: span[1])
            if abs(y-yy)<1.5 and xx>x
        )
        if page.number==96:
            # NOTE 4 includes this country's reserve in the world total without naming a quantity.
            cells = cells.replace("( )", "s")
        rows[name] = cells.replace(",", "").split()
    return rows


def which(*, r: Row) -> str:
    d = r["Statistics_detail"]
    suffix = "24" if r["Year"]=="2024" else ""
    assert r["Year"] in {"2024","2025"}
    if r["Statistics"]=="Production":
        if "refinery" in d.lower(): return "refinery"+suffix
        if "Usable ore" in d: return "usable"+suffix
        if "Palladium" in d: return "palladium"+suffix
        if "Platinum" in d: return "platinum"+suffix
        assert d.lower().startswith(("mine production","bauxite, mine production")), d
        return "mine"+suffix
    assert r["Statistics"]=="Reserves" and not suffix
    if "Crude ore" in d: return "crude"
    if "Recoverable ore" in d: return "recoverable"
    return "reserve"


def normalize(*, literal: str, unit: str) -> Value:
    if literal in MISSING: return MISSING[literal]
    # The book's em dash is explicitly defined as zero.
    if literal=="—": return 0
    value=float(literal.removeprefix(">")) * FACTORS[unit]
    qty=int(value) if value.is_integer() else round(value,6)
    return ">"+str(qty) if literal.startswith(">") else qty


def lithium(*, page:pymupdf.Page, table:Numbers) -> None:
    text = " ".join(page.get_text().split()).split("World Resources:")[1].split("Substitutes:")[0]
    assert "total about 150 million tons" in text and "are 30 million tons" in text
    table["WLD"]["resource"] = 150_000_000
    table["USA"]["resource"] = 30_000_000
    countries = text.split("Resources are distributed as follows: ")[1].strip().rstrip(".")
    for item in countries.split("; "):
        name,value = item.removeprefix("and ").split(", ",1)
        match = re.fullmatch(r"([\d.,]+) (million )?tons", value)
        assert match, item
        key = iso(name=name)
        row=table.setdefault(key,{})
        assert "resource" not in row
        row["resource"]=round(float(match[1].replace(",",""))*(1_000_000 if match[2] else 1))
    assert len([r for r in table.values() if "resource" in r])==27


def compile_data(*, book:Path, table:Path) -> None:
    grouped:dict[str,dict[str,list[Row]]]=defaultdict(lambda:defaultdict(list))
    with table.open(encoding="cp1252",newline="") as file:
        for record in csv.DictReader(file):
            chapter=record["MCS chapter"]
            if chapter in CHAPTERS and record["Section"].startswith("World"):
                grouped[chapter][record["Country"]].append(record)
    assert grouped.keys()==CHAPTERS.keys()
    atlas=countries()
    minerals:dict[str,dict[str,object]]={}
    revisions:dict[tuple[str,str,str],tuple[str,str]]={}
    cells=0
    with pymupdf.open(book) as pdf:
        assert "Version 1.3, May 2026" in pdf[0].get_text()
        for chapter,(pn,slug) in CHAPTERS.items():
            page=pdf[pn-1]
            rows=grouped[chapter]
            columns=pdf_rows(page=page,names=list(rows))
            values:Numbers={}
            for name,records in rows.items():
                code=iso(name=name)
                assert code in atlas or code in ("WLD","OTH"),(code,name)
                assert code not in values
                row:dict[str,Value]={}
                for record,printed in zip(records,columns[name],strict=True):
                    key=which(r=record)
                    assert key not in row,(slug,name,key)
                    original=record["Value"].replace(",","")
                    if original!=printed:
                        revisions[(slug,code,key)]=(original,printed)
                    unit=record["Unit"]
                    if slug=="vanadium" and key=="reserve":
                        # CSV says tonnes for both columns. The print heading explicitly overrides
                        # the chapter default for reserves (similar to molybdenum on page 135).
                        assert unit=="metric tons" and "(thousand metric tons)" in page.get_text()
                        unit="thousand metric tons"
                    row[key]=normalize(literal=printed,unit=unit)
                    cells+=1
                values[code]=row
            if slug=="lithium":lithium(page=page,table=values)
            assert all(code in atlas or code in ("WLD","OTH") for code in values)
            minerals[slug]={"page":pn,"rows":values}
    assert revisions==CHANGES,revisions
    print(len(minerals),"chapters,",cells,"verified cells,",len(revisions),"revised values")
    write(path=DEST/"minerals.json",data=minerals)


if __name__ == "__main__":
    if (CACHE.parent/"mcs.csv").exists() and not (CACHE/"mcs.csv").exists():
        shutil.copyfile(src=CACHE.parent/"mcs.csv",dst=CACHE/"mcs.csv")
    compile_data(
        book=source(name="mcs2026.pdf",url=BOOK,digest="595e6e66674236dea40125a03eb1ea6b347f331c0bcf3411a1e77eba53c0d391"),
        table=source(name="mcs.csv",url=TABLE,digest="582a0aa231aea53d8a97dc8d1cd3dfa5f885cf3760353e3d029d7f0ae4fbaaf5"),
    )
