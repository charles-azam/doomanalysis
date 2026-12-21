# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/society/population.py

World Population Prospects 2024, annual 1950–2023 estimates, CC BY 3.0 IGO.
Retain WPP's own historical geography, July population, January-to-January
change and independent event estimates. Never adjust one series to force a sum.
"""

from typing import TypedDict

from workbook import workbook, wording
from source import atlas, un_rows, write

START = 1950
END = 2023
PERIOD = END - START + 1
AGE_GROUPS = 21
UNITS = {
    "population": "TPopulation1July",
    "january": "TPopulation1Jan",
    "births": "Births",
    "deaths": "Deaths",
    "natural": "NatChange",
    "migration": "NetMigrations",
    "growth": "PopChange",
    "infants": "InfantDeaths",
    "underFive": "Under5Deaths",
}
RATES = {
    "density": "PopDensity",
    "median": "MedianAgePop",
    "fertility": "TFR",
    "birthRate": "CBR",
    "deathRate": "CDR",
    "naturalRate": "NatChangeRT",
    "migrationRate": "CNMR",
    "growthRate": "PopGrowthRate",
    "life": "LEx",
    "maleLife": "LExMale",
    "femaleLife": "LExFemale",
    "infantMortality": "IMR",
    "childMortality": "Q5",
    "sexRatio": "PopSexRatio",
}
GROUPS = {"children": (0, 3), "working": (3, 13), "older": (13, 21)}


class Table(TypedDict):
    name: str
    boundary: str
    region: str
    code: int
    stats: dict[str, list[int | float]]
    ages: list[list[int]]


def people(*, number: str) -> int:
    return round(float(number) * 1000)


def key(*, row: dict[str, str]) -> str:
    if row["ISO3_code"]:
        return row["ISO3_code"]
    if row["LocTypeName"] == "World":
        return "WLD"
    if row["LocTypeName"] in ("Geographic region", "Subregion"):
        return row["LocID"]
    return ""


def main() -> None:
    # DESA reproduces the WPP geographic footnotes in International Migrant Stock
    # 2024. The "B" prefix distinguishes these from the migrant-specific notes.
    notes = workbook(
        name="ims_dest.xlsx",
        archive="82/d3edb8acd1c608e77b77390719418d",
        sha="894fe0637f649e9eb2555915e7f5d6e9818a913b7653c8d7b5e3803fc236ce82",
        sheets=["Population notes"],
    )["Population notes"]
    boundaries = {row[0]: wording(value=row[1]) for row in notes if str(row[0]).startswith("B")}
    tables: dict[str, Table] = {}
    for row in un_rows():
        place = key(row=row)
        if not place:
            continue
        if place not in tables:
            tables[place] = Table(
                name=row["Location"],
                code=int(row["LocID"]),
                # WPP points Northern American countries to subregion 918,
                # only published as 905. Confirm that coverage below.
                region=("905" if row["ParentID"] == "918" else row["ParentID"]) if row["ISO3_code"] else "",
                boundary=boundaries.get("B" + row["Notes"], "") if row["ISO3_code"] else "",
                stats={item: [] for item in UNITS | RATES},
                ages=[[] for _ in range(PERIOD)],
            )
        stats = tables[place]["stats"]
        assert int(row["Time"]) == START + len(stats["population"])
        for item, field in UNITS.items():
            stats[item].append(people(number=row[field]))
        for item, field in RATES.items():
            stats[item].append(float(row[field]))
    age_counts: dict[str, list[list[int]]] = {k: [[] for _ in range(PERIOD)] for k in tables}
    for row in un_rows(ages=True):
        place = key(row=row)
        if not place:
            continue
        year = int(row["Time"]) - START
        total = age_counts[place][year]
        assert int(row["AgeGrpStart"]) == 5 * len(total)
        total.append(people(number=row["PopTotal"]))
        tables[place]["ages"][year].extend([people(number=row["PopMale"]), people(number=row["PopFemale"])])
    for place, table in tables.items():
        assert not table["region"] or table["region"] in tables
        assert all(len(s) == PERIOD for s in table["stats"].values())
        for i, row in enumerate(age_counts[place]):
            assert len(row) == AGE_GROUPS
            population = table["stats"]["population"][i]
            assert abs(sum(row) - population) < 22
            assert abs(sum(table["ages"][i]) - population) < 44
        for label, (a, b) in GROUPS.items():
            counts = [sum(row[a:b]) for row in age_counts[place]]
            table["stats"][label] = list(counts)
            table["stats"][label + "Share"] = [
                round(100 * n / table["stats"]["population"][i], 6) for i, n in enumerate(counts)
            ]
    full = [v for v in tables.values() if v["region"]]
    assert len(full) == 237
    for i, world in enumerate(tables["WLD"]["stats"]["population"]):
        assert abs(sum(v["stats"]["population"][i] for v in full) - world) < 237
        north = sum(v["stats"]["population"][i] for v in full if v["region"] == "905")
        assert abs(north - tables["905"]["stats"]["population"][i]) <= 5
    assert tables["WLD"]["stats"]["population"][-1] == 8_091_734_930
    assert tables["FRA"]["stats"]["births"][-1] == 638_891
    ids = {row["id"] for row in atlas()}
    assert ids.issubset(tables)
    needed = ids | {tables[k]["region"] for k in ids} | {"WLD"}
    print(f"{len(ids)} atlas places · {len(needed) - len(ids) - 1} UN regions · {START}–{END} estimates")
    write(name="population", payload={k: v for k, v in tables.items() if k in needed})


if __name__ == "__main__":
    main()
