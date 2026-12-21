# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy==2.5.5", "openpyxl==3.1.5", "pyproj==3.8.0", "pyshp==3.2.0", "shapely==2.2.0"]
# ///
"""uv run scripts/society/regions.py

Local age profiles. Use register/census counts where available. For weighted
surveys or census samples calculate only shares within a region, per GHS-SPAS
FAQ 7–8. Match earlier rounds only on identical spatial units and age bands.
"""

import bisect
import re
import sqlite3
import zipfile
from collections import defaultdict
from dataclasses import dataclass

import shapely
from shapely import Geometry

from regional_data import Area, Kind, N, Profile, Sheet
from regional_direct import france, us
from source import write
from spas import EXCLUDED, countries, read_member, selection, verify_release


@dataclass(kw_only=True)
class Layer:
    year: int
    fields: list[str]
    denominator: str
    observations: list[sqlite3.Row]
    name: str
    source: str
    code: str

    @property
    def kind(self) -> Kind:
        if self.denominator == "People_Surveyed":
            return "survey"
        if self.denominator == "People_Sampled":
            return "sample"
        return "count"

    def bands(self) -> list[int]:
        # A coarser original age category can only be used as a whole.
        options = set(range(0, 81, 5))
        for sex in ["M", "F"]:
            options.intersection_update(age_start(f) for f in self.fields if f[0] == sex)
        return sorted(options)


def load(*, item: zipfile.ZipInfo) -> Layer:
    cx = sqlite3.connect(database=":memory:")
    cx.deserialize(read_member(item=item))
    cx.row_factory = sqlite3.Row
    inspected = cx.execute(
        "SELECT table_name, srs_id FROM gpkg_contents WHERE data_type='features'"
    ).fetchall()
    assert len(inspected) == 1
    table, srid = inspected[0]
    assert srid == 4326 and re.fullmatch(r"[\w. -]+", table)
    result = cx.execute(f'SELECT * FROM "{table}"')
    fields = [f[0] for f in result.description]
    age = [f for f in fields if re.match(r"[MF]_Age_\d+", f)]
    denominator, = set(fields).intersection({"People_Surveyed", "People_Sampled", "Total_Enumerated"})
    assert {"geom", "Spatial_Region_Code", "Spatial_Region_Name"}.issubset(fields)
    assert len(age) > 5
    data = result.fetchall()
    cx.close()
    code, year, source = item.filename.split("_")[:3]
    return Layer(
        year=int(year), fields=age, denominator=denominator,
        observations=data, name=item.filename, source=source, code=code,
    )


def age_start(field: str) -> int:
    return int(field.split("_")[2])


def geometry(blob: bytes | None) -> Geometry | None:
    if not blob:
        return None
    assert blob[:2] == b"GP"
    envelope = (blob[3] >> 1) & 7
    offset = 8 + [0, 4, 6, 6, 8][envelope] * 8
    g = shapely.force_2d(shapely.from_wkb(blob[offset:]))
    if g is None or g.is_empty:
        return None
    assert g.geom_type in {"Polygon", "MultiPolygon"}
    return g


def name_of(*, raw: str, source: str) -> str:
    name = raw.partition("_")[2] if source == "USCB" and "_" in raw else raw
    text = " · ".join(segment.strip() for segment in name.split("_")).strip()
    return text.title() if text.isupper() or text.islower() else text


def observations(*, layer: Layer, bands: list[int]) -> dict[str, Area]:
    groups: dict[str, list[sqlite3.Row]] = defaultdict(list)
    areas: dict[str, Area] = {}
    for row in layer.observations:
        code = row["Spatial_Region_Code"]
        if code is None or not row["Spatial_Region_Name"] or row["Spatial_Region_Name"] == "NULL":
            assert not row[layer.denominator], layer.name
            continue
        key = str(int(code) if isinstance(code, float) and code.is_integer() else code)
        groups[key].append(row)
    pos = [
        (0 if f[0] == "M" else len(bands)) + bisect.bisect_right(bands, age_start(f))
        for f in layer.fields
    ]
    for key, records in groups.items():
        # The Saudi file repeats its region identifier across governorates.
        # Aggregate both the observed counts and the corresponding shapes.
        if len(records) > 1:
            assert layer.code == "SAU" and layer.kind == "count"
        names = {name_of(raw=r["Spatial_Region_Name"], source=layer.source) for r in records}
        assert len(names) == 1
        shapes = [geometry(r["geom"]) for r in records]
        boundary = shapes[0] if len(shapes) == 1 else shapely.union_all(shapes)
        area = Area(key=key, name=names.pop(), shape=boundary)
        areas[key] = area
        if any(not r[layer.denominator] for r in records):
            continue
        values: list[N] = [0] * (1 + 2 * len(bands))
        for r in records:
            values[0] += r[layer.denominator]
            for f, target in zip(layer.fields, pos, strict=True):
                n = r[f]
                assert n is not None and n >= 0, (layer.name, key, f, n)
                values[target] += n
        total = sum(values[1:])
        if total <= 0:
            continue
        if layer.kind == "count":
            assert all(v == int(v) for v in values), (layer.name, key)
            assert total <= values[0], (layer.name, key)
            values = [int(v) for v in values]
        else:
            # The survey-wide normalising factor cancels when dividing each
            # age–sex cell by the sum of all cells in this one area (FAQ 7).
            # Never expand a sample to a local population count.
            n = int(values[0]) if layer.kind == "survey" else 0
            values = [n, *[round(v / total * 100, 6) for v in values[1:]]]
        area.observations[layer.year] = values
    return areas


def compatible(*, latest: Area, previous: Area) -> bool:
    if latest.name != previous.name or latest.shape is None or previous.shape is None:
        return False
    return bool(shapely.equals_exact(latest.shape, previous.shape, tolerance=0, normalize=True))


def regional(*, code: str) -> Profile:
    current, *earlier = selection(code)
    layer = load(item=current)
    bands = layer.bands()
    areas = observations(layer=layer, bands=bands)
    profile = Profile(code=code, kind=layer.kind, sources={layer.year: layer.name}, bands=bands, areas=areas)
    for member in earlier:
        old = load(item=member)
        if old.kind != layer.kind or not set(bands).issubset(old.bands()):
            continue
        previous = observations(layer=old, bands=bands)
        matches = [
            key for key in areas.keys() & previous.keys()
            if old.year in previous[key].observations and compatible(latest=areas[key], previous=previous[key])
        ]
        if len(matches) < len(areas) * 0.8:
            continue
        profile.sources[old.year] = member.filename
        for key in matches:
            areas[key].observations.update(previous[key].observations)
    return profile


def main() -> None:
    verify_release()
    tables: dict[str, Sheet] = {"FRA": france().finish()}
    for profile in us():
        tables[profile.code] = profile.finish()
    for code in countries():
        if code not in tables and code not in EXCLUDED:
            tables[code] = regional(code=code).finish()
    write(name="regions", payload=tables)


if __name__ == "__main__":
    main()
