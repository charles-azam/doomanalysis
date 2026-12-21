# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy>=2.0","rasterio>=1.4","openpyxl>=3.1"]
# ///
"""Solargis and World Bank solar grids. All display grids have 5-arc-minute cells."""

import argparse
import gzip
import shutil
from collections.abc import Sequence
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import openpyxl
import rasterio
from numpy.typing import NDArray
from rasterio.enums import Resampling
from sources import CACHE, DEST, PUBLIC, countries, source, write

TABLE = "https://datacatalogfiles.worldbank.org/ddh-published/0038379/1/DR0046831/solargis_pvpotential_countryranking_2020_data.xlsx"
ARCHIVE = "https://datacatalogfiles.worldbank.org/ddh-published/0038379/1/DR0046835/global-pv-potential-study-raster-data-layers-globalsolaratlas.zip"
YIELD = "https://api.globalsolaratlas.info/download/World/World_PVOUT_GISdata_LTAy_AvgDailyTotals_GlobalSolarAtlas-v2_GEOTIFF.zip"
GHI = "https://api.globalsolaratlas.info/download/World/World_GHI_GISdata_LTAy_AvgDailyTotals_GlobalSolarAtlas-v2_GEOTIFF.zip"
WIDTH = 4320
SENTINEL = 65535
type Grid = NDArray[np.uint16]


def load_profiles(*, path: Path) -> None:
    atlas = countries()
    wb = openpyxl.load_workbook(filename=path, read_only=True, data_only=True)
    records: dict[str, dict[str, object]] = {}
    missing = []
    for main, months, stats in zip(
        *[ws.iter_rows(min_row=3, values_only=True) for ws in wb.worksheets[:3]], strict=True
    ):
        assert (
            main[0] == months[0] == stats[0] and main[10] == stats[7] and main[11] == months[4] == stats[15]
        )
        iso = "XKX" if main[0] == "XKO" else main[0]
        if iso not in atlas:
            missing.append(iso)
            continue
        assert main[6] > 0 and 0 < main[7] <= 1
        assert abs(sum(months[5:]) / 12 - main[11]) < 0.01 and main[12] > 0
        assert stats[13] <= stats[16] <= stats[18]
        assert iso not in records
        records[iso] = {
            "area": main[6],
            "fraction": round(main[7], 8),
            "ghi": main[10],
            "yield": main[11],
            "cost": round(main[12] * 1000, 3),
            "season": main[13],
            "months": list(months[5:]),
            "distribution": [stats[13], stats[16], stats[18]],
            **({"scope": main[2]} if main[2] else {}),
        }
    wb.close()
    print(len(records), "solar profiles,", len(missing), "unmatched source territories", missing)
    write(path=DEST / "solar.json", data=records)


def extract(*, archive: Path, names: Sequence[str]) -> None:
    with ZipFile(file=archive) as z:
        for name in names:
            entries = [n for n in z.namelist() if Path(n).name == name]
            assert len(entries) == 1, (name, z.namelist())
            path = CACHE / name
            with z.open(entries[0]) as data, path.open(mode="wb") as file:
                shutil.copyfileobj(fsrc=data, fdst=file, length=1048576)


