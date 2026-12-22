"""Two historical registers of formally recorded security relationships.

Leeds, Ritter, Mitchell & Long, ATOP 3.0 (CC0), 1946–2003 extract.
Kinne, Defense Cooperation Agreement Dataset 1.0 (CC0), 1980–2010.
No present-day status, promises or activities are inferred from old records.
Run with Python 3.13 or uv run scripts/relations/alliances.py.
"""
import csv
from collections import Counter
from datetime import date
from hashlib import sha256
from pathlib import Path
from typing import TypedDict
from common import COUNTRIES, download, rows, save
from places import PLACE

HARVARD = "https://dataverse.harvard.edu/api/access/datafile/"
ATOP_SHA = "cdec3c42193e177f013a86f1fb046bfcc007b208280d62d60c066e5fc48e49ee"
DCAD_SHA = "f7d56e1703ae7cd7395b636210fa5d33a5fc3feafe5686734c212ffd5af7405a"
FLAGS = {"defense": "D", "offense": "O", "neutral": "N", "nonagg": "A", "consul": "C"}
type Entry = dict[str, str]
type Commitments = tuple[str, tuple[int, ...]]  # State A → B flags, shared agreement IDs
type Spell = tuple[int, int, str, str, tuple[int, ...]]


class Document(TypedDict):
    start: str
    bilateral: bool
    secondary: bool


class Cooperation(TypedDict):
    signed: str
    effective: str
    category: str
    confidence: str
    source: str
    code: str


def pinned(*, name: str, file: int, digest: str) -> Path:
    path = download(name=name, url=f"{HARVARD}{file}?format=original")
    assert sha256(path.read_bytes()).hexdigest() == digest
    return path


def code(*, number: int, year: int) -> str:
    # ATOP uses COW, distinct from GW for unified Germany and Yemen.
    # In 1990 take the unified German record only, without double counting
    # West Germany. Retain the Federal Republic for earlier years.
    if number == 255:
        return "DEU"
    if number == 679:
        return "YEM"
    if (number in {345, 678} or (number == 260 and year >= 1990)
            or (number == 365 and year < 1992) or (number == 816 and year < 1976)):
        return ""
    return PLACE[number] if PLACE[number] in COUNTRIES else ""


def iso(*, year: str, month: str, day: str) -> str:
    if not year:
        assert not month and not day
        return ""
    if not month:
        assert not day
        return year
    if not day:
        return f"{year}-{int(month):02d}"
    return date(year=int(year), month=int(month), day=int(day)).isoformat()


def directed(*, path: Path) -> dict[tuple[str, str, int], Commitments]:
    # The authors' directed file handles cases where two members promise
    # help to a third party without making that promise to one another.
    index: dict[tuple[str, str, int], Commitments] = {}
    total = 0
    for row in rows(path=path, member="atop3_0ddyr.csv", encoding="latin1"):
        year = int(row["year"])
        if year < 1946:
            continue
        total += 1
        assert year <= 2003 and row["version"] == "3" and row["atopally"] == "1"
        a = code(number=int(row["stateA"]), year=year)
        b = code(number=int(row["stateB"]), year=year)
        if not a or not b:
            continue
        key = a, b, year
        assert a != b and key not in index
        ids = tuple(int(v) for i in range(1, 6) if (v := row[f"atopid{i}"]))
        assert len(set(ids)) == int(row["number"]) == len(ids)
        assert all(row[field] in {"0", "1"} for field in FLAGS)
        flags = "".join(symbol for field, symbol in FLAGS.items() if row[field] == "1")
        index[key] = (flags, ids)
    assert total == 124088 and len(index) == 115508
    print(f"ATOP 3.0 · {len(index):,}/{total:,} directed years in {len({a for a, _, _ in index}):,} places")
    return index


