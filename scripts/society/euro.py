"""Read Eurostat JSON-stat tables by dimension codes with their observation flags."""

import json
from typing import TypedDict

from source import ATLAS, source

DISSEMINATION = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
# Reporting countries only. Do not mix country records with EU/EFTA aggregates.
EU = set("BE BG CZ DK DE EE IE EL ES FR HR IT CY LV LT LU HU MT NL AT PL PT RO SI SK FI SE".split())
EFTA = set("IS LI NO CH".split())
CANDIDATES = set("AL BA GE MD ME MK RS TR UA".split())
REPORTERS = EU | EFTA | CANDIDATES


class Labels(TypedDict):
    label: dict[str, str]
    index: dict[str, int]


class Dimension(TypedDict):
    category: Labels


class Table(TypedDict):
    id: list[str]
    size: list[int]
    label: str
    dimension: dict[str, Dimension]
    value: dict[str, int | float]
    status: dict[str, str]
    updated: str


def codes() -> dict[str, str]:
    result = {row["iso2"]: row["id"] for row in json.loads((ATLAS / "observations.json").read_text())["rows"]}
    return result | {"EL": "GRC", "UK": "GBR"}


def read(*, name: str, table: str, params: str, sha: str) -> Table:
    path = source(name=name, url=f"{DISSEMINATION}{table}?lang=en&{params}", sha=sha)
    data: Table = json.loads(path.read_text())
    assert data["id"][0] == "freq" and data["id"][-2:] == ["geo", "time"]
    for key, width in zip(data["id"], data["size"], strict=True):
        labels = data["dimension"][key]["category"]
        assert sorted(labels["index"].values()) == list(range(width))
    return data


def observe(*, data: Table, selection: dict[str, str]) -> tuple[int | float, str] | None:
    key = 0
    for field, width in zip(data["id"], data["size"], strict=True):
        if width == 1 and field not in selection:
            continue
        indices = data["dimension"][field]["category"]["index"]
        code = indices.get(selection[field])
        if code is None:
            return None
        key = key * width + code
    position = str(key)
    flags = data.get("status", {}).get(position, "")
    value = data["value"].get(position)
    # Omit suppressed observations even if a numeric value is present.
    if "N" in flags or "c" in flags or value is None:
        return None
    return value, flags
