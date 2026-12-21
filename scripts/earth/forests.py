# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy"]
# ///
"""FAO forest assessment, wood use and land accounts. Three independent geographies."""
from collections.abc import Iterator
import csv
from io import TextIOWrapper
from zipfile import ZipFile

from source import book, fetch, places

FRA = "https://fra-data.fao.org/api/file/bulk-download?assessmentName=fra&countryIso=WO&cycleName=2025&includeClimaticDomain=false&includeVoluntaryUpdates=false&lang=en"
FAOSTAT = {
    "land": "https://bulks-faostat.fao.org/production/Inputs_LandUse_E_All_Data_(Normalized).zip",
    "wood": "https://bulks-faostat.fao.org/production/Forestry_E_All_Data_(Normalized).zip",
}
Archive = dict[str, dict[str, dict[int, tuple[float,str]]]]
Definitions = dict[str,tuple[str,str]]
FOREST = {
    "1a_forestArea": "Forest",
    "1a_landArea": "Land",
    "1a_otherWoodedLand": "Other wooded land",
    "1b_naturallyRegeneratingForest": "Naturally regenerating forest",
    "1b_primary": "Primary forest",
    "1b_plantedForest": "Planted forest",
    "1b_plantationForest": "Plantation forest",
    "1c_mangroves":"Mangroves",
    "1d_expansion":"Forest expansion",
    "1d_afforestation":"Afforestation",
    "1d_nat_exp":"Natural expansion",
    "1d_deforestation":"Deforestation",
    "2a_gs_tot_forest": "Growing stock in forest",
    "2a_gs_ha_forest":"Growing stock per hectare",
    "2a_gs_tot_planted":"Growing stock in planted forest",
    "2d_carbon_agb_total":"Carbon in above-ground biomass",
    "2d_carbon_bgb_total":"Carbon in below-ground biomass",
    "3a_prim_prod":"Production as primary management objective",
    "3b_protected":"Forest in protected areas",
    "3b_forMngt":"Forest with management plan",
    "4a_priv_own":"Privately owned forest",
    "4a_pub_own":"Publicly owned forest",
    "5a_insect":"Insect damage",
    "5a_diseases":"Disease damage",
    "5a_weather":"Severe weather damage",
    "5b_fire_forest":"Burned forest",
}
LAND = {"6600","6601","6610","6620","6621","6630","6633","6640","6650","6655","6656","6659",
        "6680","6690","6616","6694","6646","6668","6666","6670","6762"}
WOOD = {
    "1861":{"5127":"round","5616":"roundIn","5916":"roundOut"},
    "1864":{"5127":"fuel"},
    "1865":{"5127":"industrial"},
    "1872":{"5516":"sawn"},
    "1873":{"5516":"panels"},
    "1875":{"5510":"pulp"},
    "1876":{"5510":"paper"},
    "1693":{"5510":"pellets"},
    "1659":{"5622":"woodIn","5922":"woodOut"},
}

def streams(*, zipfile: ZipFile, path: str) -> Iterator[dict[str,str]]:
    with zipfile.open(name=path) as plain, TextIOWrapper(buffer=plain,encoding="utf-8-sig",newline="") as stream:
        yield from csv.DictReader(stream)


def record(*, entries: Archive, definitions: Definitions, iso: str, key: str, year: int, value: str, flag: str,
           label: str, unit: str) -> None:
    if not value:
        return
    assert definitions.setdefault(key,(label,unit))==(label,unit),(key,definitions[key],label,unit)
    row = entries.setdefault(iso,{}).setdefault(key,{})
    assert year not in row,(year,key,iso)
    row[year]=float(value),flag


