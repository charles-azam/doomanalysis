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

BASE = "https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_POP_GLOBE_R2023A/"
FILES = {
    1975: "9f4184b8723b9bd7aee7497307bb92674bc6961aa99efbddbebe7cfd12a58c02",
    1990: "c1b51512356fad3865376fae36e8e4908846866a966f2a267b1d51f2138db040",
    2000: "67304fd1e6bf71619739bbbc560e8a0863da33f4192a42219578a824bd6f0813",
    2010: "3999a1d42d071db95f8cfb891442212d4ed4c46adecd6f0feed58ac43e26b736",
    2020: "8de311f475322cebb920edd870dda0f50fb1750a2a2c0f533c9ecf2f41589c45",
}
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


def density(*, year: int, surface: NDArray[np.float64]) -> NDArray[np.float64]:
    name = f"GHS_POP_E{year}_GLOBE_R2023A_4326_30ss"
    url = f"{BASE}{name}/V1-0/{name}_V1_0.zip"
    path = source(name="ghs.zip" if year == 2020 else f"ghs{year}.zip", url=url, sha=FILES[year])
    raster = CACHE / (name + ".tif")
    with zipfile.ZipFile(path) as archive:
        with archive.open(name + "_V1_0.tif") as file, raster.open("wb") as target:
            shutil.copyfileobj(file, target)
    values = np.full((HEIGHT, WIDTH), np.nan, dtype=np.float64)
    total = 0.0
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
            values[start:stop] = np.where(valid, counts / km2, np.nan)
    assert 3.8e9 < total < 8e9 and abs(total - np.nansum(values * surface[:, None])) < 0.0001 * total
    print(year, "source sum", f"{total:,.0f}", "peak", f"{np.nanmax(values):,.0f}")
    return values


def save(*, values: NDArray[np.float64], surface: NDArray[np.float64], suffix: str) -> None:
    change = suffix == "-change"
    if change:
        # A log difference would be a ratio. Subtract the unrounded densities
        # first and centre a signed logarithmic encoding on 32767.
        encoded = 32767 + np.rint(2500 * np.sign(values) * np.log1p(np.abs(values)))
        recovered = np.sign(encoded - 32767) * np.expm1(np.abs(encoded - 32767) / 2500)
    else:
        encoded = np.rint(3000 * np.log1p(values))
        recovered = np.expm1(encoded / 3000)
    assert np.nanmin(encoded) >= 0 and np.nanmax(encoded) < MISSING
    result = np.where(np.isnan(values), MISSING, encoded).astype("<u2")
    start = np.nansum(values * surface[:, None])
    finish = np.nansum(recovered * surface[:, None])
    assert abs(start - finish) < 0.0002 * start
    out = ROOT / f"public/atlas/society/density{suffix}.bin"
    out.parent.mkdir(parents=True, exist_ok=True)
    content = gzip.compress(result.tobytes(), compresslevel=9, mtime=0)
    if not out.exists() or out.read_bytes() != content:
        out.write_bytes(content)
    print(f"{out.name} · {WIDTH} × {HEIGHT}, {start:,.0f} → {finish:,.0f} people, {out.stat().st_size:,} bytes")
    for city, x, y in (("Cairo", 31.24, 30.05), ("Paris", 2.35, 48.86), ("Atlantic", -32, 0)):
        print(city, recovered[int((90 - y) * 12), int((x + 180) * 12)])


def main() -> None:
    surface = areas()
    initial = density(year=1975, surface=surface)
    save(values=initial, surface=surface, suffix="-1975")
    for year in (1990, 2000, 2010):
        save(values=density(year=year, surface=surface), surface=surface, suffix=f"-{year}")
    recent = density(year=2020, surface=surface)
    save(values=recent, surface=surface, suffix="")
    save(values=recent - initial, surface=surface, suffix="-change")


if __name__ == "__main__":
    main()
