# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy","netCDF4","rasterio","fiona","shapely"]
# ///
"""GFED5 burned area release by Chen et al. (2023), doi:10.5281/zenodo.7668424.
Use the full MODIS interval, 2001–2020. Surface in square kilometres.
Country totals use the centre of the original 0.25-degree cell.
"""

import hashlib
from pathlib import Path
from zipfile import ZipFile

import netCDF4 as nc
import numpy as np
from exposure import MISSING, VERSION, time_tiles
from exposure_weights import IDS, areas, region
from numpy.typing import NDArray
from source import CACHE, fetch, publish

RECORD = "https://zenodo.org/api/records/7668424/files/"
type Field = NDArray[np.float64]
COLUMNS = ("Total", "Crop", "Forest", "Defo", "Peat", "Other")


def archive(*, name: str, filename: str, md5: str) -> Path:
    file = fetch(name=name, url=RECORD + filename + "/content")
    with file.open(mode="rb") as raw:
        assert hashlib.file_digest(raw, "md5").hexdigest() == md5
    return file


def check_coords(*, ncfile: nc.Dataset) -> None:
    assert np.allclose(ncfile.variables["lat"][:], np.arange(-89.875, 90, 0.25))
    assert np.allclose(ncfile.variables["lon"][:], np.arange(-179.875, 180, 0.25))


def annual(*, year: int, data: ZipFile) -> Field:
    cache = CACHE / f"BA-{year}.npy"
    if cache.exists():
        return np.load(file=cache)
    values = np.zeros((len(COLUMNS), 720, 1440))
    for month in range(1, 13):
        suffix = f"BA{year}{month:02d}.nc"
        with nc.Dataset(filename=suffix, memory=data.read(name=suffix)) as ncfile:
            check_coords(ncfile=ncfile)
            items = ncfile.variables
            assert np.array_equal(items["iLCT"][:], np.arange(20))
            assert items["time"].units.startswith(
                f"days since {year}-{month:02d}-01"
            )
            for n, k in enumerate(COLUMNS[:5]):
                v = items["Norm" if k == "Forest" else k]
                v.set_auto_mask(False)
                block = v[0, [1, 2, 3, 17], :, :].sum(axis=0) if k == "Forest" else v[0]
                assert np.all(np.isfinite(block)) and block.min() >= -1e-10
                values[n] += block[::-1]
    values[5] = values[0] - values[1:5].sum(axis=0)
    assert np.min(values[5]) > -1e-7
    values[5] = np.maximum(values[5], 0)
    print(year, values.sum(axis=(1, 2)).round().astype(int).tolist(), flush=True)
    np.save(file=cache, arr=values)
    return values


def run() -> None:
    mask = archive(
        name="gfedMask.nc",
        filename="BurnableArea.nc",
        md5="7f0df5c21bd568c5358b03690f068650",
    )
    archive_file = archive(
        name="gfedBA.zip", filename="BA.zip", md5="2fe4a5ced7e19823f78eafb73616d9f1"
    )
    with nc.Dataset(filename=str(mask)) as src:
        check_coords(ncfile=src)
        # Original spelling from the source file
        land = src.variables["BurableArea"][:].filled(fill_value=0)[::-1]
    assert 130_750_000 < land.sum() < 130_760_000
    country = region(tiles=areas(), rate=4, top=90, bottom=-90).flatten()

    def grouped(*, raster: Field) -> Field:
        data = np.bincount(country, weights=raster.ravel(), minlength=len(IDS))
        data[0] = raster.sum()
        return data

    bases = grouped(raster=land)
    ids = ["WLD", *IDS[1:]]
    values = np.zeros((len(ids), 20, len(COLUMNS)))
    layers = {
        name: np.zeros((20, 720, 1440), dtype="<u2")
        for name in ("burn", "cropFire", "forestFire")
    }
    with ZipFile(file=archive_file) as dataset:
        for i, year in enumerate(range(2001, 2021)):
            arr = annual(year=year, data=dataset)
            for n, raw in enumerate(arr):
                values[:, i, n] = grouped(raster=raw)
            for n, grids in enumerate(layers.values()):
                raw = arr[n]
                # sqrt(hectares) × 100 to preserve small burns and large ranges.
                display = np.rint(np.sqrt(raw) * 1000)
                assert np.max(display) < MISSING
                grids[i] = np.where((land > 0) | (raw > 0), display, MISSING)
    print("Average annual, million hectares", np.mean(values[0], axis=0) / 1e4)
    print("World coverage", float(np.sum(values[1:, :, 0]) / np.sum(values[0, :, 0])))
    publish(
        path=f"{VERSION}/burn.json",
        data={
            "start": 2001,
            "end": 2020,
            "columns": COLUMNS,
            "bases": {
                k: round(float(bases[i]), 4) for i, k in enumerate(ids) if bases[i] > 0
            },
            "series": {
                k: values[i].round(decimals=4).tolist()
                for i, k in enumerate(ids)
                if bases[i] > 0
            },
        },
    )
    for name, grids in layers.items():
        time_tiles(block=grids, key=name, side=120)


if __name__ == "__main__":
    run()
