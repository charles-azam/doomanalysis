"""OECD published tables for trust, participation and perceived influence.

uv run --python 3.13 --with openpyxl --with pypdf==7.4.2 scripts/relations/opinion.py

Only the published statistical annexes and Excel StatLinks are used. No
respondent records. Run after politics.py, which produces the separately
sourced Government at a Glance 2025 tables for 2021/23.
"""
import gzip
import json
import re
from collections import Counter
from hashlib import sha256
from pathlib import Path
from typing import TypedDict

from openpyxl import load_workbook
from pypdf import PdfReader

from common import COUNTRIES, OUT, download, save

# Survey year, PDF page, StatLink, workbook hash, fields after the country
# code. An underscore deliberately omits an unused or duplicate column.
SHEETS = [
    (2021, 38, "eg4y1i", "f9caae3a1331217484ed3b75363642b5fa3f10677239d85e519429d7c1316be3",
     "policeTrust"),
    (2021, 40, "gwa9bk", "0c94f143c72beea11bb5a915f8176b3eda77e1dabfd12df189ffc4bc664d778c",
     "_ partiesTrust"),
    (2021, 54, "ciylf9", "7afc3d2e236a14bbb4f1cc5b5c114cbdaafcb69a827470ee6abe02bcbbc74469",
     "young middle old"),
    (2021, 55, "w0t9xd", "ec2622d3aef5eedaf5c6d0e237f031886d4d5a5a63ffffe9778c7be7947dada7",
     "womenTrust menTrust"),
    (2021, 60, "wd6tuc", "efd11fe3aa0a71efd6fedf8b7d0883c1716875a6b9a0f27202cfef994ae32247",
     "say silent"),
    (2023, 28, "h9i15m", "078fc63899d972778e6df123777d4c6f09bb5d98c81619a863a2b5eb8d890856",
     "_ _ _ _ _ _ _ policeTrust partiesTrust"),
    (2023, 50, "ckosy7", "5a42019d0194ce0e2465140715eca639e7087d01b65f4db0c0aa5385cdc5b048",
     "say silent capable hesitant"),
    (2023, 53, "l62zfc", "9e49953c6e307b7bcd876780bafa37c2c0899dec3671d90d0020d3d1f9831a1e",
     "votePower voteOther"),
    (2023, 55, "v37jsc", "c4587639eda2e0f120117b39b1ec2d88254bb5aa8bd60ba6734ec47dd24756d8",
     "worried secure"),
    (2023, 58, "7xsojw", "59dfec61f3450feaa0918fcdded56634ca78dcf53b6a154ca483d3efca1d3f01",
     "menTrust womenTrust"),
    (2023, 60, "t0r4bv", "c075da5017a6a949ac45fe32dcca6bdc9d251209fb9a882c110984e50ae9a69f",
     "young old"),
    (2023, 112, "u1yloc", "854d321bf80683d04a30effdd2c709a75a4c1f5d65d819398c2de5194d5ebcc6",
     "meeting consumer contact petitions consult social run demonstrate volunteer localVote"),
    (2025, 22, "o6f0r3", "24103b2fcddbc7cd33aa9005d978538bbc3576c2b83199fb86bf6a105f2133be",
     "government neutral low unsure"),
    (2025, 30, "acfh09", "4e7af1bd9f71f4bfda06f9ed82960598b79ae4603a52a569c36c4f37f36b95b5",
     "_ data"),
    (2025, 36, "7tcjw5", "1a22e39255a0d77f04bcb7681e4d3dcc0a463706ec57919a09eb0d04762a6cbd",
     "_ _ justice policeTrust"),
    (2025, 37, "eqvwcn", "25974f18e833520416c2b1aac72bc33f5f60839ef58ba157d376b893fba86d13",
     "_ local service"),
    (2025, 51, "tnev2f", "c868b99c71fc7623c0358d1fbbd97d6ba59e66230ae931f56a6120e9c666d8c4",
     "say silent capable hesitant"),
    (2025, 52, "zcp9m0", "a8c2ffa4608c577f67678818a16ab9f9ff0306f7e6f30446ab2d266804d141ce",
     "votePower voteOther"),
    (2025, 56, "nh9x2p", "e48d8c37ce6ad6d621db193fbfea5d6996ec14c2c415d704db20594bc067fb75",
     "worried secure"),
    (2025, 58, "hxepka", "3189f9460f21ea5494b0f9cc6ff39f051778a3056b631b812383d1d51faa7f1d",
     "belong outside"),
    (2025, 60, "a06lyr", "df546ecc0591a1f084990256b3a29a156bb125088315900259ed73c5dbaa3871",
     "menTrust womenTrust"),
    (2025, 133, "uk06vz", "7d25500f0a39ed34293ab9e3dbc944ca50b69da8e1d1b97b597854e1f29f587c",
     "vote consumer contact referendum petitions social"),
    (2025, 134, "w4bi93", "89e959b6880d53512a5ce685ed4bc60bdfa890c307e2c3d2b389b789d83f4460",
     "influence"),
    (2025, 135, "6308tk", "a0fbea11e66aada5d8aa5c64ef90dc2e09bac9db3ca33c37b3ade615d722e77f",
     "voice confidence"),
    (2025, 149, "nmskjr", "d6a2141941a2660f5ce31dddce5cadb4ffdebe0a1d2ca46e8df4d2511b97562b",
     "parliament _ partiesTrust"),
    (2025, 155, "95hkau", "f8967b21eefd6b6e9a8eb9add69fd34bd5f9491b356b715fbf11b78bb0bf52f5",
     "_ _ youngHouse oldHouse"),
]
METHODS = {
    2021: ("tech21.pdf", "https://www.oecd.org/content/dam/oecd/en/publications/reports/2022/07/survey-design-and-technical-documentation-supporting-the-2021-oecd-survey-on-drivers-of-trust-in-government-institutions_517a9932/6f6093c5-en.pdf",
           "a5715b03c5e3c5c94b2cf9b32c8fc36916d020e5d415b64778b03a93ad4f32d8", [11]),
    2023: ("oecd23.pdf", "https://www.oecd.org/content/dam/oecd/en/publications/reports/2024/07/oecd-survey-on-drivers-of-trust-in-public-institutions-2024-results_eeb36452/9a20554b-en.pdf",
           "3d39e8e4a6bb987f9a13eb9d5e53670a410c5288eb5993571178c8dfb8da2593", [157]),
    2025: ("oecd25.pdf", "https://www.oecd.org/content/dam/oecd/en/publications/reports/2026/06/results-of-the-2025-oecd-survey-on-drivers-of-trust-in-public-institutions_96323a65/9eb63fec-en.pdf",
           "6a477383c8b04bd3db47565765090fa39f8800be04658eecb729d02a0f72a7cf", [166, 167]),
}
INFLUENCE = {
    "Attending a townhall meeting": "townhall",
    "Boycotting products": "consumer",
    "Contacting a politician": "contact",
    "Creating or signing a petition": "petitions",
    "Participating in a public consultation": "consult",
    "Posting/forwarding political content": "social",
    "Running/holding office": "run",
    "Striking": "strikeAction",
    "Taking part in a protest": "demonstrate",
    "Volunteering": "volunteer",
    "Voting in elections": "vote",
    "Voting in referendum": "referendum",
}


