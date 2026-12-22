# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf"]
# ///
"""Norwegian Directorate of Fisheries NLOD. Kilde: Fiskeridirektoratet.
Salmon and rainbow trout grow-out survey. Do not join anonymous firm costs
to locations from the separate permits register.
"""

import re
from collections import Counter

import pymupdf
from sources import DEST, source, write

SURVEY = "https://www.fiskeridir.no/statistikk-tall-og-analyse/data-og-statistikk-om-akvakultur/statistiske-publikasjon-innen-akvakultur/_/attachment/download/ee5ec524-0d49-4166-ae04-fd54cce0795c%3A0d746ea7e5338de451aa0b52da164689cb541895/rap-lonnsomhet-akvakultur-2025.pdf"
NAMES = {
    "Smoltkostnad": "Juvenile fish",
    "Fôrkostnad": "Feed",
    "Forsikringskostnad": "Insurance",
    "Lønnskostnad": "Wages",
    "Avskrivninger": "Depreciation",
    "Annen driftskostnad": "Other operations",
    "Netto finanskostnad": "Net finance",
    "Produksjonskostnad": "Before slaughter",
    "Slaktekostnad inkl. fraktkostnad": "Slaughter & freight",
    "Sum kostnad": "Total",
}
BANDS = {
    "Mindre enn kr 50": "<50",
    "Mellom kr 50 – 60": "50–60",
    "Mellom kr 60 – 70": "60–70",
    "Høyere enn kr 70": ">70",
}


def value(raw: str) -> float:
    return float(raw.replace(",", "."))


def costs() -> None:
    path = source(
        name="fishdir-cost.pdf",
        url=SURVEY,
        digest="aa093888f17a58cfa274c6c83c3fa2200447c2f675a0cd60697c4d69c18dbeaa",
    )
    with pymupdf.open(path) as doc:
        band_page, annual_page, companies = [" ".join(doc[p - 1].get_text().split()) for p in (22, 45, 58)]
    assert "C.4.2." in band_page and "andel av total slaktet mengde" in band_page
    assert "E.1.6." in annual_page and "pr. kg produsert fisk (rund vekt)" in annual_page
    assert "E.6.1." in companies
    survey: dict[str, list[float]] = {}
    for field, label in (("factor", "Fôrfaktor (økonomisk)"), ("unit", "Fôrpris pr. kg kr")):
        found = re.search(re.escape(label) + r" ((?:\d+,\d\d ){2}\d+,\d\d)", annual_page.split("E.1.6.")[0])
        assert found
        survey[field] = list(map(value, found[1].split()))
    assert survey["factor"] == [1.32, 1.30, 1.31] and survey["unit"] == [19.56, 19.73, 19.33]
    annual = {}
    for k, en in NAMES.items():
        values = re.search(
            re.escape(k) + r" pr\. kg [kK]r ((?:\d+,\d\d ){2}\d+,\d\d)", annual_page.split("E.1.6.")[1]
        )
        assert values
        annual[en] = list(map(value, values[1].split()))
    for i in range(3):
        assert (
            abs(
                sum(v[i] for k, v in annual.items() if k not in ("Before slaughter", "Total"))
                - annual["Total"][i]
            )
            < 0.025
        )
        assert (
            abs(annual["Before slaughter"][i] + annual["Slaughter & freight"][i] - annual["Total"][i]) < 0.005
        )
    entries = {}
    for k, en in BANDS.items():
        values = re.search(re.escape(k) + r" (\d+) (\d+,\d\d) (\d+,\d)", band_page.split("Tabell C.4.2.")[1])
        assert values
        entries[en] = {"firms": int(values[1]), "average": value(values[2]), "harvest": value(values[3])}
    assert abs(sum(r["harvest"] for r in entries.values()) - 100) < 0.15
    # Independent check using each of the anonymised company rows.
    raw = re.findall(r"(?<![\d,])([1-9]\d?)\s([0-9]+,[0-9]{2})(?=\s|$)", companies)
    ranked = {int(i): value(v) for i, v in raw}
    assert sorted(ranked.keys()) == list(range(1, 76))
    ordered = [ranked[i] for i in range(1, 76)]
    assert ordered == sorted(ordered)
    assert not any(n in [50, 60, 70] for n in ordered)
    buckets = Counter(sum(n > t for t in (50, 60, 70)) for n in ordered)
    assert [buckets[i] for i in range(4)] == [r["firms"] for r in entries.values()]
    write(
        path=DEST / "salmon-costs.json",
        data={
            "report": SURVEY,
            "survey": survey,
            "annual": annual,
            "bands": [dict(label=k, **v) for k, v in entries.items()],
            "firms": ordered,
        },
    )


if __name__ == "__main__":
    costs()
