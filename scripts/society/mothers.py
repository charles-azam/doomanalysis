# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""Births by the mother's birthplace, with a separate age-specific calculation.

All-age counts use DEMO_FACBC directly. A candidate calculation uses seven
fixed bands with comparable population coverage. Validate the matching
national rates and the single-age totals independently. Never mix OECD or
Insee period indicators with results calculated here.
"""

from collections import Counter
import re
from typing import TypedDict

import openpyxl

from euro import REPORTERS, Table, codes, observe, read
from source import source, write

YEARS = list(range(2008, 2025))
AGES = [f"Y{start}-{start+4}" for start in range(15, 50, 5)]
BIRTHPLACES = {
    "all": "TOTAL", "here": "NAT", "abroad": "FOR", "eu": "EU27_2020_FOR", "outside": "NEU27_2020_FOR", "unknown": "UNK",
}
END = "sinceTimePeriod=2008"
WOMEN = "sex=F&c_birth=TOTAL&c_birth=NAT&c_birth=FOR&c_birth=EU27_2020_FOR&c_birth=NEU27_2020_FOR&c_birth=UNK&"
TABLES = {
    "Mothers": ("demo_facbc", END, "31c948971bf934592db1747398bc3677164bd0643228641daccdff4e11d269cf"),
    "Women": ("migr_pop3ctb", WOMEN + END, "ac447084b9b3113c02c9456eca296837fc9c5abbd59846749f1639925786d98c"),
    "WomenAge": ("migr_pop4ctb", "sex=F&" + END, "21506db8b48e2381c5762996dfbc10444b65d47b17704381b1c78a9205d97d66"),
    "Fertility": ("demo_frate", END, "54e9961476547737810139b88f85898ffea8db84a39eb28b07651aa6e6b8660d"),
}
ANNEX = "https://ec.europa.eu/eurostat/cache/metadata/Annexes/"
# Linked from each country's DEMO_POP metadata. Tables 3.4.1 and 13.1
# specify the residence basis for births and population independently.
NATIONAL = {
    "AT": ("demo_pop_esms_at_an_Annex_POPSTAT_UNIESMS_A.xlsx", "18e4391d54f58ebcbcd94018fa52462ef60fc0812b3e4bb9db113a0857b2114c"),
    "BA": ("demo_pop_esms_ba_an_BA_POPSTAT.xlsx", "4069a52ba2f7e7def889c60cc9ed97cb24f6805d39a75040a9aad8edb38f4b47"),
    "BE": ("demo_pop_esms_be_an_Annex_POPSTAT_UNIESMS_A.xlsx", "1ca31180bfaef5ea6126ad9d21b0a614f9ea07e46ef4b49272df2ae556e9e5f6"),
    "BG": ("demo_pop_esms_bg_an_POPSTAT_UNIESMS_A_BG_2024_an_P.xlsx", "5518bbccac2e015a25737885542e3284f10a1524b219a6402a8eb012256e15eb"),
    "CH": ("demo_pop_esms_ch_an_POPSTAT_UNIESMS_A_CH_2024.xlsx", "8b50f38df6c43e1cab66c0a5d36dc4795faa86539e8ed903372e025cff9a4b1e"),
    "CY": ("demo_pop_esms_cy_an_Annex_POPSTAT_UNIESMS_A.xlsx", "af30a9660a406a4a599d8a297b3bbe96138a2fc9baf1859768e626b590828ee9"),
    "CZ": ("demo_pop_esms_cz_an_Annex_POPSTAT_UNIESMS_A.xlsx", "0394eed6eaa622aa003a3d41554944863f700506126bc84dafa48e404c41b931"),
    "DE": ("demo_pop_esms_de_an_Annex_POPSTAT_UNIESMS_A.xlsx", "fc69083c214117fd7f13b9e65af4139cafa164cc49f168787af35b231fdc6c30"),
    "DK": ("demo_pop_esms_dk_an_Annex_POPSTAT_UNIESMS_A.xlsx", "f50ddb9f963ecf42c31df9c673525613ffc338b66e27c583289b0b8c7f029356"),
    "EE": ("demo_pop_esms_ee_an_Annex_POPSTAT_UNIESMS_A.xlsx", "23c1deb15302bc283baac96be62b1c94fbd59241e1f7eb8e652e53fadf79d8e0"),
    "EL": ("demo_pop_esms_el_an_Annex_POPSTAT_UNIESMS_A.xlsx", "880e101c79e6af83ffaa7727a3ed2a99e3772bdd5fb8fae159f1546d933e0545"),
    "ES": ("demo_pop_esms_es_an_POPSTAT_UNIESMS_A_ES_2024_0000.xlsx", "d87d19fe1191a95a0e5b66212947daa01546486d088937ed50c34fb729189d13"),
    "FI": ("demo_pop_esms_fi_an_Annex_POPSTAT_UNIESMS_A.xlsx", "be9d85599f0887001e004e5df38ff72f9a87c4bc26db5a9363c8dc08df04b27a"),
    "FR": ("demo_pop_esms_fr_an_Annex_-_POPSTAT_UNIESMS_A_FR_2.xlsx", "d0a50b122eb55a0b6aef2531517d84889190da646c7bb12bdc0906506a10200e"),
    "GE": ("demo_pop_esms_ge_an_Annex_POPSTAT_UNIESMS_A.xlsx", "61d10bb04737904a50b9e70239a605d2b7c3b4f94f5c6eef8a100ac419788d2f"),
    "HR": ("demo_pop_esms_hr_an_POPSTAT_UNIESMS_A_HR_2024_0000.xlsx", "4e7b311bc33d1368db18195648d1353903573fd6ba9d49c7ea4fd6dd769cb269"),
    "HU": ("demo_pop_esms_hu_an_POPSTAT_UNIESMS_A.xlsx", "da57fdfd535df004fa501e6f3a2341160aa684c60067cb8f650180628122ea0b"),
    "IE": ("demo_pop_esms_ie_an_POPSTAT_UNIESMS_A.xlsx", "bd97b3bfa8e6fd0d0a147da021601854a172d71db41bc0a5bc6eef004f957095"),
    "IS": ("demo_pop_esms_is_an_POPSTAT_UNIESMS_A_IS_2024_0000.xlsx", "b1b3d180c99bcfdec40d7853c222b4e8c2bd931629e9fdf0eafa8bb40bfe1dae"),
    "IT": ("demo_pop_esms_it_an_metadata.xlsx", "8bcdc3876371f1fe89dab4950bf5467301a2e4fda375d675c664cf8062258cab"),
    "LI": ("demo_pop_esms_li_an_Annex_POPSTAT_UNIESMS_A.xlsx", "f68318ff81d9d7cc2043bff3a3deceacb004f0e84919fbbc68d3a4c731ead037"),
    "LT": ("demo_pop_esms_lt_an_Annex_POPSTAT_UNIESMS_A.xlsx", "f686b31e9faef41c75e65c5f1c0678b7d8e60a7f0cde84689f74cb9d957b5920"),
    "LU": ("demo_pop_esms_lu_an_POPSTAT_UNIESMS_A_LU_2024_0000.xlsx", "9bf9c92cb8b8567c22545db28bade8a25afde82a955ae9e25d9d679b4060cd35"),
    "LV": ("demo_pop_esms_lv_an_POPSTAT_UNIESMS_A.xlsx", "816dc3133f2f6030e313054b92ef0b230aa7aa0fbf351c595931629137a415cb"),
    "ME": ("demo_pop_esms_me_an_POPSTAT_UNIESMS_A_ME_2024_0000.xlsx", "6ab4a9b86cae19ad7d490d048454d9177af81b6cd393225c5f8846219e4535ac"),
    "MK": ("demo_pop_esms_mk_an_Tables_in_the_Excel_annex.xlsx", "88d9f70f1fbe515198a9dedba3d02050107167e74ebc1bd64a639b088a5d47e0"),
    "MT": ("demo_pop_esms_mt_an_Annex_POPSTAT_UNIESMS_A.xlsx", "f836fe66fa86de35ae90848b34ad3bb1bb8b0b006bbe04a25fedc51cd05b2d4c"),
    "NL": ("demo_pop_esms_nl_an_5.xlsx", "fa7134aae5a4cc2aec9d0e9e9d339d2a55dba0ffb37e117820bc85d81526992f"),
    "NO": ("demo_pop_esms_no_an_Annex_POPSTAT_UNIESMS_A.xlsx", "ff460e5e2ad2302984d76c5d7d277f6ac5ce33ebd18a32f3dc6d7025bfe17ade"),
    "PL": ("demo_pop_esms_pl_an_Annex_POPSTAT_UNIESMS_A.xlsx", "c5db1f040692c6a6be6d9e0033d5bc8fdd07d61f8d086d069956d590b9d47b85"),
    "PT": ("demo_pop_esms_pt_an_POPSTAT_UNIESMS_A_2024_an_Anne.xlsx", "62d047729c19f3243174fd3ed6875ebc24459d78e3c81c5905065ad9bef7b6de"),
    "RO": ("demo_pop_esms_ro_an_Annex_POPSTAT_UNIESMS_A2.xlsx", "51b0b6e40ee83adbe44c32f05896c7e157b3c60abc3ad16374c807101b29f98b"),
    "RS": ("demo_pop_esms_rs_an_1.xlsx", "c4a662b304148158531e1d9741d3375a3b101db2cc51b56c5bbef6a152443a1f"),
    "SE": ("demo_pop_esms_se_an_Annex_POPSTAT_UNIESMS_A.xlsx", "8bf859fd4fe0acbedf92dd079c13620d57702c8e2b9fa83c60552a4b03404f29"),
    "SI": ("demo_pop_esms_si_an_POPSTAT_UNIESMS_A_SI_2024_0000.xlsx", "bc3624d8d0e34a9bf6607077861dcd524c41b1b96697a4b0fa5839515a2402a0"),
    "SK": ("demo_pop_esms_sk_an_Annex_POPSTAT_UNIESMS_A.xlsx", "450a6586aaf38387a6a379b78f25a5cddb365a30dc701e19ee5e624b03c2dcb3"),
    "TR": ("demo_pop_esms_tr_an_Annex_POPSTAT_UNIESMS_A.xlsx", "6378d81ecb5a24ab026d5e3ae6798bb7a71ec524ca49c9b261be32dcd16fcbed"),
}

type Band = tuple[int, int, int]  # Births and female population on each 1 January.
type Counts = dict[str, int]


class Metadata(TypedDict):
    file: str
    population: str
    births: str
    birthBreaks: list[int]
    populationBreaks: list[int]


class Year(TypedDict):
    counts: Counts
    status: str
    bands: dict[str, list[Band]]
    bandStatus: str
    check: str
    official: list[float]


class Benchmark(TypedDict):
    year: int
    here: float
    abroad: float


def coverage(*, geo: str) -> Metadata:
    slug, digest = NATIONAL[geo]
    path = source(name="mother-" + geo.lower() + ".xlsx", url=ANNEX + slug, sha=digest)
    workbook = openpyxl.load_workbook(filename=path, read_only=True, data_only=True)
    sheet = workbook["3.4.1"]
    assert sheet["A5"].value == "Population" and sheet["A6"].value == "Live births"
    definitions = {"Usually": "usual", "Registered": "registered", "Legal": "legal", "Other": "other"}
    population, births = [definitions[sheet[cell].value.split()[0]] for cell in ("B5", "B6")]
    if geo == "CZ":
        assert population == "other" and "country of birth" in sheet["C5"].value
        population = "usual"
    elif geo == "DE":
        assert population == "other" and "registration" in sheet["C5"].value
        population = "registered"
    elif geo == "FR":
        assert births == "other" and "occured in France" in sheet["C6"].value
        births = "occurrence"
    assert "other" not in (population, births)
    if geo == "SK":
        assert "children born abroad" in workbook["15.2"]["D5"].value
    def changes(*, row: int, expected: str) -> list[int]:
        series = workbook["15.2"]
        assert series[f"A{row}"].value == expected
        if series[f"B{row}"].value != "Yes":
            return []
        value = str(series[f"C{row}"].value)
        return sorted(int(x) for x in re.findall(r"20\d\d", value) if int(x) >= min(YEARS))
    return Metadata(file=slug, population=population, births=births,
                    birthBreaks=changes(row=5, expected="Live births"),
                    populationBreaks=changes(row=4, expected="Population"))


def benchmark(*, labels: dict[str, str]) -> dict[str, Benchmark]:
    path = source(name="oecdTFR2019", url="https://stat.link/9ltrw8",
                  sha="a17610ef84f70c7da82b1d930f6617c23f9d2b6759ab2d957f6bdce0434c1435")
    # Only the European Eurostat comparisons with known source years.
    names = {name: key for key, name in labels.items() if key in NATIONAL}
    names.update({"Czech Republic": "CZ", "Slovak Republic": "SK"})
    with path.open("rb") as file:
        data = openpyxl.load_workbook(filename=file, read_only=True, data_only=True)["g2-5"]
        rows = list(data.values)
    assert [v for v in rows[25] if v is not None][:2] == ["Foreign-born", "Native-born"]
    selected: dict[str, Benchmark] = {}
    for row in rows[26:]:
        key = names.get(row[0])
        if key is None:
            continue
        label, abroad, here, *_ = [value for value in row if value is not None]
        assert isinstance(label, str) and key in NATIONAL
        assert type(abroad) is float and type(here) is float
        selected[key] = Benchmark(year=2018 if key == "DE" else 2019, here=here, abroad=abroad)
    assert len(selected) == 31
    assert round(selected["FR"]["abroad"], 3) == 3.033 and round(selected["DK"]["here"], 3) == 1.763
    return selected


def adjusted() -> dict[str, list[float]]:
    path = source(name="motherFrance", url="https://www.insee.fr/fr/statistiques/fichier/6793238/IMMFRA23-F8.xlsx",
                  sha="733a2a115410867f32f10c918559e0ba1f59e23d7c0d78de98765b162f953ae6")
    with path.open("rb") as file:
        workbook = openpyxl.load_workbook(filename=file, read_only=True, data_only=True)
        profiles = list(workbook["Figure 1"].values)
        history = list(workbook["Figure 2"].values)
    assert [int(v) for v in history[2][1:17]] == list(range(2006, 2022))
    rows = {group: [float(v) for v in row[1:17]] for group, row in zip(
        ("abroad", "here", "all"), history[3:6], strict=True,
    )}
    rows["regions"] = [float(row[1]) for row in profiles[3:10]]
    assert rows["regions"] == [1.6, 1.8, 2.5, 3.3, 2.0, 1.8, 2.0]
    assert [rows[group][-1] for group in ("abroad", "here", "all")] == [profiles[i][1] for i in (2, 10, 11)]
    return rows


def entry(*, tables: dict[str, Table], geo: str, year: int, meta: Metadata) -> Year | None:
    flags: set[str] = set()

    def count(*, name: str, group: str, age: str = "TOTAL", offset: int = 0) -> int | None:
        point = observe(data=tables[name], selection={
            "geo": geo, "age": age, "c_birth": BIRTHPLACES[group], "time": str(year + offset),
        })
        if not point:
            return None
        value, tags = point
        assert int(value) == value and value >= 0 and set(tags) <= set("ebp")
        flags.update(tags)
        return int(value)

    counts: Counts = {}
    for group in BIRTHPLACES:
        # Keep EU membership fixed. Aggregate EU28 figures end before this period.
        if group in ("eu", "outside") and year < 2020:
            continue
        n = count(name="Mothers", group=group)
        if n is not None:
            counts[group] = n
    if not counts.get("all") or not counts.get("abroad") or not counts.get("here"):
        # In Italy 2008-11 all births land in unknown. Other years lack a split.
        return None
    if counts["abroad"] + counts["here"] + counts.get("unknown", 0) != counts["all"]:
        assert (geo, year) == ("PT", 2013)
        return None
    split = "eu" in counts and "outside" in counts
    assert split == ("eu" in counts or "outside" in counts)
    if split:
        assert counts["eu"] + counts["outside"] == counts["abroad"]
    if year in meta["birthBreaks"]:
        flags.add("b")
    record = Year(counts=counts, status="".join(sorted(flags)), bands={}, bandStatus="", check="", official=[])

    def skip(reason: str) -> Year:
        record["check"] = reason
        return record

    if meta["births"] != meta["population"]:
        return skip("coverage")
    # Residence coverage changed in Austria, Hungary, Poland, Romania,
    # Slovenia and Slovakia (national metadata, table 15.2).
    if (geo == "SK" and year >= 2012) or year < {"AT": 2015, "HU": 2013, "PL": 2010,
                                                  "RO": 2013, "SI": 2009}.get(geo, 0):
        return skip("scope")
    if year in meta["birthBreaks"] or {year, year + 1}.intersection(meta["populationBreaks"]):
        return skip("break")
    groups = ["all", "here", "abroad"] + (["eu", "outside"] if split else [])
    bands: dict[str, list[Band]] = {g: [] for g in groups}
    official: list[float] = []
    flags.clear()
    for pos, age in enumerate(AGES):
        base = observe(data=tables["Fertility"], selection={"geo": geo, "age": age, "time": str(year)})
        if base is None:
            return skip("missing")
        official.append(base[0])
        assert set(base[1]) <= set("ebp")
        flags.update(base[1])
        values: list[Counts] = []
        for name, offset in (("Mothers", 0), ("Women", 0), ("Women", 1)):
            cells: Counts = {}
            for group in [*groups, "unknown"]:
                value = count(name=name, group=group, age=age, offset=offset)
                if value is None:
                    if group == "unknown":
                        continue
                    return skip("missing")
                if name == "Women" and group != "unknown" and value == 0:
                    return skip("zero")
                cells[group] = value
                if group in ("all", "here", "abroad"):
                    single = [count(name="WomenAge" if name == "Women" else "Mothers", group=group,
                                    age="Y" + str(i), offset=offset) for i in range(15 + pos * 5, 20 + pos * 5)]
                    if None in single:
                        return skip("single")
                    if sum(v for v in single if v is not None) != value:
                        return skip("single")
            if cells["all"] != cells["here"] + cells["abroad"] + cells.get("unknown", 0):
                return skip("totals")
            if split and cells["abroad"] != cells["eu"] + cells["outside"]:
                return skip("totals")
            values.append(cells)
        for group in groups:
            bands[group].append((values[0][group], values[1][group], values[2][group]))
    if "b" in flags:
        return skip("break")
    for group in groups:
        assert sum(row[0] for row in bands[group]) <= counts[group]
    for (n, start, end), rate in zip(bands["all"], official, strict=True):
        # DEMO_FRATE publishes five decimal places. Withhold summaries when
        # any all-mother age band cannot reproduce its independently reported rate.
        if abs(2 * n / (start + end) - rate) > 0.000005000001:
            return skip("validation")
    record["bands"] = bands
    record["official"] = official
    record["bandStatus"] = "".join(sorted(flags))
    return record


def main() -> None:
    tables = {name: read(name="euro" + name, table=code, params=params, sha=digest)
              for name, (code, params, digest) in TABLES.items()}
    for name, data in tables.items():
        assert data["updated"].startswith("2026-11-26" if name == "Mothers" else "2026-12-10")
    assert set(NATIONAL) <= REPORTERS
    ids = codes()
    benchmarks = benchmark(labels=tables["Mothers"]["dimension"]["geo"]["category"]["label"])
    places: dict[str, object] = {}
    checks: Counter[str] = Counter()
    for geo in sorted(NATIONAL):
        meta = coverage(geo=geo)
        records = [entry(tables=tables, geo=geo, year=y, meta=meta) for y in YEARS]
        assert records[-1] is not None
        checks.update(record["check"] for record in records if record is not None)
        places[ids[geo]] = {"meta": meta, "records": records, "benchmark": benchmarks.get(geo)}
    print("Reporting places", len(places), "OECD comparisons", len(benchmarks), "annual counts", checks.total(), checks)
    write(name="mothers", payload={"years": YEARS, "places": places, "france": adjusted()})


if __name__ == "__main__":
    main()
