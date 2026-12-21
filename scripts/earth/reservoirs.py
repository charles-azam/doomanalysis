# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy"]
# ///
"""Li et al. GRS (2023), geolocated with Global Dam Watch v1.0.

Each valid study month is encoded in two ways. The map gets a year of
storage percentages and interpolation flags across the entire sample.
A site gets 20 years of source area and volume, plus those percentages.
"""
import csv
import hashlib
from io import TextIOWrapper
import json
import math
from pathlib import Path
from statistics import median
from zipfile import ZipFile

import numpy as np

from source import fetch, packed, places, publish

GRS = 'https://zenodo.org/api/records/7855477/files/Global_Reservoir_Storage_dataset.zip/content'
GDW = 'https://ndownloader.figshare.com/files/47913754'
# Mirror used only for the v1.3 location sanity check, never the displayed attributes.
QC = 'https://services.arcgis.com/iQ1dY19aHwbSDYIF/ArcGIS/rest/services/GRanD_dams_v1_3/FeatureServer/1/query?f=json&where=1%3D1&outFields=GRAND_ID%2CDAM_NAME%2CRES_NAME%2CLONG_DD%2CLAT_DD%2CCAP_MCM%2CCOUNTRY&returnGeometry=false&orderByFields=GRAND_ID'
BASE = 'storage/reservoirs/'
LIMIT = 7321
GROUP = 48
MISSING = 65535
EXCLUDED = [294,718,731,1204,1333,1407,2027,2033,2183,2295,2296,2524,2525,2931,2944,3215,3312,3564,3596,3597,3714,3722,3734,3749,3784,4016,4104,4109,4119,4178,4215,4309,4340,4510,4534,4727,4741,4774,4810,4819,4911,4921,4922,4928,4948,4962,4978,5037,5209,5313,5392,5449,5465,5783,6188,6754]


def locations() -> dict[int,dict[str,str]]:
    path = fetch(name='gdw.zip',url=GDW)
    assert hashlib.md5(path.read_bytes()).hexdigest()=='5064cf2315ef6159d9133b03596e761a'
    with ZipFile(file=path) as z:
        with TextIOWrapper(buffer=z.open(name='GDW_v1_0_shp/GDW_barriers_v1_0.txt'),encoding='utf-8') as stream:
            return {int(row['GRAND_ID']):row for row in csv.DictReader(f=stream) if int(row['GRAND_ID'])>0}


def check(*, sites: dict[int,dict[str,str]], ids: list[int]) -> None:
    old: dict[int,tuple[float,float]] = {}
    for offset in range(0,8000,2000):
        path = fetch(name=f'grandOld{offset}.json',url=QC+f'&resultOffset={offset}&resultRecordCount=2000')
        for feature in json.loads(path.read_text())['features']:
            attrs = feature['attributes']
            old[attrs['GRAND_ID']] = attrs['LONG_DD'], attrs['LAT_DD']
    assert len(old)==7320 and len(sites)==7424 and len(set(ids))==7245
    problem: list[int] = []
    for key in ids:
        x,y = old[key]
        row = sites[key]
        assert not row['LONG_DAM'] and not row['LAT_DAM']
        # First-order local distance to the GDW network point, solely a sanity cut.
        km = 111.2*math.hypot((x-float(row['LONG_RIV']))*math.cos(math.radians(y)),y-float(row['LAT_RIV']))
        if km>5:
            problem.append(key)
    assert problem==EXCLUDED


def meta(*, row: dict[str,str], labels: dict[str,str]) -> dict[str,object]:
    places_list = [row['COUNTRY']]+[s.strip() for s in row['SEC_CNTRY'].split(';') if s]
    optional = {'dam':row['DAM_NAME'], 'name':row['RES_NAME'], 'river':row['RIVER'],
                'use':row['MAIN_USE'],'lake':row['LAKE_CTRL']}
    capacity = float(row['CAP_MCM'])
    return {'gid':int(row['GDW_ID']), 'iso':[labels[name] for name in places_list],
            'point':[round(float(row[c]),6) for c in ('LONG_RIV','LAT_RIV')],
            'year':int(row['YEAR_DAM']) if int(row['YEAR_DAM'])>0 else None,
            'register':round(capacity/1000,8) if capacity>0 else None,
            **{k:v for k,v in optional.items() if v}}


