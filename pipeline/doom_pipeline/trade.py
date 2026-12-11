"""Aggregate the pinned CEPII BACI release into an annual HS2 panel.

The source is already reconciled by CEPII. Each bilateral row contributes once
to exporter and importer totals. These are two views of the same merchandise.
"""

import argparse
import csv
import hashlib
import io
import json
import math
import shutil
import urllib.request
from collections import defaultdict
from collections.abc import Iterable
from pathlib import Path
from typing import TypedDict
from zipfile import ZipFile

YEAR = 2024
VERSION = "202601"
ARCHIVE = f"BACI_HS22_V{VERSION}.zip"
SHA256 = "376f9b4cda53710a580f347b9bae69c5fb16911d0ae19b50896c109bd5dfb1f7"
DOWNLOAD = f"https://www.cepii.fr/DATA_DOWNLOAD/baci/data/{ARCHIVE}"
SOURCE = "https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37"
LICENSE_URL = "https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf"

# Abbreviated navigation labels keyed to the United Nations HS 2022 hierarchy.
# https://comtradeapi.un.org/files/v1/app/reference/H6.json
CHAPTERS = {
    "01": "Live animals",
    "02": "Meat and edible offal",
    "03": "Fish and other aquatic animals",
    "04": "Dairy, eggs, honey and other animal foods",
    "05": "Other animal products",
    "06": "Live plants, bulbs and flowers",
    "07": "Vegetables, edible roots and tubers",
    "08": "Fruit and nuts",
    "09": "Coffee, tea, maté and spices",
    "10": "Cereals",
    "11": "Milled grains, malt and starches",
    "12": "Oilseeds, other seeds, industrial plants and fodder",
    "13": "Plant gums, resins and extracts",
    "14": "Plaiting materials and other plant products",
    "15": "Fats, oils and waxes",
    "16": "Prepared meat, fish and insects",
    "17": "Sugars and confectionery",
    "18": "Cocoa and cocoa products",
    "19": "Prepared grains, dairy foods and baked goods",
    "20": "Prepared vegetables, fruit and nuts",
    "21": "Other food preparations",
    "22": "Beverages, spirits and vinegar",
    "23": "Food industry residues and animal feed",
    "24": "Tobacco and nicotine products",
    "25": "Salt, sulphur, stone, lime and cement",
    "26": "Ores, slag and ash",
    "27": "Mineral fuels, oils, waxes and electricity",
    "28": "Inorganic chemicals and metal compounds",
    "29": "Organic chemicals",
    "30": "Pharmaceuticals",
    "31": "Fertilisers",
    "32": "Dyes, pigments, paints and inks",
    "33": "Essential oils, perfumes and cosmetics",
    "34": "Soaps, cleaning agents, lubricants and waxes",
    "35": "Proteins, modified starches, glues and enzymes",
    "36": "Explosives, pyrotechnics and matches",
    "37": "Photographic and film goods",
    "38": "Other chemical products",
    "39": "Plastics and plastic goods",
    "40": "Rubber and rubber goods",
    "41": "Hides, skins and leather",
    "42": "Leather goods, bags and luggage",
    "43": "Furs and imitation fur",
    "44": "Wood, wood products and charcoal",
    "45": "Cork and cork goods",
    "46": "Basketry and woven plant goods",
    "47": "Pulp and recovered paper",
    "48": "Paper, paperboard and paper goods",
    "49": "Books and printed matter",
    "50": "Silk",
    "51": "Wool and animal hair",
    "52": "Cotton",
    "53": "Other plant fibres and paper yarn",
    "54": "Man-made filaments",
    "55": "Man-made staple fibres",
    "56": "Felt, nonwovens, special yarns and ropes",
    "57": "Carpets and textile floor coverings",
    "58": "Special fabrics, lace and embroidery",
    "59": "Coated and industrial textiles",
    "60": "Knitted or crocheted fabrics",
    "61": "Knitted or crocheted clothing",
    "62": "Other clothing",
    "63": "Other textile goods and used clothes",
    "64": "Footwear",
    "65": "Headgear",
    "66": "Umbrellas and walking sticks",
    "67": "Feathers, artificial flowers and hair goods",
    "68": "Articles of stone, plaster and cement",
    "69": "Ceramics",
    "70": "Glass and glassware",
    "71": "Precious metals, gems, jewellery and coins",
    "72": "Iron and steel",
    "73": "Iron and steel articles",
    "74": "Copper and copper goods",
    "75": "Nickel and nickel goods",
    "76": "Aluminium and aluminium goods",
    "78": "Lead and lead goods",
    "79": "Zinc and zinc goods",
    "80": "Tin and tin goods",
    "81": "Other base metals and cermets",
    "82": "Metal tools and cutlery",
    "83": "Other base metal articles",
    "84": "Machinery, computers and mechanical appliances",
    "85": "Electrical equipment and electronics",
    "86": "Rail and signalling equipment",
    "87": "Road vehicles and parts",
    "88": "Aircraft, spacecraft and parts",
    "89": "Ships, boats and floating structures",
    "90": "Optical, measuring and medical instruments",
    "91": "Clocks and watches",
    "92": "Musical instruments",
    "93": "Arms and ammunition",
    "94": "Furniture, bedding, lighting and prefab buildings",
    "95": "Toys, games and sports goods",
    "96": "Other manufactured articles",
    "97": "Art, collectibles and antiques",
    "99": "Unspecified goods",
}


