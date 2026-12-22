# /// script
# requires-python = ">=3.13"
# dependencies = ["pycountry", "openpyxl", "lxml"]
# ///
"""Fossil fuel atlas. Replay with uv run scripts/resources/fuels.py.

Stock and flow definitions differ. Keep government data and the CC BY-SA
adaptation separate. Validate changing downloads against the selected values.
"""

import hashlib
import json
import re
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime
from pathlib import Path

import lxml.html as lh
import openpyxl
import pycountry
from sources import DEST, PUBLIC, countries, source, source_path, write

EIA = "https://www.eia.gov/opendata/bulk/INTL.zip"
SHALE = "https://www.eia.gov/analysis/studies/worldshalegas/"
DALLAS = "https://www.dallasfed.org/-/media/documents/research/surveys/des/documents/breakeven.xlsx"
REGISTRY = "https://api.fossilfuelregistry.org/graphql"
QUERY = "query CountryStocks { countryDataPoints(condition:{sourceId:3,dataType:RESERVE,year:2025}){totalCount nodes{iso3166 volume unit year fossilFuelType}} }"
GROUPS = {
    "oil": "57-1-TBPD",
    "gas": "26-1-BCF",
    "coal": "7-1-MT",
    "bituminous": "12-1-MT",
    "anthracite": "11-1-MT",
    "subbituminous": "119-1-MT",
    "lignite": "14-1-MT",
    "coalRes": "7-6-MST",
    "metallurgical": "130-1-MT",
}


def save(*, path: Path, data: object, digest: str) -> None:
    encoded = json.dumps(
        data, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")
    ).encode()
    actual = hashlib.sha256(encoded).hexdigest()
    print(path.name, actual)
    if actual != digest:
        raise ValueError(f"{path.name} changed. Audit revisions and country coverage before updating.")
    write(path=path, data=data)


def eia() -> dict:
    src = source(name="eia-intl.zip", url=EIA)
    atlas = countries()
    groups = {f"INTL.{code}.A": key for key, code in GROUPS.items()}
    figures = {key: {} for key in GROUPS}
    with zipfile.ZipFile(file=src) as archive, archive.open(name="INTL.txt") as stream:
        for line in stream:
            row = json.loads(line)
            name = groups.get(row.get("geoset_id"))
            if not name or not row.get("geography"):
                continue
            assert row["copyright"] == "None"
            geo = row["geography"]
            code = "XKX" if geo == "XKS" else geo
            if code not in atlas and code != "WLD":
                continue
            assert code not in figures[name], (code, name)
            data = dict(row["data"])
            # Bcf to bcm, million short tons to Mt, kb/d to Mb/d, kt to Mt.
            factor = {"gas": 0.028316846592, "coalRes": 0.90718474}.get(name, 0.001)

            def value(
                *, year: int, data: dict = data, name: str = name, code: str = code, factor: float = factor
            ) -> float | None:
                raw = data.get(str(year))
                if not isinstance(raw, (float, int)):
                    assert raw in (None, "ie", "--", "NA"), (name, code, year, raw)
                    return None
                assert raw >= 0, (name, code, year, raw)
                return round(raw * factor, 9)

            if name in ("oil", "gas", "coal"):
                history = [value(year=y) for y in range(1980, 2026)]
                if any(v is not None for v in history):
                    figures[name][code] = history
            elif (n := value(year=2025)) is not None:
                figures[name][code] = n
    for name in GROUPS:

        def latest(r: float | list) -> float:
            return (r[-1] or 0) if isinstance(r, list) else r

        total = sum(latest(r) for c, r in figures[name].items() if c != "WLD")
        world = latest(figures[name]["WLD"])
        print(name, len(figures[name]) - 1, world, round(total - world, 6))
    return figures


