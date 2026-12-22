# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf", "openpyxl", "pyproj==3.8.0", "shapely==2.2.0", "pyshp==3.2.0"]
# ///
"""NREL Geospatial Data Science, US 2024 reV supply curves (CC BY 4.0).

Keep the six overlapping siting and technology cases separate. Check national
physical totals before removing cells without country, state or spur distance
from both sides of the comparison. Never assign a destination from the map.
"""

import csv
import gzip
import json
from math import isclose
from pathlib import Path

import openpyxl
import pymupdf
import pyproj
import shapefile
import shapely
from shapely.geometry import MultiPolygon, Polygon, shape
from sources import DEST, PUBLIC, source, write

FILES = {
    "rev-eia-generation.xlsx": "https://www.eia.gov/electricity/data/state/annual_generation_state.xlsx",
    "rev-eia-sales.xlsx": "https://www.eia.gov/electricity/data/state/xls/861/HS861%202010-.xlsx",
    "rev-pv-fields.csv": "https://data.openei.org/files/8319/pv_column_lookup.csv",
    "rev-pv-reference.csv": "https://data.openei.org/files/8319/solar_reference_access_2035_moderate_supply_curve.csv",
    "rev-pv-limited.csv": "https://data.openei.org/files/8319/solar_limited_access_2035_moderate_supply_curve.csv",
    "rev-pv-open.csv": "https://data.openei.org/files/8319/solar_open_access_2035_moderate_supply_curve.csv",
    "rev-wind-fields.csv": "https://data.openei.org/files/8314/lbw_column_lookup.csv",
    "rev-wind-reference.csv": "https://data.openei.org/files/8314/lbw_reference_access_2035_moderate_115hh_170rd_supply_curve.csv",
    "rev-wind-limited.csv": "https://data.openei.org/files/8314/lbw_limited_access_2035_moderate_115hh_170rd_supply_curve.csv",
    "rev-wind-open.csv": "https://data.openei.org/files/8314/lbw_open_access_2035_moderate_115hh_170rd_supply_curve.csv",
    "rev-state.zip": "https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_state_5m.zip",
    "rev-report.pdf": "https://docs.nlr.gov/docs/fy25osti/91900.pdf",
}
DIGESTS = {
    "rev-eia-generation.xlsx": "678535c21b30c98bb1dc27632ec12db1beb3687f3bb524e4c8850f7d89fe71a1",
    "rev-eia-sales.xlsx": "e4c74d03f4a6b8c68045e3d2d3392b81bb5230f5d9989edd3c7046611092af16",
    "rev-pv-fields.csv": "d28d4fdfd94d359b0396263004d8ceeec58d0295af47bf87062c2e259aecf11a",
    "rev-pv-limited.csv": "1749a62f488c3ff9e356f7f9fe0b904e6ae66cfb05c17070c49f04ab8932a269",
    "rev-pv-open.csv": "4ea0635c41da5bd825d3f49dc2412541fcae5852f69ae10fa092e794f6bbf336",
    "rev-pv-reference.csv": "cfd29baec6b494e04ad9a6dbfc41ceaad033143f70ccf998e1910de97970b77f",
    "rev-report.pdf": "3a25ce5a6b576fbd973ba8c07e48e7e752fe0006dd39b3b2456d1a569d267e7c",
    "rev-state.zip": "c9db0e395c11a1f94a8017fde4f4c7cbee1dca6eb37ba8f1ccaab927df70885f",
    "rev-wind-fields.csv": "5b9c505ac393f4f76689d0c3db29bb41ac45536f5e445224ac3e2ac0f64360bf",
    "rev-wind-limited.csv": "45d62aaf2572be73b1600ef07c161c7c9ddcda627ce862072ba4091928dc6177",
    "rev-wind-open.csv": "ef13116bd66f31157b2f7db6369831d63f3098877e91c6163766dbe6da47eb7d",
    "rev-wind-reference.csv": "726e85069b07ceefd3b3caac87ceb0337b7601f0175b2919e6f156d23898fc7e",
}
# ES-1, all original rows, including those without usable routing.
# Developable km², GWac and TWh/year, rounded independently.
ES1 = {
    "pv": {
        "reference": (2370737, 76076, 181964),
        "open": (5770111, 185160, 429941),
        "limited": (1076840, 34555, 83966),
    },
    "wind": {
        "reference": (1654972, 9702, 27880),
        "open": (5680243, 13662, 37946),
        "limited": (579098, 4427, 13062),
    },
}
PROJECTION = pyproj.Transformer.from_crs(4326, 5070, always_xy=True)


