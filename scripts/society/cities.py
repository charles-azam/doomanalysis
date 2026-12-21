# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl>=3.1,<4"]
# ///
"""uv run scripts/society/cities.py

UN DESA Population Division, World Urbanization Prospects 2025, Online Edition.
CC BY 3.0 IGO. Annual mid-year settlement series and named centres on five-year
grid dates. Keep the two classifications, the national definition, and the city
list separate. The published centre list is not a partition of national totals.
"""

import csv
import gzip
from collections import Counter
from collections.abc import Iterator
from typing import TypedDict

import openpyxl

from source import atlas, source, write

ROOT = "https://population.un.org/wup/assets/Download/"
COUNTRIES = "Countries%20and%20Aggregates/WUP2025-DB-"
FILES = {
    1: (
        COUNTRIES + "DEGURBA-Level1-Population-Surface-Data.csv.gz",
        "851cb5c271334e4a566816d2ad313f3730034645b6b732629ac626746692d8e4",
    ),
    2: (
        COUNTRIES + "DEGURBA-Level2-Population-Surface-Data.csv.gz",
        "0116a1dadcc916f59e2e95b4796a0340d202eeaa93a87235c960d0df1c744d77",
    ),
    3: (
        COUNTRIES + "National-Definitions-Population-Data.csv.gz",
        "6f7f9fdb2b2acccfd6d250e61ae058ace5b818fee6245f352505be655004ddac",
    ),
    7: (
        "Cities/WUP2025-DB-DEGURBA-Cities-Population-Surface-Data.csv.gz",
        "e9c9b41e374d776a9983e39bab54755405cecc263134db68ee706049294cd114",
    ),
    9: (
        "WUP2025-M01-DataSources-Degree-of-Urbanization.xlsx",
        "7879b00a54223e56f579551b05b0eda613dc0524e7f85c668389234d07073862",
    ),
    10: (
        "WUP2025-M02-DataSources-National-Definitions-UrbanPercentage.xlsx",
        "659c3a5172ed043c6b56123a76701580040871c287604f0ff6e350cbb618059f",
    ),
}
YEARS = range(1950, 2026)
CENTRES = range(1975, 2026, 5)
QUALITY = ["Low", "Moderate", "High"]


class Observation(TypedDict):
    p: list[int]  # inhabitants, 1950–2025
    a: list[float]  # classified area, km², 1975–2020
    b: list[float]  # built-up surface, km², 1975–2020


class Place(TypedDict, total=False):
    name: str
    location: int
    note: str
    series: dict[int, Observation]
    gridInput: tuple[int, str, int]
    urbanInput: tuple[float, str, float, str, str]
    criteria: tuple[int, bool, list[int]]


# population, total km², built-up km², longitude and latitude (1e-4°), plausibility
Sample = tuple[int, float | None, float | None, int, int, int]


class City(TypedDict):
    id: int
    name: str
    owner: str
    first: int
    samples: list[Sample]


