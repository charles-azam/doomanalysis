# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf"]
# ///
"""Check the salmon feed summary against Nofima's corrected technical report.

Aas, Ytrestøyl & Åsgård (2022), FHF 901604, report 2/2022, April correction.
Selected values in figures 3 and 5 are transcribed from the source labels.
The figures use marine ingredient weights, not reconstructed whole-fish mass.
"""

import re

import pymupdf
from sources import DEST, source, write

REPORT = "https://www.fhf.no/prosjekter/prosjektbasen/901604/?filename=sluttrapport+utnyttelse+av+frressurser+i+norsk+oppdrett+av+laks+og+regnbuerret+i+2020&fileurl=https%3A%2F%2Ffhfno.sharepoint.com%2Fsites%2Fpdb%2FPublisertedokumenter%2F344756Korrigert+Rapport+2+2022+Ressurs+2020.pdf.PDF"
DIGEST = "b08d5adaff639395903b868a3da11a07645516bf278400a7c545c0fd999dea1b"
# Figure 3. Compare only meal and oil shares by weight across seven snapshots.
HISTORY = [
    [1990, 65.4, 24],
    [2000, 33.5, 31.1],
    [2010, 24.8, 16.6],
    [2012, 19.5, 11.2],
    [2013, 18.3, 10.9],
    [2016, 14.5, 10.4],
    [2020, 12.1, 10.3],
]
# Figure 5. Tonnes from FAO fishing areas. Exclude farm trimmings and
# unallocated marine ingredients, and keep land ingredient origins separate.
ORIGINS = {
    27: 294550,
    31: 46473,
    34: 23164,
    37: 2382,
    47: 1916,
    48: 8155,
    51: 4465,
    67: 1097,
    77: 19061,
    87: 35742,
}

# Aas, Ytrestøyl & Åsgård (2022), table 2, p. 4. doi:10.1016/j.aqrep.2022.101316
# FAO fishing area → reported ingredient masses (tonnes). Unqualified meal and oil come from whole catches.
# Omitted components remain unreported. The row and column checks below
# reconcile the journal cells with Nofima figure 5 and ingredient totals.
COMPONENTS: dict[int, dict[str, int]] = {
    27: {"meal": 155418, "mealTrim": 65539, "oil": 42707, "oilTrim": 30886},
    31: {"oil": 45557, "oilTrim": 916},
    34: {"meal": 43, "oil": 22198, "oilTrim": 923},
    37: {"oil": 2382},
    47: {"oil": 1916},
    48: {"meal": 8155},
    51: {"oil": 4465},
    67: {"oilTrim": 1097},
    77: {"oil": 19061},
    87: {"meal": 10556, "oil": 24553, "oilTrim": 633},
}


def number(*, raw: str, label: str) -> int:
    match = re.search(re.escape(label) + r" ((?:\d{1,3} )*\d{1,3}) \d+,", raw)
    assert match, label
    return int(match.group(1).replace(" ", ""))


def load() -> dict[str, object]:
    original = source(name="salmon-fhf.pdf", url=REPORT, digest=DIGEST)
    with pymupdf.open(original) as doc:
        text = {i: " ".join(doc[i - 1].get_text().split()) for i in [3, 12, 16, 24, 25, 26, 27, 34, 37]}
        assert "29. april 2022" in text[3] and "901604" in text[3]
        assert "BioMar, Cargill, Mowi Feed og Skretting" in text[12]
        assert "Figur 3" in text[26] and "Figur 5" in text[27]
        assert doc[25].get_images()[0][2:4] == (700, 360)
        assert doc[26].get_images()[0][2:4] == (753, 537)
    table = text[24]
    ingredients = 1_976_709
    assert "Sum 1 976 709 100" in table
    vegetable = sum(
        number(raw=table, label=k) for k in ["Vegetabilsk protein", "Vegetabilske oljer", "Karbohydratkilder"]
    )
    marine = sum(number(raw=table, label=k) for k in ["Marint protein", "Marine oljer 1"])
    remaining = sum(number(raw=table, label=k) for k in ["Andre 2", "Mikroingredienser"])
    assert vegetable + marine + remaining == ingredients
    assert "4 531 tonn olje fra avskjær fra oppdrettsfisk" in table
    meal = number(raw=text[25], label="Fiskemel fra reduksjonsfiske*")
    oil = number(raw=text[25], label="Fiskeolje fra reduksjonsfiske*")
    trim_meal = number(raw=text[25], label="Fiskemel fra avskjær")
    trim_oil = number(raw=text[25], label="Fiskeolje fra avskjær")
    assert meal + oil + trim_meal + trim_oil == marine
    assert "24 % for fiskemel fra reduksjonsfiske" in text[16]
    assert "For fiskeolje ble det brukt 9,3 %" in text[16]
    assert "Globalt brukes ofte 5 %" in text[16]
    output = 1_467_655
    assert "Volum fisk produsert, tonn 1 467 655" in text[34]
    assert "FFDR Fiskemel 0,5" in text[37] and "FFDR Fiskeolje 1,2" in text[37]
    assert round(meal / 0.24 / output, 1) == 0.5 and round(oil / 0.093 / output, 1) == 1.2
    assert marine - sum(ORIGINS.values()) - 4531 == 1772
    assert {zone: sum(items.values()) for zone, items in COMPONENTS.items()} == ORIGINS
    for kind, expected in (("meal", meal), ("oil", oil - 1772),
                           ("mealTrim", trim_meal), ("oilTrim", trim_oil - 4531)):
        assert sum(items.get(kind, 0) for items in COMPONENTS.values()) == expected
    assert "294 550 tonn" in text[27]
    assert "FAO" in text[27]
    # Never reconstruct an observed feed origin from trade or turn imported
    # finished ingredients back into an equivalent mass of unprocessed crops.
    soy = number(raw=text[25], label="Soyaproteinkonsentrat")
    rape = number(raw=text[25], label="Rapsolje")
    wheat = number(raw=text[25], label="Hvetegluten")
    assert soy + rape + wheat < vegetable
    return {
        "report": REPORT,
        "history": HISTORY,
        "origins": ORIGINS,
        "components": COMPONENTS,
        "salmon": output,
        "total": ingredients,
        "plant": vegetable,
        "marine": marine,
        "other": remaining,
        "farm": 4531,
        "soy": soy,
        "rape": rape,
        "wheat": wheat,
        "meal": {"whole": meal, "trim": trim_meal, "yield": 0.24},
        "oil": {"whole": oil, "trim": trim_oil, "yield": 0.093},
    }


if __name__ == "__main__":
    write(path=DEST / "feed-inputs.json", data=load())
