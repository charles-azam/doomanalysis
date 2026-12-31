# The next test: 2027 to 2029

Written by `scripts/century/bets.ts` on 2026-12-31, from 10,000 futures. The same numbers and the same rule are in `src/data/century/bets.json`.
The simulation knows the record up to 2025, the country files read in December 2026, and UCDP’s provisional count of the deaths of January to November 2026. The commit that adds the file dates the forecast. The script refuses to write it again once 2027 has begun.

## What is asked of each country

| Question | Decided by | Out | Countries expected: simulation | Without the country files | Formula |
| --- | --- | --- | --- | --- | --- |
| A conflict begins inside the country in 2027, 2028 or 2029: 25 battle deaths in a year between a government and an armed group, after a year without | [UCDP/PRIO Armed Conflict Dataset, types 3 and 4](https://ucdp.uu.se/downloads/) | each June; 2029 in June 2030 | 9.2 | 9.2 | 11.2 |
| A coup is attempted in 2027, 2028 or 2029, whether or not it succeeds | [Powell and Thyne, Global Instances of Coups](https://jonathanmpowell.com/coups/) | updated during the year; read in June 2030 | 4.9 | 5.0 | 7.5 |
| A conflict inside the country kills 25 people or more in battle in 2029 | [UCDP/PRIO Armed Conflict Dataset, types 3 and 4](https://ucdp.uu.se/downloads/) | June 2030 | 31.4 | 31.4 | 32.3 |
| A conflict inside the country kills 1,000 people or more in battle in 2029 | [UCDP/PRIO Armed Conflict Dataset, types 3 and 4, intensity 2](https://ucdp.uu.se/downloads/) | June 2030 | 8.6 | 8.6 | 10.9 |
| A famine that kills 100,000 people or more begins in 2027, 2028 or 2029 | [World Peace Foundation, historic famines](https://worldpeacefoundation.org/project/history-future-of-famine/) | no fixed date; the first version that covers 2029 | 1.4 | 1.3 | 1.3 |

Places are counted as in the record the simulation was fitted on (`placed` in `scripts/century/panel.py`): Israel’s fighting with Palestinian groups counts in Palestine and with Hezbollah in Lebanon, and the United States against al-Qaeda is left out.
The monthly [UCDP Candidate Events](https://ucdp.uu.se/downloads/) show how it goes before June. They are provisional and decide nothing.

## What is asked of the world

| Number | Middle | 80% range | Range of the futures as they are | Decided by |
| --- | --- | --- | --- | --- |
| Countries with a conflict inside them, 2027 | 31 | 27 to 35 | 28 to 34 | UCDP/PRIO Armed Conflict Dataset |
| Countries with a conflict inside them, 2028 | 31 | 27 to 37 | 28 to 35 | UCDP/PRIO Armed Conflict Dataset |
| Countries with a conflict inside them, 2029 | 31 | 25 to 37 | 27 to 35 | UCDP/PRIO Armed Conflict Dataset |
| New conflicts inside countries, 2027 to 2029 | 9 | 6 to 14 | 6 to 14 | UCDP/PRIO Armed Conflict Dataset |
| Coup attempts, 2027 to 2029, one a year for each country at most | 5 | 2 to 9 | 2 to 9 | Powell and Thyne |
| New famines of 100,000 deaths or more, 2027 to 2029 | 1 | 0 to 4 | 0 to 3 | World Peace Foundation |
| New fights between two states, 2027 to 2029: 25 battle deaths in a year, after a year without | 3 | 1 to 5 | 1 to 5 | UCDP/PRIO Armed Conflict Dataset, type 2. A coalition counts once |
| New wars between two states, 2027 to 2029: 1,000 battle deaths in a year, after a year with fewer | 1 | 0 to 2 | 0 to 2 | UCDP/PRIO Armed Conflict Dataset, type 2, intensity 2 |
| Growth of world output, average of 2027 to 2029 | 2.91% a year | 0.65 to 5.22 | 1.28 to 4.57 | International Monetary Fund, World Economic Outlook of April 2030, at purchasing power |
| Carbon dioxide from fuel and cement, 2029 against 2025 | 0.43% | -5.42 to 6.71 | -3.78 to 4.95 | Global Carbon Budget of November 2030, without ships and aircraft between countries |
| Warming caused by people, 2029 | 1.46 °C above 1850–1900 | 1.42 to 1.51 | 1.42 to 1.51 | Indicators of Global Climate Change, the yearly update of 2030 |

The same numbers, all but warming, were asked of the first three years after 7 past starts, 1980 to 2010. The ranges held 41 of 49 counts of conflicts, coups and wars, and 14 of 21 of famines, growth and carbon. The aim is eight in ten. The ranges of simple rules held 36 and 17. So the ranges here are 1.39 times as wide as the simulation gave them for famines, growth and carbon, and as it gave them for conflicts, coups and wars. Each factor is the smallest that holds eight in ten, and never under 1. Both are learned on 1980, 1985, 1990, 1995, 2000, 2005, 2010, whose first three years do not overlap. Of its own futures such a range holds 86%, because a range of whole numbers cannot be cut finer. The past starts are asked about the three years after the last year of their record. This forecast starts one year later: of 2026 it knows the country files and a provisional count of the dead. Every start is in `replay.md` and `fresh.md`.

## The scores

- Brier score: the squared distance between the chance and what came, 0 or 1, averaged over the 177 countries. Lower is better.
- Log score: minus the logarithm of the chance given to what came, averaged over the 177 countries. Lower is better. No chance counts as less than 0.001 or more than 0.999.
- Order: of all pairs of a country where it came and one where it did not, the share in which the first had the higher chance. Higher is better.
- World numbers, range: whether what came lies inside the 80% range, its ends included.
- World numbers, miss: the average distance between what came and the 1st, 3rd, 5th … 99th hundredth of a forecast, less half the average distance between these hundredths (CRPS). It is divided by the miss that the simple rule expects of itself, so that countries, per cent and degrees weigh the same, then averaged over the eleven numbers. Lower is better.
- World numbers, promise: the miss of the simulation divided by the miss it expects of itself, averaged over the eleven numbers. Right ranges give 1 on average. Ranges that are too narrow, or in the wrong place, give more.

## What it is compared with

- A simple formula for each question: a logistic regression on income, people, democracy and the past 20 years, fitted on the record of 1975 to 2025. Brier score and log score.
- A simple rule for each number of the world, made from the record alone: what the last 25 years did, the next three may do. Miss.
- The same simulation without the leans of its country files. Brier score and log score. It shows whether the files help, and decides nothing.
- VIEWS, the forecasts of Uppsala University and the Peace Research Institute Oslo. It gives deaths and no chance of these questions, so only the order of the countries is compared, for the three questions on conflict.

The formula starts from the same 2026 as the simulation: the conflicts it puts in 2026 count as the last year of its past. Its weights, fitted by `scripts/century/bets.py`:

| Question | Constant | Income (log) | People (log) | Democracy | Past conflict | Past coups | Conflict now | War now | Fitted on | It came |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| New conflict | -2.9959 | -0.4185 | 0.2471 | -2.3823 | 1.6078 | – | -1.3852 | -1.8461 | 7,836 | 573 |
| Coup or attempt | -3.4415 | -0.4486 | -0.0571 | -2.0765 | – | 5.911 | – | – | 7,836 | 521 |
| Conflict in 2029 | -3.4171 | -0.3953 | 0.4241 | -1.445 | 2.0903 | – | 2.4975 | 1.0457 | 7,836 | 1368 |
| War in 2029 | -5.0003 | -0.21 | 0.2679 | -2.3873 | -0.0488 | – | 2.2116 | 2.0674 | 7,836 | 401 |
| New famine | -7.5399 | -0.7854 | 0.5127 | -4.1238 | -1.3599 | – | 1.9065 | 1.3473 | 7,488 | 51 |

[VIEWS Conflict Forecasts v. 2026_11_t01](https://viewsforecasting.org/data/) is public under CC BY-SA 4.0 and covers December 2026 to November 2029, so the last year lacks its December. The deaths it expects in each country and year are in the file.
It counts wars between states too, and deaths where they fall. Left out of the comparison: Hong Kong, Israel, Puerto Rico, Palestine, Saudi Arabia, Ukraine, United States. VIEWS has no figures for some of these, counts Israel and Palestine as one, and the others fought only another state in 2026.
For a new conflict, VIEWS is asked only about countries without one in 2026, by the deaths of its worst year.

The simple rules for the world know neither the simulation nor the country files. Everything a rule saw on the record is equally likely to it; only warming is spread as a bell curve. The windows overlap, and 25 years hold only eight apart, so their ranges are rough:

| Number | Simple rule | Middle | 80% range |
| --- | --- | --- | --- |
| Countries with a conflict inside them, 2027 | The 30 countries of 2026, plus the change over every year from 2000 to 2025 | 31 | 26 to 33 |
| Countries with a conflict inside them, 2028 | The 30 countries of 2026, plus the change over every two years from 2000 to 2025 | 31 | 26 to 34 |
| Countries with a conflict inside them, 2029 | The 30 countries of 2026, plus the change over every three years from 2000 to 2025 | 31 | 27 to 34 |
| New conflicts inside countries, 2027 to 2029 | New conflicts in every three-year window from 2001 to 2025 | 12 | 9 to 16 |
| Coup attempts, 2027 to 2029, one a year for each country at most | Coup attempts in every three-year window from 2001 to 2025 | 7 | 3 to 10 |
| New famines of 100,000 deaths or more, 2027 to 2029 | New famines in every three-year window from 1999 to 2023, where the list ends | 1 | 0 to 2 |
| New fights between two states, 2027 to 2029: 25 battle deaths in a year, after a year without | New fights in every three-year window from 2001 to 2025 | 3 | 1 to 4 |
| New wars between two states, 2027 to 2029: 1,000 battle deaths in a year, after a year with fewer | New wars in every three-year window from 2001 to 2025 | 1 | 0 to 1 |
| Growth of world output, average of 2027 to 2029 | Average growth in every three-year window from 2001 to 2025 | 3.3% a year | 2.34 to 4.39 |
| Carbon dioxide from fuel and cement, 2029 against 2025 | The change over every four years from 2000 to 2025 | 6.68% | 2.07 to 13.65 |
| Warming caused by people, 2029 | 1.37 °C in 2025, plus four years at the pace of 2016 to 2025: 0.27 °C in ten years, likely 0.2 to 0.4 (Indicators of Global Climate Change 2025) | 1.48 °C above 1850–1900 | 1.44 to 1.55 |

The hundredths of both sides are in the file (`values`).

## Where it starts

The record of 2026 comes out in June 2027. Until then UCDP’s provisional count stands for it (`seen-2026.json`): the deaths of January to November in a country’s deadliest conflict, taken for twelve months. With 25 it is a conflict, with 1,000 a war. That puts a conflict inside 30 countries. Against the record of 2025 it adds Russia and takes away Angola, Rwanda, Togo, Türkiye. Where the record of 2026 disagrees, the simulation and the formula both start from a wrong place, and that counts against them.
UCDP’s provisional count for January to November 2026 (as VIEWS passes it on: deaths in conflicts of any state, where they fell) shows where this start may be wrong. At peace in it, with 25 deaths or more, some of them in wars between states: Chad (134), Sri Lanka (104), Venezuela (81), Ghana (31), Mexico (31). In conflict in it, with fewer than 25: none.
If the record puts a conflict there in 2026, one in 2027 is no new conflict.

## What counts as a failure

Any one of these, on the data of all three years:

- New conflicts: its Brier score or its log score is no better than the formula’s.
- Coups: its Brier score or its log score is no better than the formula’s.
- The world: fewer than 7 of the 11 numbers lie inside their ranges.
- The world beside the simple rules: the simulation’s average miss is no smaller than theirs. It then counts as worse than the simple rules.
- The world beside its own ranges: the simulation’s average miss is more than 1.52 times what its ranges promise.

The other questions and the order of the countries are published beside it and decide nothing: too few cases.

## How much is luck

Three years hold few events. This is how often the simulation would beat the formula on both scores if the chances of one of the two were exactly right and countries were independent:

| Question | The simulation’s chances are right | The formula’s chances are right |
| --- | --- | --- |
| New conflict | 89% | 4% |
| Coup or attempt | 75% | 8% |

And this is how often each rule on the world would fail the simulation, over as many made-up outcomes as there are futures. In the first column the outcomes are the simulation’s own futures. Its ranges hold these 87% of the time, more than 80%, because a range of whole numbers cannot be cut finer. In the second the same futures spread 1.83 times wider around their middle, so that the ranges hold only 60%. In the third they come from the simple rules, each number on its own:

| Rule | The simulation is right | Its ranges hold only 60% | The simple rules are right |
| --- | --- | --- | --- |
| Fewer than 7 of 11 inside | 3% | 47% | under 1% |
| Miss no smaller than the simple rules’ | 17% | 23% | 89% |
| Miss more than 1.52 times what the ranges promise | 5% | 59% | under 1% |
| Any of the three | 23% | 72% | 89% |

The comparison with the simple rules shows whether the middles are in the wrong place. It shows little about ranges that are too narrow, because a surprise makes both sides miss. The last rule is there for these. All five rules together would fail a simulation that is right 49% of the time, if the three subjects were independent.

## The ten likeliest countries

**New conflict**

| Simulation | Chance | Formula gives it | Deaths VIEWS expects in 2027, 2028 and 2029 | Formula’s own ten | Chance |
| --- | --- | --- | --- | --- | --- |
| Chad | 79% | 37% | 527, 812, 336 | Burundi | 38% |
| Burundi | 74% | 38% | 1, 3, 4 | Chad | 37% |
| Angola | 69% | 20% | 1, 2, 2 | Uganda | 33% |
| Uganda | 58% | 33% | 2, 3, 3 | Afghanistan | 30% |
| Rwanda | 50% | 29% | 2, 2, 2 | Rwanda | 29% |
| Togo | 42% | 15% | 6, 3, 3 | Türkiye | 28% |
| Türkiye | 34% | 28% | 16, 78, 172 | Algeria | 24% |
| Tanzania | 24% | 14% | 1, 1, 2 | North Korea | 22% |
| Algeria | 21% | 24% | 18, 17, 88 | Egypt | 21% |
| South Sudan | 18% | 16% | 366, 302, 418 | Angola | 20% |

**Coup or attempt**

| Simulation | Chance | Formula gives it | Formula’s own ten | Chance |
| --- | --- | --- | --- | --- |
| Niger | 38% | 18% | Guinea-Bissau | 32% |
| Guinea-Bissau | 33% | 32% | Sudan | 28% |
| Sudan | 23% | 28% | Madagascar | 19% |
| Burkina Faso | 23% | 18% | Burkina Faso | 18% |
| Benin | 21% | 6% | Niger | 18% |
| Madagascar | 20% | 19% | Burundi | 17% |
| Bolivia | 18% | 4% | Mali | 16% |
| Chad | 16% | 16% | Chad | 16% |
| Mali | 15% | 16% | Guinea | 13% |
| Guinea | 14% | 13% | South Sudan | 13% |

**Conflict in 2029**

| Simulation | Chance | Formula gives it | Deaths VIEWS expects in 2027, 2028 and 2029 | Formula’s own ten | Chance |
| --- | --- | --- | --- | --- | --- |
| Ethiopia | 98% | 98% | 4,195, 6,684, 2,826 | DR Congo | 98% |
| Nigeria | 98% | 96% | 2,564, 1,136, 1,138 | Yemen | 98% |
| Pakistan | 98% | 98% | 3,730, 1,945, 1,545 | Sudan | 98% |
| Myanmar | 97% | 98% | 1,104, 1,222, 982 | Ethiopia | 98% |
| DR Congo | 97% | 98% | 2,234, 4,022, 4,508 | Myanmar | 98% |
| Sudan | 96% | 98% | 3,898, 6,465, 2,585 | Pakistan | 98% |
| Yemen | 95% | 98% | 7,885, 7,318, 6,187 | Somalia | 97% |
| Somalia | 95% | 97% | 1,492, 2,049, 1,845 | Mali | 96% |
| Mali | 95% | 96% | 1,292, 1,693, 1,050 | Nigeria | 96% |
| India | 94% | 91% | 568, 956, 714 | Afghanistan | 95% |

**War in 2029**

| Simulation | Chance | Formula gives it | Deaths VIEWS expects in 2027, 2028 and 2029 | Formula’s own ten | Chance |
| --- | --- | --- | --- | --- | --- |
| Ethiopia | 67% | 69% | 4,195, 6,684, 2,826 | DR Congo | 71% |
| Yemen | 65% | 70% | 7,885, 7,318, 6,187 | Sudan | 71% |
| Pakistan | 62% | 62% | 3,730, 1,945, 1,545 | Yemen | 70% |
| Sudan | 61% | 71% | 3,898, 6,465, 2,585 | Ethiopia | 69% |
| Somalia | 60% | 61% | 1,492, 2,049, 1,845 | Myanmar | 68% |
| Nigeria | 54% | 52% | 2,564, 1,136, 1,138 | Pakistan | 62% |
| Burkina Faso | 52% | 62% | 799, 1,440, 840 | Burkina Faso | 62% |
| Lebanon | 47% | 36% | 915, 1,435, 779 | Somalia | 61% |
| Myanmar | 44% | 68% | 1,104, 1,222, 982 | Mali | 58% |
| Palestine | 41% | 50% | – | Nigeria | 52% |

**New famine**

| Simulation | Chance | Formula gives it | Formula’s own ten | Chance |
| --- | --- | --- | --- | --- |
| Yemen | 17% | 13% | DR Congo | 14% |
| Sudan | 12% | 12% | Yemen | 13% |
| Somalia | 11% | 6% | Sudan | 12% |
| DR Congo | 11% | 14% | Burkina Faso | 9% |
| Ethiopia | 10% | 9% | Ethiopia | 9% |
| Pakistan | 7% | 4% | Somalia | 6% |
| Burkina Faso | 6% | 9% | Myanmar | 6% |
| Mali | 4% | 4% | Mali | 4% |
| Myanmar | 4% | 6% | Pakistan | 4% |
| Afghanistan | 3% | 3% | Afghanistan | 3% |

VIEWS expects fewer than 25 deaths in each of the three years in Burundi (last conflict in 2024), Angola (last conflict in 2025), Uganda (last conflict in 2022), Rwanda (last conflict in 2025), Togo (last conflict in 2025). The simulation gives them a high chance because their peace is young: since 1990 44% of the peaces on record broke within three years. The two cannot both be right, and this question will tell.

## To score it

```sh
node --experimental-strip-types scripts/century/bets.ts --score happened.csv
```

The file has one line for each thing that happened. A country and question without a line did not happen.

```csv
country,year,question,value
AAA,2027,active,
AAA,2027,start,
AAA,2029,war,
BBB,2028,coup,
WORLD,2028,fights,2
WORLD,2029,warming,1.45
```

Country codes are ISO alpha-3. `active` is given for each of the three years, so that the world can be counted; only 2029 is scored by country. `fights` and `wars` are added over the years; `growth`, `carbon` and `warming` are given once.
