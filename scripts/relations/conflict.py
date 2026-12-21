# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/relations/conflict.py [--refresh] · UCDP, CC BY 4.0."""
from collections import Counter, defaultdict
from collections.abc import Iterator
from dataclasses import dataclass, field
from typing import NamedTuple

from openpyxl import load_workbook

from common import ATLAS, COUNTRIES, download, rows, save
from places import place, places

SOURCES = {
    "ucdp-cy.zip": "organizedviolencecy/organizedviolencecy-261-csv.zip",
    "ucdp-dyad.zip": "dyadic/ucdp-dyadic-261-csv.zip",
    "ucdp-actors.zip": "actor/ucdp-actor-261-csv.zip",
    "ged.zip": "ged/ged261-csv.zip",
    "ucdp-esd.xlsx": "extsup/ESD/ucdp-esd-ty-181.xlsx",
    "ucdp-peace.xlsx": "peace/ucdp-peace-agreements-222.xlsx",
}
FILES = {name: download(name=name, url="https://ucdp.uu.se/downloads/" + rel) for name, rel in SOURCES.items()}
POPULATION: dict[str, list[int | None]] = {
    row["id"]: row["series"].get("SP.POP.TOTL", []) for row in ATLAS["rows"]
}
POPULATION["WLD"] = ATLAS["world"]["SP.POP.TOTL"]
GEO_PERIOD = range(1989, 2026)


def xlsx(*, name: str) -> Iterator[dict[str, str]]:
    workbook = load_workbook(filename=FILES[name], read_only=True, data_only=True)
    records = workbook.active.iter_rows(values_only=True)
    headers = [str(col) for col in next(records)]
    for cells in records:
        yield {key: "" if value is None else str(value).strip() for key, value in zip(headers, cells, strict=True)}
    workbook.close()


class Incident(NamedTuple):
    kind: int
    dyad: int
    a: int
    b: int
    first: str
    second: str


@dataclass
class Figures:
    best: int = 0
    low: int = 0
    high: int = 0
    civil: int = 0
    unknown: int = 0
    categories: list[int] = field(default_factory=lambda: [0, 0, 0])

    def add(self, *, row: dict[str, str]) -> None:
        self.best += int(row["best"])
        self.low += int(row["low"])
        self.high += int(row["high"])
        self.civil += int(row["deaths_civilians"])
        self.unknown += int(row["deaths_unknown"])
        self.categories[int(row["type_of_violence"]) - 1] += int(row["best"])

    def pack(self, *, key: str, year: int) -> list[int | None]:
        pop = POPULATION.get(key, [])
        # District subsets in UCDP 666 differ from WDI national denominators.
        valid = key not in {"ISR", "PSE"} and 0 <= year - 2015 < len(pop)
        return [self.best, self.low, self.high, *self.categories, self.civil, self.unknown,
                pop[year - 2015] if valid else None]


@dataclass
class Local:
    total: Figures = field(default_factory=Figures)
    actors: defaultdict[Incident, Figures] = field(default_factory=lambda: defaultdict(Figures))
    regions: Counter[str] = field(default_factory=Counter)


