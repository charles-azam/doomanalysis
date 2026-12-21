# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy","netCDF4","rasterio","fiona","shapely"]
# ///
"""Annual weather exposure over one fixed population and cropland footprint.
Run exposure_weights.py first. Separate ODbL / DbCL data for the SPEI products.
"""

import argparse
import calendar
import datetime as dt
import gzip

import netCDF4 as nc
import numpy as np
from exposure_weights import FOOTPRINT, IDS
from numpy.typing import NDArray
from source import PUBLIC, fetch, publish

PSL = "https://downloads.psl.noaa.gov/Datasets/cpc_global_temp/"
SPEI = "https://spei.csic.es/spei_database_2_11/nc/"
type Field = NDArray[np.uint16]
type Counts = NDArray[np.float64]
MISSING = 65535
SIDE = 60
THRESHOLDS = (1, 7, 30, 90)
MONTHS = (1, 3, 6, 9)
VERSION = "exposure"
# Shape of one weather grid
H, W = 360, 720


def encoded(*, path: str, data: Field) -> None:
    dest = PUBLIC / VERSION / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    assert data.dtype == np.dtype("<u2")
    dest.write_bytes(data=gzip.compress(data=data.tobytes(), compresslevel=5, mtime=0))


def time_tiles(*, block: Field, key: str, side: int) -> None:
    _, h, w = block.shape
    assert (h, w) == (6 * side, 12 * side)
    for row in range(6):
        for col in range(12):
            data = block[
                :, row * side : (row + 1) * side, col * side : (col + 1) * side
            ]
            encoded(path=f"{key}/pin{row * 12 + col}.bin", data=data)
    for i, frame in enumerate(block):
        encoded(path=f"{key}/y{i}.bin", data=frame)


def wrank(*, block: Field, thresholds: tuple[int, ...], first: int, key: str) -> None:
    with np.load(file=FOOTPRINT) as ref:
        ids, cells, pop, land, names = (
            ref[x] for x in ("country", "cell", "pop", "land", "names")
        )
        assert list(names) == IDS

    def totals(*, weights: Counts) -> Counts:
        sums = np.bincount(ids, weights=weights, minlength=len(IDS))
        sums[0] = weights.sum()
        return sums

    overall = np.column_stack([totals(weights=pop), totals(weights=land)])
    # Keep matched denominators separate for each source and year.
    arrays = np.empty((len(IDS), len(block), 2, len(thresholds) + 1), dtype=np.int64)
    for i, frame in enumerate(block):
        raw = frame.ravel()[cells]
        valid = raw != MISSING
        for group, weight in enumerate((pop, land)):
            included = valid * weight
            arrays[:, i, group, 0] = np.rint(totals(weights=included))
            for t, threshold in enumerate(thresholds, start=1):
                arrays[:, i, group, t] = np.rint(
                    totals(weights=included * (raw >= threshold))
                )
    assert np.all(np.diff(arrays, axis=-1) <= 0)
    assert np.all(arrays[:, :, :, 0] <= np.rint(overall)[:, None, :])
    codes = ["WLD", *IDS[1:]]
    counts = {
        code: arrays[j].tolist() for j, code in enumerate(codes) if overall[j].max() > 0
    }
    bases = {
        code: np.rint(overall[j]).astype(np.int64).tolist()
        for j, code in enumerate(codes)
        if code in counts
    }
    publish(
        path=f"{VERSION}/{key}/counts.json",
        data={
            "start": first,
            "end": first + len(block) - 1,
            "thresholds": thresholds,
            "bases": bases,
            "series": counts,
        },
    )
    coverage = np.divide(
        arrays[:, -1, :, 0], overall, out=np.zeros_like(overall), where=overall > 0
    )
    print(
        key,
        "Covered 90%+",
        np.sum(coverage[1:] >= 0.9, axis=0),
        "world",
        arrays[0, -1],
        "vs",
        overall[0],
        flush=True,
    )


