# /// script
# requires-python = ">=3.13"
# dependencies = ["jdk4py==25.0.5.1","jpype1==1.8.1"]
# ///
"""Read unmodified FAO FishStatJ workspaces. No GUI or system-wide Java required."""

import csv
import os
import re
import tempfile
from collections import defaultdict
from pathlib import Path
from typing import TypeAlias
from zipfile import ZipFile

import jdk4py
import jpype

from sources import CACHE, DEST, countries, source, write

FAO = "https://www.fao.org/fishery/static/FishStatJ/FAO_FI_"
FIRST = 1950
LAST = 2024
FOOD_FIRST = 1961
FOOD_LAST = 2021
MARINE = "18 21 27 31 34 37 41 47 48 51 57 58 61 67 71 77 81 87 88".split()
FLOWS = {
    "5510": "production",
    "5610": "imports",
    "5910": "exports",
    "5071": "inventory",
    "5153": "nonfood",
    "5141": "available",
}
VALUES = ",".join(f"g.VALUE_Y{y},g.SYMBOL_Y{y}" for y in range(FIRST, LAST + 1))
FOOD = ",".join(f"VALUE_Y{y},SYMBOL_Y{y}" for y in range(FOOD_FIRST, FOOD_LAST + 1))
# FAO leaves the English name blank for some species. The scientific name is always filled.
PRODUCTION = f"""
 SELECT g.COUNTRY,c.ISO_3_CODE,c.NAME_EN,g.AREA,a.NAME_EN,g.PRODUCTION_SOURCE_DET,
        g.SPECIES,COALESCE(NULLIF(s.NAME_EN,''),s.SCIENTIFIC_NAME),yr.CODE,i.CODE,i.NAME_EN,{VALUES}
 FROM TSD_GLOBAL_PRODUCTION_QUANTITY g
 LEFT JOIN REF_COUNTRY c ON c.UN_CODE=g.COUNTRY
 LEFT JOIN REF_AREA a ON a.CODE=g.AREA
 LEFT JOIN REF_SPECIES s ON g.SPECIES=s.ALPHA_3_CODE
 LEFT JOIN REL_YEARBOOK_GROUP_SPECIES z ON z.CHILD_ID=s.ID
 LEFT JOIN REF_YEARBOOK_GROUP yr ON yr.ID=z.PARENT_ID
 LEFT JOIN REL_ISSCAAP_GROUP_SPECIES r ON r.CHILD_ID=s.ID
 LEFT JOIN REF_ISSCAAP_GROUP i ON i.ID=r.PARENT_ID
 WHERE g.MEASURE='Q_tlw'
 ORDER BY g.ID
"""
QUERY = {
    "production": {"catch": PRODUCTION},
    "food": {
        "food": f"SELECT COUNTRY,ELEMENT,{FOOD} FROM TSD_FOOD_BALANCE_QUANTITY WHERE MEASURE='Q_tlw' ORDER BY ID",
        "population": f"SELECT COUNTRY,MEASURE,{FOOD} FROM TSD_POPULATION_NUMBER ORDER BY ID",
    },
}


def extract() -> None:
    version = "10.16.1.1"
    drivers = {
        "derby": "ede804cb04e871d7c52d2414e952ab939f9ef243abb7bd0ce7dbeb6e1e28bd0b",
        "derbyshared": "27d4be683a45f6c15940167277ce39bb7e26b9f6dc0bc05efbcf813cac5d2b8f",
    }
    classpath = [
        str(source(name=f"{jar}.jar", digest=digest,
                   url=f"https://repo.maven.apache.org/maven2/org/apache/derby/{jar}/{version}/{jar}-{version}.jar"))
        for jar, digest in drivers.items()
    ]
    releases = {
        "production": source(name="fish-production.fws", url=FAO+"Global_Production_2026.1.0.fws",
                             digest="e232ca53320c1b93b497cf98999007cd50cba6c0eec3d49b61656fd3989c126c"),
        "food": source(name="fish-food.fws", url=FAO+"FBS_2026.1.0.fws",
                       digest="b0779909581ff9f8315d2bb0298164de0a4c4b2124536d76e67fc5d6774e7a1a"),
    }
    os.environ["JAVA_HOME"] = str(jdk4py.JAVA_HOME)
    jpype.startJVM(f"-Dderby.stream.error.file={CACHE}/derby.log", classpath=classpath, convertStrings=True)
    manager = jpype.JClass("java.sql.DriverManager")
    for db, path in releases.items():
        with tempfile.TemporaryDirectory(dir=CACHE) as unpack:
            with ZipFile(file=path) as archive:
                archive.extractall(path=unpack, members=[m for m in archive.namelist() if m.startswith("db/")])
            connection = manager.getConnection("jdbc:derby:" + unpack + "/db")
            connection.createStatement().execute("SET SCHEMA FISHSTAT")
            for key, query in QUERY[db].items():
                pending = Path(unpack) / f"{key}.csv"
                export = connection.prepareCall("CALL SYSCS_UTIL.SYSCS_EXPORT_QUERY(?, ?, NULL, NULL, 'UTF-8')")
                export.setString(1, query)
                export.setString(2, str(pending))
                export.execute()
                export.close()
                pending.replace(target=CACHE / f"{key}.csv")
            connection.close()
    jpype.shutdownJVM()


Series: TypeAlias = list[float | None]
Registry: TypeAlias = dict[str, Series]


def add(*, row: Registry, key: str, values: Series) -> None:
    target = row.setdefault(key, [None] * len(values))
    for ix, value in enumerate(values):
        if value is not None:
            target[ix] = round((target[ix] or 0) + value, 6)


