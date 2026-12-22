# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy==2.5.5","pyproj==3.8.0","shapely==2.2.0","pyshp==3.2.0","pyreadr==0.5.9","pandas==3.1.2","xlrd==2.0.2"]
# ///
"""Census of India 2011, tables C-01 and C-16. Geographies are specific to this census."""

import json
import re
from collections import defaultdict
from typing import TypedDict

import pyreadr
import shapefile
import shapely
import xlrd
from shapely import Geometry
from shapely.geometry import shape

from regional_maps import outlines
from source import ATLAS, source, write

# Original C-01 spreadsheets from the Office of the Registrar General and Census Commissioner, India.
# https://data.gov.in/catalog/population-religious-community-india-and-states
C01 = "https://raw.githubusercontent.com/Mady356/Indian-election-simulator/4b0ec21b7d1de0a4f708d7fc25a1b0aae699f2ae/data/demographics/census/raw/religion/"
C01_SHA = [
    "c9f393c89b32b9be71c4adb206bca5e03cbd7b3f6906ab1b1945add907d3cacd",
    "84d6d01b41dce584256d0e13e61264531d1593b05512f39f813b91d691094a33",
    "a816056bc9e70168b358302d3c7dfedc0a3eb1170aed39a76d1e1ec05e37ec1f",
    "7a92369d139aad484bd0235105fce537f8a5def7df037735eec18792f5ac1c43",
    "97c71565c4e9c2d5ae9ebf0aa89333ceec7a2bc3b39aab4bf93fdef00b4cdcc0",
    "caf5d28a6b06687420cbb99f511fe294a2e1e9f73a2c811b1965c1ba264f767d",
    "5407e0630fa8a003363835b675d90e001f4e51a4d534d1d9c540a1880edc4ba8",
    "f6b20056f1b200e3958774382d68a0cc84291d33681fd3ef15dc19c6fc8431c1",
    "13a1c3dceeafdccf603489c35108e3161f9f5c485b237eea73489e575a3a70b3",
    "b00824a5382302263b8af81e4ed4d7165b92ac2782aaebce4760e6883527b737",
    "1a64732af97202de0137d3067e8b82fbedca6f8521baec9954b0e81dd1924b54",
    "0c7a94c307658a8470177bafa479314b47d83e8ae6a78e0fb72432b3317b0408",
    "12ef3cb23aa3cd0b01ada682fe7a933bdcc38f970e3ada0b8143f8815ce485e8",
    "5ec60bf78774f231838b65abd488fc9619f463c2d67f171ceeb2109684891ca3",
    "82ef5ce563af00178a62ceff82e99758fe2bde1dae146cc1e598b05f80cd60a7",
    "cb6bc7a69c1e58ab0a4fcc0a753f7be29912905bb5475a73a46cbb3e3e1429ea",
    "b73b61e358e3ad7191c17510adfd4d36477f974c80b815c90dda4fb63a0789e7",
    "a7a01c11d4e2c030ed1605c2dd6436bb97fd971c3821253b7aef08a52c3fc902",
    "723b9edf6254c86adac24e5ccd99efb74e044eac5ff31683910f05357ee179c9",
    "ce85844d687a03b9ccf05f628c264e68d03fc328990771a1d413627b6ecc4911",
    "3cfc1100df768aa8de46ecb865a8e5a0516c27d5a60a07219f73afe3b028429d",
    "96193fc25b6bc5cd63eb2fb2e9b06cefb1d45214ee86aa5098995b85621f3bb7",
    "ae8aa3a2003e8070f6b88011953cd50ca344a2716179e7db4fe479688be6379c",
    "1aec4398df786adb5076b25e128cbcd2af2a94437c332f242ad829aae2deddee",
    "5ea87ed51a73a0d8f52c626beb62a9a233a71b342da505afd959d87ae0da8c97",
    "b9172c163de726447fd95bb30f8ea74c30f936ead990facbf19da4950fccb891",
    "bce626419f500bd7e1525b74e2da64285e4a5c021b65cee7492b1ba6b62bb9bd",
    "48a09e1e1dce2ab35fe2bf8ae36499c8ff03beaa4d0a910fe9282ee071cd237c",
    "c0f40e1ede9d35e5e52357b759c58b6b2424223c202d97baabbeedfe05ad8e0a",
    "ebf0790fb3f6576a8b9c0e0d7e3c2f701a94ca37631fc5d3d327fc6467aff34a",
    "094c23d03e0507683ca8ac7e0757dfcee382d2f7a557a7a17b532d50da609951",
    "d155653175c6f462ad9f89fa88552e36919424c41a61c56ab1ca7e829d38dead",
    "5766414c82e96d26f3c15d87e468742d7cb68a9fdfab5f9d5a41e5d1525dd7f2",
    "988de29f40428b5fb8deb273d637c37c05b8ab5be2d266d944871c6531bade39",
    "4b94e106e8114eb9ddadf96c6a0e0c0260a3175d85c34600775f8ae4b9bbde6c",
]
# Choudhary and Shetwe, censusindia 0.3.0, inst/manifest.csv. Aggregated language rows only.
# https://data.gov.in/catalog/population-mother-tongue-census-2011-india-and-states
C16 = "https://geo.bharatviz.org/_censusindia/v4/census_2011_mother_tongue.rds"
C16_SHA = "bcb81b0d3d471ca2e5ece4be0c5dd26770bda0a8dcf36221b658c58f4ae5d917"
BOUNDARIES = "https://raw.githubusercontent.com/datameet/maps/5ea90379e67dece749b01448ca438161a3534b79/Districts/Census_2011/"
SHAPE_SHA = {
    "shp": "3636e627a519f67b4615b6a97df48c2b279e8c7b2566d3bfbc3eda1d06e33206",
    "shx": "12b6028dfac9e3f20686b3d0a44f9d3989acfdb3f3cda853881d1cf2d8579eab",
    "dbf": "2c7b03578fdf41a4c4e29941a564fa90bf0b0e4f865f5e54481ef7ac8494eb7d",
}
STRATA = ["All residents", "Males", "Females", "Rural", "Rural · Males", "Rural · Females", "Urban", "Urban · Males", "Urban · Females"]
RELIGIONS = ["Residents", "Hindu", "Muslim", "Christian", "Sikh", "Buddhist", "Jain", "Other religions and persuasions",
             "Religion not stated"]