def grid() -> Grid:
    return np.full(shape=(WIDTH // 2, WIDTH), fill_value=SENTINEL, dtype="<u2")


def save(*, layer: Grid, name: str) -> None:
    real = layer[layer != SENTINEL]
    raw = gzip.compress(data=layer.tobytes(order="C"), compresslevel=7, mtime=0)
    print(name, real.size, real.min(), real.max(), len(raw))
    assert 500_000 < real.size < 5_000_000 and len(raw) < 10_000_000
    (PUBLIC / name).write_bytes(raw)


def global_averages(*, file: Path, name: str) -> None:
    # Average all valid contributing pixels and leave sites outside satellite coverage blank.
    layer = grid()
    with rasterio.open(file) as ds:
        assert (
            ds.crs.to_epsg() == 4326
            and abs(ds.bounds.left + 180) < 1e-6
            and abs(ds.bounds.right - 180) < 1e-6
        )
        top = round((90 - ds.bounds.top) * 12)
        bottom = round((90 - ds.bounds.bottom) * 12)
        assert np.isclose(top, (90 - ds.bounds.top) * 12) and np.isclose(bottom, (90 - ds.bounds.bottom) * 12)
        values = ds.read(1, out_shape=(bottom - top, WIDTH), masked=True, resampling=Resampling.average)
        valid = values.compressed()
        assert valid.min() > 0 and valid.max() < 12
        layer[top:bottom] = np.ma.filled(np.rint(values * 100), SENTINEL).astype("<u2")
    save(layer=layer, name=name)


def screened() -> None:
    # Work with native 30-second pixels in aligned 10×10 blocks. The two masks overlap.
    files = ["PVOUT_level1.tif", "PVOUT_level2.tif", "PVOUT_seasonality_index.tif", "LCOE-PVOUT-25years.tif"]
    keys = ["pv-physical.bin", "pv-land.bin", "pv-season.bin", "pv-cost.bin"]
    factors = [100, 100, 100, 10000]  # daily kWh/kWp, ratio, and USD/kWh converted to tenths of USD/MWh
    layers = [grid() for _ in keys]
    suitability = grid()
    archive = source(
        name="solar.zip",
        url=ARCHIVE,
        digest="31bb8807c32c6ce391ffda7cef5b6f364900e5b638aa5ca6ff1379db41119e48",
    )
    extract(archive=archive, names=files)
    streams = [rasterio.open(CACHE / file) for file in files]
    for ds in streams:
        assert ds.crs.to_epsg() == 4326 and ds.width == 43200 and ds.height == 13800
        assert tuple(ds.bounds) == (-180, -55, 180, 60)
    for i in range(0, 13800, 100):
        counts = []
        offset = 360 + i // 10
        window = ((i, i + 100), (0, 43200))
        for ds, layer, k in zip(streams, layers, factors, strict=True):
            raw = ds.read(1, window=window)
            valid = np.isfinite(raw) & (raw > 0) & (raw < 1e6)
            raw[~valid] = 0
            shape = (10, 10, WIDTH, 10)
            count = valid.reshape(shape).sum(axis=(1, 3), dtype=np.uint16)
            total = raw.reshape(shape).sum(axis=(1, 3), dtype=np.float64)
            scaled = np.rint(total * k / np.maximum(count, 1))
            assert scaled.max() < SENTINEL and scaled.min() >= 0
            layer[offset : offset + 10] = np.where(count > 0, scaled, SENTINEL).astype("<u2")
            counts.append(count)
        a, b, land, _ = counts
        assert np.all(a >= b)
        # Counts, not percentages of a variably defined area. The grid includes coastal water.
        suitability[offset : offset + 10] = np.where((land > 0) | (a > 0), a * 101 + b, SENTINEL).astype(
            "<u2"
        )
    for ds in streams:
        ds.close()
    for name, layer in zip(keys, layers, strict=True):
        save(layer=layer, name=name)
    save(layer=suitability, name="pv-zones.bin")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", choices=["profiles", "yield", "screened", "sunlight"])
    selected = parser.parse_args().only
    if selected in (None, "profiles"):
        load_profiles(
            path=source(
                name="solar.xlsx",
                url=TABLE,
                digest="8a73d15c8ad1e8c8f82bb3b879ac8b34143a420b2b45ba37722394104a63696d",
            )
        )
    if selected in (None, "yield"):
        archive = source(
            name="solar-l0.zip",
            url=YIELD,
            digest="97a206a0ba78ce4d0b08cb640003d0bc5c6066ffc79c63a5dd335bc3ec4852eb",
        )
        extract(archive=archive, names=["PVOUT.tif"])
        global_averages(file=CACHE / "PVOUT.tif", name="pv-yield.bin")
    if selected in (None, "screened"):
        screened()
    if selected in (None, "sunlight"):
        archive = source(
            name="solar-ghi.zip",
            url=GHI,
            digest="8dbe79c6214c1ae4b17f318468084ed7c5abb0fdb3383730b5090d693e18a45a",
        )
        extract(archive=archive, names=["GHI.tif"])
        global_averages(file=CACHE / "GHI.tif", name="sunlight.bin")


if __name__ == "__main__":
    main()
