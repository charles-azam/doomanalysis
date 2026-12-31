# The tests a forecast must pass before it is shown

Written on 25 December 2026, before the new core of the engine existed. The limits do not move afterwards. If a test marked **must** fails, the site shows no forecast.

The record is `src/data/century/history.json`: 177 countries, 1960 to 2025. "Beside the others" means less the average growth of all countries in the same year. An event counts when none of its kind came in the years before: five years for a conflict or a fall of output over 7%, three for a coup. Ranges in brackets hold nine in ten of 2,000 records made by drawing whole countries again. They describe what goes together, not what causes what; the same count is made on the futures.

| | Test | The record | Must |
|---|---|---|---|
| 1 | Income ten years after a conflict begins, beside the others | −13.0% (−18.2 to −7.6) | inside the range |
| 2 | Income ten years after a coup | −9.3% (−13.8 to −4.7) | inside the range |
| 3 | Income ten years after a fall of output over 7% | −26.3% (−30.3 to −22.3) | inside the range |
| 4 | A coup within three years of a new conflict, beside countries of like income without a crisis | × 2.47 (1.64 to 3.40) | inside the range |
| 5 | A fall of output within three years of a new conflict | × 1.62 (1.10 to 2.18) | inside the range |
| 6 | A conflict within three years of a fall of output | × 1.46 (0.93 to 2.10) | inside the range |
| 7 | A coup within three years of a fall of output | × 1.46 (0.96 to 1.95) | inside the range |
| 8 | Countries poorer than 45 years before | 30 of 177 in 2025; 25 to 35 for each start from 1960 to 1980 | 20 to 40 in the middle future of 2070, under the mildest assumption; and 30 inside the 80% range from the start of 1980 |
| 9 | Wars from past starts: countries at war in an average year, and new wars between states | what came after each of seven starts, 1980 to 2010 | inside the 80% range in 70% of the cases or more |
| 10 | World totals from past starts: score of the whole range (CRPS) | what came | no more than 5% worse than the engine it replaces, and better than "nothing changes" |
| 11 | The same draws, one degree warmer from 2030 on | none | the world is poorer in 90% of the pairs or more, and its life score lower on average, under each assumption |
| 12 | Great storms, floods and droughts | more with warming | come more often in 2075 to 2100 than in 2026 to 2050 |
| 13 | Damage from warming | already there | above zero in every future by 2050 |
| 14 | The three assumptions | none | level 3 or worse is no rarer under severe than under mild, nor under extreme than under severe |

Tests 1 to 7 are counted on futures from 2025 to 2100. By chance alone about one range in ten would miss. Tests 1, 2, 4 and 5 are those the engine before this one failed: it gave −2%, +1%, × 1.3 and × 1.0.

## The tests of the missing dangers

Written on 26 December 2026, before the engine knew these dangers ([the ranking and its sources](dangers.md)). The limits do not move afterwards. “Pairs” are the same draws with and without the five new dangers.

| | Test | Asked | Must |
|---|---|---|---|
| 15 | Deaths from heat less those from cold, at 4 °C above 2001 to 2010, today’s people | 60 to 86 more a year per 100,000; above zero in the poorest quarter of humanity, below in the richest | yes |
| 16 | The same in 2100, middle future | 2 to 12 per 100,000 | |
| 17 | A slow epidemic by 2100 | in 40 to 60% of futures; the middle one kills 0.3 to 1.2% of the people alive | yes |
| 18 | Nature, pairs, 2100, where societies adapt badly | world output 1.5 to 3.0% lower; the poorest tenth of humanity 7 to 13%, the richest 0.3 to 1.5% | |
| 19 | Groundwater, 2075 | India’s farm output 3 to 12% lower; world food at most 3% lower | |
| 20 | People moved by the sea by 2100, in the ten countries of the source | 7 to 54 million in every future, more where it is warmer | yes |
| 21 | Never better: pairs under each assumption | more dead in 90% or more; life score lower on average; level 3 or worse no rarer | yes |
| 22 | The past | a run from a past start is the same to the last digit | yes |
| 23 | Tests 1 to 14 | each that passed still passes | yes |

