# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "rasterio", "shapely", "fiona"]
# ///
"""Match 30″ cells before comparing farming systems.

A cell can pass the GAEZ threshold in several systems. Store areas of each
combination instead of subtracting totals from different footprints. This
also distinguishes the two directions of change within a comparison.
"""

from contextlib import ExitStack
import math

import numpy as np
import rasterio
from rasterio.windows import Window

from access import AMBIGUOUS, H, IDS, LIMIT, OUT, STRIP, W, sources
from exposure_weights import areas, region
from source import publish
from suitability import GROUPS

ORDER = ("HRLM", "HILM", "LRLM", "LILM")


def main() -> None:
    paths = sources()
    tiles = areas()
    modes = {
        crop: [crop + m for m in ORDER if crop + m not in AMBIGUOUS] for crop in GROUPS
    }
    joint = {
        crop: np.zeros((len(IDS) * (1 << len(cases)), 4))
        for crop, cases in modes.items()
    }
    angle = math.pi / H
    ha = (
        100
        * 6371.0072**2
        * angle
        * (np.cos(np.arange(H) * angle) - np.cos((np.arange(H) + 1) * angle))
    )
    with ExitStack() as stack:

        def opened(*, name: str) -> rasterio.DatasetReader:
            layer = stack.enter_context(rasterio.open(fp=paths[name]))
            assert layer.shape == (H, W) and layer.bounds == (-180, -90, 180, 90)
            assert layer.crs.to_epsg() == 4326
            return layer

        base = [
            opened(name=name)
            for name in ("Exclusions.tif", "LC02.tif", "LC03.tif", "LC05.tif")
        ]
        files = {
            crop: [opened(name="fine" + key + ".tif") for key in cases]
            for crop, cases in modes.items()
        }
        for start in range(0, H, STRIP):
            window = Window(col_off=0, row_off=start, width=W, height=STRIP)
            top = 90 - start // 120
            countries = region(tiles=tiles, rate=120, top=top, bottom=top - 2)
            mask = base[0].read(indexes=1, window=window)
            ii = np.flatnonzero(mask)
            ids = countries.ravel()[ii].astype(np.int32)
            weights = ha[start + ii // W]
            clear = weights * (mask.ravel()[ii] == 1)
            lc = np.stack(
                [layer.read(indexes=1, window=window).ravel()[ii] for layer in base[1:]]
            ).astype(np.float64)
            lc *= clear / np.maximum(100, lc.sum(axis=0))
            cols = [weights, clear, lc[0], lc[1] + lc[2]]
            for crop, series in files.items():
                usable = np.ones(len(ii), dtype=np.bool_)
                zone = ids * (1 << len(series))
                for i, layer in enumerate(series):
                    grade = layer.read(indexes=1, window=window).ravel()[ii]
                    usable &= (grade > 0) & (grade <= 8)
                    zone += (grade <= LIMIT).astype(np.int32) << i
                matched = zone[usable]
                sums = joint[crop]
                for i, col in enumerate(cols):
                    sums[:, i] += np.bincount(
                        matched, weights=col[usable], minlength=len(sums)
                    )
            if top % 10 == 0:
                print("latitude", top, flush=True)
    for crop, stats in joint.items():
        by_id = stats.reshape(len(IDS), -1, 4)
        assert np.all(by_id[:, :, 0] >= by_id[:, :, 1] - 0.0001)
        assert np.all(by_id[:, :, 1] >= by_id[:, :, 2] + by_id[:, :, 3] - 0.0001)
        world = by_id.sum(axis=0)
        data = {
            iso: row.round(3).tolist()
            for i, (iso, row) in enumerate(zip(IDS, by_id, strict=True))
            if i and row[:, 0].sum() > 0
        }
        data["world"] = world.round(3).tolist()
        data["outside"] = by_id[0].round(3).tolist()
        publish(path=OUT + crop + "-matched.json", data=data)
        print(crop, len(data) - 2, world.sum(axis=0) / 1e6, flush=True)


if __name__ == "__main__":
    main()
