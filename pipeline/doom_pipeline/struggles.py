# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["pyreadr==0.5.9", "polars==2.2.0"]
# ///
"""UCDP 26.1 location × year × pair. See research/v1/struggles.md."""

import argparse
from collections import defaultdict
from collections.abc import Iterator
import csv
from dataclasses import dataclass
import hashlib
import io
import json
from pathlib import Path
import urllib.request
from zipfile import ZipFile

from conflict import ATLAS, FIRST, GW, SOURCES as CONFLICT_INPUTS

SOURCES = {
    "events": (
        "https://ucdp.uu.se/downloads/ged/ged261-csv.zip",
        "8c941d84954e555ee2e54f40fa04d9203bf1e2f962203d0a9930966c4947c667",
    ),
    "dyads": (
        "https://ucdp.uu.se/downloads/dyadic/ucdp-dyadic-261-csv.zip",
        "1f89ca62c82819ecfcd8dd483826bc6760530118ddc63a191a9d4252a2174557",
    ),
    "actors": (
        "https://ucdp.uu.se/downloads/actor/ucdp-actor-261-csv.zip",
        "4721c9cb1619494094fe762a0a9ddf24b3d95c88de0abc14f69deb776c3a6c75",
    ),
    "groups": CONFLICT_INPUTS["groups"],
    "violence": CONFLICT_INPUTS["violence"],
}
# Five reviewed aggregate ranges in which the sum of high falls below the sum of best.
INCONSISTENT = {
    ("530", 2000, 865): (48207, 48207, 48087),
    ("531", 1998, 865): (10, 792, 10),
    ("371", 2022, 833): (154, 154, 153),
    ("365", 2024, 14117): (8337, 10358, 7626),
    ("365", 2025, 14117): (3604, 4418, 3575),
}
type Row = dict[str, str]
type Index = tuple[str, int, int]
type Annual = tuple[int, int, str, int, int | None, int | None, int, int | None]