### What they gave

Run on 26 December 2026, on 28 December with the engine that counts the jobs lost to AI, on 30 December with [AGI by 2027](agi.md) and on 31 December from the corrected start (`scripts/century/dangers.ts 300 9 --write`). The figures are those of the last run: 300 pairs of futures under each assumption, without those that stop before 2100. The levels of test 21 are read on all 10,000 futures of the site, with the dangers (`levels.json`) and without (`levels-without.json`). The figures follow the order of the three assumptions. The first runs failed tests 15 and 19 and showed two mistakes in the new rules, told in [dangers.md](dangers.md). The rules were corrected and the limits were not.

| | Found | |
|---|---|---|
| 15 | 72 per 100,000; 120 in the poorest quarter, −12 in the richest | passed |
| 16 | 4.2, 4.6, 4.8 | passed |
| 17 | in 48% of futures; the middle one kills 0.66% | passed |
| 18 | the world −2.1%, the poorest tenth −7.3%, the richest −0.8% | passed |
| 19 | India −2.8, −8.0, −8.0%; the world −1.4, −3.9, −3.9% | **failed**: under 3% in India where canals take over, over 3% for the world |
| 20 | 7.2 to 46 million, more in the warmer half | passed |
| 21 | more dead in 100% of pairs under each; life score +0.006, −0.6, −0.6%; level 3 or worse 30.8 → 30.9%, 51.4 → 53.1%, 75.3 → 75.2% | **failed** twice: the life score is no lower where societies adapt, and nine futures of 10,000 fewer reach level 3 where crises set each other off (7,518 against 7,527) |
| 22 | the same, on 6 runs from 1980, 1995 and 2010, and on the 7,000 of `replay.ts` | passed |
| 23 | when these dangers were added each that passed still passed; 8 and 12 failed without them too | passed |

**Test 21 depends on how many futures are read.** In the first run, on 286 pairs where societies adapt, one future fewer reached level 3 with the dangers than without, and the test would fail. On 946 pairs the two shares were equal. So few cannot decide it, and all 10,000 are counted. Where societies adapt, 11 more reached it in the first run, 3 in the second, 6 in the third and 4 in the fourth. It passed the first two runs and fails since, by one future and then by nine under another assumption. The limit does not move. Where societies adapt, these dangers hardly change the level. What a danger changes early in a future changes all that follows, and now and then for the better.

## The five levels

A future gets the worst level it reaches in any year. The share is that of the people alive.

| Level | Share of humanity | For scale |
|---|---|---|
| 1 Limited | under 1% | COVID-19 |
| 2 Serious | 1 to 10% | the Second World War, the influenza of 1918 |
| 3 Severe | 10 to 50% | the Black Death in Europe |
| 4 Global catastrophe | over 50%, and the world recovers | none |
| 5 Doom | over 50% or extinction, with no recovery within a century, or the end of human control | none |

Deaths and lost living conditions are counted apart. A future takes the worse of the two. **Deaths** are those of ten years in a row from wars, hunger, epidemics, disasters and AI. Those of heat, less those that cold no longer causes, and of slow epidemics are counted too since the slow dangers were added. **Lost living conditions** are counted on people and not on averages of countries; the rule is set so that the record since 1960 never leaves level 2.

## The results

Run on 31 December 2026 with the engine that made the site’s futures (`scripts/century/tests.ts 240 9 --write`), in which [AGI comes by 2027](agi.md) and the first simulated year is 2027. Earlier runs were on 26, 28 and 30 December; 8 and 12 failed each time, and 3 fails since the start was corrected. 240 futures under each assumption, the first 45 of them for tests 1 to 7, and 60 from each past start. Tests 8 and 14 are read on the 10,000 futures of the site (`levels.ts`), and test 10 on the past starts of `replay.ts`, 1,000 runs each. The method page shows the same table. The first figure is where societies adapt, the second where they adapt badly, the third where crises set each other off.

