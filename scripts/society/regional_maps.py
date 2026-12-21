"""Project and simplify regional outlines. Population is never allocated by shape or area."""

import math
from collections.abc import Iterable
from dataclasses import dataclass
from typing import TypedDict

import numpy as np
import pyproj
import shapely
from shapely import Geometry

type Frame = tuple[int, int, int, int]
type Shapes = dict[str, Geometry]


class Outline(TypedDict):
    d: str
    point: tuple[int, int]
    tiny: bool


@dataclass(frozen=True)
class Inset:
    ids: list[str]
    frame: Frame
    label: str


def submaps(*, country: str, codes: list[str]) -> list[Inset]:
    # Local scale within each inset. All coordinates in viewBox 1800 × 1200.
    if country == "FRA":
        return [
            Inset(ids=[code], frame=(50, 20 + i * 233, 206, 166), label=code)
            for i, code in enumerate(["971", "972", "973", "974", "976"])
        ]
    if country == "USA":
        return [
            Inset(ids=["02"], frame=(18, 874, 390, 268), label="AK"),
            Inset(ids=["15"], frame=(466, 962, 253, 180), label="HI"),
        ]
    if country == "ESP":
        return [
            Inset(ids=[c for c in codes if c.startswith("ES7")], frame=(8, 934, 380, 206), label="Canarias")
        ]
    if country == "PRT":
        return [
            Inset(ids=[c for c in codes if c.startswith("PT2")], frame=(50, 110, 510, 366), label="Açores"),
            Inset(ids=[c for c in codes if c.startswith("PT3")], frame=(50, 688, 510, 366), label="Madeira"),
        ]
    return []


def polygons(g: Geometry) -> list[Geometry]:
    if g is None or g.is_empty:
        return []
    if g.geom_type == "Polygon":
        return [g]
    if g.geom_type in {"GeometryCollection", "MultiPolygon"}:
        return [piece for member in g.geoms for piece in polygons(member)]
    return []


def center(*, country: str, shapes: Shapes) -> tuple[float, float]:
    # Avoid a world-width bounding box for Russia and the Pacific islands.
    fixed = {
        "USA": (-97, 39), "US02": (-151, 64), "US15": (-157, 21),
        "USA02": (-151, 64), "USA15": (-157, 21), "RUS": (95, 62),
        "KIR": (-172, 2), "FJI": (178, -18), "NZL": (173, -41), "CAN": (-96, 59),
        "FSM": (152, 7), "TUV": (178, -7), "PYF": (-148, -18), "TON": (-175, -20),
    }
    if country in fixed:
        return fixed[country]
    left, bottom, right, top = shapely.total_bounds(list(shapes.values()))
    return ((left + right) / 2, (bottom + top) / 2)


def projected(*, country: str, shapes: Shapes, frame: Frame) -> Shapes:
    x, y, width, height = frame
    lon, lat = center(country=country, shapes=shapes)
    target = f"+proj=laea +lat_0={lat} +lon_0={lon} +datum=WGS84 +units=m +no_defs"
    project = pyproj.Transformer.from_crs("EPSG:4326", target, always_xy=True)
    pieces = shapely.transform(
        list(shapes.values()), project.transform, include_z=False, interleaved=False,
    )
    left, bottom, right, top = shapely.total_bounds(pieces)
    ratio = min(width / (right - left), height / (top - bottom))
    dx, dy = x + width / 2, y + height / 2
    offset = np.array([(left + right) / 2, (bottom + top) / 2])
    projected = shapely.transform(pieces, lambda points: (points - offset) * [ratio, -ratio] + [dx, dy])
    # Preserve area boundaries in generalised coverages and detail in narrow
    # coastal units. Reduce excessive shoreline detail before building topology.
    count = int(sum(shapely.get_num_coordinates(projected)))
    if count > 320_000:
        reduced = shapely.simplify(projected, 0.18, preserve_topology=False)
        empty = shapely.is_empty(reduced)
        reduced[empty] = projected[empty]
        projected = reduced
    # Invalid rings occur in several historical files. Buffer only the invalid
    # pieces. The statistical data and the source outlines remain separate.
    broken = ~shapely.is_valid(projected)
    if broken.any():
        projected[broken] = shapely.buffer(projected[broken], 0)
    tolerance = 1.15 if len(shapes) > 400 else 1.5
    if bool(shapely.coverage_is_valid(projected)):
        projected = shapely.coverage_simplify(projected, tolerance=tolerance)
    else:
        projected = shapely.simplify(projected, tolerance=0.82, preserve_topology=True)
    return dict(zip(shapes, projected, strict=True))


def ring(*, coords: Iterable[tuple[float, float]]) -> str:
    points = [(round(x), round(y)) for x, y in coords]
    x, y = points[0]
    commands: list[str] = []
    for next_x, next_y in points[1:-1]:
        if (next_x, next_y) != (x, y):
            commands.append(f"{next_x - x} {next_y - y}")
            x, y = next_x, next_y
    if len(commands) < 2:
        return ""
    x, y = points[0]
    return f"M{x} {y}l" + " ".join(commands).replace(" -", "-") + "z"


def draw(*, shape: Geometry) -> Outline:
    parts = sorted(polygons(shape), key=lambda g: g.area, reverse=True)
    assert parts
    anchor = shapely.point_on_surface(parts[0])
    point = round(anchor.x), round(anchor.y)
    assert all(math.isfinite(v) for v in point)
    commands: list[str] = []
    for i, part in enumerate(parts):
        if i and part.area < 3.5:
            break
        edge = ring(coords=part.exterior.coords)
        if not edge:
            continue
        commands.append(edge)
        for hole in part.interiors:
            if shapely.Polygon(hole).area >= 4:
                commands.append(ring(coords=hole.coords))
    return {"point": point, "d": "".join(commands), "tiny": parts[0].area < 34 or not commands}


def outlines(*, country: str, shapes: Shapes) -> tuple[dict[str, Outline], list[tuple[int, int, str]]]:
    boxes = submaps(country=country, codes=list(shapes))
    outliers = {code for inset in boxes for code in inset.ids}
    initial = {
        "FRA": (300, 10, 1490, 1180), "USA": (114, 12, 1675, 1075),
        "ESP": (125, 10, 1665, 1120), "PRT": (570, 10, 1100, 1180),
    }.get(country, (14, 14, 1772, 1172))
    primary = {code: g for code, g in shapes.items() if code not in outliers}
    drawing = projected(country=country, shapes=primary, frame=initial)
    labels: list[tuple[int, int, str]] = []
    for inset in boxes:
        if not inset.ids:
            continue
        local = {code: shapes[code] for code in inset.ids}
        drawing.update(projected(country=country + inset.ids[0], shapes=local, frame=inset.frame))
        x, y, w, h = inset.frame
        labels.append((x + w // 2, y + h + 44, inset.label))
    return {code: draw(shape=shape) for code, shape in drawing.items() if not shape.is_empty}, labels
