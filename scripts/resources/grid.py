# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf", "pyproj==3.8.0", "shapely==2.2.0"]
# ///
"""RTE regional power balances and network study, with two national cost accounts.

RTE datasets via ODRÉ, Licence Ouverte v2.0. The balance file records monthly MWh.
The study is a separate engineering calculation.
Never infer flows on individual lines from a regional net position.
"""

import csv
import json
from collections import Counter
from pathlib import Path

import pymupdf
import pyproj
import shapely
from shapely.geometry import MultiPolygon, Polygon, shape
from shapely.ops import polylabel
from sources import DEST, source, write

FILES = {
    "grid-0.csv": "https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/contraintes-region/exports/csv?use_labels=false&select=region%2Coccurrence%2Cduree%2Cspecificite%2Cperennite%2Cpuissance_max_de_l_ouvrage&order_by=region%2Coccurrence%2Cduree%2Cspecificite%2Cperennite%2Cpuissance_max_de_l_ouvrage",
    "grid-1.csv": "https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/energies-et-puissances-regionales-liees-au-contraintes/exports/csv?use_labels=false&order_by=region",
    "grid-4.csv": "https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/equilibre-regional-mensuel-prod-conso-brute/exports/csv?use_labels=false&select=mois%2Ccode_insee_region%2Cregion%2Cproduction_totale%2Cpompage%2Csolde_echanges_physiques%2Cconsommation_brute&order_by=mois%2Ccode_insee_region",
    "grid-geo.json": "https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/equilibre-regional-mensuel-prod-conso-brute/exports/geojson?select=region%2Ccode_insee_region%2Cgeo_shape_region&where=mois%3Edate%272025-11-30%27&order_by=code_insee_region",
    "rte-safe25.pdf": "https://assets.rte-france.com/prod/public/2026-11/2026-11-03-bilan-surete-2025.pdf",
    "cre-2025.pdf": "https://www.cre.fr/fileadmin/Documents/Deliberations/2026/260521_2026-104_Evolution_TURPE_7_HTB.pdf",
    "bnetza26.pdf": "https://data.bundesnetzagentur.de/Bundesnetzagentur/SharedDocs/Mediathek/Monitoringberichte/MonitoringberichtEnergie2026.pdf",
}
DIGESTS = {
    "grid-0.csv": "d102b05cc3f4eff56e8dad5171d2535626ef07bdd28f8b8ebfbc4b7536442dc9",
    "grid-1.csv": "cce076a623aa339e62f5ab977fc98977c1a71bb9c55c0c9ddad49e0be0f8451f",
    "grid-4.csv": "4f8b20a71a2df7f65dfe2f3ea64f497d079c94334df58317feabae3ce4ce00dc",
    "grid-geo.json": "e1c83de6cb79b0eb74edf24c47902a3713a47f7a20ec79f2cc56eb4e2d048d1b",
    "rte-safe25.pdf": "fec83f61cda514d336add3b9ca55438f47a910eebebab565b4f83c8e9fbf2091",
    "cre-2025.pdf": "b4d85baf7243bfaea3227cb29ac225aff1faa6088a7f2f75f4fb08c44374dacd",
    "bnetza26.pdf": "c4a37601f1b1699e5f78d09d9ee69a0862ff97a5ea2891653b9145f8b86a8a86",
}

MONTHS = tuple(f"{year}-{month:02}" for year in range(2014, 2026) for month in range(1, 13))
BALANCE = ("production_totale", "pompage", "solde_echanges_physiques", "consommation_brute")
SEASONS = ("printemps", "ete", "automne", "hiver")
FR = "grid-4.csv"
STUDY = "grid-1.csv"
LIMITS = "grid-0.csv"
SHAPES = "grid-geo.json"


def download(*, name: str) -> Path:
    return source(name=name, url=FILES[name], digest=DIGESTS[name])


def csv_rows(*, name: str) -> list[dict[str, str]]:
    with download(name=name).open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file, delimiter=";"))


def exact(value: str) -> int:
    f = float(value)
    assert f.is_integer()
    return int(f)


def region_studies() -> dict[str, dict[str, int | list[int]]]:
    study = csv_rows(name=STUDY)
    equipment = csv_rows(name=LIMITS)
    assert len(study) == 12 and len(equipment) == 407
    out: dict[str, dict[str, int | list[int]]] = {}
    for r in study:
        name = r["region"]
        assert name not in out
        lines = [line for line in equipment if line["region"] == name]
        duration = Counter(row["duree"] for row in lines)
        bins = [duration[k] for k in ("]0h-2h]", "]2h-4h]", "]4h-6h]", "]6h-10h]", "> 10h")]
        assert sum(bins) == len(lines)
        daytime = sum(row["specificite"] == "Contrainte en journée" for row in lines)
        freq = sum(
            "entre 75 et 150" in row["occurrence"] or "plus de 150" in row["occurrence"] for row in lines
        )
        out[name] = {
            "renewables": exact(r["puissance_enr_installee"]),
            "peak": exact(r["puissance_totale_a_compenser"]),
            "cuts": [exact(r["energie_non_evacuee_moyenne_" + s]) for s in SEASONS],
            "limits": len(lines),
            "durations": bins,
            "frequent": freq,
            "daytime": daytime,
        }
    assert {r["region"] for r in equipment} == set(out) - {"ÎLE-DE-FRANCE"}
    return out


