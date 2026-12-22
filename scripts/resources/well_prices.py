# /// script
# requires-python = ">=3.13"
# dependencies = ["pymupdf","openpyxl"]
# ///
"""Original Q1 special-question tables, not forecasts of realized oil prices.
The US Federal Reserve Bank of Dallas also publishes a retrospective workbook.
Check the two releases independently and retain both discrepancies.
"""

import re

import openpyxl
import pymupdf
from sources import DEST, source, write

BASE = "https://www.dallasfed.org/"
PRICES = BASE + "-/media/documents/research/surveys/des/documents/breakeven.xlsx"
REPORT = BASE + "-/media/documents/research/surveys/des/2016/1601/des1601.pdf"
HASHES = [
    "890f1f9e1b55781df86d363d607e92d724b8590dd7082259d6cb39e2da33ab8d",
    "af0caf47a7db406900dcd312766ef0b3be16ecedc5b90c8bee09dfb43a36b75e",
    "dcaa62d3d6e567f0b8eb9035a8745ba6b28d77d5d1e5d314103c925e3590cbb0",
    "a18a7825aba7422b085932cb86939f63199476b8e59686dfaae88a95f92745b9",
    "554fad39055ee55b4aa10786d9b692fa5ee7cab9a57a09b0bd699ef922a4a00b",
    "83270551370a28eaf0e50463e0ab56b2f78bb07830050351e72f0cfa00eaf1a3",
    "fbdf862fb839d06d14d065e6da37f06218899cbf7ca7c12f33678c3d035ab667",
    "27c8ecf8124534fac07c954d7ebccfb96ae79191b383689b1d0334b1d0e9a493",
    "a5d2c2f8b37b7422804295340af949a111d918f1c0f401758f4c97f6d5d2c2d9",
    "33d36bbcdcdd32fe5f27154f749b795fee55c922624ca19b05ca650e6909b7f7",
]
LABELS = {
    "Permian Basin – Midland": "Permian · Midland",
    "Eagle Ford": "Eagle Ford",
    "Permian Basin – Delaware": "Permian · Delaware",
    "Other U.S. (Shale)": "Other US shale",
    "Other U.S. (Nonshale)": "Other US nonshale",
    "Permian Basin – Other": "Permian · other",
    "Permian (Central Platform)": "Permian · Central Platform",
    "Oklahoma – SCOOP/STACK": "Oklahoma · SCOOP/STACK",
    "Bakken": "Bakken",
}
ALIASES = {
    "Other U.S. (Non-shale)": "Other U.S. (Nonshale)",
    "Other U.S. (non-shale)": "Other U.S. (Nonshale)",
    "Other U.S. (shale)": "Other U.S. (Shale)",
    "Permian (Midland)": "Permian Basin – Midland",
    "Permian (Delaware)": "Permian Basin – Delaware",
    "SCOOP/STACK": "Oklahoma – SCOOP/STACK",
}


def main() -> None:
    series = source(
        name="dallas.xlsx",
        url=PRICES,
        digest="6699952b2e0f7a065dd089e6c7288e9b33990bcef7e83b24876497643eb96721",
    )
    original = source(
        name="dallas-16.pdf",
        url=REPORT,
        digest="5a12a31a5689e261dc3f80557343d34e4b9fb3a1790d1d326147fb36b5c4fa08",
    )
    with pymupdf.open(original) as pdf:
        page = " ".join(pdf[1].get_text().split())
    early = re.findall(r"entire sample was (?:approximately )?\$(\d+) per barrel", page)
    assert early == ["34", "54"]
    history = [list(sheet.values) for sheet in openpyxl.load_workbook(series, data_only=True)]
    assert [s[12][1] for s in history] == [29, 54]
    initial = []
    for i in range(18, 25):
        old, new = [s[i] for s in history]
        assert old[0] == new[0] and old[1] < new[1]
        if old[0] == "Permian Basin":
            # 2016 Basin equals the Permian-all row. Do not list the region twice.
            assert [old[1], new[1]] == [s[14][1] for s in history]
            continue
        initial.append({"name": old[0], "operate": {"mean": old[1]}, "drill": {"mean": new[1]}})
    years = []
    mismatch = []
    extra = []
    for short, digest in enumerate(HASHES, 17):
        year = 2000 + short
        folder = "~" if short in [21, 22] else "-"
        survey = "DES" if short >= 23 else "des"
        url = (
            BASE
            + f"{folder}/media/Documents/research/surveys/{survey}/{year}/{short}01/des{short}q1_charts.xlsx"
        )
        release = source(name=f"dallas-{short}.xlsx", url=url, digest=digest)
        workbook = openpyxl.load_workbook(release, data_only=True)
        groups = {}
        for question, kind in enumerate(("operate", "drill")):
            prior = history[question]
            refs = {r[0]: r[short - 15] for r in prior[4:12]}
            rows = [
                tuple(v for v in row if v is not None)
                for row in workbook[f"Special Question {question + 1}"].values
            ]
            assert ("operating expenses" if question == 0 else "profitably drill") in rows[0][0]
            assert rows[2][:4] == ("Play", "Average", "Minimum", "Maximum")
            assert rows[2][5] == "Number of Responses"
            records = [r for r in rows[3:] if len(r) == 6]
            assert len(records) in (6, 7)
            total = sum(r[5] for r in records)
            if short > 17:
                assert ("Total", total) in rows
            for key, avg, low, high, spread, count in records:
                assert isinstance(count, int) and count >= 4
                assert low <= avg <= high and abs(high - low - spread) < 0.001
                normalized = ALIASES.get(key, key)
                name = LABELS[normalized]
                if normalized not in refs:
                    extra.append((year, name))
                elif refs[normalized] != avg:
                    mismatch.append((year, name, kind, avg, refs[normalized]))
                group = groups.setdefault(name, {"name": name})
                assert kind not in group
                group[kind] = {"mean": avg, "min": low, "max": high, "n": count}
        assert all(set(r) == {"name", "operate", "drill"} for r in groups.values())
        years.append({"year": year, "source": url, "rows": list(groups.values())})
    assert mismatch == [(2018, "Other US nonshale", "drill", 54.76, 40.13)]
    assert extra == [(y, "Bakken") for y in (2018, 2018, 2020, 2020)]
    write(
        path=DEST / "well-prices.json",
        data={
            "years": years,
            "first": {"source": REPORT + "#page=2", "operate": int(early[0]), "rows": initial},
        },
    )


if __name__ == "__main__":
    main()