class Sample(TypedDict):
    count: int
    field: str
    page: int


class Release(TypedDict):
    page: int
    stat: str


type Sources = dict[str, dict[int, Release]]
type Places = dict[str, dict[int, dict[str, float]]]
type Samples = dict[str, dict[int, Sample]]


def checked(*, name: str, url: str, digest: str) -> Path:
    file = download(name=name, url=url)
    assert sha256(file.read_bytes()).hexdigest() == digest, f"Source changed. Recheck {name}."
    return file


def samples() -> Samples:
    places: Samples = {}
    countries = {name: code for code, name in COUNTRIES.items()} | {"Slovak Republic": "SVK"}
    for year, (name, url, digest, pages) in METHODS.items():
        reader = PdfReader(stream=checked(name=name, url=url, digest=digest))
        for page in pages:
            text = reader.pages[page - 1].extract_text().replace("–", "-")
            if year == 2021:
                pattern = r"^([A-Z]{3}) [^\d\n]+ (\d{4}) [^\d]+?(\d\d?(?: [A-Z][a-z]{2})?(?: 20\d\d)? - \d\d? [A-Z][a-z]{2} 20\d\d)"
            else:
                pattern = r"^([A-Za-z ]+?) +(\d[, ]?\d{3}|\d{3}) [^\d]+?(\d\d? [A-Z][a-z]{2} - \d\d? [A-Z][a-z]{2})"
            for row in re.finditer(pattern, text, re.M):
                code = row[1] if year == 2021 else countries[row[1]]
                assert code in COUNTRIES and year not in places.get(code, {})
                n = int(re.sub(r"\D", "", row[2]))
                field = row[3].replace(" - ", " – ") + ("" if year == 2021 else " " + str(year))
                places.setdefault(code, {})[year] = Sample(count=n, field=field, page=page)
        series = [r[year] for r in places.values() if year in r]
        print(year, len(series), "country samples", sum(s["count"] for s in series), "respondents")
        assert len(series) == {2021: 22, 2023: 30, 2025: 38}[year]
    return places


