# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy","rasterio","fiona","shapely"]
# ///
"""Map the FAO/IIASA estimates on the historical harvested area. Retain the gap's own mask."""
import csv
from io import TextIOWrapper
from zipfile import ZipFile

import numpy as np
import rasterio

from source import fetch, packed, publish, places
from basins import national_grid
from suitability import BUCKET

ITEMS={"WHE":"15","MZE":"56","RCW":"27","SOY":"236","BRL":"44"}
PRICE="https://bulks-faostat.fao.org/production/Prices_E_All_Data_(Normalized).zip"
KEYS={"area":"RES06-HAR","production":"RES06-PRD","actual":"RES06-YLD","gap":"RES07-QGA"}


def records() -> None:
    iso = {m49: key for key, m49, _ in places()}
    rates:dict[str,dict[str,dict[int,tuple[float,str]]]]={}
    with ZipFile(file=fetch(name="price.zip",url=PRICE)) as data:
        file=next(i for i in data.namelist() if "Normalized" in i and i.endswith(".csv"))
        with data.open(name=file) as binary,TextIOWrapper(buffer=binary,encoding="utf-8-sig",newline="") as stream:
            for row in csv.DictReader(stream):
                if row["Item Code"] not in ITEMS.values() or row["Months Code"]!="7021" or row["Element Code"]!="5532":
                    continue
                area=row["Area Code (M49)"].lstrip("'")
                year=int(row["Year"])
                if area not in iso or not 2015<=year<=2024 or not row["Value"]:
                    continue
                key=iso[area]
                crop=next(code for code,value in ITEMS.items() if value==row["Item Code"])
                series=rates.setdefault(crop,{}).setdefault(key,{})
                assert row["Unit"]=="USD" and year not in series and row["Flag"] in ("A","I","X","E","B")
                price=float(row["Value"])
                assert price>0
                series[year]=price,row["Flag"]
    print("Grower prices",[(k,len(v),max(y for s in v.values() for y in s))for k,v in rates.items()])
    publish(path="land/prices.json",data=rates)


def layer(*, code:str,crop:str,mode:str="WST") -> np.ndarray:
    group=KEYS[code]
    name=f"{group}-{crop}-{mode}.tif"
    url=f"{BUCKET}{group}/GAEZ-V5.{group}.{crop}.{mode}.tif"
    with rasterio.open(fp=fetch(name=name,url=url)) as grid:
        assert grid.shape==(2160,4320) and grid.bounds.left==-180 and grid.bounds.top==90
        assert grid.nodata==0 and grid.scales[0]==(1 if code=="actual" else 1000)
        values=grid.read(indexes=1).astype(dtype="float64")*grid.scales[0]
        assert values.min()>=0 and np.isfinite(values).all()
        if mode=="WST":
            # The physical units vary by six orders of magnitude. The zero code
            # remains reserved for a value below the display precision.
            raw=np.rint(np.log1p(values)*5000)
            assert raw.max()<65535
            packed(path=f"land/{code}{crop}.bin",values=np.where(values>0,np.maximum(1,raw),65535))
        return values


def sums(*, values:np.ndarray,ids:np.ndarray) -> np.ndarray:
    return np.bincount(ids.ravel(),weights=values.ravel())


def main() -> None:
    records()
    regions,grid = national_grid()
    totals:dict[str,dict[str,dict[str,object]]]={}
    for crop in ITEMS:
        area=layer(code="area",crop=crop)
        production=layer(code="production",crop=crop)
        observed=layer(code="actual",crop=crop)
        gap=layer(code="gap",crop=crop)
        irrigated=layer(code="area",crop=crop,mode="WSI")
        rain=layer(code="area",crop=crop,mode="WSR")
        assert np.abs(production-area*observed).sum()<production.sum()*1e-5
        assert np.abs(area-rain-irrigated).sum()<area.sum()*1e-5
        assert gap[area==0].sum()==0
        data={"production":production,"harvest":area,"matched":np.where(gap>0,area,0),
              "base":np.where(gap>0,production,0),"gap":gap,"irrigated":irrigated,"rain":rain}
        national={k:sums(values=v,ids=grid) for k,v in data.items()}
        # Pick an illustrative cell by the mapped harvested area (a physical quantity),
        # before comparing any response to additional inputs.
        high=np.zeros(len(regions))
        np.maximum.at(high,grid.ravel(),area.ravel())
        hits=np.nonzero(((area==high[grid])&(area>0)).ravel())[0]
        points={int(grid.ravel()[j]):[round((j%4320+0.5)/12-180,5),round(90-(j//4320+0.5)/12,5)] for j in hits}
        results:dict[str,dict[str,object]]={}
        for i,key in enumerate(regions):
            if not key or high[i]==0:
                continue
            row:dict[str,object]={key:round(float(array[i]),8) if array[i]>0 else None for key,array in national.items()}
            row["point"]=points[i]
            results[key]=row
        results["WLD"]={key:round(float(values.sum()),3) for key,values in data.items()}
        totals[crop]=results
        print(crop,len(results)-1,results["WLD"],results["EGY"],flush=True)
    publish(path="land/harvested.json",data=totals)


if __name__=="__main__":
    main()
