# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy"]
# ///
"""European forest accounts. Keep nominal flows, stock changes and flags distinct."""

from hashlib import sha256
from itertools import product
import json
from typing import TypedDict, cast

from source import DATA, fetch, publish


class Category(TypedDict):
    index: dict[str, int]


class Dimension(TypedDict):
    category: Category


class Table(TypedDict):
    dimension: dict[str, Dimension]
    id: list[str]
    size: list[int]
    status: dict[str, str]
    value: dict[str, float]
    updated: str


BASE = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
ARCHIVES = {
    "Vol": (
        "for_vol_efa",
        "THS_M3",
        "d99bcf10242f081836d3ccf91c6ec5258227da6417afb8d25437012d90dd9eff",
    ),
    "Area": (
        "for_area_efa",
        "THS_HA",
        "c3d24f4109804e73eeff713e0a00011982c217f69de199cb38ddf971e04dd40f",
    ),
}
TIMBER = ("STK_OP", "NAI", "RMOV", "LOSS", "RCLAS", "BAL", "STK_CL")
CLASSES = ("FAWS", "FOR", "FNAWS")
STATUS = ("", "e", "b", "ep", "p", "d", "i")
type Observation = tuple[float, str]
type Records = dict[str, dict[int, dict[str, dict[str, Observation]]]]


def load(*, tables: Records, iso3: dict[str, str], label: str) -> None:
    name, unit, expected = ARCHIVES[label]
    source = fetch(name="forest" + label + ".json", url=BASE + name + "?lang=EN")
    raw = source.read_bytes()
    data = cast(Table, json.loads(raw))
    assert data["id"] == ["freq", "stk_flow", "indic_fo", "unit", "geo", "time"]
    assert sha256(raw).hexdigest() == expected, (
        "Eurostat release changed. Check revisions before refreshing."
    )
    assert data["updated"].startswith("2026-12-17")
    keys = [data["dimension"][key]["category"]["index"] for key in data["id"]]
    assert set(keys[4]) - set(iso3) == {"EU27_2020"}
    measures = TIMBER if label == "Vol" else ("STK_CL",)
    for code, year, scope, field in product(keys[4], keys[5], CLASSES, measures):
        if code == "EU27_2020":
            continue
        coords = ("A", field, scope, unit, code, year)
        index = 0
        for axis, key, width in zip(keys, coords, data["size"], strict=True):
            index = index * width + axis[key]
        value = data["value"].get(str(index))
        if value is None:
            continue
        flag = data["status"].get(str(index), "")
        assert flag in STATUS and (field in ("BAL", "RCLAS") or value >= 0)
        dest = (
            tables.setdefault(iso3[code], {})
            .setdefault(int(year), {})
            .setdefault(scope, {})
        )
        key = "AREA" if label == "Area" else field
        assert key not in dest
        dest[key] = (value, flag)


def main() -> None:
    codes = {
        r["iso2"]: r["id"]
        for r in json.loads((DATA.parent / "observations.json").read_text())["rows"]
    }
    codes["EL"] = codes["GR"]
    tables: Records = {}
    for name in ARCHIVES:
        load(tables=tables, iso3=codes, label=name)
    pairs = 0
    complete = 0
    areas: list[tuple[str, int]] = []
    for country, years in tables.items():
        for year, row in years.items():
            for record in row.values():
                if "NAI" in record and "RMOV" in record:
                    pairs += 1
                if all(k in record for k in TIMBER):
                    start, gain, out, loss, reclass, balance, end = [
                        record[k][0] for k in TIMBER
                    ]
                    assert (
                        abs(start + gain - out - loss + reclass + balance - end) < 0.021
                    )
                    complete += 1
            if all("AREA" in row.get(scope, {}) for scope in CLASSES):
                supply, total, other = (row[scope]["AREA"][0] for scope in CLASSES)
                assert supply <= total
                if abs(total - supply - other) > 0.02:
                    areas.append((country, year))
    assert (pairs, complete) == (1190, 585)
    assert sorted(areas) == [("IRL", 2017), ("MLT", 2024), ("SVK", 2015)]
    # Retain original area totals, including the three discrepancies.
    lookup = {codes[k]: k for k in codes if k != "GR" and codes[k] in tables}
    publish(path="timber.json", data={"codes": lookup, "rows": tables})
    print(
        "Places",
        len(tables),
        "years",
        sum(len(t) for t in tables.values()),
        "paired",
        pairs,
        "complete",
        complete,
    )


if __name__ == "__main__":
    main()
