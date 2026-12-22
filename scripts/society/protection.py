# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Reconcile the bilateral UNHCR population table with all three sets of margins."""

import csv
import hashlib
import io
from collections import defaultdict
from typing import TypedDict
from zipfile import ZipFile

from source import source, write

BASE = "https://api.unhcr.org/population/v1/population/?yearFrom=1951&yearTo=2026&download=true"
TERMS = "https://www.unhcr.org/what-we-do/data-and-publications/data-and-statistics/terms-use-datasets"
FILES = {
    "hcrAll": ("&coo_all=true&coa_all=true", "787f24e04b9d23e4dff7be4e5f4f2f4d128bfc99ee848ca504d1cc7f9ebe956c"),
    "hcrOrigins": ("&coo_all=true", "a0eb7684e605f1d773145c55a10452efc44d9f61bec5ddf7777098c44d8f26e1"),
    "hcrHosts": ("&coa_all=true", "9cd22a45d88814e3dc42416bfaf48141579df25b681c2e7cb41c55b5e21b5873"),
    "hcrTotal": ("", "96112fb8affe5a9a3426294dc4b0cb71bd62b199e3ff94cf8b22d358c0864815"),
}
NOTES = "75e3da1ad5a70a3cee81e70c7ecaaa0d13f5997029dfffbfbe2e0b7c12bdbd0f"
INDICES = [5, 6, 12, 7]
HEADINGS = [
    "Refugees under UNHCR's mandate", "Asylum-seekers",
    "Other people in need of international protection", "Returned refugees",
]
KINDS = {"REF", "ASY", "OIP", "RET"}
type Record = tuple[int, int, int, int | None, int]
type Series = dict[str, list[Record]]
type Count = tuple[int, str]


class Note(TypedDict):
    dates: list[int]
    kind: list[str]
    origin: str
    host: str
    body: str


def fetch(*, name: str, notes: bool = False) -> list[list[str]]:
    query, digest = FILES[name]
    path = source(name=name, url=BASE + query)
    # The outer ZIP includes the time it was requested. Pin its contents.
    with ZipFile(path) as file:
        raw = file.read("footnotes.csv" if notes else "population.csv")
    if hashlib.sha256(raw).hexdigest() != (NOTES if notes else digest):
        raise ValueError(f"{name} has changed. Check the release date and all margins before updating.")
    header, *rows = csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""))
    if not notes:
        assert [header[i] for i in INDICES] == HEADINGS
    return rows


def entry(*, row: list[str]) -> Record:
    return int(row[0]), int(row[5]), int(row[6]), None if row[12] == "-" else int(row[12]), int(row[7])


def margins(*, rows: list[list[str]], field: int, name: str) -> Series:
    expected: dict[Count, list[int]] = defaultdict(lambda: [0] * len(INDICES))
    for row in rows:
        key = (int(row[0]), row[field] if field else "-")
        for i, index in enumerate(INDICES):
            if row[index] != "-":
                expected[key][i] += int(row[index])
    result: Series = defaultdict(list)
    for row in fetch(name=name):
        date, place = int(row[0]), row[field] if field else "-"
        item = entry(row=row)
        assert [v or 0 for v in item[1:]] == expected.pop((date, place)), (name, date, place)
        result[place].append(item)
    assert not expected
    return result


def footnotes() -> list[Note]:
    notes: list[Note] = []
    for body, dates, origin, host, category in fetch(name="hcrAll", notes=True):
        kinds = sorted(KINDS.intersection(category.split(",")))
        if not kinds:
            continue
        years: list[int] = []
        for segment in dates.split(","):
            spans = [int(x) for x in segment.split("-")]
            years.extend(range(spans[0], spans[-1] + 1))
        notes.append(Note(dates=years, kind=kinds, origin=origin, host=host, body=body.strip()))
    return notes


def main() -> None:
    rows = fetch(name="hcrAll")
    names: dict[str, str] = {}
    pairs: dict[str, dict[str, list[Record]]] = {}
    for row in rows:
        for index in (2, 4):
            name = row[index - 1].strip()
            assert names.setdefault(row[index], name) == name
        records = pairs.setdefault(row[4], {}).setdefault(row[2], [])
        item = entry(row=row)
        assert not records or records[-1][0] < item[0]
        records.append(item)
    world = margins(rows=rows, field=0, name="hcrTotal")["-"]
    hosts = margins(rows=rows, field=4, name="hcrHosts")
    origins = margins(rows=rows, field=2, name="hcrOrigins")
    assert [r[0] for r in world] == list(range(1951, 2027))
    assert world[-2] == (2025, 28461306, 8998098, 7177473, 4362272)
    assert world[-1] == (2026, 28505014, 8577140, 7173976, 1438795)
    assert len(rows) == 145098
    notes = footnotes()
    print(len(names), "locations,", len(rows), "bilateral rows,", len(notes), "source notes")
    write(
        name="protection",
        payload={
            "credit": {
                "source": "UNHCR Refugee Population Statistics Database",
                "terms": TERMS,
                "license": "https://creativecommons.org/licenses/by/4.0/",
                "data": BASE + FILES["hcrAll"][0],
                "release": "2026-11-17",
                "adaptation": "Selected measures. Reorganised by country and period. 2026 ends on 30 June.",
            },
            "world": world,
            "names": names,
            "hosts": hosts,
            "origins": origins,
            "pairs": pairs,
            "notes": notes,
        },
    )


if __name__ == "__main__":
    main()
