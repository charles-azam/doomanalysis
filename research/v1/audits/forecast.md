# Independent audit of the first forecast

11 December 2026 · WDI release of 16 November 2026 · 2027 decline in annual real GDP per person

## Reconciliation

Checked the [bulk archive](https://databankfiles.worldbank.org/public/ddpext_download/WDI_CSV.zip) against the pinned SHA-256. A separate Python CSV reader matched all 906,896 numerical observations across 182 indicators, 217 economies and the world aggregate. These checks cover extraction. The publisher can still report inconsistent quantities.

Recomputed each prediction from raw NY.GDP.PCAP.KD.ZG observations. Every forecast matched the register. The rule selects on years T−16 to T−2, including both endpoints. Missing target outcomes affect only scoring. No direct future-year leakage was found. All replays use revised history, current economic boundaries and the same release. The availability and values in real time remain unknown.

For 2027, 185 of 217 economies qualify. Of the 32 excluded, 13 lack just one observation. In the 2006–2025 replay, 3,894 of 3,929 forecasts resolve. Sixteen of the 35 missing outcomes are in 2025. All 207 economies with a resolved forecast count equally per scored year.

## Error and calibration

The mean probability was 24.54% for 999 declines in 3,894 cases (25.65%). The blend scored 0.1908 versus 0.1947 pooled, 0.2019 local and 0.3377 persistence. It beat pooling in 14 of 20 years and 96 of 207 economies. The emergency year 2020 matters. Excluding it changes the forecast mean to 24.63% and observed frequency to 22.23%, reversing the aggregate calibration gap.

| Band | Mean | Observed | Cases |
|---|---:|---:|---:|
| 10–20% | 15.26% | 21.89% | 1,320 |
| 20–30% | 24.24% | 25.07% | 1,508 |
| 30–40% | 33.79% | 28.52% | 810 |
| 40–50% | 43.52% | 38.74% | 222 |
| 50–60% | 53.01% | 45.45% | 33 |
| 60–70% | 61.24% | 0% | 1 |

The blend was overconfident in both directions in the large outer groups. There is only one prediction above 60%. Country-years share global shocks and overlapping windows. Treat the results as descriptive.

| Economy | 2027 | Replay declines | Blend Brier | Pooled Brier |
|---|---:|---:|---:|---:|
| France | 18.9% | 4 / 20 | 0.1744 | 0.1685 |
| Egypt | 22.2% | 3 / 20 | 0.1492 | 0.1423 |
| Colombia | 22.2% | 4 / 20 | 0.1674 | 0.1642 |
| Bangladesh | 12.2% | 0 / 20 | 0.0154 | 0.0614 |
| Nigeria | 32.2% | 6 / 20 | 0.2609 | 0.2238 |
| Japan | 22.2% | 5 / 20 | 0.2024 | 0.1953 |
| Saudi Arabia | 35.5% | 10 / 20 | 0.2710 | 0.3046 |

Post-hoc sensitivity check. Keep the 15-year eligibility sets fixed at each origin and recompute both components on the last 5 or 10 observations. Brier scores are 0.1972 and 0.1868 respectively. Keep the registered 15-year rule unchanged. Evaluate competing windows prospectively before choosing a replacement.

## Data limits to surface

- In 2022 WDI puts Brunei's domestic water withdrawals at 164.67% of total withdrawals, even with no industrial share. Flag this inconsistency before deriving sector volumes. Net energy imports and water stress have different denominators and can legitimately exceed 100%.
- The [undernourishment definition](https://data.worldbank.org/indicator/SN.ITK.DEFC.ZS) warns that 2.5% may mean below 2.5%. The latest observation for 64 of 168 economies is at this floor.
- Of 109 economies with a central government debt series, 54 have no point since 2019. France and Japan have none at all. Egypt's last central government debt observation is from 2007. Avoid substituting general government debt.
- Only 30 economies report the genital cutting indicator, with 21 latest observations before 2020. Domestic decision-making covers married women ages 15–49. Partner violence covers ever-partnered women in that age range. Preserve the denominators and year. Missing series cannot imply absence of harm.