def observations(*, pairs: list[str]) -> Series:
    """L, M, O, Q are missing/withheld, despite a zero in the numeric field."""
    return [
        float(value) if value and symbol not in {"L", "M", "O", "Q"} else None
        for value, symbol in zip(pairs[::2], pairs[1::2], strict=True)
    ]


def food_balance() -> dict[str, Registry]:
    places = {item["numeric"]: iso for iso, item in countries().items()}
    output: dict[str, Registry] = defaultdict(dict)
    for name in ["food", "population"]:
        with (CACHE / f"{name}.csv").open(newline="", encoding="utf-8") as file:
            for country, code, *pairs in csv.reader(file):
                if country not in places:
                    continue
                if name == "population":
                    assert code == "Q_no_1000"
                key = "population" if name == "population" else FLOWS[code]
                add(row=output[places[country]], key=key, values=observations(pairs=pairs))
    return {iso: rows for iso, rows in output.items() if "available" in rows and "population" in rows}


def product(*, source_type: str, group: str, ground: str) -> str:
    if group == "1805":
        return "plants" if ground in MARINE else "inlandPlants"
    if source_type == "CAPTURE":
        return "catch" if int(ground) >= 18 else "rivers"
    return {"FRESHWATER": "ponds", "BRACKISHWATER": "brackish", "MARINE": "marine"}[source_type]


def compact(*, series: Series, precision: int = 3) -> list[int | float | None]:
    def number(x: float | None) -> float | int | None:
        if x is None:
            return None
        y = round(x, precision)
        return int(y) if y.is_integer() else y
    return [number(x) for x in series]


def brief(*, row: Registry) -> Registry:
    return {key: compact(series=values) for key, values in row.items() if any(v is not None for v in values)}


def compile_data() -> None:
    atlas = countries()
    food = food_balance()
    countries_by_flag: dict[str, str] = {}
    areas: dict[str, str] = {}
    iss: dict[str, str] = {}
    species_names: dict[str, str] = {}
    # All fleets contribute to area totals, even places without a country page.
    totals: dict[str, Registry] = defaultdict(dict)
    details: dict[str, dict[str, Registry]] = defaultdict(lambda: defaultdict(dict))
    seen = 0
    with (CACHE / "catch.csv").open(newline="", encoding="utf-8") as file:
        for record in csv.reader(file):
            code, iso, name, ground, area_name, source_type, species, species_name, family, group, title = record[:11]
            assert code and name and area_name and group and species and species_name and family
            if family not in {"1801", "1805"}:
                continue
            pairs = record[11:]
            values = observations(pairs=pairs)
            assert len(values) == LAST - FIRST + 1
            if not any(n is not None for n in values):
                continue
            seen += 1
            reporter = iso or code
            countries_by_flag[reporter] = atlas[iso]["name"] if iso in atlas else name
            areas[ground] = area_name
            iss[group] = title
            species_names[species] = species_name
            metric = product(source_type=source_type, group=family, ground=ground)
            category = None
            if metric == "marine":
                if int(group) < 40:
                    category = "finfish"
                elif group in {"53", "54", "55", "56"}:
                    category = "bivalves"
                elif 40 <= int(group) < 60:
                    category = "shellfish"
            add(row=totals["world"], key=metric, values=values)
            if category:
                add(row=totals["world"], key=category, values=values)
            estimated = [n if s in {"I", "E"} else None for n, s in zip(values, pairs[1::2], strict=True)]
            # Keep positive output, true zero and missing separate in both directions.
            for place, partner in ((ground, reporter), (reporter, ground)):
                if place not in MARINE and place not in atlas:
                    continue
                add(row=totals[place], key=metric, values=values)
                if category:
                    add(row=totals[place], key=category, values=values)
                if not any(values):
                    continue
                for mode in ([metric, category] if category else [metric]):
                    block = details[place][mode]
                    add(row=block, key="p" + partner, values=values)
                    add(row=block, key="g" + group, values=values)
                    add(row=block, key="s" + species, values=values)
                    if any(estimated):
                        add(row=block, key="estimated", values=estimated)
    print("Source rows", seen, "Country pages", len(set(atlas) & set(totals)), "Food balances", len(food))
    assert set(MARINE) <= totals.keys()
    latest = {key: values[-1] for key, values in totals["world"].items()}
    assert latest["catch"] == 79619643.538 and latest["rivers"] == 12304112.765, latest
    assert round(sum(n for k, n in latest.items() if n and k not in {"plants", "inlandPlants", "finfish", "bivalves", "shellfish"}), 3) == 194587465.754, latest
    print(latest)
    body = {
        "areas": areas, "names": countries_by_flag, "species": species_names, "groups": iss,
        "grounds": {place: brief(row=totals[place]) for place in MARINE + ["world"]},
        "countries": {place: {key: series[-1] for key, series in brief(row=totals[place]).items()
                               if series[-1] is not None} for place in atlas if place in totals},
        "main": {place: {key: max(
            (code[1:] for code, series in block.items() if code.startswith("p") and code[1:] in MARINE and series[-1]),
            key=lambda area: block["p"+area][-1], default=None)
            for key, block in details[place].items() if key not in {"rivers","ponds","inlandPlants"}}
            for place in atlas if place in details},
        "food": {place: {key: series[-1] for key, series in rows.items()} for place, rows in food.items()},
    }
    separate = {
        place: {
            "id": place,
            "series": brief(row=totals[place]),
            "modes": {key: brief(row=rows) for key, rows in details[place].items()},
            "food": {key: compact(series=series, precision=6) for key, series in food.get(place, {}).items()},
        }
        for place in sorted(set(atlas) | set(MARINE))
    }
    # Keep a single compressed archive in version control. Astro splits each profile at build time.
    write(path=DEST / "oceans.json", data=body)
    write(path=DEST / "ocean-details.json.gz", data=separate)


if __name__ == "__main__":
    extract()
    compile_data()