| | Asked | Found | |
|---|---|---|---|
| 1 | −18.2 to −7.6% | −13.5, −14.6, −14.3% | passed |
| 2 | −13.8 to −4.7% | −10.5, −11.4, −11.2% | passed |
| 3 | −30.3 to −22.3% | −22.6, −22.0, −22.3% | **failed** under the last two |
| 4 | × 1.64 to 3.40 | × 2.16, 2.30, 2.22 | passed |
| 5 | × 1.10 to 2.18 | × 1.33, 1.29, 1.27 | passed |
| 6 | × 0.93 to 2.10 | × 1.70, 1.98, 2.04 | passed |
| 7 | × 0.96 to 1.95 | × 1.61, 1.70, 1.60 | passed |
| 8 | 20 to 40 in the middle future under the mildest; 30 inside the range from 1980 | 7; 11 to 67 | **failed** on the first half |
| 9 | inside in 70% or more | 11 of 14 | passed |
| 10 | at most 5% worse than before, better than “nothing changes” | level on average, better on all 16 totals that have it | passed on average, not on two of 18 totals |
| 11 | poorer in 90% of pairs | 100% under each | passed |
| 12 | more often after 2075 | 0.58 then 0.41 a year; 0.61 then 0.58; 0.64 then 0.74 | **failed** under the first two |
| 13 | in every future | 100% | passed |
| 14 | never rarer | 30.9, 53.1, 75.2% | passed |

The rule above says that the site shows no forecast if a test fails. Two failed on 26 December 2026, and Charles decided to publish it all the same, with every failed test shown as failed on the method page.

**What to know before trusting them.**

- **Tests 1 to 8 were used to set the engine.** That it passes most of them shows that one set of rules can meet them, and no more. Tests 9 and 10 set no number, but they were run along with the others at each try, so they were not unseen.
- **The engine was corrected twice after it had first been fixed.** The limits did not move.
  1. It let no country recover from a fall. That met test 3, which looks ten years ahead, but after thirty years its countries stood 35% behind the others, against 24% on record. The rule now follows the record after ten years too (`scripts/century/healing.ts`).
  2. An independent reading found that every country got back the average cost of crises, whatever its income. Rich countries, which have few, gained from it. A country now gets back what one of its income and size usually loses. The same reading found six smaller faults. Among them, the dead and those who lost their living conditions were added, against what is written above.
- **Test 3 fails by a hair.** Until 31 December the script judged tests 1 to 7 only where societies adapt. All seven passed under the other two assumptions as well, so nothing hung on it. That day test 3 fell just short of its range under those two, and each test is now judged under every assumption. A country hit by a deep fall of output comes back a little faster than on record. The limit and the engine stay as they are.
- **Test 8 fails by more since AGI comes by 2027.** With the date of AI drawn it gave 19 countries on 10,000 futures, one short of the limit. It now gives 7: AI brings growth to most countries, and fewer are poorer in 2070 than in 2025. The limit was written before that assumption and does not move. The repair that the reader proposed for the second fault gave 22 on 160 futures, and was not taken: it gave the world back whatever crises cost it, so no crisis could make the world poorer.
- **Test 12 counts storms and floods that killed many, and famines.** They grow rarer where societies adapt, and hardly change where they adapt badly, because richer people are better sheltered from them. The storms and floods themselves come more often in every future. The test asked for the first and is not read otherwise afterwards.
- **Test 10 passes on the average.** Its limit did not say whether it holds for the average or for each total. Two of the 18 are over 5% worse than before: countries in conflict today and fights between two states.
- **A rule on debt was wrong until 28 December 2026.** It gave rich countries the odds of default of poor ones, and Japan failed to pay by 2036 in 41% of 400 futures, the United States in 33%. The record says that rich countries carry the same debt at [about a third of the risk](debt.md). With the rule corrected they are 12% and 11%. No test had seen it.
- **The jobs lost to AI have tests of their own**, written before the rule: see [AI and work](ai-work.md). So has the assumption that [AGI comes by 2027](agi.md).
- **The past does not test the rules that carry most.** How one crisis feeds the next, debt crises, the jobs lost to AI, the pressure on industry and the damage above 2 °C act from 2025 on. Tests 9 and 10 run without them.
