"""Sweden's register turnout, nominations and elected candidates. SCB, 22 Dec 2026.

The election-day register, residential address on 31 December, full electoral roll,
and candidates are separate populations. Never derive vote counts from rounded rates.
"""

import json
from urllib.parse import quote

from source import source, write

API = "https://statistikdatabasen.scb.se/api/v2/tables"
DIGESTS = {
    5107: "9e0ed41646aee40854d2d48dbf0779784189f3962a2b203a48d495d748de9894",
    5421: "93f6d05d4b819b66a548b4b43a2f8bdc3740c2edeed222eb7252a69be52b97b5",
    5422: "363155bd7854d7178e1556e591603f0ec61f8378889ef97dbbb664cd2610e987",
    5252: "da73eec4b5a90772cd22ae8a127d2dedf66de076c6df8c62b5f476fe430df3d2",
    2144: "b3816d51254863f93a15e0a99baea8f60c0d6b261b2d060eacc1d3f6b6092c1a",
    5597: "18723a5dd471d571d34aedc2aefb86e3e1d9e9f5148556b38b67088a532c8c87",
    5598: "78ae3ad54ae72fb8ba4706052a863eb11f1537fdf8d44ae1e8e391485174eaa3",
    2153: "96f75bb4b376a25ab36578d05ca110d7075cf55f0fda71c9ff08d8f29253dadd",
    697: "a3e815e66cff8ebee3c33646afb536255e67821ac88fd4005ab47ccc9b56f110",
    2707: "0dee4aed6a008158040dcdcd04b25198e5906d0e5877ec265d9b45be247efdab",
    3534: "96cea8ef5e7618578339de1713cd13ce1a4602a9191af666fb00bc8c5dca7a40",
    2171: "97902633f889ac7da738cf3d95432fcfc241ddf07503cd01d70ed0371dd3c79d",
    2019: "6904cce3222993bfe20482a4892ede3e46f1db7400466298c5c3ab15a3e08a01",
    4255: "94add62a92edfe1c4297f5f1b30109d114c37d3e124c588bbe853bb11c5c85cc",
    4268: "c73538538a7454f54acda53e4ee9d69d77fe4ca8185a11ab64ca3926a5db682b",
    5211: "7d08404737f3889f56e4404d0a4446f3154e3202202d473f37b00df1a5c4c33c",
}
TABLES = {
    # vote study, candidates by party, candidates by assembly, full roll
    "parliament": (5107, 5252, None, 3534),
    "region": (5421, 2144, 2153, 2171),
    "municipality": (5422, 5597, 5598, 2019),
}
GROUPS = ("samiu", "inrfodd", "utrfodd", "samald", "18-29", "30-49", "50-64", "65+")
STATUS = ("sammed", "svmedb", "utlmed")
INTEGRATION = ("TOT", "SE", "NEXS", "EUEESXN", "VXEUEES", "SAMUTF", "010", "020", "INT040", "INT050")
SEX = {"T": ("1+2", "010"), "M": ("1", "020"), "F": ("2", "030")}
YEARS = ("2018", "2022")
BEFORE = ("1991", "1994", "1998", "2002", "2006", "2010", "2014")
CANDIDATES = (2144, 2153, 5252, 5597, 5598)
# County years in TAB5421 use region codes with L, except Dalarna, 20LG.
NUTS = {
    "01": "SE110", "03": "SE121", "04": "SE122", "05": "SE123", "06": "SE211",
    "07": "SE212", "08": "SE213", "09": "SE214", "10": "SE221", "12": "SE224",
    "13": "SE231", "14": "SE232", "17": "SE311", "18": "SE124", "19": "SE125",
    "20": "SE312", "21": "SE313", "22": "SE321", "23": "SE322", "24": "SE331", "25": "SE332",
}
type Value = int | float | None
type CountPair = tuple[Value, Value]


def axes(*, number: int) -> tuple[str, ...]:
    if number in CANDIDATES:
        return "Kon", {2153: "Landsting", 5598: "Kommun"}.get(number, "Parti"), "BakgrVar"
    if number in (5107, 5421, 5422):
        return "Region", "Kon", "BakgrVar"
    if number in (4255, 4268, 5211):
        return "Region", "Bakgrund", "Kon"
    if number in (2171, 2019):
        return "Region", "Medborgarskap"
    if number == 697:
        return "Val", "InrikesUtrikes", "Kon"
    return ("Region",)


