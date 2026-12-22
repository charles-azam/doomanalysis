# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy==2.5.5", "pypdf==7.4.2"]
# ///
"""uv run scripts/society/nordic.py

Released Danish and Swedish register tables, with distinct definitions.
The annual-vintage source URLs are checked against SHA-256, including the
2024 SCB revision and 2025 RAS status tables. No person-level data.
"""

import json
import re
from pathlib import Path
from typing import TypedDict

import numpy as np
from numpy.typing import NDArray
from pypdf import PdfReader

from registers import DST, SCB
from source import atlas, source, write

type Matrix = NDArray[np.float64]
type Bucket = list[list[int | float] | None]
type Extract = dict[str, Bucket]

FILES = {
    "DKstatusOld": "cf91869b1af34b9c309ce360c5efa07b9202d93cdd9283fdf5e3d51458377095",
    "DKstatusNew": "7a724ce712e3f54a91ad25693590666f79471b316945004d4b9c20cb203c7992",
    "DKresidence": "0306a5e9842704aa01e30082d14e3a807878d825414f796ee0eaf50ec358671f",
    "DKEmpAll": "4858732fac0c3aec75ee12d381ae71e0baf4feea59afbb79c12b0ff3aebd35eb",
    "DKfertility": "1421a0c085cf0c88fe322b2993011c0ef9c56c0e7fdc21ea6c2de6ac806506e6",
    "DKreport": "9398b5e491fe84ae2b966e20ea6b3842e576d4c7ca0284128017c47005abd69b",
    "DKbirth": "7c58124faf4baf6cd41b1c4e6c727952c92667b6bf4d4e887025e9418d232504",
    "DKbirthAll": "d7f7496cc533fc368ec84d1dd0be2faaf47a89bdd0cebb5e677193178f93281c",
    "SEbase": "8d52565a20e95e1a58cb1a377b8ce035dc79e6e69e9a1ec388ce0c04063435c8",
    "SEEducation": "8b60843fbd67964c72dd9eb0a820a54bd7f828bcb6a35a18b386481a78c1a1ca",
    "SEyears": "b24d10d49e6f9b4f2518b68f68505fdef313307a28a745f6345ba2bafdc24b74",
}
DENMARK = "https://www.dst.dk/Site/Dst/Udgivelser/GetPubFile.aspx?id=56719&sid=__samlet+publikation+2026"
BASE = ("https://www.pensionsmyndigheten.se/content/dam/pensionsmyndigheten/pressmeddelanden/"
        "Bilaga%20till%20pressmeddelande%20inkomstpensionens%20utveckling2025.pdf")
DK_YEARS = list(range(2008, 2026))
SE_YEARS = list(range(2013, 2025))
MIN_GROUP = 100
SEXES = ["T", "M", "F"]
WESTERN = ["immWest", "immOther", "descWest", "descOther"]
SOURCE_CODES = {"30": "danish", "32": "immWest", "34": "immOther", "36": "descWest", "38": "descOther"}
ISO = {r["name"]: r["id"] for r in atlas()} | {"USA": "USA", "Yugoslavia": "formerYU"}


def file(*, name: str, url: str) -> Path:
    return source(name=name, url=url, sha=FILES[name])


class Cube:
    """JSON-stat 1 or 2. Maintain source order, no sorting of dimensions."""

    def __init__(self, *, name: str, url: str, keys: list[str]):
        payload = json.loads(file(name=name, url=url).read_bytes())
        raw = payload.get("dataset", payload)
        dimensions = raw["dimension"]
        cols = raw["id"] if "id" in raw else dimensions["id"]
        assert cols == keys
        self.names: dict[str, dict[str, str]] = {}
        self.codes: dict[str, list[str]] = {}
        for key in keys:
            cat = dimensions[key]["category"]
            self.names[key] = cat["label"]
            self.codes[key] = list(cat["index"])
            assert list(cat["index"].values()) == list(range(len(self.codes[key])))
        shape = [len(self.codes[key]) for key in cols]
        arr = np.asarray(raw["value"], dtype=np.float64).reshape(shape)
        assert np.nanmin(arr) >= 0
        self.values: Matrix = arr
        self.years = list(map(int, self.codes["Tid"]))


def dst(*, name: str, table: str, keys: list[str], query: str) -> Cube:
    data = Cube(name=name, url=f"{DST}{table}/JSONSTAT?lang=en&{query}", keys=[*keys, "ContentsCode", "Tid"])
    data.values = data.values.squeeze(axis=-2)
    if table != "FERT1":
        assert np.isfinite(data.values).all()
    return data


