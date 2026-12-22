"""Reported contributors to UN peacekeeping, by operation and month.

uv run --python 3.13 scripts/relations/peacekeeping.py

Giray, Burak (2023), doi:10.7910/DVN/QS5R6Z, file PKOivc.csv, CC0.
The archive is much wider than UN peacekeeping. Filter the operation names
and windows using the Dag Hammarskjöld Library's UN operations guide.
https://research.un.org/en/docs/peacekeeping/pkodocs

Do not reuse personnel counts or author scores. A positive contribution
in a monthly record is sufficient. Keep explicit zeros separately.
"""
import csv
from collections import Counter
from hashlib import sha256
from itertools import combinations
from typing import TypedDict

from common import COUNTRIES, download, save

FILE = "https://dataverse.harvard.edu/api/access/datafile/6930631"
SHA = "01469ac2e7f373ff23820232b823ad3610d741077fdf0c16b4a2aeacf5fda2b9"

# Dates are inclusive bounds for the archive, deliberately clipped at both
# ends to the data window. They are never presented as a mandate's lifespan.
# Use the UN guide's monthly header if it differs from a resolution date.
# In Angola and Somalia the source does not consistently distinguish phases.
OPERATIONS = """
MONUA 199706 199902 Angola
UNAVEM 199011 199706 Angola
ONUB 200405 200612 Burundi
UNTAC 199202 199309 Cambodia
UNAMIC 199110 199203 Cambodia
MINUSCA 201404 202002 Central African Republic
MINURCA 199803 200002 Central African Republic
MINURCAT 200709 201012 Central African Republic and Chad
ONUCA 199011 199201 Central America
UNOCI 200404 201706 Côte d’Ivoire
UNFICYP 199011 202002 Cyprus
MONUSCO 201007 202002 DR Congo
MONUC 199911 201006 DR Congo
ONUSAL 199105 199504 El Salvador
UNMEE 200007 200807 Ethiopia and Eritrea
UNMIK 199906 202002 Kosovo
UNPSG 199801 199810 Croatia
UNMOP 199602 200212 Prevlaka
UNTAES 199601 199801 Eastern Slavonia, Baranja and Western Sirmium
UNMIBH 199512 200212 Bosnia and Herzegovina
UNCRO 199503 199601 Croatia
UNPREDEP 199503 199902 North Macedonia
UNPROFOR 199202 199503 Former Yugoslavia
UNOMIG 199308 200906 Georgia
MINUGUA 199701 199705 Guatemala
MINUJUSTH 201710 201910 Haiti
MINUSTAH 200406 201710 Haiti
MIPONUH 199711 200003 Haiti
UNTMIH 199707 199711 Haiti
UNSMIH 199606 199707 Haiti
UNMIH 199309 199606 Haiti
UNMOGIP 199011 202002 India and Pakistan
UNIIMOG 199011 199102 Iran and Iraq
UNIKOM 199104 200310 Iraq and Kuwait
UNIFIL 199011 202002 Lebanon
UNMIL 200309 201803 Liberia
UNOMIL 199309 199709 Liberia
MINUSMA 201304 202002 Mali
UNTSO 199011 202002 Middle East
ONUMOZ 199212 199412 Mozambique
UNAMIR 199310 199603 Rwanda
UNOMUR 199306 199409 Uganda and Rwanda
UNAMSIL 199910 200512 Sierra Leone
UNOMSIL 199807 199910 Sierra Leone
UNOSOM 199204 199503 Somalia
UNMISS 201107 202002 South Sudan
UNAMID 200707 202002 Darfur
UNMIS 200503 201107 Sudan
UNISFA 201106 202002 Abyei
UNDOF 199011 202002 Golan Heights
UNSMIS 201204 201208 Syria
UNMOT 199412 200005 Tajikistan
UNMIT 200608 201212 Timor-Leste
UNMISET 200205 200505 Timor-Leste
UNTAET 199910 200205 Timor-Leste
MINURSO 199104 202002 Western Sahara
"""
ALIASES = {"ONUCI": "UNOCI", "UNAVEM II": "UNAVEM", "UNOSOM II": "UNOSOM"}
CODES = {name: key for key, name in COUNTRIES.items()} | {
    "Congo": "COG", "Cote d Ivoire": "CIV", "Czech Republic": "CZE", "Macedonia": "MKD",
    "The former Yugoslav Republic of Macedonia": "MKD", "Republic of Korea": "KOR",
    "Russian Federation": "RUS", "Swaziland": "SWZ", "United States of America": "USA",
}
# The contributor labels in PKOivc include the names of successor states
# even before independence. Leave the earlier observations unassigned.
SINCE = {"SRB": 200607, "RUS": 199201, "CZE": 199301, "SVK": 199301, "DEU": 199011}


class Mission(TypedDict):
    area: str
    members: dict[int, dict[str, int]]
    zeros: dict[int, dict[str, int]]


def build() -> None:
    limits: dict[str, tuple[int, int]] = {}
    book: dict[str, Mission] = {}
    for line in OPERATIONS.strip().splitlines():
        code, first, last, area = line.split(maxsplit=3)
        assert code not in limits
        limits[code] = (int(first), int(last))
        book[code] = {"area": area, "members": {}, "zeros": {}}
    raw = download(name="pko3-ivc.csv", url=FILE)
    assert sha256(raw.read_bytes()).hexdigest() == SHA
    audit: Counter[str] = Counter()
    skipped: Counter[str] = Counter()
    seen: set[tuple[str, str, int]] = set()
    with raw.open(encoding="utf-8-sig", newline="") as stream:
        for item in csv.DictReader(stream):
            code = ALIASES.get(item["Mission"], item["Mission"])
            place = CODES[item["Contributor"]]
            y, m, d = (int(n) for n in item["date"].split("-"))
            date = y * 100 + m
            assert 199011 <= date <= 202002 and 1 <= m <= 12 and d == 1 and int(item["year"]) == y
            total = int(item["Total"])
            assert total == sum(int(item[k]) for k in ("Military", "Civilians", "Police"))
            if code not in limits:
                audit["outside selected operations"] += 1
                continue
            if not limits[code][0] <= date <= limits[code][1]:
                audit["outside UN date bounds"] += 1
                skipped[code] += 1
                continue
            if date < SINCE.get(place, 0):
                audit["predecessors"] += 1
                continue
            key = (place, code, date)
            assert key not in seen, key
            seen.add(key)
            bucket = "members" if total > 0 else "zeros"
            audit[bucket] += 1
            by_month = book[code][bucket].setdefault(y, {})
            by_month[place] = by_month.get(place, 0) | 1 << (m - 1)
    pairs: set[tuple[str, str]] = set()
    months: set[tuple[str, int, int]] = set()
    contributors: set[str] = set()
    for code, record in book.items():
        assert record["members"]
        for y, members in record["members"].items():
            contributors.update(members)
            for month in range(12):
                if any(v & 1 << month for v in members.values()):
                    months.add((code, y, month))
            for a, b in combinations(sorted(members), 2):
                if members[a] & members[b]:
                    pairs.add((a, b))
    print("Other-month records", skipped)
    print(audit)
    print(len(contributors), "places", len(book), "operations", len(months), "mission months", len(pairs), "pairs")
    assert audit == {"members": 152208, "zeros": 23, "predecessors": 227,
                     "outside UN date bounds": 997, "outside selected operations": 8543}
    assert (len(contributors), len(book), len(months), len(pairs)) == (156, 56, 5200, 9005)
    save(name="peacekeeping", data=dict(sorted(book.items())))


if __name__ == "__main__":
    build()
