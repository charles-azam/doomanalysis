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

## The five levels

A future gets the worst level it reaches in any year. The share is that of the people alive.

| Level | Share of humanity | For scale |
|---|---|---|
| 1 Limited | under 1% | COVID-19 |
| 2 Serious | 1 to 10% | the Second World War, the influenza of 1918 |
| 3 Severe | 10 to 50% | the Black Death in Europe |
| 4 Global catastrophe | over 50%, and the world recovers | none |
| 5 Doom | over 50% or extinction, with no recovery within a century, or the end of human control | none |

Deaths and lost living conditions are counted apart. A future takes the worse of the two. **Deaths** are those of ten years in a row from wars, hunger, epidemics, disasters and AI. Deaths from heat were to be counted here and are not: the engine has no count of them. **Lost living conditions** are counted on people and not on averages of countries; the rule is set so that the record since 1960 never leaves level 2.

## The results

Run on 25 December 2026 with the engine that made the site’s futures: 240 futures under each assumption, and 60 from each past start (`scripts/century/tests.ts 240 9 --write`). Test 10 takes the past starts of `replay.ts`, 1,000 runs each. The method page shows the same table. The first figure is where societies adapt, the second where they adapt badly, the third where crises set each other off.

| | Asked | Found | |
|---|---|---|---|
| 1 | −18.2 to −7.6% | −13.6, −13.8, −14.8% | passed |
| 2 | −13.8 to −4.7% | −9.4, −10.0, −10.7% | passed |
| 3 | −30.3 to −22.3% | −23.5, −23.0, −22.5% | passed |
| 4 | × 1.64 to 3.40 | × 2.45, 2.54, 2.46 | passed |
| 5 | × 1.10 to 2.18 | × 1.41, 1.29, 1.16 | passed |
| 6 | × 0.93 to 2.10 | × 1.61, 1.78, 1.90 | passed |
| 7 | × 0.96 to 1.95 | × 1.51, 1.65, 1.58 | passed |
| 8 | 20 to 40 in the middle future under the mildest; 30 inside the range from 1980 | 19; 17 to 73 | **failed** by one country on the first half |
| 9 | inside in 70% or more | 11 of 14 | passed |
| 10 | at most 5% worse than before, better than “nothing changes” | 1% better on average, better on all 16 totals that have it | passed on average, not on three of 18 totals |
| 11 | poorer in 90% of pairs | 100% under each | passed |
| 12 | more often after 2075 | 0.57 then 0.46 a year; 0.59 then 0.57; 0.61 then 0.69 | **failed** under the first two |
| 13 | in every future | 100% | passed |
| 14 | never rarer | 37.1, 51.2, 67.9% | passed |

**What to know before trusting them.**

- **Tests 1 to 8 were used to set the engine.** That it passes most of them shows that one set of rules can meet them, and no more. Tests 9 and 10 set no number, but they were run along with the others at each try, so they were not unseen.
- **Test 8 passed in an earlier version, which was worse.** That version let no country recover from a fall. It met test 3, which looks ten years ahead, and then went on: after thirty years its countries stood 35% behind the others, against 24% on record, and a third of its futures took a country from over $8,000 a person to under $1,000. The rule was changed for what the record shows after ten years (`scripts/century/healing.ts`), and test 8 went from 20 countries to 19. The limit did not move.
- **Test 12 counts storms and floods that killed many, and famines.** They grow rarer where societies adapt, because richer people are better sheltered from them. The storms and floods themselves come more often in every future. The test asked for the first and is not read otherwise afterwards.
- **Test 10 passes on the average.** Its limit did not say whether it holds for the average or for each total. Three of the 18 are over 5% worse than before: countries in conflict today, fights between two states and child deaths.
- **The past does not test the rules that carry most.** How one crisis feeds the next, debt crises, the pressure on industry and the damage above 2 °C act from 2025 on. Tests 9 and 10 run without them.
