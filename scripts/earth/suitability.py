# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "rasterio", "shapely", "fiona"]
# ///
"""FAO–IIASA GAEZ v5. Keep dry crop mass separate from national reported harvests."""
import math

import numpy as np
import rasterio
from rasterio.windows import Window

from basins import area_weights, national_grid
from source import CACHE, fetch, packed, publish

BUCKET = "https://storage.googleapis.com/fao-gismgr-gaez-v5-data/DATA/GAEZ-V5/MAPSET/"
GROUPS = ("WHE","MZE","RCW","RCD","SOY","BRL")
WATER = "RES05-WDC"
YIELD = "RES05-YCX"


def cover(*,code: str) -> np.ndarray:
    url = f"{BUCKET}LR-LCC/GAEZ-V5.LR-LCC.{code}.tif"
    output = np.empty((2160,4320))
    with rasterio.open(fp=fetch(name=code+".tif",url=url)) as grid:
        assert grid.shape==(21600,43200) and grid.bounds.left==-180 and grid.bounds.top==90
        # Aggregate the original, not the precomputed overview. Weight lon-lat cells by surface area.
        area = np.sin((np.arange(21600)+.5)*math.pi/21600).reshape(2160,10)
        weights = area/area.sum(axis=1,keepdims=True)
        for start in range(0,2160,36):
            block=grid.read(indexes=1,window=Window(col_off=0,row_off=start*10,width=43200,height=360))
            assert np.isfinite(block).all() and block.min()>=0 and block.max()<100.01
            mean=block.reshape(36,10,4320,10).mean(axis=3)
            output[start:start+36] = (mean*weights[start:start+36,:,None]).sum(axis=1)
    packed(path=f"land/{code}.bin",values=np.rint(output*10))
    return output


def layer(*, code: str,crop: str,regime: str) -> np.ndarray:
    prefix = "water" if code==WATER else ""
    file = f"GAEZ-V5.{code}.HP0120.AGERA5.HIST.{crop}.{regime}.tif"
    with rasterio.open(fp=fetch(name=("wdc" if code==WATER else "")+crop+regime+".tif",url=f"{BUCKET}{code}/{file}")) as source:
        values = source.read(indexes=1)
        assert values.shape == (2160,4320) and source.bounds.top==90 and source.bounds.left==-180
        assert np.all(np.rint(values)==values) and values.max()<32768
        # -9 outside the land mask, -1 outside the cropland mask. Zero stays zero.
        assert np.all((values>=0)|(values==-9)|(values==-1))
        packed(path=f"land/{prefix}{crop}{regime}.bin",values=np.where(values<0,65535,values))
        return values


def weighted(*, values: np.ndarray, area: np.ndarray, ids: np.ndarray) -> np.ndarray:
    return np.bincount(ids.ravel(),weights=(values*area).ravel())


def main() -> None:
    regions,grid = national_grid()
    areas = area_weights()*100
    cropland = cover(code="LC02")
    current = cropland*areas/100
    np.save(file=CACHE/"cropped.npy",arr=current)
    hectares = weighted(values=cropland/100,area=areas,ids=grid)
    print("All cropland cells (Mha)",current.sum()/1e6,flush=True)
    for code in ("LC04","LC01"):
        coverage = cover(code=code)
        print(code,"Mha",np.sum(coverage*areas/100)/1e6,flush=True)
    result: dict[str,dict[str,list[int|float|None]]] = {}
    for crop in GROUPS:
        matrix: dict[str,list[int|float|None]] = {}
        for regime in ("HRLM","HILM","LRLM","LILM"):
            original = layer(code=YIELD,crop=crop,regime=regime)
            valid = np.where(original>=0,current,0)
            total = weighted(values=original,area=valid,ids=grid)
            counts = np.bincount(grid.ravel(),weights=valid.ravel())
            for i,key in enumerate(regions):
                if not i or not round(float(hectares[i])) or not round(float(counts[i])):
                    continue
                row = matrix.setdefault(key,[round(float(hectares[i])),round(float(counts[i])),None,None,None,None])
                assert row[1]==round(float(counts[i]))
                row[2+("HRLM","HILM","LRLM","LILM").index(regime)] = round(float(total[i]/counts[i]))
            if regime[1]=="I":
                deficit = layer(code=WATER,crop=crop,regime=regime)
                assert np.array_equal(a1=deficit>=0,a2=original>=0)
        result[crop]=matrix
        print(crop,len(matrix),matrix.get("EGY"),matrix.get("FRA"),flush=True)
    publish(path="land/scenarios.json",data=result)


if __name__=="__main__":
    main()