def records(*, z: ZipFile, file: str) -> tuple[np.ndarray,float]:
    with TextIOWrapper(buffer=z.open(name=file),encoding='utf-8') as text:
        stream = csv.reader(text)
        assert next(stream)==['Month','Area(km2)','Storage(km3)','Normalized Storage (%)','Interpolation','Impoundment']
        lines = [r for r in stream if r[0]]
    assert len(lines)==240
    result = np.zeros((240,3),dtype='<f4')
    result[:,0] = MISSING
    references: list[float] = []
    for m,(label,area,volume,percent,filled,initial) in enumerate(lines):
        year,month = 1999 + m//12,1+m%12
        assert label in (f'{year}-{month:02}-01',f'{month}/1/{year}')
        if not volume:
            assert not percent and not filled and not initial
            continue
        initial=initial.upper()
        assert initial in ('N','Y') and filled in ('N','Y')
        v,p,s = float(volume),float(percent),float(area)
        assert 0<=p<=100 and v>=0 and s>=0 and (v==0)==(p==0)
        if p:
            references.append(v*100/p)
        # 0..10000, plus flags (1 interpolated, 2 initial filling).
        result[m,:] = (round(p*100)+10001*((filled=='Y')+2*(initial=='Y')),v,s)
    assert max(references)-min(references)<1e-6
    return result,float(median(references))


def main() -> None:
    path = fetch(name='grs.zip',url=GRS)
    assert hashlib.md5(path.read_bytes()).hexdigest()=='26b2570120e858244acc2c638f66708b'
    sites = locations()
    labels = {name:key for key,_,name in places()} | {
        "Cote d'Ivoire":'CIV', 'Democratic Republic of the Congo':'COD','Swaziland':'SWZ',
        'French Guiana':'GUF','Martinique':'MTQ'}
    details: dict[int,dict[str,object]] = {}
    years = np.full((240,LIMIT),MISSING,dtype='<u2')
    all_study: list[float] = []
    chunks: dict[int,np.ndarray] = {}
    with ZipFile(file=path) as z:
        names = {int(Path(n).stem):n for n in z.namelist() if n.endswith('.csv')}
        check(sites=sites,ids=sorted(names))
        for key,file in sorted(names.items()):
            sample,reference = records(z=z,file=file)
            all_study.append(reference)
            if key in EXCLUDED:
                continue
            data = meta(row=sites[key],labels=labels)
            data['reference'] = float(f'{reference:.10g}')
            details[key]=data
            years[:,key]=sample[:,0].astype('<u2')
            index,slot=divmod(key,GROUP)
            if index not in chunks:
                block = np.zeros((GROUP,240,3),dtype='<f4')
                block[:,:,0] = MISSING
                chunks[index]=block
            chunks[index][slot,:,:]=sample
    assert round(sum(all_study))==6658
    for index,data in chunks.items():
        packed(path=BASE+f'h{index}.bin',values=data,dtype='<f4')
    for index in range(20):
        packed(path=BASE+str(1999+index)+'.bin',values=years[index*12:index*12+12])
    publish(path=BASE+'locations.json',data=details)
    print('GRS',len(all_study),sum(all_study),'mapped',len(details),len(set(k for i in details for k in details[i]['iso'])))
    valid=years!=MISSING
    print('months',valid.sum(),'interpolated',((years[valid]//10001)%2).sum(),'initial',(years[valid]//20002).sum())
    print('Nasser',details[4478],chunks[4478//GROUP][4478%GROUP,-1,:])


if __name__=='__main__':
    main()
