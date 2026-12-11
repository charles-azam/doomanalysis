# Abundance as a conditional calculation

The archived definition asks whether at least 90% of people reach five times the 2025 rich-world average by 2100. The calculation in `src/atlas/abundance.ts` uses household and nonprofit final consumption per person in constant 2021 international dollars. It captures one material dimension of living standards. It leaves out safety, health, time, rights and many dimensions of public service provision.

## Data

- [World Bank WDI, NE.CON.PCAP.PP.KD](https://data.worldbank.org/indicator/NE.CON.PCAP.PP.KD?locations=XD-1W), published annual high-income group and world aggregates. Consumption and population come from the same verified release in [series](sources-series.md). The latest common year with [EIA world primary energy](sources-balances.md) is 2024. Neither consumption observation exists for 2025 in that release. The calculation therefore uses a visibly labelled 2024 proxy. It makes no claim to measure the exact original threshold.
- [UN DESA, World Population Prospects 2024, Medium variant](https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_Demographic_Indicators_Medium.csv.gz). On 11 December 2026 the CSV.gz had SHA-256 `286ac36bb1415e2e1ade03acfef0a29f0e4c087e2f78e38c48f50c5df89082bc`. The World row, location 900, variant Medium, 2100, TPopulation1July, reports 10,180,160.751 thousand people. Only the aggregate scenario uses this projection. Growth per person is independent of the assumed future population.

## Derivation

Let H be baseline consumption per person among high-income economies, C the world mean, and P world population. In a distribution with at least 90% consuming at least 5H and everyone consuming a nonnegative amount, the mean is at least 0.9 × 5H. Equality requires the other tenth to consume zero and the rest exactly 5H. Reaching that mean alone says nothing about whether the threshold reaches nine people in ten.

The per-person growth factor is 4.5H/C. Its required compound annual growth over n years is (4.5H/C)^(1/n) − 1. The minimum aggregate consumption factor R multiplies the per-person factor by future population divided by current population.

Define I as world primary energy divided by aggregate real household and nonprofit consumption. For intensity change r per year, the energy factor is R × (1 + r)^n. Holding energy constant requires r = R^(−1/n) − 1. The historical pace uses the endpoint compound growth rate of I. All arithmetic precedes display rounding. The page exposes the matched observations as CSV.

Total primary energy includes industry, investment and government. Dividing it by private consumption gives an economy-wide ratio rather than a physical coefficient for any consumption bundle. Electrification, accounting conventions, changes in investment and relative prices can change it. None of the three deterministic paths assigns a probability or sets a thermodynamic limit.

Run `node --experimental-strip-types --test tests/abundance.test.ts` from the repository root.
