# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy>=2.2,<3", "pyproj>=3.7,<4", "rasterio>=1.4,<2"]
# ///
"""uv run scripts/society/settlement.py

Schiavina, Freire, Carioli & MacManus (2023), GHS-POP R2023A.
https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE
Pesaresi et al. (2024). https://doi.org/10.1080/17538947.2024.2390454
© European Union, CC BY 4.0. Aggregate 30″ counts to 5′, then divide by
the geodesic area of each entire destination cell, including coastal water.
GHSL Data Package 2023 §2.5.3 defines −200 as NoData even if GDAL has no tag.
"""

import gzip
import shutil
import zipfile

import numpy as np
import rasterio
from numpy.typing import NDArray
from pyproj import Geod
from rasterio.windows import Window

from source import CACHE, ROOT, source

NAME = "GHS_POP_E2020_GLOBE_R2023A_4326_30ss"
URL = f"https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_POP_GLOBE_R2023A/{NAME}/V1-0/{NAME}_V1_0.zip"
WIDTH = 4320
HEIGHT = 2160
FACTOR = 10
MISSING = 65535


def areas() -> NDArray[np.float64]:
    earth = Geod(ellps="WGS84")
    result = np.empty(HEIGHT, dtype=np.float64)
    span = 360 / WIDTH
    for row in range(HEIGHT):
        north = 90 - span * row
        south = 90 - span * (row + 1)
        area, _ = earth.polygon_area_perimeter(
            lons=[0, span, span, 0],
            lats=[south, south, north, north],
        )
        result[row] = area / 1e6
    assert 510_065_000 < result.sum() * WIDTH < 510_067_000
    return result


def main() -> None:
    path = source(name="ghs.zip", url=URL, sha="8de311f475322cebb920edd870dda0f50fb1750a2a2c0f533c9ecf2f41589c45")
    raster = CACHE / (NAME + ".tif")
    with zipfile.ZipFile(path) as archive:
        with archive.open(NAME + "_V1_0.tif") as file, raster.open("wb") as target:
            shutil.copyfileobj(file, target)
    surface = areas()
    result = np.full((HEIGHT, WIDTH), MISSING, dtype="<u2")
    total = 0.0
    recovered = 0.0
    with rasterio.open(raster) as src:
        assert src.crs.to_epsg() == 4326 and src.count == 1
        # The source extends slightly past both datelines, and ends short of
        # both poles. Assign a whole count to the cell containing its centre.
        t = src.transform
        x = np.floor((180 + t.c + (np.arange(src.width) + 0.5) * t.a) * 120).astype(int)
        y = np.floor((90 - t.f - (np.arange(src.height) + 0.5) * t.e) * 120).astype(int)
        assert np.all(np.diff(x) == 1) and np.all(np.diff(y) == 1)
        assert x[0] == -1 and x[-1] == WIDTH * FACTOR
        assert y[0] > 0 and y[-1] < HEIGHT * FACTOR
        for start in range(0, HEIGHT, 24):
            stop = min(HEIGHT, start + 24)
            rows = (stop - start) * FACTOR
            subset = (start * FACTOR <= y) & (y < stop * FACTOR)
            data = np.full((rows, WIDTH * FACTOR), -200.0)
            if np.any(subset):
                offset = int(np.argmax(subset))
                size = int(subset.sum())
                block = src.read(1, window=Window(0, offset, src.width, size))
                assert np.all((block >= 0) | (block == -200)) and np.isfinite(block).all()
                total += float(np.maximum(0, block).sum())
                local = int(y[offset] - start * FACTOR)
                data[local:local + size, :] = block[:, 1:-1]
                # The west overshoot contains a small residential population.
                # Its centres fall just east of the date line when wrapped.
                for source_column, target_column in ((0, -1), (-1, 0)):
                    excess = block[:, source_column]
                    edge = data[local:local + size, target_column]
                    present = excess >= 0
                    edge[present] = np.maximum(0, edge[present]) + excess[present]
            grouped = data.reshape(stop - start, FACTOR, WIDTH, FACTOR)
            valid = np.any(grouped >= 0, axis=(1, 3))
            counts = np.maximum(0, grouped).sum(axis=(1, 3))
            km2 = surface[start:stop, None]
            encoded = np.rint(3000 * np.log1p(counts / km2))
            assert encoded.max() < MISSING
            result[start:stop] = np.where(valid, encoded, MISSING).astype("<u2")
            recovered += float((np.expm1(encoded / 3000) * km2).sum())
    assert 7.6e9 < total < 8e9 and abs(total - recovered) < 0.0002 * total
    out = ROOT / "public/atlas/society/density.bin"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(gzip.compress(result.tobytes(), compresslevel=9, mtime=0))
    print(f"{WIDTH} × {HEIGHT}, {total:,.0f} → {recovered:,.0f} people, {out.stat().st_size:,} bytes")
    for city, x, y in (("Cairo", 31.24, 30.05), ("Paris", 2.35, 48.86), ("Atlantic", -32, 0)):
        value = result[int((90 - y) * 12), int((x + 180) * 12)]
        print(city, np.expm1(value / 3000) if value != MISSING else "no data")


if __name__ == "__main__":
    main()
