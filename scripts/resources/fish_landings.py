# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl"]
# ///
"""Norwegian landing records by catch year and sea-farm feed reports.

Kilde: Fiskeridirektoratet (NLOD). Aggregate by public fisheries categories only.
Keep all vessel, person, buyer and price data out of the web files.
"""

import csv
import gzip
import io
import json
import zipfile
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path

import openpyxl
from sources import DEST, PUBLIC, source, write

FILES = {
    "landing-25.zip": "https://register.fiskeridir.no/uttrekk/fangstdata_2025.csv.zip",
    "landing-24.zip": "https://register.fiskeridir.no/uttrekk/fangstdata_2024.csv.zip",
    "feed.xlsx": "https://register.fiskeridir.no/biomassestatistikk/BIOSTAT-LAKS-OMR/biostat-forforbruk01-omr.xlsx",
    "fish-feed.csv": "https://register.fiskeridir.no/biomassestatistikk/BIOSTAT-LAKS-OMR/biostat-total-omr.csv",
    "fish-feed-fylke.csv": "https://register.fiskeridir.no/biomassestatistikk/BIOSTAT-LAKS-FLK/biostat-total-flk.csv",
    "fishdir-catch.pdf": "https://www.fiskeridir.no/statistikk-tall-og-analyse/data-og-statistikk-om-yrkesfiske/apne-data-fangstdata-seddel-koblet-med-fartoydata/_/attachment/download/0e33d183-cd58-489f-8842-e788eda69251:62639d19d430b5251db1ca7564d1e4d178eb5348/Dokumentasjon_Fangst_Fart%C3%B8y_%C3%85pne_Data.pdf",
}
DIGESTS = {
    "landing-25.zip": "cc63023be59619de3aba02a36081ea97e8c4c289428266616449e4701959475f",
    "landing-24.zip": "6f662a982d6e2791c7f280043c9d1ba3be3e306d0bb059d5168054894e46e465",
    "feed.xlsx": "7ecafa0b0305b28dbcf3c1ec6e863d6bcef59cdbc793d6231ecd5959bc43889a",
    "fish-feed.csv": "0fb7c98a355f151dea278725237381474eb584f3883e5383d9cffd578079f0c2",
    "fish-feed-fylke.csv": "3f1c079a0a14959582675e98ee98e5d59bb361beca9312439db098fa2b169e75",
    "fishdir-catch.pdf": "60f1c12d2da807e14d28e1cf6292d94c472824fafe74801916f7d8a92199a27e",
}
SOURCE = "https://www.fiskeridir.no/statistikk-tall-og-analyse/data-og-statistikk-om-yrkesfiske/apne-data-fangstdata-seddel-koblet-med-fartoydata"
NOTES = "https://www.fiskeridir.no/statistikk-tall-og-analyse/data-og-statistikk-om-yrkesfiske/fangst/om-dataene--fangst-offisiell-statistikk"
FARM = "https://www.fiskeridir.no/statistikk-tall-og-analyse/data-og-statistikk-om-akvakultur/biomassestatistikk-etter-produksjonsomrade"
FYLKE = "https://www.fiskeridir.no/statistikk-tall-og-analyse/data-og-statistikk-om-akvakultur/biomassestatistikk-etter-fylke"
FEED = ("LAKS", "REGNBUEØRRET")


def download(name: str) -> Path:
    return source(name=name, url=FILES[name], digest=DIGESTS[name])