def scb(*, name: str, table: int, choices: dict[str, str]) -> Cube:
    query = "&".join(f"valuecodes%5B{field}%5D={value}" for field, value in choices.items())
    data = Cube(name=name, url=f"{SCB}TAB{table}/data?lang=en&outputFormat=json-stat2&{query}", keys=list(choices))
    assert data.years == SE_YEARS
    return data


def dk_status(*, part: str, years: list[int]) -> Cube:
    series = "%2C".join(map(str, years))
    data = dst(
        name="DKstatus" + part, table="RAS208", keys=["OPRINDLAND", "SOCIO", "ALDER", "KØN"],
        query="OPRINDLAND=*&SOCIO=*&ALDER=*&K%C3%98N=*&Tid=" + series,
    )
    assert data.years == years
    assert data.codes["SOCIO"] == ["00", "50", "55"] and data.codes["KØN"] == ["M", "K"]
    assert data.codes["ALDER"] == ["TOT", "U15", *map(str, range(15, 71)), "71-"]
    assert np.array_equal(data.values[:, :, 0], data.values[:, :, 1:].sum(axis=2))
    assert np.array_equal(data.values[0], data.values[1:6].sum(axis=0))
    return data


def dk_check_rates(*, all_years: Matrix, codes: list[str]) -> None:
    # Validate the sum of age and sex components against each non-zero
    # published RAS204 aggregate. A dash exported as 0 in RAS204 can never
    # override independently observed counts in RAS208 and RAS206.
    rates = dst(
        name="DKEmpAll", table="RAS204", keys=["OPRINDLAND", "BEREGNING", "ALDER", "KØN"],
        query="OPRINDLAND=*&BEREGNING=*&ALDER=*&K%C3%98N=*&Tid=*",
    )
    assert rates.codes["OPRINDLAND"] == codes and rates.years == DK_YEARS
    assert rates.codes["BEREGNING"] == ["BFK", "EFK"] and rates.codes["KØN"] == ["TOT", "M", "K"]
    assert rates.codes["ALDER"][0] == "16-64"
    observed = rates.values[:, :, 0]
    values = all_years[:, :, 3:52].sum(axis=2)
    counts = np.concatenate((values.sum(axis=2, keepdims=True), values), axis=2)
    actual = np.stack((counts[:, 0], counts[:, 0] + counts[:, 1]), axis=1)
    actual = 100 * actual / counts.sum(axis=1, keepdims=True)
    mask = observed > 0
    assert np.max(np.abs(actual[mask] - observed[mask])) < 0.050001
    print(int(mask.sum()), "non-zero RAS204 aggregate checks across years, sexes and groups")


def dk_series(*, extract: Extract, cells: Matrix, origin: str, age: str, stay: int) -> None:
    # Employed and resident totals derived from an exhaustive status breakdown.
    assert cells.shape == (3, 2, len(DK_YEARS))
    for label, rows in zip(SEXES, [cells.sum(axis=1), cells[:, 0], cells[:, 1]], strict=True):
        extract[f"{origin}.{age}.{label}.{stay}"] = [
            [int(n), int(w)] if n >= MIN_GROUP else None
            for n, w in zip(rows.sum(axis=0), rows[0], strict=True)
        ]


