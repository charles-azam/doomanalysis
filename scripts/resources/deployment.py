# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf>=1.26","pycountry>=24.6"]
# ///
"""Read the 2026 IRENA country tables, preserving source flags and published precision."""

import re
from collections import defaultdict
from pathlib import Path

import pycountry
import pymupdf
from sources import DEST, countries, source, write

STATISTICS = (
    "https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2026/Jul/IRENA_DAT_RE_Statistics_2026.pdf"
)
COSTS = (
    "https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2026/Jul/IRENA_TEC_RPGC_in_2025_2026.pdf"
)
PAGES = {
    "hydro": ("Renewable hydropower", 29, 32),
    "pumped": ("Pumped hydro", 35, 36),
    "marine": ("Marine energy", 37, 38),
    "onshore": ("Onshore wind energy", 45, 48),
    "offshore": ("Offshore wind energy", 51, 52),
    "pv": ("Solar photovoltaic", 61, 65),
    "csp": ("Concentrated solar power", 69, 70),
    "geothermal": ("Geothermal energy", 93, 94),
}
REGIONS = {
    "Africa",
    "Asia",
    "C America + Carib",
    "Eurasia",
    "Europe",
    "European Union",
    "Middle East",
    "N America",
    "Oceania",
    "S America",
}
NAMES = {
    "World": "WLD",
    "Amer Samoa": "ASM",
    "Antigua Barb": "ATG",
    "BES Islands": "BES",
    "Bosnia Herzg": "BIH",
    "Br Virgin Is": "VGB",
    "Brunei Darsm": "BRN",
    "Cayman Is": "CYM",
    "Cent Afr Rep": "CAF",
    "China HK SAR": "HKG",
    "Chinese Taipei": "TWN",
    "Congo DR": "COD",
    "Congo Rep": "COG",
    "Cook Is": "COK",
    "Cote d Ivoire": "CIV",
    "Curacao": "CUW",
    "Dominican Rep": "DOM",
    "Eq Guinea": "GNQ",
    "Falklands Malv": "FLK",
    "Fr Guiana": "GUF",
    "Fr Polynesia": "PYF",
    "Guinea Bissau": "GNB",
    "Iran IR": "IRN",
    "Korea DPR": "PRK",
    "Korea Rep": "KOR",
    "Kosovo *": "XKX",
    "Lao PDR": "LAO",
    "Marshall Is": "MHL",
    "Micronesia": "FSM",
    "Moldova Rep": "MDA",
    "New Caledon": "NCL",
    "Palestine": "PSE",
    "Papua N Guin": "PNG",
    "Reunion": "REU",
    "Russian Fed": "RUS",
    "Sao Tome Prn": "STP",
    "Solomon Is": "SLB",
    "South Georgia": "SGS",
    "St Barth": "BLM",
    "St Kitts Nevis": "KNA",
    "St Lucia": "LCA",
    "St Maarten": "SXM",
    "St Martin": "MAF",
    "St Vincent Gren": "VCT",
    "Syrian AR": "SYR",
    "Timor Leste": "TLS",
    "Trinidad Tobago": "TTO",
    "Turks Caicos": "TCA",
    "UK": "GBR",
    "US Virgin Is": "VIR",
    "United Arab Em": "ARE",
    "Tanzania": "TZA",
    "Vietnam": "VNM",
    "Bolivia": "BOL",
    "Venezuela": "VEN",
}

Record = tuple[list[int | None], str, int]
type Area = tuple[float, float, float, str]


def iso(*, name: str) -> str:
    if name in NAMES:
        return NAMES[name]
    return pycountry.countries.lookup(name).alpha_3


