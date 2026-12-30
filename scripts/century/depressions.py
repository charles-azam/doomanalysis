# /// script
# requires-python = ">=3.13"
# dependencies = ["pandas==2.3.3", "numpy==2.3.5"]
# ///
"""What a sudden loss of work did to democracies: 23 of them in the depression of the 1930s, and 106 since 1991.

uv run scripts/century/depressions.py

A democracy scores 0.35 or more in the first year. It falls when its score is lower by 0.12 or more in one of the next ten years, as in the engine.
Falls to a foreign army are not counted: the 1930s are read up to 1937. The rules are in research/century/agi.md.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
from numpy.typing import NDArray

DEMOCRACY = 0.35
FALLEN = 0.12
type Floats = NDArray[np.float64]


def interwar(*, data: Path) -> pd.DataFrame:
    """The rise of unemployment in the whole economy lies between the industrial figure and Maddison's (Eichengreen and Hatton, p. 10): halfway here."""
    places = json.loads(data.read_text())["interwar"]["places"]
    pairs = [entry["average"] for entry in places.values() if entry["average"] and entry["average"][1]]
    usual = float(np.mean([wide / industry for industry, wide in pairs]))
    rows = []
    for iso3, entry in places.items():
        rise = None
        if entry["industry"]:
            industry, wide = entry["average"]
            ratio = (1 + (wide / industry if wide else usual)) / 2
            rise = ratio * (max(entry["industry"][1:5]) - entry["industry"][0]) / 100
        scores = [score for score in entry["libdem"][1:9] if score is not None]
        rows.append({"iso3": iso3, "start": 1929, "score": entry["libdem"][0], "income": entry["income"], "rise": rise, "drop": max(0.0, -entry["fall"]) if entry["fall"] is not None else None, "fell": float(min(scores) <= entry["libdem"][0] - FALLEN)})
    return pd.DataFrame(data=rows)


def modern(*, data: Path, history: Path) -> pd.DataFrame:
    source, record = json.loads(data.read_text())["modern"], json.loads(history.read_text())
    first = int(record["from"])
    rows = []
    for iso3, rises in source["rise"].items():
        if iso3 not in record["countries"]:
            continue
        score, gdp = record["countries"][iso3]["libdem"], record["countries"][iso3]["gdp"]
        for start, rise in zip(source["starts"], rises, strict=True):
            at = start - first
            if rise is None or score[at] is None or score[at] < DEMOCRACY or gdp[at] is None:
                continue
            later = [value for value in score[at + 1 : at + 11] if value is not None]
            worst = min([value for value in gdp[at : at + 5] if value is not None])
            rows.append({"iso3": iso3, "start": start, "score": score[at], "income": gdp[at], "rise": rise / 100, "drop": float(np.log(gdp[at] / worst)), "fell": float(min(later) <= score[at] - FALLEN)})
    return pd.DataFrame(data=rows)


def logit(*, x: Floats, y: Floats, groups: list[str]) -> tuple[Floats, Floats]:
    """Firth's logistic regression, which stays finite where events are few, and errors by country."""
    beta = np.zeros(shape=x.shape[1])
    for _ in range(200):
        p = 1 / (1 + np.exp(-x @ beta))
        weights = p * (1 - p)
        inverse = np.linalg.inv(x.T @ (x * weights[:, None]))
        leverage = np.einsum("ij,jk,ik->i", x, inverse, x) * weights
        step = inverse @ (x.T @ (y - p + leverage * (0.5 - p)))
        beta = beta + np.clip(step, -1, 1)
        if float(np.abs(step).max()) < 1e-9:
            break
    p = 1 / (1 + np.exp(-x @ beta))
    inverse = np.linalg.inv(x.T @ (x * (p * (1 - p))[:, None]))
    scores = pd.DataFrame(data=x * (y - p)[:, None]).groupby(by=groups).sum().to_numpy()
    clusters = len(scores)
    return beta, np.sqrt(np.diag(inverse @ (scores.T @ scores) @ inverse) * clusters / (clusters - 1))


def fitted(*, rows: pd.DataFrame, name: str, of: str, beside: tuple[str, ...] = ()) -> dict[str, float]:
    """The logarithm of the odds that ten points more of `of` go with, at equal score, income and era, and at equal `beside`."""
    kept = rows.dropna(subset=[of, "income", *beside])
    eras = [(kept["start"] == start).astype(float) for start in sorted(kept["start"].unique())]
    columns = [kept[of] * 10, (kept["score"] - 0.6) * 10, np.log(kept["income"] / 10_000), *[kept[other] * 10 for other in beside], *eras]
    beta, error = logit(x=np.column_stack(columns).astype(np.float64), y=kept["fell"].to_numpy(dtype=np.float64), groups=kept["iso3"].tolist())
    low, high = beta[0] - 1.96 * error[0], beta[0] + 1.96 * error[0]
    print(f"{name:58s} {len(kept):4d} starts, {int(kept['fell'].sum()):3d} falls: odds x{np.exp(beta[0]):.2f} for ten points ({np.exp(low):.2f} to {np.exp(high):.2f}); score {beta[1]:+.2f}, income {beta[2]:+.2f}")
    return {"starts": len(kept), "falls": int(kept["fell"].sum()), "odds": round(float(beta[0]), 3), "error": round(float(error[0]), 3)}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=Path("src/data/century/depressions.json"))
    parser.add_argument("--history", type=Path, default=Path("src/data/century/history.json"))
    options = parser.parse_args()
    then, now = interwar(data=options.data), modern(data=options.data, history=options.history)
    everyone = pd.concat(objs=[then, now], ignore_index=True)
    print(then.round(3).to_string(index=False))
    for label, rows in (("the 1930s", then), ("since 1991", now), ("since 1991, over $25,000 a person", now[now["income"] > 25_000])):
        for bottom, top in ((0.0, 0.02), (0.02, 0.05), (0.05, 1.0)):
            part = rows[(rows["rise"] >= bottom) & (rows["rise"] < top)]
            print(f"{label}, unemployment up by {100 * bottom:.0f} to {100 * top:.0f} points: {int(part['fell'].sum())} of {len(part)} fell")
    fitted(rows=everyone, name="unemployment", of="rise")
    chosen = fitted(rows=everyone, name="unemployment, at equal fall of output", of="rise", beside=("drop",))
    fitted(rows=now, name="the same, since 1991", of="rise", beside=("drop",))
    fitted(rows=everyone[(everyone["start"] == 1929) | (everyone["income"] > 25_000)], name="the same, the 1930s and the rich", of="rise", beside=("drop",))
    fitted(rows=everyone, name="output", of="drop")
    fitted(rows=then, name="output, the 1930s, 19 countries", of="drop")
    alone = [fitted(rows=everyone[everyone["iso3"] != iso3], name=f"without {iso3}", of="rise", beside=("drop",))["odds"] for iso3 in ("DEU", "USA", "BLR", "VEN", "GRC", "ESP")]
    print("one country less:", min(alone), "to", max(alone))
    largest = float(everyone["rise"].max())
    text = json.loads(options.data.read_text())
    options.data.write_text(f"{json.dumps({**text, 'falls': {**chosen, 'largest': round(largest, 3)}}, ensure_ascii=False)}\n")


if __name__ == "__main__":
    main()
