# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy"]
# ///
"""CRU-CY 4.10 country averages. Preserve source geographies and all missing years."""
import re
from concurrent.futures import ThreadPoolExecutor

from source import fetch, places, publish

CY = "https://crudata.uea.ac.uk/cru/data/hrg/cru_ts_4.10/crucy.2606161920.v4.10/countries/"
ALIASES = {
    "BIH":"Bosnia-Herzegovinia","CPV":"Cape_Verde_Isl","CAF":"Central_African_Rep","CIV":"Ivory_Coast",
    "CUW":"Curacao_Isl","CZE":"Czech_Republic","SWZ":"Swaziland","FLK":"Falkland_Isl",
    "FRO":"Faeroes","MAC":"Macau","MKD":"Macedonia","MHL":"Marshall_Isl","MNP":"Northern_Marianas",
    "PLW":"Palau_Isl","COG":"Congo","KNA":"St_Kitts_and_Nevis","LCA":"St_Lucia","STP":"Sao_Tome_+_Principe",
    "SLB":"Solomon_Isl","TLS":"East_Timor","USA":"USA","VUT":"Vanatu",
}


def annual(*, file: str, key: str) -> list[float | None]:
    name = f"crucy.v4.10.1901.2025.{file}.{key}.per"
    path = fetch(name=name, url=CY+key+"/"+name)
    rows = path.read_text().splitlines()
    assert "ANN" in rows[3] and len(rows) == 129, name
    values: list[float | None] = []
    for i, line in enumerate(rows[4:]):
        assert int(line[:5]) == 1901+i
        n = float(line[-8:])
        values.append(n if n != -999.0 else None)
    return values


def country(pair: tuple[str, str]) -> tuple[str, dict[str, object]]:
    iso, file = pair
    return iso, {"file": file, **{key:annual(file=file, key=key) for key in ["tmp","pre"]}}


def main() -> None:
    names: dict[str, str] = {}
    listing = fetch(name="cy-tmp", url=CY+"tmp/").read_text()
    files = set(re.findall(pattern=r'2025\.([^\.\"]+)\.tmp.per"',string=listing))
    for iso, _, name in places():
        filename = ALIASES.get(iso, name.replace(" ", "_"))
        if filename in files:
            names[iso] = filename
        else:
            print("No matching CRU-CY area", iso, name)
    assert len(names) >= 190 and len(set(names.values())) == len(names)
    with ThreadPoolExecutor(max_workers=2) as pool:
        rows = dict(pool.map(country, names.items()))
    print("Countries:", len(rows))
    publish(path="countries.json", data=rows)


if __name__ == "__main__":
    main()