def get(*, name: str) -> Path:
    return source(name=name, url=FILES[name], digest=DIGESTS[name])


def check_basis() -> None:
    with pymupdf.open(get(name="rev-report.pdf")) as paper:
        pages = [" ".join(p.get_text().split()) for p in paper]
    for cases in ES1.values():
        for triple in cases.values():
            assert " ".join(f"{v:,}" for v in triple) in pages[8]
    assert "30 years" in pages[15] and "2035" in pages[15]
    assert "2022$/kilowatt" in pages[16] and "2022$/kWAC" in pages[27]
    assert "restricted to within the same state" in pages[48] and "134 model regions" in pages[48]
    for tech in ES1:
        with get(name=f"rev-{tech}-fields.csv").open(encoding="utf-8-sig", newline="") as f:
            fields = {r["reV Column"]: r for r in csv.DictReader(f)}
        assert fields["resource"]["Units"] == ("GHI kWh/m2/day" if tech == "pv" else "meters/second")
        assert "reinforcement" in fields["lcot_usd_per_mwh"]["Description"]
        assert "site-lcoe + lcot" in fields["lcoe_all_in_usd_per_mwh"]["Description"]


def state_shapes() -> tuple[dict[str, str], dict[str, dict[str, object]]]:
    codes: dict[str, str] = {}
    result: dict[str, dict[str, object]] = {}
    with shapefile.Reader(str(get(name="rev-state.zip"))) as reader:
        for record in reader.iterShapeRecords():
            state = record.record["STUSPS"]
            if state in {"AK", "HI"} or int(record.record["STATEFP"]) >= 60:
                continue
            codes[record.record["NAME"]] = state
            geom = shape(record.shape.__geo_interface__)
            geom = shapely.transform(geom, PROJECTION.transform, interleaved=False)
            geom = geom.simplify(800, preserve_topology=True)
            assert isinstance(geom, (Polygon, MultiPolygon))
            parts = geom.geoms if isinstance(geom, MultiPolygon) else [geom]
            paths = []
            for polygon in parts:
                for ring in [polygon.exterior, *polygon.interiors]:
                    pts = [f"{round(x / 100)},{round(-y / 100)}" for x, y in ring.coords[:-1]]
                    if len(set(pts)) >= 3:
                        paths.append("M" + " ".join(pts) + "Z")
            x0, y0, x1, y1 = geom.bounds
            result[state] = {
                "path": "".join(paths),
                "box": [round(x0 / 100), round(-y1 / 100), round(x1 / 100), round(-y0 / 100)],
            }
    assert len(codes) == 49 and set(codes.values()) == set(result)
    return codes, result


type Cell = tuple[int, str, float, float, int, int, float, int, int, int, int]
type CaseMap = dict[str, dict[str, dict[str, list[Cell]]]]
type Locations = dict[str, dict[int, tuple[int, int, int, int]]]


def read_curve(
    *, resource: str, access: str, codes: dict[str, str], locations: Locations, by_state: CaseMap
) -> dict[str, int | float]:
    with get(name=f"rev-{resource}-{access}.csv").open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    area = mw = twh = removed = 0.0
    missing_country = missing_state = missing_spur = omitted = 0
    seen: set[int] = set()
    for r in rows:
        k = int(r["sc_point_gid"])
        assert k not in seen
        seen.add(k)
        a, c, cf = (float(r[s]) for s in ("area_developable_sq_km", "capacity_ac_mw", "capacity_factor_ac"))
        assert a > 0 and c > 0 and 0 < cf < 1
        g = c * cf * 0.00876
        area += a
        mw += c
        twh += g
        no_country = not r["country"]
        no_state = not r["state"]
        no_spur = not r["dist_spur_km"]
        missing_country += no_country
        missing_state += no_state
        missing_spur += no_spur
        if no_country or no_state or no_spur:
            omitted += 1
            removed += g
            if no_spur:
                assert float(r["lcoe_all_in_usd_per_mwh"]) > 90000
            continue
        assert r["country"] == "United States" and r["county"]
        code = codes[r["state"]]
        lon, lat = float(r["longitude"]), float(r["latitude"])
        x, y = PROJECTION.transform(lon, lat)
        point = (round(lon * 10000), round(lat * 10000), round(x / 100), round(-y / 100))
        # Wind and PV centroid coordinates sometimes differ by a few metres.
        # The assignment to a state or county is always the one in this case.
        prev = locations[code].setdefault(k, point)
        assert all(abs(a - b) <= 1 for a, b in zip(prev, point, strict=True))
        site, grid, all_in = (float(r[f"{key}_usd_per_mwh"]) for key in ("lcoe_site", "lcot", "lcoe_all_in"))
        assert 0 < site < all_in < 3000 and grid > 0 and isclose(site + grid, all_in, rel_tol=0.000002)
        spur, reinforcement = (float(r[f"dist_{s}_km"]) for s in ("spur", "reinforcement"))
        assert min(spur, reinforcement) >= 0
        by_state[code][resource][access].append(
            (
                k,
                r["county"],
                c,
                cf,
                round(site * 100000),
                round(grid * 100000),
                all_in,
                round(spur * 100),
                round(reinforcement * 100),
                round(a * 100000),
                round(float(r["resource"]) * 1000),
            )
        )
    assert (round(area), round(mw / 1000), round(twh)) == ES1[resource][access]
    return {
        "rows": len(seen),
        "area": round(area),
        "gw": round(mw / 1000),
        "twh": round(twh),
        "missingCountry": missing_country,
        "missingState": missing_state,
        "missingSpur": missing_spur,
        "omitted": omitted,
        "removed": round(removed, 3),
    }