class Table:
    def __init__(self, *, number: int) -> None:
        self.number = number
        self.axes = (*axes(number=number), "ContentsCode", "Tid")
        values = {d: "*" for d in self.axes}
        if number == 5598:
            values.update(BakgrVar="18-29,30-49,50-64,65+,samald,inrfodd,utrfodd,samiu", Tid="2018,2022")
        query = "&".join(f"valuecodes%5B{d}%5D={quote(v, safe='*')}" for d, v in values.items())
        path = source(
            name=f"SEVoteData{number}",
            url=f"{API}/TAB{number}/data?lang=sv&outputFormat=json-stat2&{query}",
            sha=DIGESTS[number],
        )
        t = json.loads(path.read_bytes())
        assert tuple(t["id"]) == self.axes
        self.values: list[Value] = t["value"]
        self.indices: dict[str, dict[str, int]] = {
            k: v["category"]["index"] for k, v in t["dimension"].items()
        }
        self.labels: dict[str, dict[str, str]] = {
            k: v["category"]["label"] for k, v in t["dimension"].items()
        }
        self.fields = list(self.indices["ContentsCode"])
        self.updated: str = t["updated"][:10]
        # Check positions once before using the field at the pinned index.
        fields = list(self.labels["ContentsCode"][k] for k in self.fields)
        if number in CANDIDATES:
            assert fields[0] == "Antal nominerade" and fields[4] == "Antal valda"
        if number in (5107, 5421, 5422):
            assert fields == ["Röstberättigade, antal", "Röstande, andel i procent"]
        if number in (2707, 4255, 4268, 5211):
            assert len(fields) == 3 and all(
                key in label for key, label in zip(("riksdag", "region", "kommun"), fields, strict=True)
            )
        assert all(flag == ".." and self.values[int(i)] is None for i, flag in t.get("status", {}).items())

    def cell(self, *, keys: tuple[str, ...], year: str, column: int = 0) -> Value:
        i = 0
        for d, code in zip(self.axes, (*keys, self.fields[column], year), strict=True):
            i = i * len(self.indices[d]) + self.indices[d][code]
        return self.values[i]


def candidate_counts(*, table: Table, sex: str, code: str, year: str) -> list[CountPair]:
    def pair(*, group: str) -> CountPair:
        keys = (SEX[sex][1], code, group)
        return table.cell(keys=keys, year=year), table.cell(keys=keys, year=year, column=4)

    return [pair(group=g) for g in GROUPS]


def check_birth_history(*, table: Table, ballot_id: str, reference: Table) -> None:
    # TAB697 is a separate summary by sex. The party and council tables agree with
    # one another and include the Haninge recount on 1 Sep 2023. Keep the
    # conflicting regional and municipal series visible in the audit instead of silently mixing them.
    conflicts: dict[str, tuple[CountPair, CountPair]] = {}
    code = {"parliament": "R", "region": "L", "municipality": "K"}[ballot_id]
    for year in reference.indices["Tid"]:
        main = candidate_counts(table=table, sex="T", code="TOTALT", year=year)[2]
        totals = [
            sum(int(reference.cell(keys=(code, "23", sex), year=year, column=c)) for sex in ("1", "2"))
            for c in (0, 2)
        ]
        other = totals[0], totals[1]
        if main != other:
            conflicts[year] = (main, other)
    assert conflicts == {
        "parliament": {},
        "region": {"2014": ((1283, 140), (1285, 140)), "2018": ((1384, 139), (1400, 139))},
        "municipality": {"2022": ((5361, 1043), (5361, 1042))},
    }[ballot_id], conflicts


def official(*, ballot_id: str, tables: dict[int, Table], index: int, year: str) -> CountPair:
    table = tables[TABLES[ballot_id][3]]
    if ballot_id == "parliament":
        eligible = table.cell(keys=("00",), year=year)
    else:
        area = "00L" if ballot_id == "region" else "00"
        eligible = sum(int(table.cell(keys=(area, key), year=year)) for key in ("svenska", "utländska"))
    return eligible, tables[2707].cell(keys=("00",), year=year, column=index)