def add_sheet(*, year: int, page: int, stat: str, digest: str, columns: str,
              surveys: Samples, places: Places, sources: Sources) -> None:
    name = f"gov{year % 100}-{page}.xlsx" if year < 2025 else {
        52: "oecdparties.xlsx", 133: "oecdact.xlsx"
    }.get(page, f"gov{page}.xlsx")
    file = checked(name=name, url="https://stat.link/" + stat, digest=digest)
    rows = load_workbook(filename=file, read_only=True, data_only=True).worksheets[0].values
    index = int(year == 2025 and page != 22)
    for row in rows:
        code = str(row[index]).strip()
        if not re.fullmatch(r"[A-Z]{3}", code):
            continue
        if year not in surveys.get(code, {}):
            # Two OECD files include additional codes without corresponding
            # sample metadata in the survey release. They stay unreported.
            assert year == 2025 and page in {133, 149} and code in {"ECU", "GTM", "PRY", "DOM"}
            continue
        if year == 2021 and page in {54, 55}:
            # OECD uses civil service as a proxy in these two places, and a
            # wider 18–34 group in Ireland. Do not mix those comparisons.
            if code in {"MEX", "NZL"} or (page == 54 and code == "IRL"):
                continue
        record = places.setdefault(code, {}).setdefault(year, {})

        def insert(*, key: str, percentage: float) -> None:
            assert 0 <= percentage <= 100 and key not in record, (code, year, page, key)
            record[key] = round(percentage, 2)
            sources.setdefault(key, {})[year] = Release(page=page, stat=stat)

        if columns == "influence":
            key = "influence." + INFLUENCE[row[2]]
            assert abs(sum(row[3:8]) - 1) < 0.0003
            # Significant or moderate perceived influence on government.
            insert(key=key, percentage=(row[3] + row[4]) * 100)
            continue
        for key, raw in zip(columns.split(), row[index + 1:]):
            if key == "_" or raw is None:
                continue
            assert isinstance(raw, (int, float))
            insert(key=key, percentage=raw if year == 2021 else raw * 100)


def build() -> None:
    surveys = samples()
    base: dict[str, dict[str, dict[str, float]]] = json.loads(gzip.decompress(
        (OUT / "trust.json.gz").read_bytes()))
    places: Places = {code: {int(y): values for y, values in entries.items()} for code, entries in base.items()}
    sources: Sources = {}
    for year, page, stat, digest, keys in SHEETS:
        add_sheet(year=year, page=page, stat=stat, digest=digest, columns=keys,
                  surveys=surveys, places=places, sources=sources)
    assert set(places) == set(surveys)
    for code, waves in places.items():
        assert set(surveys[code]) == set(waves)
        for year, row in waves.items():
            if "government" in row:
                assert abs(100 - sum(row[k] for k in ("government", "low", "neutral", "unsure"))) < .21
                assert "say" in row and "silent" in row
            if year == 2025:
                assert "vote" in row and "parliament" in row
    assert "votePower" not in places["NZL"][2025]
    assert "belong" not in places["FRA"][2025]
    assert "young" not in places["IRL"][2021]
    assert "menTrust" not in places["NZL"][2021]
    for year in METHODS:
        print(year, Counter(k for d in places.values() for k in d.get(year, {})))
    save(name="opinion", data={"places": places, "sources": sources, "samples": surveys})


if __name__ == "__main__":
    build()
