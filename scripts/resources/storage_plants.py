# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf","lxml"]
# ///
"""Operating data for one Swiss store and national winter energy reservations."""

import re
from math import isclose
from pathlib import Path

import pymupdf
from lxml import html
from sources import DEST, source, write

FILES = {
    "swiss-reserve22.html": "https://www.swissgrid.ch/en/home/newsroom/newsfeed/20221025-01.html",
    "swiss-reserve23.pdf": "https://www.swissgrid.ch/dam/jcr%3Aeccab141-1411-45ba-b0ff-c240005213eb/230914-MM-Wasserkraftreserve-T3-en.pdf",
    "swiss-reserve24.html": "https://www.swissgrid.ch/en/home/newsroom/newsfeed/20240829-01.html",
    "swiss-nant.html": "https://www.nant-de-drance.ch/en/the-power-plant",
    "swiss-nantNote.pdf": "https://www.nant-de-drance.ch/fileadmin/user_upload/public/Entreprise/Communiquees_de_presse/EN/220618_MM_mise_en_service_NDD_E.pdf",
    "swiss-nantHead.html": "https://afry.com/en/project/900-mw-nant-de-drance-pumped-storage-power-plant-switzerland",
    "swiss-2025.html": "https://reports.nant-de-drance.ch/25/industrie-innovation-et-infrastructure",
    "swiss-24-rapport-dactivite.html": "https://reports.nant-de-drance.ch/24/rapport-dactivite",
    "swiss-25-rapport-dactivite.html": "https://reports.nant-de-drance.ch/25/rapport-dactivite",
    "swiss-annual25.pdf": "https://www.elcom.admin.ch/dam/fr/sd-web/uldG9Dtczi1G/Rapport%20d%E2%80%99activit%C3%A9%20de%20l%E2%80%98ElCom%202025.pdf",
    "swiss-26.pdf": "https://www.elcom.admin.ch/dam/fr/sd-web/mGUJrCTdfCde/Weisung%20Eckwerte%20WResV_26_27_Verpflichtung_FR.pdf",
    "swiss-25.pdf": "https://www.elcom.admin.ch/dam/fr/sd-web/f8hGZyOryHHv/Weisung%20Eckwerte%20WResV_25_26_Verpflichtung_FR.pdf",
    "swiss-23-de.html": "https://reports.nant-de-drance.ch/23/de/taetigkeitsbericht",
}
DIGESTS = {
    "swiss-reserve23.pdf": "a926c43b450a4c4474c10495f565fa5967833be08078ebd00487b1deae048791",
    "swiss-nantNote.pdf": "cba18fb25617545ca3e504322d915b559d7fb09ddb88b91d13753b8332c699b9",
    "swiss-annual25.pdf": "74b16f6788c45e02c31873684db81cfdf57ad0161b6234db236530f98e12b53b",
    "swiss-26.pdf": "4f5919f9ac54ea72bdd0b69fb70c1085464b07e0a3920079f763a681e6e1851a",
    "swiss-25.pdf": "43c2bcd1e10aa2d02ba6a7cac4a5a2ab5a3dd197e239d6a62c9eac4fbf568c55",
}


def fetch(*, name: str) -> Path:
    return source(name=name, url=FILES[name], digest=DIGESTS.get(name))


def page(name: str) -> str:
    # Live web pages contain changing headers. Check the original observations.
    body = html.fromstring(fetch(name=name).read_bytes(), parser=html.HTMLParser(encoding="UTF-8"))
    return " ".join(body.text_content().split())


def read_pdf(*, name: str, pages: list[int]) -> str:
    with pymupdf.open(fetch(name=name)) as paper:
        return " ".join(" ".join(paper[i - 1].get_text().split()) for i in pages)


def plant() -> list[dict[str, int | str]]:
    intro = page("swiss-nant.html")
    assert all(x in intro for x in ("900 MW", "20 million kWh", "5 minutes", "25 million m3"))
    assert "available head between these two reservoirs is up to 395 m" in page("swiss-nantHead.html")
    release = read_pdf(name="swiss-nantNote.pdf", pages=[1, 2])
    for term in ("14 years", "1 July 2022", "2 billion Swiss francs"):
        assert term in release
    operation = page("swiss-2025.html")
    assert "52 fois la capacité totale" in operation and "1’046 millions de kWh" in operation
    results = []
    for year in (23, 24, 25):
        key = "swiss-23-de.html" if year == 23 else f"swiss-{year}-rapport-dactivite.html"
        report = page(key)
        figures = [
            int(v.replace("’", "").replace(" ", "")) for v in re.findall(r"(\d(?:[ ’]?\d){2,3}) GWh", report)
        ]
        output, pumped = figures
        if year == 25:
            assert "machines de 61 % en 2025" in report and "attendues de 64 %" in report
        assert 0 < output < pumped
        results.append({"year": 2000 + year, "output": output, "pumped": pumped, "url": FILES[key]})
    assert [(r["output"], r["pumped"]) for r in results] == [(1010, 1222), (974, 1176), (1046, 1284)]
    return results


