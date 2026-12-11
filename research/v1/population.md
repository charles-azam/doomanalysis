# Population through 2100

Source: United Nations, Department of Economic and Social Affairs, Population Division (2024). [World Population Prospects 2024](https://population.un.org/wpp/), retrieved 11 December 2026. [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). The atlas selects twelve years, groups ages, converts thousands to people and calculates age shares. These changes are ours.

| UN file | SHA-256 |
|---|---|
| [Demographic indicators, medium](https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_Demographic_Indicators_Medium.csv.gz) | `286ac36bb1415e2e1ade03acfef0a29f0e4c087e2f78e38c48f50c5df89082bc` |
| [Population by 5-year age group, medium](https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_PopulationByAge5GroupSex_Medium.csv.gz) | `a04d7d1486a5eb2832cc812d599448f0a71e8ac9e1e7e6fa4066673d6a2487cd` |

## Reproduce

From the repository root:

```sh
(cd pipeline && uv run python -m doom_pipeline.population --cache /private/tmp/atlas-balances)
node --experimental-strip-types --test tests/population.test.ts
```

The cache accepts only matching releases. New versions require explicit review of geographic units, year definitions, the boundary between estimates and projections, licenses, metadata, units and rounding.

## Interpretation

The UN estimates run through 2023. The 2024 edition's medium projection covers 2024–2100. Both extracts label the full sequence Medium. An observation dated 2024 or later in another data product does not convert an older projection into a measurement. These files supply one projection path without intervals. The atlas assigns no probability to this path.

The importer takes 237 UN countries and areas plus the publisher’s world series. The atlas uses ISO3 codes to navigate, never to splice a WDI observation onto a UN projection. Territorial definitions and vintages can differ, particularly for countries with overseas territories. The Channel Islands aggregate does not occur in WPP. Guernsey and Jersey have separate rows.

Use TPopulation1July and PopTotal, converted from thousands and rounded to the nearest person. Sum 21 non-overlapping age groups, from ages 0–4 through 100+, into 0–14, 15–64 and 65+. Divide by the published total. The maximum independent rounding discrepancy from 21 rounded components and one total is 11 people. The loader rejects larger discrepancies. Median age and total fertility rate use the publisher's units. Births, deaths and net migrations span a calendar year, whereas the displayed stocks refer to July. Comparing one July stock to the next cannot be done by applying one January–December set of flows.

The source fields contain statistical precision beyond forecast certainty. Calendar years displayed are selected to show both historical change and the projection boundary. Between-year maxima or minima cannot be inferred from this sample.