def denmark() -> dict[str, str]:
    old = dk_status(part="Old", years=DK_YEARS[:9])
    new = dk_status(part="New", years=DK_YEARS[9:])
    periods = dst(
        name="DKresidence", table="RAS206", keys=["OPRINDLAND", "OPHTID", "SOCIO", "KON", "ALDER"],
        query="OPRINDLAND=*&OPHTID=*&SOCIO=*&KON=*&ALDER=25-64%2C1664&Tid=*",
    )
    assert periods.codes["OPHTID"] == ["1", "2", "3", "4", "41", "51", "61", "71", "81", "91", "11", "12", "20", "25"]
    assert periods.codes["SOCIO"] == ["00", "50", "55"] and periods.codes["KON"] == ["M", "K"]
    assert periods.codes["ALDER"] == ["25-64", "1664"] and periods.years == DK_YEARS
    codes = new.codes["OPRINDLAND"]
    names = new.names["OPRINDLAND"]
    assert old.names["OPRINDLAND"] == names and old.codes["OPRINDLAND"] == codes
    assert codes[:6] == ["TOT", "30", "32", "34", "36", "38"]
    assert periods.codes["OPRINDLAND"] == ["TOT", "32", "34", *codes[6:]]
    keys = [ISO[names[code]] for code in codes[6:]]
    labels = dict(zip(keys, [names[code] for code in codes[6:]], strict=True))
    assert len(labels) == len(keys) == 41
    all_years = np.concatenate((old.values, new.values), axis=-1)
    dk_check_rates(all_years=all_years, codes=codes)
    result: Extract = {}
    for i, first in enumerate([25, 16]):
        # RAS208 has one cell per age. In RAS206, the same origin codes
        # describe immigrants, with all permit lengths reported separately.
        # Assert identity in every year, sex, origin, age and status, keeping
        # descendants separate from all single-country immigrant rows.
        statuses = all_years[:, :, first - 13:52].sum(axis=2)
        basis = ["all", "danish", "immigrants", *WESTERN[:2], "descendants", *WESTERN[2:], *keys]
        immigrant = statuses[2] + statuses[3]
        descendant = statuses[4] + statuses[5]
        for origin, series in zip(basis, [
            statuses[0], statuses[1], immigrant, *statuses[2:4], descendant, *statuses[4:],
        ], strict=True):
            dk_series(extract=result, cells=series, origin=origin, age=str(first), stay=0)
        for j, code in enumerate(periods.codes["OPRINDLAND"]):
            origin = "immigrants" if code == "TOT" else SOURCE_CODES.get(code) or ISO[names[code]]
            cross = periods.values[j, :, :, :, i]
            official = immigrant if code == "TOT" else statuses[codes.index(code)]
            assert np.array_equal(cross.sum(axis=0), official)
            for k, (a, b) in enumerate([(0, 5), (5, 10), (10, 12), (12, 14)], 1):
                dk_series(extract=result, cells=cross[a:b].sum(axis=0), origin=origin, age=str(first), stay=k)
    write(name="nordic-dk", payload={"years": DK_YEARS, "rows": result, "labels": labels})
    return labels


class AgeProfile(TypedDict):
    name: str
    births: int
    ages: list[float | None]
    rate: int


def reported(*, counts: dict[str, int]) -> dict[str, AgeProfile]:
    # Table 1.8 on PDF page 27. The last three country rows describe
    # descendants. Keep every dash and the published total fertility rate.
    report = PdfReader(file(name="DKreport", url=DENMARK))
    page = report.pages[26].extract_text()
    assert "Tabel 1.8" in page and "2025" in page
    labels = [
        ("I alt", "all"), ("Indvandrere", "immigrants"), ("Vestlige lande", "immWest"),
        ("Norge", "NOR"), ("Polen", "POL"), ("Rumænien", "ROU"), ("Sverige", "SWE"), ("Tyskland", "DEU"),
        ("Ikke-vestlige lande", "immOther"), ("Afghanistan", "AFG"), ("Indien", "IND"), ("Irak", "IRQ"),
        ("Syrien", "SYR"), ("Ukraine", "UKR"), ("Efterkommere", "descendants"), ("Libanon1", "LBN"),
        ("Pakistan", "PAK"), ("Tyrkiet", "TUR"), ("Dansk oprindelse", "danish"),
    ]
    rows = [re.split(r"\.{2,}", line, maxsplit=1) for line in page.splitlines() if ".." in line]
    result: dict[str, AgeProfile] = {}
    for (name, code), (field, text) in zip(labels, rows, strict=True):
        assert name == field.strip()
        parts = text.split()
        i = next(i for i, value in enumerate(parts) if "," in value or value == "-")
        n = int("".join(parts[:i]))
        rates = [None if s == "-" else float(s.replace(",", ".")) for s in parts[i:i+7]]
        total = int("".join(parts[i+7:]))
        if code in counts:
            assert counts[code] == n
        result[code] = {"name": name, "births": n, "ages": rates, "rate": total}
    return result


