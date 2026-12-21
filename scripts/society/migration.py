# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/society/migration.py

UN DESA Population Division, International Migrant Stock 2024, CC BY 3.0 IGO.
Unchanged Excel files archived by Our World in Data on 12 March 2025.
https://github.com/owid/etl/tree/ab44e0027f532b9a0edcde7d5497c48f76386ec6/snapshots/un/2025-03-12
"""

from typing import TypedDict

from source import atlas, un_places, write
from workbook import Row, workbook, wording

type Series = list[int | None]
type Grid = dict[str, dict[str, Series]]
YEARS = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024]


class Area(TypedDict):
    name: str
    region: str
    code: int
    basis: str
    coverage: str
    boundary: str
    population: Series
    residents: Series
    abroad: Series
    residentWomen: Series
    abroadWomen: Series


def column(*, row: Row, start: int, factor: int = 1) -> Series:
    series: Series = []
    for cell in row[start:start + len(YEARS)]:
        if cell in (None, "..", "~"):
            series.append(None)
        else:
            assert isinstance(cell, (int, float)) and cell >= 0
            assert abs(cell * factor - round(cell * factor)) < 0.00001
            series.append(round(cell * factor))
    return series


def reconcile(*, areas: dict[str, Area], origins: Grid) -> None:
    for destination, area in areas.items():
        if destination == "OTH":
            continue
        rows = [series for key, series in origins.get(destination, {}).items() if key != "WLD"]
        if destination == "WLD":
            rows = [place["residents"] for key, place in areas.items() if key not in {"WLD", "OTH"}]
        for i, count in enumerate(area["residents"]):
            if count is not None:
                assert sum(row[i] or 0 for row in rows) == count, (destination, i)
    for origin, area in areas.items():
        if origin == "WLD":
            continue
        for i, count in enumerate(area["abroad"]):
            if count is not None:
                assert sum(row[origin][i] or 0 for row in origins.values() if origin in row) == count


def main() -> None:
    dyads = workbook(
        name="ims_origin_dest.xlsx",
        archive="ed/f2157cf0b0bf3baee88a3c117bfcaa",
        sha="0e10179d05186041a65cf5c6200943b2231701f9c1fd33cbbe21d23b8ea47316",
        sheets=["Table 1", "Migrant notes"],
    )
    stock = workbook(
        name="ims_dest.xlsx",
        archive="82/d3edb8acd1c608e77b77390719418d",
        sha="894fe0637f649e9eb2555915e7f5d6e9818a913b7653c8d7b5e3803fc236ce82",
        sheets=["Table 1", "Table 2", "Table 3", "Population notes"],
    )
    abroad = workbook(
        name="ims_origin.xlsx",
        archive="20/391e8fa667aad661f68a5a045ddbfa",
        sha="67a6683e3993805da8df1c014d24e5b824e657877559e4f674e14fc10362b94c",
        sheets=["Table 1"],
    )["Table 1"]
    for table, start in [(dyads["Table 1"], 7), (stock["Table 1"], 5), (stock["Table 2"], 4), (abroad, 5)]:
        assert list(table[10][start:start + 8]) == YEARS
    codes = un_places() | {830: "CHI", 900: "WLD", 2003: "OTH"}
    areas: dict[str, Area] = {}
    coverage = {
        row[0]: wording(value=row[1]).replace("Ã©", "é")
        for row in dyads["Migrant notes"] if isinstance(row[0], int)
    }
    borders = {row[0]: wording(value=row[1]) for row in stock["Population notes"] if str(row[0]).startswith("B")}
    region = ""
    for row, counts, shares, emigrants in zip(
        stock["Table 1"][11:], stock["Table 2"][11:], stock["Table 3"][11:], abroad[11:],
    ):
        # Table 2 has a misleading location-code header over a text column.
        # Match it by row index and exact name, then verify every quotient against table 3.
        assert row[0] == counts[0] == shares[0] == emigrants[0]
        assert str(row[1]).strip() == str(counts[1]).strip()
        assert row[4] == shares[4] == emigrants[4] and isinstance(row[4], int)
        name = str(row[1]).strip().rstrip("*")
        code = row[4]
        if code not in codes:
            if isinstance(row[0], int) and row[0] >= 26:
                region = name.title() if name.isupper() else name
            continue
        key = codes[code]
        total = column(row=counts, start=4, factor=1000)
        migrants = column(row=row, start=5)
        for i, number in enumerate(migrants):
            share = shares[5 + i]
            residents = total[i]
            if number is not None:
                assert residents and isinstance(share, (int, float))
                assert abs(100 * number / residents - share) < 0.00001
        areas[key] = Area(
            name=name, region=region, code=code, basis=str(row[3] or ""),
            coverage=coverage.get(row[2], ""), boundary=borders.get(counts[2], ""),
            population=total, residents=migrants, abroad=column(row=emigrants, start=5),
            residentWomen=column(row=row, start=21), abroadWomen=column(row=emigrants, start=21),
        )
    remainder = abroad[-1]
    assert remainder[4] == 2003
    areas["OTH"] = Area(
        name="Other origins", region="", code=2003, basis="", coverage="", boundary="",
        population=[None] * 8, residents=[None] * 8, abroad=column(row=remainder, start=5),
        residentWomen=[None] * 8, abroadWomen=column(row=remainder, start=21),
    )
    origins: Grid = {}
    women: Grid = {}
    for row in dyads["Table 1"][11:]:
        assert isinstance(row[4], int) and isinstance(row[6], int)
        destination, origin = codes.get(row[4]), codes.get(row[6])
        if not destination or not origin or "WLD" in (destination, origin):
            continue
        assert destination != origin and origin not in origins.get(destination, {})
        counts = column(row=row, start=7)
        female = column(row=row, start=23)
        for people, men, girls in zip(counts, column(row=row, start=15), female, strict=True):
            if people is not None:
                assert men is not None and girls is not None and men + girls == people
        origins.setdefault(destination, {})[origin] = counts
        women.setdefault(destination, {})[origin] = female
    reconcile(areas=areas, origins=origins)
    assert sum(map(len, origins.values())) == 9581 and areas["WLD"]["residents"][-1] == 304_021_813
    assert origins["FRA"]["DZA"][-1] == 1_405_235 and origins["HUN"]["ARE"][0] is None
    print(f"{len(origins)} destinations, {sum(row['id'] in origins for row in atlas())} in the atlas")
    write(name="migration", payload={"years": YEARS, "places": areas, "origins": origins, "women": women})


if __name__ == "__main__":
    main()