def drought(*, months: int) -> None:
    start = 1902
    key = f"spei{months:02d}"
    path = fetch(name=key + ".nc", url=SPEI + key + ".nc")
    with nc.Dataset(filename=str(path)) as data:
        assert data.version == "2.11.0"
        lat, lon, time, spei = (
            data.variables[k] for k in ("lat", "lon", "time", "spei")
        )
        assert np.allclose(lat[:], np.arange(-89.75, 90, 0.5)) and np.allclose(
            lon[:], np.arange(-179.75, 180, 0.5)
        )
        assert spei.shape == (1488, H, W)
        dates = nc.num2date(times=time[:], units=time.units, calendar=time.calendar)
        assert all(
            (date.year, date.month) == (1901 + i // 12, 1 + i % 12)
            for i, date in enumerate(dates)
        )
        block = np.full((2025 - start, H, W), MISSING, dtype="<u2")
        mask = np.full_like(block, MISSING)
        for i, year in enumerate(range(start, 2025)):
            # Full calendar years only. 1901 starts with an incomplete rolling window.
            j = (year - 1901) * 12
            raw = spei[j : j + 12, ::-1, :].filled(fill_value=np.nan)
            valid = np.all(np.isfinite(raw), axis=0)
            inside = raw[:, valid] <= -1.5
            block[i, valid] = np.sum(inside, axis=0)
            mask[i, valid] = np.sum(inside * (1 << np.arange(12))[:, None], axis=0)
        for row in range(6):
            for col in range(12):
                data = mask[
                    :, row * SIDE : (row + 1) * SIDE, col * SIDE : (col + 1) * SIDE
                ]
                encoded(path=f"{key}/months{row * 12 + col}.bin", data=data)
    assert np.all((block == MISSING) | (block <= 12))
    wrank(block=block, thresholds=MONTHS, first=start, key=key)
    time_tiles(block=block, key=key, side=SIDE)


def cpc(*, year: int, metric: str, levels: tuple[int, ...]) -> Field:
    name = f"{metric}.{year}.nc"
    path = fetch(name=name, url=PSL + name)
    days = 366 if calendar.isleap(year) else 365
    out = np.full((len(levels), H, W), MISSING, dtype="<u2")
    with nc.Dataset(filename=str(path)) as src:
        lat, lon, t, v = (src.variables[x] for x in ("lat", "lon", "time", metric))
        assert np.allclose(lat[:], np.arange(89.75, -90, -0.5)) and np.allclose(
            lon[:], np.arange(0.25, 360, 0.5)
        )
        assert v.units == "degC" and v.shape == (days, H, W)
        assert np.all(np.diff(t[:]) == 24)
        first = nc.num2date(times=t[0], units=t.units)
        assert dt.date(year=first.year, month=first.month, day=first.day) == dt.date(
            year=year, month=1, day=1
        )
        # High observations can exceed the nominal valid_range. The stored
        # actual_range is also stale for some older files. Count actual array
        # values, excluding the flagged fill value, after checking extremes.
        v.set_auto_mask(False)
        valid = np.ones((H, W), dtype=bool)
        counts = np.zeros_like(out)
        outside = 0
        for i in range(0, days, 40):
            vals = np.asarray(v[i : i + 40])
            reported = np.isfinite(vals) & (vals != v.missing_value)
            # The input includes a daily minimum of 77.44 °C in January 1982.
            # Exclude a cell-year on any implausible reading, never clip or
            # replace a suspect day. The screen does not validate all records.
            keep = (vals >= -100) & (vals <= (50 if metric == "tmin" else 60))
            outside += int(np.sum((~keep) & reported))
            reported &= keep
            valid &= np.all(reported, axis=0)
            for n, level in enumerate(levels):
                counts[n] += np.sum(vals >= level, axis=0, dtype=np.uint16)
        # NOAA lists complete days missing in these years. A zero across
        # the whole validity mask produces no annual readings or ranking.
        if year in (1981, 1983, 1984, 1985, 1986, 1992):
            assert not valid.any(), name
        else:
            assert valid.sum() > 52000, (name, int(valid.sum()))
        out[:, valid] = counts[:, valid]
        print(name, int(valid.sum()), "complete, screened observations:", outside, flush=True)
    return np.roll(out, 360, axis=2)


def heat(*, metric: str) -> None:
    levels = (35, 40) if metric == "tmax" else (25,)
    start = 1979
    blocks = np.empty((len(levels), 2026 - start, H, W), dtype="<u2")
    for idx, year in enumerate(range(start, 2026)):
        blocks[:, idx] = cpc(year=year, metric=metric, levels=levels)
    for level, block in zip(levels, blocks, strict=True):
        key = metric + str(level)
        wrank(block=block, thresholds=THRESHOLDS, first=start, key=key)
        time_tiles(block=block, key=key, side=SIDE)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "task", choices=["drought", "tmax", "tmin", "all"], nargs="?", default="all"
    )
    task = parser.parse_args().task
    if task in ("drought", "all"):
        for months in (3, 12):
            drought(months=months)
    for part in ("tmax", "tmin"):
        if task in (part, "all"):
            heat(metric=part)


if __name__ == "__main__":
    main()
