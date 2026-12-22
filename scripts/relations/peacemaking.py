"""Aggregate PA-X country/entity tags by year, with separate stage and topic counts.

uv run --python 3.13 scripts/relations/peacemaking.py

Bell, C. & Badanjak, S. (2019), Journal of Peace Research 56(3), 452–466.
https://doi.org/10.1177/0022343318819123 · PA-X v10, Bell et al. (2026).
Database conceived by Professor Christine Bell. Copyright and database
right belong to the University of Edinburgh. CC BY-NC-SA 4.0.
https://www.peaceagreements.org/media/documents/Terms_of_Use.pdf
This output contains aggregate counts, no documents or individual records.
"""
import csv
import html
import re
from collections import Counter
from datetime import date
from hashlib import sha256

from common import COUNTRIES, download, save

DIRECTORY = "https://www.peaceagreements.org/"
URL = DIRECTORY + "cms/documents/4482/pax_data_2257_agreements_20-07-26.csv"
SEARCH = DIRECTORY + "agreements/search/"
SHA = "4f94f6ae001becca2d2b0918754ac88fb3e33c237167f00ac359c4e2e6db1783"

TAGS = {name: key for key, name in COUNTRIES.items()} | {
    "Cote d'Ivoire": "CIV", "Democratic Republic of Congo": "COD", "Republic of Congo": "COG",
    "Macedonia": "MKD", "East Timor": "TLS", "United States of America": "USA",
    "Palestine": "PSE", "Kosovo": "XKX",
}
STATUSES = ("Multiparty signed/agreed", "Unilateral document", "Status unclear", "Agreement with subsequent status")
SCOPE = ("Inter", "InterIntra", "Intra", "IntraLocal")
STAGES = ("Pre", "SubPar", "SubComp", "Imp", "Ren", "Cea", "Oth")
ISSUES = ("Ce", "SsrDdr", "SsrFf", "ImPK", "Ele", "Polps", "Terps", "Eps", "Mps", "GRa", "GRe", "GeWom",
          "GRef", "ProtCiv", "TjVic", "TjAm", "NatRes", "Wat")
FIELDS = ("all", *STATUSES, *SCOPE, *STAGES, *ISSUES)
CREDIT = {
    "source": "PA-X Peace Agreements Database v10 · University of Edinburgh · Professor Christine Bell",
    "study": "https://doi.org/10.1177/0022343318819123",
    "download": DIRECTORY + "downloads/",
    "rights": "© University of Edinburgh, copyright and database right. CC BY-NC-SA 4.0.",
    "license": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    "adaptation": "Atlas counts by year and country/entity tag, with each document counted once in global totals.",
}


def entities(*, label: str) -> set[str]:
    # The Con field matches the public country/entity search, including
    # Palestine and East Timor. Slashes inside a qualifier are part of its name.
    parts: list[str] = []
    start = depth = 0
    for i, char in enumerate(label):
        if char == "(":
            depth += 1
        elif char == ")":
            depth -= 1
        elif char == "/" and depth == 0:
            parts.append(label[start:i])
            start = i + 1
    assert depth == 0
    parts.append(label[start:])
    result: set[str] = set()
    for part in parts:
        if part in {"(Palestine)", "(East Timor)"}:
            part = part[1:-1]
        if part == "Yugoslavia (former)" or part.startswith("("):
            continue
        assert part in TAGS, part
        result.add(part)
    return result


def search_codes() -> dict[str, int]:
    page = download(url=SEARCH, name="pax-search").read_text(encoding="utf-8")
    selector = re.search(r'<select name="countries"[^>]*>(.*?)</select>', page, re.S)
    assert selector is not None
    options = re.findall(r'<option value="(\d+)"[^>]*>([^<]+)', selector[1])
    return {html.unescape(label): int(key) for key, label in options}


def build() -> None:
    raw = download(name="pax.csv", url=URL)
    assert sha256(raw.read_bytes()).hexdigest() == SHA
    codes = search_codes()
    years: dict[str, dict[int, list[int]]] = {}
    locations: dict[str, int] = {}
    seen: set[int] = set()
    skipped: Counter[str] = Counter()
    with raw.open(encoding="utf-8-sig", newline="") as stream:
        for record in csv.DictReader(stream):
            agid = int(record["AgtId"])
            assert agid not in seen
            seen.add(agid)
            year = date.fromisoformat(record["Dat"]).year
            assert 1990 <= year <= 2025
            labels = entities(label=record["Con"])
            if not labels:
                skipped[record["Con"]] += 1
            targets = {"WLD"}
            for label in sorted(labels):
                place = TAGS[label]
                assert place in COUNTRIES
                targets.add(place)
                locations[place] = codes[label]
            assert record["Stage"] in STAGES and record["Agtp"] in SCOPE and record["Status"] in STATUSES
            groups = {"all", record["Status"], record["Agtp"], record["Stage"]}
            for field in ISSUES:
                assert record[field] in {"0", "1", "2", "3"}
                if int(record[field]) > 0:
                    groups.add(field)
            for place in sorted(targets):
                totals = years.setdefault(place, {}).setdefault(year, [0] * len(FIELDS))
                for field in groups:
                    totals[FIELDS.index(field)] += 1
    print(len(seen), "documents", len(locations), "places", sum(len(y) for p, y in years.items() if p != "WLD"),
          "place-years", sum(t[0] for p, y in years.items() if p != "WLD" for t in y.values()), "place tags")
    print("No matching tag", skipped)
    print("Global totals", dict(zip(FIELDS, map(sum, zip(*years["WLD"].values(), strict=True)), strict=True)))
    assert len(seen) == 2257 and len(locations) == 106 and sum(skipped.values()) == 3
    assert sum(t[0] for p, y in years.items() if p != "WLD" for t in y.values()) == 2717
    assert len(set(locations.values())) == len(locations)
    save(name="peacemaking", data={"credit": CREDIT, "fields": FIELDS, "locations": locations, "years": years})


if __name__ == "__main__":
    build()
