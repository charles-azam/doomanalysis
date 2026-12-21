"""Use the latest official regional age series for France, the US and Puerto Rico."""

import csv
import hashlib
import io
import json
import zipfile
from collections.abc import Iterator

import shapefile
import shapely
from openpyxl import load_workbook
from shapely.geometry import shape

from regional_data import Area, Profile
from source import source

INSEE = "https://www.insee.fr/fr/statistiques/fichier/8721456/"
IGN = (
    "https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&"
    "TYPENAMES=ADMINEXPRESS-COG-CARTO-PE.2026:departement&count=130&"
    "outputFormat=application%2Fjson&srsName=CRS%3A84"
)
CENSUS = "https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/"
PARTS = ["BIRTHS", "DEATHS", "DOMESTICMIG", "INTERNATIONALMIG", "RESIDUAL"]


def france() -> Profile:
    data = source(
        name="frDepart", url=INSEE + "estim-pop-dep-sexe-aq-1975-2026.xlsx",
        sha="ca025f0e6ba84d76da4c91001d8528b0cb9ab079f7b72b094e5c185c29cda091",
    )
    parts = source(
        name="frParts", url=INSEE + "evolution-population-dep-2012-2026.xlsx",
        sha="8373ec4e3a3569ae64a98eca3484ecfe6de93cd96c84987a73facb16017236ce",
    )
    # The timestamp in the WFS envelope varies for each request.
    raw = json.loads(source(name="frIGN", url=IGN).read_text())
    polygons = {i["properties"]["code_insee"]: i["geometry"] for i in raw["features"]}
    digest = hashlib.sha256(json.dumps(polygons, sort_keys=True).encode()).hexdigest()
    assert digest == "878d24227f093af50e9ab757f0200fc2ed1f1f53ea8c4938105422acfb96bd88"
    profile = Profile(code="FRA")
    with data.open("rb") as stream:
        workbook = load_workbook(filename=stream, read_only=True, data_only=True)
        for year in range(2026, 1974, -1):
            profile.sources[year] = "INSEE"
            n = 0
            for row in workbook[str(year)].values:
                code = str(row[0]).zfill(2)
                if code not in polygons:
                    continue
                if code not in profile.areas:
                    profile.areas[code] = Area(key=code, name=row[1].strip(), shape=shape(polygons[code]))
                age = [int(row[22])]
                # The uppermost group in 1990–98 overseas departments is 90+.
                for start in [23, 44]:
                    cells = row[start:start + 20]
                    assert all(isinstance(v, int) for v in cells[:19])
                    assert sum(x or 0 for x in cells) == row[start + 20], (year, code)
                    age.extend(cells[:16])
                    age.append(sum(v or 0 for v in cells[16:]))
                assert sum(age[1:]) == age[0], (code, year)
                profile.areas[code].observations[year] = age
                n += 1
            assert n == (96 if year < 1990 else 100 if year < 2014 else 101)
        workbook.close()
    # Official rates round independently. Preserve them in tenths of a percent.
    with parts.open("rb") as stream:
        workbook = load_workbook(filename=stream, read_only=True, data_only=True)
        for worksheet in workbook:
            start, end = (int(value) for value in worksheet.title.split("-"))
            by_total = {a.observations[end][0]: a for a in profile.areas.values()}
            assert len(by_total) == 101
            n = 0
            for label, total, growth, natural, movement, *_ in worksheet.values:
                if total not in by_total:
                    continue
                match = by_total[total]
                assert label.strip().replace("’", "'") == match.name.replace("’", "'"), (label, match.name)
                match.balance[end] = [start, *[round(rate * 100, 1) for rate in [growth, natural, movement]]]
                n += 1
            assert n == (100 if start == 2012 else 101), (start, end, n)
        workbook.close()
    return profile


