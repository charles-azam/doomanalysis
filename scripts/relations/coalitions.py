# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""WZB · Political Parties, Presidents, Elections and Governments (2025v1).

uv run scripts/relations/coalitions.py [--refresh]

The government table defines the set of formations. Combined rows preserve
the source's own crosswalk to the election, including electoral alliances.
The parliamentary return and cabinet register stay separately inspectable.
"""
import csv
import hashlib
import io
import json
import re
from collections import defaultdict
from datetime import date
from typing import TypedDict
from zipfile import ZipFile

from common import COUNTRIES, download, save

SOURCE = "https://ppeg.wzb.eu/www/"
DOI = "https://dataverse.harvard.edu/api/datasets/:persistentId/?persistentId=doi:10.7910/DVN/5OAH7P"
SHA = {
    "parl": "75384c4525349fe5640fd9b65adab8a5df19bd1370402a0f396de71eac393bbe",
    "gov": "9978b7ac74da416d51e404f62a0231221a9aace665779288c5be712ff5cf4dc6",
    "comb": "21e25b6ab0427e66a0dc6aec363245115ec59ce9a95b17a46a06b1b4f31a5492",
}
type Row = dict[str, str]
type Records = dict[tuple[str, str], list[Row]]
type Label = tuple[str, str, str | None, str | None]


class Party(TypedDict, total=False):
    key: int
    row: int
    family: int
    seats: int
    vote: float
    votes: int
    estimate: bool
    alliance: str
    role: str
    posts: int


class Cabinet(TypedDict, total=False):
    date: str
    leader: str
    kind: str
    ended: str
    seats: int
    posts: int
    alternateSeats: int
    adjusted: str
    parties: list[Party]
    register: list[Party]


class Election(TypedDict, total=False):
    date: str
    seats: int
    valid: int
    tiers: bool
    parties: list[Party]
    cabinets: list[Cabinet]


class Country(TypedDict):
    labels: list[Label]
    polls: list[Election]


def source(*, table: str, checksums: dict[str, str]) -> Records:
    root = f"ppeg_{table}_2025v1"
    path = download(name=root + ".zip", url=SOURCE + root + ".zip")
    assert hashlib.sha256(path.read_bytes()).hexdigest() == SHA[table]
    records: defaultdict[tuple[str, str], list[Row]] = defaultdict(list)
    with ZipFile(file=path) as bundle:
        # Harvard deposits the R files and manuals individually. Confirm
        # their identity inside the publisher's matching CSV downloads.
        for filename in (root + ".rds", "codebook_" + root + ".pdf"):
            assert hashlib.md5(bundle.read(filename), usedforsecurity=False).hexdigest() == checksums[filename]
        with bundle.open(name=root + ".csv") as data, io.TextIOWrapper(data, encoding="utf-8-sig", newline="") as text:
            for line, row in enumerate(csv.DictReader(text), 2):
                key = "edate" if table == "parl" else "idate"
                assert row["iso3c"] in COUNTRIES and row["pname_en"] and row["pname_en"] != "NA"
                assert re.fullmatch(r"[A-Z]{2}\d+(?:\.5)?", row["party_id"])
                assert row["party_id"].startswith(row["iso2c"])
                assert row[key] == str(date.fromisoformat(row[key]))
                row["line"] = str(line)
                records[row["iso3c"], row[key]].append(row)
    return dict(records)


def number(*, row: Row, key: str) -> float | None:
    raw = row[key]
    return None if raw in ("", "NA") else float(raw)


def whole(*, row: Row, key: str) -> int | None:
    value = number(row=row, key=key)
    if value is None:
        return None
    assert value.is_integer() and value >= 0
    return int(value)


def seats(*, fraction: float, total: int) -> int:
    result = round(total * fraction)
    assert 0 <= fraction <= 1 and abs(total * fraction - result) < 0.00001
    return result


def estimate(*, row: Row) -> bool:
    return row["estimate"] == "yes" or row.get("estimate_2ndtier") == "yes"


def identity(*, row: Row, labels: list[Label]) -> Party:
    short, local = row["pinitials"], row["pname_or"]
    label: Label = (
        row["party_id"], row["pname_en"], short if short and short != "NA" else None,
        local if local and local not in ("NA", row["pname_en"]) else None,
    )
    if label not in labels:
        labels.append(label)
    party: Party = {"key": labels.index(label), "row": int(row["line"])}
    family = whole(row=row, key="cmp_parfam")
    if family is not None and family != 999:
        assert family in (10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 98)
        party["family"] = family
    return party


def role(*, row: Row, party: Party) -> None:
    # The manual allows alliances with both flags. This version has none.
    # Check before representing them as mutually exclusive.
    assert all(row[k] in ("yes", "no") for k in ("pm_party", "gov_party", "support_party"))
    assert "no" in (row["gov_party"], row["support_party"])
    if row["pm_party"] == "yes":
        assert row["gov_party"] == "yes"
        party["role"] = "head"
    elif row["gov_party"] == "yes":
        party["role"] = "government"
    elif row["support_party"] == "yes":
        party["role"] = "support"
    posts = whole(row=row, key="nminpp")
    if posts is not None:
        assert not posts or "role" in party
        party["posts"] = posts


def ballot(*, row: Row, party: Party, total: int) -> None:
    rate = number(row=row, key="s_share")
    if rate is not None:
        party["seats"] = seats(fraction=rate, total=total)
    share = number(row=row, key="v_share_wgt")
    if share is not None:
        assert 0 <= share <= 1
        party["vote"] = round(share * 100, 8)
        if estimate(row=row):
            party["estimate"] = True


def check_polls(*, parties: list[Party], total: int) -> None:
    assert sum(r.get("seats", 0) for r in parties) == total
    votes = sum(r.get("vote", 0) for r in parties)
    assert votes == 0 or abs(votes - 100) <= 0.100001


def election(*, records: list[Row], labels: list[Label]) -> Election:
    first = records[0]
    for key in ("edate", "total_seats", "total_seats_2ndtier", "valid_vote"):
        assert len({r[key] for r in records}) == 1
    assert len({r["party_id"] for r in records}) == len(records)
    second = whole(row=first, key="total_seats_2ndtier")
    total = (whole(row=first, key="total_seats") or 0) + (second or 0)
    assert total > 0
    poll: Election = {"date": first["edate"], "seats": total, "parties": [], "cabinets": []}
    if second:
        poll["tiers"] = True
    # Some sources use percentages in the vote-count columns. Retain
    # absolute numbers only when the full single-tier return checks out.
    valid = number(row=first, key="valid_vote")
    counts = [number(row=r, key="votes") for r in records]
    if (valid and valid > 100 and valid.is_integer() and not second
            and all(n is not None and n.is_integer() and n >= 0 for n in counts)
            and all(not estimate(row=r) and r["estimate"] == "no" for r in records)
            and sum(n for n in counts if n is not None) == valid
            and all(abs(float(r["votes"]) / valid - float(r["v_share_wgt"])) < 0.0000001 for r in records)):
        poll["valid"] = int(valid)
    for row in records:
        party = identity(row=row, labels=labels)
        ballot(row=row, party=party, total=total)
        if "valid" in poll:
            party["votes"] = int(float(row["votes"]))
        raw_seats = (whole(row=row, key="seats") or 0) + (whole(row=row, key="seats_2ndtier") or 0)
        assert party.get("seats", 0) == raw_seats
        if row["alliance"] == "Electoral alliance member" and row["alliance_en"] != "NA":
            party["alliance"] = row["alliance_en"]
        poll["parties"].append(party)
    check_polls(parties=poll["parties"], total=total)
    return poll


def formation(*, records: list[Row], combined: list[Row], election_rows: list[Row], poll: Election,
              labels: list[Label]) -> Cabinet:
    header = records[0]
    for key in ("idate", "edate", "pm", "tog", "rft", "nmin"):
        assert len({r[key] for r in records + combined}) == 1
    assert len({r["party_id"] for r in records}) == len(records)
    assert sum(r["pm_party"] == "yes" for r in records) == 1
    assert header["edate"] == poll["date"] <= header["idate"]
    # Surname as recorded, with the data release date shown separately.
    cabinet: Cabinet = {"date": header["idate"], "leader": header["pm"].split(",")[0],
                        "kind": header["tog"], "ended": header["rft"], "parties": []}
    posts = whole(row=header, key="nmin")
    if posts is not None:
        assert posts > 0
        cabinet["posts"] = posts
    total = poll["seats"]
    for rows, key in ((records, "seats"), (combined, "alternateSeats")):
        assert len({r["gov_seat"] for r in rows}) == 1
        fraction = number(row=rows[0], key="gov_seat")
        if fraction is not None:
            n = seats(fraction=fraction, total=total)
            if key == "seats":
                cabinet["seats"] = n
            elif n != cabinet["seats"]:
                assert (header["iso3c"], header["idate"]) == ("JPN", "2000-04-05")
                cabinet["alternateSeats"] = n
    if header["gov_seat_remark"] not in ("", "NA"):
        cabinet["adjusted"] = {
            "AZE": "independent", "CHL": "other", "IRL": "independent",
            "IND": "withdrawal", "JPN": "independent", "MDA": "independent",
            "POL": "switch", "SVK": "switch", "TUR": "switch",
        }[header["iso3c"]]
    ballot_by_id = {r["party_id"]: (r, p) for r, p in zip(election_rows, poll["parties"], strict=True)}
    for row in combined:
        party = identity(row=row, labels=labels)
        ballot(row=row, party=party, total=total)
        role(row=row, party=party)
        matched = ballot_by_id.get(row["party_id"])
        if matched and "vote" in party:
            if estimate(row=matched[0]):
                party["estimate"] = True
            if (not party.get("estimate") and "votes" in matched[1] and matched[1].get("vote") == party["vote"]
                    and matched[1].get("seats") == party.get("seats")):
                party["votes"] = matched[1]["votes"]
        cabinet["parties"].append(party)
    check_polls(parties=cabinet["parties"], total=total)
    register: list[Party] = []
    for r in records:
        member = identity(row=r, labels=labels)
        role(row=r, party=member)
        register.append(member)
    assert all(("posts" in p) == (posts is not None) for p in cabinet["parties"])
    # The standalone register omits the post field for some named parties.
    # Retain those blanks even where the combined file records a zero.
    if posts is not None:
        assert sum(p["posts"] for p in cabinet["parties"]) == posts
        assert sum(p["posts"] for p in register if "posts" in p) == posts
    else:
        assert not any("posts" in p for p in register)
    # Keep both the combined table and the government file when aggregating
    # constituent parties into electoral blocs changes the roster.
    recorded = {(p["key"], p.get("role"), p.get("posts")) for p in register}
    joined = {(p["key"], p.get("role"), p.get("posts")) for p in cabinet["parties"] if p.get("role") or p.get("posts")}
    if recorded != joined:
        cabinet["register"] = register
    return cabinet


def main() -> None:
    version = json.loads(download(name="ppeg-meta.json", url=DOI).read_text(encoding="utf-8"))["data"]["latestVersion"]
    assert version["license"]["rightsIdentifier"] == "CC0-1.0"
    assert (version["versionNumber"], version["versionMinorNumber"]) == (1, 0)
    checksums = {entry["dataFile"]["filename"]: entry["dataFile"]["checksum"]["value"] for entry in version["files"]}
    ballots = source(table="parl", checksums=checksums)
    governments = source(table="gov", checksums=checksums)
    combinations = source(table="comb", checksums=checksums)
    assert len(ballots) == 1100 and len(governments) == 2044
    assert not governments.keys() - combinations.keys()
    assert combinations.keys() - governments.keys() == {("PER", "2020-11-11")}
    countries: dict[str, Country] = {}
    polls: dict[tuple[str, str], Election] = {}
    for key, records in sorted(ballots.items(), reverse=True):
        country = countries.setdefault(key[0], {"labels": [], "polls": []})
        poll = election(records=records, labels=country["labels"])
        polls[key] = poll
        country["polls"].append(poll)
    for key, records in sorted(governments.items(), reverse=True):
        iso = key[0]
        ballot_key = (iso, records[0]["edate"])
        poll = polls[ballot_key]
        cabinet = formation(records=records, combined=combinations[key], election_rows=ballots[ballot_key],
                            poll=poll, labels=countries[iso]["labels"])
        poll["cabinets"].append(cabinet)
    cabinets = [cabinet for poll in polls.values() for cabinet in poll["cabinets"]]
    assert len(countries) == 73 and sum("posts" in f for f in cabinets) == 1565
    print(len(countries), "countries ·", len(polls), "elections ·", len(cabinets), "cabinet records")
    print(sum("register" in f for f in cabinets), "additional rosters ·",
          sum("valid" in p for p in polls.values()), "verified absolute vote returns")
    save(name="coalitions", data=dict(sorted(countries.items())))


if __name__ == "__main__":
    main()
