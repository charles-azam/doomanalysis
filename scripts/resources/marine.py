# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy>=2", "shapely>=2.1", "pymupdf>=1.26"]
# ///
"""FAO sea polygons, stock assessments and selected ordinate readings from a published supply model."""

import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from statistics import mean

import numpy as np
import pymupdf
import shapely
from numpy.typing import NDArray
from shapely.geometry import shape
from sources import DEST, PUBLIC, countries, source, write

FAO_AREAS = "https://www.fao.org/fishery/geoserver/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=fifao:FAO_MAJOR&outputFormat=application%2Fjson"
SOFIA = "https://openknowledge.fao.org/server/api/core/bitstreams/12715642-41ce-4b25-b1ed-2aa503fba80d/content"
SDG = "https://unstats.un.org/SDGAPI/v1/sdg/Indicator/Data?indicator=14.4.1&pageSize=4000"
PAPER = "https://www.nature.com/articles/s41586-020-2616-y.pdf"
SUPPLEMENT = "https://media.springernature.com/original/springer-static/esm/art%3A10.1038%2Fs41586-020-2616-y/MediaObjects/41586_2020_2616_MOESM1_ESM.pdf"


def project(points: NDArray[np.float64]) -> NDArray[np.float64]:
    """Spherical Equal Earth at atlas viewbox scale, preserving the antimeridian cut in the source."""
    lon, lat = np.radians(points).T
    a, b, c, d = 1.340264, -0.081106, 0.000893, 0.003796
    m = np.sqrt(3) / 2
    theta = np.arcsin(m * np.sin(lat))
    x = lon * np.cos(theta) / (m * (a + 3*b*theta**2 + 7*c*theta**6 + 9*d*theta**8))
    y = theta * (a + b*theta**2 + c*theta**6 + d*theta**8)
    return np.stack([416 + 142.5*x, 190 - 142.5*y], axis=-1)


def paths(*, geojson: Path) -> None:
    data = json.loads(s=geojson.read_text())
    lines: dict[str, list[str]] = defaultdict(list)
    for feature in data["features"]:
        properties = feature["properties"]
        assert properties["F_STATUS"] == "endorsed"
        area = properties["F_CODE"]
        lines[area]  # initialise each area before simplification
        geom = shape(feature["geometry"])
        assert geom.is_valid
        # The input was already cut at ±180°. Keep great lengths smooth under projection.
        projected = shapely.transform(shapely.segmentize(geom, 1.5), project)
        simple = projected.simplify(0.27, preserve_topology=False)
        for part in shapely.get_parts(simple):
            if part.area < 0.18:
                continue
            for ring in [part.exterior, *part.interiors]:
                xy = np.asarray(ring.coords)
                xy = np.round(xy[:-1] * 10).astype(int)
                if len(xy) < 3 or len(np.unique(xy, axis=0)) < 3:
                    continue
                lines[area].append("M" + " ".join(f"{x},{y}" for x, y in xy) + "Z")
    assert len(lines) == 19 and all(lines.values())
    write(path=PUBLIC / "marine-areas.json", data={code: "".join(d) for code, d in lines.items()})


def stocks(*, report: Path, responses: Path) -> None:
    # Figure 1.19. Stocks counted once in each regional row. Salmon and highly migratory
    # tunas and sharks are separate rows in the source. Never copy the Antarctic aggregate
    # into three distinct regions.
    with pymupdf.open(report) as pdf:
        text = pdf[82].get_text()
    assert "FIGURE 1.19" in text
    values = text.split("~6.9\n~0.4\n")[1].splitlines()
    labels = ["21", "27", "31", "34", "37", "41", "47", "51", "57", "61", "67", "71", "77", "81", "87", "antarctic"]
    areas = {
        label: {"sample": int(values[ix]), "share": float(values[ix+16].removesuffix("%"))}
        for ix, label in enumerate(labels)
    }
    assert areas["87"] == {"sample": 98, "share": 52}
    assert areas["27"] == {"sample": 168, "share": 67.3}
    ids = {int(row["numeric"]): iso for iso, row in countries().items() if row["numeric"].isdigit()}
    national: dict[str, dict[str, float | int | bool]] = {}
    sdg = json.loads(s=responses.read_text())
    assert sdg["totalPages"] == 1
    for row in sdg["data"]:
        geo = int(row["geoAreaCode"])
        if (
            geo not in ids
            or row["timePeriodStart"] != 2023
            or row["value"] == "NaN"
            or row["attributes"]["Nature"] != "C"
        ):
            continue
        assert row["series"] == "ER_H2O_FWTL" and row["attributes"]["Units"] == "PERCENT"
        notes = row["footnotes"][0]
        count = re.search(r"(\d+)\s+stocks?", notes)
        unknown = re.search(r"([\d.]+)\s*%", notes.split("stocks", 1)[-1])
        assert count and unknown and ids[geo] not in national, notes
        national[ids[geo]] = {
            "sample": int(count[1]),
            "share": float(row["value"]),
            "unknown": float(unknown[1]),
            "caution": row["attributes"]["Observation Status"] == "U",
        }
    assert national["PER"]["sample"] == 10 and national["NOR"]["sample"] == 11
    write(path=DEST / "stock-status.json", data={"areas": areas, "countries": national})


