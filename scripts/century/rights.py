# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5", "country_converter==1.3.2"]
# ///
"""Writes the law and the liberties of each country today, and how both moved with democracy and war.

uv run scripts/century/rights.py --raw <raw> --surveys <raw>/safe2/s.json --panel <panel.csv> --out src/data/century/rights.json

The raw folder holds rule/d.csv, women/d.csv and rights/d.csv, three indices of V-Dem 16 through Our World in Data (research/century/data.md).
`unasked` names the countries where neither a survey nor a count of murders of the last ten years says how safe people are: their life score leaves safety out.
`before` names those whose survey is older than the war of today: they said how safe they felt in peace.
"""

import argparse
import json
from pathlib import Path

import country_converter as coco
import numpy as np
import pandas as pd
from numpy.typing import NDArray

YEAR = 2025
COLUMNS = {"rule": "rule_of_law_vdem__estimate_best", "women": "wom_civ_libs_vdem__estimate_best", "rights": "civ_libs_vdem__estimate_best"}
# Places that V-Dem scores under a name of its own. Three in five Palestinians live in the West Bank, as in panel.py.
NAMED = {"Kosovo": "XKX"}
PALESTINE = {"Palestine/West Bank": 0.6, "Palestine/Gaza": 0.4}


def index_of(*, raw: Path, name: str) -> pd.Series:
    table = pd.read_csv(raw / name / "d.csv", low_memory=False)
    column = COLUMNS[name]
    parts = [table[table["entity"] == place].set_index("year")[column] * weight for place, weight in PALESTINE.items()]
    shared = sum(parts[1:], start=parts[0]).dropna()
    palestine = pd.DataFrame(data={"iso3": "PSE", "year": shared.index, column: shared.to_numpy()})
    table["iso3"] = table["entity"].map(NAMED).fillna(value=table["code"])
    whole = pd.concat(objs=[table[["iso3", "year", column]].dropna(), palestine])
    return whole.drop_duplicates(subset=["iso3", "year"]).set_index(["iso3", "year"])[column]


def asked_before(*, surveys: Path, panel: pd.DataFrame, numbers: dict[int, str]) -> list[str]:
    """Countries at war whose latest survey (UN indicator 16.1.4) was taken before the war, or in the year it broke out."""
    answer = json.loads(surveys.read_text())
    latest: dict[str, int] = {}
    for row in answer["data"]:
        iso3 = numbers.get(int(row["geoAreaCode"]))
        if iso3 and row["dimensions"].get("Sex", "BOTHSEX") == "BOTHSEX" and str(row["value"]).replace(".", "", 1).isdigit():
            latest[iso3] = max(latest.get(iso3, 0), int(float(row["timePeriodStart"])))
    before: list[str] = []
    for iso3, asked in latest.items():
        level = panel.loc[iso3, "civil"].dropna()
        if level.get(key=YEAR, default=0) < 2:
            continue
        calmer = level[level < 2]
        broke = int(calmer.index.max()) + 1 if len(calmer) else int(level.index.min())
        if asked <= broke:
            before.append(iso3)
    return sorted(before)


def slopes(*, panel: pd.DataFrame, part: str) -> dict[str, float]:
    """The change of a part over ten years by the change of democracy and by a war that came or went. Errors by country."""
    rows = panel.reset_index()[["iso3", "year", part, "libdem", "civil"]]
    rows = rows[rows["year"].between(1975, YEAR)]
    later = rows.assign(year=rows["year"] - 10)
    pairs = rows.merge(right=later, on=["iso3", "year"], suffixes=("", "Later")).dropna()
    pairs = pairs[(pairs["year"] - 1975) % 10 == 0]
    war = (pairs["civilLater"] > 0).astype(float) - (pairs["civil"] > 0).astype(float)
    inputs: NDArray[np.float64] = np.column_stack(tup=[np.ones(len(pairs)), pairs["libdemLater"] - pairs["libdem"], war])
    change: NDArray[np.float64] = (pairs[f"{part}Later"] - pairs[part]).to_numpy(dtype=float)
    beta = np.linalg.lstsq(a=inputs, b=change, rcond=None)[0]
    left, places = change - inputs @ beta, pairs["iso3"].to_numpy()
    inverse = np.linalg.inv(a=inputs.T @ inputs)
    sums = [inputs[places == place].T @ left[places == place] for place in np.unique(places)]
    errors = np.sqrt(np.diag(inverse @ sum(np.outer(a=value, b=value) for value in sums) @ inverse))
    return {"decades": len(pairs), "democracy": round(float(beta[1]), 3), "democracyError": round(float(errors[1]), 3), "war": round(float(beta[2]), 3), "warError": round(float(errors[2]), 3), "left": round(float(left.std()), 3)}


def main() -> None:
    parser = argparse.ArgumentParser()
    for name in ("raw", "surveys", "panel", "out"):
        parser.add_argument(f"--{name}", type=Path, required=True)
    options = parser.parse_args()
    panel = pd.read_csv(options.panel, low_memory=False).set_index(["iso3", "year"]).sort_index()
    for name in COLUMNS:
        panel[name] = index_of(raw=options.raw, name=name)
    panel["law"], panel["liberty"] = panel["rule"], (panel["women"] + panel["rights"]) / 2
    start = json.loads((options.out.parent / "starts" / f"{YEAR}.json").read_text())
    today = {str(entry["iso3"]): float(entry["libdem"]) for entry in start["countries"]}
    scored = panel.xs(key=YEAR, level="year")
    # Where V-Dem scores nothing, the line through all other countries reads the part off the democracy that the start file gives the place.
    lines = {part: np.polyfit(x=known["libdem"], y=known[part], deg=1) for part in ("law", "liberty") if (known := scored[["libdem", part]].dropna()) is not None}
    missing = [iso3 for iso3 in today if iso3 not in scored.index or pd.isna(scored.loc[iso3, "law"]) or pd.isna(scored.loc[iso3, "liberty"])]
    places = {iso3: {part: round(float(np.clip(np.polyval(p=lines[part], x=libdem), 0, 1)) if iso3 in missing else float(scored.loc[iso3, part]), 3) for part in ("law", "liberty")} for iso3, libdem in today.items()}
    asked = {str(entry["iso3"]) for entry in start["countries"] if entry.get("feelSafe") is not None}
    unasked = sorted({place for fill in start["filled"] if fill["what"] == "homicide" for place in fill["places"] if place not in asked and fill["how"].startswith(("the middle", "last measured"))})
    numbers = dict(zip(coco.convert(names=list(today), to="ISOnumeric"), today, strict=True))
    before = asked_before(surveys=options.surveys, panel=panel, numbers=numbers)
    source = {"title": "V-Dem Country-Year Dataset v16: rule of law, women’s civil liberties, civil liberties", "publisher": "Varieties of Democracy Project, processed by Our World in Data", "url": "https://ourworldindata.org/grapher/women-civil-liberties-index", "licence": "CC BY-SA 4.0", "read": "2026-12-27"}
    result = {"source": source, "year": YEAR, "moves": {part: slopes(panel=panel, part=part) for part in ("law", "liberty")}, "fromDemocracy": missing, "unasked": unasked, "before": before, "places": places}
    options.out.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(result["moves"], missing, len(unasked), before, {iso3: places[iso3] for iso3 in ("LBY", "DZA", "MAR", "ESP", "PSE", "XKX", "PRI", "BRN")})


if __name__ == "__main__":
    main()