def read(*, directory: Path, key: str) -> Iterator[Row]:
    url, digest = SOURCES[key]
    file = directory / url.split("/")[-1]
    if not file.exists():
        with urllib.request.urlopen(url=url, timeout=180) as stream:
            raw = stream.read()
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError(f"Check revised input {url}")
        file.write_bytes(raw)
    if hashlib.sha256(file.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Check cached input {file}")
    with ZipFile(file=file) as archive:
        (name,) = archive.namelist()
        encoding = "cp1252" if key == "actors" else "utf-8-sig"
        with io.TextIOWrapper(buffer=archive.open(name=name), encoding=encoding) as data:
            yield from csv.DictReader(f=data)


def full_name(*, name: str, actor: Row) -> str:
    """Only expand a GED label matched to that actor and a single English name."""
    if name == actor.get("NameOrig", "").strip():
        english = actor["NameOrigFullEng"].strip()
    else:
        labels = actor.get("NewName", "").split(", ")
        names = actor.get("NewNameFullEng", "").split(", ")
        if len(labels) != len(names) or labels.count(name) != 1:
            return ""
        english = names[labels.index(name)].strip()
    return "" if "?" in english or english.lower() in {name.lower(), "", "n/a", "na"} else english


@dataclass
class Count:
    best: int = 0
    low: int = 0
    high: int = 0
    events: int = 0

    def add(self, *, event: Row) -> None:
        self.best += int(event["best"])
        self.low += int(event["low"])
        self.high += int(event["high"])
        self.events += 1


def aggregate(*, directory: Path) -> tuple[dict[Index, Count], dict[int, Row]]:
    actors = {r["ActorId"]: r for r in read(directory=directory, key="actors") if r["ActorId"]}
    pairs: dict[int, Row] = {}
    counts: dict[Index, Count] = defaultdict(Count)
    for event in read(directory=directory, key="events"):
        pair = int(event["dyad_new_id"])
        counts[event["country_id"], int(event["year"]), pair].add(event=event)
        info = {
            "a": event["side_a"].strip(), "b": event["side_b"].strip(),
            "idA": event["side_a_new_id"], "idB": event["side_b_new_id"],
            "type": event["type_of_violence"], "conflict": event["conflict_new_id"],
        }
        if pairs.setdefault(pair, info) != info:
            raise ValueError(f"Inconsistent actors or conflict for {pair}")
    for info in pairs.values():
        for side in ("a", "b"):
            actor = actors.get(info["id" + side.upper()], {})
            if expansion := full_name(name=info[side], actor=actor):
                info["full" + side.upper()] = expansion
    return counts, pairs


def location(*, gw: str, year: int) -> str:
    iso = GW.get(gw)
    if not iso or year < FIRST.get(iso, 1989):
        return "GW" + gw  # Keep the publisher unit, never assign to a present-day country.
    return iso


def generate(*, directory: Path) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    counts, pairs = aggregate(directory=directory)
    groups: dict[int, str] = {}
    for r in read(directory=directory, key="groups"):
        kind = {"1": "organized", "2": "supporters", "3": "communal"}[r["org"]]
        if groups.setdefault(int(r["dyad_id"]), kind) != kind:
            raise ValueError("Non-state organization varies within a pair")
    state: dict[tuple[int, int], Row] = {}
    for r in read(directory=directory, key="dyads"):
        key = int(r["dyad_id"]), int(r["year"])
        if key in state or r["incompatibility"] not in {"1", "2", "3"}:
            raise ValueError(f"Check dyadic issue {key}")
        state[key] = r
    records: dict[str, list[Annual]] = defaultdict(list)
    years: dict[str, list[int]] = defaultdict(list)
    locations: dict[str, Row] = {}
    for row in read(directory=directory, key="violence"):
        gw, year = row["country_id"], int(row["year"])
        code = location(gw=gw, year=year)
        years[code].append(year)
        locations[code] = {"gw": gw, "sourceName": row["country"]}
        for prefix, section in (("sb_intrastate", "1"), ("sb_interstate", "1"), ("ns", "2"), ("os", "3")):
            listed = row[prefix + "_dyad_ids"]
            items = [] if listed == "NO_DYAD" else [int(v) for v in listed.split("; ")]
            subtotal: list[Count] = []
            for pair in items:
                index = gw, year, pair
                count = counts.pop(index)
                subtotal.append(count)
                if pairs[pair]["type"] != section:
                    raise ValueError(f"Wrong violence type {index}")
                dyad = state.get((pair, year)) if section == "1" else None
                issue = int(dyad["incompatibility"]) if dyad else None
                conflict_type = dyad["type_of_conflict"] if dyad else None
                if dyad and dyad["conflict_id"] != pairs[pair]["conflict"]:
                    raise ValueError(f"Check dyadic match {index}")
                if prefix == "ns":
                    kind = groups[pair]
                elif prefix == "os":
                    kind = "civilians"
                elif prefix == "sb_interstate":
                    if conflict_type not in {"2", None}:
                        raise ValueError(f"Check interstate status {index}")
                    kind = "interstate"
                else:
                    kind = {"3": "internal", "4": "internationalized", None: "unspecified"}[conflict_type]
                valid = 0 <= count.low <= count.best <= count.high
                if not valid and INCONSISTENT.get(index) != (count.low, count.best, count.high):
                    raise ValueError(f"Check fatality range {index}")
                records[code].append((year, pair, kind, count.best, count.low if valid else None,
                                      count.high if valid else None, count.events, issue))
            stem = prefix + ("_deaths_" if section == "1" else "_total_deaths_")
            for field in ("best", "low", "high"):
                if sum(getattr(c, field) for c in subtotal) != int(row[stem + field]):
                    raise ValueError(f"GED and country-year totals differ {code} {year} {prefix} {field}")
    if counts:
        raise ValueError("GED pair absent from publisher's country-year table")
    for code, sample in years.items():
        if sorted(sample) != list(range(min(sample), max(sample) + 1)):
            raise ValueError(f"Gap or duplicate in coverage {code}")
    result = {
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "credit": "Doom Analysis aggregate of UCDP GED, Dyadic, Non-State, Actor and OrganizedViolenceCY 26.1. See research/v1/struggles.md.",
        "sources": {key: link for key, (link, _) in SOURCES.items()},
        "pairs": dict(sorted(pairs.items())),
        "locations": {code: {**locations[code], "start": min(sample), "end": max(sample),
                             "rows": sorted(records[code])} for code, sample in sorted(years.items())},
    }
    (ATLAS / "struggles.json").write_text(json.dumps(result, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, required=True)
    generate(directory=parser.parse_args().cache)