SECTORS = {"total": 0, "rural": 3, "urban": 6}
type Matrix = list[list[int]]
type Rows = dict[str, Matrix]
type Names = dict[str, str]
type Shapes = dict[str, Geometry]


class Sheet(TypedDict):
    labels: list[str]
    strata: list[str]
    rows: Rows


class State(TypedDict):
    id: str
    name: str
    first: int
    count: int


def check(*, row: Matrix) -> None:
    assert len(row) == len(STRATA)
    for subset in row:
        assert sum(subset[1:]) == subset[0]
    for values in zip(*row, strict=True):
        assert min(values) >= 0
        for offset in range(3):
            assert values[offset] == values[3 + offset] + values[6 + offset]
            assert values[offset * 3] == values[offset * 3 + 1] + values[offset * 3 + 2]


def add(*, members: list[Matrix]) -> Matrix:
    return [[sum(column) for column in zip(*group, strict=True)] for group in zip(*members, strict=True)]


def religion() -> Rows:
    rows: Rows = {}
    for i, digest in enumerate(C01_SHA, start=1):
        region = f"{i:02d}"
        path = source(name=f"indC{region}.xls", url=C01 + f"DDW{region}C-01_MDDS.XLS", sha=digest)
        workbook = xlrd.open_workbook(filename=str(path))
        data = workbook.sheet_by_index(0)
        assert [x.strip() for x in data.row_values(2)[7:25:3]] == ["Total", *RELIGIONS[1:6]]
        for j in range(data.nrows):
            record = data.row_values(j)
            if record[3:5] != ["00000", "000000"]:
                continue
            assert record[1] == region and len(record) == 34
            area = region if record[2] == "000" else record[2]
            base = SECTORS[record[6].lower()]
            target = rows.setdefault(area, [[] for _ in STRATA])
            for sex in range(3):
                assert not target[base + sex]
                target[base + sex] = [int(x) for x in record[7 + sex::3]]
    assert len(rows) == 675
    for series in rows.values():
        check(row=series)
    return rows


