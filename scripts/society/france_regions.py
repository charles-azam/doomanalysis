# /// script
# requires-python = ">=3.13"
# dependencies = ["pyarrow==27.0.0"]
# ///
"""uv run scripts/society/france_regions.py

France RP2023. Distinct estimates by country of birth and previous residence.
The annual waves of the rolling census ask about 1 January of the preceding
year. No person-level records are exported. No missing cell becomes zero.
"""

from collections import defaultdict
from collections.abc import Iterator
from typing import TypedDict

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq

from source import atlas, source, write

INSEE = "https://www.insee.fr/fr/statistiques/fichier/"
FILES = {
    "frAgeByBirth": ("AGESEX_PAYSNAISS_R", "fc66f2c2c3cc7551878153433fff792e17a9ead53bb6fc7a113b4c0734beb01f"),
    "frDetailByBirth": ("AGESEX_PAYSNAISS_D", "d51c4a9d4efea4e0785c947040a62519798d39692fee774bcf03182646e02ac7"),
    "frWorkByBirth": ("EMPSTASEX_PAYSNAISS_R", "2df8d815c32b736b47798189e2d9e2d9c2695507bc566c7a5b0bec94417df4be"),
    "frWorkByStatus": ("AGESEXEMPSTA", "64077a52f01b48be5e10651fa646766d570ab2e9094eda42f36fe5aad08b7eef"),
}
COUNTRIES = {r["numeric"].lstrip("0"): r["id"] for r in atlas() if str(r["numeric"]).isdigit()}
AGES = ["_T", "Y_LT15", "Y15T24", "Y25T54", "Y_GE55"]
SEX = ["_T", "F", "M"]
ACTIVITY = ["_T", "1", "2", "31", "33", "35", "36"]
# Broad bins include exactly the named origin countries and disjoint
# remainders. Additional single-country rows come only from the detail file.
MATCH = {
    "_T": "all", "ROW": "rest", "EUR_OTH": "otherEurope", "UE27_OTH": "otherEU", "AFR_OTH": "otherAfrica",
}
PREVIOUS = ["France", "PRT", "ITA", "ESP", "otherEU", "otherEurope", "DZA", "MAR", "TUN", "otherAfrica", "TUR", "rest"]
type Value = int | None
type Series = list[Value]


class TableRow(TypedDict):
    GEO: str
    GEO_OBJECT: str
    OBS_STATUS: str
    OBS_VALUE: float
    AGE: str
    SEX: str
    EMPSTA_ENQ: str
    AREA_COUNTRY: str
    IMMI: str


class Census(TypedDict):
    residents: Series
    birth: dict[str, Series]
    activity: dict[str, Series]
    employment: dict[str, Series]
    previous: dict[str, Series]


def new_record() -> Census:
    return Census(residents=[None] * 15, birth={}, activity={}, employment={}, previous={})


def counts(*, name: str) -> Iterator[TableRow]:
    suffix, sha = FILES[name]
    file = source(
        name=name, url=f"{INSEE}9005331/DS_RP_TD_IMMI_{suffix}_PRINC_2023.parquet", sha=sha,
    )
    table = pq.read_table(file, filters=[("GEO_OBJECT", "in", ["FRANCE", "DEP"])], use_threads=False)
    for row in table.to_pylist():
        assert row["OBS_STATUS"] == "A" and row["TIME_PERIOD"].year == 2023 and row["OBS_VALUE"] >= 0
        if row["GEO"] != "FM":  # do not mix the separate metropolitan total with France excluding Mayotte
            yield row


def published(value: float) -> Value:
    # Insee's precision advice is more cautious below 500. Use one fixed rule
    # for direct census counts and for our weighted residence estimates.
    return round(value) if value > 500 else None


def population(*, places: dict[str, Census]) -> None:
    for row in counts(name="frWorkByStatus"):
        place = places[row["GEO"]]
        sex = SEX.index(row["SEX"])
        flag = row["IMMI"]
        status = row["EMPSTA_ENQ"]
        value = published(row["OBS_VALUE"])
        if flag == "_T" and row["AGE"] in AGES and status == "_T":
            place["residents"][sex * 5 + AGES.index(row["AGE"])] = value
        if row["AGE"] == "Y25T54" and status in ("_T", "1"):
            group = {"1": "immigrants", "0": "others", "_T": "total"}[flag]
            series = place["employment"].setdefault(group, [None] * 6)
            series[sex * 2 + int(status == "1")] = value
    assert len(places) == 101 and "976" not in places
    assert places["F"]["residents"][0] == 68094280
    for record in places.values():
        assert len(record["employment"]) == 3 and all(record["residents"])


def country(*, row: TableRow, detailed: bool = False) -> str | None:
    area = row["AREA_COUNTRY"]
    if area.isdigit():
        return COUNTRIES[area]
    if detailed and area in ("36_9", "AFR_OTH", "AME_OTH", "ASIA_OTH", "EUR_OTH", "UE27_OTH"):
        # "Other" in the detailed table excludes more countries than "other"
        # in the grouped one. Do not combine them under a common label.
        return None
    return MATCH[area]