def births(*, names: dict[str, str]) -> None:
    trend = dst(name="DKfertility", table="FERT1", keys=["HERKOMST"], query="HERKOMST=*&Tid=*")
    assert trend.years == list(range(1986, 2026))
    assert trend.codes["HERKOMST"] == ["AK", "IKV", "IKIV", "EKV", "EKIV", "DKK"]
    fertility = {
        group: [float(r) if np.isfinite(r) else None for r in series]
        for group, series in zip(["all", *WESTERN, "danish"], trend.values, strict=True)
    }
    per_group = dst(
        name="DKbirthAll", table="FODIE", keys=["OMRÅDE", "MOHERK"], query="OMR%C3%85DE=000&MOHERK=*&Tid=*",
    )
    by_origin = dst(
        name="DKbirth", table="FODIE", keys=["OMRÅDE", "MOHERK", "MOOPRIND"],
        query="OMR%C3%85DE=000&MOHERK=*&MOOPRIND=*&Tid=*",
    )
    years = by_origin.years
    assert years == per_group.years == list(range(2007, 2026))
    assert per_group.codes["MOHERK"] == by_origin.codes["MOHERK"] == ["5", "4", "3", "0"]
    assert np.array_equal(by_origin.values.sum(axis=2), per_group.values)
    series = {key: values.astype(int).tolist() for key, values in zip(
        ["danish", "immigrants", "descendants", "unknown"], per_group.values[0], strict=True,
    )}
    series["all"] = per_group.values[0].sum(axis=0).astype(int).tolist()
    country_names = by_origin.names["MOOPRIND"]
    origins = [country_names[k] for k in by_origin.codes["MOOPRIND"]]
    micro = {code: by_origin.values[0, 2 if code in ("LBN", "PAK", "TUR") else 1, origins.index(title)]
             for code, title in names.items()}
    for key in ["NOR", "POL", "ROU", "SWE", "DEU", "AFG", "IND", "IRQ", "SYR", "UKR", "LBN", "PAK", "TUR"]:
        series[key] = micro[key].astype(int).tolist()
    profiles = reported(counts={key: row[-1] for key, row in series.items()})
    for key in ["all", "danish", "immWest", "immOther"]:
        assert round(fertility[key][-1] or 0) == profiles[key]["rate"]
    assert profiles["immWest"]["births"] + profiles["immOther"]["births"] == profiles["immigrants"]["births"]
    write(name="nordic-births", payload={
        "years": trend.years, "rates": fertility, "reports": profiles,
        "birthYears": years, "births": series,
    })


def thresholds() -> list[int]:
    annex = PdfReader(file(name="SEbase", url=BASE))
    rows = "\n".join(page.extract_text() for page in annex.pages[:2])
    amounts = {int(y): int(a + b) for y, a, b in re.findall(r"^(20\d\d) (\d\d) (\d{3}) ", rows, re.MULTILINE)}
    level = [3 * amounts[y] for y in SE_YEARS]
    assert level[-1] == 228600 and level[0] == 169800
    return level


def se_series(values: Matrix) -> Bucket:
    records: Bucket = []
    for row in values.T:
        n, above, below, students, rate = row[:5]
        if not np.isfinite(n) or n < MIN_GROUP:
            records.append(None)
            continue
        assert np.isfinite(row).all() and np.max(row[4:]) <= 100
        assert abs(n - above - below - students) <= 10
        assert abs(100 * above / n - rate) < 0.050001
        # SCB perturbs its cells independently. Preserve the published
        # percentage instead of recomputing it from protected counts.
        records.append([int(n), int(above), float(rate)])
    return records


def sweden() -> None:
    cross = scb(name="SEyears", table=6547, choices={
        "Kon": "*", "Alder": "20-64", "Fodelseregion": "*", "Bosattning": "*",
        "VistelseSverige": "*", "ContentsCode": "*", "Tid": "*",
    })
    edu = scb(name="SEEducation", table=6396, choices={
        "Region": "00", "Kon": "*", "Alder": "*", "Fodelseregion": "*",
        "UtbildningsNiva": "*", "ContentsCode": "*", "Tid": "*",
    })
    assert cross.codes["Kon"] == edu.codes["Kon"] == ["1+2", "1", "2"]
    assert cross.codes["VistelseSverige"] == ["Samt", "0-3", "4-9", "10-19", "20-"]
    assert cross.codes["Bosattning"] == ["Tot", "AM", "St", "Fl", "Anh", "Ov", "US"]
    assert cross.codes["ContentsCode"][:5] == ["000007WP", "000007MB", "000007MA", "000007MC", "000007M8"]
    assert edu.codes["ContentsCode"][:5] == ["000007M1", "0000079G", "0000078Z", "00000790", "00000791"]
    assert edu.codes["UtbildningsNiva"] == ["SA", "21", "3+4", "8", "US"]
    assert edu.codes["Alder"][0] == "20-64"
    result: Extract = {}
    for sx, sex in enumerate(SEXES):
        for j, origin in enumerate(cross.codes["Fodelseregion"]):
            for m, ground in enumerate(cross.codes["Bosattning"]):
                for stay in range(5):
                    cells = cross.values[sx, 0, j, m, stay]
                    result[f"{origin}.{ground}.{sex}.{stay}"] = se_series(cells)
        for k, origin in enumerate(edu.codes["Fodelseregion"]):
            for level in range(5):
                cells = edu.values[0, sx, 0, k, level]
                name = f"{origin}.Tot.{sex}.0" if level == 0 else f"{origin}.education{level}.{sex}.0"
                data = se_series(cells)
                if name in result:
                    assert data == result[name]
                result[name] = data
    write(name="nordic-se", payload={"years": SE_YEARS, "rows": result, "thresholds": thresholds()})


if __name__ == "__main__":
    labels = denmark()
    births(names=labels)
    sweden()
