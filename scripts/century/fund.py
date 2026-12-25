# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5"]
# ///
"""What the International Monetary Fund's forecasts for six years were worth.

uv run scripts/century/fund.py --raw <raw> --panel <panel.csv> --out src/data/century/fund.json

Each October the Fund forecasts the output of every country for that year and the five after it. The forecasts of 2008 to 2020 (but for 2011, which the copy lacks) come from DBnomics, a public
copy of the Fund's World Economic Outlook databases: <raw>/weo-past/<year>-10.json, from https://api.db.nomics.world/v22/series/IMF/WEO:<year>-10 with the subject NGDP_RPCH.
What came is the Fund's own series of October 2026. Growth of people as it came is taken off both. The line gives the smallest typical miss, as the engine's middle is meant to: what came = base + slope x forecast.
The ten largest economies of the year before a forecast have a line of their own. They make six tenths of the world's output and came closer to what was said of them than the others: one line for all would tell the
middle country right and the world too slow. `world` holds, by forecast, the growth of the world's income per person as the Fund had it, as the lines have it and as it came, over the countries forecast.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

# The current year and the five after it, as 2026 to 2031 are in the forecast of October 2026.
YEARS = 6
CODES = {"UVK": "XKX", "KOS": "XKX", "WBG": "PSE"}
# How many economies count as the largest. Judged: five and fifteen leave the world as close.
LARGEST = 10


def cases(*, raw: Path, people: pd.DataFrame, incomes: pd.DataFrame) -> pd.DataFrame:
    """One row for each country and forecast: growth of output per person a year, in points, as forecast and as it came, with its people before and after and its income before."""
    came: dict[str, dict[str, float]] = json.loads((raw / "imf-NGDP_RPCH" / "i.json").read_text())["values"]["NGDP_RPCH"]
    rows: list[dict[str, object]] = []
    for file in sorted((raw / "weo-past").glob(pattern="*-10.json")):
        made = int(file.stem[:4])
        for series in json.loads(file.read_text())["series"]["docs"]:
            code = series["dimensions"]["weo-country"]
            iso3 = CODES.get(code, code)
            said = dict(zip(series["period"], series["value"], strict=True))
            years = [str(year) for year in range(made, made + YEARS)]
            if iso3 not in people.index or any(not isinstance(said.get(year), int | float) or year not in came.get(iso3, {}) for year in years):
                continue
            more = 100 * float(np.log(people.loc[iso3, made + YEARS - 1] / people.loc[iso3, made - 1])) / YEARS
            forecast, truth = (100 * np.log1p(np.array(object=values, dtype=float) / 100) - more for values in ([said[year] for year in years], [came[iso3][year] for year in years]))
            rows.append({"iso3": iso3, "made": made, "forecast": float(forecast.mean()), "pace": float(np.median(forecast)), "came": float(truth.mean()), "people": float(people.loc[iso3, made - 1]), "later": float(people.loc[iso3, made + YEARS - 1]), "income": float(incomes.loc[iso3, made - 1])})
    seen = pd.DataFrame(data=rows)
    return seen.assign(large=(seen["people"] * seen["income"]).groupby(seen["made"]).rank(ascending=False) <= LARGEST)


def line(*, forecast: pd.Series, came: pd.Series) -> tuple[float, float]:
    """The base and slope with the smallest typical miss."""
    slopes = np.arange(start=0, stop=1.2005, step=0.005)
    bases = [float((came - slope * forecast).median()) for slope in slopes]
    best = int(np.argmin([float((came - base - slope * forecast).abs().mean()) for slope, base in zip(slopes, bases, strict=True)]))
    return bases[best], float(slopes[best])


def discounted(*, seen: pd.DataFrame) -> tuple[pd.Series, dict[bool, tuple[float, float]]]:
    """What each forecast was worth, by the line of the largest economies or the line of the others, and the two lines."""
    lines = {large: line(forecast=rows["forecast"], came=rows["came"]) for large, rows in ((bool(large), rows) for large, rows in seen.groupby("large"))}
    return seen["large"].map({large: base for large, (base, _) in lines.items()}) + seen["large"].map({large: slope for large, (_, slope) in lines.items()}) * seen["forecast"], lines


def world(*, seen: pd.DataFrame, grown: str) -> float:
    """The growth of the income per person of all countries together, points a year, where each grows by the column `grown`."""
    before, after = ((seen["income"] * seen["people"]).sum() / seen["people"].sum(), (seen["income"] * np.exp(YEARS * seen[grown] / 100) * seen["later"]).sum() / seen["later"].sum())
    return 100 / YEARS * float(np.log(after / before))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("--raw", "--panel", "--out"):
        parser.add_argument(name, type=Path, required=True)
    options = parser.parse_args()
    panel = pd.read_csv(options.panel, usecols=["iso3", "year", "pop", "gdp"])
    people, incomes = (panel.pivot(index="iso3", columns="year", values=name) for name in ("pop", "gdp"))
    seen = cases(raw=options.raw, people=people, incomes=incomes)
    worth, lines = discounted(seen=seen)
    seen = seen.assign(worth=worth)
    missed = seen["came"] - seen["worth"]
    # Countries drawn again with replacement, all forecasts of one together.
    luck, groups = np.random.default_rng(seed=1), {str(iso3): rows for iso3, rows in seen.groupby("iso3")}
    again = [discounted(seen=pd.concat(objs=[groups[iso3] for iso3 in luck.choice(a=list(groups), size=len(groups))], ignore_index=True))[1] for _ in range(200)]
    told = {large: {"base": round(lines[large][0], 3), "slope": round(lines[large][1], 3), "slopes": [round(float(value), 2) for value in np.quantile(a=[drawn[large][1] for drawn in again], q=[0.05, 0.95])]} for large in (False, True)}
    kept = {
        "years": YEARS, "made": sorted({int(year) for year in seen["made"]}), "cases": len(seen), "countries": int(seen["iso3"].nunique()), **told[False], "largest": {"count": LARGEST, **told[True]},
        "forecast": round(float(seen["forecast"].median()), 2), "came": round(float(seen["came"].median()), 2),
        "missed": [round(float(value), 2) for value in missed.quantile(q=[0.1, 0.9])],
        "world": {str(made): {"forecast": round(world(seen=rows, grown="forecast"), 2), "worth": round(world(seen=rows, grown="worth"), 2), "came": round(world(seen=rows, grown="came"), 2), "middle": round(float((rows["came"] - rows["worth"]).median()), 2)} for made, rows in seen.groupby("made")},
    }
    base, slope = line(forecast=seen["forecast"], came=seen["came"])
    alone = seen.assign(one=base + slope * seen["forecast"])
    for made, rows in alone.groupby("made"):
        kept["world"][str(made)]["alone"] = round(world(seen=rows, grown="one"), 2)
    options.out.write_text(data=json.dumps(obj=kept, separators=(",", ":")) + "\n")
    print(kept)
    print("one line for all:", round(base, 3), round(slope, 3), "leaves the world short by", {int(made): round(world(seen=rows, grown="came") - world(seen=rows, grown="one"), 2) for made, rows in alone.groupby("made")})
    print("two lines:", {int(made): round(world(seen=rows, grown="came") - world(seen=rows, grown="worth"), 2) for made, rows in seen.groupby("made")})
    print("the middle year of the six in place of their mean:", [round(value, 3) for value in line(forecast=seen["pace"], came=seen["came"])])


if __name__ == "__main__":
    main()
