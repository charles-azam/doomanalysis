# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["pypdf==6.5.0", "pillow==12.0.0"]
# ///
"""Verify ILO figure transcriptions and export GenAI occupational exposure shares."""

import argparse
import hashlib
import json
from pathlib import Path
from typing import TypedDict

from PIL import Image
from pypdf import PdfReader

ATLAS = Path(__file__).resolve().parents[2] / "src/data/atlas"
BRIEF = "https://www.ilo.org/sites/default/files/2026-03/Research%20Brief%20GenAI_final0403_0.pdf"
BRIEF_HASH = "7e9f9c7f76f66108613bf03b254a84b86dde110466dd5d5a6190a2b30dda72af"
PAPER = "https://www.ilo.org/sites/default/files/2025-05/WP140_web.pdf"
PAPER_HASH = "9077761c72aabaa3c7ee70999ec5aa46a6afcf943b5fb01baa971f601d363ee9"

# Figure 6 is an embedded raster. Transcribe the printed labels, in order, then
# check both numbers against the independently encoded bar lengths in the PDF.
# Atlas code, employment year, % of employed women, % of employed men.
ROWS = """
SLE 2014 36 16
SYC 2020 33 19
NGA 2023 33 18
BWA 2023 28 16
GHA 2017 28 16
EGY 2022 27 26
SEN 2022 27 15
SWZ 2023 26 19
TUN 2019 26 25
CPV 2009 23 15
STP 2017 22 22
GMB 2023 19 22
AGO 2021 17 12
GNB 2022 15 12
ZMB 2023 14 11
MLI 2022 13 11
RWA 2021 11 9
SDN 2022 11 21
ETH 2021 9 8
BDI 2020 3 5
TZA 2020 0 1

BHS 2019 45 18
BRB 2016 42 23
URY 2023 36 25
HND 2023 36 17
SLV 2023 36 19
COL 2023 36 21
BRA 2023 35 25
CHL 2022 35 24
DOM 2023 34 21
CRI 2023 34 25
SUR 2016 34 20
GUY 2019 34 20
GRD 2020 34 16
MSR 2020 34 18
BLZ 2016 32 17
MEX 2023 32 19
PAN 2023 30 17
ECU 2023 26 17
PER 2023 18 19

LBN 2019 32 29
ARE 2022 30 29
IRQ 2021 18 26

TUV 2022 46 20
PLW 2020 45 17
WLF 2019 43 15
COK 2023 43 16
PHL 2022 42 19
NIU 2022 41 18
MDV 2019 34 31
MHL 2021 32 16
WSM 2022 32 16
MMR 2020 31 17
TON 2023 30 13
KIR 2015 28 15
THA 2023 28 17
NPL 2017 28 25
IDN 2023 28 19
KHM 2019 27 17
LAO 2017 27 15
TLS 2022 27 24
VNM 2023 26 18
NRU 2021 24 8
MNG 2023 24 16
LKA 2022 22 22
TKL 2022 20 8
BTN 2023 19 20
VUT 2020 19 12
BGD 2022 3 29
PAK 2021 2 23
AFG 2021 1 19

BIH 2023 42 19
CHE 2023 41 32
GBR 2023 40 36
BLR 2023 39 14
MKD 2023 38 24
FRA 2023 37 27
CZE 2022 37 21
SRB 2019 34 19
XKX 2022 33 27
KGZ 2022 21 23
TJK 2016 14 19
"""


class Observation(TypedDict):
    year: int
    women: int
    men: int


def figure(*, path: Path, sha256: str, page: int, title: str) -> Image.Image:
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha256:
        raise ValueError(f"{path} changed. Check the original figure and transcriptions.")
    sheet = PdfReader(stream=path).pages[page - 1]
    if title not in " ".join(sheet.extract_text().split()) or len(sheet.images) != 1:
        raise ValueError(f"Check {title}")
    chart = sheet.images[0].image
    if chart is None:
        raise ValueError(f"Missing chart in {path}")
    return chart.convert(mode="RGB")


def extract(*, path: Path) -> dict[str, Observation]:
    chart = figure(path=path, sha256=BRIEF_HASH, page=7, title="Figure 6: Percentage of female and male employment")
    # Each row has a blue bar. Use the first fully blue scan line, above the digits.
    blue = (24, 161, 205)
    purple = (159, 139, 203)
    lines = [y for y in range(50, chart.height) if chart.getpixel((328, y)) == blue and chart.getpixel((328, y - 1)) != blue]
    data: dict[str, Observation] = {}
    for row, y in zip(filter(None, ROWS.splitlines()), lines, strict=True):
        iso, year, women, men = row.split()
        if iso in data or not 2009 <= int(year) <= 2023:
            raise ValueError(f"Check row {row}")
        for start, color, label in [(152, purple, women), (327, blue, men)]:
            # The longest bar is 46%, spanning the full 167-pixel column.
            stop = max((x + 1 for x in range(start, start + 167) if chart.getpixel((x, y)) == color), default=start)
            if round((stop - start) * 46 / 167) != int(label):
                raise ValueError(f"Check {iso} against chart at y={y}, label {label}, width {stop - start}")
        data[iso] = Observation(year=int(year), women=int(women), men=int(men))
    places: set[str] = set(json.loads((ATLAS / "series.json").read_text(encoding="utf-8"))["countries"])
    if len(data) != 82 or data.keys() - places != {"MSR", "WLF", "COK", "NIU", "TKL"}:
        raise ValueError("Check ILO/atlas country crosswalk")
    return {iso: row for iso, row in data.items() if iso in places}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--brief", type=Path, required=True)
    parser.add_argument("--paper", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ATLAS / "ai-work.json")
    args = parser.parse_args()
    figure(path=args.paper, sha256=PAPER_HASH, page=46, title="Figure 20. Global estimates of occupations potentially exposed")
    payload = {
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "retrieved": "2026-12-12",
        "brief": {
            "title": "Gen AI, occupational segregation and gender equality in the world of work",
            "source": "ILO · Fig. 6",
            "published": "2026-03-05",
            "sha256": BRIEF_HASH,
            "url": BRIEF + "#page=7",
        },
        "countries": extract(path=args.brief),
        "world": {
            "title": "Generative AI and Jobs: A Refined Global Index of Occupational Exposure",
            "source": "ILO · Fig. 20",
            "published": "2025-05-20",
            "url": PAPER + "#page=46",
            "sha256": PAPER_HASH,
            # Published total shares, not sums of independently rounded segments.
            "women": 28,
            "men": 21,
            "year": 2025,
        },
    }
    args.output.write_text(json.dumps(payload, indent=2, sort_keys=True, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
