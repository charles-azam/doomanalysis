from io import BytesIO
from zipfile import ZipFile

import pytest

from doom_pipeline.networks import PRODUCTS, VERSION, YEARS, dollars, read


def test_solar_inputs_stay_separate() -> None:
    codes = ("280461", "854142", "854143")
    archive = BytesIO()
    with ZipFile(file=archive, mode="w") as fixture:
        fixture.writestr(zinfo_or_arcname=f"country_codes_V{VERSION}.csv",
                         data="country_code,country_iso3\n1,AAA\n2,BBB\n")
        fixture.writestr(zinfo_or_arcname=f"product_codes_HS22_V{VERSION}.csv",
                         data="code,description\n" + "".join(f"{hs},Label {hs}\n" for hs in PRODUCTS))
        for year in YEARS:
            fixture.writestr(zinfo_or_arcname=f"BACI_HS22_Y{year}_V{VERSION}.csv",
                             data="t,i,j,k,v,q\n" + "".join(
                                 f"{year},1,2,{hs},{year}.{hs[-3:]},NA\n" for hs in PRODUCTS))
    with ZipFile(file=archive) as source:
        data = read(source=source)
    for hs in codes:
        assert data[hs]["label"] == f"Label {hs}"
        assert data[hs]["years"] == {
            year: [("AAA", "BBB", year * 1000 + int(hs[-3:]))] for year in YEARS
        }


def test_values() -> None:
    assert dollars(value="0.001") == 1
    assert dollars(value="100.15000000001") == 100150
    for invalid in ("0", "-1", "3.0005", "NA"):
        with pytest.raises(ValueError):
            dollars(value=invalid)
