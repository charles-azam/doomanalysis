# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""uv run scripts/relations/switzerland.py [--refresh]

Swiss Federal Statistical Office, Politics. © FSO 2026.
Swissvotes (2026), Année Politique Suisse, University of Bern. CC BY 4.0.
Federal Chancellery, Federal Councillors, Party, Canton, Terms.
"""
import csv
import json
import subprocess
import sys
from collections import Counter
from datetime import datetime
from decimal import Decimal
from hashlib import sha256
from itertools import product
from pathlib import Path
from typing import NotRequired, TypedDict, cast
from urllib.parse import quote

from common import CACHE, download, save

POLLS = "1703030000_100"
VOTE = "1702020000_104"
SEAT = "1702020000_103"
SWISSVOTES = "https://swissvotes.ch/page/dataset/swissvotes_dataset.csv"
MEMBERS = "PREFIX cube: <https://cube.link/> PREFIX s: <http://schema.org/> SELECT ?person ?given ?family ?party ?canton ?start ?end WHERE { <https://politics.ld.admin.ch/fc/cube-councillor> cube:observationSet/cube:observation ?obs. ?obs s:actor ?person; s:memberOf ?party; s:addressRegion ?canton; s:startDate ?start. ?person s:familyName ?family; s:givenName ?given. OPTIONAL { ?obs s:endDate ?end } } ORDER BY ?start ?person"
ROSTER = "https://cached.lindas.admin.ch/query?query=" + quote(MEMBERS, safe="") + "&format=application%2Fsparql-results%2Bjson"
TOOL = "https://ogd-static.voteinfo-app.ch/v1/ogd/sd-t-17-02-{}-eidgAbstimmung.json"
LATEST = {"sep": "20260927", "nov": "20261129"}
CANTONS = "ZH BE LU UR SZ OW NW GL ZG FR SO BS BL SH AR AI SG GR AG TG TI VD VS NE GE JU".split()
HALF = {"OW", "NW", "BS", "BL", "AR", "AI"}
GROUPS = ["br-pos", "nr-pos", "sr-pos"] + [
    "p-" + code for code in "svp sps fdp mitte cvp bdp gps glp evp sbv sgb sav sgv".split()
]
DIGESTS = {
    "swissvotes.csv": "81b6291dadc75a27cb3186c14469709d7644869e5dc2b14cb9f990311786ea77",
    "swiss-results-1702020000_103.json": "9ad11f92c2cd47009b0a70b49e267cb9f2ffbd2dbf36d92dc847088d7c5de34e",
    "swiss-results-1702020000_104.json": "44ea6d46c8409d9b4fada7d192fdc09eb7e0f90e4fdf948b2c3e35db30203ff2",
    "swiss-full-1703030000_100.json": "ec2f70cfcee3eb5f1fa0683aa2367a2ac7a1b0c970184b387d282d55e9b25c67",
    "swiss-pct-1703030000_100.json": "218fd0332ba6ad8eb24bc550379f05b6ae0cb9df9e19a7728e12f091fd92f561",
    "swiss-sep.json": "a73eaa0b9571af73d1d65ec77a7f19f25ba99ca3a8b874e4a954a0c13820e737",
    "swiss-nov.json": "8f46567ba3242ddb5a28936ec02f66f6babb67eda8ddefb5c24cd7ea49c89176",
    "swiss-names.csv": "c2f8435e5cd1013a4085262e68d2e75e2d933f6802f05c590884427ca201e147",
}


def pinned(*, file: Path) -> Path:
    assert sha256(file.read_bytes()).hexdigest() == DIGESTS[file.name], file.name
    return file


class Variable(TypedDict):
    category: dict[str, dict[str, int]]


class DataCube(TypedDict):
    id: list[str]
    dimension: dict[str, Variable]
    value: list[float | int | None]


type Cube = dict[tuple[str, ...], float | int | None]
type Source = dict[str, str]


def table(*, sheet: str, dimensions: list[str], fields: str = "", code: str = "results") -> Cube:
    # Split the ballots into two requests under PX-Web's 100,000 cell cap.
    filename = CACHE / f"swiss-{code}-{sheet}.json"
    if "--refresh" in sys.argv or not filename.exists():
        query = [{
            "code": field,
            "selection": ({"filter": "item", "values": list(fields)}
                          if fields and field == dimensions[-1] else {"filter": "all", "values": ["*"]}),
        } for field in dimensions]
        body = json.dumps(obj={"query": query, "response": {"format": "json-stat2"}}, separators=(",", ":"))
        endpoint = f"https://www.pxweb.bfs.admin.ch/api/v1/de/px-x-{sheet}/px-x-{sheet}.px"
        temp = filename.with_suffix(".json.part")
        subprocess.run(args=["curl", "--silent", "--show-error", "--fail", "--location", "--max-time", "120",
                             "--retry", "2", "--header", "Content-Type: application/json", "--data-binary", body,
                             "--output", str(temp), endpoint], check=True)
        temp.replace(filename)
    data = cast(DataCube, json.loads(pinned(file=filename).read_text(encoding="utf-8")))
    assert data["id"] == dimensions
    axes = []
    for field in dimensions:
        index = data["dimension"][field]["category"]["index"]
        axes.append(sorted(index, key=index.__getitem__))
    assert axes[0] == ["CH", *CANTONS]
    return dict(zip(product(*axes), data["value"], strict=True))


class Return(TypedDict):
    gebietAusgezaehlt: bool
    jaStimmenAbsolut: int
    neinStimmenAbsolut: int
    gueltigeStimmen: int
    eingelegteStimmzettel: int
    anzahlStimmberechtigte: int
    jaStimmenInProzent: float
    stimmbeteiligungInProzent: float


class Region(TypedDict):
    geoLevelnummer: str
    resultat: Return


class Provisional(TypedDict):
    vorlagenId: int
    vorlageBeendet: bool
    provisorisch: bool
    vorlageAngenommen: bool
    doppeltesMehr: bool
    staende: dict[str, int]
    resultat: Return
    kantone: list[Region]


class Swiss(TypedDict):
    vorlagen: list[Provisional]


class ElectionDay(TypedDict):
    abstimmtag: str
    timestamp: str
    schweiz: Swiss


def preliminary(*, data: Cube) -> dict[str, Provisional]:
    recent: dict[str, Provisional] = {}
    for key, stamp in LATEST.items():
        path = pinned(file=download(name=f"swiss-{key}.json", url=TOOL.format(stamp)))
        source = cast(ElectionDay, json.loads(path.read_text(encoding="utf-8")))
        assert source["abstimmtag"] == stamp
        for vote in source["schweiz"]["vorlagen"]:
            number = str(vote["vorlagenId"])
            assert vote["vorlageBeendet"] and vote["provisorisch"]
            assert ("CH", number, "5") not in data and len(vote["kantone"]) == 26
            recent[number] = vote
            counts = {CANTONS[int(row["geoLevelnummer"])-1]: row["resultat"] for row in vote["kantone"]}
            assert set(counts) == set(CANTONS)
            for canton, record in (counts | {"CH": vote["resultat"]}).items():
                assert record["gebietAusgezaehlt"]
                values = [record["anzahlStimmberechtigte"], record["eingelegteStimmzettel"],
                          record["stimmbeteiligungInProzent"], record["gueltigeStimmen"],
                          record["jaStimmenAbsolut"], record["neinStimmenAbsolut"], record["jaStimmenInProzent"]]
                for i, value in enumerate(values, start=1):
                    data[canton, number, str(i)] = value
    assert len(recent) == 6
    return recent


type Tally = tuple[int, int, int | None, int | None]


class Issue(TypedDict):
    number: int
    date: str
    title: str
    fr: NotRequired[str]
    kind: int
    cantonRule: bool
    positions: str
    chambers: list[int | None]
    returns: dict[str, Tally]
    exceptions: NotRequired[list[str]]
    original: NotRequired[tuple[int, int]]
    valid: NotRequired[dict[str, int]]
    provisional: NotRequired[bool]
    published: NotRequired[float]


def party_code(*, value: str) -> str:
    table = {"9999": "-", ".": "?", "": "?", "66": "n"}
    assert value in table or value in {"1", "2", "3", "4", "5"}
    return table.get(value, value)


def integer(*, value: float | int | None) -> int:
    assert isinstance(value, int)
    return value


def tally(*, data: Cube, number: str, name: str, year: int) -> Tally:
    yes = integer(value=data[name, number, "5"])
    no = integer(value=data[name, number, "6"])
    share = data[name, number, "7"]
    assert yes >= 0 and no >= 0 and share is not None
    assert abs(100 * yes / (yes + no) - share) <= 0.00501, (number, name)
    # Early electronic extracts have missing turnout and six national ballot
    # counts below valid votes. Keep the two vote counts in those years.
    if year < 1910:
        return yes, no, None, None
    electorate = integer(value=data[name, number, "1"])
    cast_votes = integer(value=data[name, number, "2"])
    turnout = data[name, number, "3"]
    assert turnout is not None and electorate >= cast_votes >= yes + no
    assert abs(100 * cast_votes / electorate - turnout) <= 0.00501, (number, name, turnout)
    return yes, no, cast_votes, electorate


def proposals() -> list[Issue]:
    dimensions = ["Kanton", "Datum und Vorlage", "Ergebnis"]
    data = table(sheet=POLLS, dimensions=dimensions, fields="12456", code="full")
    data.update(table(sheet=POLLS, dimensions=dimensions, fields="37", code="pct"))
    recent = preliminary(data=data)
    raw = pinned(file=download(name="swissvotes.csv", url=SWISSVOTES))
    with raw.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream, delimiter=";"))
    issues: list[Issue] = []
    divergent: Counter[str] = Counter()
    for row in rows:
        number = str(int(Decimal(row["anr"]) * 10))
        date = datetime.strptime(row["datum"], "%d.%m.%Y").date()
        if date.year > 2026 or date.year < 1866 or row["rechtsform"] == "5":
            continue  # future votes, 1848 constitution and subsidiary preference questions
        assert row["swissvoteslink"] == f"https://swissvotes.ch/vote/{int(number)/10:.2f}"
        participants = CANTONS if date.year >= 1979 else CANTONS[:-1]
        counts = {name: tally(data=data, number=number, name=name, year=date.year)
                  for name in ["CH", *participants]}
        national = counts["CH"]
        for i, value in enumerate(national):
            if value is not None:
                assert value == sum(counts[region][i] or 0 for region in participants), (number, i)
        issue = Issue(
            number=int(number), date=date.isoformat(), kind=int(row["rechtsform"]),
            title=row["titel_kurz_e"] or row["titel_kurz_f"], cantonRule=row["stand"] != "3",
            positions="".join(party_code(value=row[key]) for key in GROUPS),
            chambers=[int(row[key]) if row[key].isnumeric() else None for key in ("nrja", "nrnein", "srja", "srnein")],
            returns=counts,
        )
        if row["titel_kurz_e"] and row["titel_kurz_f"] != issue["title"]:
            issue["fr"] = row["titel_kurz_f"]
        if row["volkja"].isdigit() and row["volknein"].isdigit():
            original = (int(row["volkja"]), int(row["volknein"]))
            if original != national[:2]:
                issue["original"] = original
        # The FSO yes percentage is yes / (yes + no). Paired questions
        # before 1987 could use a different legal denominator. Retain the
        # reported canton decisions and the old ballot base separately.
        valid = integer(value=data["CH", number, "4"])
        if date.year < 1987 and valid != national[0] + national[1]:
            issue["valid"] = {name: integer(value=data[name, number, "4"]) for name in counts}
        yes_cantons = 0.0
        exceptions = []
        for region in participants:
            yes, no = counts[region][:2]
            status = row[region.lower() + "-annahme"]
            base = issue["valid"][region] if "valid" in issue else yes + no
            accepted = yes * 2 > base
            if status in {"1", "0"} and (status == "1") != accepted:
                assert status == "1" and "valid" in issue
                exceptions.append(region)
                accepted = True
            if accepted:
                yes_cantons += 0.5 if region in HALF else 1
        if exceptions:
            issue["exceptions"] = exceptions
        popular = 2 * national[0] > (valid if "valid" in issue else national[0] + national[1])
        regional = 2 * yes_cantons > (23 if date.year >= 1979 else 22)
        assert popular == (row["volk"] == "1")
        if issue["cantonRule"]:
            assert regional == (row["stand"] == "1")
            if regional != popular:
                divergent["popular" if popular else "cantonal"] += 1
        approved = popular and (regional or not issue["cantonRule"])
        assert approved == (row["annahme"] == "1"), number
        if number in recent:
            report = recent[number]
            assert report["doppeltesMehr"] == issue["cantonRule"] and report["vorlageAngenommen"] == approved
            assert report["staende"]["jaStaendeGanz"] + report["staende"]["jaStaendeHalb"] / 2 == yes_cantons
            issue["provisional"] = True
            reported = float(row["volkja-proz"])
            if abs(100 * national[0] / (national[0] + national[1]) - reported) > 0.00501:
                issue["published"] = reported
        issues.append(issue)
    assert len(issues) == len({row["number"] for row in issues}) == 709
    assert divergent == {"popular": 10, "cantonal": 4}
    assert [(row["number"], row["exceptions"]) for row in issues if "exceptions" in row] == [
        (1262, ["NE"]), (3111, ["GR"])]
    print(f"{len(issues)} proposals, {sum('original' in row for row in issues)} alternate Swissvotes totals.")
    return issues


# The federal archive uses one party field per person. Apply dated party
# changes only where documented by the Federal Chancellery manual, p. 43.
# https://www.bk.admin.ch/dam/en/sd-web/jbupsaI8QYZy/der_bund_kurz_erklaert_2020.pdf#page=43
PARTY = {"12": "3", "13": "4", "14": "2", "15": "1", "1551": "32", "1586": "34"}


def cabinet(*, roster: list[Source], year: int) -> dict[str, list[str]]:
    date = str(year + 1) + "-01-01"
    members: dict[str, list[str]] = {}
    for member in roster:
        if member["start"] > date or (member["end"] and member["end"] < date):
            continue
        key = member["person"].split("/")[-1]
        party = PARTY[member["party"].split("/")[-1]]
        if year <= 2007 and key in {"eveline-widmer-schlumpf", "samuel-schmid"}:
            party = "4"
        if year == 2019 and key == "viola-amherd":
            party = "2"
        members.setdefault(party, []).append(member["given"] + " " + member["family"])
    expected = {"1": 2, "2" if year < 2023 else "34": 2 if year < 2003 else 1,
                "3": 2, "4": 1 if year < 2003 or year == 2011 else 2}
    if year == 2011:
        expected["32"] = 1
    assert {key: len(rows) for key, rows in members.items()} == expected, (year, members)
    return members


type ListTotal = tuple[float | None, int, int, int | None]
type Council = dict[str, dict[str, ListTotal]]


class Renewal(TypedDict):
    cabinet: dict[str, list[str]]
    regions: Council


def parliament() -> dict[int, Renewal]:
    results = table(sheet=VOTE, dimensions=["Kanton", "Jahr", "Partei", "Ergebnisse"])
    elected = table(sheet=SEAT, dimensions=["Kanton", "Jahr", "Partei", "Geschlecht", "Ergebnisse"], fields="2")
    members = pinned(file=download(name="swiss-names.csv", url=ROSTER))
    with members.open(encoding="utf-8-sig", newline="") as stream:
        roster = list(csv.DictReader(stream))
    assert len(roster) == 124
    parties = sorted({party for _, _, party, _ in results}, key=int)
    assert len(parties) == 25
    archive: dict[int, Renewal] = {}
    missing: set[tuple[str, int, str]] = set()
    for year in range(1971, 2024, 4):
        areas = CANTONS if year >= 1979 else CANTONS[:-1]
        regions: Council = {}
        for canton in ["CH", *areas]:
            labels: dict[str, ListTotal] = {}
            for party in parties:
                index = (canton, str(year), party)
                share = results[*index, "3"]
                votes = results[*index, "1"]
                seats = elected[*index, "Z", "2"]
                if seats is None:
                    assert share is None and votes is None
                    continue
                women = integer(value=elected[*index, "F", "2"])
                assert seats == women + integer(value=elected[*index, "M", "2"])
                if share is None:
                    missing.add((canton, year, party))
                if votes is not None:
                    assert canton != "CH"
                labels[party] = (share, integer(value=seats), women, None if votes is None else integer(value=votes))
            nr = sum(row[1] for row in labels.values())
            assert nr == elected[canton, str(year), "0", "Z", "2"] and nr >= 1
            overall = sum(row[0] or 0 for row in labels.values())
            assert len(labels) and (overall == 0 or abs(overall - 100) <= 0.00501 * len(labels)), (year, canton, overall)
            regions[canton] = labels
        assert sum(row[1] for row in regions["CH"].values()) == 200
        assert sum(row[1] for canton in areas for row in regions[canton].values()) == 200
        for field in (1, 2):
            by_party: Counter[str] = Counter()
            for canton in areas:
                for party, row in regions[canton].items():
                    # FSO national results combine the post-2009 Liberal
                    # party seats with FDP. Local returns keep both codes.
                    label = "1" if year >= 2011 and party == "5" else party
                    by_party[label] += integer(value=row[field])
            assert by_party == Counter({p: integer(value=row[field]) for p, row in regions["CH"].items()})
        archive[year] = Renewal(cabinet=cabinet(roster=roster, year=year), regions=regions)
    assert len(missing) == 9
    assert ("BE", 1999, "12") in missing
    print(f"{len(archive)} elections, {sum(len(e['regions']) - 1 for e in archive.values())} canton returns.")
    return archive


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    save(name="switzerland", data={"votes": proposals(), "parliament": parliament(), "groups": GROUPS})


if __name__ == "__main__":
    main()