def counties() -> dict[str, Area]:
    regions = source(
        name="usShape", url="https://www2.census.gov/geo/tiger/GENZ2025/shp/cb_2025_us_county_5m.zip",
        sha="faec522080681e79be5be435c981009a77891206ff8a7f1d142f3bf5da9ebd74",
    )
    places: dict[str, Area] = {}
    with zipfile.ZipFile(file=regions) as archive:
        layers = {ext: io.BytesIO(archive.read("cb_2025_us_county_5m." + ext)) for ext in ["shp", "shx", "dbf"]}
        with shapefile.Reader(**layers) as reader:
            for feature in reader.iterShapeRecords():
                fields = feature.record.as_dict()
                code = fields["GEOID"]
                if code[:2] > "56" and code[:2] != "72":
                    continue
                area = Area(key=code, name=fields["NAMELSAD"], shape=shape(feature.shape.__geo_interface__))
                places[code] = area
    assert len(places) == 3144 + 78
    return places


def us() -> Iterator[Profile]:
    places = counties()
    # April 2020 is the series base. Keep comparable July-to-July observations.
    data = source(
        name="usCensus", url=CENSUS + "asrh/cc-est2025-alldata.csv",
        sha="9a068d62d389386644116675313727dde54b36afc18b6ddd41ea28736ca881fb",
    )
    pr = source(
        name="usPR", url=CENSUS + "asrh/cc-est2025-syasex-72.csv",
        sha="aee3e4141b7ac6932b3b8d30dbad862f0261ea331192951db42364b76a045034",
    )
    components = source(
        name="usChange", url=CENSUS + "totals/co-est2025-alldata.csv",
        sha="4f5a499d851e2cb48fd7a5405e5a9235453a8a66933657aacd10df0e264f35d5",
    )
    years = range(2020, 2026)
    usa = Profile(code="USA", sources={y: "CC-EST2025-ALLDATA" for y in years})
    for path in [data, pr]:
        puerto_rico = path == pr
        with path.open(encoding="utf-8-sig" if puerto_rico else "cp1252", newline="") as stream:
            records = csv.reader(stream)
            assert next(records)[7:10] == ["TOT_POP", "TOT_MALE", "TOT_FEMALE"]
            for row in records:
                if not row:
                    continue
                yr = 2018 + int(row[5])
                if yr == 2019:
                    continue
                assert yr in years
                code = row[1] + row[2]
                area = places[code]
                if not puerto_rico and row[1] not in usa.areas:
                    usa.areas[row[1]] = Area(key=row[1], name=row[3])
                bucket = area.observations.setdefault(yr, [0] * 35)
                total, male, female = (int(v) for v in row[7:10])
                assert total == male + female
                group = int(row[6])
                if not puerto_rico and group == 0:
                    bucket[0] = total
                    continue
                if puerto_rico:
                    bucket[0] += total
                position = min(16, group // 5 if puerto_rico else group - 1)
                bucket[1 + position] += male
                bucket[18 + position] += female
    for area in places.values():
        assert len(area.observations) == 6 and all(v[0] == sum(v[1:]) for v in area.observations.values())
    with components.open(encoding="cp1252", newline="") as stream:
        for source_row in csv.DictReader(stream):
            key = source_row["STATE"] + source_row["COUNTY"]
            if source_row["SUMLEV"] != "050":
                continue
            area = places[key]
            for year in years:
                assert int(source_row[f"POPESTIMATE{year}"]) == area.observations[year][0]
                if year == 2020:
                    continue
                values = [int(source_row[f"{k}{year}"]) for k in PARTS]
                births, deaths, internal, external, residual = values
                assert births - deaths + internal + external + residual == (
                    area.observations[year][0] - area.observations[year - 1][0]
                )
                area.balance[year] = values
    for key, state in sorted(usa.areas.items()):
        group = {c: place for c, place in places.items() if c.startswith(key)}
        state.shape = shapely.union_all([p.shape for p in group.values()])
        for year in years:
            state.observations[year] = [sum(v) for v in zip(*(p.observations[year] for p in group.values()), strict=True)]
            if year > 2020:
                state.balance[year] = [sum(v) for v in zip(*(p.balance[year] for p in group.values()), strict=True)]
        if len(group) > 1:
            yield Profile(code="US" + key, sources=usa.sources, areas=group)
    assert len(usa.areas) == 51
    yield usa
    yield Profile(
        code="PRI", sources={y: "CC-EST2025-SYASEX" for y in years},
        areas={c: area for c, area in places.items() if c.startswith("72")},
    )
