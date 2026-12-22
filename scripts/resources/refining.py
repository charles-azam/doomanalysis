# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf==2.3"]
# ///
"""IEA, Global Critical Minerals Outlook 2026. CC BY 4.0.

Read the chart downloads directly from the two IEA pages. The publisher's
navigation changes frequently. Pin the original chart data instead of using
a digest of the navigation or analytics HTML. Check the report separately.
"""

import csv
import hashlib
import json
from html.parser import HTMLParser
from io import StringIO

import pymupdf
from sources import DEST, countries, source, write

CHARTS = "https://www.iea.org/data-and-statistics/charts/"
SHARES = (
    CHARTS + "share-of-refined-material-production-by-country-with-the-top-producer-s-share-2023-versus-2025"
)
MARKET = CHARTS + "market-size-and-top-refining-country-share-for-select-minerals-2025"
PDF = "https://www.iea.org/files/19c60aa0-ee07-4a20-a138-33c967ac5008/GlobalCriticalMineralsOutlook2026.pdf"
DIGEST = "722c7333e2100b2404f9fb9b25f693ec1670a6cbd54961a0ee45541cecc43db0"
HEADERS = {
    "Indonesia": "IDN",
    "China": "CHN",
    "Europe": "Europe",
    "United States": "USA",
    "Australia": "AUS",
    "Chile": "CHL",
    "Japan": "JPN",
    "India": "IND",
    "DRC": "COD",
    "Argentina": "ARG",
    "Rest of world": "Others",
}
MATERIALS = ("Copper", "Lithium", "Nickel", "Cobalt", "Graphite", "Manganese", "Rare earths")


class Chart(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.matches: list[dict[str, str]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        entry = {k: v for k, v in attrs if v is not None}
        if "refin" in entry.get("data-chart-identifier", ""):
            self.matches.append(entry)


def payload(*, file: str, url: str, field: str, digest: str) -> str:
    parser = Chart()
    parser.feed(source(name=file, url=url).read_text(encoding="utf-8"))
    parser.close()
    (entry,) = parser.matches
    assert entry["data-chart-credit"] == "IEA. Licence: CC BY 4.0"
    raw = entry["data-chart-" + field]
    if hashlib.sha256(raw.encode()).hexdigest() != digest:
        raise ValueError(f"{file} chart changed. Review values, concentration and product definitions.")
    return raw


def markets() -> dict[str, tuple[int, float]]:
    raw = payload(
        file="iea-mineral-markets.html",
        url=MARKET,
        field="chartoptions",
        digest="c78ff56d3a3a9cceaffb4559a5fd67c9e9492168791fd3c7279d23c31920bd1e",
    )
    spec = json.loads(raw.replace(r"\"", '"'))
    assert spec["yAxis"]["title"]["text"] == "billion USD"
    assert spec["xAxis"]["title"]["text"] == "Top 1 refining country share"
    matched = {}
    for series in spec["series"]:
        for row in series["data"]:
            name = row["name"]
            if name in MATERIALS:
                assert name not in matched and row["y"] > 0
                matched[name] = (row["x"], row["y"])
    assert set(matched) == set(MATERIALS) - {"Graphite", "Manganese"}
    return matched


def report() -> tuple[list[int], list[int]]:
    """Read bar and marker positions for QA only. The site uses the online source."""
    with pymupdf.open(source(name="iea-minerals.pdf", url=PDF, digest=DIGEST)) as doc:
        page = doc[30]
        assertions = {
            30: ["Manganese refers to manganese sulphate", "Indonesia for nickel and China for all others"],
            31: ["battery-grade graphite", "magnet rare earths", "DRC = Democratic Republic of the Congo"],
            32: ["mined natural graphite"],
            199: ["Market size and top refining country share", "magnet rare earths only"],
        }
        for number, fragments in assertions.items():
            text = " ".join(doc[number - 1].get_text().split())
            assert all(f in text for f in fragments)
        # PDF p.31 has one segment per named producer and a residual.
        # The largest segment in each stack is a country, larger than the residual.
        stack: dict[int, list[float]] = {}
        dots: dict[int, float] = {}
        for draw in page.get_drawings():
            bounds = draw["rect"]
            if draw["fill"] is None or bounds.y0 < 160 or bounds.y1 > 450 or bounds.x1 > 630:
                continue
            for item in draw["items"]:
                if item[0] == "re":
                    box = item[1]
                    x = round((box.x0 + box.x1) / 2)
                    stack.setdefault(x, []).append(box.height)
            if len(draw["items"]) == 4 and all(item[0] == "c" for item in draw["items"]):
                center = (bounds.y0 + bounds.y1) / 2
                dots[round((bounds.x0 + bounds.x1) / 2)] = center
        assert len(stack) == len(dots) == len(MATERIALS)
        assert all(abs(sum(col) - 276.12) < 0.2 for col in stack.values())
        assert all(abs(a - b) <= 1 for a, b in zip(sorted(stack), sorted(dots), strict=True))
        before = [round((448.21 - dots[x]) * 100 / 276.12) for x in sorted(dots)]
        now = [round(max(stack[x]) * 100 / sum(stack[x])) for x in sorted(stack)]
        return before, now


def main() -> None:
    raw = payload(
        file="iea-refining.html",
        url=SHARES,
        field="csv",
        digest="1481e4d8d3825ea1990d7815d5086f5f67862355b37fd1981fcd37f81d3ed642",
    )
    titles, *values = csv.reader(StringIO(raw), delimiter=";")
    assert titles == ["", *HEADERS, "Top producer's share (2023)"]
    assert tuple(row[0] for row in values) == MATERIALS
    assert set(HEADERS.values()) - {"Europe", "Others"} <= set(countries())
    sizes = markets()
    prior, report_shares = report()
    result = []
    differences = {}
    for row, previous, pdf in zip(values, prior, report_shares, strict=True):
        name = row[0]
        shares = {
            code: int(value)
            for code, value in zip(HEADERS.values(), row[1:-1], strict=True)
            if int(value) > 0
        }
        # Zeroes can denote countries grouped into the 'Rest of world'
        # segment. No percentages are rescaled, imputed or allocated.
        assert 97 <= sum(shares.values()) <= 101
        assert int(row[-1]) == previous
        leader = max(shares, key=shares.__getitem__)
        assert leader == ("IDN" if name == "Nickel" else "CHN")
        if pdf != shares[leader]:
            differences[name] = (pdf, shares[leader])
        entry: dict[str, object] = {
            "key": name.lower().replace(" ", "-"),
            "prior": int(row[-1]),
            "shares": shares,
        }
        if name in sizes:
            confirmed, usd = sizes[name]
            assert confirmed == shares[leader]
            entry["billionUSD"] = usd
        result.append(entry)
    assert differences == {"Copper": (50, 47)}, differences
    write(
        path=DEST / "refining.json",
        data={"source": {"shares": SHARES, "market": MARKET, "report": PDF}, "series": result},
    )
    print(
        f"{len(result)} refining series, {len(sizes)} checked against market data, PDF discrepancies {differences}"
    )


if __name__ == "__main__":
    main()
