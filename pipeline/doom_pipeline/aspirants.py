"""Rebuild first-round nominations and exact same-district name matches. See research/v1/aspirants.md."""

import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import json
from pathlib import Path
import re
import urllib.request

INPUTS = {
    4271583: "af526854b562c5e25e6cf2f4c20d78fca075d787a4191bb1c8ab4be8bd63b46b",
    4203066: "39fd9756ad6320287b698d3e867cf53b199f1b48cd67c00b5ab16c57ee77cb06",
}
URL = "https://dataverse.harvard.edu/api/access/datafile/"
OUTPUT = Path(__file__).resolve().parents[2] / "src/data/atlas/aspirants.json"
type Row = dict[str, str]
type Records = dict[str, list[Row]]


def read(*, directory: Path, identifier: int, digest: str) -> list[Row]:
    path = directory / f"{identifier}.tab"
    if path.exists():
        raw = path.read_bytes()
    else:
        request = urllib.request.Request(
            url=URL + str(identifier), headers={"User-Agent": "DoomAnalysis/1.0 (+https://doomanalysis.com/aspirants/)"}
        )
        with urllib.request.urlopen(url=request, timeout=120) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Unreviewed source at {URL}{identifier}")
    if not path.exists():
        path.write_bytes(raw)
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(f=file, delimiter="\t"))


def exclusion(*, key: str, rows: list[Row]) -> str:
    first = rows[0]
    if "_r" in key or first["runoff"] == "2":
        return "runoff"
    if first["state"] in {"california", "louisiana", "washington"}:
        return "state"
    if first["type"] not in {"0", "1"}:
        return "other"
    for r in rows:
        if not re.fullmatch(pattern="[0-9]{9}(_p)?", string=key) or key[:9] != r["year"] + r["stcd"] + r["party"]:
            return "id"
        if r["type"] != ("0" if len(rows) == 1 else "1") or int(r["candnumber"]) != len(rows):
            return "size"
        if any(r[k] != first[k] for k in ("year", "redist", "state", "runoff", "seat")):
            return "inconsistent"
    return ""


def named(*, rows: list[Row]) -> bool:
    names = {r["candidate"] for r in rows}
    return len(names) == len(rows) and all("_" in name for name in names)


def votes_of(*, rows: list[Row]) -> list[int] | None:
    if len(rows) < 2 or not all(r["candvotes"] and r["tvotes"] for r in rows):
        return None
    votes = [int(r["candvotes"]) for r in rows]
    if min(votes) < 0 or sum(votes) <= 0 or not all(int(r["tvotes"]) == sum(votes) for r in rows):
        return None
    return votes


def linkage(*, rows: list[Row], following: list[Row] | None, votes: list[int] | None) -> str:
    if len(rows) == 1:
        return "unopposed"
    if rows[0]["year"] == "2018":
        return "end"
    if rows[0]["runoff"] != "0":
        return "runoff" if rows[0]["runoff"] == "1" else "unknown"
    if not votes:
        return "votes"
    winners = [i for i, r in enumerate(rows) if r["winner"] == "1"]
    if len(winners) != 1 or votes[winners[0]] != max(votes) or votes.count(max(votes)) != 1:
        return "winner"
    if following is None:
        return "missing"
    if following[0]["redist"] != "0":
        return "boundary"
    if not named(rows=rows) or not named(rows=following):
        return "names"
    return "paired"


def short(*, row: Row) -> tuple[str, str]:
    surname, given = row["candidate"].split("_", 1)
    return surname, given.split("_")[0]


def generate(*, directory: Path) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    raw: Records = defaultdict(list)
    for identifier, digest in INPUTS.items():
        for row in read(directory=directory, identifier=identifier, digest=digest):
            raw[row["raceid"]].append(row)
    dropped: Counter[str] = Counter()
    kept: Records = {}
    for key, rows in raw.items():
        reason = exclusion(key=key, rows=rows)
        if reason:
            dropped[reason] += 1
        elif key[:9] in kept:
            raise ValueError(f"Duplicate primary {key}")
        else:
            kept[key[:9]] = rows

    names: dict[str, str] = {}
    contests: list[list[object]] = []
    for key, rows in sorted(kept.items()):
        r = rows[0]
        state = r["state"].replace("pennsylviana", "pennsylvania").title()
        if names.setdefault(r["stcd"][:2], state) != state:
            raise ValueError(f"Inconsistent state codes for {key}")
        following = kept.get(str(int(r["year"]) + 2) + key[4:])
        votes = votes_of(rows=rows)
        status = linkage(rows=rows, following=following, votes=votes)
        matches: list[int] | None = None
        if status == "paired" and following is not None:
            exact = {item["candidate"] for item in following}
            relaxed = {short(row=item) for item in following}
            # Same order as the Dataverse file. The winner isn't a losing entry.
            matches = [-1 if item["winner"] == "1" else 2 if item["candidate"] in exact
                       else 1 if short(row=item) in relaxed else 0 for item in rows]
        contests.append([r["raceid"], int(r["seat"]), sum(item["inc"] == "1" for item in rows),
                         len(rows), votes, status, matches])
    result = {
        "sources": [URL + str(identifier) for identifier in INPUTS],
        "credit": "US House primary returns, Pettigrew, Owen & Wanless (v5) and Miller & Camberg (v1), Harvard Dataverse. Filtered and linked by Doom Analysis.",
        "license": "https://creativecommons.org/publicdomain/zero/1.0/",
        "names": names, "dropped": dropped, "contests": contests,
    }
    OUTPUT.write_text(json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n")
    print(f"{len(contests)} nominations from {len(raw)} race IDs. Dropped {dict(dropped)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, required=True)
    generate(directory=parser.parse_args().cache)
