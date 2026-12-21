# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "scipy", "netCDF4"]
# ///
"""UT CSR release 6.3, aggregated to FAO major basins, after basins.py.
Preserve all midpoint dates. Two pairs fall in the same calendar month.
"""
from datetime import date, timedelta
from gzip import decompress
from hashlib import md5
import json

import netCDF4
import numpy as np
from scipy.sparse import coo_matrix

from source import PUBLIC, fetch, publish, packed

ROOT = 'https://download.csr.utexas.edu/outgoing/grace/RL0603_mascons/CSR_GRACE_GRACE-FO_'
EPOCH = date(year=2002, month=1, day=1)
WIDTH = 4320


def load(*, name: str, suffix: str, snapshot: str) -> netCDF4.Dataset:
    file = fetch(name=name, url=ROOT+suffix+'.nc')
    # CSR updates the same URL on subsequent releases. Pin the version used.
    assert md5(file.read_bytes()).hexdigest() == snapshot, 'New CSR snapshot. Review dates, baseline and tests.'
    grid = netCDF4.Dataset(filename=str(file))
    np.testing.assert_array_equal(grid['lat'][:], np.arange(-89.875,90,.25))
    np.testing.assert_array_equal(grid['lon'][:], np.arange(.125,360,.25))
    return grid


def cell_areas() -> np.ndarray:
    """Integrate M × N cos(phi) on the ellipsoid, in km², between latitude edges."""
    a = 6378.1363
    f = 1/298.257223563
    e = np.sqrt(f*(2-f))
    s = np.cos(np.arange(2161)*np.pi/2160)
    integral = (s/(1-e**2*s**2)+np.arctanh(e*s)/e)/2
    return -np.diff(integral)*a**2*(1-e**2)*(2*np.pi/WIDTH)


def iso(day: float) -> str:
    return (EPOCH + timedelta(days=int(day))).isoformat()


def main() -> None:
    with load(name='landmask.nc', suffix='RL06_Mascons_v02_LandMask',
              snapshot='723067dfda35d698de9f6e0f887208b3') as mask:
        dry = np.array(mask['LO_val'][:]).ravel()
        assert set(np.unique(dry)) == {0, 1}
    codes = np.frombuffer(decompress(data=(PUBLIC/'basins.bin').read_bytes()), dtype='<u2').copy()
    known = json.loads((PUBLIC/'basins.json').read_text())
    unique = np.unique(codes[codes!=65535])
    assert len(unique)==229 and set(known)-set(map(str,unique))=={'5061'}  # Tuvalu lacks a cell centre
    # Share of each 1/4° parent pixel inside a basin from the 5' cell centres.
    index = np.flatnonzero(codes!=65535)
    row,col = np.divmod(index, WIDTH)
    parents = (719-row//3)*1440 + (col//3+720)%1440
    areas = cell_areas()[row]
    totals = np.bincount(codes[index], weights=areas)
    covered = np.bincount(codes[index], weights=areas*dry[parents])
    # Site display rule: meet CSR scale guidance on matched area, and cover >=90% of mapped basin.
    eligible = unique[(covered[unique]>=200000) & (covered[unique]>=.9*totals[unique])]
    weights = coo_matrix((areas*dry[parents], (codes[index],parents)),
                         shape=(int(max(unique))+1,len(dry))).tocsr()[eligible]
    weights.eliminate_zeros()
    np.testing.assert_allclose(np.asarray(weights.sum(axis=1)).ravel(), covered[eligible])
    codes[~np.isin(codes,eligible)] = 65535
    packed(path='storage/basins.bin',values=codes)
    with load(name='storage.nc',suffix='RL0603_Mascons_all-corrections',
              snapshot='0cc32e4e6952719a200c4fb968be0ac1') as d:
        assert d.time_mean_removed == '2004.000 to 2009.999'
        assert d['time'].Units == 'days since 2002-01-01T00:00:00Z' and d['lwe_thickness'].Units=='cm'
        times = d['time'][:].data
        bounds = d['time_bounds'][:].data
        np.testing.assert_allclose(times,bounds.mean(axis=1))
        assert len(times)==262 and np.all(np.diff(times)>0)
        periods = [[iso(t),iso(pair[0]),iso(pair[1]-1)] for t,pair in zip(times,bounds)]
        assert periods[-1][2]=='2026-10-31'
        signal = np.empty((len(times),len(eligible)))
        for i in range(len(times)):
            values = np.asarray(d['lwe_thickness'][i]).ravel()
            assert np.all(np.isfinite(values)) and np.abs(values).max()<10000
            # 1 cm of water = 10 mm. No point-level time series, scaling or additional smoothing.
            signal[i] = weights.dot(values)*10/covered[eligible]
            if i==len(times)-1:
                nil = (codes[index]==7003)&(dry[parents]==1)
                v = float(np.average(values[parents[nil]],weights=areas[nil]))
                assert abs(v*10-signal[i,list(eligible).index(7003)]) < 1e-6
    base = [i for i,p in enumerate(periods) if '2004'<=p[0][:4]<='2009']
    assert len(base)==72
    print('Baseline max',np.abs(signal[base].mean(axis=0)).max())
    parts = {int(code):{'area':round(totals[code],2),'land':round(covered[code],2),
                        'mm':signal[:,j].round(3).tolist()} for j,code in enumerate(eligible)}
    publish(path='storage/mass.json',data={'periods':periods,'basins':parts})
    print('storage',len(parts),periods[-1],len(periods),np.count_nonzero(codes!=65535))
    for key in (7003,3005,1003,5035,4018,6004):
        print(key,known[str(key)]['name'],(parts[key]['area'],parts[key]['land'],parts[key]['mm'][-1]) if key in parts else 'not covered')


if __name__=='__main__':
    main()
