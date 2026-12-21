# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""Directed annual mission register. Moyer et al., Diplometrics v3, CC0.

Run uv run scripts/relations/missions.py. The grade is the recorded post,
not the combined LOR index. A withdrawal always supersedes the rank.
"""
import hashlib
from collections import Counter
from openpyxl import load_workbook
from common import COUNTRIES, download, save

SOURCE = "https://dataverse.harvard.edu/api/access/datafile/14399998?format=original"
SHA = "8c76fa5b94f4e3107a3ab70af338890ae6c840555e37ee1c7817332a755a3f62"
CODES = {name: code for code, name in COUNTRIES.items()} | {
    "Cabo Verde": "CPV", "Congo-Brazzaville": "COG", "Congo-Kinshasa": "COD",
    "Czech Republic": "CZE", "Côte d'\x92Ivoire": "CIV", "Gambia, The": "GMB",
    "Holy See (Vatican)": "VAT", "Korea, Democratic People's Republic of": "PRK",
    "Korea, Republic of": "KOR", "Lao People's Democratic Republic": "LAO",
    "Macedonia": "MKD", "Micronesia, Federated States of": "FSM",
    "Swaziland": "SWZ", "Viet Nam": "VNM",
}
SKIP = {
    "Cook Islands", "Czechoslovakia", "German Democratic Republic", "Niue",
    "Northern Cyprus, Turkish Republic of", "Serbia and Montenegro",
    "Viet Nam, Democratic Rep", "Viet Nam, Republic of",
    "Yemen, People's Democratic Republic of", "Yugoslavia",
}
SINCE = {"RUS": 1992, "VNM": 1976, "YEM": 1991}
type Spell = list[int]


def code_for(*, label: str, year: int) -> str:
    if label in SKIP:
        return ""
    code = CODES[label]
    assert code in COUNTRIES, (label, code)
    return code if year >= SINCE.get(code, 1960) else ""


def annual_posts() -> dict[tuple[str, str], list[tuple[int, int, int]]]:
    path = download(name="drd.xlsx", url=SOURCE)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == SHA
    workbook = load_workbook(filename=path, read_only=True)
    records = workbook.active.iter_rows(values_only=True)
    assert next(records) == (
        "Destination", "DestinationRegion", "DestinationSubregion",
        "SendingCountry", "SendingRegion", "SendingSubregion",
        "Year", "Location", "Embassy", "Focus", "EmbassyFocus", "LOR",
    )
    pairs: dict[tuple[str, str], list[tuple[int, int, int]]] = {}
    totals: Counter[int] = Counter()
    retained: Counter[int] = Counter()
    for dest, _, _, sender, _, _, year, location, rank, focus, combined, _ in records:
        assert dest == location and sender != dest
        assert 1960 <= year <= 2025 and rank in range(1, 7) and focus in range(1, 4)
        assert combined == rank * 10 + focus
        totals[year] += 1
        a, b = code_for(label=sender, year=year), code_for(label=dest, year=year)
        if not a or not b:
            continue
        assert a != b
        retained[year] += 1
        pairs.setdefault((a, b), []).append((year, rank, focus))
    workbook.close()
    assert totals.total() == 464054 and totals[2025] == 10281 and len(totals) == 66
    print(f"{retained.total():,}/{totals.total():,} directed years, {len(pairs):,} directions")
    print(f"{retained[2025]:,}/{totals[2025]:,} directed years in 2025")
    return pairs


def convert() -> None:
    result: dict[str, dict[str, dict[str, list[Spell]]]] = {
        code: {"sent": {}, "received": {}} for code in sorted(COUNTRIES)
    }
    for (a, b), entries in sorted(annual_posts().items()):
        spells: list[Spell] = []
        for year, rank, focus in sorted(entries):
            if spells:
                last = spells[-1]
                assert last[1] < year
                if last[1] == year - 1 and last[2:] == [rank, focus]:
                    last[1] = year
                    continue
            spells.append([year, year, rank, focus])
        result[a]["sent"][b] = spells
        result[b]["received"][a] = spells
    print(sum(bool(f["sent"] or f["received"]) for f in result.values()), "places")
    save(name="missions", data=result)


if __name__ == "__main__":
    convert()