def shale() -> dict:
    src = source(
        name="shale15", url=SHALE, digest="00a7b273a8247b1efd94a0a0e7c81a320fc8ce655b038075981a653747d80ff9"
    )
    table = next(
        t for t in lh.parse(str(src)).xpath("//table") if "7576" in t.text_content().replace(",", "")
    )
    alias = {
        "U.S.": "USA",
        "Turkiye": "TUR",
        "West Sahara": "ESH",
        "Russia": "RUS",
        "Bolivia": "BOL",
        "Venezuela": "VEN",
    }
    atlas = countries()
    values = {}
    for row in table.xpath(".//tr"):
        cells = [" ".join(c.text_content().split()) for c in row.xpath("./td")]
        if len(cells) != 5:
            continue
        _, name, gas, oil, date = cells
        if name == "Lithuania/Kaliningrad":
            continue
        key = re.sub(r"\d+$", "", name)
        code = alias.get(key) or pycountry.countries.lookup(key).alpha_3
        if code not in atlas:
            assert code == "ESH", code
            continue
        assert code not in values
        links = row.xpath(".//a/@href")
        report = next((url for url in links if ".pdf" in url), None)
        values[code] = {
            "gas": float(gas),
            "oil": float(oil),
            "date": datetime.strptime(date, "%m/%d/%y").date().isoformat(),
            "report": urllib.parse.urljoin(SHALE, report) if report else SHALE,
        }
    return values


def survey() -> list:
    src = source(
        name="dallas.xlsx",
        url=DALLAS,
        digest="6699952b2e0f7a065dd089e6c7288e9b33990bcef7e83b24876497643eb96721",
    )
    surveys = openpyxl.load_workbook(filename=src, read_only=True, data_only=True)
    old, new = [list(surveys[sheet].values) for sheet in ("Existing Wells", "New Wells")]
    assert old[3][11] == new[3][11] == "2026:Q1"
    output = []
    for r in [13, 15, 16, 17, 5, 6, 7, 8, 9, 10]:
        existing, drill = old[r - 1], new[r - 1]
        place = existing[0].split(" - Defined")[0]
        assert place == drill[0].split(" - Defined")[0], (place, drill[0])

        def amounts(row: tuple) -> list:
            return [x if isinstance(x, (float, int)) else None for x in row[1:12]]

        output.append({"area": place, "operate": amounts(existing), "drill": amounts(drill)})
    return output


def registry() -> dict:
    file = source_path(name="reg2025.json")
    if not file.exists():
        req = urllib.request.Request(
            url=REGISTRY,
            data=json.dumps({"query": QUERY}).encode(),
            headers={
                "Content-Type": "application/json",
                "User-Agent": "DoomAnalysis/1.0 (+https://doomanalysis.com/planet/fuels/)",
            },
        )
        with urllib.request.urlopen(url=req, timeout=100) as response:
            file.write_bytes(response.read())
    points = json.loads(file.read_text())["data"]["countryDataPoints"]
    assert points["totalCount"] == len(points["nodes"]) == 94
    atlas = countries()
    stocks = {
        "attribution": "Global Registry of Fossil Fuels, OPEC series (source ID 3). Accessed 2026-12-21.",
        "source": "https://www.fossilfuelregistry.org/api",
        "license": "https://creativecommons.org/licenses/by-sa/4.0/",
        "adaptation": "Doom Analysis. Selected 2025 reserves and converted country codes to ISO3 and oil from million to billion barrels. Gas in billion cubic metres.",
        "year": 2025,
        "oil": {},
        "gas": {},
    }
    for point in points["nodes"]:
        kind, unit = point["fossilFuelType"], point["unit"]
        assert point["year"] == 2025 and unit == {"oil": "e6bbl", "gas": "e9m3"}[kind]
        key = pycountry.countries.get(alpha_2=point["iso3166"].upper()).alpha_3
        assert key in atlas and key not in stocks[kind], (key, kind)
        stocks[kind][key] = round(point["volume"] / (1000 if kind == "oil" else 1), 7)
    for k in ("oil", "gas"):
        print(k, len(stocks[k]), sum(stocks[k].values()))
    return stocks


if __name__ == "__main__":
    reserves = registry()
    data = {"shale": shale(), "dallas": survey(), "eia": eia()}
    save(
        path=DEST / "hydrocarbons.json",
        data=data,
        digest="f3c47421e387cc0492cdebbb2b4ea92a70ee48e36b2b11e59624dbbcdde690b1",
    )
    save(
        path=PUBLIC / "reserves-2025.json",
        data=reserves,
        digest="1b5bb11f159ac9aedc7ac32705b8b441832d90e1a5bf4402339ac6efd013a876",
    )