def actuals(*, states: set[str]) -> dict[str, dict[str, int]]:
    # 2025 is the final annual release. EIA-923 generation and EIA-861 sales
    # refer to different populations. Keep missing technologies distinct from zero.
    all_states = states | {"AK", "HI"}
    metrics = {"Total": "all", "Solar Thermal and Photovoltaic": "pv", "Wind": "wind"}
    generation = openpyxl.load_workbook(get(name="rev-eia-generation.xlsx"), read_only=True, data_only=True)
    records = generation["Net_Generation_1990-2025 Final"].iter_rows(values_only=True)
    next(records)
    assert next(records)[:5] == (
        "YEAR",
        "STATE",
        "TYPE OF PRODUCER",
        "ENERGY SOURCE",
        "GENERATION (Megawatthours)",
    )
    data = {s: {} for s in all_states | {"US-Total"}}
    for year, state, sector, fuel, mwh, *_ in records:
        if year != 2025 or sector != "Total Electric Power Industry" or fuel not in metrics:
            continue
        assert metrics[fuel] not in data[state] and isinstance(mwh, int)
        data[state][metrics[fuel]] = mwh
    generation.close()
    national = data.pop("US-Total")
    for key in metrics.values():
        assert abs(sum(d.get(key, 0) for d in data.values()) - national[key]) <= 3
    supply = openpyxl.load_workbook(get(name="rev-eia-sales.xlsx"), read_only=True, data_only=True)
    sales = supply["Total Electric Industry"].iter_rows(values_only=True)
    assert (
        next(sales)[-4].strip() == "TOTAL"
        and next(sales)[-3] == "Sales"
        and next(sales)[-3] == "Megawatthours"
    )
    totals = {r[1]: r[-3] for r in sales if r[0] == 2025}
    assert totals.pop("US") == sum(totals.values()) and totals.keys() == all_states
    supply.close()
    return {code: {"sales": totals[code], **data[code]} for code in states}


def main() -> None:
    check_basis()
    codes, bounds = state_shapes()
    by_state: CaseMap = {
        code: {tech: {a: [] for a in scenarios} for tech, scenarios in ES1.items()} for code in bounds
    }
    locations: Locations = {code: {} for code in bounds}
    summaries = {
        tech: {
            access: read_curve(
                resource=tech, access=access, codes=codes, locations=locations, by_state=by_state
            )
            for access in scenarios
        }
        for tech, scenarios in ES1.items()
    }
    measured = actuals(states=set(bounds))
    files = PUBLIC / "rev"
    files.mkdir(exist_ok=True)
    for code, curves in sorted(by_state.items()):
        size = sum(len(rows) for tech in curves.values() for rows in tech.values())
        assert len(locations[code]) > 0 and size > 0
        columns = {
            tech: {
                a: list(zip(*rows, strict=True)) if rows else [[] for _ in range(11)]
                for a, rows in cases.items()
            }
            for tech, cases in curves.items()
        }
        data = {
            **bounds[code],
            "points": locations[code],
            "curves": columns,
            "state": code,
            "observed": measured[code],
        }
        raw = json.dumps(
            obj=data, ensure_ascii=False, allow_nan=False, separators=(",", ":"), sort_keys=True
        ).encode()
        (files / f"{code}.bin").write_bytes(gzip.compress(data=raw, mtime=0))
    write(
        path=DEST / "interconnection.json",
        data={"sources": FILES, "states": {v: k for k, v in codes.items()}, "summary": summaries},
    )


if __name__ == "__main__":
    main()