def read_events(*, countries: list[dict[str, str]]) -> dict[str, set[int]]:
    cy = {(int(r["country_id"]), int(r["year"])): r for r in countries}
    confirmed: defaultdict[tuple[int, int], Figures] = defaultdict(Figures)
    world: defaultdict[int, Figures] = defaultdict(Figures)
    local: defaultdict[tuple[str, int], Local] = defaultdict(Local)
    for code, year in cy:
        # CY supplies explicit zeroes even for places with no GED events.
        key = place(code=code, year=year)
        if key in COUNTRIES:
            local[key, year] = Local()
        if code == 666:
            local["PSE", year] = Local()

    events = 0
    for row in rows(path=FILES["ged.zip"]):
        events += 1
        year, code = int(row["year"]), int(row["country_id"])
        assert (code, year) in cy, (code, year)
        confirmed[code, year].add(row=row)
        world[year].add(row=row)
        key = place(code=code, year=year)
        region = row["adm_1"].strip()
        if code == 666:
            if region in {"Gaza Strip", "West Bank"}:
                key = "PSE"
            elif not region:
                continue  # included only in world and source totals
            else:
                assert region in {"Central district", "Haifa district", "Jerusalem district", "Northern district",
                                  "Southern district", "Tel Aviv district"}, region
        if key not in COUNTRIES:
            continue
        data = local[key, year]
        data.total.add(row=row)
        incident = Incident(kind=int(row["type_of_violence"]), dyad=int(row["dyad_new_id"]),
                            a=int(row["side_a_new_id"]), b=int(row["side_b_new_id"]),
                            first=row["side_a"].strip(), second=row["side_b"].strip())
        data.actors[incident].add(row=row)
        data.regions[region or "District unassigned"] += int(row["best"])

    # Check every country-year, every class and every direct-fatality interval.
    for (code, year), row in cy.items():
        numbers = confirmed[code, year]
        for kind, prefix in enumerate(("sb", "ns", "os")):
            assert numbers.categories[kind] == int(row[prefix + "_total_deaths_best"]), (code, year, kind)
        for column in ("best", "low", "high"):
            assert getattr(numbers, column) == int(row["cumulative_total_deaths_in_orgvio_" + column]), (code, year, column)
        assert numbers.civil == int(row["cumulative_total_deaths_civilians_in_orgvio"])
        assert numbers.unknown == int(row["cumulative_total_deaths_unknown_in_orgvio"])
        assert numbers.civil + numbers.unknown <= numbers.best

    assert len(cy) == 7132 and world[2025].best == 245464
    print(f"Matched {events:,} GED records to every one of {len(cy):,} country-years.")
    totals: defaultdict[str, dict[int, list[int | None]]] = defaultdict(dict)
    detail: dict[str, dict[int, object]] = {key: {} for key in COUNTRIES}
    for year in GEO_PERIOD:
        totals["WLD"][year] = world[year].pack(key="WLD", year=year)
        totals["GW666"][year] = confirmed[666, year].pack(key="GW666", year=year)
    event_actors: defaultdict[str, set[int]] = defaultdict(set)
    for (key, year), item in sorted(local.items()):
        totals[key][year] = item.total.pack(key=key, year=year)
        if item.actors:
            for record in item.actors:
                event_actors[key].update((record.a, record.b))
            detail[key][year] = {
                "actors": [[*record, f.best, f.low, f.high, f.civil, f.unknown] for record, f in item.actors.items()],
                "regions": item.regions.most_common(),
            }
            assert sum(item.regions.values()) == item.total.best
    assert len(totals["WLD"]) == 37
    print(f"Coverage · {len(totals)-2} places with deaths series, {sum(2025 in totals[key] for key in COUNTRIES if key in totals)} in 2025.")
    save(name="deaths", data=totals)
    save(name="events", data=detail)
    return event_actors



class Archive:
    """One file per place for browsing the record, never for summing across places."""

    def __init__(self) -> None:
        self.campaigns: list[dict[str, object]] = []
        self.support: list[dict[str, object]] = []
        self.treaties: list[dict[str, object]] = []
        self.ids: set[int] = set()

    def payload(self, *, actors: dict[int, tuple[str, str]]) -> dict[str, object]:
        return {
            "campaigns": self.campaigns,
            "support": self.support,
            "treaties": self.treaties,
            "actors": {k: actors[k] for k in sorted(self.ids) if k in actors},
        }


def actors_list(*, value: str) -> list[int]:
    return [int(part) for part in value.split(",") if part.strip()]


