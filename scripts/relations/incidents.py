# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""uv run scripts/relations/incidents.py · annual UCDP event IDs, dates and death estimates.

Run conflict.py first. Keep GED's date bounds and aggregation flags, stop at
first-level regions and reuse the country × year party and region dictionaries.
No place descriptions, coordinates, individuals or article contents are copied.
"""
import gzip
import hashlib
import json
from collections import Counter, defaultdict
from datetime import date
from typing import NamedTuple, TypedDict, cast

from common import COUNTRIES, OUT, download, rows, save
from places import event_place

SOURCE = "https://ucdp.uu.se/downloads/ged/ged261-csv.zip"
SHA256 = "8c941d84954e555ee2e54f40fa04d9203bf1e2f962203d0a9930966c4947c667"
type Pair = tuple[int, int, int, int, str, str, int, int, int, int, int]


class Annual(TypedDict):
    actors: list[Pair]
    regions: list[tuple[str, int]]


class Record(NamedTuple):
    identifier: int
    start: int
    end: int
    precision: int
    clarity: int
    dyad: int
    region: int
    first: int
    second: int
    civil: int
    unknown: int
    low: int
    high: int


def day(*, raw: str, year: int) -> int:
    stamp = date.fromisoformat(raw[:10])
    assert stamp.year == year
    return stamp.month * 100 + stamp.day


def main() -> None:
    source = download(name="ged.zip", url=SOURCE)
    assert hashlib.sha256(source.read_bytes()).hexdigest() == SHA256
    archive = gzip.decompress((OUT / "events.json.gz").read_bytes())
    summary = cast(dict[str, dict[str, Annual]], json.loads(archive))
    pairs: dict[tuple[str, int, int], Pair] = {}
    regions: dict[tuple[str, int, str], int] = {}
    for country, by_year in summary.items():
        for year_key, entry in by_year.items():
            year = int(year_key)
            for pair in entry["actors"]:
                key = (country, year, pair[1])
                assert key not in pairs
                pairs[key] = pair
            for index, (region, _) in enumerate(entry["regions"]):
                regions[country, year, region] = index

    files: defaultdict[str, defaultdict[int, list[Record]]] = defaultdict(lambda: defaultdict(list))
    excluded: Counter[str] = Counter()
    coverage: Counter[str] = Counter()
    seen: set[int] = set()
    for r in rows(path=source):
        identifier, year, code = int(r["id"]), int(r["year"]), int(r["country_id"])
        assert identifier not in seen
        seen.add(identifier)
        region = r["adm_1"].strip()
        country = event_place(code=code, year=year, region=region)
        if country not in COUNTRIES:
            excluded[country or "GW666 unassigned"] += 1
            continue
        dyad = int(r["dyad_new_id"])
        pair = pairs[country, year, dyad]
        assert list(pair[:6]) == [int(r["type_of_violence"]), dyad, int(r["side_a_new_id"]),
                                  int(r["side_b_new_id"]), r["side_a"].strip(), r["side_b"].strip()]
        row = Record(
            identifier=identifier,
            start=day(raw=r["date_start"], year=year),
            end=day(raw=r["date_end"], year=year),
            precision=int(r["date_prec"]),
            clarity=int(r["event_clarity"]),
            dyad=dyad,
            region=regions[country, year, region or "District unassigned"],
            first=int(r["deaths_a"]),
            second=int(r["deaths_b"]),
            civil=int(r["deaths_civilians"]),
            unknown=int(r["deaths_unknown"]),
            low=int(r["low"]),
            high=int(r["high"]),
        )
        assert row.start <= row.end and (row.precision == 1) == (row.start == row.end)
        assert row.precision in range(1, 6) and row.clarity in (1, 2)
        assert row.first + row.second + row.civil + row.unknown == int(r["best"])
        files[f"{country}-{year // 5 * 5}"][year].append(row)
        coverage[country] += 1

    assert len(seen) == 417968 and coverage["LBN"] == 2598
    for series in files.values():
        for observations in series.values():
            observations.sort(key=lambda r: (r.start, r.end, r.identifier))
    count = sum(len(contents) for contents in files.values())
    assert count == sum(len(by_year) for by_year in summary.values())
    print(f"{coverage.total():,} mapped records · {len(coverage)} places · {count} place-years · {len(files)} files")
    print(f"Outside the current map: {excluded}")
    save(name="incidents", data=files)


if __name__ == "__main__":
    main()