# Selected subsets of chapters. They may only be added to one another,
# never to their parent chapters or to the complete merchandise total.
ESSENTIALS = {
    "0207": "Poultry meat and edible offal",
    "0402": "Concentrated or sweetened milk and cream",
    "1001": "Wheat and meslin",
    "1002": "Rye",
    "1003": "Barley",
    "1005": "Maize",
    "1006": "Rice",
    "1101": "Wheat or meslin flour",
    "1201": "Soya beans",
    "1205": "Rapeseed",
    "1206": "Sunflower seeds",
    "1507": "Soya-bean oil",
    "1511": "Palm oil",
    "1512": "Sunflower, safflower and cottonseed oils",
    "1701": "Solid cane or beet sugar and pure sucrose",
    "2304": "Soya-bean oilcake and other residues",
    "2510": "Natural calcium phosphates and phosphatic chalk",
    "2523": "Hydraulic cement and clinker",
    "2601": "Iron ores and concentrates",
    "2603": "Copper ores and concentrates",
    "2606": "Aluminium ores and concentrates",
    "2701": "Coal and coal briquettes",
    "2709": "Crude petroleum and bituminous mineral oils",
    "2710": "Non-crude petroleum oils, preparations and waste oils",
    "2711": "Petroleum gases and other gaseous hydrocarbons",
    "2716": "Electricity",
    "3004": "Medicines in measured doses or retail packs",
    "3102": "Nitrogenous fertilisers",
    "3103": "Phosphatic fertilisers",
    "3104": "Potassic fertilisers",
    "3105": "Compound, other and small-pack fertilisers",
    "7403": "Unwrought refined copper and copper alloys",
    "7601": "Unwrought aluminium",
    "8471": "Computers and other data processing equipment",
    "8507": "Rechargeable batteries",
    "8541": "Semiconductor devices, solar cells and LEDs",
    "8542": "Integrated circuits",
    "8703": "Cars and other passenger vehicles",
}

type Bilateral = dict[tuple[str, str, str], int]
type Partners = list[tuple[str, int]]
type Groups = dict[str, dict[str, int]]


class Side(TypedDict):
    total: int
    partners: Partners
    products: list[tuple[str, int, str, int]]


class Country(TypedDict):
    imports: Side
    exports: Side


def archive_path(*, cache: Path) -> Path:
    cache.mkdir(parents=True, exist_ok=True)
    target = cache / ARCHIVE
    if not target.is_file():
        temp = target.with_suffix(".part")
        with urllib.request.urlopen(DOWNLOAD, timeout=180) as response, temp.open("wb") as stream:
            shutil.copyfileobj(response, stream)
    else:
        temp = target
    with temp.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != SHA256:
            raise ValueError(f"{temp} differs from the reviewed BACI release")
    if target != temp:
        temp.replace(target)
    return target


def aggregate(
    *, rows: Iterable[list[str]], codes: dict[str, tuple[str, str]], products: set[str]
) -> tuple[Bilateral, Bilateral, dict[str, str], int]:
    bilateral: Bilateral = defaultdict(int)
    selected: Bilateral = defaultdict(int)
    names: dict[str, str] = {}
    count = 0
    year = str(YEAR)
    for date, supplier, buyer, product, value, _quantity in rows:
        if date != year or product not in products or product[:2] not in CHAPTERS:
            raise ValueError(f"Unknown date or product {date} {product}")
        a, b = codes[supplier][0], codes[buyer][0]
        if a == b:
            raise ValueError(f"Domestic trade row {supplier}, {buyer}")
        # BACI units are thousands of USD. Some rows carry floating point noise.
        amount = float(value) * 1000
        usd = round(amount)
        if usd <= 0 or not math.isclose(usd, amount, rel_tol=0, abs_tol=0.0001):
            raise ValueError(f"Invalid or fractional dollar amount {value}")
        names[a] = codes[supplier][1]
        names[b] = codes[buyer][1]
        bilateral[a, b, product[:2]] += usd
        if product[:4] in ESSENTIALS:
            selected[a, b, product[:4]] += usd
        count += 1
    if count == 0:
        raise ValueError("Empty BACI data")
    return bilateral, selected, names, count