def birthplace(*, places: dict[str, Census]) -> tuple[list[str], list[str]]:
    broad: set[str] = set()
    extra: set[str] = set()
    for detailed in [False, True]:
        level = "frDetailByBirth" if detailed else "frAgeByBirth"
        covered: set[str] = set()
        for row in counts(name=level):
            key = country(row=row, detailed=detailed)
            if not key:
                continue
            code = row["GEO"]
            covered.add(code)
            group = places[code]["birth"].setdefault(key, [None] * 15)
            idx = SEX.index(row["SEX"]) * 5 + AGES.index(row["AGE"])
            value = published(row["OBS_VALUE"])
            if detailed and key in broad:
                assert group[idx] == value
                continue
            group[idx] = value
            (extra if detailed else broad).add(key)
        assert len(covered) == (53 if detailed else 101)
        print(level, len(covered) - 1, "departments")
    assert len(broad) == 12 and len(extra) == 34
    for row in counts(name="frWorkByBirth"):
        key = country(row=row)
        assert key and row["AGE"] == "Y_GE15"
        cell = places[row["GEO"]]["activity"].setdefault(key, [None] * 21)
        cell[SEX.index(row["SEX"]) * 7 + ACTIVITY.index(row["EMPSTA_ENQ"])] = published(row["OBS_VALUE"])
    for record in places.values():
        assert set(record["activity"]) == broad and broad.issubset(record["birth"])
        for key in broad:
            for idx in range(3):
                group = record["birth"][key][idx * 5:idx * 5 + 5]
                work = record["activity"][key][idx * 7:idx * 7 + 7]
                if all(group):
                    assert abs(sum(v for v in group[1:] if v) - int(group[0] or 0)) <= 2
                if all(work):
                    assert abs(sum(v for v in work[1:] if v) - int(work[0] or 0)) <= 3
                if group[0] and group[1] and work[0]:
                    assert abs(group[0] - group[1] - work[0]) <= 1
    return sorted(broad), sorted(extra)


def weighted(*, places: dict[str, Census]) -> None:
    file = source(
        name="frFlow2023", url=INSEE + "9004799/RP2023_migdep.parquet",
        sha="4c51112af3f1f30401949a50c4f10ee8be49c1ed40e12c75ed648dd526004424",
    )
    data = pq.ParquetFile(file)
    cols = ["PRAN12", "DEPT", "IRAN", "IPONDI", "SEXE", "TACT", "DIPL", "AGEREVQ", "INAI", "INATC"]
    # One pass over projected columns. Only statistical aggregates leave this function.
    counts_by_dept: dict[tuple[str, str, int], float] = defaultdict(float)
    details: dict[tuple[str, int, int], float] = defaultdict(float)
    scanned = 0
    for batch in data.iter_batches(batch_size=400000, columns=cols, use_threads=False):
        frame = pa.Table.from_batches([batch])
        assert all(c.null_count == 0 for c in batch.columns)
        scanned += frame.num_rows
        age = frame["AGEREVQ"]
        adults = pc.and_(pc.greater_equal(age, "025"), pc.less_equal(age, "050"))
        for name, test in (
            ("adults", adults), ("work", pc.equal(frame["TACT"], "11")),
            ("college", pc.is_in(frame["DIPL"], pa.array(["108", "109", "110", "111"]))),
            ("citizens", pc.equal(frame["INATC"], "1")), ("foreign", pc.equal(frame["INAI"], "6")),
        ):
            frame = frame.append_column(name, test)
        groups = ["PRAN12", "DEPT", "IRAN", "SEXE", "adults", "work", "college", "citizens", "foreign"]
        grouped = frame.group_by(groups, use_threads=False).aggregate([("IPONDI", "sum")])
        for row in grouped.to_pylist():
            origin = PREVIOUS[int(row["PRAN12"]) - 1]
            abroad = origin != "France"
            assert abroad == (row["IRAN"] in {"8", "9"})
            dept = row["DEPT"]
            assert dept in places and dept != "F"
            weight = row["IPONDI_sum"]
            for sex in [0, 1 if row["SEXE"] == "2" else 2]:
                for code in ["F", dept]:
                    counts_by_dept[code, "total", sex] += weight
                    if abroad:
                        counts_by_dept[code, "all", sex] += weight
                        counts_by_dept[code, origin, sex] += weight
                for key in ([origin, "all"] if abroad else [origin]):
                    for j, include in enumerate((
                        True, row["citizens"], row["foreign"], row["adults"],
                        row["adults"] and row["work"], row["adults"] and row["college"],
                    )):
                        if include:
                            details[key, sex, j] += weight
    assert scanned == 17515462
    for dept, item in places.items():
        for key in ["total", "all", *PREVIOUS[1:]]:
            item["previous"][key] = [
                round(counts_by_dept[dept, key, sex] / 100) * 100 if counts_by_dept[dept, key, sex] > 500 else None
                for sex in range(3)
            ]
        for sex in range(3):
            assert abs(sum(counts_by_dept[dept, k, sex] for k in PREVIOUS[1:]) - counts_by_dept[dept, "all", sex]) < 0.1
    for key in ("all", *PREVIOUS):
        places["F"]["previous"][key] = [
            round(details[key, sex, j] / 100) * 100 if details[key, sex, j] > 500 else None
            for j in range(6) for sex in range(3)
        ]
    assert places["F"]["previous"]["DZA"][0] == 14000
    print(scanned, "weighted census records · previous address abroad", places["F"]["previous"]["all"][0])


def main() -> None:
    places: dict[str, Census] = defaultdict(new_record)
    population(places=places)
    broad, extra = birthplace(places=places)
    weighted(places=places)
    write(name="france-areas", payload={
        "broad": broad, "extra": extra, "places": dict(sorted(places.items())), "previous": PREVIOUS[1:],
    })


if __name__ == "__main__":
    main()
