# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy","openpyxl","fiona","shapely>=2.1","pyproj"]
# ///
"""Texas water plan, version 1. Count only the allocations in data tab 7.
Tabs 8 and 9 document infrastructure, whose project associations are many to many.
"""

from collections import defaultdict
from collections.abc import Iterator
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import fiona
from openpyxl import load_workbook
from openpyxl.workbook.workbook import Workbook
from pyproj import Transformer
from shapely import get_parts, transform
from shapely.geometry import shape
from shapely.geometry.base import BaseGeometry
from source import fetch, publish

PLAN = "https://www.twdb.texas.gov/waterplanning/data/rwp-database/doc/2027StateWaterPlanDataSummaryWorkbook_v1.zip"
COUNTIES = "https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_5m.zip"
DECADES = range(6)
Row = dict[str, str]
Link = tuple[str, ...]
TAB7 = ("C", "T", "V", "O", "Y", "Z", "U", "M", "AD")
TAB9 = ("I", "Z", "AB", "U", "AE", "AF", "AA", "S", "AJ")


def workbook(*, path: Path) -> Workbook:
    with ZipFile(file=path) as bundle:
        (name,) = [name for name in bundle.namelist() if name.endswith(".xlsx")]
        return load_workbook(
            filename=BytesIO(bundle.read(name)), read_only=True, data_only=True
        )


def rows(*, book: Workbook, sheet: str) -> Iterator[tuple[int, Row]]:
    letters = [chr(65 + i) for i in range(26)] + ["A" + chr(65 + i) for i in range(26)]
    for number, record in enumerate(
        book[sheet].iter_rows(min_row=5, values_only=True), start=5
    ):
        row = {key: str(v).strip() for key, v in zip(letters, record) if v is not None}
        if row:
            yield number, row


def six(*, row: Row, first: str) -> list[int]:
    cols = [chr(65 + i) for i in range(26)] + ["A" + chr(65 + i) for i in range(26)]
    offset = cols.index(first)
    return [int(row[cols[i + offset]]) for i in DECADES]


def key(*, row: Row, cols: Link) -> Link:
    return tuple(row.get(k, "") for k in cols)


def counties(*, archive: Path) -> dict[str, dict[str, str]]:
    converter = Transformer.from_crs(
        crs_from="EPSG:4269", crs_to="EPSG:5070", always_xy=True
    )
    data: dict[str, BaseGeometry] = {}
    with fiona.open(fp="zip://" + str(archive)) as features:
        for record in features:
            if record.properties["STATEFP"] == "48":
                data[record.properties["NAME"]] = transform(
                    geometry=shape(record.geometry),
                    transformation=converter.transform,
                    interleaved=False,
                )
    assert len(data) == 254
    west = min(s.bounds[0] for s in data.values())
    north = max(s.bounds[3] for s in data.values())
    step = (max(s.bounds[2] for s in data.values()) - west) / 520
    result: dict[str, dict[str, str]] = {}
    for name, g in data.items():
        path = ""
        for p in get_parts(g):
            if p.area < step * step * 0.2:
                continue
            for ring in [p.exterior, *p.interiors]:
                coords = [
                    ((x - west) / step, (north - y) / step) for x, y in ring.coords
                ]
                path += "M" + " ".join(f"{x:.1f},{y:.1f}" for x, y in coords[:-1]) + "Z"
        assert path and "nan" not in path
        result[name] = {"shape": path}
    print("Width 520, height", (north - min(s.bounds[1] for s in data.values())) / step)
    return result


def produce() -> None:
    book = workbook(path=fetch(name="twdb.zip", url=PLAN))
    geography = counties(archive=fetch(name="txcounties.zip", url=COUNTIES))
    capital: dict[int, dict[str, object]] = {}
    for i, rec in rows(book=book, sheet="WMSInfrastructureProjects"):
        if rec.get("C") != "Recommended":
            continue
        pid = int(rec["A"])
        assert pid not in capital
        capital[pid] = {
            "name": rec["D"],
            "online": int(rec["E"]),
            "investment": int(rec["H"]),
            "work": rec["I"],
            "row": i,
        }
    links: dict[Link, set[int]] = defaultdict(set)
    benefits: dict[int, set[str]] = defaultdict(set)
    for i, rec in rows(book=book, sheet="WMSSupply&ProjectRelationships"):
        if (
            rec.get("Q") != "Assigned to a WUG"
            or rec.get("R") != "Recommended"
            or rec.get("C") != "Recommended"
        ):
            continue
        pid = int(rec["A"])
        assert pid in capital
        links[key(row=rec, cols=TAB9)].add(pid)
        benefits[pid].add(rec["I"])
    projects = {
        pid: {**capital[pid], "places": len(ids)} for pid, ids in benefits.items()
    }
    blocks: dict[str, list[dict[str, object]]] = defaultdict(list)
    totals: dict[str, list[int]] = defaultdict(lambda: [0] * 6)
    used: set[Link] = set()
    for i, r in rows(book=book, sheet="WMSSupply"):
        if r.get("K") != "Assigned to a WUG" or r.get("L") != "Recommended":
            continue
        portion = r["C"]
        uid = key(row=r, cols=TAB7)
        assert uid not in used
        used.add(uid)
        volumes = six(row=r, first="AE")
        costs = six(row=r, first="AK")
        assert min(costs) >= 0 and min(volumes) >= 0
        for n in DECADES:
            totals[portion][n] += volumes[n]
        blocks[portion].append(
            {
                "row": i,
                "strategy": int(r["T"]),
                "name": r["U"],
                "sponsor": r["N"],
                "method": r["O"],
                "kind": r["AC"],
                "detail": r.get("AD") or r["P"],
                "source": r.get("W", ""),
                "origin": r.get("Y", ""),
                "basin": r.get("Z", ""),
                "salinity": r.get("AB", ""),
                "sourceId": int(r["V"]),
                "volumes": volumes,
                "costs": costs,
                "links": sorted(links.get(uid, set())),
            }
        )
    assert set(links) <= used
    destinations: dict[str, dict[str, object]] = {}
    total = [0] * 6
    for i, r in rows(book=book, sheet="WUGSurplus&UnmetNeed"):
        if "A" not in r:
            assert six(row=r, first="AC") == total
            continue
        area = r["B"]
        assert area not in destinations
        net, old, new, transfer, demand = [
            six(row=r, first=k) for k in ("K", "W", "AC", "AI", "AO")
        ]
        assert totals[area] == new
        for n in DECADES:
            assert old[n] + new[n] - transfer[n] - demand[n] == net[n]
            total[n] += new[n]
        destinations[area] = {
            "name": r["C"],
            "user": int(r["A"]),
            "county": r["F"],
            "basin": r["G"],
            "use": r["H"],
            "row": i,
            "existing": old,
            "proposed": new,
            "transfer": transfer,
            "demand": demand,
            "net": net,
            "allocations": blocks.get(area, []),
        }
    book.close()
    assert (
        len(used) == 10910
        and len(destinations) == 4304
        and set(blocks) <= set(destinations)
    )
    counties_in_plan = {r["county"] for r in destinations.values()}
    print(
        "Counties", counties_in_plan - set(geography), set(geography) - counties_in_plan
    )
    assert counties_in_plan == set(geography)
    print(
        "Volume",
        total,
        "Recipients",
        len(destinations),
        "Projects",
        len(projects),
        "Linked allocations",
        len(links),
    )
    publish(
        path="texas.json",
        data={
            "projects": projects,
            "destinations": destinations,
            "geography": geography,
        },
    )


if __name__ == "__main__":
    produce()
