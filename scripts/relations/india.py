# /// script
# requires-python = ">=3.13"
# dependencies = ["pypdf==7.4.2"]
# ///
"""Audit all 542 Indian parliamentary counts for 2024 and the unopposed seat.

The output has party codes, vote counts and constituency totals only. A candidate
row is retained as a party code + number so that separate independents can occupy
both first and second place. Never combine them to decide a winner.
"""
import json
import re
from collections import Counter
from hashlib import sha256
from pathlib import Path
from typing import NamedTuple

from common import OUT, download, save
from pypdf import PdfReader


BASE = "https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/"
DETAILED = "33-Constituency-Wise-Detailed-Result.pdf"
PARTIES = "20-Performance-of-National-Parties.pdf"
UNOPPOSED = "2A-Constituency-Data-Summery-Report-For-pc-Surat.pdf"
PAPERS = {
    DETAILED: "8c3e317c3922f4fe2a4e5ce7a7264dbffcfdd3cd547432283996d84dfa7244b9",
    PARTIES: "1fd8c818d59f2de33119bbed865e1a62e037aacbecf8569f3ed0e20054a96979",
    UNOPPOSED: "44e4741b6f64174bc508b499f75459e8a6721ca0efc043d8099616c5d12371f6",
}
HEAD = re.compile(r"^Constituency: (\d+) \. (.+) \( Total Electors (\d+)\)$", re.M)
IDENTIFIER = re.compile(r"\b(?:Male|Female|Third) \d+ (?:general|st|sc|BL) (\S+)|\b(NOTA) NOTA ")
NUMBERS = re.compile(r"\b(\d{5,7}) (\d{5,7}) (\d+) (\d+) (\d+) ([\d.]+) ([\d.]+) ([\d.]+)\b")


def original(*, file: str, code: str) -> str:
    path: Path = download(name="votes-IN" + code + ".pdf", url=BASE + file)
    assert sha256(path.read_bytes()).hexdigest() == PAPERS[file], f"Check ECI revision to {file}"
    plain = path.with_suffix(".txt")
    if not plain.exists() or path.stat().st_mtime_ns > plain.stat().st_mtime_ns:
        pdf = PdfReader(stream=path)
        plain.write_text(
            data="\n".join(f"PAGE {index + 1}\n{page.extract_text()}" for index, page in enumerate(pdf.pages)),
            encoding="utf-8",
        )
    return plain.read_text(encoding="utf-8")


class Constituency(NamedTuple):
    number: int
    name: str
    page: int
    electors: int
    ballots: int
    valid: int
    none: int
    results: list[tuple[str, int]]


def election(*, text: str, header: re.Match[str]) -> Constituency:
    page = int(text[text.rindex("PAGE ", 0, header.start()):].splitlines()[0].split()[1])
    number, name, electors = header.groups()
    body = text[header.end():text.index("TOTAL -", header.end())]
    flat = " ".join(body.split())
    parties = [code or none for code, none in IDENTIFIER.findall(flat)]
    cells = NUMBERS.findall(flat)
    assert len(parties) == len(cells) and parties.count("NOTA") == 1, name
    # Compare each candidate row against its own general and postal subtotals,
    # then compare across the full constituency. The repeated party code IND
    # is the only one that can stand for multiple candidates in a constituency.
    ballots, valid = int(cells[0][0]), int(cells[0][1])
    results: list[tuple[str, int]] = []
    none = 0
    for party, row in zip(parties, cells, strict=True):
        assert re.fullmatch(pattern=r"[A-Za-z0-9_\-()]+", string=party)
        cast, base, general, postal, total = map(int, row[:5])
        assert cast == ballots and base == valid and general + postal == total
        if party == "NOTA":
            none = total
        else:
            results.append((party, total))
    assert len({key for key, _ in results if key != "IND"}) == sum(key != "IND" for key, _ in results)
    assert sum(value for _, value in results) == valid
    assert 0 < valid + none <= ballots <= int(electors)
    assert results == sorted(results, key=lambda row: -row[1])
    assert len(results) >= 2 and results[0][1] > results[1][1]
    return Constituency(
        number=int(number), name=name, page=page, electors=int(electors),
        ballots=ballots, valid=valid, none=none, results=results,
    )


def main() -> None:
    text = original(file=DETAILED, code="33")
    assert sha256(text.encode()).hexdigest() == "40cb3c15acec7269cd82a1332518a399249e009280dd5b8a6e20630942a53d07"
    sur = " ".join(original(file=UNOPPOSED, code="02").split())
    national = " ".join(original(file=PARTIES, code="20").split())
    assert "UNOPPOSED ELECTION) BHARATIYA JANATA PARTY" in sur and "1786287" in sur
    places: dict[str, list[Constituency]] = {}
    votes: Counter[str] = Counter()
    won: Counter[str] = Counter()
    ran: Counter[str] = Counter()
    state = ""
    for head in HEAD.finditer(text):
        seat = election(text=text, header=head)
        if seat.number == 1:
            state = text[:head.start()].splitlines()[-1]
            assert state and state not in places
            places[state] = []
        places[state].append(seat)
        won[seat.results[0][0]] += 1
        for code, value in seat.results:
            votes[code] += value
            ran[code] += 1
    assert len(places) == 36 and won.total() == 542 and ran.total() == 8359
    for name, group in places.items():
        numbers = [seat.number for seat in group]
        expected = list(range(1, max(numbers) + 1))
        if name == "Gujarat":
            expected.remove(24)
        assert numbers == expected
    for code, name in {
        "AAAP": "Aam Aadmi Party",
        "BSP": "Bahujan Samaj Party",
        "BJP": "Bharatiya Janata Party",
        "CPI(M)": "Communist Party of India (Marxist)",
        "INC": "Indian National Congress",
        "NPEP": "National People's Party",
    }.items():
        assert name + f" {ran[code]} {won[code]} " in national
        assert f" {votes[code]} " in national
    assert won["KEC"] == 1 and won["KEC(M)"] == 0
    assert len(won) == 42 and votes["BJP"] == 235974144 and votes["INC"] == 136758952
    all_seats = [seat for group in places.values() for seat in group]
    electors = sum(seat.electors for seat in all_seats)
    ballots = sum(seat.ballots for seat in all_seats)
    valid = sum(seat.valid for seat in all_seats)
    none = sum(seat.none for seat in all_seats)
    assert electors == 977965560 and ballots == 646420869
    assert valid == votes.total() == 638990692 and none == 6371839
    assert f"-{electors}" in national and f"-{valid}" in national
    # The BJP received one unopposed seat. No votes or turnout are invented for it.
    won["BJP"] += 1
    assert won.total() == 543
    totals = {
        "electors": electors, "ballots": ballots, "valid": valid, "none": none,
        "parties": {code: [seats, votes[code]] for code, seats in won.most_common()},
        "detailed": BASE + DETAILED, "national": BASE + PARTIES, "surat": BASE + UNOPPOSED,
    }
    save(name="india", data=places)
    (OUT / "india-tally.json").write_text(
        data=json.dumps(obj=totals, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
    )
    print(f"{len(places)} states and territories, {len(all_seats)} contested seats, {ran.total():,} candidates")


if __name__ == "__main__":
    main()