def language(*, total: Rows) -> tuple[Rows, list[str], Names, dict[str, list[str]]]:
    file = source(name="indiaOriginalLang", url=C16, sha=C16_SHA)
    data = pyreadr.read_r(str(file))[None]
    data = data[(data["language_level"] == "L1") & (data["geography"] != "subdistrict")]
    names: Names = {}
    membership: dict[str, set[str]] = defaultdict(set)
    titles = dict(sorted(set(zip(data["language_group"].astype(int), data["language_name"], strict=True))))
    assert len(titles) == 122 and titles[6] == "6 HINDI" and titles[124] == "124 OTHERS"
    labels = ["Residents", *(re.sub(r"^\d+ ", "", title).title() for title in titles.values())]
    indices = {code: j for j, code in enumerate(titles, start=1)}
    # Sparse table. All reported counts are non-negative. Every district × sex ×
    # location sum is checked against an independent C-01 population. Missing combinations
    # must therefore have zero people in that fixed exhaustive classification.
    rows = {key: [[row[0], *([0] * len(titles))] for row in series] for key, series in total.items()}
    for r in data.itertuples(index=False):
        assert r.year == 2011 and r.geography in ("state", "district")
        state = f"{int(r.state_code):02d}"
        area = state if r.geography == "state" else f"{int(r.district_code):03d}"
        name = " ".join((r.state_name if area == state else r.district).split())
        assert names.setdefault(area, name) == name and titles[int(r.language_group)] == r.language_name
        if area != state:
            membership[state].add(area)
        j = indices[int(r.language_group)]
        start = SECTORS[r.sector]
        for k, value in enumerate([r.speakers, r.speakers_male, r.speakers_female]):
            assert int(value) == value and rows[area][start + k][j] == 0
            rows[area][start + k][j] = int(value)
    assert len(names) == 675 and len(membership) == 35
    for row in rows.values():
        check(row=row)
    return rows, labels, names, {k: sorted(codes) for k, codes in membership.items()}


def polygons(*, names: Names, states: dict[str, list[str]]) -> Shapes:
    paths = {ext: source(name="indiaGeo2011." + ext,
                         url=BOUNDARIES + "2011_Dist." + ext, sha=digest) for ext, digest in SHAPE_SHA.items()}
    boundaries = shapefile.Reader(str(paths["shp"]))
    shapes: Shapes = {}
    differences = set()
    for entry in boundaries.iterShapeRecords():
        label, _, state, _, key = entry.record
        if not key:
            assert label == "Data Not Available"
            continue
        district = f"{key:03d}"
        assert district in states[f"{state:02d}"] and district not in shapes
        normalize = lambda name: re.sub(r"[^a-z]", "", name.lower().replace("&", "and"))
        if normalize(names[district]) != normalize(label):
            differences.add(key)
        shapes[district] = shapely.make_valid(shape(entry.shape.__geo_interface__))
    # Reviewed spellings, qualified alternate names and district suffixes.
    assert differences == {638, 304, 219, 578, 440, 466, 508, 287, 391, 241, 242, 243, 244,
                           618, 625, 187, 202, 337, 343, 344}
    assert len(shapes) == 640
    for state, codes in states.items():
        shapes[state] = shapely.union_all([shapes[k] for k in codes])
    return shapes


def geography(*, codes: list[str], shapes: Shapes, names: Names) -> dict[str, object]:
    paths, labels = outlines(country="IND", shapes={k: shapes[k] for k in codes})
    assert set(paths) == set(codes)
    return {"areas": [{"id": k, "name": names[k], **paths[k]} for k in codes], "labels": labels}


def main() -> None:
    c01 = religion()
    c16, languages, names, states = language(total=c01)
    maps = polygons(names=names, states=states)
    directory: list[State] = []
    data: dict[str, dict[str, Sheet]] = {}
    boundaries: dict[str, dict[str, object]] = {}
    for key, districts in sorted(states.items()):
        minimum = min(map(int, districts))
        assert list(map(int, districts)) == list(range(minimum, minimum + len(districts)))
        directory.append({"id": key, "name": names[key], "first": minimum, "count": len(districts)})
        for table in (c01, c16):
            assert table[key] == add(members=[table[k] for k in districts])
    for table in (c01, c16):
        table["total"] = add(members=[table[k] for k in sorted(states)])
    assert c01["total"][0] == [1210854977, 966257353, 172245158, 27819588, 20833116, 8442972, 4451753, 7937734, 2867303]
    assert c16["total"][0][6] == 528347193
    for key, areas in [("total", sorted(states)), *sorted(states.items())]:
        scope = "ind" if key == "total" else "in" + key
        data[scope] = {}
        for topic, labels, values in [("language", languages, c16), ("religion", RELIGIONS, c01)]:
            data[scope][topic] = {
                "strata": STRATA, "labels": labels, "rows": {"total": values[key], **{k: values[k] for k in areas}},
            }
        boundaries[scope] = geography(codes=areas, shapes=maps, names=names)
    write(name="communities-india", payload=data)
    write(name="historic-india", payload=boundaries)
    (ATLAS / "society/india-districts.json").write_text(json.dumps(directory, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
