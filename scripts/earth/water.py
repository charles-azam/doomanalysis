# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy"]
# ///
"""FAO AQUASTAT country records, frozen to the 1960–2023 period. Keep each quality flag."""
import csv

from source import fetch, places, book

QUERY = "https://api.data.apps.fao.org/api/v2/bigquery?sql_url=https://data.apps.fao.org/catalog/dataset/945666e6-7803-4621-b8ef-cfd885a84596/resource/4a000a1b-24f0-4328-aab6-b9b525892090/download/query_en.sql"
KEYS = (4150, 4151, 4154, 4155, 4156, 4157, 4158, 4159, 4161, 4162, 4164, 4168, 4171, 4176, 4177, 4182, 4185, 4187, 4188, 4190, 4192, 4196, 4197, 4250, 4251, 4252, 4253, 4257, 4260, 4261, 4262, 4263, 4264, 4270, 4313, 4451, 4452, 4535, 4549, 4550, 4569)


def main() -> None:
    iso = {m49: key for key, m49, _ in places()}
    numbers: dict[str, dict[str, dict[int, tuple[float,str]]]] = {}
    definitions: dict[str, tuple[str,str]] = {}
    flags: dict[str,str] = {}
    original: dict[str,str] = {}
    # The dissemination endpoint limits results to 50,000 rows. Four-year batches
    # at 41 codes × 199 countries stay well within it. Refuse truncated responses.
    for start in range(1960,2024,4):
        codes = ",".join(map(str,KEYS))
        years = ",".join(str(y) for y in range(start,start+4))
        path = fetch(name=f"water-{start}.csv",
                     url=f"{QUERY}&area=World&variable={codes}&year={years}&type=country")
        with path.open(encoding="utf-8-sig",newline="") as stream:
            rows = list(csv.DictReader(stream))
        assert 0<len(rows)<50000, path
        for row in rows:
            area = row["m49"].zfill(3)
            if area not in iso:
                continue
            key, code, year = iso[area],row["VariableCode"],int(row["Year"])
            assert start<=year<start+4 and int(code) in KEYS and row["IsAggregate"]=="false"
            entry = (row["Variable"].strip(),row["Unit"])
            assert definitions.setdefault(code,entry)==entry, row
            flag = row["Symbol"]
            flags[flag] = row["SymbolDescription"].strip()
            original[key] = row["Country"]
            series = numbers.setdefault(key,{}).setdefault(code,{})
            assert year not in series
            series[year] = (float(row["Value"]),flag)
    assert len(definitions)==len(KEYS)
    book(name="water",numbers=numbers,definitions=definitions,flags=flags,original=original)


if __name__=="__main__":
    main()