def demand(*, report: Path) -> None:
    """Supply-demand intersections printed in the authors' own tables S13–S16.

    Each includes inland production. Keep the four-sector printed totals for independent
    checks only. The site adds the three rounded marine rows for a marine total.
    """
    with pymupdf.open(report) as pdf:
        pages = {
            p: " ".join(unicodedata.normalize("NFKC", pdf[p - 1].get_text()).split())
            for p in (8, 25, 35, 37, 38)
        }
    for price in ("1,154", "4,408", "1,700"):
        assert "USD " + price in pages[8]
    assert "9.8 billion" in pages[35] and "28484" in pages[35]
    group = pages[25].split("Atlantic salmon ")[1].split(" Milkfish")[0]
    amounts = re.findall(r"scenario 1\.15 (\d+\.\d)% (\d+\.\d)%", group)
    assert amounts == [("18.3", "10.9"), ("9.2", "5.5"), ("0.9", "0.5")]
    rows = ["Marine wild", "Finfish mar.", "Bivalve mar.", "Inland fisheries", "Total"]
    keys = ["wild", "finfish", "bivalves", "inland", "reported"]
    tables = []
    for p in (37, 38):
        for text in pages[p].split("Sector Initial Current Dem. Future Dem. Extreme Dem. ")[1:]:
            table = 13 + len(tables)
            assert f"Table S{table}:" in text
            cells = {}
            for name, key in zip(rows, keys, strict=True):
                found = re.search(re.escape(name) + r" (\d+\.\d\d)" * 4, text)
                assert found, name
                cells[key] = dict(
                    zip(("base", "flat", "growth", "high"), map(float, found.groups()), strict=True)
                )
            for column, raw in cells["reported"].items():
                assert abs(sum(cells[k][column] for k in keys[:-1]) - raw) < 0.021
            tables.append({"number": table, "page": p, "rows": cells})
    assert len(tables) == 4
    assert tables[0]["rows"]["finfish"]["growth"] == 13.98
    assert tables[1]["rows"]["finfish"]["growth"] == 0
    write(path=DEST / "sea-demand.json", data=tables)


def supply(*, paper: Path) -> None:
    """Read the chart's plotted quantity at a few price ticks. No fitted demand or site allocations.

    PDF coordinate limits and tick intervals are in printer's points. The middle of
    the line outline is an approximation; keep only integer Mt, and use the explicit
    text values at reference prices. The paper's steep finfish onset carries much
    greater uncertainty than its flat region.
    """
    with pymupdf.open(paper) as pdf:
        page = pdf[2]
        assert "Fig. 3" in page.get_text().replace("\u00a0", " ")
        drawings = page.get_drawings()
    # name, outline indices, horizontal origin, x point interval per million tonnes,
    # price labelling the top tick, samples (US$/tonne), reference price, published level
    settings = [
        ("effort", [2,3], 162.355, 1.405, 2500, [225,375,500,700,840,975,1154,1500,1700,1870,2280], 1154, None),
        ("reform", [4], 162.355, 1.405, 2500, [225,375,500,700,840,975,1154,1500,1700,1870,2280], 1154, 51.3),
        ("original", [12], 274.52, .4598, 6000, [3130,3260,3450,3550,3900,4408,5000,5750], 4408, 8.2),
        ("half", [13], 274.52, .4598, 6000, [3130,3260,3450,3550,3900,4408,5000,5750], 4408, 17.2),
        ("low", [14], 274.52, .4598, 6000, [3130,3260,3450,3550,3900,4408,5000,5750], 4408, 174.5),
        ("bivalves", [18], 384.10, .7957, 2500, [780,840,910,975,1050,1154,1250,1360,1500,1700,1870,1990,2130,2280,2400], 1700, 80.5),
    ]
    curves: dict[str, list[tuple[int,float]]] = {}
    for name, ids, origin, interval, high, prices, ref, published in settings:
        lines = [(item[1], item[-1]) for index in ids for item in drawings[index]["items"]]
        curve: list[tuple[int,float]] = []
        for price in prices:
            y = 241.295 - (241.295 - 94.856) * price / high
            crosses = [
                (start.x + (y-start.y)/(end.y-start.y)*(end.x-start.x) - origin) / interval
                for start, end in lines if min(start.y,end.y) <= y < max(start.y,end.y)
            ]
            # Around USD 3,200/t the plotted stroke is almost horizontal in the
            # original figure. At 3,200/t its outline spans about 11 to 172 Mt in
            # the ambitious case. Suppress this interval in all finfish curves.
            if high == 6000:
                assert max(crosses)-min(crosses) < 3, (name, price, crosses)
            raw = mean([min(crosses),max(crosses)])
            if price == ref and published is not None:
                assert abs(raw-published) < .35, (name, raw, published)
                value = published
            else:
                value = round(raw)
            curve.append((price, value))
        curves[name] = curve
        print(name, curve)
    write(path=DEST / "sea-supply.json", data=curves)


if __name__ == "__main__":
    paths(geojson=source(name="fao-areas.geojson",url=FAO_AREAS))
    stocks(report=source(name="sofia-2026.pdf", url=SOFIA, digest="ef343073e620cf0fe872cf6732e57fb5d4b83faaba0d15a7d23d1824637e708d"),
           responses=source(name="unsdg3.json",url=SDG))
    demand(report=source(name="sea-supplement.pdf", url=SUPPLEMENT,
                         digest="74e76d06db5eea0a6c9962b36f69bf45f795ffdde4431d0e0afa47263e3fdf54"))
    supply(paper=source(name="sea-nature.pdf",url=PAPER, digest="2008f9c552eb9ffd734721bd3e98aa55380ed2d2f755e6de2436b272c1e249f1"))
