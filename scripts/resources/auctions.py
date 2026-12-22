# /// script
# requires-python = ">=3.13"
# dependencies = ["lxml", "openpyxl"]
# ///
"""Norway, marine salmon and trout capacity auctions. Kilde: Fiskeridirektoratet.
Prices are for one tonne of maximum allowed standing biomass. Unlike a cost per
kg of fish produced, the permit is not used up on an annual harvest.
"""

import re
from collections import Counter

import openpyxl
from lxml import html
from sources import DEST, source, write

BASE = "https://www.fiskeridir.no/akvakultur/auksjon-av-produksjonskapasitet/"
RECENT = "auksjon-av-nye-tillatelser-til-laks-orret-og-regnbueorret-"
PAGES = {
    "18": "Auksjon-juni-2018",
    "18r": "Auksjon-Lukket-budrunde-september-2018",
    "20": "Auksjon-august-2020",
    "22": "auksjon-2022",
    "23": "restauksjon-tillatelser-2023",
    "24": RECENT + "2024",
    "26": RECENT + "2026",
}
BOOK = (
    BASE
    + PAGES["24"]
    + "/_/attachment/inline/e78597cf-271c-47e6-a4d0-c5dee7e626e5:46a41c6fff5062143dd8e8136b8e72c2b9c582fa/vunnet-kapasitet-fordelt-p%C3%A5-klokke-og-exitbud.xlsx"
)
Series = list[list[list[str]]]
Bids = Counter[tuple[int, int]]


def num(s: str) -> int:
    return int(s.replace(" ", ""))


def area(s: str) -> int:
    found = re.match(r"(\d+)", s)
    assert found and 1 <= int(found[1]) <= 13, s
    return int(found[1])


def tables(*, key: str) -> Series:
    # Live web pages. Validate the numeric fields against the sale totals
    # instead of pinning changing navigation or generated HTML identifiers.
    page = source(name="auc-" + key + ".html", url=BASE + PAGES[key])
    doc = html.parse(str(page), parser=html.HTMLParser(encoding="utf-8"))
    body = " ".join(" ".join(doc.xpath("//main//p//text()")).split())
    if key == "24":
        assert "170 000 kroner per tonn i alle produksjonsområder" in body
        assert "alt ble solgt" in body
    if key == "26":
        assert "grønne produksjonsområdene 1, 12 og 13" in body
    return [
        [[" ".join(" ".join(d.itertext()).split()) for d in e.xpath("th|td")] for e in el.xpath(".//tr")]
        for el in doc.xpath("//main//table")
    ]


def parsed(
    *,
    key: str,
    areas: list[dict],
    expected: tuple[int, int, int | None],
    bids: Bids | None = None,
    paid: int | None = None,
) -> dict:
    offered, sold, total = expected
    if paid is None and all("paid" in r for r in areas):
        paid = sum(r["paid"] for r in areas)
    assert paid == total, (key, paid, total)
    assert len({r["area"] for r in areas}) == len(areas)
    assert sum(r["offered"] for r in areas) == offered
    assert sum(r["sold"] for r in areas) == sold
    for r in areas:
        assert 0 <= r["sold"] <= r["offered"]
        if "paid" in r:
            assert r["paid"] >= r["sold"] * r.get("floor", 0)
        if bids:
            matched = [(p, qty) for (a, p), qty in bids.items() if a == r["area"]]
            assert sum(q for _, q in matched) == r["sold"]
            assert sum(p * q for p, q in matched) == r["paid"]
    result = {"key": "20" + key, "url": BASE + PAGES[key], "areas": areas}
    if paid is not None:
        result["paid"] = paid
    if bids:
        assert sum(bids.values()) == sold
        result["bids"] = [{"area": a, "price": p, "tonnes": q} for (a, p), q in sorted(bids.items())]
    return result


def first() -> tuple[dict, dict]:
    sale, offer = tables(key="18")
    by_area = {
        area(r[0]): {"area": area(r[0]), "offered": num(r[1]), "sold": 0, "paid": 0} for r in offer[1:-1]
    }
    bids = Bids()
    zone = 0
    for row in sale[1:]:
        if len(row) == 4 and row[0]:
            zone = area(row[0])
        assert zone in by_area
        qty, price = map(num, row[-2:])
        by_area[zone]["sold"] += qty
        by_area[zone]["paid"] += qty * price
        bids[zone, price] += qty
    june = parsed(key="18", areas=list(by_area.values()), expected=(15359, 14945, 2915343000), bids=bids)
    lots, leftovers = tables(key="18r")
    rem = {
        z: {"area": z, "offered": 0, "sold": 0, "paid": 0}
        for z, v in by_area.items()
        if v["offered"] > v["sold"]
    }
    # The names and money have opposite positions to their column headings
    # in the HTML. Require a firm or a dash then a payment or a dash.
    unsold = 0
    for lot, row in zip(lots[1:], leftovers[1:], strict=True):
        assert lot == row[:3] and len(row) == 5
        a, qty = area(row[1]), num(row[2])
        rem[a]["offered"] += qty
        if row[-1] == "-":
            assert row[-2] == "-"
            unsold += qty
        else:
            assert not row[-2].replace(" ", "").isdigit()
            rem[a]["sold"] += qty
            rem[a]["paid"] += num(row[-1])
    assert unsold == 51
    assert all(r["offered"] == by_area[a]["offered"] - by_area[a]["sold"] for a, r in rem.items())
    sep = parsed(key="18r", areas=list(rem.values()), expected=(414, 363, 81385035))
    return june, sep