def landings() -> None:
    ocean = json.loads((DEST / "oceans.json").read_text())
    fao = json.loads(gzip.decompress((DEST / "ocean-details.json.gz").read_bytes()))["NOR"]
    download("fishdir-catch.pdf")
    counties: dict[str, str] = {}
    weed: set[str] = set()
    all_years: dict[int, list[list[int | str]]] = {}
    for year in (2024, 2025):
        arrivals: Counter[int] = Counter()
        masses: dict[tuple[str, str, str, str], list[int]] = defaultdict(lambda: [0, 0, 0, 0])
        count = 0
        with (
            zipfile.ZipFile(download(f"landing-{year % 100}.zip")) as z,
            io.TextIOWrapper(z.open(f"fangstdata_{year}.csv"), encoding="utf-8-sig", newline="") as handle,
        ):
            reader = csv.reader(handle, delimiter=";")
            names = next(reader)
            for i, key in {
                15: "Landingsfylke (kode)",
                16: "Landingsfylke",
                17: "Landingsnasjon (kode)",
                45: "Fartøynasjonalitet (kode)",
                57: "Fangstår",
                80: "Hovedområde FAO (kode)",
                85: "Landingsdato",
                100: "Art - hovedgruppe (kode)",
                102: "Art FAO (kode)",
                115: "Anvendelse hovedgruppe (kode)",
                122: "Rundvekt",
            }.items():
                assert names[i] == key
            for row in reader:
                assert len(row) == len(names) and row[57] == str(year)
                count += 1
                mass = Decimal(row[122].replace(",", ".")) * 1000
                assert int(mass) == mass >= 0
                if not mass:
                    continue
                grams = int(mass)
                country, flag, area, species = row[17], row[45], row[80], row[102]
                assert country == "NOR" or flag == "NOR"
                assert (
                    flag in ocean["names"]
                    and country in ocean["names"]
                    and area in ocean["areas"]
                    and species in ocean["species"]
                )
                if row[100] == "09":
                    weed.add(species)
                    assert country == flag == "NOR"
                else:
                    assert row[100] in ("01", "02", "03", "04", "05")
                landing = country
                if country == "NOR":
                    landing = "NO-" + (row[15].zfill(2) if row[15] else "unknown")
                    name = row[16] or "Unassigned county"
                    assert counties.setdefault(landing, name) == name
                use = int(row[115] or 0)
                assert use in (0, 1, 2, 3)
                masses[flag, landing, area, species][use] += grams
                arrivals[int(row[85][-4:])] += grams
        assert count == {2024: 987522, 2025: 974507}[year]
        assert set(arrivals) == {year, year + 1}
        assert sum(arrivals.values()) == sum(sum(use) for use in masses.values())
        print(year, count, "entries", len(masses), "paths", dict(arrivals), "landings by year in grams")
        all_years[year] = [list(key) + counts for key, counts in sorted(masses.items())]
    assert len(weed) == 8
    write(
        path=PUBLIC / "norway-landings.json",
        data={
            "counts": all_years,
            "counties": counties,
            "seaweed": sorted(weed),
            "sources": {
                "register": SOURCE,
                "methods": NOTES,
                "codebook": FILES["fishdir-catch.pdf"],
                "2024": FILES["landing-24.zip"],
                "2025": FILES["landing-25.zip"],
            },
            "krill": fao["modes"]["catch"]["sKRI"][-1],
        },
    )


def feed_rows(*, name: str) -> list[dict[str, str]]:
    with download(name).open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file, delimiter=";"))


def monthly(rows: list[dict[str, str]]) -> Counter[tuple[int, int, str]]:
    out: Counter[tuple[int, int, str]] = Counter()
    for r in rows:
        year = int(r["ÅR"])
        if year > 2025:
            continue
        species = r["ARTSID"]
        month = int(r["MÅNED_KODE"])
        kg = int(r["FORFORBRUK_KG"])
        assert species in FEED and 1 <= month <= 12 and kg >= 0
        out[year, month, species] += kg
    return out


def feed() -> None:
    raw = feed_rows(name="fish-feed.csv")
    areas = monthly(raw)
    counties = monthly(feed_rows(name="fish-feed-fylke.csv"))
    assert len(counties) == 21 * 12 * 2
    for (year, month, species), kg in counties.items():
        if year >= 2018:
            assert areas[year, month, species] == kg
    comparison: dict[str, list[int]] = {}
    for species, key in zip(FEED, ("salmon", "trout"), strict=True):
        comparison[key] = [sum(counties[y, m, species] for m in range(1, 13)) for y in range(2005, 2026)]
    assert comparison["salmon"][-1] == 2139498826 and comparison["trout"][-1] == 148805838
    production: dict[int, list[int]] = defaultdict(lambda: [0, 0])
    names: dict[int, str] = {}
    for r in raw:
        if r["ÅR"] != "2025":
            continue
        code = 0 if r["PO_KODE"] == "(null)" else int(r["PO_KODE"])
        name = r["PO_NAVN"] if code else "No area code"
        assert names.setdefault(code, name) == name
        production[code][FEED.index(r["ARTSID"])] += int(r["FORFORBRUK_KG"])
    assert sorted(production) == list(range(14))
    for i, k in enumerate(("salmon", "trout")):
        assert sum(row[i] for row in production.values()) == comparison[k][-1]
    # The workbook's combined cell is lower than its own species columns.
    # Preserve it only for disclosure. Present individual series from the CSV.
    book = openpyxl.load_workbook(download("feed.xlsx"), read_only=True, data_only=True)
    table = list(book["2025"].values)
    assert table[22][0] == "Totalt" and list(table[22][1:4]) == [2139499, 148806, 2253048]
    for i, k in enumerate(("salmon", "trout")):
        assert round(comparison[k][-1] / 1000) == table[22][1 + i]
    gap = table[22][1] + table[22][2] - table[22][3]
    assert gap == 35257
    book.close()
    write(
        path=DEST / "feed.json",
        data={
            "series": comparison,
            "gap": gap,
            "combined": 2253048,
            "areas": [
                {"code": k, "name": names[k], "salmon": v[0], "trout": v[1]}
                for k, v in sorted(production.items())
            ],
            "sources": {
                "production": FARM,
                "counties": FYLKE,
                "csv": FILES["fish-feed-fylke.csv"],
                "areaCsv": FILES["fish-feed.csv"],
                "workbook": FILES["feed.xlsx"],
            },
        },
    )


if __name__ == "__main__":
    feed()
    landings()
