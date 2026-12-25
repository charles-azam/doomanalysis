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

Deaths and lost living conditions are counted apart. **Deaths** are those of ten years in a row from wars, hunger, epidemics, disasters and heat, beyond what the start year had. **Lost living conditions** are counted on people and not on averages of countries; the rule is set so that the record since 1960 never leaves level 2.

## The results

Run on 25 December 2026 with the engine that made the site’s futures: 240 futures under each assumption, and 60 from each past start (`scripts/century/tests.ts 240 9 --write`). Tests 9 and 10 take the past starts of `replay.ts`. The method page shows the same table. The first figure is where societies adapt, the second where they adapt badly, the third where crises set each other off.

| | Asked | Found | |
|---|---|---|---|
| 1 | −18.2 to −7.6% | −14.5, −14.9, −14.9% | passed |
| 2 | −13.8 to −4.7% | −10.7, −11.4, −11.9% | passed |
| 3 | −30.3 to −22.3% | −23.8, −23.2, −22.9% | passed |
| 4 | × 1.64 to 3.40 | × 2.41, 2.51, 2.35 | passed |
| 5 | × 1.10 to 2.18 | × 1.40, 1.30, 1.20 | passed |
| 6 | × 0.93 to 2.10 | × 1.61, 1.74, 1.86 | passed |
| 7 | × 0.96 to 1.95 | × 1.57, 1.66, 1.57 | passed |
| 8 | 20 to 40 in the middle future under the mildest; 30 inside the range from 1980 | 20; 14 to 71 | passed, the first on its limit |
| 9 | inside in 70% or more | 11 of 14 | passed |
| 10 | at most 5% worse than before, better than “nothing changes” | 1% better on average, better on all 16 totals that have it | passed on average, not on three of 18 totals |
| 11 | poorer in 90% of pairs | 100% under each | passed |
| 12 | more often after 2075 | 0.57 then 0.50 a year; 0.60 then 0.62; 0.62 then 0.76 | **failed** under the mildest, too close to tell under the second |
| 13 | in every future | 100% | passed |
| 14 | never rarer | 37.1, 53.3, 68.3% | passed |

**What to know before trusting them.**

- **Tests 1 to 8 were used to set the engine.** That it passes them shows that one set of rules can meet all of them, and no more. Tests 9 and 10 set no number, but they were run along with the others at each try, so they were not unseen.
- **Test 12 counts storms and floods that killed many, and famines.** They grow rarer where societies adapt, because richer people are better sheltered from them. The storms and floods themselves come more often in every future. The test asked for the first and is not read otherwise afterwards.
- **Test 10 passes on the average.** Its limit did not say whether it holds for the average or for each total. Three of the 18 are 5 to 6% worse than before: countries in conflict today, fights between two states and child deaths.
- **The past does not test the rules that carry most.** How one crisis feeds the next, the slow recovery, debt crises, the pressure on industry and the damage above 2 °C act from 2025 on. Tests 9 and 10 run without them. They were written for the future only and not tried on the past before this note.
- **A weakness that no test here asks about**, found once they had passed. Test 3 is met because futures give back a tenth of the pace at which countries on record regain their best years. Run from the past, that rule ruins too many countries (`scripts/century/ruin.ts`):

| Countries that lose half of their income by 2024 | What came | As past starts run, eight runs in ten | With the slow recovery |
|---|---|---|---|
| from 1980 | 8 | 1 to 14, middle 5 | 7 to 36, middle 15 |
| from 1990 | 3 | 1 to 16, middle 6 | 6 to 27, middle 14 |
| from 2000 | 3 | 1 to 13, middle 4 | 3 to 24, middle 12 |

In the futures where societies adapt, 6.5% of countries lose half of their income by 2090 and 1.6% four fifths. Over the 65 years to 2025 3.4% lost half, and none four fifths. Even without the rule too many countries end poorer than they began in the past starts: 45 in the middle run from 1990, and 22 did. With the pace of the record in its place, test 3 fails (−20.8%), test 8 fails (16 countries) and level 3 or worse comes in 37, 48 and 66% of 120 futures. So the rule moves the main result by five points at most.
