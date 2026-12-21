# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""uv run scripts/society/outcomes.py

Eurostat EU-LFS. Keep the resident population, employment, and special survey
modules separate. Preserve source-specific weights, flags and missing cells.
"""

from typing import TypedDict

from euro import REPORTERS, Table, codes, observe, read
from source import write

ALL = "age=Y20-64&age=Y25-54&age=Y25-64&sinceTimePeriod=2021"
AGES = "age=Y25-54&sinceTimePeriod=2021"
PARENTS = ALL + "&citizen=TOTAL"
TABLES = {
    "BirthEmp": ("lfsa_ergaedcob", ALL, "4e6c14b27cf00c75fd8dd34f48374c9b3bcc0e2dc41aa9cd1c9c04e2f1b19d2a"),
    "BirthEdu": ("edat_lfs_9912", ALL, "ce9a2c0b0edbcf645b078f244f4106484135284e2548b0136f1c4f72118cc1a0"),
    "BirthWorkers": ("lfsa_pgacws", AGES, "1c6205424e926c051c9fe30efea4daf0c6c81a951252c680052dcdc1115d94f7"),
    "ParentsEmp": ("lfsa_erganedm", PARENTS, "7617042b9c4601fff348d6d33b751c1b3988777888e721c6687dec4ea8482902"),
    "ParentsEdu": ("lfsa_pganedm", PARENTS, "c5803446aa2dd48b4ad2d73b7b5a296a7af07537f08e3cf9d031a51d2b04d8d0"),
    "ParentWorkers": (
        "lfsa_egaisedm", AGES + "&isco08=TOTAL", "30ce038ab23811e8e53ac9ebf2d9f5c0dac60fcea56be9ab8a92eb56a48d72a5",
    ),
    "BirthReason": (
        "lfsa_pfgacedm", "age=Y20-64&" + AGES, "8ebf6e288d68a710754e6d91859f1a236e609f1846991dff3e80ef14f0fe895a",
    ),
    "Language": ("lfso_21lang02", "", "b73275284f04a87b42f3ac402f1af332229075d74561a9176de53570190b1f6c"),
    "Lang": ("lfso_21lang01", "", "a69f910f3e401b0154f3e296c5fc79a4d9ae0579432b17fe3fb958af1ed17b57"),
}
YEARS = [2021, 2022, 2023, 2024, 2025]
SEX = ("T", "F", "M")
EDUCATION = ("ED0-2", "ED3_4", "ED5-8")
ABROAD = {"abroad": "FOR", "eu": "EU27_2020_FOR", "outside": "NEU27_2020_FOR"}
BIRTH = {"total": "TOTAL", "local": "NAT"} | ABROAD
FAMILY = {"neither": "NBO_NAT", "one": "NBO_ABR_PAR1", "two": "NBO_ABR_PAR2"}
LANG = ("TOTAL", "MOT", "PROF", "INT", "BASIC", "NONE_MIN", "TYNG_SPK", "NRP")
REASON = ("TOTAL", "FAM", "EMP", "IPROT_ASY", "EDUC_TNG_RET_OTH", "NRP", "EMP_F_JOB", "EMP_NF_JOB", "EDUC_TNG")
type Cell = tuple[float, str] | tuple[float] | None
type Survey = dict[str, dict[str, list[Cell]]]


class Observation(TypedDict):
    p: Cell
    w: Cell
    rate: list[Cell]
    edu: list[Cell]


def estimate(*, tables: dict[str, Table], name: str, selection: dict[str, str]) -> Cell:
    data = tables[name]
    unit = "PC" if name.endswith("Emp") or name == "BirthEdu" else "THS_PER"
    result = observe(data=data, selection={
        "freq": "A", "citizen": "TOTAL", "age": "Y25-54", "isced11": "TOTAL", "unit": unit, "isco08": "TOTAL",
        **selection,
    })
    if result is None:
        return None
    value, flags = result
    assert set(flags) <= set("bud") and value >= 0
    if unit == "THS_PER":
        # Source values are thousands of people to one decimal place.
        value = round(value * 1000)
        assert value % 100 == 0
    else:
        assert value <= 100
    return (value, flags) if flags else (value,)


def row(*, tables: dict[str, Table], geo: str, year: int, sex: str, kind: str) -> Observation | None:
    parents = kind in FAMILY
    place = {"mgstatus": FAMILY[kind]} if parents else {"c_birth": BIRTH[kind]}
    base = {"geo": geo, "sex": sex, "time": str(year), **place}
    p = estimate(
        tables=tables, name="ParentsEdu" if parents else "BirthWorkers", selection=base | {"wstatus": "POP"},
    )
    w = estimate(
        tables=tables, name="ParentWorkers" if parents else "BirthWorkers", selection=base | {"wstatus": "EMP"},
    )
    rate = [
        estimate(tables=tables, name="ParentsEmp" if parents else "BirthEmp", selection=base | {"isced11": code})
        for code in ("TOTAL", *EDUCATION)
    ]
    edu = [
        estimate(tables=tables, name="ParentsEdu" if parents else "BirthEdu", selection=base | {"isced11": code})
        for code in EDUCATION
    ]
    if not any([p, w, *rate, *edu]):
        return None
    if p and w and rate[0]:
        # Verify the separately published employment rate and counts agree
        # within the source's 100 person and 0.1 percentage point rounding.
        assert 0 < p[0] and w[0] <= p[0]
        assert (w[0] - 50) * 100 <= (rate[0][0] + 0.05) * (p[0] + 50)
        assert (w[0] + 50) * 100 >= (rate[0][0] - 0.05) * (p[0] - 50)
    if parents and p:
        assert sum(v[0] for v in edu if v) <= p[0] + 200
    if not parents and all(edu):
        assert abs(sum(v[0] for v in edu if v) - 100) < 0.11
    return Observation(p=p, w=w, rate=rate, edu=edu)


def modules(*, tables: dict[str, Table], geo: str, sex: str) -> Survey:
    result: Survey = {}
    for kind, birthplace in ABROAD.items():
        group: dict[str, list[Cell]] = {}
        for key in ("before", "interview", "2021", "2023", "2025"):
            reason = key.isdigit()
            name = "BirthReason" if reason else ("Lang" if key == "before" else "Language")
            spec = {"geo": geo, "sex": sex, "c_birth": birthplace, "time": key if reason else "2021"}
            field, categories = ("reason", REASON) if reason else ("lev_know", LANG)
            column = [estimate(tables=tables, name=name, selection=spec | {field: code}) for code in categories]
            total = column[0]
            if not total:
                # Without a denominator, don't create an apparent distribution.
                continue
            assert all(not v or v[0] <= total[0] for v in column)
            parts = column[1:6] if reason else column[1:]
            assert sum(v[0] for v in parts if v) <= total[0] + 400
            group[key] = column
        if group:
            result[kind] = group
    return result


def main() -> None:
    tables = {
        key: read(name="euro" + key, table=table, params=params, sha=sha)
        for key, (table, params, sha) in TABLES.items()
    }
    for key, data in tables.items():
        assert "Y25-54" in data["dimension"]["age"]["category"]["index"]
        expected = "2026-12-11" if key.startswith("Lang") else "2026-12-10"
        assert data["updated"].startswith(expected)
    places = codes() | {"EU27_2020": "EU27"}
    work: dict[str, dict[str, dict[str, list[Observation | None]]]] = {}
    special: dict[str, dict[str, Survey]] = {}
    for geo in sorted(REPORTERS | {"EU27_2020"}):
        if geo not in tables["ParentsEdu"]["dimension"]["geo"]["category"]["index"]:
            continue
        code = places[geo]
        work[code] = {
            sex: {
                kind: [row(tables=tables, geo=geo, year=y, sex=sex, kind=kind) for y in YEARS]
                for kind in BIRTH | FAMILY
            } for sex in SEX
        }
        special[code] = {sex: modules(tables=tables, geo=geo, sex=sex) for sex in SEX}
    checked = sum(
        1 for place in work.values() for series in place.values() for cells in series.values()
        for obs in cells if obs and obs["p"] and obs["w"] and obs["rate"][0]
    )
    print("Reporting countries", len(work) - 1, "plus EU27 · rate checks", checked)
    for key in ("before", "interview", "2021", "2023", "2025"):
        print(key, sum(key in p["T"].get("abroad", {}) for k, p in special.items() if k != "EU27"))
    assert len(work) == 36 and checked == 4089
    write(name="outcomes", payload={
        "years": YEARS, "places": work, "survey": special, "tables": {k: v[0] for k, v in TABLES.items()},
    })


if __name__ == "__main__":
    main()
