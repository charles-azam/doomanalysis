# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf", "lxml"]
# ///
"""Audit reported Los Pelambres inventory against permit design conditions.

Separate operator JORC ore/resource tonnage and price assumptions from the
environmental application's cumulative tonnes, rates and timing.
"""

import re
from pathlib import Path

import pymupdf
from lxml import html
from sources import DEST, source, write

# Release year, original, SHA256, ore reserves page, resource page and notes.
ANNUALS = {
    2015: (
        "https://www.antofagasta.co.uk/media/3004/antofagasta_annual-report-2015.pdf",
        "7825687fd319197ed7f5d1cfc1e5c9f91301a8652d3c72301c79f436cc48bce0",
        189,
        190,
        194,
    ),
    2017: (
        "https://www.antofagasta.co.uk/media/3388/antofagasta-2017-annual-report-and-financial-statements.pdf",
        "0aadca0b9d60d9a8e179151409fa985b7bd0674a7f49818f0f738cda92878c16",
        199,
        200,
        206,
    ),
    2019: (
        "https://www.antofagasta.co.uk/media/3772/antofagasta-2019-annual-report.pdf",
        "b358a8492bc813f59e4eab287ab2fbc2532c7b44f4df36cd495d7c0bcfc1d50c",
        215,
        216,
        222,
    ),
    2021: (
        "https://www.antofagasta.co.uk/media/4300/antofagasta-annual-report-2021.pdf",
        "e05ed3fbf207d7e5db49ac127149d1088f602460231c0c43c329482cba8c49f5",
        238,
        239,
        245,
    ),
    2023: (
        "https://www.antofagasta.co.uk/media/4665/antofagasta-annual-report-and-financial-statements-2023.pdf",
        "fd3c68b154cd5127b1ac50373f0e9d0a8a85a7894f1d717ee4770235cc8ea946",
        248,
        249,
        256,
    ),
    2025: (
        "https://sr2025.antofagasta.co.uk/downloads/annual-report-2025.pdf",
        "64575fe6c6fd861c84c3272079eba2e80baf52b55d4a5902f8101b6f2111a14d",
        252,
        253,
        260,
    ),
}
EVU = "https://infofirma.sea.gob.cl/DocumentosSEA/MostrarDocumento?docId=2024%2F12%2F18%2Fe386-94ff-495c-b19a-81c3fabb67e4"
STATE = "https://www.sea.gob.cl/noticias/director-ejecutivo-del-sea-destaca-evaluacion-de-proyectos-por-mas-de-3-mil-millones-de"
MAURO = "https://web.pelambres.cl/sustentabilidad/estandar-relaves/tranque-el-mauro"


def text(*, doc: pymupdf.Document, page: int) -> str:
    return " ".join(doc[page - 1].get_text().replace("\x03", " ").split())


def inventory(*, doc: pymupdf.Document, page: int, year: int, reserve: bool) -> list[dict[str, float]]:
    content = text(doc=doc, page=page)
    header, _, body = content.lower().partition("los pelambres (see note (a))")
    assert re.findall("20[12][0-9]", header)[-2:] == [str(year), str(year - 1)]
    assert body
    data = [{}, {}]
    for label in (
        ["proved", "probable", "total"]
        if reserve
        else ["measured", "indicated", "measured + indicated", "inferred", "total"]
    ):
        match = re.search(re.escape(label) + r" ([0-9.,]+) ([0-9.,]+) (0\.\d+) (0\.\d+)", body[:650])
        assert match, (year, label, body[:180])
        for i in [0, 1]:
            key = "tonnes" if label == "total" else ("mi" if "+" in label else label)
            data[i][key] = float(match.group(i + 1).replace(",", ""))
            if label == "total":
                data[i]["cu"] = float(match.group(i + 3))
    for line in data:
        assert 0 < line["cu"] < 1 and line["tonnes"] > 0
        if reserve:
            assert abs(line["proved"] + line["probable"] - line["tonnes"]) < 0.11
        else:
            tolerance = 1.01 if year >= 2023 else 0.11
            assert abs(line["measured"] + line["indicated"] - line["mi"]) < tolerance
            assert abs(line["mi"] + line["inferred"] - line["tonnes"]) < tolerance
    return data


def mine() -> list[dict[str, object]]:
    series = []
    for year, (url, digest, rpage, mpage, npage) in ANNUALS.items():
        path = source(name="pelambres.pdf" if year == 2025 else f"evu-{year}.pdf", url=url, digest=digest)
        with pymupdf.open(path) as doc:
            reserves = inventory(doc=doc, page=rpage, year=year, reserve=True)
            resources = inventory(doc=doc, page=mpage, year=year, reserve=False)
            notes = text(doc=doc, page=npage)
        prices = re.findall(r"copper price of \$(\d+\.\d+)/lb \(([^)]+)\)", notes)
        assert len(prices) == 2
        for group, (current, prior) in zip([reserves, resources], prices, strict=True):
            assert str(year - 1) in prior
            group[0]["price"] = float(current)
            group[1]["price"] = (
                float(current) if "unchanged" in prior else float(re.findall(r"\$(\d+\.\d+)", prior)[0])
            )
        if year == 2025:
            for label in (
                "remaining capacity of the existing tailing dams",
                "mineral resources is 0.30% copper",
                "variable over 0.35% copper",
                "60% owned",
                "Ore Reserves decreased by 66 million tonnes",
            ):
                assert label in notes
        for i in [1, 0]:
            assert resources[i]["price"] > reserves[i]["price"]
            assert resources[i]["mi"] > reserves[i]["tonnes"]
            series.append(
                {
                    "year": year - i,
                    "reserve": reserves[i],
                    "resource": resources[i],
                    "source": url,
                    "orePage": rpage,
                    "resourcePage": mpage,
                    "notePage": npage,
                }
            )
    return series


def official(*, path: Path) -> str:
    doc = html.fromstring(path.read_bytes())
    return " ".join(doc.text_content().split())


def design() -> dict[str, str | int]:
    filing = official(
        path=source(
            name="pelambres-evu.html",
            url=EVU,
            digest="5d0e2e13ae7450ecdae203b4737f29123b22aca881772263b7952906e9ddae87",
        )
    )
    for phrase in [
        "1.200 Mt de reservas adicionales a las 2.100 Mt",
        "Mauro de 1.700 Mt a 2.900 Mt",
        "210.000 toneladas como máximo diario a 205.000 toneladas por día como promedio anual",
        "245.000 toneladas diarias",
        "1.600 l/s",
        "2.000.000.000",
        "durante el año 2051",
        "sin aumentar la producción promedio anual de cobre fino",
    ]:
        assert phrase in filing, phrase
    mao = official(path=source(name="evu-mauro.html", url=MAURO))
    assert "1.700 millones de toneladas de relaves" in mao and "hasta el año 2035" in mao
    state = official(path=source(name="evu-state.html", url=STATE))
    assert (
        "12 de Agosto de 2026" in state
        and "se evalúan 12 proyectos" in state
        and "extensión de vida útil de Minera Los Pelambres" in state
    )
    return {
        "filing": EVU,
        "review": STATE,
        "dam": MAURO,
        "additionalOre": 1200,
        "existingOre": 2100,
        "existingTailings": 1700,
        "extendedTailings": 2900,
        "previousPeak": 210,
        "proposedPeak": 245,
        "proposedMean": 205,
        "maxWater": 1600,
        "investment": 2_000_000_000,
        "existingHorizon": 2035,
        "target": 2051,
    }


if __name__ == "__main__":
    write(path=DEST / "pelambres.json", data={"series": mine(), "project": design()})
