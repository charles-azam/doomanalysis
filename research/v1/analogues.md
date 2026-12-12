# How far did exports move in one year?

[Measured export changes](https://doomanalysis.com/analogues/) · [Importer](../../pipeline/doom_pipeline/analogues.py) · [Calculation](../../src/cinema/analogues.ts)

## Source and reproduction

CEPII BACI HS 2022 revision, v202601, 2022–2024. Retrieved 11 December 2026. Guillaume Gaulier and Soledad Zignago, CEPII Working Paper 2010-23. See the [CEPII source](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37), [Etalab Open Licence 2.0](https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf) and [trade register](sources-trade.md) for the ZIP hash, release date, country code treatment, reconciliation and provisional status of 2024.

Run from the root with Node 24, Python 3.13 and uv. The importer reuses the trade archive, verifies its SHA-256 and requires no API key.

```sh
(cd pipeline && uv run python -m doom_pipeline.analogues --cache /private/tmp/doom-trade)
(cd pipeline && uv run python -m pytest -q tests/test_analogues.py)
node --experimental-strip-types --test tests/analogues.test.ts
```

The generated `src/data/atlas/analogues.json` contains annual positive totals for **all** recorded exporters in each selected heading. Preserve missing observations as gaps. SHA-256 for this release is `d0885317fa0be2743debc006729dd73684e9a566c1989b4b463a746b2ee90600`.

## Measurement

Read each year's bilateral six-digit rows. Sum by exporter and first four product digits over all destinations in the same 38 headings as the atlas goods pages. Keep leading zeroes. Multiply value in thousands of current US dollars by 1,000, allowing the same floating-point residue as the main trade importer. Sum whole dollars, irrespective of reported quantity. Each reconciled flow enters once, from the export side. Re-exports can count and the exporting area can differ from the producer. Keep BACI area codes, including S19.

Within each heading rank positive exporters in 2022 and 2023 separately by descending dollar value and then ascending code. Take the first 20 in each starting year before examining the following year. This limits the influence of tiny starting values while keeping the comparison focused on leading suppliers. Small starting values remain possible. A missing follow-up value leaves the change absent. Do not admit a substitute or count an apparent total loss. Keep a positive follow-up even if the supplier falls out of the top 20.

For a matched pair, compute 100 × (later dollars − earlier dollars) / earlier dollars. For a positive cutoff count changes at or above the cutoff. For a negative cutoff count changes at or below it. A zero cutoff counts flat or rising values. Use unrounded changes. The denominator is all positive pairs in the same heading across both periods. An area can contribute twice. The page accepts a signed cutoff through the change query parameter. For example, [HS 8542, up at least 18%](https://doomanalysis.com/analogues/?change=18#8542) has no matches in the first 20 pairs and five in the next 20.

The comparison describes current-dollar changes. Prices, quantities, exchange rates and the mix of goods and destinations can all change together. A constant-price calculation answers a separate question. A threshold applied to one year's total export value says nothing about a particular route, a specific supplier's prospects, or the causes of the change. The two annual periods share observations and may capture common shocks. These are sample counts, without a probability model.

## Other annual cutoffs

The same calculation accepts a cutoff for [annual real GDP growth per person](sources-series.md) or [dietary energy supply per person](supply-test.md). Count all available 2011–2024 place-years in each source separately. Keep the published WDI growth rate. For FAO use adjacent years only and compute the relative percentage change from integer hundredths of kcal/person/day. Do not restrict the samples to places with complete histories across both sources. These denominators therefore differ from a fixed panel of joint events. The [frequency register](frequencies.md) gives the 5% checks.

## Release audit

| Year | Positive exporter-heading totals | Current US dollars |
| --- | ---: | ---: |
| 2022 | 5,430 | 8,207,561,434,979 |
| 2023 | 5,670 | 7,253,281,255,619 |
| 2024 | 5,545 | 7,125,908,366,841 |

The tests compare each 2024 exporter total to its atlas trade ledger entry. Among 1,520 selected starting values, 1,517 have positive follow-ups. The gaps are Hong Kong in HS 2510 and Trinidad and Tobago in HS 2606 for 2023, and Djibouti in HS 1511 for 2024.

The largest rise is Laos in HS 2606 in 2024, from USD 9,674,513 to 106,950,374. The deepest contraction is Iraq in HS 1003 in 2023, from USD 106,718,953 to 83. Both comparisons retain the source totals. A fall that rounds to 100% still has a positive endpoint. Review these extremes, gaps, reporting changes and the full ledger match before adopting a newer release.