def ballot(*, ballot_id: str, tables: dict[int, Table], index: int) -> dict[str, object]:
    v, p, a, r = TABLES[ballot_id]
    vote, parties = tables[v], tables[p]
    assembly = tables[a] if a else None
    check_birth_history(table=parties, ballot_id=ballot_id, reference=tables[697])
    if ballot_id == "region" and assembly:
        for y in BEFORE:
            assert candidate_counts(table=parties, sex="T", code="TOTALT", year=y)[2] == candidate_counts(
                table=assembly, sex="T", code="00", year=y
            )[2]
    names = tables[5422].labels["Region"]
    municipality = {key for key in names if len(key) == 4}
    county = {key for key in names if key != "00" and len(key) == 2}
    assert len(municipality) == 290 and county == set(NUTS)
    assert set(tables[5211].indices["Region"]) == municipality == set(tables[5598].indices["Kommun"]) - {"00"}
    assert set(tables[4268].indices["Region"]) == county
    regional = ballot_id == "region"
    candidate_keys = dict(parties.labels["Parti"])
    del candidate_keys["TOTALT"]

    def election_row(*, sex: str, year: str) -> dict[str, object]:
        def by_area(*, area: str) -> dict[str, object]:
            county_ballot = area in county and regional
            code = area + ("LG" if area == "20" else "L") if county_ballot else area
            missing = regional and area[:2] == "09"
            key = SEX[sex][0]
            supplement = tables[4255 if area == "00" else 4268 if area in county else 5211]

            def roll(*, group: str) -> CountPair:
                if missing or (ballot_id == "parliament" and group in STATUS):
                    return None, None
                keys = (code, key, group)
                return vote.cell(keys=keys, year=year), vote.cell(keys=keys, year=year, column=1)

            def extra(*, group: str) -> Value:
                rate = supplement.cell(keys=(area, group, key), year=year, column=index)
                assert rate is None or (not missing and 0 <= rate <= 100)
                return rate

            row: dict[str, object] = {
                "turnout": [roll(group=g) for g in (*GROUPS, *STATUS)],
                "december": [extra(group=g) for g in INTEGRATION],
            }
            if area == "00":
                counts = candidate_counts(table=parties, sex=sex, code="TOTALT", year=year)
                if assembly:
                    assert counts == candidate_counts(table=assembly, sex=sex, code=area, year=year)
                row["office"] = counts
            elif assembly and (county_ballot or (ballot_id == "municipality" and area in municipality)) and not missing:
                row["office"] = candidate_counts(table=assembly, sex=sex, code=code, year=year)
            return row

        for g in (*GROUPS, *STATUS):
            if g not in vote.indices["BakgrVar"]:
                continue
            rolls = [
                vote.cell(keys=(s, SEX[sex][0], g), year=year)
                for s in vote.indices["Region"] if s not in municipality and s != "00"
            ]
            if None not in rolls:
                assert sum(rolls) == vote.cell(keys=("00", SEX[sex][0], g), year=year)
        return {
            "areas": {area: by_area(area=area) for area in names},
            "parties": {code: candidate_counts(table=parties, sex=sex, code=code, year=year) for code in candidate_keys},
        }

    return {
        "names": names, "nuts": NUTS, "parties": candidate_keys,
        "sources": {k: tables[k].updated for k in (v, p, a, r, 2707, 4255, 4268, 5211) if k},
        "official": {year: official(ballot_id=ballot_id, tables=tables, index=index, year=year) for year in (*YEARS, "2026")},
        "history": {
            sex: {year: candidate_counts(table=parties, sex=sex, code="TOTALT", year=year) for year in BEFORE}
            for sex in SEX
        },
        "periods": {year: {sex: election_row(sex=sex, year=year) for sex in SEX} for year in YEARS},
    }


def main() -> None:
    tables = {k: Table(number=k) for k in DIGESTS}
    write(name="sweden-votes", payload={
        ballot_id: ballot(ballot_id=ballot_id, tables=tables, index=i) for i, ballot_id in enumerate(TABLES)
    })


if __name__ == "__main__":
    main()
