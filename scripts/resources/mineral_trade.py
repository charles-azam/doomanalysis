# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Preserve product weight and trade value for selected six-digit commodity headings."""

import csv
import json
import shutil
from decimal import Decimal
from io import TextIOWrapper
from pathlib import Path
from zipfile import ZipFile

from sources import CACHE, DEST, countries, source, write

BACI="https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V202601.zip"
FILE="BACI_HS22_V202601.zip"
Detail = tuple[str,int,float|None]
Product = dict[str,list[Detail]]
TradeBook = dict[str,Product]


def flow(*, book:TradeBook, code:str, direction:str, peer:str, amount:int, tonnes:float|None) -> None:
    book.setdefault(code,{"imports":[],"exports":[]})[direction].append((peer,amount,tonnes))


def compile_data(*, path:Path) -> None:
    atlas=countries()
    titles=json.loads(s=(DEST / "mineral-goods.json").read_text())
    selected={code for rows in titles.values() for code in rows}
    keys={code.encode() for code in selected}
    ledgers:dict[str,TradeBook]={code:{} for code in atlas}
    partners:dict[str,str]={}
    names:dict[bytes,str]={}
    with ZipFile(file=path) as archive:
        with TextIOWrapper(archive.open("country_codes_V202601.csv"),encoding="utf-8-sig") as file:
            for country in csv.DictReader(file):
                iso=country["country_iso3"]
                names[country["country_code"].encode()]=iso
                if iso not in atlas:
                    partners[iso]=country["country_name"]
        with TextIOWrapper(archive.open("product_codes_HS22_V202601.csv"),encoding="utf-8-sig") as file:
            codes={row["code"] for row in csv.DictReader(file)}
            assert selected<=codes
        lines=0
        with archive.open("BACI_HS22_Y2024_V202601.csv") as file:
            assert next(file).strip()==b"t,i,j,k,v,q"
            for raw in file:
                year,seller,buyer,product,usd,quantity=raw.rstrip().split(b",")
                if product not in keys:
                    continue
                assert year==b"2024" and seller!=buyer
                src,dst=names[seller],names[buyer]
                code=product.decode()
                value=int(Decimal(usd.decode())*1000)
                tonnes=float(quantity) if quantity and quantity!=b"NA" else None
                assert value>0 and (tonnes is None or tonnes>=0)
                if src in ledgers:
                    flow(book=ledgers[src],code=code,direction="exports",peer=dst,amount=value,tonnes=tonnes)
                if dst in ledgers:
                    flow(book=ledgers[dst],code=code,direction="imports",peer=src,amount=value,tonnes=tonnes)
                lines+=1
        print(len(keys), "products,",lines,"source flows,",sum(bool(v) for v in ledgers.values()),"economies")
    assert set().union(*(row.keys() for row in ledgers.values()))==selected
    for book in ledgers.values():
        for product_flows in book.values():
            for rows in product_flows.values():
                rows.sort(key=lambda t:(-t[1],t[0]))
    write(path=DEST / "mineral-trade.json.gz",data=ledgers)
    used={peer for book in ledgers.values() for markets in book.values() for rows in markets.values() for peer,_,_ in rows}
    partners["BLM"]="Saint Barthélemy"
    write(path=DEST / "mineral-partners.json",data={code:partners[code] for code in used if code in partners})


if __name__=="__main__":
    if (CACHE.parent/FILE).exists() and not (CACHE/FILE).exists():
        shutil.copyfile(src=CACHE.parent/FILE,dst=CACHE/FILE)
    compile_data(path=source(name=FILE,url=BACI,digest="376f9b4cda53710a580f347b9bae69c5fb16911d0ae19b50896c109bd5dfb1f7"))