def assessment() -> None:
    iso = {key: m49 for key, m49, _ in places()}
    numbers: Archive = {}
    definitions: Definitions = {}
    flags = {"A":"Official, reported by country/area","I":"FAO desk study"}
    original: dict[str,str] = {}
    with ZipFile(file=fetch(name="fra2025.zip",url=FRA)) as data:
        for folder in ("FRA_Years","Intervals","Annual"):
            source=next(name for name in data.namelist() if name.startswith(folder+"_20"))
            for row in streams(zipfile=data,path=source):
                key=row["iso3"]
                if key not in iso:
                    continue
                # China is M49 159 in the assessment. Do not mix with FAOSTAT 156.
                assert iso[key]==row["m49"] or (key=="CHN" and row["m49"]=="159"),(key,row["m49"])
                original[key]=row["name"]+" ("+row["m49"]+")"
                year=int(row["year"][-4:])
                for code,title in FOREST.items():
                    value=row.get(code)
                    if not value:
                        continue
                    status=row[code+"_flag"]
                    assert status in flags,(status,code)
                    unit="1000 ha"
                    if code.startswith("2a"):
                        unit="m³/ha over bark" if "_ha_" in code else "million m³ over bark"
                    if code.startswith("2d"):
                        unit="Mt C"
                    if code.startswith("1d"):
                        unit="1000 ha/year"
                    record(entries=numbers,definitions=definitions,iso=key,key=code,year=year,value=value,
                           flag=status,label=title,unit=unit)
    assert set(FOREST)==set(definitions)
    # Derive interval changes from the two area stocks, without requiring that
    # either gross conversion flow was reported.
    for key,country in numbers.items():
        areas=country.get("1a_forestArea",{})
        for first,last in ((1990,2000),(2000,2010),(2010,2015),(2015,2020),(2020,2025)):
            if first in areas and last in areas:
                change=(areas[last][0]-areas[first][0])/(last-first)
                record(entries=numbers,definitions=definitions,iso=key,key="net",year=last,
                       value=str(round(change,5)),flag="D",label="Net forest area change",unit="1000 ha/year")
    flags["D"]="Difference of two assessment years divided by years elapsed"
    book(name="forest",numbers=numbers,definitions=definitions,flags=flags,original=original)


def faostat(*, subject:str) -> None:
    iso = {m49: key for key, m49, _ in places()}
    flags={"A":"Official","E":"Estimated","I":"Imputed","X":"External organization"}
    numbers:Archive={}
    definitions:Definitions={}
    original:dict[str,str]={}
    file=fetch(name=("fo" if subject=="wood" else subject)+".zip",url=FAOSTAT[subject])
    totals:dict[str,dict[int,float]]={}
    with ZipFile(file=file) as data:
        source=next(i for i in data.namelist() if "Normalized" in i and i.endswith(".csv"))
        for row in streams(zipfile=data,path=source):
            code,element=row["Item Code"],row["Element Code"]
            if subject=="land":
                if element!="5110" or code not in LAND:
                    continue
                title=row["Item"]
                assert row["Unit"]=="1000 ha"
            else:
                if code not in WOOD or element not in WOOD[code]:
                    continue
                code=WOOD[code][element]
                title=row["Item"]+" · "+row["Element"]
            year=int(row["Year"])
            if not row["Value"] or row["Flag"] in ("O","L","F") or year>(2024 if subject=="land" else 2025):
                continue
            assert row["Flag"] in flags,row
            if row["Area"]=="World":
                totals.setdefault(code,{})[year]=float(row["Value"])
                continue
            area=row["Area Code (M49)"].lstrip("'")
            if area not in iso:
                continue
            key=iso[area]
            original[key]=row["Area"]
            record(entries=numbers,definitions=definitions,iso=key,key=code,year=year,
                   value=row["Value"],flag=row["Flag"],label=title,unit=row["Unit"])
    for k in ("6601","6620","6621") if subject=="land" else ("fuel","industrial","round","pulp"):
        year=max(totals[k])
        worldwide=totals[k][year]
        mapped=sum(series[k][year][0] for series in numbers.values() if year in series.get(k,{}))
        print(k,year,worldwide,mapped,round(mapped/worldwide,5))
        assert 0.94<mapped/worldwide<1.005
    if subject=="wood":
        assert set(definitions)=={k for rows in WOOD.values() for k in rows.values()}
    else:
        assert set(definitions)==LAND
    book(name=subject,numbers=numbers,definitions=definitions,flags=flags,original=original)


if __name__ == "__main__":
    assessment()
    faostat(subject="land")
    faostat(subject="wood")