def buyer_totals(*, rows: list[list[str]], sold: int, paid: int) -> None:
    assert sum(num(r[1]) for r in rows) == sold
    assert sum(num(r[2]) for r in rows) == paid


def august() -> dict:
    offer, sale, buyers = tables(key="20")
    buyer_totals(rows=buyers[1:-1], sold=27189, paid=5975046552)
    assert num(buyers[-1][-1]) == 5975046552
    # Paid per area in rounded millions does not match the printed total,
    # and Ryfylke's amount is below the stated minimum. Quarantine regional
    # payments instead of silently turning NOK 95 million into NOK 395m.
    assert sum(num(r[-1]) for r in sale[1:-1]) == 5675 and num(sale[-1][-1]) == 5975
    rows = []
    for r, v in zip(offer[1:-1], sale[1:-1], strict=True):
        assert area(r[0]) == area(v[0]) and num(r[1]) == num(v[1])
        if area(r[0]) == 2:
            assert num(v[-1]) == 95 and num(r[2]) * num(r[1]) > 95000000
        rows.append({"area": area(r[0]), "offered": num(r[1]), "sold": num(v[1]), "floor": num(r[2])})
    return parsed(key="20", areas=rows, paid=5975046552, expected=(27189, 27189, 5975046552))


def autumn() -> tuple[dict, dict]:
    buyers, sale, offer = tables(key="22")
    buyer_totals(rows=buyers[1:], sold=24644, paid=3799061618)
    rows = []
    rem = {}
    for r, v in zip(offer[1:-1], sale[1:-1], strict=True):
        z = area(r[0])
        assert z == area(v[0])
        assert num(r[2]) == num(v[1]) + num(v[3])
        rows.append(
            {"area": z, "offered": num(r[2]), "sold": num(v[1]), "paid": num(v[2]), "floor": num(r[1])}
        )
        if num(v[3]):
            rem[z] = num(v[3])
    original = parsed(key="22", areas=rows, expected=(32887, 24644, 3799061618))
    *zones, inventory = tables(key="23")
    rows = []
    bids = Bids()
    for zone, r in zip(zones, inventory[1:-1], strict=True):
        z = area(r[0])
        assert rem[z] == num(r[1])
        paid = 0
        for _, q, v in zone[1:]:
            price, tail = divmod(num(v), num(q))
            assert not tail
            bids[z, price] += num(q)
            paid += num(v)
        rows.append({"area": z, "offered": num(r[1]), "sold": num(r[1]), "paid": paid, "floor": num(r[2])})
    assert len(rows) == len(rem)
    resale = parsed(key="23", areas=rows, expected=(8243, 8243, 1513857234), bids=bids)
    return original, resale


def june() -> dict:
    buyers, sale = tables(key="24")
    buyer_totals(rows=buyers[1:-1], sold=17330, paid=5288602600)
    rows = [
        {"area": area(r[0]), "sold": num(r[1]), "offered": num(r[1]), "paid": num(r[2]), "floor": 170000}
        for r in sale[1:]
    ]
    path = source(
        name="auc-24.xlsx",
        url=BOOK,
        digest="8dbd259381b4e42d8674d308af60e6fbcc835c3c7ec06ad297b85681c001c3ad",
    )
    book = openpyxl.load_workbook(path, data_only=True)
    clock = list(book["Klokkebud"].values)
    final = {area(line[0]): line[1] for line in clock[20:]}
    zones = [area(s) for s in clock[0][1:-1]]
    bids = Bids()
    volumes = Counter()
    payments = Counter()
    for firm, *qty, total in clock[1:17]:
        name = firm.lower()
        assert sum(q or 0 for q in qty) == total
        for a, q in zip(zones, qty, strict=True):
            if q:
                p = final[a]
                bids[a, p] += q
                volumes[name] += q
                payments[name] += p * q
    assert sum(bids.values()) == 16112
    for firm, a, q, p in list(book["Exit bud"].values)[1:]:
        if firm:
            assert 170000 <= p <= final[a]
            bids[a, p] += q
            volumes[firm.lower()] += q
            payments[firm.lower()] += p * q
    for name, q, v in buyers[1:-1]:
        assert volumes[name.lower()] == num(q) and payments[name.lower()] == num(v)
    return parsed(key="24", areas=rows, expected=(17330, 17330, 5288602600), bids=bids)


def recent() -> dict:
    sales, offer = tables(key="26")
    awards = Counter()
    for name, place, q in sales[1:]:
        assert name == "Mowi Seawater Norway AS"
        awards[area(place)] += num(q)
    assert awards == {1: 780, 12: 780}
    rows = [
        {"area": area(r[0]), "offered": num(r[1]), "sold": awards[area(r[0])], "floor": num(r[2])}
        for r in offer[1:]
    ]
    assert {r["floor"] for r in rows} == {270000}
    return parsed(key="26", areas=rows, expected=(7755, 1560, None))


if __name__ == "__main__":
    rounds = [*first(), august(), *autumn(), june(), recent()]
    write(path=DEST / "salmon-auctions.json", data={"rounds": rounds, "book": BOOK})
