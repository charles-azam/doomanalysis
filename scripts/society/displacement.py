# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/society/displacement.py

Keep the October 2026 GIDD release separate from the event archive on HDX,
published before the revision. Reconcile event rows only with that edition.
"""

import csv
import json
from collections import Counter
from datetime import datetime
from typing import TypedDict

from openpyxl import load_workbook

from source import source, write

HDX = "https://data.humdata.org/dataset/0b1c4dc1-6ae5-4e2d-8e32-2111d0e10697/resource/"
ANNUAL = HDX + "761feae0-f812-4f0f-8e38-54b5526baf85/download/idmc_internal_displacement_conflict-violence_disasters-39.xlsx"
DETAIL = HDX + "2f892d19-a7c9-4b09-be62-fd865fabb80d/download/idmc_gidd_disasters_internal_displacement_data-12.xlsx"
AGGREGATE = "https://snapshots.owid.io/84/de647c75b418d15e5eb93cbf33a152"
WDI = "https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&per_page=10000&date=2008:2025"
type Cell = int | None
type Annual = tuple[int, Cell, Cell, Cell, Cell]
type Event = tuple[int, str, str, str, str, str, int]
type Events = dict[str, dict[int, list[Event]]]


class Population(TypedDict):
    countryiso3code: str
    date: str
    value: Cell


def population() -> dict[tuple[str, int], Cell]:
    file = source(
        name="idmcPopAlt", url=WDI,
        sha="359cc69b56bbe7d10d78dcedc6093f0a6a35ed1f6f6efe8e07d0699d6a9ae21a",
    )
    records: list[Population]
    metadata, records = json.loads(file.read_text())
    assert metadata["pages"] == 1 and metadata["lastupdated"] == "2026-12-16"
    return {(r["countryiso3code"], int(r["date"])): r["value"] for r in records}


def value(*, row: dict[str, str], field: str) -> Cell:
    if row[field] == "":
        return None
    n = float(row[field])
    assert n >= 0 and n.is_integer()
    return int(n)


def annual() -> None:
    file = source(
        name="idmcAggregate", url=AGGREGATE,
        sha="7e1033ff37f569d0a5559202c58dddd877ed250295bbc710bdbc57ce6dba45a4",
    )
    denominators = population()
    rows: dict[str, list[Annual]] = {}
    names: dict[str, str] = {}
    groups: set[tuple[str, int]] = set()
    with file.open(encoding="utf-8-sig", newline="") as stream:
        for record in csv.DictReader(stream):
            code, year = record["iso3"], int(record["year"])
            assert (code, year) not in groups
            groups.add((code, year))
            names[code] = record["country_name"]
            rows.setdefault(code, []).append((
                year,
                value(row=record, field="conflict_total_displacement"),
                value(row=record, field="disaster_total_displacement"),
                value(row=record, field="conflict_new_displacement"),
                value(row=record, field="disaster_new_displacement"),
            ))
    assert len(rows) == 214 and len(groups) == 2503
    assert {year for _, year in groups} == set(range(2008, 2026))
    assert next(row for row in rows["PAK"] if row[0] == 2022)[4] == 8_168_491
    years = list(range(2008, 2026))
    populations = {code: [denominators.get((code, y)) for y in years] for code in rows}
    write(name="displacement", payload={"names": names, "rows": rows, "years": years, "populations": populations})


def archive() -> None:
    totals = source(
        name="idmcBase", url=ANNUAL,
        sha="aef0742ce517d67512e3b7e24f8d4fb9b3cd9e94f960e4940ab7b0c6e76651be",
    )
    records = source(
        name="idmcEvents", url=DETAIL,
        sha="60dd7c1ecd76f727bb987ce03e41e309191a9ac4aefadbfb6b1ae7df05f025a2",
    )
    sums: Counter[tuple[str, int]] = Counter()
    data: Events = {}
    with records.open("rb") as stream:
        book = load_workbook(filename=stream, read_only=True, data_only=True)
        for line, row in enumerate(book["1_Disaster_Displacement_data"].iter_rows(min_row=2, values_only=True), 2):
            code, _, year, title, start, _, raw, family, hazard, subtype = row[:10]
            assert isinstance(raw, int) and raw > 0 and isinstance(start, datetime)
            assert all(isinstance(s, str) for s in (code, title, family, hazard, subtype))
            sums[(code, year)] += raw
            data.setdefault(code, {}).setdefault(year, []).append((
                raw, title, start.date().isoformat(), family, hazard, subtype, line,
            ))
        book.close()
    assert sum(sums.values()) == 448_583_621 and len(sums) == 1965
    with totals.open("rb") as stream:
        book = load_workbook(filename=stream, read_only=True, data_only=True)
        for row in book["1_Displacement_data"].iter_rows(min_row=2, values_only=True):
            if len(row) <= 8 or row[8] is None:
                continue
            assert sums.pop((row[0], row[2]), 0) == row[8], row[:10]
        book.close()
    assert not sums
    write(name="hazards", payload=data)


if __name__ == "__main__":
    annual()
    archive()
