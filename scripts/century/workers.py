# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5"]
# ///
"""Where the workers of the six Gulf states come from, and how many of them go home in a year, for each start of the engine.

uv run scripts/century/workers.py --raw <raw> --migrants src/data/atlas/society/migration.json.gz --out src/data/century/workers.json

Immigrants by country of origin are the United Nations' counts of 1990 to 2024. A start takes the last count made by then, and 1980, which has none, the first.
Origins the engine does not hold, the six themselves and those under one immigrant in 200 are left out, and the others add up to one.
How many go home is read off the United Nations' projection of 2024: how much faster an age shrinks there from 2025 to 2060 than its deaths tell, on average for those aged 35 to 69. No count of returns by age was found for earlier years, so every start takes these.
"""

import argparse
import gzip
import json
from pathlib import Path

import numpy as np
import pandas as pd

GULF = ("ARE", "BHR", "KWT", "OMN", "QAT", "SAU")
FEW = 0.005


def shares(*, origins: dict[str, list[float | None]], at: int, places: set[str]) -> dict[str, float]:
    """The share of each origin among the immigrants of one country at one count."""
    kept = {origin: counts[at] or 0.0 for origin, counts in origins.items() if origin in places and origin not in GULF}
    total = sum(kept.values())
    many = {origin: count for origin, count in kept.items() if count >= FEW * total}
    return {origin: round(count / sum(many.values()), 4) for origin, count in sorted(many.items(), key=lambda entry: -entry[1])}


def going_home(*, raw: Path) -> dict[str, float]:
    ages = pd.read_csv(raw / "wppage" / "w.csv.gz", low_memory=False, encoding="utf-8-sig", usecols=["ISO3_code", "Time", "AgeGrpStart", "PopTotal"])
    counts = ages[ages["ISO3_code"].isin(GULF)].pivot_table(index=["ISO3_code", "Time"], columns="AgeGrpStart", values="PopTotal")
    lives = pd.read_csv(raw / "wpplife" / "w.csv.gz", low_memory=False, encoding="utf-8-sig", usecols=["ISO3_code", "Time", "Sex", "AgeGrpStart", "mx"])
    lives = lives[(lives["Sex"] == "Total") & lives["ISO3_code"].isin(GULF)]
    risks = lives.assign(group=lives["AgeGrpStart"] // 5 * 5).groupby(["ISO3_code", "Time", "group"])["mx"].mean().unstack()
    return {
        host: round(float(np.mean([
            -np.log(counts.loc[(host, year + 5), age + 5] / counts.loc[(host, year), age]) / 5 - (risks.loc[(host, year), age] + risks.loc[(host, year), age + 5]) / 2
            for year in range(2025, 2060, 5) for age in range(35, 70, 5)
        ])), 4)
        for host in GULF
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw", type=Path, required=True)
    parser.add_argument("--migrants", type=Path, required=True)
    parser.add_argument("--starts", type=Path, default=Path("src/data/century/starts"))
    parser.add_argument("--out", type=Path, required=True)
    options = parser.parse_args()
    table = json.loads(gzip.decompress(data=options.migrants.read_bytes()))
    counted: list[int] = table["years"]
    home = going_home(raw=options.raw)
    out: dict[str, dict[str, int | dict[str, float] | dict[str, dict[str, float]]]] = {}
    for file in sorted(options.starts.glob("*.json")):
        start = int(file.stem)
        places = {country["iso3"] for country in json.loads(file.read_text())["countries"]}
        at = max((place for place, year in enumerate(counted) if year <= start), default=0)
        out[file.stem] = {"counted": counted[at], "origins": {host: shares(origins=table["origins"][host], at=at, places=places) for host in GULF}, "home": home}
    options.out.write_text(data=json.dumps(obj=out, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