def winter() -> list[dict[str, object]]:
    first = page("swiss-reserve22.html")
    assert "400 GWh was procured at an average price of EUR 739.97/MWh" in first
    second = read_pdf(name="swiss-reserve23.pdf", pages=[1])
    for term in (
        "83 GWh",
        "66.41 euros/MWh",
        "165 GWh",
        "162.6 euros/MWh",
        "152 GWh",
        "152.14 euros/MWh",
        "138.67 euros/MWh",
    ):
        assert term in second
    third = page("swiss-reserve24.html")
    for term in (
        "63 GWh",
        "53.17 euros/MWh",
        "82 GWh",
        "68.2 euros/MWh",
        "105 GWh",
        "72.28 euros/MWh",
        "250 GWh",
        "66.12 euros/MWh",
    ):
        assert term in third
    fourth = read_pdf(name="swiss-annual25.pdf", pages=[24])
    assert "64,44 euros par MWh" in fourth and "246,53 GWh" in fourth and "15,9 millions" in fourth
    order = read_pdf(name="swiss-25.pdf", pages=[1, 3])
    assert "246.53 GWh" in order and "Edison S.p.A. Milano 1.38686% 3467.16" in order
    assert round(250 - 3467.16 / 1000, 2) == 246.53
    last = read_pdf(name="swiss-26.pdf", pages=[1, 5, 7, 8])
    assert "1er février 2027 au 15 mai 2027" in last and "250 GWh" in last and "8`160 GWh" in last
    assert "3 MW par GWh" in last and "maximum 30 %" in last and "facteur 1,3" in last
    return [
        {"start": 2022, "gwh": 400, "eur": 739.97, "url": FILES["swiss-reserve22.html"]},
        {
            "start": 2023,
            "gwh": 400,
            "eur": 138.67,
            "url": FILES["swiss-reserve23.pdf"],
            "parts": [[165, 162.6], [152, 152.14], [83, 66.41]],
        },
        {
            "start": 2024,
            "gwh": 250,
            "eur": 66.12,
            "url": FILES["swiss-reserve24.html"],
            "parts": [[63, 53.17], [82, 68.2], [105, 72.28]],
        },
        {"start": 2025, "gwh": 246.53, "eur": 64.44, "url": FILES["swiss-annual25.pdf"] + "#page=24"},
        {"start": 2026, "gwh": 250, "eur": None, "url": FILES["swiss-26.pdf"] + "#page=7"},
    ]


def assignments() -> list[dict[str, str | int | float]]:
    # Preserve legal entities. Do not join rights holders to individual assets.
    joint = {
        "Communes d'Orsières2": "Orsières & Liddes",
        "Communes Sembrancher3": "Sembrancher & Orsières",
        "Gemeinde Agarn4": "Agarn, Leuk, Oberems & Turtmann-Unterems",
    }
    rows = []
    with pymupdf.open(fetch(name="swiss-26.pdf")) as decree:
        for index in (1, 2, 3):
            (block,) = [
                " ".join(b[4].split())
                for b in decree[index].get_text("blocks")
                if re.search(r"\d+\.\d+%", b[4])
            ]
            parsed = re.findall(r"(.+?)\s+(\d+\.\d+)%\*?\s+(\d+\.\d+)", block)
            assert len(parsed) == len(re.findall(r"\d+\.\d+%", block))
            for company, share, energy in parsed:
                label = joint.get(company.strip(), company.strip())
                assert not re.search(r"\d", label)
                pct, mwh = float(share), float(energy)
                assert abs(pct * 2500 - mwh) < 0.018
                rows.append({"name": label, "share": pct, "mwh": mwh, "page": index + 1})
    assert len({r["name"] for r in rows}) == len(rows) == 86
    assert sum(r["mwh"] > 0 for r in rows) == 79
    assert isclose(sum(r["mwh"] for r in rows), 250000.02)
    return rows


def main() -> None:
    write(
        path=DEST / "storage-plants.json",
        data={"sources": FILES, "years": plant(), "reserve": winter(), "participants": assignments()},
    )


if __name__ == "__main__":
    main()
