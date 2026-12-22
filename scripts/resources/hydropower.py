# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf","pycountry","pyshp"]
# ///
"""Global hydro cost screens, NVE small projects and the GloHydroRes inventory.
The three different geographies and cost definitions stay separate.
"""

import csv
import hashlib
import io
import json
import math
import re
import unicodedata
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

import pycountry
import pymupdf
import shapefile
from sources import ARCHIVE, DEST, PUBLIC, countries, source, write

# Cross-check against the original GRanD v1.3 point catalogue. These 56
# GDW LONG_RIV/LAT_RIV pairs differ by over 5 km. The storage atlas uses
# the same omissions. No historical coordinates are redistributed here.
UNMATCHED = {
    294,
    718,
    731,
    1204,
    1333,
    1407,
    2027,
    2033,
    2183,
    2295,
    2296,
    2524,
    2525,
    2931,
    2944,
    3215,
    3312,
    3564,
    3596,
    3597,
    3714,
    3722,
    3734,
    3749,
    3784,
    4016,
    4104,
    4109,
    4119,
    4178,
    4215,
    4309,
    4340,
    4510,
    4534,
    4727,
    4741,
    4774,
    4810,
    4819,
    4911,
    4921,
    4922,
    4928,
    4948,
    4962,
    4978,
    5037,
    5209,
    5313,
    5392,
    5449,
    5465,
    5783,
    6188,
    6754,
}

ALIASES = {
    "D.R. Congo": "COD",
    "R. Congo": "COG",
    "P.N. Guinea": "PNG",
    "C.A Republic": "CAF",
    "E. Guinea": "GNQ",
    "Democratic Republic of the Congo": "COD",
    "Russia": "RUS",
    "Turkey": "TUR",
    "Kosovo": "XKX",
    "Ivory Coast": "CIV",
    "Cote d'Ivoire": "CIV",
    "Swaziland": "SWZ",
}


def code(name: str) -> str:
    if name in ALIASES:
        return ALIASES[name]
    return pycountry.countries.lookup(name).alpha_3


def river_power() -> dict[str, dict]:
    # Xu et al. (2023), SI tables S1/S2. Capture only country facts, no reproduction
    # of the published formatting, rank, percentages or article text.
    path = source(
        name="xu-supp.pdf",
        url="https://media.springernature.com/original/springer-static/esm/art%3A10.1038%2Fs44221-022-00004-1/MediaObjects/44221_2022_4_MOESM1_ESM.pdf",
        digest="c908c913ec6df95a9ed1e4670dafaf552fc99d9d9b5c8338a6d022e196a5f023",
    )
    out = {}
    missed = {}
    with pymupdf.open(path) as doc:
        for page, expected in [(21, 33), (22, 41), (23, 11)]:
            text = " ".join(doc[page - 1].get_text().split())
            raw = text.split("Feasible Profitable ")[-1] if page == 21 else text[len(str(page - 1) + " ") :]
            matches = list(
                re.finditer(
                    r"([a-zA-Z. '\-]+?)\s+(\d+)\s*\([\d.]+%\)\s+(\d+)\s*\([\d.]+%\)\s+(\d+)\s*\([\d.]+%\)\s+[\d.]+",
                    raw,
                )
            )
            assert len(matches) == expected
            offset = 0
            for m in matches:
                assert not raw[offset : m.start()].strip()
                offset = m.end()
                label = m[1].strip()
                v = {"river": int(m[2]), "under500": int(m[3]), "under100": int(m[4]), "page": page}
                assert v["river"] >= v["under500"] >= v["under100"] > 0
                if label == "GBS":
                    # This code has no unambiguous ISO match in the article. Preserve a gap.
                    missed[label] = v
                    continue
                id = code(label)
                assert id not in out
                out[id] = v
    assert len(out) == 84 and missed == {"GBS": {"river": 3, "under500": 2, "under100": 1, "page": 23}}
    return out


