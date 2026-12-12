# WTO requests for consultations

[Historical docket](https://doomanalysis.com/disputes/) · [Egypt and Türkiye](https://doomanalysis.com/disputes/?country=EGY&other=TUR) · [Docket CSV](https://doomanalysis.com/disputes.csv)

## Source and reuse

Chad P. Bown and Kara M. Reynolds (2014), [WTO Trade Flows and Trade Disputes](https://datacatalog.worldbank.org/search/dataset/0040667/wto-trade-flows-and-trade-disputes), World Bank, dataset 0040667. The catalog lists 1995–2011, file last updated 15 September 2018 and metadata dated 19 January 2023. [July 2014 workbook in a ZIP](https://datacatalogfiles.worldbank.org/ddh-published-v2/0040667/1/DR0050703/bown-reynolds-tftd-july-2014-database_0.zip) · [Research paper and definitions, appendix tables A2–A5](https://documents1.worldbank.org/curated/en/100881468322777701/pdf/WPS6979.pdf#page=48). Accessed 12 December 2026.

The World Bank lists this specific research dataset under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with [the Bank’s additional terms](https://datacatalog.worldbank.org/public-licenses?fragment=cc-by). Doom Analysis selected columns, joined sheets, grouped goods, shortened topic labels and counted requests. The extract and CSV carry the attribution and license. Each docket links to its WTO case page for the full title and proceedings. No WTO website database, title list, logos or narratives are reproduced. The [WTO website’s terms](https://www.wto.org/english/info_e/copyrights_permissions_e.htm) distinguish unrestricted official documents from other materials. A later extension needs verified reuse terms of its own.

## Rebuild

Run from the root of the repository.

```sh
uv run pipeline/doom_pipeline/disputes.py --cache /private/tmp/atlas-disputes
node --experimental-strip-types --test tests/disputes.test.ts
```

The Python 3.13 script pins xlrd 2.0.2 and checks the published ZIP against SHA-256 `631190a08ed744c4481ba9627c4a34ca8fa4524af11dbe72254aab8245cbadbd` before reading. An independent download to an empty cache reproduced `src/data/atlas/disputes.json` with SHA-256 `6a873615db3440333df01b30a7aa811604414903814f2a99a784ab67ff04f741`. Before changing the digest, review licensing, source dates, completeness, joint complainants and all unmatched member codes. The page uses atlas place names and links, and broad product headings from the atlas trade extract. The 2024 trade values do not enter the historical docket.

## Unit and interpretation

* The unit is a distinct `DS_NO` from WTO_MASTER. Preserve `INIT_DATE`, the date consultations were requested, using the workbook’s Excel calendar. Preserve `RESP_CODE` and the author-coded `Topic`. Count requests in that calendar year. Use all 427 docket numbers from DS1 through DS427. Separate filings can address the same measure. Do not collapse them to the authors’ common-case number, add subsequent procedural steps, or infer a finding of wrongdoing.
* Retain each WTO_PARTNERS row with `COMP_DUMMY = 1`. A third party alone is outside the sample. Require one or more distinct complainants and one separate respondent. Seven dockets name more than one complainant. A joint request appears once in a filtered count if it meets the criteria. An opposing member is always on the other side. The denominator for a filing count is dockets, regardless of how many members joined. There are 455 complainant participations across 180 directed member pairs.
* The 61 members with these roles include EUN for European Communities / EU and TWN for Chinese Taipei, both kept distinct outside the atlas location list. Individual EU members receive only their own explicitly coded cases. A member missing from this extract is not assigned the cases of a bloc. Excluding third-party-only records means participation in proceedings can be broader than these counts.
* The 19 topic codes capture the primary issue chosen by the authors. Multiple agreements can be at issue. For 324 dockets WTO_PRODUCTS_V2 supplies six-digit HS codes converted to the 1996 nomenclature. Keep the distinct first two digits per docket and list the broad chapters. Chapter labels describe a class of goods, without implying every item in it was involved. Use generic headings for the historical chapters 16 and 24 and retain codes 98 and 99 without a specific atlas label. The remaining 103 dockets have unreported or inapplicable goods codes. Keep these lists empty. No contemporary dollar allocations, causal estimates, rulings or forecasts enter this view.

## Checks and boundaries

* [DS1](https://www.wto.org/english/tratop_e/dispu_e/cases_e/ds1_e.htm), Singapore against Malaysia, was requested 10 January 1995. [DS427](https://www.wto.org/english/tratop_e/dispu_e/cases_e/ds427_e.htm), the United States against China, was requested 20 September 2011. The next docket, [DS428](https://www.wto.org/english/tratop_e/dispu_e/cases_e/ds428_e.htm), falls in 2012. A chart ending in 2011 says nothing about the frequency or status of disputes since.
* [DS27](https://www.wto.org/english/tratop_e/dispu_e/cases_e/ds27_e.htm) retains five complainants and the European Communities as respondent. Guatemala and Mexico appear on the same side. [DS211](https://www.wto.org/english/tratop_e/dispu_e/cases_e/ds211_e.htm) matches Türkiye against Egypt on 6 November 2000, issue code 2 and chapter 72. Egypt has four respondent dockets. The United States has 98 filings as complainant and 113 as respondent. The highest annual count is 50 in 1997.
* These are formal trade complaints. Their presence does not establish a military confrontation, a causal relationship with armed conflict, the merits of the claim, or the absence of other disputes. The [organized violence series](struggles.md) uses event locations and independent sources.
