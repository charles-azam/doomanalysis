# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "rasterio", "shapely", "fiona"]
# ///
"""ETOPO surface, illustration shading, Natural Earth river centre lines and lakes."""
import math

import fiona
import numpy as np
import rasterio
from rasterio.enums import Resampling
from shapely import get_parts
from shapely.geometry import shape

from source import fetch, packed, publish

RELIEF = "https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif"
NE = {"streams": ("riverzip.zip","https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_rivers_lake_centerlines.zip"),
      "lakes": ("lakeszip.zip", "https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_lakes.zip")}


def surface() -> None:
    with rasterio.open(fp=fetch(name="relief.tif", url=RELIEF)) as grid:
        assert grid.shape == (10800, 21600) and grid.transform.c == -180 and grid.transform.f == 90
        height = grid.read(indexes=1, out_shape=(2160,4320), resampling=Resampling.average)
    assert np.isfinite(height).all() and -12000 < height.min() < -7000 and 9000 > height.max() > 6000
    packed(path="elevation.bin", values=np.rint(height)+12000)
    # A light relief texture. Twelve-fold vertical exaggeration, light from the northwest.
    z = height.reshape(1080, 2, 2160, 2).mean(axis=(1,3))
    step = math.pi * 6_371_000 / 1080
    coast = np.clip(np.sin(np.arange(.5,1080) * math.pi/1080), .1, 1)
    north, east = np.gradient(z)
    north *= 12 / step
    east *= 12 / (step*coast[:, None])
    slope = (1 + .68*(east+north)) / np.sqrt(1+north**2+east**2)
    shade = np.clip((slope-1)*35,-45,15)
    packed(path="light.bin", values=np.rint(shade), dtype="i1")


def streams() -> None:
    layers: dict[str, list[tuple[int, str, list[list[float]]]]] = {}
    for key, (filename, url) in NE.items():
        layers[key] = []
        with fiona.open(fp="zip://"+str(fetch(name=filename,url=url))) as src:
            for row in src:
                level = int(row.properties["scalerank"])
                if level > 7 or row.geometry is None:
                    continue
                obj = shape(row.geometry).simplify(.018)
                for part in get_parts(obj):
                    geom = part if key == "streams" else part.exterior
                    path = [[round(x,3),round(y,3)] for x,y,*_ in geom.coords]
                    layers[key].append((level,row.properties.get("name_en") or row.properties["name"] or "",path))
    publish(path="rivers.json",data=layers)


if __name__ == "__main__":
    surface()
    streams()
