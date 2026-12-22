# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy>=2", "pandas>=2.2", "fiona==1.10.1", "rasterio==1.5.2"]
# ///
"""WRI Aqueduct 4.0 baseline only. Reproduce with uv run scripts/earth/pressure.py."""

from hashlib import file_digest
from pathlib import Path
from zipfile import ZipFile

import fiona
import numpy as np
import pandas as pd
from rasterio.features import rasterize
from rasterio.transform import from_origin

from source import fetch, packed

URL = "https://files.wri.org/aqueduct/aqueduct-4-0-water-risk-data.zip"
ARCHIVE = "Aqueduct40_waterrisk_download_Y2023M07D05"
SHA = "bd3ed2bce88d6ff1b89191632ad134a2436e1e1d49599382f23a04d513624fc3"
# Class boundaries for the specific indicators, not a generic water risk scale.
LEVELS = {
    "bws": [0.1, 0.2, 0.4, 0.8],
    "bwd": [0.05, 0.25, 0.5, 0.75],
    "iav": [0.25, 0.5, 0.75, 1.0],
}


def prepare(*, source: Path) -> np.ndarray:
    with ZipFile(file=source) as archive:

        def table(*, period: str) -> pd.DataFrame:
            with archive.open(
                name=f"{ARCHIVE}/CVS/Aqueduct40_baseline_{period}_y2023m07d05.csv"
            ) as handle:
                return pd.read_csv(filepath_or_buffer=handle)

        annual = table(period="annual")
        monthly = table(period="monthly")
    assert len(monthly) == 15834
    assert monthly.loc[monthly.duplicated(), "pfaf_id"].tolist() == [353020]
    monthly = monthly.drop_duplicates().set_index(keys="pfaf_id").sort_index()
    assert monthly.index.is_unique
    # Annual records split each sub-basin by land and aquifer. Only collapse
    # these additional dimensions after checking agreement across every piece.
    keys = [f"{key}_{part}" for key in LEVELS for part in ("raw", "cat")]
    assert annual.groupby(by="pfaf_id")[keys].nunique(dropna=False).max().max() == 1
    annual = annual.drop_duplicates(subset="pfaf_id").set_index(keys="pfaf_id")
    assert set(annual.index[annual.bws_cat != -9999]) == set(monthly.index)
    annual = annual.loc[monthly.index]
    blocks: list[np.ndarray] = [np.asarray(monthly.index)[:, None]]
    for key, breaks in LEVELS.items():

        def join(*, what: str, code: str = key) -> np.ndarray:
            return np.column_stack(
                (
                    annual[f"{code}_{what}"],
                    monthly[[f"{code}_{n:02d}_{what}" for n in range(1, 13)]],
                )
            )

        raw = join(what="raw").astype(dtype="<f4")
        category = join(what="cat").astype(dtype=int)
        assert np.isfinite(raw).all()
        assert np.array_equal(raw == -9999, category == -9999)
        normal = category >= 0
        assert np.array_equal(np.digitize(x=raw[normal], bins=breaks), category[normal])
        arid = category == -1
        if key != "iav":
            assert np.array_equal(raw == 1, arid)
            assert int(arid.sum()) == 2868 * 13
            assert np.all(category[raw == 9999] == 4)
            assert np.count_nonzero(raw[:, 1:] == 9999) == 5144
            print(
                key,
                "monthly ratios above 1 outside flags",
                np.sum((raw[:, 1:] > 1) & (raw[:, 1:] < 9999)),
            )
            # The raw numeric placeholder 1 here does not mean 100%.
            raw[arid] = -1
        else:
            assert not arid.any() and not (raw == 9999).any()
        blocks.append(raw)
    result = np.column_stack(tuple(blocks)).astype(dtype="<f4")
    assert result.shape == (15833, 40)
    return result


def draw(*, source: Path, series: np.ndarray) -> np.ndarray:
    dataset = f"/vsizip/{source}/{ARCHIVE}/GDB/Aq40_Y2023D07M05.gdb"
    index = {int(row[0]): i for i, row in enumerate(series)}
    shapes: list[tuple[object, int]] = []
    found: set[int] = set()
    with fiona.open(
        dataset, layer="baseline_monthly", include_fields=["pfaf_id"]
    ) as geo:
        assert geo.crs.to_epsg() == 4326
        for feature in geo:
            code = int(feature.properties["pfaf_id"])
            if code not in index:
                continue
            assert code not in found
            found.add(code)
            shapes.append((feature.geometry, index[code]))
    assert set(index) - found == {353020}
    cells = rasterize(
        shapes=shapes,
        out_shape=(2160, 4320),
        fill=65535,
        transform=from_origin(west=-180, north=90, xsize=1 / 12, ysize=1 / 12),
        dtype="uint16",
    )
    mapped = np.unique(cells[cells != 65535])
    assert set(series[:, 0].astype(int)) - set(series[mapped, 0].astype(int)) == {
        132681,
        232140,
        283661,
        353020,
        422981,
    }
    print("mapped", len(mapped), "of", len(series), "sub-basins", flush=True)
    return cells


def main() -> None:
    path = fetch(name="aq4.zip", url=URL)
    with path.open(mode="rb") as stream:
        assert file_digest(stream, "sha256").hexdigest() == SHA
    series = prepare(source=path)
    cells = draw(source=path, series=series)
    packed(path="aqueduct.bin", values=cells)
    packed(path="pressure.bin", values=series, dtype="<f4")


if __name__ == "__main__":
    main()