def load(*, archive: Path) -> tuple[Bilateral, Bilateral, dict[str, str], int]:
    with ZipFile(archive) as source:
        codes: dict[str, tuple[str, str]] = {}
        with io.TextIOWrapper(source.open(f"country_codes_V{VERSION}.csv"), encoding="utf-8-sig") as file:
            for country in csv.DictReader(file):
                # The four accented names in v202601 were encoded twice.
                name = country["country_name"].encode("latin1").decode("utf-8")
                codes[country["country_code"]] = country["country_iso3"], name
        with io.TextIOWrapper(source.open(f"product_codes_HS22_V{VERSION}.csv"), encoding="utf-8-sig") as file:
            products = {row["code"] for row in csv.DictReader(file)}
        with io.TextIOWrapper(source.open(f"BACI_HS22_Y{YEAR}_V{VERSION}.csv"), encoding="ascii") as file:
            reader = csv.reader(file)
            if next(reader) != ["t", "i", "j", "k", "v", "q"]:
                raise ValueError("BACI columns have changed")
            return aggregate(rows=reader, codes=codes, products=products)


def rank(*, values: dict[str, int]) -> Partners:
    return sorted(values.items(), key=lambda row: (-row[1], row[0]))


def summarize(*, groups: Groups) -> tuple[Side, dict[str, Partners]]:
    totals: dict[str, int] = defaultdict(int)
    details: dict[str, Partners] = {}
    side = Side(total=0, products=[], partners=[])
    for chapter, partners in sorted(groups.items()):
        for iso, usd in partners.items():
            totals[iso] += usd
        details[chapter] = rank(values=partners)
        leader, value = details[chapter][0]
        side["products"].append((chapter, sum(partners.values()), leader, value))
    side["products"].sort(key=lambda row: (-row[1], row[0]))
    side["partners"] = rank(values=totals)
    side["total"] = sum(totals.values())
    return side, details


def save(*, path: Path, data: object) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n", encoding="utf-8")


def panel(*, bilateral: Bilateral, names: dict[str, str], labels: dict[str, str]) -> tuple[
    dict[str, Country], dict[str, dict[str, dict[str, Partners]]], dict[str, str], int
]:
    imports: dict[str, Groups] = defaultdict(lambda: defaultdict(dict))
    exports: dict[str, Groups] = defaultdict(lambda: defaultdict(dict))
    for (a, b, chapter), usd in bilateral.items():
        exports[a][chapter][b] = usd
        imports[b][chapter][a] = usd
    details: dict[str, dict[str, dict[str, Partners]]] = {}
    countries: dict[str, Country] = {}
    for iso in sorted(names):
        incoming, suppliers = summarize(groups=imports[iso])
        outgoing, customers = summarize(groups=exports[iso])
        countries[iso] = Country(imports=incoming, exports=outgoing)
        details[iso] = {"imports": suppliers, "exports": customers}
    total = sum(bilateral.values())
    if sum(c["imports"]["total"] for c in countries.values()) != total or sum(
        c["exports"]["total"] for c in countries.values()
    ) != total:
        raise ValueError("World flow totals do not reconcile")
    return countries, details, {k: labels[k] for _, _, k in bilateral}, total


def publish(*, bilateral: Bilateral, selected: Bilateral, names: dict[str, str], count: int, output: Path) -> None:
    countries, details, products, total = panel(bilateral=bilateral, names=names, labels=CHAPTERS)
    subset, breakdown, headings, subtotal = panel(bilateral=selected, names=names, labels=ESSENTIALS)
    directory = output / "trade"
    directory.mkdir(parents=True, exist_ok=True)
    for iso, detail in details.items():
        for direction in ("imports", "exports"):
            detail[direction].update(breakdown[iso][direction])
        save(path=directory / f"{iso}.json", data=detail)
    save(path=output / "trade.json", data={
        "year": YEAR,
        "source": f"CEPII BACI HS22 v{VERSION}",
        "url": SOURCE,
        "license": "Etalab 2.0",
        "licenseUrl": LICENSE_URL,
        "download": DOWNLOAD,
        "sha256": SHA256,
        "rows": count,
        "flows": len(bilateral),
        "total": total,
        "products": products,
        "essentials": {"products": headings, "countries": subset, "total": subtotal, "flows": len(selected)},
        "countries": countries,
        "names": names,
    })
    print(f"{count:,} rows, {len(bilateral):,} flows, {len(countries)} reporting areas, USD {total:,}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=Path("../src/data/atlas"))
    args = parser.parse_args()
    bilateral, selected, names, count = load(archive=archive_path(cache=args.cache))
    publish(bilateral=bilateral, selected=selected, names=names, count=count, output=args.out)


if __name__ == "__main__":
    main()
