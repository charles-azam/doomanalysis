# /// script
# requires-python = ">=3.13"
# dependencies = ["fiona>=1.10","numpy>=2","shapely>=2.1","pyproj>=3.7"]
# ///
"""USGS DS 69-FF. Map the 313 quantitative conventional assessment units by code.

The Arctic source geometry remains in its original polar projection. Querying
lon-lat cell centres in that CRS avoids interpolating a straight edge across 180°.
"""

import csv
import gzip
from datetime import datetime
from io import TextIOWrapper
from pathlib import Path
from typing import TypedDict
from zipfile import ZipFile

import fiona
import numpy as np
import shapely
from numpy.typing import NDArray
from pyproj import CRS, Transformer
from shapely.geometry import shape
from sources import DEST, PUBLIC, source, write

BASE = "https://pubs.usgs.gov/dds/dds-069/dds-069-ff/"
WIDTH = 4320
EMPTY = 65535
type Grid = NDArray[np.uint16]
type Rows = list[list[str]]
type Surface = NDArray[np.float64]
type Indices = NDArray[np.intp]


class Area(TypedDict):
    id: str
    name: str
    title: str
    province: str
    inputProvince: str
    region: str
    observed: str
    minimum: float
    chance: float
    page: str
    oil: list[float]
    associated: list[float]
    gas: list[float]
    pin: list[float]
    count: int


def table(*, archive: Path, name: str) -> Rows:
    with (
        ZipFile(file=archive) as z,
        TextIOWrapper(z.open("Tab tables/" + name + ".txt"), encoding="cp1252") as file,
    ):
        return [r for r in csv.reader(file, delimiter="\t") if r[0]]


def values(*, row: list[str], start: int) -> list[float]:
    cells = row[start : start + 4]
    if not any(cells):
        return []
    data = [float(x.replace(",", "")) for x in cells]
    assert 0 <= data[0] <= data[1] <= data[2] and data[3] >= 0
    return data


def assessments(*, archive: Path) -> dict[str, Area]:
    inputs: dict[str, list[str]] = {}
    for row in table(archive=archive, name="AU Input")[1:]:
        # Two Arctic units have multiple geologic scenarios, but one summary each.
        previous = inputs.setdefault(row[0], row)
        assert all(previous[k] == row[k] for k in (0, 1, 6, 7, 9, 11, 16, 17))
    summary = table(archive=archive, name="AU Summary")
    assert len(inputs) == 340 and len(summary) == 341
    assert (
        summary[0][6] == "Oil in Oil Fields (MMBO), Mean"
        and summary[0][21] == "Gas in Gas Fields (BCFG), Mean"
    )
    areas: dict[str, Area] = {}
    for r in summary[1:]:
        code = r[0]
        if not r[6]:
            assert not any(r[3:28])
            continue
        detail = inputs[code]
        assert code[:4] == detail[6] or (
            code in ("20540302", "20540303", "20540304", "20540305") and detail[6] == "2047"
        )
        assert code not in areas
        areas[code] = Area(
            id=code,
            name=r[1],
            title=r[1],
            province=detail[7],
            inputProvince=detail[7],
            region=detail[9],
            observed=datetime.strptime(detail[11], "%m/%d/%Y").date().isoformat(),
            minimum=float(detail[17]),
            chance=float(r[2]),
            page="",
            oil=values(row=r, start=3),
            associated=values(row=r, start=8),
            gas=values(row=r, start=18),
            pin=[],
            count=0,
        )
    assert len(areas) == 313 and len({code[:4] for code in areas}) == 171
    assert abs(sum(a["oil"][3] for a in areas.values()) - 565298) < 2
    assert (
        abs(sum(a["associated"][3] + (a["gas"][3] if a["gas"] else 0) for a in areas.values()) - 5605626) < 3
    )
    return dict(sorted(areas.items()))


def anchor(*, rows: Indices, cols: Indices, index: Grid) -> list[float]:
    # Aim for the centre of the covered cells, favouring unambiguous single units.
    rads = np.pi / 180
    x = (cols + 0.5) * 360 / WIDTH - 180
    y = 90 - (rows + 0.5) * 360 / WIDTH
    lon = x * rads
    lat = y * rads
    points = np.column_stack((np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)))
    centre = np.average(points, axis=0, weights=np.cos(lat))
    candidates = np.flatnonzero(index[rows, cols] == 1)
    if not len(candidates):
        candidates = np.arange(len(rows))
    which = candidates[np.argmax(points[candidates] @ centre)]
    return [round(float(x[which]), 6), round(float(y[which]), 6)]


def contained(*, x: Surface, y: Surface, geom: shapely.Geometry) -> tuple[Indices, Indices]:
    xmin, ymin, xmax, ymax = geom.bounds
    shapely.prepare(geom)
    if x.ndim == 1:
        cols = np.flatnonzero((x >= xmin) & (x <= xmax))
        rows = np.flatnonzero((y >= ymin) & (y <= ymax))
        ii, jj = np.nonzero(shapely.contains_xy(geom, x[cols][None, :], y[rows][:, None]))
        return rows[ii], cols[jj]
    rows, cols = np.nonzero((x >= xmin) & (x <= xmax) & (y >= ymin) & (y <= ymax))
    inside = shapely.contains_xy(geom, x[rows, cols], y[rows, cols])
    return rows[inside], cols[inside]


