# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/industry-housing.py <empty-cache-directory> — produce the housing snapshot and its history.

Every file is downloaded once into the cache directory. Counts that a statistics office publishes only in a
release are written out below, each with the page it was read from.
"""
import csv
import json
import re
from collections import defaultdict
from io import BytesIO, StringIO
from math import prod
from pathlib import Path
from sys import argv
from urllib.parse import quote
from urllib.request import Request, urlopen
from zipfile import ZipFile

from openpyxl import load_workbook

type Row = tuple[object, ...]
type Series = dict[int, float]
type Json = dict[str, "Json"] | list["Json"] | str | int | float | bool | None

FIRST, LAST, BASE = 2010, 2025, 2015
ATLAS = Path("src/data/atlas")
CACHE = Path(argv[1])
AGENT = "Mozilla/5.0 (research script)"
OECD = "https://webfs.oecd.org/els-com/Affordable_Housing_Database/"
places = json.loads((ATLAS / "observations.json").read_text())["rows"]
iso2: dict[str, str] = {p["iso2"]: p["id"] for p in places} | {"EL": "GRC", "UK": "GBR", "XK": "XKX"}
numeric: dict[int, str] = {int(p["numeric"]): p["id"] for p in places if p["numeric"].isdigit()} | {412: "XKX"}
people: dict[str, Series] = {
    p["id"]: {BASE + i: v for i, v in enumerate(p["series"].get("SP.POP.TOTL", [])) if v} for p in places
}
names: dict[str, str] = {p["name"]: p["id"] for p in places} | {
    "Türkiye": "TUR", "Slovak Republic": "SVK", "Czechia": "CZE", "Korea": "KOR", "OECD": "OECD", "EU": "EU",
}


def load(*, name: str, url: str, body: Json = None, accept: str = "*/*") -> bytes:
    target = CACHE / name
    if not target.exists():
        headers = {"User-Agent": AGENT, "Accept": accept, "Content-Type": "application/json"}
        data = json.dumps(obj=body).encode() if body is not None else None
        target.write_bytes(urlopen(url=Request(url=url, data=data, headers=headers), timeout=100).read())
    return target.read_bytes()


def rows(*, name: str, url: str, sheet: str) -> list[Row]:
    book = load_workbook(filename=BytesIO(load(name=name, url=url)), read_only=True, data_only=True)
    return list(book[sheet].iter_rows(values_only=True))


def table(*, text: str, delimiter: str = ",") -> list[dict[str, str]]:
    return list(csv.DictReader(StringIO(text), delimiter=delimiter))


def pxweb(*, name: str, url: str, chosen: dict[str, list[str]], time: str) -> Series:
    """One yearly PXWeb series. A dimension with several chosen values is summed."""
    query: Json = [{"code": k, "selection": {"filter": "item", "values": list(v)}} for k, v in chosen.items()]
    answer = json.loads(load(name=name, url=url, body={"query": query, "response": {"format": "json-stat2"}}))
    axis = answer["id"].index(time)
    count, stride = answer["size"][axis], prod(answer["size"][axis + 1:])
    index = answer["dimension"][time]["category"]
    labels = [index["label"][k] for k in sorted(index["index"], key=index["index"].get)]
    total: Series = defaultdict(float)
    for i, value in enumerate(answer["value"]):
        total[int(labels[i // stride % count][:4])] += value
    return dict(total)


def whole_years(*, points: list[tuple[int, float]], parts: int) -> Series:
    """Add quarters or months, keeping only the years with every part published."""
    groups: dict[int, list[float]] = defaultdict(list)
    for year, value in points:
        groups[year].append(value)
    return {year: sum(values) for year, values in groups.items() if len(values) == parts}


history: dict[str, dict[str, Series]] = defaultdict(dict)
aggregates: dict[str, Series] = {}

# Eurostat, EU statistics on income and living conditions. Share of people, whole population.
for metric, code in (("crowd", "ilc_lvho05a"), ("burden", "ilc_lvho07a")):
    url = f"https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{code}?format=JSON&lang=en&age=TOTAL&sex=T&sinceTimePeriod={FIRST}"
    cube = json.loads(load(name=code + ".json", url=url))
    size = dict(zip(cube["id"], cube["size"], strict=True))
    assert cube["id"][-2:] == ["geo", "time"]
    position = cube["dimension"]["rskpovth"]["category"]["index"]["TOTAL"]
    periods = cube["dimension"]["time"]["category"]["index"]
    for place, g in cube["dimension"]["geo"]["category"]["index"].items():
        series: Series = {}
        for period, t in periods.items():
            cell = cube["value"].get(str((position * size["geo"] + g) * size["time"] + t))
            if cell is not None:
                series[int(period)] = cell
        if place == "EU27_2020":
            aggregates[metric] = series
        elif place in iso2 and series:
            history[metric][iso2[place]] = series

# OECD analytical house prices. Index levels are not comparable between countries, so only changes are shown.
prices = table(text=load(
    name="oecd-prices.csv",
    url="https://sdmx.oecd.org/public/rest/data/OECD.ECO.MPD,DSD_AN_HOUSE_PRICES@DF_HOUSE_PRICES,/all?startPeriod=2000&dimensionAtObservation=AllDimensions",
    accept="application/vnd.sdmx.data+csv",
).decode())
indices: dict[str, dict[str, Series]] = defaultdict(lambda: defaultdict(dict))
for row in prices:
    if row["FREQ"] == "A" and row["OBS_VALUE"]:
        indices[row["MEASURE"]][row["REF_AREA"]][int(row["TIME_PERIOD"])] = float(row["OBS_VALUE"])


def rebase(*, series: Series) -> Series:
    return {year: 100 * v / series[BASE] for year, v in series.items()} if BASE in series else {}


for place, ratio in indices["HPI_YDH"].items():
    if place == "OECD":
        aggregates["income"] = rebase(series=ratio)
    elif place in people:
        history["income"][place] = rebase(series=ratio)
for place, rent in indices["RPI"].items():
    nominal, real = indices["HPI"][place], indices["RHP"][place]
    # The OECD deflates house prices with the consumption deflator; dividing the two indices returns that deflator.
    adjusted = {y: v * real[y] / nominal[y] for y, v in rent.items() if y in real and y in nominal}
    if place == "OECD":
        aggregates["rents"] = rebase(series=adjusted)
    elif place in people:
        history["rents"][place] = rebase(series=adjusted)

# BIS selected residential property prices, deflated by consumer prices. Annual means of four quarters.
with ZipFile(BytesIO(load(name="bis.zip", url="https://data.bis.org/static/bulk/WS_SPP_csv_col.zip"))) as archive:
    bis = table(text=archive.read("WS_SPP_csv_col.csv").decode())
for row in bis:
    if row["VALUE"] != "R" or row["UNIT_MEASURE"] != "628":
        continue
    quarters = [(int(k[:4]), float(v)) for k, v in row.items() if re.fullmatch(r"\d{4}-Q\d", k) and v]
    real_price = rebase(series={y: v / 4 for y, v in whole_years(points=quarters, parts=4).items()})
    if row["REF_AREA"] == "XW":
        aggregates["price"] = real_price
    elif row["REF_AREA"] in iso2 and real_price:
        history["price"][iso2[row["REF_AREA"]]] = real_price

# UN-Habitat slum share. Figures marked C come from a country on its own definition and stay off the map.
own: dict[str, list[float]] = {}
slums = json.loads(load(
    name="slum.json",
    url="https://unstats.un.org/SDGAPI/v1/sdg/Series/Data?seriesCode=EN_LND_SLUM&pageSize=20000",
))
assert slums["totalElements"] == len(slums["data"])
for row in slums["data"]:
    year, value = int(row["timePeriodStart"]), float(row["value"])
    place = numeric.get(int(row["geoAreaCode"]))
    if row["geoAreaName"] == "World":
        aggregates.setdefault("slum", {})[year] = value
    elif place and row["attributes"]["Nature"] == "G":
        history["slum"].setdefault(place, {})[year] = value
    elif place and row["attributes"]["Nature"] == "C" and year > own.get(place, [0, 0])[1]:
        own[place] = [value, year]

# ILO modelled estimates. Later years in this series are projections, so it stops at 2024.
ESTIMATED = 2024
jobs: dict[str, dict[str, Series]] = defaultdict(lambda: defaultdict(dict))
for row in table(text=load(
    name="ilo.csv",
    url="https://sdmx.ilo.org/rest/data/ILO,DF_EMP_2EMP_SEX_ECO_NB,1.0/.A..SEX_T.?startPeriod=2019&format=csv",
).decode()):
    if row["ECO"] in ("ECO_ISIC4_F", "ECO_ISIC4_TOTAL") and row["OBS_VALUE"] and int(row["TIME_PERIOD"]) <= ESTIMATED:
        jobs[row["REF_AREA"]][row["ECO"]][int(row["TIME_PERIOD"])] = float(row["OBS_VALUE"])
for place, pair in jobs.items():
    series = {y: 100 * v / pair["ECO_ISIC4_TOTAL"][y] for y, v in pair["ECO_ISIC4_F"].items()}
    if place == "X01":
        aggregates["jobs"] = series
    elif place in people and series:
        history["jobs"][place] = series

# UN national accounts, current US dollars. Construction over total value added.
accounts = rows(name="accounts.xlsx", url="https://unstats.un.org/unsd/amaapi/api/file/4", sheet="Download-GDPcurrent-USD-all")
heads = accounts[2]
parts: dict[tuple[object, object], Row] = {(r[0], r[2]): r for r in accounts[3:]}
for (code, item), building in parts.items():
    if item != "Construction (ISIC F)" or not isinstance(code, int):
        continue
    whole = parts[(code, "Total Value Added")]
    series = {}
    for year, a, b in zip(heads[3:], building[3:], whole[3:], strict=True):
        if isinstance(year, int) and year >= FIRST and isinstance(a, float | int) and isinstance(b, float | int) and b:
            series[year] = 100 * a / b
    if code == 1:
        aggregates["output"] = series
    elif code in numeric and series:
        history["output"][numeric[code]] = series

# OECD Affordable Housing Database. The reference year is 2024 except where its notes give another.
costs = {"name": "hc12.xlsx", "url": OECD + "HC1-2-Housing-costs-over-income.xlsx"}
space = {"name": "hc21.xlsx", "url": OECD + "HC2-1-Living-space.xlsx"}
rent_years = {
    "COL": 2023, "JPN": 2023, "CHE": 2023, "USA": 2023, "CAN": 2022, "CHL": 2022, "MEX": 2022, "GBR": 2022,
    "CRI": 2022, "AUS": 2021, "TUR": 2020, "ISR": 2017, "NZL": 2017,
}
room_years = {"JPN": 2023, "KOR": 2023, "CHE": 2023, "USA": 2023, "MEX": 2022, "GBR": 2022, "ISL": 2020, "TUR": 2020, "CAN": 2016}


def block(*, book: dict[str, str], sheet: str, column: int, width: int) -> dict[str, list[float | None]]:
    found: dict[str, list[float | None]] = {}
    for row in rows(name=book["name"], url=book["url"], sheet=sheet):
        label = row[column] if len(row) > column else None
        numbers = [v if isinstance(v, float | int) else None for v in row[column + 1:column + 1 + width]]
        if isinstance(label, str) and any(v is not None for v in numbers):
            found[names[label]] = numbers
    return found


tenants = block(book=costs, sheet="HC12_1", column=11, width=3)
latest_rent = {p: [round(100 * v[1], 2), rent_years.get(p, 2024)] for p, v in tenants.items() if v[1] is not None and p in people}
rent_groups = [
    [p, rent_years.get(p, 2024), round(100 * v[0], 2), round(100 * v[1], 2)]
    for p, v in block(book=costs, sheet="HC12_2", column=12, width=2).items()
    if v[0] is not None and v[1] is not None
]
# New Zealand has no year in the source and is left out.
room_groups = [
    [p, room_years.get(p, 2024), *(round(x, 2) for x in v if x is not None)]
    for p, v in block(book=space, sheet="HC2.1.3", column=11, width=4).items()
    if p != "NZL" and None not in v
]

# Dwellings completed, from national statistics offices.
STATCAN = "https://www150.statcan.gc.ca/n1/tbl/csv/34100126-eng.zip"
built: dict[str, Series] = {
    # Published in releases, not in an open table.
    "DEU": {2023: 294_400, 2024: 251_900, 2025: 206_600},
    "AUT": {2024: 55_442, 2025: 48_597},
    "POL": {2025: 208_800},
}
census = rows(name="usa.xlsx", url="https://www.census.gov/construction/nrc/xls/comps_cust.xlsx", sheet="Annual")
built["USA"] = {r[0]: 1000 * r[1] for r in census if isinstance(r[0], int) and isinstance(r[1], float | int)}
ons = rows(
    name="gbr.xlsx", sheet="1a",
    url="https://www.ons.gov.uk/file?uri=/peoplepopulationandcommunity/housing/datasets/ukhousebuildingpermanentdwellingsstartedandcompleted/current/indicatorsofukhousebuilding.xlsx",
)
assert "Completed - All Dwellings" in str(ons[5][6])
built["GBR"] = whole_years(parts=4, points=[
    (int(str(r[1])[-4:]), float(r[6])) for r in ons[6:]
    if isinstance(r[6], float | int) and re.fullmatch(r"\w+ - \w+ \d{4}", str(r[1]).strip())
])
with ZipFile(BytesIO(load(name="can.zip", url=STATCAN))) as archive:
    canada = table(text=archive.read("34100126.csv").decode("utf-8-sig"))
built["CAN"] = {
    int(r["REF_DATE"]): float(r["VALUE"]) for r in canada
    if r["GEO"] == "Canada" and r["Housing estimates"] == "Housing completions" and r["Type of unit"] == "Total units" and r["VALUE"]
}
ireland = json.loads(load(name="irl.json", url="https://ws.cso.ie/public/api.restful/PxStat.Data.Cube_API.ReadDataset/NDA02/JSON-stat/2.0/en"))
kinds = ireland["dimension"]["C02342V02816"]["category"]
assert kinds["label"][kinds["index"][0]] == "All house types"
built["IRL"] = {int(y): ireland["value"][4 * i] for i, y in enumerate(ireland["dimension"]["TLIST(A1)"]["category"]["index"])}
built["NOR"] = pxweb(name="nor.json", url="https://data.ssb.no/api/v0/en/table/06512", chosen={"ContentsCode": ["Antall2"]}, time="Tid")
built["SWE"] = pxweb(
    name="swe.json", url="https://api.scb.se/OV0104/v1/doris/en/ssd/BO/BO0101/BO0101A/LghReHustypAr", time="Tid",
    chosen={"Region": ["00"], "Hustyp": ["FLERBO", "SMÅHUS"], "ContentsCode": ["BO0101A5"], "Tid": [str(y) for y in range(BASE, LAST + 1)]},
)
denmark = load(name="dnk.csv", url="https://api.statbank.dk/v1/data", body={
    "table": "BYGV05A", "lang": "en", "format": "CSV",
    "variables": [
        {"code": "BYGFASE", "values": ["24"]}, {"code": "ANVEND", "values": ["10000"]},
        {"code": "Tid", "values": [str(y) for y in range(BASE, LAST + 1)]},
    ],
}).decode("utf-8-sig")
built["DNK"] = {int(r["TID"]): float(r["INDHOLD"]) for r in table(text=denmark, delimiter=";")}
finland = json.loads(load(name="fin.json", url="https://pxdata.stat.fi/PXWeb/api/v1/en/StatFin/raku/156f.px", body={
    "query": [
        {"code": code, "selection": {"filter": "item", "values": values}} for code, values in {
            "rakennusvaihe_1_20250101": ["3"], "alue_23_20260101": ["SSS"], "rakennus_6_20180101": ["SSS"],
            "contentscode": ["raku-uusiAsuntoLkm"],
            "timeperiod_m": [f"{y}M{m:02}" for y in range(BASE, LAST + 1) for m in range(1, 13)],
        }.items()
    ],
    "response": {"format": "json-stat2"},
}))
months = finland["dimension"]["timeperiod_m"]["category"]["index"]
built["FIN"] = whole_years(points=[(int(m[:4]), v) for m, v in zip(months, finland["value"], strict=True)], parts=12)
estonia = json.loads(load(name="est.json", url="https://andmed.stat.ee/api/v1/en/stat/majandus/ehitus/ehitus-ja-kasutusload/EH04.PX", body={
    "query": [
        {"code": "Näitaja", "selection": {"filter": "item", "values": ["PNUM"]}},
        {"code": "Loa/teatise liik", "selection": {"filter": "item", "values": ["CCOMPL"]}},
    ],
    "response": {"format": "json-stat2"},
}))
stretches = estonia["dimension"]["Vaatlusperiood"]["category"]["index"]
built["EST"] = whole_years(points=[(int(q[:4]), v) for q, v in zip(stretches, estonia["value"], strict=True)], parts=4)
built["LVA"] = pxweb(
    name="lva.json", url="https://data.stat.gov.lv/api/v1/en/OSP_PUB/START/NOZ/BU/BUE/BUE021", time="TIME",
    chosen={"BUILDING": ["TOTAL"], "AREA": ["LV"], "ContentsCode": ["BUE021"]},
)
lithuania = load(name="ltu.xml", url="https://osp-rs.stat.gov.lt/rest_xml/data/S8R047_M4060402_1").decode()
built["LTU"] = {}
for observation in re.findall(r"<g:Obs>.*?</g:Obs>", lithuania, re.S):
    kind, _, year, value, *_ = re.findall(r'value="([^"]+)"', observation)
    if kind == "11" and value != "NaN":
        built["LTU"][int(year)] = float(value)
built["SVN"] = pxweb(
    name="svn.json", url="https://pxweb.stat.si/SiStatData/api/v1/en/Data/1906901S.px", time="LETO",
    chosen={"MERITVE": ["1"], "STANOVANJA": ["4"]},
)
dutch = json.loads(load(name="nld.json", url="https://opendata.cbs.nl/ODataApi/odata/82235NED/TypedDataSet?$format=json"))["value"]
built["NLD"] = {int(r["Perioden"][:4]): r["Nieuwbouw_2"] for r in dutch if r["Nieuwbouw_2"]}
australia = table(text=load(
    name="aus.csv", accept="application/vnd.sdmx.data+csv",
    url="https://data.api.abs.gov.au/rest/data/ABS,BUILDING_ACTIVITY,1.0.0/M7.AUS..TOT.9.100.10.Q?startPeriod=2015-Q1",
).decode())
built["AUS"] = whole_years(points=[(int(r["TIME_PERIOD"][:4]), float(r["OBS_VALUE"])) for r in australia], parts=4)
hungary = load(name="hun.csv", url="https://www.ksh.hu/stadat_files/lak/en/lak0001.csv").decode("iso8859-2").splitlines()
assert next(csv.reader([hungary[1]], delimiter=";"))[4] == "Built dwellings"
built["HUN"] = {
    int(line[:4]): float(line.split(";")[4].replace(" ", "").replace("\xa0", ""))
    for line in hungary if re.match(r"20\d\d;", line) and line.split(";")[4] != ".."
}
built["HRV"] = pxweb(
    name="hrv.json", time="Godina", chosen={"Prostorne jedinice": ["00000000"], "Broj soba": ["1"], "Mjerne jedinice": ["1"], "Godina": [str(y - 2000) for y in range(BASE, LAST + 1)]},
    url="https://web.dzs.hr/PXWeb/api/v1/en/" + quote("Građevinarstvo") + "/" + quote("Završene zgrade i stanovi") + "/PX7.px",
)
built["CHE"] = pxweb(
    name="che.json", time="Jahr", url="https://www.pxweb.bfs.admin.ch/api/v1/de/px-x-0904030000_107/px-x-0904030000_107.px",
    chosen={"Grossregion (<<) / Kanton (-) / Gemeinde (......)": ["CH"]},
)
built["PRT"] = {}
for year in range(BASE, LAST + 1):
    answer = json.loads(load(name=f"prt-{year}.json", url=f"https://www.ine.pt/ine/json_indicador/pindica.jsp?op=2&varcd=0008321&lang=EN&Dim1=S7A{year}"))[0]
    for cell in answer.get("Dados", {}).get(str(year), []):
        if cell["geocod"] == "PT" and cell["dim_3"] == "T":
            built["PRT"][year] = float(cell["valor"])

counts: dict[str, list[int]] = {}
for place, series in built.items():
    kept = {y: v for y, v in series.items() if y in people[place] and y <= LAST and v}
    last = max(kept)
    assert last >= 2022, place
    counts[place] = [last, round(kept[last])]
    history["built"][place] = {y: 1000 * v / people[place][y] for y, v in kept.items()}

# A country keeps its last observation when it is no more than three years behind.
latest: dict[str, dict[str, list[float]]] = {"rent": latest_rent}
OLDEST = {"slum": 2024, "jobs": ESTIMATED, "output": 2024, "income": 2025, "price": 2025, "rents": 2025}
for metric, group in history.items():
    changed = metric in ("income", "price", "rents")
    latest[metric] = {}
    for place, series in group.items():
        if not series:
            continue
        year = max(y for y in series if y <= LAST)
        if year >= OLDEST.get(metric, 2022):
            latest[metric][place] = [round(series[year] - (100 if changed else 0), 2), year]
totals = {
    metric: [round(series[(year := max(y for y in series if y <= LAST))] - (100 if metric in ("income", "price", "rents") else 0), 2), year]
    for metric, series in aggregates.items()
}
rent_total = tenants["OECD"][1]
assert rent_total is not None
totals["rent"] = [round(100 * rent_total, 2), 2024]

assert latest["crowd"]["FRA"][1] == 2025 and 24 < totals["slum"][0] < 26 and len(latest["built"]) >= 20
assert totals["price"][1] == totals["income"][1] == totals["rents"][1] == 2025
snapshot = {
    "latest": latest, "totals": totals, "counts": counts, "own": {p: v for p, v in own.items() if v[1] >= 2017 and p not in latest["slum"]},
    "rentGroups": rent_groups, "roomGroups": room_groups,
}
(ATLAS / "housing.json").write_text(json.dumps(obj=snapshot, sort_keys=True, separators=(",", ":")) + "\n")


def aligned(*, series: Series) -> list[float | None]:
    return [round(series[y], 2) if y in series else None for y in range(FIRST, LAST + 1)]


trends = {
    metric: {p: aligned(series=s) for p, s in (group | ({"WLD": aggregates[metric]} if metric in aggregates else {})).items() if s}
    for metric, group in history.items()
}
(ATLAS / "housing-history.json").write_text(json.dumps(obj=trends, sort_keys=True, separators=(",", ":")) + "\n")
print({metric: len(group) for metric, group in latest.items()}, totals)
