# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""uv run scripts/society/france.py

France. Insee's stock, entry and family tables use different populations.
Preserve the released figures, including independent rounding, and never
subtract nationality from birthplace counts to infer acquisitions.
"""

import hashlib
import html
import json
import re
from typing import TypedDict

from openpyxl import load_workbook

from source import atlas, source, write

INSEE = "https://www.insee.fr/fr/statistiques/"
SHEETS = {
    "frStockAnnualX": (
        "2381755/demo-etran-repart-immig-pays.xlsx", "0890039e033aacc97f1a56217efff75c18629d3ed37d1f6f7f108449b3e627a7",
    ),
    "frCitizensX": (
        "2381750/demo-etran-repart-nat.xlsx", "262d4b160e0ed05d2119510e30e69935b64e3f8e192a2b371a6cff2865cbb52b",
    ),
    "frChildrenX": (
        "4186761/demo-etran-origine-desc-immig.xlsx", "eac4d083bade3919df5d3919cbde55041ebda9227563f4aa4b319977fd7ab66c",
    ),
    "frArrivalsX": (
        "2861345/demo-etran-origine-geo-immig.xlsx", "f239ddeaa13fce4bbfaebb9cd5ac83f599df5cbc2f1b859ec29bb4eff3829d94",
    ),
    "frFertilityX": (
        "6801884/donnees_insee_premiere_n1939.xlsx", "229a268c69117e8dfbf883c070a7956514312b7fd10cb02e54b2cff7df01d9f6",
    ),
}

# Country groups follow Insee's own row order in the two annual series. Rest
# categories have distinct IDs even where the French short labels coincide.
KEYS = """
AFR maghreb DZA ma-tn exMaghreb sahel guinea comoros restAfrica
ASIA middleEastTurkiye TUR middleEast exMiddleEast southeast CHN south restAsia
EUROPE southern PRT es-it otherEU oldEU newerEU nonEU GBR restEurope
AM-OC northAmerica centralAmerica southAmerica oceania all
""".split()
PARENT_ROWS = """
AFR maghreb DZA ma-tn exMaghreb - sahel guinea EUROPE southern PRT es-it otherEU nonEU
ASIA middleEastTurkiye TUR exMiddleEast southeast AM-OC unknown all
""".split()
ENTRIES = {
    "Figure 1": """
        AFR - DZA MAR TUN CIV CMR SEN GIN COG COD COM EUROPE - ITA DEU BEL ESP PRT UKR GBR ROU CHE RUS
        ASIA - CHN TUR AFG IND LBN BGD VNM SYR PAK IRN AM-OC - BRA USA COL MEX CAN VEN HTI ARG PER AUS all
    """.split(),
    "Figure 2": """
        AFR - DZA MAR TUN CIV CMR GIN SEN COG COD COM EUROPE - ITA ESP PRT DEU BEL ROU UKR GBR CHE RUS
        ASIA - CHN TUR AFG IND LBN BGD SYR PAK JPN VNM AM-OC - BRA USA COL HTI CAN MEX VEN ARG AUS PER all
    """.split(),
}
COUNTRY_ORDER = """
DZA MAR TUN CIV COM SEN CMR MLI MDG COG COD GIN MUS EGY BEN TGO CPV GAB AGO SDN
PRT ITA ESP GBR ROU BEL DEU UKR RUS POL SRB CHE MDA ARM NLD ALB BGR GEO BIH GRC
TUR CHN VNM AFG LBN IND LKA SYR KHM PAK BGD LAO IRN PHL THA KOR JPN IRQ IDN KAZ
HTI BRA USA COL SUR CAN MEX PER VEN ARG
""".split()
type Cell = int | float | str | None
type Row = tuple[Cell, ...]


class Stocks(TypedDict, total=False):
    immigrants: list[int]
    foreigners: list[int]
    parents: tuple[int, int]


class Arrival(TypedDict, total=False):
    birth: tuple[int, float]
    nationality: tuple[int, float]
    residentShare: float


def numeric(value: Cell) -> int | float:
    if not isinstance(value, (float, int)):
        raise ValueError(f"Expected a numeric cell, got {value}")
    return value


def sheet(*, name: str, tab: str, start: int, end: int, width: int) -> list[Row]:
    path, sha = SHEETS[name]
    file = source(name=name, url=INSEE + "fichier/" + path, sha=sha)
    with file.open("rb") as stream:
        workbook = load_workbook(filename=stream, data_only=True, read_only=True)
        # Some official worksheets retain the full million-row Excel grid.
        values = list(workbook[tab].iter_rows(min_row=start, max_row=end, max_col=width, values_only=True))
        workbook.close()
        return values


def historical() -> tuple[list[list[float]], list[list[float]], dict[str, float]]:
    # In June 2026 the site's inline data had 2025 figures while the summary
    # workbook's first sheet still had 2024. Pin the displayed tables instead.
    page = source(name="frEssential", url=INSEE + "3633212").read_text()
    tables = re.findall(r"<table\b[^>]*>.*?</table>", page, re.S)

    def cells(i: int) -> list[list[str]]:
        return [
            [
                " ".join(html.unescape(re.sub("<[^>]+>", " ", value)).split())
                for value in re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", row, re.S)
            ]
            for row in re.findall(r"<tr\b[^>]*>.*?</tr>", tables[i], re.S)
        ]

    records = [cells(i) for i in [0, 1, 2, 6, 7, 8, 9]]
    digest = hashlib.sha256(json.dumps(records, ensure_ascii=False).encode()).hexdigest()
    assert digest == "e8fd670efa5575ebc6bfab97448683eee4d3e44acc7c52a128dd45b80ed241f5"
    composition = [[int(v.replace(" ", "")) * 1000, float(p.replace(",", "."))] for _, v, p in records[0][1:]]
    trends = []
    for (date, n, p), (label, m, q) in zip(records[1][1:], records[2][1:], strict=True):
        assert date[:4] == label[:4]
        trends.append([
            int(date[:4]), int(n.replace(" ", "")) * 1000, int(m.replace(" ", "")) * 1000,
            float(p.replace(",", ".")), float(q.replace(",", ".")),
        ])
    shares = [float(p.replace(",", ".")) for table in records[3:] for _, p in table[1:]]
    return composition, trends, dict(zip(COUNTRY_ORDER, shares, strict=True))


def residents() -> dict[str, Stocks]:
    data: dict[str, Stocks] = {key: {} for key in KEYS}
    for name in ("frStockAnnualX", "frCitizensX"):
        rows = sheet(name=name, tab="Figure 1", start=4, end=38, width=21)
        assert [int(str(v)[:4]) for v in rows[0][1:]] == list(range(2006, 2026))
        for key, row in zip(KEYS, rows[1:], strict=True):
            counts = [round(numeric(cell) * 1000) for cell in row[1:]]
            if name == "frStockAnnualX":
                data[key]["immigrants"] = counts
            else:
                data[key]["foreigners"] = counts
    rows = sheet(name="frChildrenX", tab="Données", start=4, end=25, width=4)
    for key, (_, people, _, one) in zip(PARENT_ROWS, rows, strict=True):
        if key == "-":
            assert people is None
            continue
        data.setdefault(key, {})["parents"] = (round(numeric(people) * 1000), round(numeric(one)))
    for k in ("immigrants", "foreigners"):
        for index in range(20):
            gap = sum(data[t][k][index] for t in ("AFR", "ASIA", "EUROPE", "AM-OC")) - data["all"][k][index]
            # The 2022 column alone publishes whole thousands for every continent.
            assert (gap == 1000) if index + 2006 == 2022 else (abs(gap) <= 200)
    return data


def entries(*, shares: dict[str, float]) -> dict[str, Arrival]:
    arrivals: dict[str, Arrival] = {}
    for tab, keys in ENTRIES.items():
        rows = sheet(name="frArrivalsX", tab=tab, start=5, end=53, width=3)
        for code, (_, people, pct) in zip(keys, rows, strict=True):
            if code == "-":
                assert people is None
                continue
            row = arrivals.setdefault(code, {})
            datum = round(numeric(people)), numeric(pct)
            if tab == "Figure 1":
                row["birth"] = datum
            else:
                row["nationality"] = datum
    for code, share in shares.items():
        arrivals.setdefault(code, {})["residentShare"] = share
    assert not set(arrivals) - {"AFR", "EUROPE", "ASIA", "AM-OC", "all"} - {r["id"] for r in atlas()}
    return arrivals


def family() -> dict[str, list[list[float]]]:
    def series(tab: str, n: int, size: int, start: int = 5) -> list[list[float]]:
        rows = sheet(name="frFertilityX", tab=tab, start=start, end=start + n - 1, width=size + 1)
        return [[numeric(cell) for cell in row[1:]] for row in rows]

    timing = series("Figure 5", 76, 2)
    assert timing[36] == [5.1, 0.3] and abs(sum(a + b for a, b in timing) - 100) < 0.3
    return {
        "parents": series("Figure 1", 8, 1), "cohorts": series("Figure 2a", 5, 2),
        "origin": series("Figure 3", 8, 1), "education": series("Figure 4", 3, 3),
        "timing": timing, "distribution": series("Tableau complémentaire 1", 11, 6, 6),
        "arrivalAge": series("Tableau complémentaire 2", 11, 4),
    }


def main() -> None:
    composition, trends, shares = historical()
    origins = residents()
    for index, (_, migrants, citizens, _, _) in enumerate(trends[-20:]):
        assert abs(migrants - origins["all"]["immigrants"][index]) <= 500
        assert abs(citizens - origins["all"]["foreigners"][index]) <= 500
    write(name="france", payload={
        "composition": composition, "history": trends, "origins": origins, "arrivals": entries(shares=shares),
        "family": family(),
    })


if __name__ == "__main__":
    main()
