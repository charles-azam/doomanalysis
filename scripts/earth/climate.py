# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy"]
# ///
"""CRU TS 4.10. Rebuild annual fields and local climatologies, 1961–2025.
Derived gridded data are distributed separately under ODbL 1.0.
"""
import calendar
import gzip

import numpy as np

from source import CACHE, fetch, packed

GRID = "https://crudata.uea.ac.uk/cru/data/hrg/cru_ts_4.10/cruts.2604091129.v4.10/"
PERIODS = {"61":slice(0,30), "91":slice(30,60), "25":slice(64,65)}
KEYS = ("tmp", "pre", "tmx", "pet", "vap", "wet", "frs")
DAYS = np.array([[calendar.monthrange(y,m)[1] for m in range(1,13)] for y in range(1961,2026)])[:,:,None,None]
# Store unsigned fixed-point values. The last code is reserved for missing data.
SCALE = {"tmp":100, "pre":1, "tmx":100, "pet":1, "vap":100, "wet":10, "frs":10, "balance":1}
OFFSET = {"tmp":10000, "tmx":10000, "balance":20000}


def decade(*, key: str, year: int, station: bool=False) -> np.ndarray:
    end = min(year+9,2025)
    name = f"cru_ts4.10.{year}.{end}.{key}.{'stn' if station else 'dat'}.gz"
    path = fetch(name=name,url=GRID+key+"/"+name)
    # Legacy ASCII format, southernmost row first. Static land mask.
    with gzip.open(filename=path) as stream:
        raw = np.frombuffer(buffer=stream.read(), dtype=np.uint8).reshape(-1,5761)
    assert np.all(raw[:,-1] == 10), name
    data = raw[:,:5760].copy().view("S8").astype(dtype=np.int32).reshape(-1,12,360,720)[:,:,::-1,:]
    assert data.shape[0] == end+1-year and np.all((data==-999)==(data[0,0]==-999))
    return data


def fields(*, key: str, years: np.ndarray, mask: np.ndarray) -> None:
    for label, period in PERIODS.items():
        avg = years[period].mean(axis=0)
        code = np.rint(avg*SCALE[key])+OFFSET.get(key,0)
        packed(path=f"weather/{key}-{label}.bin",values=np.where(mask,code,65535))


def compile_var(*, key: str, mask: np.ndarray, monthly: np.memmap, history: np.memmap) -> np.ndarray:
    sampled = key in ("tmp","pre")
    reading = np.zeros((65,12,int(mask.sum())),dtype=np.float32)
    count = np.zeros((65,reading.shape[-1]),dtype=np.int16)
    for i,year in enumerate(range(1961,2026,10)):
        period = slice(i*10,i*10+10)
        values = decade(key=key,year=year)
        assert np.all(mask == (values[0,0]!=-999))
        reading[period] = values[:,:,mask] / (100 if key in ("wet","frs") else 10)
        if sampled:
            support = decade(key=key,year=year,station=True)
            count[period] = (support[:,:,mask]>0).sum(axis=1)
    data = reading.astype(dtype=np.float64)
    if key=="pet":
        data *= DAYS[:,:,:,0]
    if key=="tmx":
        # Warmest month, averaged daily highs (not the single hottest day).
        annual = data.max(axis=1)
    elif key in ("tmp","vap"):
        annual = (data*DAYS[:,:,:,0]).sum(axis=1)/DAYS.sum(axis=1)[:,:,0]
    else:
        annual = data.sum(axis=1)
    result = np.zeros((65,360,720),dtype=np.float64)
    result[:,mask] = annual
    fields(key=key,years=result,mask=mask)
    if sampled:
        index = 0 if key=="tmp" else 1
        history[index][:,mask] = np.rint(annual * (10 if key=="tmp" else 1)) + OFFSET.get(key,0)
        history[index+2][:,mask] = count
        for label,period in PERIODS.items():
            months = np.full((360,720),65535)
            months[mask] = count[period].sum(axis=0)
            packed(path=f"weather/{key}-n{label}.bin",values=months)
    for i,period in enumerate(PERIODS.values()):
        climatology = data[period].mean(axis=0)
        # Monthly units ×10, plus 1000 for temperatures. A missing grid cell stays missing.
        enc = np.rint(climatology*10)+(1000 if key in ("tmp","tmx") else 0)
        assert enc.min()>=0 and enc.max()<65535
        monthly[i,KEYS.index(key)][:,mask] = enc
    print(key,"annual range",annual.min(),annual.max(),flush=True)
    return result


def main() -> None:
    mask = decade(key="tmp",year=1961)[0,0]!=-999
    history = np.memmap(filename=CACHE/"yr.bin",mode="w+",shape=(4,65,360,720),dtype="<u2")
    monthly = np.memmap(filename=CACHE/"mo.bin",mode="w+",shape=(3,len(KEYS),12,360,720),dtype="<u2")
    monthly[:] = history[:] = 65535
    water = np.zeros((65,360,720))
    for key in KEYS:
        active = decade(key=key,year=1961)[0,0]!=-999 if key=="pet" else mask
        compiled = compile_var(key=key,mask=active,monthly=monthly,history=history)
        if key=="pre":
            water += compiled
        if key=="pet":
            water -= compiled
            combined = mask & active
    fields(key="balance",years=water,mask=combined)
    for y in range(6):
        for x in range(12):
            sl = (slice(y*60,(y+1)*60),slice(x*60,(x+1)*60))
            vals = np.concatenate((monthly.reshape(-1,360,720)[(slice(None),*sl)],history.reshape(-1,360,720)[(slice(None),*sl)]))
            packed(path=f"points/{y}-{x}.bin",values=vals)


if __name__=="__main__":
    main()
