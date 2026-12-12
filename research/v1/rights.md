# Women's legal rights

[World Bank, Women, Business and the Law 2026, 2.0 data](https://wbl.worldbank.org/en/data/download-data) · [Full workbook](https://wbl.worldbank.org/content/dam/sites/wbl/documents/2026/WBL26_FINAL_ALL.xlsx) · [Catalog, reference date and license](https://datacatalog.worldbank.org/search/dataset/0038489/women-business-and-the-law) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The 2026 edition covers laws as of **1 October 2025**. The workbook is dated 23 February 2026 and was retrieved 12 December 2026. Its SHA-256 digest is `6c3cf161d0798b847de909e12eeacc99501b017294c50dee387d39ca75200d57`. Keep this vintage separate from subsequent reforms.

## Whose situation the data covers

The [methodology handbook, pp. 12–14](https://wbl.worldbank.org/content/dam/sites/wbl/documents/2026/WBL-Methodology-Handbook-2026-FINAL.pdf#page=12) sets rules for mixed legal systems. WBL considers binding law in the main business city. Where laws differ by group, it uses the most populous group. Personal law may enter through codified law or an express statutory reference backed by binding legal interpretation. The questionnaires generally assume an adult citizen. Topics have additional assumptions.

A middle-class woman is a perspective from which to ask these questions. The source does not report experience by income class. Enforcement, access to courts, social norms, violence prevalence and individual circumstances require separate evidence. A country’s religious composition cannot establish any particular legal rule.

## Reading an answer

The atlas extracts 15 individual legal questions on mobility, work, family, property, safety and banking. They concern rights that affect a woman's day-to-day independence. Each question keeps the original worksheet, variable, wording and cell addresses for both answer and legal basis. The labels are abbreviated. The attached basis text is the World Bank's citation or finding, sometimes recording that its researchers found no applicable provision or no restriction. It is not a quotation from the law.

* **Yes** means WBL’s test is met. For example, a yes on obedience means the law is free of a duty to obey a husband.
* **No** means the test fails. The [employment test, p. 76](https://wbl.worldbank.org/content/dam/sites/wbl/documents/2026/WBL-Methodology-Handbook-2026-FINAL.pdf#page=76) can fail because of extra barriers, an authorization requirement or a financial penalty. A no does not establish a total ban on work.
* The sexual violence item asks specifically whether domestic violence legislation addresses sexual violence including marital rape. It cannot establish the criminal-law status of every act or the prevalence of violence.
* A missing economy has no answers. The legal review covers 190 economies, 189 of the 217 in the atlas. Taiwan is retained in the source extract. Column C supplies ISO codes. Kosovo’s KSV maps to the atlas’s XKX. Column B contains legacy codes for several places.

All 2,850 selected cells have binary values and accompanying basis text. The importer accepts single-test values of 0 or 1 or a named Yes/No subquestion. Source missing and inapplicable codes become null. The importer rejects fractional scores. No domain averages, index, expert enforcement ratings, ranking or forecast probabilities enter the extract.

## Reproduction

From the repository root with the pinned workbook and the pipeline environment installed, run

```sh
curl -fLSs 'https://wbl.worldbank.org/content/dam/sites/wbl/documents/2026/WBL26_FINAL_ALL.xlsx' -o /tmp/WBL26_FINAL_ALL.xlsx
(cd pipeline && uv run python -m doom_pipeline.rights --workbook /tmp/WBL26_FINAL_ALL.xlsx --output /tmp/rights-rebuilt.json)
cmp /tmp/rights-rebuilt.json src/data/atlas/rights.json
node --experimental-strip-types --test tests/rights.test.ts
```

Omit `--output` to regenerate the checked-in file. A digest mismatch requires review before refreshing. The tests verify 15 question totals, legal citations, multiple answers within one place, geographic scope, empty coverage and the source’s answer direction.