def history(*, index: dict[tuple[str, str, int], Commitments]) -> dict[str, list[Spell]]:
    groups: dict[str, list[Spell]] = {}
    for (a, b, y), (forward, documents) in sorted(index.items()):
        backward, same = index[b, a, y]
        assert documents == same
        if a > b:
            continue
        spells = groups.setdefault(a + b, [])
        payload = forward, backward, documents
        if spells and spells[-1][1] == y - 1 and spells[-1][2:] == payload:
            spells[-1] = (spells[-1][0], y, *payload)
        else:
            spells.append((y, y, *payload))
    assert 2 * sum(end - start + 1 for spans in groups.values() for start, end, *_ in spans) == len(index)
    return groups


def documents(*, path: Path, used: set[int]) -> dict[int, Document]:
    result: dict[int, Document] = {}
    for r in rows(path=path, member="atop3_0a.csv", encoding="latin1"):
        identifier = int(r["atopid"])
        if identifier not in used:
            continue
        assert identifier not in result and r["source"] in ("1", "2")
        result[identifier] = {
            "start": iso(year=r["begyr"], month=r["begmo"], day=r["begday"]),
            "bilateral": r["bilat"] == "1",
            "secondary": r["source"] == "2",
        }
    assert set(result) == used
    return result


def cooperation() -> dict[str, list[Cooperation]]:
    path = pinned(name="dca.csv", file=3669934, digest=DCAD_SHA)
    with path.open(encoding="utf-8-sig", newline="") as file:
        entries: list[Entry] = list(csv.DictReader(file))
    assert len({r["DCAid"] for r in entries}) == len(entries) == 1871
    result: dict[str, list[Cooperation]] = {}
    skipped: Counter[str] = Counter()
    for r in entries:
        # Factiva-only accounts are a separate source type with different certainty.
        if r["sourceType"] != "treaty":
            assert r["sourceType"] == "factiva"
            skipped["press only"] += 1
            continue
        year = int(r["signYear"])
        assert 1980 <= year <= 2010
        a = code(number=int(r["ccode1"]), year=year)
        b = code(number=int(r["ccode2"]), year=year)
        # DCAD names Czechia as signatory for three federal agreements.
        # Each original signatory was the Czech and Slovak Federal Republic.
        # The three dated MFA records are linked in the corresponding pages.
        if "CZE" in (a, b) and year < 1993:
            assert r["DCAid"] in {"DCADv1.0-0501", "DCADv1.0-0789", "DCADv1.0-0803"}
            skipped["federal"] += 1
            continue
        if not a or not b:
            skipped["predecessor"] += 1
            continue
        # The numeric and character codes disagree for Egypt/Syria and
        # Bolivia/Venezuela. Do not repair them by guessing a signatory.
        if r["DCAid"] in {"DCADv1.0-0108", "DCADv1.0-0297"}:
            skipped["party conflict"] += 1
            continue
        assert a != b
        signed = iso(year=r["signYear"], month=r["signMonth"], day=r["signDay"])
        # 1009 gives 21 March with no year. Keep only the signature.
        effective = (iso(year=r["EIFYear"], month=r["EIFMonth"], day=r["EIFDay"])
                     if r["EIFYear"] else "")
        precision = min(len(signed), len(effective))
        if effective[:precision] < signed[:precision]:
            skipped["date conflict"] += 1
            continue
        result.setdefault("".join(sorted([a, b])), []).append({
            "signed": signed, "effective": effective, "category": r["category1"],
            "confidence": r["categoryConf"], "code": r["DCAid"], "source": r["source"],
        })
    assert skipped == {"press only": 661, "predecessor": 37, "party conflict": 2, "date conflict": 5, "federal": 3}
    print(f"DCAD · {sum(map(len, result.values())):,} records, {len(result):,} pairs, {skipped}")
    return result


def convert() -> None:
    path = pinned(name="atop3.zip", file=112119, digest=ATOP_SHA)
    index = directed(path=path)
    pairs = history(index=index)
    catalogue = documents(path=path, used={doc for _, ids in index.values() for doc in ids})
    print(f"ATOP 3.0 · {len(catalogue):,} agreements, {len(pairs):,} pairs")
    save(name="alliances", data={"pairs": pairs, "documents": catalogue, "cooperation": cooperation()})


if __name__ == "__main__":
    convert()