def draw(*, region: MultiPolygon) -> dict[str, str | int]:
    # The simplified Lambert 93 outlines and interior text anchors use kilometres.
    # All regions share one origin, one scale and their original geographical position.
    parts: list[str] = []
    for poly in region.geoms:
        for ring in [poly.exterior, *poly.interiors]:
            points = [(round(x / 1000) - 82, 7126 - round(y / 1000)) for x, y in ring.coords[:-1]]
            if len(set(points)) < 3:
                continue
            assert all(0 <= x <= 1180 and 0 <= y <= 1092 for x, y in points)
            parts.append("M" + " ".join(f"{x},{y}" for x, y in points) + "Z")
    largest: Polygon = max(region.geoms, key=lambda polygon: polygon.area)
    label = polylabel(largest, tolerance=500)
    return {"path": "".join(parts), "x": round(label.x / 1000) - 82, "y": 7126 - round(label.y / 1000)}


def regions() -> list[dict[str, object]]:
    actual = csv_rows(name=FR)
    assert len(actual) == 1872
    study = region_studies()
    features = json.loads(s=download(name=SHAPES).read_text())["features"]
    project = pyproj.Transformer.from_crs(crs_from=4326, crs_to=2154, always_xy=True).transform
    polygons = [shapely.transform(shape(f["geometry"]), project, interleaved=False) for f in features]
    assert len(features) == 13 and shapely.coverage_is_valid(polygons)
    small = shapely.coverage_simplify(polygons, tolerance=900)
    assert shapely.coverage_is_valid(small)
    out: list[dict[str, object]] = []
    errors: list[int] = []
    for f, region in zip(features, small, strict=True):
        props = f["properties"]
        code = props["code_insee_region"]
        name = props["region"]
        rows = [r for r in actual if r["code_insee_region"] == code]
        assert all(r["region"] == name for r in rows) and tuple(r["mois"] for r in rows) == MONTHS
        # The source sign is positive for net inflows. Preserve its values even
        # where published regional components differ from an exact ledger.
        months = [[exact(row[k]) for k in BALANCE] for row in rows]
        errors.extend(abs(made - pump + imports - used) for made, pump, imports, used in months)
        item: dict[str, object] = {"id": code, "name": name, "months": months, **draw(region=region)}
        if name != "Corse":
            item["study"] = study.pop(name.upper())
        out.append(item)
    assert not study and max(errors) == 10102 and sum(e > 1 for e in errors) == 63
    return out


def paragraph(*, report: pymupdf.Document, page: int) -> str:
    return " ".join(report[page - 1].get_text().replace("\u00ad", "").split())


def grid_costs() -> dict[str, object]:
    # Figure 16 embeds year labels and values in different content streams.
    # Join bars to years by x, avoiding the chart axes and source caption.
    with pymupdf.open(download(name="rte-safe25.pdf")) as report:
        words = report[33].get_text("words")
        bars = sorted(
            (x, int(t)) for x, y, _, _, t, *_ in words if 95 < x < 372 and 465 < y < 600 and t.isdigit()
        )
        years = sorted(
            (x, int(t)) for x, y, _, _, t, *_ in words if 95 < x < 372 and 610 < y < 620 and t.isdigit()
        )
        assert all(abs(year - bar) < 7 for (year, _), (bar, _) in zip(years, bars, strict=True))
        assert [y for _, y in years] == list(range(2019, 2026))
        assert [v for _, v in bars] == [2, 6, 27, 48, 220, 373, 473]
        assert "31 en 2025 (+13 par rapport à 2024)" in paragraph(report=report, page=34)
        assert "2,9 TWh (1,7 TWh en 2024)" in paragraph(report=report, page=55)
    with pymupdf.open(download(name="cre-2025.pdf")) as report:
        page = paragraph(report=report, page=17)
        domestic = [21.4, 23.6, 26.9]
        assert all(str(n).replace(".", ",") + " M€" in page for n in [*domestic, 71.9])
        assert "197,8 GWh pour un prix moyen de 119 €/MWh" in page
        assert round(sum(domestic), 1) == 71.9
    # Figure 53, separate rows for market redispatch, countertrading,
    # reserve availability and reserve use. The 2026 report revises 2025.
    with pymupdf.open(download(name="bnetza26.pdf")) as report:
        labels = {
            round(y): int(t.replace(".", ""))
            for x, y, _, _, t, *_ in report[122].get_text("words")
            if x > 255 and t.replace(".", "").isdigit()
        }
        previous = [labels[y] for y in [276, 347, 382, 417]]
        current = [labels[y] for y in [281, 352, 387, 422]]
        assert previous == [1788, 98, 696, 372] and current == [1606, 95, 966, 412]
        assert "1.378" in paragraph(report=report, page=124) and sum(current[2:]) == 1378
        assert "30.392 GWh" in paragraph(report=report, page=24)
    return {
        "gridGWh": [v for _, v in bars],
        "priceTWh": [1.7, 2.9],
        "naza": 31,
        "france": domestic,
        "adjustmentGWh": 197.8,
        "adjustmentRate": 119,
        "germany": [previous, current],
        "interventionsGWh": 30392,
    }


def main() -> None:
    write(path=DEST / "delivery.json", data={"regions": regions(), "cost": grid_costs(), "sources": FILES})


if __name__ == "__main__":
    main()
