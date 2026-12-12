# Largest religious affiliation category in 2020

[How the Global Religious Landscape Changed From 2010 to 2020](https://www.pewresearch.org/religion/2025/06/09/how-the-global-religious-landscape-changed-from-2010-to-2020/). Pew Research Center, Washington, D.C. (June 9, 2025). © Pew Research Center 2025. Retrieved 12 December 2026. [Appendix B](https://www.pewresearch.org/wp-content/uploads/sites/20/2025/06/PR_2025.06.09_global-religious-change_report.pdf#page=181) occupies PDF pages 181–201, numbered 180–200 on paper. [Pew’s terms](https://www.pewresearch.org/about/terms-and-conditions/) govern reuse. This atlas publishes a derived summary of one category per matched territory. Keep the report, full table and original context at Pew. Pew does not endorse this site.

## Reading the figure

The denominator is the total population of all ages in each area. Pew combines censuses, surveys, registers and estimates. [Appendix A](https://www.pewresearch.org/wp-content/uploads/sites/20/2025/06/PR_2025.06.09_global-religious-change_appendix-a.pdf) documents which sources support each area. National coverage and the way affiliation is measured vary. The estimates describe 2020. A resident may practice several traditions, have no affiliation or have views that differ from their community’s. National shares establish neither an individual’s religion nor their legal rights, income or safety. No religious category enters P(doom).

The importer compares seven broad categories, including people with no religious affiliation. It retains the largest estimated share, as a percentage at the published one-decimal resolution. Only a share above 50% is a majority. Seven matched places have no estimated majority. Côte d’Ivoire’s largest group is Muslim at 46.3% and France’s is Christian at 46.5%. Differences in rounded shares do not establish statistical significance. See [Pew’s complete country comparison](https://www.pewresearch.org/religion/feature/religious-composition-by-country-2010-2070/) for the other groups.

## Coverage and checks

The [reader](../../pipeline/doom_pipeline/religion.py) verifies the PDF hash, column order, year pairs, country names and unique joins. It checks that rounded cell intervals could sum to 100%. A value under 0.1% remains bounded from zero to less than 0.1%. A tie or overlap in rounding intervals among the leading groups requires review. The calculation does not estimate survey uncertainty.

Of Pew’s 201 countries and territories, 194 map to the 217 atlas places. The remaining 23 atlas places have no assigned value. Seven source areas have no separate country dossier in this atlas release. They are French Guiana, Guadeloupe, Martinique, Mayotte, Réunion, Taiwan and Western Sahara. The matching uses normalized names and explicit aliases. The source place and page remain attached to each result. A matched name need not imply identical reporting boundaries across publishers. Keep these shares separate from other providers’ population totals. An independent check with PDFium 5.3.0 found the same leading categories and shares for all 194 matched country rows.

## Reproduction

Run these commands at the repository root. The importer uses Python 3.13 and pypdf 6.5.0. It needs the atlas country list in `src/data/atlas/series.json`.

```sh
curl -fsSL 'https://www.pewresearch.org/wp-content/uploads/sites/20/2025/06/PR_2025.06.09_global-religious-change_report.pdf' -o /tmp/doom-pew-2025.pdf
uv run pipeline/doom_pipeline/religion.py --report /tmp/doom-pew-2025.pdf --output /tmp/pew-reproduced.json
cmp /tmp/pew-reproduced.json src/data/atlas/religion.json
node --experimental-strip-types --test tests/religion.test.ts
```

The report SHA-256 is `4fbeebe0298798077792b370f9976b593f84baef144c5e94bdc54f6e9acc4b7e`. A changed PDF requires a new review. The generated JSON SHA-256 is `b6d34c642afe58183f94e556fd38a4bb19edd5ab22a0b4efce89074c4b3a2f45`.
