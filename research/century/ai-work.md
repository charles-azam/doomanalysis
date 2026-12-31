# When AI does the work: the rules and their tests, written before the engine

Written on 27 December 2026. Until then the engine dated the year in which machines can do all office work and did nothing with it: nobody lost a job, no state lost its taxes, and AI only made countries richer.

## The assumption of 27 December, replaced

**Since 30 December 2026 the site follows [AGI as the main hypothesis](agi.md)**: AI can do most office work by the end of 2027 in every future, and the pace at which it takes that work is drawn, 7 years to half of it in the middle. The second point below no longer holds. The rules on jobs, pay and taxes further down still do.

- **By the end of 2027 AI can do the work of most employees.** This was assumed, not found.
- **By the end of 2028 more than half of the office jobs of the richest countries are gone.** Also assumed. Being able to do a job and having taken it are kept apart: unrest starts with the second.
- Poorer countries follow by the lag that the engine already gives them.
- The page showed the same 10,000 futures with this assumption and without the lost jobs, at the end of 2028, 2031 and 2036. The front page kept its range of dates for AI.

## What is known, with its date. AI moves fast: a figure older than three months is replaced before publishing

| What | Figure | Date | Source |
|---|---|---|---|
| Length of task AI finishes half of the time | 40 hours (13 to 2,645) for GPT-6 Astra, doubling every 3.6 months (2.1 to 4.9) | 20 November 2026 | [METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) |
| Skydive, an agent that uses a computer | about 2 minutes a task on OSWorld 2.1, against 11 before. OpenAI’s own test | 14 December 2026 | [ITPro](https://www.itpro.com/artificial-intelligence/agentic-ai/everything-you-need-to-know-about-skydive-openais-new-computer-agent) |
| Unemployment in the United States | 4.0% | November 2026 | Bureau of Labor Statistics, to be read at the source |
| Share of jobs that are office jobs (managers, professionals, technicians, clerks: groups 1 to 4 of ISCO-08) | United States 61%, Germany 60%, Brazil 34%, India 14%, Nigeria 9% | 2024 or 2025 | [ILOSTAT](https://rplumber.ilo.org/data/indicator/?id=EMP_TEMP_SEX_OCU_NB_A) |

144 of the 177 countries have a survey since 2015. 27 others have an [estimate of the ILO](https://rplumber.ilo.org/data/indicator/?id=EMP_2EMP_SEX_OCU_NB_A), China and Japan among them. Where both exist, half of them are within 0.2 points of one another. For the last 6 the share is read off income. A first draft read China’s share off its income too and got 37%; the ILO says 18%.

## The rules

1. **Jobs gone.** In each country: office jobs × the share of them that AI has taken. The share follows an S-curve after the year AI can do the work. Other jobs wait for robots.
2. **Who finds work again.** Judged, and drawn for each future.
3. **Household income.** Output still grows as before. What the jobs paid goes to the owners of the machines unless the state moves it: the median income falls, the average does not. How much the state gives back depends on the assumption on how societies answer. **Added while building:** in the year pay disappears less is bought, and output falls by a part of it. The part is drawn, 0.3 in the middle, 0.05 to 0.8 in eight futures of ten.
4. **The state.** It loses the taxes on the work that is gone: up to 16% of output in the richest countries. In the OECD taxes came to [34.2% of output in 2025](https://www.oecd.org/en/about/news/press-releases/2026/12/labour-taxes-push-tax-revenues-in-oecd-countries-to-new-high-in-2025.html), and income tax and social contributions were [49% of taxes in 2023](https://taxfoundation.org/data/all/global/oecd-tax-revenue-by-country/): 17% of output, a little of it on other income than pay. The 2% of the poorest countries is judged. The debt of the engine carries it, and its debt crises follow.
5. **Lost income and power.** Falls of democracy and coups answer to the income of households, no longer to output, by the odds already fitted.
6. **Too many graduates.** On 1975 to 2020, graduates out of work go with 1.18 times the odds of a coup (0.86 to 1.62), 1.32 of new fighting (0.90 to 1.93) and 1.17 of a fall of democracy (0.90 to 1.52), for each standard deviation, at equal income, growth, size, age and democracy. **None is proven: each margin holds no effect.** Enrolment and its rise show nothing either. So each future draws the strength of this effect from its margin, and in some it is nothing. The page shows the lost jobs without this effect and with it. **Changed on 28 December 2026, after a trial of 400 futures:** the effect was to act in every future of the site. It added half as many coups again over the century, 62 where there were 41, on odds that the record does not prove. It now acts only on the page about AI and jobs, in a column of its own. Schooling and lost prospects are tied to protest in [Campante and Chor](https://www.hks.harvard.edu/publications/people-want-fall-regime-schooling-political-protest-and-economy-0); the wider theory of too many elites is Turchin’s and is [disputed](https://writing.yaschamounk.com/p/there-is-no-surplus-elite-in-america).

## The tests, with limits that do not move

| Test | What | Limit |
|---|---|---|
| 23 | Futures in which AI never takes office work | the same as before, year by year |
| 24 | Under the assumption, office jobs gone in the United States at the end of 2028 | 50 to 70% |
| 25 | Jobs gone in the world at the end of 2028, by hand from the shares of ILOSTAT | the engine within one point |
| 26 | Futures in which too many graduates have no effect or a calming one | the share that the fitted margin gives, within 5 points |
| 27 | Taxes lost by a state | never more than what it raised on work |
| 28 | A loss of work of the size of 1929 to 1933 in the rich democracies | 5 to 50% of them fall within ten years, as some did in the 1930s |
| 29 | Level 3 or worse, all futures, each assumption | not lower than before |

## What the tests say

**Tests 24, 25 and 28 were retired on 30 December 2026.** They asked what the futures hold a year after most office jobs have gone, and no future of the site assumes that any more. All three had passed. Their questions are now asked of the spread that is drawn: tests 32, 38 and 41 of [agi.md](agi.md). Test 29 set the site beside itself before the rule, and its result stands below. Tests 23, 26 and 27 are still run: 23 on futures that draw the year of AI, 26 and 27 on those of the site.

Run on 28 December 2026 (`tests/century-jobs.test.ts`). All seven pass. Test 29 is read on the 10,000 futures of the site (`levels.json`): level 3 or worse goes from 32.3 to 34.0% where societies adapt, from 50.3 to 53.4% where they adapt badly and from 67.3 to 70.7% where crises set each other off. The debt rule corrected on the same day is in these figures too.

**Test 28 passes for a poor reason.** With a loss of work of the size of 1929 to 1933, 12.5% of the rich democracies fall by 0.12 or more within ten years. With every job kept, 12.2% do. The limit was 5 to 50%, and what meets it is the usual rate, not the lost work. The odds come from 1975 to 2020, which hold few such losses in rich countries: in Greece and Spain [over a quarter of workers were unemployed in 2013](https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?locations=GR-ES). With graduates out of work who stir up unrest, 19.8% fall. What mass unemployment does to a rich democracy is not known here, and the page says so.