def read_history(*, countries: list[dict[str, str]], event_actors: dict[str, set[int]]) -> None:
    base_names = {r["country"]: int(r["country_id"]) for r in countries}
    base_names.update({"East Germany": 265, "South Yemen": 680, "Madagascar": 580, "South Vietnam": 817})
    archive = {key: Archive() for key in COUNTRIES}
    actors = {
        int(r["ActorId"]): (r["NameData"].strip(), r["NameOrigFullEng"].strip())
        for r in rows(path=FILES["ucdp-actors.zip"], encoding="cp1252")
        # Original titles are not necessarily today's names. For a renamed
        # organization retain only the label attached to the event itself.
        if r["ActorId"] and r["NameChange"] == "0"
        and r["NameOrigFullEng"].strip().lower() not in ("", "n/a", "na", r["NameData"].strip().lower())
    }
    for key, ids in event_actors.items():
        archive[key].ids.update(ids)

    campaigns = 0
    for row in rows(path=FILES["ucdp-dyad.zip"]):
        campaigns += 1
        year = int(row["year"])
        geo = places(field=row["gwno_loc"], year=year)
        a = places(field=row["gwno_a"], year=year)
        b = places(field=row["gwno_b"], year=year)
        supporting_a = places(field=row["gwno_a_2nd"], year=year)
        supporting_b = places(field=row["gwno_b_2nd"], year=year)
        first = actors_list(value=row["side_a_id"])
        second = actors_list(value=row["side_b_id"])
        subject = ["", row["territory_name"].strip() or "Territory", "Government",
                   "Government and " + (row["territory_name"].strip() or "territory")][int(row["incompatibility"])]
        record = {
            "id": int(row["dyad_id"]), "conflict": int(row["conflict_id"]), "year": year,
            "type": int(row["type_of_conflict"]), "first": row["side_a"].strip(), "second": row["side_b"].strip(),
            "aIds": first, "bIds": second, "a": a, "b": b, "aTroops": supporting_a, "bTroops": supporting_b,
            "location": row["location"].strip(), "geo": geo, "subject": subject,
            "intensity": int(row["intensity_level"]),
        }
        keys = set(geo + a + b + supporting_a + supporting_b)
        if row["territory_name"].strip() == "Palestine":
            keys.add("PSE")  # indexed by subject too, never inferred as a government
        for key in keys & archive.keys():
            archive[key].campaigns.append(record)
            archive[key].ids.update(first + second)

    support = 0
    disagreements = 0
    for row in xlsx(name="ucdp-esd.xlsx"):
        if (row["active"], row["ext_sup"], row["ext_elements"], row["ext_alleged"]) != ("1", "1", "0", "0"):
            continue
        support += 1
        year = int(row["year"])
        geo = places(field=row["gwno_a"], year=year) + places(field=row["gwno_b"], year=year)
        source = ""
        if row["ext_nonstate"] == "0":
            source = place(code=base_names[row["ext_name"].removeprefix("Government of ")], year=year)
        targets = []
        if row["actor_nonstate"] == "0":
            targets = [place(code=base_names[s.removeprefix("Government of ")], year=year)
                       for s in row["actor_name"].split(", ")]
        kinds = "".join(letter for letter in "xpywmtfilou" if row["ext_" + letter] == "1")
        # 40 ext_sum values disagree with the individual fields in 18.1.
        # Show explicit flags only. No counts of support types or composite score.
        assert kinds
        disagreements += int(len(kinds) != int(row["ext_sum"]))
        record = {
            "id": int(row["id"]), "year": year, "location": row["location"],
            "from": row["ext_name"], "to": row["actor_name"], "against": row["oppo_name"],
            "fromId": int(row["ext_id"]), "toId": int(row["actor_id"]), "againstId": int(row["oppo_id"]),
            "source": source, "targets": targets,
            "kinds": kinds, "coalition": (row["ext_coalition_name"] or "Coalition") if row["ext_coalition"] == "1" else "",
        }
        keys = set(geo + [source] + targets)
        if row["location"] == "Israel: Palestine":
            keys.add("PSE")
        for key in keys & archive.keys():
            archive[key].support.append(record)
            archive[key].ids.update(int(row[field]) for field in ("actor_id", "oppo_id", "ext_id"))

    treaties = 0
    for row in xlsx(name="ucdp-peace.xlsx"):
        treaties += 1
        year = int(row["year"])
        assert not row["linktofulltextagreement"] or row["linktofulltextagreement"].startswith("https://ucdp.uu.se/")
        record = {
            "id": int(row["paid"]), "date": row["pa_date"], "name": row["pa_name"],
            "signatories": row["actor_name"], "text": row["linktofulltextagreement"],
        }
        keys = set(places(field=row["gwno"], year=year))
        if "Palestine" in row["conflict_name"]:
            keys.add("PSE")
        for key in keys & archive.keys():
            archive[key].treaties.append(record)

    assert (campaigns, support, treaties, disagreements) == (3518, 8192, 374, 40)
    print(f"{campaigns:,} dyad-years, {support:,} confirmed support rows, {treaties} agreements.")
    save(name="history", data={key: entry.payload(actors=actors) for key, entry in archive.items()})


if __name__ == "__main__":
    atlas_rows = list(rows(path=FILES["ucdp-cy.zip"]))
    actor_ids = read_events(countries=atlas_rows)
    read_history(countries=atlas_rows, event_actors=actor_ids)