def small_projects() -> list[dict]:
    # NVE GIS, NLOD. Direct from the 20 January 2026 extract. Never annualise
    # their capital-per-output ratio as if it were the cost of delivered power.
    path = source(
        name="nve-hydro-0.json",
        url="https://kart.nve.no/enterprise/rest/services/Smakraftverk1/MapServer/0/query?where=1%3D1&outFields=*&orderByFields=objectid&returnGeometry=true&outSR=4326&resultOffset=0&resultRecordCount=2000&f=json",
        digest="e585cd302d6b4214053fc307d66178ad23fdbff5305b64bf911be2b7820f6a96",
    )
    data = json.loads(path.read_bytes())
    assert len(data["features"]) == 680 and not data.get("exceededTransferLimit")
    assert data["spatialReference"]["wkid"] == 4326
    result = []
    for feature in data["features"]:
        a = feature["attributes"]
        xy = feature["geometry"]
        assert a["oppdateringsdato"] == 1768867200000
        cost, year, price = a["totalkostnad_knok"], a["produksjon_gwh_aar"], a["pris_nok_kwh"]
        # The source independently rounds investment to kNOK, yield to 0.1 GWh
        # and capital intensity to 0.01 NOK per kWh of annual output.
        assert (cost - 0.5) / (1000 * (year + 0.05)) <= price + 0.005
        assert (cost + 0.5) / (1000 * (year - 0.05)) >= price - 0.005
        assert 0 < price <= 8 and 0 < year * 1e6 / a["effekt_kw"] <= 8760
        assert abs(a["slutthoyde_moh"] - a["starthoyde_moh"] - a["bruttofallhoyde_m"]) <= 1
        result.append(
            {
                "id": a["id"],
                "object": a["objectid"],
                "point": [round(xy["x"], 6), round(xy["y"], 6)],
                "name": a["kommune"],
                "county": a["fylke"],
                "head": a["bruttofallhoyde_m"],
                "flow": a["vannfoering_m3s"],
                "kw": a["effekt_kw"],
                "intake": a["avstinntak_m"],
                "line": a["avstkraftlinje_m"],
                "road": a["avstvei_m"],
                "price": price,
                "cost": cost,
                "gwh": year,
            }
        )
    assert len({r["id"] for r in result}) == len(result)
    return sorted(result, key=lambda r: (r["price"], r["id"]))


def earth_source(*, name: str, url: str, digest: str) -> Path:
    # Reuse the exact denominators already pinned by the storage section.
    candidate = ARCHIVE.parent / "earth" / name
    if candidate.exists() and hashlib.file_digest(candidate.open("rb"), "sha256").hexdigest() == digest:
        return candidate
    return source(name=name, url=url, digest=digest)


def reservoirs() -> dict[int, dict]:
    gdw = earth_source(
        name="gdw.zip",
        url="https://ndownloader.figshare.com/files/47913754",
        digest="2fe0b367ed3fcfb299160cd9652b16a8a19338951026ee2ac91edfebf1f3b7ae",
    )
    grs = earth_source(
        name="grs.zip",
        url="https://zenodo.org/api/records/7855477/files/Global_Reservoir_Storage_dataset.zip/content",
        digest="3e0b6eca873ccf35b29ab3540b6b47749866ce36237758219e6c0476581e27e5",
    )
    with zipfile.ZipFile(grs) as z:
        ids = {int(Path(p).stem) for p in z.namelist() if p.endswith(".csv")}
    assert len(ids) == 7245
    out = {}
    with (
        zipfile.ZipFile(gdw) as z,
        shapefile.Reader(dbf=io.BytesIO(z.read("GDW_v1_0_shp/GDW_barriers_v1_0.dbf")), encoding="utf-8") as f,
    ):
        for raw in f.iterRecords():
            if raw.GRAND_ID not in ids or raw.GRAND_ID in UNMATCHED:
                continue
            assert raw.GRAND_ID not in out
            out[raw.GRAND_ID] = raw.as_dict()
    return out