def read_page(*, page: pymupdf.Page, label: str, kind: str) -> dict[str, Record]:
    words: list[Area] = [
        (float(span["origin"][0]), float(span["bbox"][2]), float(span["origin"][1]), span["text"].strip())
        for block in page.get_text("dict")["blocks"]
        for line in block.get("lines", [])
        for span in line["spans"]
        if span["text"].strip()
    ]
    n = page.number + 1
    assert page.get_text().startswith(label), (n, label)
    assert ("CAP (MW)" if kind == "mw" else "PROD (GWh)") in " ".join(page.get_text().split()), (n, kind)
    years = {int(t): right for _, right, y, t in words if 109 < y < 125 and re.fullmatch(r"20\d\d", t)}
    latest = 2025 if kind == "mw" else 2024
    assert list(years) == list(range(2016, latest + 1)), (n, years)
    rows: dict[str, Record] = {}
    names = [y for x, _, y, _ in words if 69 < x < 72 and 129 < y < 785]
    unmatched = [
        (x, y, t) for x, _, y, t in words if 129 < y < 785 and not any(abs(yy - y) < 2 for yy in names)
    ]
    assert not unmatched, (n, unmatched[:4])
    for y in names:
        row = sorted((x, r, t) for x, r, yy, t in words if abs(yy - y) < 2)
        name = " ".join(t for x, _, t in row if x < 135 and not re.fullmatch(r"[0-9 ]+", t))
        if name in REGIONS:
            continue
        code = iso(name=name)
        values: list[int | None] = [None] * len(years)
        flags = ["-"] * len(years)
        for x, right, t in row:
            if x < 135 and not re.fullmatch(r"[0-9 ]+", t):
                continue
            if t in "oue":
                field = min(years, key=lambda k: abs(years[k] + 3.3 - x))
                idx = field - 2016
                assert flags[idx] == "q" and abs(years[field] + 3.3 - x) < 3, (n, name, field, x, flags)
                flags[idx] = t
            else:
                field = min(years, key=lambda k: abs(years[k] - right))
                idx = field - 2016
                assert abs(years[field] - right) < 3 and flags[idx] == "-", (n, name, field, t, right, years)
                assert re.fullmatch(r"[0-9 ]+", t), (n, name, t)
                values[idx] = int(t.replace(" ", ""))
                flags[idx] = "q"
        assert code not in rows and any(v is not None for v in values), (name, n)
        rows[code] = (values, "".join(flags), n)
    return rows


def import_statistics(*, file: Path) -> None:
    atlas = countries()
    measurements: dict[str, dict[str, dict[str, Record]]] = {}
    with pymupdf.open(file) as pdf:
        for tech, (label, start, prod) in PAGES.items():
            dataset: dict[str, dict[str, Record]] = defaultdict(dict)
            for kind, initial in (("mw", start), ("gwh", prod)):
                totals: dict[str, Record] = {}
                for page in range(initial, initial + (prod - start)):
                    rows = read_page(page=pdf[page - 1], label=label, kind=kind)
                    assert not set(rows) & set(totals)
                    totals.update(rows)
                # Independent check on column/row alignment with the source's rounded world sums.
                world = totals["WLD"][0]
                for i, shown in enumerate(world):
                    values = [t[0][i] for k, t in totals.items() if k != "WLD" and t[0][i] is not None]
                    assert shown is not None
                    amount = sum(v for v in values if v is not None)
                    assert abs(amount - shown) <= (1 + len(values)) / 2, (tech, kind, i, amount, shown)
                for k, v in totals.items():
                    if k in atlas or k == "WLD":
                        dataset[k][kind] = v
            measurements[tech] = dict(dataset)
            print(
                tech,
                len(dataset) - 1,
                "economies",
                dataset["WLD"]["mw"][0][-1],
                "MW",
                dataset["WLD"]["gwh"][0][-1],
                "GWh",
            )
    write(path=DEST / "deployment.json", data=measurements)


def import_costs(*, file: Path) -> None:
    with pymupdf.open(file) as pdf:
        summary = " ".join(pdf[13].get_text().split())
        assert "Onshore wind Solar PV Offshore wind CSP Hydropower Geothermal Bioenergy" in summary
        assert "33 44 78 115 62 89 86" in summary and "976 667 2 931 2 418 2 079 5 997 3 606" in summary
        assert "36% 16% 41% 22% 43% 85% 78%" in summary
        regional: dict[str, dict[str, list[int]]] = {}
        for tech, pn, table in (("onshore", 56, "2.3"), ("pv", 71, "3.2")):
            text = " ".join(pdf[pn - 1].get_text().split())
            assert "Table " + table in text and "2025 USD/MWh" in text
            # The onshore caption and header disagree on the prior year. Keep only the 2025 triplet.
            data = text.split("2025 USD/MWh")[-1].strip(") ")
            entries = re.findall(r"([a-zA-Z ]+) (?:\d+ ){3}(\d+) (\d+) (\d+)", data)
            assert len(entries) == (11 if tech == "onshore" else 12), entries
            regional[tech] = {area.strip(): [int(lo), int(mean), int(hi)] for area, lo, mean, hi in entries}
    write(path=DEST / "energy-costs.json", data=regional)


if __name__ == "__main__":
    import_statistics(
        file=source(
            name="irena-statistics.pdf",
            url=STATISTICS,
            digest="9950b6c350f583b6523c8c66b23870c1b0421e82eb53b741e2cf03acad691ac3",
        )
    )
    import_costs(
        file=source(
            name="irena-cost.pdf",
            url=COSTS,
            digest="38c8c70b848187c89d64b8817f0ebe831a9587c00257c1cc93195f22833a0eab",
        )
    )
