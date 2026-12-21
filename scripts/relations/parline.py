# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""IPU Parline · public elections and party API, CC BY-NC-SA 4.0.

uv run scripts/relations/parline.py [--refresh]
Keep the public election key independent of the actual dates. Parline has
corrected an election date in place on more than one occasion.
"""
import json
import re
from collections import defaultdict
from datetime import date
from typing import TypedDict, cast

from common import ATLAS, download, save

BASE = "https://api.data.ipu.org/v1/"
ISO = {row["iso2"]: row["id"] for row in ATLAS["rows"]}


class Party(TypedDict):
    political_party_code: str
    party_name: dict[str, str | None]


class Seats(TypedDict):
    party: str
    total_number_of_seats: int | str


class Election(TypedDict, total=False):
    election_code: str
    scope_of_elections: dict[str, str]
    election_date: dict[str, str]
    first_session_date: str | None
    num_parties_in_government: int | None
    name_of_parties_government: dict[str, str | None]
    alter_power_after_election: bool | None
    seats_per_parties: list[Seats]
    number_of_seats_at_stake: int | None
    number_of_voters: int | None
    number_registered_electors: int | None
    turnout: float | None
    num_women_elected: int | None
    number_men_elected: int | None
    num_other_elected: int | None
    num_parties_winning_seats: int | None
    percentage_women_elected: float | None


def pages(*, entity: str) -> list[dict[str, object]]:
    data: list[dict[str, object]] = []
    total = 0
    page = 1
    while page == 1 or len(data) < total:
        url = f"{BASE}{entity}?page%5Bsize%5D=100&page%5Bnumber%5D={page}"
        path = download(name=f"ipu-{entity}-{page}.json", url=url)
        response = json.loads(path.read_text(encoding="utf-8"))
        assert "by-nc-sa/4.0" in response["meta"]["licence"]["en"]
        if page == 1:
            total = response["meta"]["total"]
        assert response["meta"]["total"] == total
        assert response["data"]
        data.extend(response["data"])
        page += 1
    assert total == len(data)
    if entity == "elections":
        assert len({str(rec["id"]) for rec in data}) == total
    print(f"IPU {entity} · {len(data):,} records")
    return data


def party_names() -> dict[str, str]:
    # 70 duplicate codes in this snapshot. Only merge identical English labels.
    by_id: dict[str, str] = {}
    for item in pages(entity="political_parties"):
        row = cast(Party, item)
        name = (row["party_name"]["en"] or "").strip()
        code = row["political_party_code"]
        assert code and by_id.setdefault(code, name) == name
    return by_id


def government(*, election: Election) -> str | None:
    value = (election.get("name_of_parties_government") or {}).get("en") or ""
    # Party lists only. Parline sometimes appends explanatory paragraphs.
    primary = re.split(r"\n\s*\n", value.strip())[0]
    if primary.startswith(("N/A", "Note:")):
        return None
    return " ".join(primary.split()) or None


def report(*, election: Election, names: dict[str, str]) -> dict[str, object]:
    dt = election["election_date"]
    start = date.fromisoformat(dt["from"][:10])
    end = date.fromisoformat((dt.get("to") or dt["from"])[:10])
    assert start <= end <= date(2026, 12, 21)
    voters = election.get("number_of_voters")
    registered = election.get("number_registered_electors")
    turnout = election.get("turnout")
    if voters is not None:
        assert registered and 0 <= voters <= registered
        assert turnout is not None and abs(100 * voters / registered - turnout) < 0.0001
    else:
        assert turnout is None
    women = election.get("num_women_elected")
    men = election.get("number_men_elected")
    other = election.get("num_other_elected")
    represented = None
    percentage = election.get("percentage_women_elected")
    if women is not None and men is not None:
        represented = women + men + (other or 0)
        assert percentage is not None and abs(100 * women / represented - percentage) < 0.0001
    parties = [
        (row["party"], names[row["party"]], int(row["total_number_of_seats"]))
        for row in election.get("seats_per_parties") or []
    ]
    assert len({code for code, _, _ in parties}) == len(parties)
    assert all(name and seats >= 0 for _, name, seats in parties)
    session = (election.get("first_session_date") or "")[:10] or None
    record = {
        "key": election["election_code"],
        "start": start.isoformat(),
        "end": end.isoformat() if end != start else None,
        "session": session if session and session >= start.isoformat() else None,
        "registered": registered,
        "voters": voters,
        "women": women,
        "members": represented,
        "atStake": election.get("number_of_seats_at_stake"),
        "winning": election.get("num_parties_winning_seats"),
        "change": election.get("alter_power_after_election"),
        "inOffice": government(election=election),
        "governing": election.get("num_parties_in_government"),
        "parties": parties,
    }
    return {key: value for key, value in record.items() if value is not None}


def main() -> None:
    names = party_names()
    countries: defaultdict[str, list[dict[str, object]]] = defaultdict(list)
    for item in pages(entity="elections"):
        key = str(item["id"])
        if "-LC" not in key:
            continue
        attributes = cast(dict[str, dict[str, object]], item["attributes"])
        election = cast(Election, {k: v["value"] for k, v in attributes.items()})
        if (election.get("scope_of_elections") or {}).get("term") != "full_renewal":
            continue
        assert key == election["election_code"]
        countries[ISO[key[:2]]].append(report(election=election, names=names))
    for rows in countries.values():
        rows.sort(key=lambda r: str(r["start"]), reverse=True)
    totals = [r for rows in countries.values() for r in rows]
    assert len(totals) == 586 and len(countries) == 192
    print(f"{len(totals)} full lower/sole chamber renewals in {len(countries)} places")
    for field in ("parties", "voters", "members", "winning", "change", "inOffice"):
        print(field, sum(1 for r in totals if r.get(field) not in (None, [])))
    save(name="parline", data=dict(sorted(countries.items())))


if __name__ == "__main__":
    main()
