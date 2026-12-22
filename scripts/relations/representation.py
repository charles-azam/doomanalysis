# /// script
# requires-python = ">=3.13"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""IPU Parline · legislative representation, memberships and leadership.

uv run scripts/relations/representation.py [--refresh]

The IPU age history, monthly rankings and the annual SDG submission are
different dated sources. Keep them independent, including divergent totals.
Never infer age from a birth year or characteristics from an officeholder's name.
"""
import json
from collections import defaultdict
from datetime import date
from typing import TypedDict, cast

from openpyxl import load_workbook

from common import ATLAS, download, save

ISO = {row["iso2"]: row["id"] for row in ATLAS["rows"]}
GEO = {str(int(row["numeric"])): row["id"] for row in ATLAS["rows"] if str(row["numeric"]).isdigit()}
IPU = "https://api.data.ipu.org/v1/"
UN = "https://unstats.un.org/SDGAPI/v1/sdg/Series/Data?seriesCode=SG_DMK_"
RATIOS = {
    "LC": "https://data.ipu.org/datasets/110-16.7.1-3300-SG_DMK_PARLYR_LC-881_done.xlsx",
    "UC": "https://data.ipu.org/datasets/110-16.7.1-3303-SG_DMK_PARLYR_UC-446_done.xlsx",
}
FIELDS = ("age_sex_breakdown,age_sex_unavailable,age_average,total_members_in_breakdown,"
          "total_younger_45,total_younger_40,total_younger_30,min_age_member_parl,min_age_vote_elect")
BRACKETS = ("18___20", "21___30", "31___40", "41___45", "46___50", "51___60", "61___70", "71___80",
            "81___90", "91_and_over")
SERIES = ("PARLYTHN", "PARLYTHP", "PARLYTHR", "PARLMP", "PARLSP", "PARLCC")
MONTHS = [f"{year}-01" for year in range(2021, 2027)] + ["2026-12"]

type Cell = int | float | str | bool
type Summary = dict[str, Cell]
type Countries = dict[str, dict[str, dict[str, Summary]]]
type Profile = dict[str, Cell | list[list[int]]]
type Role = tuple[int, str, str, str, str, int]


class Member(TypedDict):
    age_interval: str
    gender: str
    value: int


class Entry(TypedDict):
    date_from: str
    date_to: str
    value: list[Member] | int | None


class Source(TypedDict):
    series: str
    geoAreaCode: str
    timePeriodStart: float
    value: str
    source: str
    footnotes: list[str]
    dimensions: dict[str, str]


type Fields = dict[str, list[Entry]]


def parline(*, name: str, url: str) -> dict[str, object]:
    page = json.loads(download(name=name, url=url).read_text(encoding="utf-8"))
    assert "by-nc-sa/4.0" in page["meta"]["licence"]["en"]
    return cast(dict[str, object], page)


def chambers() -> dict[str, Fields]:
    result: dict[str, Fields] = {}
    # date_range[to] is exclusive. Include the 1 December Bosnia return.
    for page in range(1, 5):
        url = (IPU + "chambers?fields=" + FIELDS + "&date_range%5Bfrom%5D=2008-01-01"
               f"&date_range%5Bto%5D=2026-12-02&page%5Bnumber%5D={page}&page%5Bsize%5D=100")
        body = parline(name=f"age-dec-{page}.json", url=url)
        assert cast(dict[str, int], body["meta"])["total"] == 313
        for row in cast(list[dict[str, object]], body["data"]):
            key = str(row["id"])
            assert key not in result and key[:2] in ISO and key[3:5] in RATIOS
            result[key] = cast(Fields, row["attributes"])
    assert len(result) == 313
    return result


def scalar(*, fields: Fields, key: str, day: str, exact: bool) -> int | None:
    entries = [item for item in fields.get(key, [])
               if (item["date_from"] == day if exact
                   else item["date_from"] <= day and (not item["date_to"] or day <= item["date_to"]))]
    if not entries:
        return None
    assert len(entries) == 1, (key, day)
    number = entries[0]["value"]
    assert number is None or (isinstance(number, int) and number >= 0)
    return number


def cohorts(*, chambers: dict[str, Fields]) -> dict[str, list[Profile]]:
    result: defaultdict[str, list[Profile]] = defaultdict(list)
    for code, fields in chambers.items():
        for entry in fields.get("age_sex_breakdown", []):
            if not entry.get("value"):
                continue
            start = str(date.fromisoformat(entry["date_from"]))
            end = entry["date_to"]
            assert not end or start <= str(date.fromisoformat(end))
            cells = {(x["age_interval"], x["gender"]): x["value"] for x in cast(list[Member], entry["value"])}
            assert len(cells) == 30 and all(isinstance(v, int) and v >= 0 for v in cells.values())
            bins = [[cells[(b, sex)] for sex in ("female", "male", "other")] for b in BRACKETS]
            for key, stop in (("total_members_in_breakdown", 10), ("total_younger_45", 4),
                              ("total_younger_40", 3), ("total_younger_30", 2)):
                assert scalar(fields=fields, key=key, day=start, exact=True) == sum(map(sum, bins[:stop]))
            assert sum(map(sum, bins)) > 0
            row: Profile = {"code": code, "from": start, "bins": bins}
            if end:
                row["to"] = end
            missing = scalar(fields=fields, key="age_sex_unavailable", day=start, exact=True)
            if missing is not None:
                row["missing"] = missing
            # The separate average-age field conflicts with the reported
            # brackets in some legislatures. Expose only the integer cells.
            result[ISO[code[:2]]].append(row)
    for profiles in result.values():
        profiles.sort(key=lambda p: (str(p["from"]), str(p["code"])), reverse=True)
    assert sum(map(len, result.values())) == 768
    return dict(result)


def monthly(*, month: str, kind: str) -> list[dict[str, object]]:
    year, m = month.split("-")
    age = kind == "age-brackets"
    if m == "12":
        file = "age-now" if age else "women-latest.json"
    else:
        file = f"age-{year}.json" if age else f"women-{year}.json"
    body = parline(name=file, url=IPU + f"reports/{kind}?month={m}&year={year}")
    assert cast(dict[str, str], body["meta"])["report_date"].startswith(month + "-01")
    return list(cast(dict[str, dict[str, object]], body["data"]).values())


def snapshots(*, chambers: dict[str, Fields]) -> Countries:
    result: Countries = {}
    for month in MONTHS:
        for record in monthly(month=month, kind="age-brackets"):
            code = str(record["chamber_code"])
            country, house = ISO[code[:2]], code[3:5]
            years = result.setdefault(country, {}).setdefault(house, {})
            # The January report lists both the suspended former National
            # Assembly and a body only established on 22 January.
            if code == "GN-LC02" and month == "2022-01":
                continue
            assert month not in years
            row: Summary = {"code": code, "name": cast(dict[str, str], record["chamber_name"])["en"]}
            years[month] = row
            if record["is_suspended_chamber"] or (country == "TUN" and month == "2023-01"):
                row["suspended"] = True
                continue
            for source, field in (("min_age_member_parl", "standAge"), ("min_age_vote_elect", "voteAge")):
                number = scalar(fields=chambers[code], key=source, day=month + "-01", exact=False)
                if number is not None:
                    assert 15 <= number <= 50
                    row[field] = number
            # Only December uses the later survey, and only for the national
            # profile. The January maps retain the SDG series published then.
            if month == "2026-12":
                for age, field in ((45, "youngShare"), (40, "earlyShare")):
                    share = record.get(f"total_younger_{age}_percentage")
                    if share is not None:
                        assert isinstance(share, (float, int)) and 0 <= share <= 100
                        day = month + "-01"
                        members = scalar(fields=chambers[code], key="total_members_in_breakdown", day=day, exact=False)
                        count = scalar(fields=chambers[code], key=f"total_younger_{age}", day=day, exact=False)
                        assert members and count is not None and abs(100 * count / members - share) <= 0.005001
                        row[field] = share
                        row[field.replace("Share", "Count")] = count
        for record in monthly(month=month, kind="women-ranking"):
            country = ISO[str(record["country_code"])]
            for house, prefix in (("LC", "lower"), ("UC", "upper")):
                code = record.get(prefix + "_chamber_code")
                if not code or record.get(prefix + "_is_suspended_chamber"):
                    continue
                total = record.get(prefix + "_chamber_current_members_number")
                women = record.get(prefix + "_chamber_current_women_number")
                if not total or women is None:
                    continue
                assert isinstance(total, int) and isinstance(women, int) and 0 <= women <= total
                snap = result[country][house][month]
                if not snap.get("suspended"):
                    assert snap["code"] == code, (country, month, code, snap["code"])
                    snap.update(serving=total, womenServingCount=women)
    return result


def sdg(*, code: str) -> list[Source]:
    name = "age-youth.json" if code == "PARLYTHR_LC" else f"sdg-{code}.json"
    url = UN + code + ("&pageSize=5000" if code == "PARLYTHR_LC" else "&pageSize=20000")
    page = json.loads(download(name=name, url=url).read_text(encoding="utf-8"))
    assert page["totalPages"] == 1 and len(page["data"]) == page["totalElements"]
    data = cast(list[Source], page["data"])
    kept = [row for row in data if str(row["geoAreaCode"]) in GEO and row["value"] != "NaN"]
    for row in kept:
        assert row["series"] == "SG_DMK_" + code
        assert row["source"] == "Inter-Parliamentary Union (IPU), Parline Database"
        assert row["dimensions"]["Reporting Type"] == "G"
    return kept


def check_ratios(*, house: str, values: list[Source]) -> None:
    # Reconcile the independent IPU workbook with the UN SDG extract,
    # including zero ratios. Both have additional aggregate geography.
    path = download(name="age-ratio" + ("0" if house == "LC" else "1") + ".xlsx", url=RATIOS[house])
    book = load_workbook(filename=path, read_only=True, data_only=True)
    by_key = {(str(row[3]), int(row[5]), str(row[10])): float(row[6])
              for row in book["Data"].iter_rows(min_row=2, values_only=True)
              if str(row[3]) in GEO and row[6] not in ("NaN", None)}
    book.close()
    assert len(by_key) == len(values) == (972 if house == "LC" else 378)
    for row in values:
        key = (str(row["geoAreaCode"]), int(row["timePeriodStart"]), row["dimensions"]["Age"])
        assert abs(by_key.pop(key) - float(row["value"])) <= 0.00005001
    assert not by_key


def add_measure(*, snap: Summary, kind: str, row: Source, country: str, year: int) -> None:
    if kind == "PARLMP":
        field = "womenRatio"
    else:
        bound = row["dimensions"]["Age"]
        assert bound == "<=45Y" or (bound == "<=40Y" and year == 2026)
        field = ("young" if bound == "<=45Y" else "early") + {"N": "Count", "P": "Share", "R": "Ratio"}[kind[-1]]
    value = float(row["value"])
    assert field not in snap and value >= 0
    if field.endswith("Count"):
        assert int(value) == value
        snap[field] = int(value)
    elif field.endswith("Share"):
        assert value <= 100
        snap[field] = value
    else:
        if country == "TKM" and year == 2023 and field == "youngRatio":
            # The ratio's footnote references an unrelated 2003 legislature.
            assert "2003" in row["footnotes"][0]
            return
        assert value <= 2
        snap[field] = value


def offices(*, data: Countries) -> dict[str, list[Role]]:
    roles: defaultdict[str, list[Role]] = defaultdict(list)
    type Match = tuple[str, int, str, str, str]
    above_40: defaultdict[Match, int] = defaultdict(int)
    above_45: defaultdict[Match, int] = defaultdict(int)
    for house in ("LC", "UC", "JC"):
        for kind in (SERIES if house != "JC" else ("PARLCC",)):
            entries = sdg(code=kind + "_" + house)
            if kind == "PARLYTHR":
                check_ratios(house=house, values=entries)
            for row in entries:
                country = GEO[str(row["geoAreaCode"])]
                year = int(row["timePeriodStart"])
                month = f"{year}-01"
                snap = data[country]["LC" if house == "JC" else house][month]
                if snap.get("suspended"):
                    continue
                if kind not in ("PARLCC", "PARLSP"):
                    add_measure(snap=snap, kind=kind, row=row, country=country, year=year)
                    continue
                n = int(row["value"])
                dim = row["dimensions"]
                sex = {"MALE": "M", "FEMALE": "F", "_U": "?", "_X": "-"}[dim["Sex"]]
                age = dim["Age"]
                topic = dim["Parliamentary committees"] if kind == "PARLCC" else "SPEAKER"
                key = (country, year, house, topic, sex)
                # The 2026 release reports the same chairs/speakers at two
                # age cutoffs. Validate the matching groups. Retain one set.
                if age in ("41+", "<=40Y"):
                    assert year == 2026
                    above_40[key] += n
                    continue
                if age in ("46+", "<=45Y"):
                    above_45[key] += n
                assert age in ("<=45Y", "46+", "_U", "_X") and 0 <= n <= 3
                if sex == "-":
                    assert age == "_X"
                    assert n == 0 or "Vacant" in row["footnotes"][0]
                    if n == 0 and kind == "PARLCC":
                        assert "no committee" in row["footnotes"][0].lower()
                roles[country].append((year, house, topic, sex, age, n))
    assert all(above_45[k] == n for k, n in above_40.items())
    for source in roles.values():
        assert len(set(source)) == len(source)
        source.sort()
    return dict(roles)


def main() -> None:
    history = chambers()
    profiles = cohorts(chambers=history)
    data = snapshots(chambers=history)
    roles = offices(data=data)
    paths = {country: {"profiles": profiles.get(country, []), "roles": roles.get(country, [])}
             for country in sorted(set(data) | set(profiles) | set(roles))}
    print(f"{len(data)} places · {len(profiles)} with legislative age returns · {sum(map(len, roles.values()))} office rows")
    save(name="representation", data=dict(sorted(data.items())))
    save(name="members", data=paths)


if __name__ == "__main__":
    main()
