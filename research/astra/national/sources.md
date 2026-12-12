# Checking the baseline against the UN release

The national experiment fixes its thresholds using the World Bank’s [life expectancy at birth, both sexes, in years](https://data.worldbank.org/indicator/SP.DYN.LE00.IN). The linked indicator names UN World Population Prospects among its sources. Agreement can reflect shared inputs. Revisions, source choices and territorial coverage can all affect comparisons. This check assesses discrepancies in the inputs. It leaves [the study](README.md) unchanged and cannot tell us whether the probabilities are accurate.

## Two published series

* World Bank World Development Indicators, 16 November 2026, retrieved 11 December 2026. Use the five annual values in [the frozen packet](packet.json) for each baseline. [CC BY 4.0 and dataset terms](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets).
* United Nations, Department of Economic and Social Affairs, Population Division (2024). [World Population Prospects 2024](https://population.un.org/wpp/), retrieved 11 December 2026. [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). The [extract](sources.json) retains the publisher’s names and annual LEx values. This selection and the differences are our calculations.

The UN file labels the full series Medium. The [methodology](https://population.un.org/wpp/assets/Files/WPP2024_Methodology.pdf#page=10) starts projections in 2024, so the comparison uses 2020 through 2023 only. For each matching code and calendar year, subtract the UN value from the World Bank value in years. A positive result means the World Bank figure is higher. Never fill gaps or average the figures across publishers. The Channel Islands aggregate has no UN match. Guernsey and Jersey appear separately.

## What differs

There are 864 matched annual pairs across 216 places. The absolute difference reaches one year in 31 pairs across 14 places. The largest is in the US Virgin Islands in 2021, when the World Bank reported 80.0683 years and the UN reported 74.6132. Those figures are rounded here. The one-year count is descriptive and has no effect on the selection of data.

For the Central African Republic, the World Bank and UN estimates differ by less than 0.001 years in each of these four years. In 2022 the values were 18.818 and 18.8177. The [UN release note, table 2, page 3](https://population.un.org/wpp/assets/Files/WPP2024_Release-Note.pdf#page=3) attributes the downward revision for 2009–22 to crisis mortality data. The note does not establish why 2022 alone was so low. These period estimates describe mortality rates in a given year. They do not measure the eventual lifespans of children born that year.

## Reproduction

Use the [reviewed UN archive](https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_Demographic_Indicators_Medium.csv.gz) from the [population build](../../v1/population.md). The importer verifies its SHA-256 against the existing release manifest before reading. Run from the repository root with Python 3.13 and Node 24.

```sh
cache=/tmp/atlas-balances
(cd pipeline && uv run python -m doom_pipeline.mortality_sources --cache "$cache" --output "$cache/wpp-mortality-check.json")
cmp "$cache/wpp-mortality-check.json" research/astra/national/sources.json
node --experimental-strip-types --test tests/mortality-sources.test.ts
```

The [comparison](../../../src/chronicle/sources.ts) is a display calculation only. The fifth World Bank baseline value stays in place. No UN projection is substituted.
