# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy","pypdf"]
# ///
"""Rentschler, Salhab & Jafino (2022), Supplementary Table 1, CC BY 4.0.
Extract only the authors' direct flood exposure. No microdata, income or scenarios.
"""

import re

from pypdf import PdfReader
from source import fetch, places, publish

SUPPLEMENT = "https://static-content.springer.com/esm/art%3A10.1038%2Fs41467-022-30727-4/MediaObjects/41467_2022_30727_MOESM1_ESM.pdf"
ALIAS = {
    "Brunei Darussalam": "BRN",
    "Cabo Verde": "CPV",
    "Congo Republic": "COG",
    "Cote d'Ivoire": "CIV",
    "Czech Republic": "CZE",
    "Faeroe Islands": "FRO",
    "Kyrgyz Republic": "KGZ",
    "Macedonia": "MKD",
    "St. Lucia": "LCA",
}


def convert() -> None:
    lookup = {name: iso for iso, _, name in places()}
    series: dict[str, tuple[int, int, str, int, int, float]] = {}
    pattern = re.compile(
        r"(\d+) (.+?) ([0-9,]+) ([0-9,]+) ([0-9.]+)(?: [0-9,]+ [0-9.]+){3}\b"
    )
    pdf = PdfReader(stream=fetch(name="flood188.pdf", url=SUPPLEMENT))
    for page_index, page in enumerate(pdf.pages[2:], start=3):
        data = page.extract_text()
        body = (
            data[data.index("1 Afghanistan") :]
            if page_index == 3
            else data.strip()[len(str(page_index)) :]
        )
        for ordinal, label, pop, exposed, pct in pattern.findall(
            re.sub(r"\s+", " ", body).strip()
        ):
            k = ALIAS.get(label) or lookup[label]
            assert (
                k in lookup.values()
                and k not in series
                and int(ordinal) == len(series) + 1
            )
            base = int(pop.replace(",", ""))
            amount = int(exposed.replace(",", ""))
            # Authors rounded both counts to thousands; the published percent comes from finer data.
            assert 0 <= amount <= base and 0 <= float(pct) <= 100
            if base:
                assert (
                    (amount - 0.5) * 100 / (base + 0.5) - 0.05
                    <= float(pct)
                    <= (amount + 0.5) * 100 / (base - 0.5) + 0.05
                )
            else:
                assert k == "MCO" and amount == 0 and float(pct) == 0
            series[k] = (page_index, int(ordinal), label, base, amount, float(pct))
    assert len(series) == 188 and sum(v[4] for v in series.values()) == 1809144
    publish(path="exposure/flood.json", data=series)
    print(
        len(series),
        "places and",
        sum(v[3] for v in series.values()),
        "thousand people in full sample",
    )


if __name__ == "__main__":
    convert()