def rows(*, book: int) -> Iterator[dict[str, str]]:
    file, sha = FILES[book]
    path = source(name=f"wup{book}", url=ROOT + file, sha=sha)
    with gzip.open(path, "rt", encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            if not row["Year"]:
                assert row["LocTypeName"] == "Label/Separator" or row["LocID"] == "1837"
                continue
            year = int(row["Year"])
            if year in YEARS:
                assert float(row["TimeMid"]) == year + 0.5
                yield row


def metadata(*, places: dict[str, Place]) -> None:
    for book in (9, 10):
        file, sha = FILES[book]
        path = source(name=f"wup{book}", url=ROOT + file, sha=sha)
        with path.open("rb") as stream:
            workbook = openpyxl.load_workbook(stream, read_only=True, data_only=True)
            if book == 9:
                for row in workbook["Input_Metadata"].iter_rows(min_row=2, values_only=True):
                    if row[3] in places:
                        places[row[3]]["gridInput"] = (row[23], row[15], row[25])
                continue
            # Use only the latest source observation. The year of the last coded
            # definition may be much older and is named separately on the page.
            for row in workbook["Urban_percentage"].iter_rows(min_row=2, values_only=True):
                place = places[row[3]]
                # ReferenceYearStart can denote the start of an entire series,
                # e.g. Lebanon's estimate for 2000 has ReferenceYearStart 1950.
                year = row[24]
                if "urbanInput" in place and place["urbanInput"][0] >= year:
                    continue
                assert 0 <= row[25] <= 100 and year <= 2025
                place["urbanInput"] = (year, row[17], round(row[25], 3), row[19], row[6])
            for row in workbook["Urban_definitions"].iter_rows(min_row=2, values_only=True):
                place = places[row[3]]
                if "criteria" in place and place["criteria"][0] >= row[5]:
                    continue
                criteria = [key for key, present in enumerate(row[14:22]) if present]
                if criteria:
                    place["criteria"] = (row[5], row[13], criteria)


def profiles() -> dict[str, Place]:
    places: dict[str, Place] = {}
    for book in (1, 2, 3):
        for r in rows(book=book):
            if r["LocTypeName"] != "Country/Area" and r["LocID"] != "900":
                continue
            iso = r["ISO3_Code"] or "WLD"
            place = places.setdefault(
                iso, Place(name=r["Location"], location=int(r["LocID"]), note=r["Notes"], series={})
            )
            assert place["location"] == int(r["LocID"])
            code = int(r["Category_order"])
            people = round(float(r["Pop"]) * 1000)
            year = int(r["Year"])
            assert people >= 0
            if book == 3:
                if code == 3:
                    assert people == place["series"][5]["p"][year - YEARS.start]
                if code != 2:
                    continue
                code = 90  # national urban
            row = place["series"].setdefault(code, Observation(p=[], a=[], b=[]))
            assert year == YEARS.start + len(row["p"])
            row["p"].append(people)
            # WUP publishes population estimates through 2025, but its built
            # surface inputs after 2020 use CRISP projections (Methods p. 10).
            if book != 3 and 1975 <= year <= 2020:
                area, built = float(r["AREA_km2"]), float(r["BU_km2"])
                assert 0 <= built <= area
                row["a"].append(area)
                row["b"].append(built)
    for place in places.values():
        series = place["series"]
        assert len(series) == 14 and all(len(row["p"]) == len(YEARS) for row in series.values())
        assert all(len(row["a"]) == (0 if code == 90 else 46) for code, row in series.items())
        assert series[5]["p"] == series[50]["p"]
        for i, total in enumerate(series[5]["p"]):
            assert abs(sum(series[k]["p"][i] for k in (1, 2, 3)) - total) <= 1
            assert abs(sum(series[k]["p"][i] for k in (11, 12, 13, 21, 22, 23, 30)) - total) <= 2
            assert abs(series[4]["p"][i] + series[1]["p"][i] - total) <= 1
            assert series[90]["p"][i] <= total
    assert len(places) == 238 and all(row["id"] in places for row in atlas())
    metadata(places=places)
    return places


def cities(*, places: dict[str, Place]) -> dict[str, list[City]]:
    table: dict[int, City] = {}
    every_id: set[int] = set()
    sums: Counter[tuple[int, str]] = Counter()
    for row in rows(book=7):
        key = int(row["City_Code"])
        every_id.add(key)
        year = int(row["Year"])
        if year not in CENTRES:
            continue
        iso = row["ISO3_Code"]
        assert places[iso]["location"] == int(row["LocID"])
        record = table.setdefault(
            key, City(id=key, owner=iso, name=row["City_Name"], first=year, samples=[])
        )
        assert record["owner"] == iso and record["name"] == row["City_Name"]
        assert year == record["first"] + 5 * len(record["samples"])
        pop = round(float(row["Pop"]) * 1000)
        area, built = float(row["AREA_km2"]), float(row["BU_km2"])
        assert pop >= 50_000 and 0 <= built <= area and area > 0
        assert abs(float(row["Pop_density"]) - pop / area) < 0.51
        assert abs(float(row["BU_m2_per_capita"]) - built * 1e6 / pop) < 0.016
        lon = round(float(row["PWCent_Longitude"]) * 1e4)
        lat = round(float(row["PWCent_Latitude"]) * 1e4)
        assert abs(lon) <= 180e4 and abs(lat) <= 90e4
        quality = QUALITY.index(row["Pop_plausibility"])
        record["samples"].append((pop, area if year <= 2020 else None, built if year <= 2020 else None, lon, lat, quality))
        sums[year, iso] += pop
    assert set(table) == every_id and len(table) == 13_191
    result: dict[str, list[City]] = {}
    for city in sorted(table.values(), key=lambda city: city["id"]):
        result.setdefault(city["owner"], []).append(city)
    print(f"{len(table):,} named centre IDs · {len(result)} areas")
    for year in CENTRES:
        entries = [c for c in table.values() if 0 <= year - c["first"] < len(c["samples"]) * 5]
        offset = year - YEARS.start
        differences = {
            iso: sums[year, iso] - place["series"][3]["p"][offset] for iso, place in places.items() if iso != "WLD"
        }
        gap = sum(pop for (y, _), pop in sums.items() if y == year) - places["WLD"]["series"][3]["p"][offset]
        large = sorted(differences, key=lambda iso: -abs(differences[iso]))[:3]
        print(year, len(entries), "centres · named less national", gap, [(k, differences[k]) for k in large])
    return result


def main() -> None:
    places = profiles()
    centres = cities(places=places)
    write(name="urban", payload=places)
    write(name="cities", payload=centres)


if __name__ == "__main__":
    main()