def build() -> None:
    archive = source(
        name="usgs-tab.zip",
        url=BASE + "tabtables.zip",
        digest="84f6fc05e94095b929a3f83e45dd56b0a9b7c14b30098098040925e164c79353",
    )
    areas = assessments(archive=archive)
    gis = source(
        name="usgs-gis.zip",
        url=BASE + "GIS.zip",
        digest="119989548760b89b7fcb49bcb9a9585f493dafb5d9a4eb568c676cad9369eba5",
    )
    db = "zip://" + str(gis.absolute()) + "!GIS/DDS69ff.gdb"
    x = (np.arange(WIDTH) + 0.5) * 360 / WIDTH - 180
    y = 90 - (np.arange(WIDTH // 2) + 0.5) * 360 / WIDTH
    grids: dict[str, tuple[Indices, Indices]] = {}
    index = np.zeros((WIDTH // 2, WIDTH), dtype=np.uint16)
    for layer in ("WEP_AU", "CARA_AU"):
        with fiona.open(db, layer=layer) as records:
            a, b = x, y
            if layer == "CARA_AU":
                source_crs = CRS.from_user_input(records.crs.to_wkt())
                a, b = Transformer.from_crs(4326, source_crs, always_xy=True).transform(
                    *np.meshgrid(x, y[y > 45])
                )
                revert = Transformer.from_crs(source_crs, 4326, always_xy=True)
            else:
                assert records.crs.to_epsg() == 4326
            for record in records:
                props = record.properties
                code = props.get("AU_CODE") or props["ASSESSCODE"]
                if code not in areas:
                    continue
                assert code not in grids
                row = areas[code]
                row["title"] = props.get("AU_NAME") or props["ASSESSNAME"]
                assert int(code[:4]) == int(props.get("PRV_CODE") or props["PROVCODE"])
                row["province"] = props.get("PRV_NAME") or props["PROV_NAME"]
                row["page"] = props["FactSheet"].replace("http://", "https://")
                assert row["page"].startswith("https://pubs.usgs.gov/fs/")
                geom = shape(record.geometry)
                assert geom.is_valid
                if layer == "CARA_AU":
                    vertices = shapely.get_coordinates(geom)
                    assert np.min(revert.transform(vertices[:, 0], vertices[:, 1])[1]) > 45
                rr, cc = contained(x=a, y=b, geom=geom)
                assert len(rr) > 0, code
                grids[code] = (rr, cc)
                index[rr, cc] += 1
                row["count"] = len(rr)
    assert grids.keys() == areas.keys()
    # Co-located formations are distinct. Store the complete tuple of IDs at each covered cell.
    result = np.full(index.shape, EMPTY, dtype="<u2")
    codes: list[tuple[int, ...]] = []
    for i, (code, row) in enumerate(areas.items()):
        rr, cc = grids[code]
        row["pin"] = anchor(rows=rr, cols=cc, index=index)
        original = result[rr, cc]
        for group in np.unique(original):
            members = () if group == EMPTY else codes[group]
            hits = original == group
            assert len(codes) < EMPTY
            result[rr[hits], cc[hits]] = len(codes)
            codes.append((*members, i))
    present = np.unique(result[result != EMPTY])
    used = [codes[i] for i in present]
    recode = np.full(EMPTY + 1, EMPTY, dtype="<u2")
    recode[present] = np.arange(len(used), dtype=np.uint16)
    result = recode[result]
    assert np.array_equal(
        index, np.array([len(r) for r in used] + [0] * (65536 - len(used)), dtype=np.uint16)[result]
    )
    for i, row in enumerate(areas.values()):
        xp, yp = row["pin"]
        assert i in used[result[int((90 - yp) * WIDTH / 360), int((180 + xp) * WIDTH / 360)]]
    print(
        "USGS",
        len(areas),
        "units",
        len(used),
        "tuples",
        int((index > 0).sum()),
        "cells",
        int((index > 1).sum()),
        "multilayer up to",
        int(index.max()),
    )
    write(path=DEST / "basins.json", data={"areas": list(areas.values()), "cells": used})
    (PUBLIC / "basins.bin").write_bytes(gzip.compress(data=result.tobytes(), mtime=0))
    # Four Mexico-area assessments have no non-associated gas estimate.
    # Mask their cells instead of rendering an invented zero.
    all_areas = list(areas.values())
    for i, stack in enumerate(used):
        if not any(all_areas[idx]["gas"] for idx in stack):
            result[result == i] = EMPTY
    (PUBLIC / "basins-gas.bin").write_bytes(gzip.compress(data=result.tobytes(), mtime=0))


if __name__ == "__main__":
    build()
