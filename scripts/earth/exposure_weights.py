# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy","rasterio","fiona","shapely"]
# ///
"""Reference footprints, 2020. Run after settlement.py and suitability.py.
Intersect population centres at 30 arcseconds, crop centres at 5 arcminutes.
Form coarser meteorological cells only after intersecting each input separately.
"""

import os
from collections.abc import Iterator
from pathlib import Path
from tempfile import gettempdir

import fiona
import numpy as np
import rasterio
from numpy.typing import NDArray
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.windows import Window
from shapely import get_parts
from shapely.geometry import Polygon, shape
from source import CACHE, fetch, places

NATURAL_EARTH = (
    "https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_0_countries.zip"
)
FOOTPRINT = CACHE / "exposure_weights.npz"
GHS = (
    Path(os.environ.get("ATLAS_CACHE", str(Path(gettempdir()) / "doom-atlas")))
    / "society"
    / "GHS_POP_E2020_GLOBE_R2023A_4326_30ss.tif"
)
IDS = [""] + [code for code, _, _ in places()]
GRID = 360 * 720
type Mat = NDArray[np.float64]
type Geo = NDArray[np.uint8]
type Tile = tuple[Polygon, int, float, float]


def areas() -> list[Tile]:
    tiles: list[Tile] = []
    with fiona.open(
        fp="zip://" + str(fetch(name="gh10.zip", url=NATURAL_EARTH))
    ) as src:
        for record in src:
            ident = record.properties["ISO_A3_EH"]
            if record.properties["ADM0_A3"] == "KOS":
                ident = "XKX"
            if ident not in IDS:
                continue
            for part in get_parts(shape(record.geometry)):
                _, south, _, north = part.bounds
                tiles.append((part, IDS.index(ident), south, north))
    return tiles


def region(*, tiles: list[Tile], rate: int, top: int, bottom: int) -> Geo:
    data = [(shape_0, k) for shape_0, k, s, n in tiles if n > bottom and s < top]
    return rasterize(
        shapes=data,
        out_shape=((top - bottom) * rate, 360 * rate),
        transform=from_origin(west=-180, north=top, xsize=1 / rate, ysize=1 / rate),
        dtype="uint8",
        fill=0,
    )


def sparse(
    *, values: Mat, ids: Geo, first: int, size: int
) -> tuple[NDArray[np.int64], Mat]:
    assert values.shape == ids.shape
    y, x = np.nonzero(values > 0)
    weights = values[y, x]
    keys = ids[y, x].astype(np.int64) * GRID + ((y + first) // size) * 720 + x // size
    keys, index = np.unique(keys, return_inverse=True)
    return keys, np.bincount(index, weights=weights)


def people(*, tiles: list[Tile]) -> Iterator[tuple[NDArray[np.int64], Mat]]:
    with rasterio.open(fp=GHS) as src:
        assert src.crs.to_epsg() == 4326 and src.count == 1
        t = src.transform
        x = np.floor((180 + t.c + (np.arange(src.width) + 0.5) * t.a) * 120).astype(int)
        y = np.floor((90 - t.f - (np.arange(src.height) + 0.5) * t.e) * 120).astype(int)
        assert np.all(np.diff(x) == 1) and np.all(np.diff(y) == 1)
        assert x[0] == -1 and x[-1] == 43200 and y[0] > 0 and y[-1] < 21600
        for top in range(90, -90, -2):
            first = (90 - top) * 120
            valid = (first <= y) & (y < first + 240)
            if not np.any(valid):
                continue
            offset = int(np.argmax(valid))
            length = int(valid.sum())
            data = src.read(
                indexes=1,
                window=Window(col_off=1, row_off=offset, width=43200, height=length),
            )
            assert np.all((data >= 0) | (data == -200))
            if not np.any(data > 0):
                continue
            grid = region(tiles=tiles, rate=120, top=top, bottom=top - 2)
            inside = y[offset] - first
            yield sparse(
                values=data,
                ids=grid[inside : inside + length],
                first=y[offset],
                size=60,
            )


def build() -> None:
    assert len(IDS) < 255
    tiles = areas()
    print("Polygons", len(tiles), flush=True)
    keys, counts = zip(*people(tiles=tiles))
    grid = region(tiles=tiles, rate=12, top=90, bottom=-90)
    crop = np.load(file=CACHE / "cropped.npy")
    fields, hectares = sparse(values=crop, ids=grid, first=0, size=6)
    pop_cells, pop_totals = np.concatenate(keys), np.concatenate(counts)
    cells = np.union1d(pop_cells, fields)
    pop = np.zeros(len(cells))
    land = pop.copy()
    pop[np.searchsorted(cells, pop_cells)] = pop_totals
    land[np.searchsorted(cells, fields)] = hectares
    assert len(np.unique(pop_cells)) == len(pop_cells)
    assert np.abs(land.sum() - crop.sum()) < 0.1
    assert 7.7e9 < pop.sum() < 8.1e9
    code = cells // GRID
    index = cells % GRID
    print(
        "Total vs allocated outside named economies",
        pop.sum(),
        pop[code == 0].sum(),
        land.sum(),
        land[code == 0].sum(),
    )
    for name in (
        "IND",
        "CHN",
        "EGY",
        "FRA",
        "LBN",
        "CHE",
        "BRA",
        "SGP",
        "SWE",
        "DNK",
        "USA",
        "BGD",
        "IDN",
        "KOR",
        "NLD",
        "VNM",
    ):
        mask = code == IDS.index(name)
        print(name, int(pop[mask].sum()), int(land[mask].sum()), int(mask.sum()))
    np.savez_compressed(
        file=FOOTPRINT, country=code, cell=index, pop=pop, land=land, names=IDS
    )


if __name__ == "__main__":
    build()
