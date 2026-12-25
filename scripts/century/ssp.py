"""Income per person in the five published scenarios, for the world and the twenty countries with most people: how many times that of 2025 it is in 2050 and in 2100.

uv run --with pandas==2.3.3 --with country-converter==1.3.1 python scripts/century/ssp.py <SSP_database_2025.csv.gz>
Output in dollars of 2017 at purchasing power parity (OECD ENV-Growth 2025) over people (IIASA-WiC POP 2025), from the SSP database 3.2 beta of June 2025.
"""

import json
import sys
from pathlib import Path

import country_converter as coco
import pandas as pd

YEARS = ("2025", "2050", "2100")
SCENARIOS = ("SSP1", "SSP2", "SSP3", "SSP4", "SSP5")


def table_of(*, rows: pd.DataFrame, variable: str, unit: str) -> pd.DataFrame:
    kept = rows[(rows["Variable"] == variable) & (rows["Unit"] == unit)]
    return kept.set_index(keys=["Scenario", "Region"])[list(YEARS)].astype(dtype="float64")


def main() -> None:
    rows = pd.read_csv(sys.argv[1], comment="#", low_memory=False, usecols=["Model", "Scenario", "Region", "Variable", "Unit", *YEARS])
    past = "Historical Reference"
    people, output = table_of(rows=rows, variable="Population", unit="million"), table_of(rows=rows, variable="GDP|PPP", unit="billion USD_2017/yr")
    # A scenario starts where the record it was built on ends.
    for table in (people, output):
        for scenario, region in table.index:
            if pd.isna(table.loc[(scenario, region), "2025"]) and (past, region) in table.index:
                table.loc[(scenario, region), "2025"] = table.loc[(past, region), "2025"]
    known = output.dropna().index.intersection(other=people.dropna().index)
    people, output = people.loc[known], output.loc[known]
    income = output / people
    start: list[dict[str, str | list[float]]] = json.loads(s=Path("src/data/century/starts/2025.json").read_text())["countries"]
    largest = sorted(start, key=lambda country: -sum(float(age) for age in country["ages"]))[:20]
    regions = sorted({str(region) for _, region in known if str(region) != "World" and "(" not in str(region)})
    codes = {code: region for region, code in zip(regions, coco.convert(names=regions, to="ISO3", not_found=None), strict=True) if isinstance(code, str) and len(code) == 3}
    every = list(codes.values())
    print(f"{len(every)} countries, {float(people.loc['SSP2'].loc[every, '2025'].sum()):,.0f} million people in 2025")
    times: dict[str, dict[str, list[float]]] = {}
    for iso3 in ["World", *(str(country["iso3"]) for country in largest)]:
        if iso3 != "World" and iso3 not in codes:
            print("no scenario for", iso3)
            continue
        times[iso3] = {}
        for scenario in SCENARIOS:
            row = output.loc[scenario].loc[every].sum() / people.loc[scenario].loc[every].sum() if iso3 == "World" else income.loc[(scenario, codes[iso3])]
            times[iso3][scenario] = [round(float(row[year] / row["2025"]), 3) for year in YEARS[1:]]
    source = {"title": "SSP database 3.2 beta, OECD ENV-Growth 2025 and IIASA-WiC POP 2025", "publisher": "International Institute for Applied Systems Analysis", "url": "https://data.ece.iiasa.ac.at/ssp/", "date": "2025-06"}
    Path("src/data/century/ssp.json").write_text(data=json.dumps(obj={"what": "Income per person against 2025, at purchasing power parity: in 2050, in 2100.", "source": source, "times": times}, indent=1, ensure_ascii=False) + "\n")
    print(json.dumps(obj=times))


if __name__ == "__main__":
    main()
