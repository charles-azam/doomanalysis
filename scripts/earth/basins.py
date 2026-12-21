# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "rasterio", "shapely", "fiona"]
# ///
"""FAO Major Hydrological Basins v2. Approximate intersections are purely geographic."""
from collections import defaultdict
import math

import fiona
import numpy as np
from rasterio.features import rasterize
from rasterio.transform import from_origin
from shapely import get_parts
from shapely.geometry import shape
from shapely.geometry.base import BaseGeometry

from source import CACHE, fetch, packed, publish, places

FAO = "https://storage.googleapis.com/fao-maps-catalog-data/projects/SDG6-Basin-Maps/FAO_MBM_v2.zip"
NE = "https://naturalearth.s3.amazonaws.com/50m_cultural/ne_50m_admin_0_countries.zip"
WIDTH = 4320


def raster(*, geometries: list[tuple[BaseGeometry,int]]) -> np.ndarray:
    return rasterize(shapes=geometries, out_shape=(2160,4320),
                     transform=from_origin(west=-180,north=90,xsize=1/12,ysize=1/12),
                     dtype="uint16", fill=0)


def national_grid() -> tuple[list[str],np.ndarray]:
    ids = [""]+[iso for iso,_,_ in places()]
    data: list[tuple[BaseGeometry,int]]=[]
    with fiona.open(fp="zip://"+str(fetch(name="ne.zip",url=NE))) as src:
        for record in src:
            key = record.properties["ISO_A3_EH"]
            if record.properties["ADM0_A3"]=="KOS":
                key = "XKX"
            if key in ids:
                data.append((shape(record.geometry),ids.index(key)))
    grid = raster(geometries=data)
    np.save(file=CACHE/"iso.npy",arr=grid)
    return ids,grid


def area_weights() -> np.ndarray:
    # km² on the authalic sphere. Each cell represents the same angle in longitude.
    dlam = 2*math.pi/WIDTH
    sizes = 6371.0072**2*dlam*(np.cos(np.arange(WIDTH//2)*dlam)-np.cos((np.arange(WIDTH//2)+1)*dlam))
    return np.repeat(sizes[:,None],WIDTH,axis=1)


def main() -> None:
    parts: list[tuple[BaseGeometry,int]] = []
    features: dict[int,dict[str,object]] = {}
    lines: dict[int,list[list[list[float]]]] = {}
    with fiona.open(fp="zip://"+str(fetch(name="fao-basins.zip",url=FAO))) as src:
        for record in src:
            name = record.properties["S6_MB_NAME"]
            idx = int(record.properties["FAO_MB_ID"])
            assert idx not in features and name and idx>0
            geom = shape(record.geometry)
            parts.append((geom,idx))
            loc = max(get_parts(geom),key=lambda p:p.area).representative_point()
            features[idx] = {"name":name,"center":[round(loc.x,4),round(loc.y,4)]}
            # Lines strictly for display. Identify the selected basin on the original polygons.
            lines[idx] = [[[round(x,3),round(y,3)] for x,y,*_ in polygon.exterior.coords]
                          for polygon in get_parts(geom.simplify(.055)) if polygon.area>.0025]
    assert len(parts)==230
    grid = raster(geometries=parts)
    iso, countries = national_grid()
    areas: dict[int,dict[str,float]] = defaultdict(dict)
    regional = grid.astype(np.int32)*256+countries
    sizes = np.bincount(regional.ravel(),weights=area_weights().ravel())
    for n in np.nonzero(sizes)[0]:
        key,place = divmod(int(n),256)
        if key and place:
            areas[key][iso[place]]=round(float(sizes[n]))
    # Pick a real shared cell nearest the middle of each overlap. This gives
    # every selectable territory a reproducible pin inside the basin.
    centers: dict[int,dict[str,list[float]]] = defaultdict(dict)
    flat = regional.ravel()
    ordered = np.argsort(flat,kind="stable")
    starts = np.concatenate(([0], np.flatnonzero(np.diff(flat[ordered]))+1,[flat.size]))
    for start,end in zip(starts[:-1],starts[1:]):
        idx,place = divmod(int(flat[ordered[start]]),256)
        if not idx or not place:
            continue
        point_ids = ordered[start:end]
        y,x = np.divmod(point_ids,WIDTH)
        distances = (y-np.median(y))**2+(x-np.median(x))**2
        k = distances.argmin()
        centers[idx][iso[place]]=[round(float((x[k]+.5)/12-180),5),round(float(90-(y[k]+.5)/12),5)]
    for idx,entry in features.items():
        entry["land"]=areas[idx]
        entry["anchors"]=centers[idx]
        if areas[idx]:
            lead = max(areas[idx],key=lambda place:areas[idx][place])
            entry["center"]=centers[idx][lead]
    packed(path="basins.bin",values=np.where(grid>0,grid,65535))
    publish(path="basins.json",data=features)
    publish(path="basin-lines.json",data=lines)
    print("Basin IDs seen",len(np.unique(grid))-1,len(features),features[7003])


if __name__=="__main__":
    main()
