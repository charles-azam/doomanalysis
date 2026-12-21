# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy", "shapely", "fiona", "openpyxl", "pyproj"]
# ///
"""Aquifer systems from Jasechko et al. (2024). Publish no individual wells."""
from collections import defaultdict
import csv
from hashlib import md5
from io import BytesIO, TextIOWrapper
from zipfile import ZipFile

import fiona
import openpyxl
from pyproj import Geod
import shapely
from shapely.geometry import shape
from shapely.geometry.base import BaseGeometry

from source import fetch, publish, places

FIGURES = 'https://static-content.springer.com/esm/art%3A10.1038%2Fs41586-023-06879-8/MediaObjects/41586_2023_6879_MOESM3_ESM.zip'
TABLES = 'https://zenodo.org/api/records/10003697/files/Jasechko_et_al_2024_SupplementaryTables.zip/content'
NE = 'https://naturalearth.s3.amazonaws.com/50m_cultural/ne_50m_admin_0_countries.zip'
GEODESIC = Geod(ellps='WGS84')


def boundaries() -> dict[str,BaseGeometry]:
    geos: dict[str,list[BaseGeometry]] = defaultdict(list)
    with fiona.open(fp='zip://'+str(fetch(name='ne.zip',url=NE))) as src:
        for record in src:
            code = 'XKX' if record.properties['ADM0_A3']=='KOS' else record.properties['ISO_A3_EH']
            geos[code].append(shape(record.geometry))
    return {code:shapely.union_all(v) for code,v in geos.items()}


def load_counts() -> dict[str,tuple[int,int,float,float,float]]:
    path = fetch(name='SupplementaryTables.zip',url=TABLES)
    assert md5(path.read_bytes()).hexdigest()=='718f0f059ab3daacae8db4df99cd7b2b'
    with ZipFile(file=path) as z:
        book = openpyxl.load_workbook(filename=BytesIO(z.read(name='Supplementary_Table_16.xlsx')),read_only=True)
        return {key.strip():(int(area),int(n),float(rate),float(deeper),float(fast))
                for key,area,n,_,rate,deeper,fast in list(book.active.values)[1:]}


def pairs(*, source: ZipFile, key: int) -> dict[str,tuple[float,float]]:
    with TextIOWrapper(buffer=source.open(name=f'SourceDataFig{key}.csv')) as stream:
        return {key.strip():(float(a),float(b)) for key,a,b in list(csv.reader(stream))[1:]}


def location(*, geom: BaseGeometry) -> tuple[list[float],list[list[list[float]]]]:
    polygons = [part for part in shapely.get_parts(geom) if part.geom_type=='Polygon']
    anchor = max(polygons,key=lambda p:p.area).representative_point()
    shapes = []
    for g in polygons:
        slow = g.simplify(.009)
        for outline in [slow.exterior,*slow.interiors]:
            shapes.append([[round(x,4),round(y,4)] for x,y,*_ in outline.coords])
    return [round(anchor.x,5),round(anchor.y,5)],shapes


def area(geometry: BaseGeometry) -> float:
    return abs(GEODESIC.geometry_area_perimeter(geometry)[0])


def main() -> None:
    path = fetch(name='jasechkoSource.zip',url=FIGURES)
    assert md5(path.read_bytes()).hexdigest()=='7cf2dbd4b458804f60be077c4e505ff9'
    counts = load_counts()
    with ZipFile(file=path) as z:
        history = pairs(source=z,key=3)
        crop = pairs(source=z,key=4)
    countries = boundaries()
    geometries,codes = list(countries.values()),list(countries)
    tree = shapely.STRtree(geometries)
    places_set = {n for n,_,_ in places()}
    results: list[dict[str,object]] = []
    rings: list[list[list[list[float]]]] = []
    names: set[str] = set()
    seen: set[str] = set()
    with fiona.open(fp='zip://'+str(path)+'!SourceDataFig2.shp') as src:
        for row in src:
            name = row.properties['Aquifer'].strip()
            large = row.properties['Broader']
            full = name if large=='-' else name+' ('+large+')'
            assert name not in names
            names.add(name)
            size,n,rounded,deeper,fast = counts[full]
            slope = float(row.properties['m_per_year'])
            assert abs(rounded-slope)<.005001 and 0<=fast<=deeper<=1 and n>=1
            if name in history:
                assert abs(slope-history[name][0])<1e-7
            geom = shapely.make_valid(shape(row.geometry))
            # Navigation by intersection only. Keep the primary overlap and
            # secondary overlaps >=5% to avoid mapping boundary slivers.
            overlaps: dict[str,float] = {}
            for j in tree.query(geom,predicate='intersects'):
                overlaps[codes[j]]=area(geom.intersection(geometries[j]))/area(geom)
            hosts = [k for k in sorted(overlaps,key=overlaps.get,reverse=True)
                     if overlaps[k]>=.05 or overlaps[k]==max(overlaps.values())]
            seen.update(hosts)
            assert hosts and set(hosts)<=places_set, (hosts,name)
            point,lines = location(geom=geom)
            rings.append(lines)
            water,land = crop[name]
            results.append({'name':name,'iso':hosts,'point':point,'area':size,'n':n,
                            'deep':round(deeper*100,4),'fast':round(fast*100,4),'rate':slope,
                            'aridity':round(water,5),'crop':round(land,4),
                            **({'parent':large} if large!='-' else {}),
                            **({'earlier':history[name][1]} if name in history else {})})
    assert len(names)==len(counts)==len(crop)==1693 and len(history)==542
    assert sum(1 for r in results if float(str(r['rate']))>.5)==210
    publish(path='storage/aquifers.json',data=results)
    publish(path='storage/aquifer-lines.json',data=rings)
    print('Aquifer systems',len(results),'countries intersecting',len(seen),'comparisons',len(history))
    print('Examples',[(k,v['name'],v['n']) for k,v in enumerate(results) if v['name'] in ('Bangkok Basin','Central High Plains','Ascoy-Soplamo Aquifer')])


if __name__=='__main__':
    main()
