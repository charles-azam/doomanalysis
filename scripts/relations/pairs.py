# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""uv run scripts/relations/pairs.py [--refresh]

UN General Assembly Voting Data v6, Dag Hammarskjöld Library (noncommercial
with attribution). Keep this adapted research material apart from forecasts.
IMF IMTS partner data reproduced under the IMF Special Terms for Statistical Data.
"""
import csv
import json
import math
import re
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path

from common import CACHE, COUNTRIES, ROOT, download, save

VOTES = "https://digitallibrary.un.org/record/4060887/files/2026_10_15_votes_ga.csv"
IMTS = "https://api.imf.org/external/sdmx/2.1/data/IMF.STA,IMTS/.XG_FOB_USD+MG_CIF_USD..A"
DATES = [(1948, 1959), *((year, year + 9) for year in range(1960, 2020, 10)), (2020, 2025)]
ALIASES = {"KOS": "XKX", "WBG": "PSE"}


def read_votes() -> None:
    ballots: defaultdict[int, dict[str, str]] = defaultdict(dict)
    meta: dict[int, dict[str, str]] = {}
    countries: set[str] = set()
    with download(name="unga.csv", url=VOTES).open(encoding="utf-8-sig", newline="") as contents:
        for row in csv.DictReader(contents):
            key, code, vote = int(row["undl_id"]), row["ms_code"], row["ms_vote"]
            assert code not in ballots[key] and vote in ("Y", "N", "A", "X")
            assert row["undl_link"] == "https://digitallibrary.un.org/record/" + str(key)
            countries.add(code)
            ballots[key][code] = vote
            meta.setdefault(key, row)
            assert all(row[field] == meta[key][field] for field in ("date", "resolution", "title"))
    assert len(ballots) == 5730 and sum(map(len, ballots.values())) == 954382
    members = sorted(countries & COUNTRIES.keys())
    # No West/East Germany → Germany, USSR → Russia or Yugoslavia → Serbia joins.
    assert countries - set(members) == {"CSK", "DDR", "EAT", "EAZ", "GER", "SCG", "SUN", "YMD", "YUG"}
    assert len(members) == 193
    patterns: defaultdict[int, list[str]] = defaultdict(list)
    register: defaultdict[int, list[list[str | int]]] = defaultdict(list)
    for key in sorted(meta, key=lambda vid: (meta[vid]["date"], vid), reverse=True):
        info, votes = meta[key], ballots[key]
        tally = Counter(votes.values())
        for letter, name in (("Y", "yes"), ("N", "no"), ("A", "abstentions"), ("X", "non_voting")):
            assert int(float(info["total_" + name])) == tally[letter]
        assert int(float(info["total_ms"])) == len(votes)
        year = int(info["date"][:4])
        # Each string has one column per atlas member in the same order. X is
        # an explicit non-vote. '-' covers cases with no Member State record.
        patterns[year].append("".join(votes.get(code, "-") for code in members))
        title = re.split(r"\s*:\s*resolution\s*/\s*adopted by the General Assembly", info["title"], flags=re.I)[0]
        register[year].append([key, info["date"], info["resolution"], title.strip(), int(bool(info["vote_note"]))])
    print(f"Checked every UN tally · {len(members)} atlas members, {len(meta):,} recorded decisions.")
    save(name="votes", data={"members": members, "years": patterns})
    save(name="vote-register", data=register)


def trade_csv(*, first: int, last: int) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    file = CACHE / f"imf-{first}-{last}.csv"
    if "--refresh" in sys.argv or not file.exists() or file.stat().st_size == 0:
        partial = file.with_suffix(".part")
        url = f"{IMTS}?startPeriod={first}&endPeriod={last}&detail=dataonly"
        subprocess.run(
            args=["curl", "--fail", "--location", "--retry", "2", "--max-time", "300", "--show-error", "--silent",
                  "-H", "Accept: application/vnd.sdmx.data+csv;version=2.0.0", "--output", str(partial), url],
            check=True,
        )
        partial.replace(target=file)
    return file


type Pair = list[int | None]
type Accounts = dict[str, dict[str, Pair]]


def put(*, records: Accounts, reporter: str, partner: str, value: int, year: int, side: int) -> None:
    line = records[reporter].setdefault(partner, [year])
    start = line[0]
    assert start is not None
    if year < start:
        line[1:1] = [None] * (2 * (start - year))
        line[0] = start = year
    offset = 1 + 2 * (year - start)
    if len(line) < offset + 2:
        line.extend([None] * (offset + 2 - len(line)))
    assert line[offset + side] is None
    line[offset + side] = value


def read_trade() -> None:
    accounts: Accounts = {key: {} for key in COUNTRIES}
    reporting: defaultdict[int, set[str]] = defaultdict(set)
    mirror: defaultdict[str, set[int]] = defaultdict(set)
    observed = 0
    for first, last in DATES:
        with trade_csv(first=first, last=last).open(encoding="utf-8-sig") as file:
            header = next(file)
            assert header.startswith("DATAFLOW,COUNTRY,INDICATOR,COUNTERPART_COUNTRY,FREQUENCY,TIME_PERIOD,OBS_VALUE,")
            for line in file:
                _, reporter, indicator, partner, frequency, date, value, _ = line.split(",", 7)
                if not date or not value:
                    continue
                year = int(date)
                assert first <= year <= last and frequency == "A" and indicator in ("XG_FOB_USD", "MG_CIF_USD")
                key, peer = ALIASES.get(reporter, reporter), ALIASES.get(partner, partner)
                if key not in accounts or key == peer:
                    continue
                if peer == "G001" or peer in accounts:
                    reporting[year].add(key)
                if peer not in accounts:
                    continue
                amount = math.floor(float(value) + 0.5)
                assert amount >= 0
                put(records=accounts, reporter=key, partner=peer, value=amount, year=year, side=int(indicator == "MG_CIF_USD"))
                observed += 1
    assert (len(reporting), observed) == (78, 2129295)
    # Same convention as the Economy page. Mirror only a whole missing
    # reporter-year. Never use a counterpart to fill gaps in a reporter's file.
    for year, keys in reporting.items():
        # A first mirrored series appends a partner to the reporter's file.
        # Keep that insertion order stable across Python hash seeds.
        for key in sorted(keys):
            for peer, line in accounts[key].items():
                if peer in keys:
                    continue
                first = line[0]
                assert first is not None
                offset = 1 + 2 * (year - first)
                if 1 <= offset < len(line):
                    for direction in (0, 1):
                        value = line[offset + direction]
                        if value is not None:
                            mirror[peer].add(year)
                            put(records=accounts, reporter=peer, partner=key, value=value,
                                year=year, side=1 - direction)
    # Reconcile both directions, including zeros and missing values.
    economy = json.loads((ROOT / "src/data/atlas/trade.json").read_text(encoding="utf-8"))
    for key, book in accounts.items():
        assert (2025 in mirror[key]) == (economy.get(key, {}).get("basis") == "mirror")
        for peer in COUNTRIES:
            line = book.get(peer, [])
            for idx, direction in enumerate(("exports", "imports")):
                n = line[-2 + idx] if line and line[0] == 2025 - (len(line) - 3) // 2 else None
                assert n == economy.get(key, {}).get(direction, {}).get(peer), (key, peer, direction, n)
    print(f"IMF IMTS · {observed:,} bilateral observations, {len(reporting)} years, 2025 agrees with Economy.")
    save(name="goods", data={key: {"mirror": sorted(mirror[key]), "flows": book} for key, book in accounts.items()})


if __name__ == "__main__":
    read_votes()
    read_trade()