def key(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", name.lower()))


def separation(*, lon: float, lat: float, dam: dict) -> float:
    x, y = map(math.radians, [lon, lat])
    u, v = map(math.radians, [dam["LONG_RIV"], dam["LAT_RIV"]])
    return 12742 * math.asin(
        math.sqrt(math.sin((y - v) / 2) ** 2 + math.cos(y) * math.cos(v) * (math.sin((x - u) / 2) ** 2))
    )


def joined(*, row: dict, reservoirs: dict[int, dict]) -> int | None:
    if row["res_dam_source"] != "GranD":
        return None
    id = int(row["res_dam_source_id"])
    dam = reservoirs.get(id)
    if dam is None or code(dam["COUNTRY"]) != code(row["country"]):
        return None
    names = {key(row[k]) for k in ["name", "res_name", "dam_name"]}
    check = {key(dam[k]) for k in ["RES_NAME", "DAM_NAME", "ALT_NAME"]}
    if not any(len(k) >= 3 for k in names & check):
        return None
    gap = separation(lon=float(row["plant_lon"]), lat=float(row["plant_lat"]), dam=dam)
    return id if gap <= 20 else None


def catalogue() -> dict[str, list[dict]]:
    path = source(
        name="glo-results.csv",
        url="https://zenodo.org/records/14526360/files/GloHydroRes_vs1.csv?download=1",
        digest="49e79c93cbae08145c9a5f19c81ef933fa130d0bcaba53e8f5d2aefadacb18ca",
    )
    reference = reservoirs()
    with path.open(newline="", encoding="utf-8") as file:
        rows = list(csv.DictReader(file))
    assert len({r["ID"] for r in rows}) == len(rows) == 7778
    grouped = defaultdict(list)
    missing = 0
    seen = Counter((r["country"], r["name"], r["plant_lon"], r["plant_lat"]) for r in rows)
    for r in rows:
        id = code(r["country"])
        kind = r["plant_type"]
        assert kind in ("", "ROR", "Canal", "STO", "PS")
        capacity = float(r["capacity_mw"])
        assert 0 < capacity <= 22500
        plant = {"id": r["ID"], "name": r["name"].strip(), "mw": capacity, "type": kind}
        if r["plant_lat"] and r["plant_lon"]:
            plant["point"] = [round(float(r["plant_lon"]), 6), round(float(r["plant_lat"]), 6)]
        else:
            missing += 1
        if seen[(r["country"], r["name"], r["plant_lon"], r["plant_lat"])] > 1:
            plant["duplicate"] = True
        if r["head_m"] and float(r["head_m"]) > 0:
            plant["head"] = float(r["head_m"])
        if r["res_name"]:
            plant["reservoir"] = r["res_name"].strip()
        if r["dam_name"]:
            plant["dam"] = r["dam_name"].strip()
        if r["river"]:
            plant["river"] = r["river"].strip()
        grand = joined(row=r, reservoirs=reference)
        if grand is not None:
            plant["grand"] = grand
        grouped[id].append(plant)
    assert missing == 4 and len(grouped) == 128
    results = {
        id: sorted(plants, key=lambda r: (-r["mw"], r["name"], r["id"])) for id, plants in grouped.items()
    }
    audit = [r["grand"] for rows in results.values() for r in rows if "grand" in r]
    print(len(results), len(audit), len(set(audit)))
    assert len(audit) == 2172 and len(set(audit)) == 2040
    return results


if __name__ == "__main__":
    countries_by_id = countries()
    estimates = river_power()
    schemes = small_projects()
    plants = catalogue()
    assert set(estimates).issubset(countries_by_id) and set(plants) - countries_by_id.keys() == {"GUF"}
    # The atlas has no separate French Guiana selector. Keep Petit Saut out of France.
    assert [r["id"] for r in plants["GUF"]] == ["GHR03145"]
    write(path=DEST / "hydro-potential.json", data=estimates)
    write(path=PUBLIC / "norway-hydro.json", data=schemes)
    write(path=DEST / "hydro-plants.json.gz", data={k: plants.get(k, []) for k in countries_by_id})
