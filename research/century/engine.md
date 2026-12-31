# The century engine

One run is one possible century: <!--=countries-->177<!--/--> countries, one step a year, 2026 to 2100. This guide follows the code (`src/model/century/engine.ts`) in the order it runs, with the evidence for each rule, its test on the past and what is wrong with it.
The data and their licences are in [data.md](data.md), the full scores on the past in [replay.md](replay.md) and [fresh.md](fresh.md), the reasons for the design in [design.md](design.md), the known faults in [next.md](next.md). The numbers in this guide are written by `scripts/century/guide.ts` from the files the engine reads and from its code; a test fails when one is out of date.

## In one page

**What it is.** A simulation of the world, run <!--=middle.futures-->10,000<!--/--> times. Rates fitted on the record since 1950 decide how often things happen. Accounts of people, energy and carbon decide what is possible. The result is a range for each quantity, and a history for each run that can be replayed with one event taken out (section 14).

**Three assumptions.** Nobody can measure how societies will answer to warming and to each other’s crises. So the same futures are run three times: societies adapt, they adapt badly, or crises set each other off. The site gives the range and does not say which is right. What is shown for one numbered future follows the middle one. [What a crisis leaves behind](#what-a-crisis-leaves-behind-and-the-three-assumptions) has the rules, and [tests.md](tests.md) the tests written before them, with their results.

**What it is not.** It does not foretell one country or one year. It is no theory of why economies grow or states fight: many causes that act on each other are missing (section 17). It has no prices but those of <!--=count.goods-->nine<!--/--> goods, no government that chooses to save or spend, no water. Do not use it to invest or to choose a policy.

**Where each kind of number comes from**

| Origin | What it sets | How it is checked |
|---|---|---|
| **Fitted** on the record, 1950 to 2025 (`fit.py`, `pairs.py`, `tune.ts`) | How often conflicts, wars, coups, disasters and slumps come; growth, births, deaths, moves and carbon of each country | Seven past starts (section 13) |
| **Published**: a study, a statistic or a panel of forecasters, by its id in `parameters.json` or in `panels.ts` | Warming for each tonne, the cost of heat, nuclear winter, the level of growth, and in half of the futures AI, the bomb and made epidemics | By its authors |
| **Read by Claude**, a language model, with sources | The country files, the technologies, the hazards, and AI, the bomb and made epidemics in the other half | Not at all before 2027 to 2029 |
| **Judged**: a constant typed in the code | What no source gives, such as who joins a war; section 16 lists all of them | In part, where past starts use it |

No other model is used.

**The test.** The engine starts in 1980, 1985, 1990, 1995, 2000, 2005 and 2010, knowing only the years before, and runs to 2025. Its typical miss for a country is set against the best of the simple forecasts, such as “nothing changes” or “every country at the typical pace”. A number that the engine reads from outside the record goes to one of them too. <!--=past.blind-->Chosen blind, each start takes the one of twelve versions of the engine that did best from starts at least ten years older. From five starts it then came closer than the best simple forecast in 17 of 35 comparisons, was level in 4 and further off in 14. Its miss was 6% smaller on average. The version in use was picked after the scores were seen. On the same 35 it is closer in 16, level in 2 and further off in 17.<!--/--> The versions were written by people and a language model who knew how those years went, and no choice can undo that (section 13).

**What no test reaches.** <!--=past.untested-->No start in the past can test the country files, the forecasts of the International Monetary Fund, AI, the views of Claude and of the panels, or the level of growth that is set by hand. They have no past to be tried on.<!--/--> <!--=past.oneblind-->One test is blind: the forecast for 2027 to 2029, written on 31 December 2026 by the engine with the fingerprint 3bd0f4214bc3. Its rule of scoring is written with it and names five ways to fail. An engine rebuilt before 2027 begins writes it anew. After that the script refuses to.<!--/--> It is in [next-test.md](next-test.md).

**The engine in use, after the scores were seen**, on what each start is asked:

<!--=table.duels-->

| Of 7 starts | Closer | of these beyond luck | Level, within 3% | Further off | of these beyond luck | What came closer |
|---|---|---|---|---|---|---|
| Income per person | 4 | 0 | 1 | 2 | 0 | “the average since 1870” |
| Life expectancy | 4 | 3 | 1 | 2 | 0 | “the pace of its peers” |
| Child deaths | 1 | 0 | 1 | 5 | 1 | “the typical pace” |
| Births per woman | 7 | 5 | 0 | 0 | 0 | – |
| Population | 7 | 7 | 0 | 0 | 0 | – |
| Carbon per person | 2 | 0 | 0 | 5 | 1 | “the pace of its peers” |
| Liberal democracy | 0 | 0 | 3 | 4 | 3 | “the pace of its peers”, “nothing changes” |
| Chance of a conflict in each country, against a formula with four facts | 7 | 3 | 0 | 0 | 0 | – |

<!--/-->

**Income first.** <!--=past.income-->On income no lead of the engine is beyond luck. At every start it reads one number that the other simple forecasts do not get, the average growth of the world since 1870. Beside a forecast that gives every country that average, the engine is closer from four of seven starts, level from one and further off from two. Beside the others alone it is closer from seven of seven starts. Beside every country at the engine’s own pace of the world it is closer from five of seven starts and further off from two: that is what its rules for single countries add.<!--/--> In all the engine is <!--=past.simple-->closer than the best of the simple forecasts in 25 of 49 comparisons and further off in 18, mostly on child deaths and carbon per person. The seven starts overlap, and the rules were chosen after these scores were seen<!--/-->. <!--=past.luck-->With the world’s regions drawn again, 15 of the 25 wins and 5 of the 18 losses are beyond luck.<!--/-->

**Its ranges** should hold what comes eight times in ten. <!--=past.totals-->Of the counts of violence, 10 of 49 fell outside their 80% range, where 10 would be right: 3 of 14 on fights and wars between states, 3 of 7 on coups and 4 of 28 on conflicts inside countries. Of the other totals 8 of 77 did, where 15 would be right.<!--/--> On the totals of the world its middle is closer than every simple forecast in <!--=past.closer-->32 of 77 comparisons<!--/-->.

**The five limits that matter most**

1. **Judgment carries what differs most between futures.** AI, nuclear weapons and made epidemics follow readings by Claude in half of the futures and five published panels in the other half. The half is a judgment, and no past start tests any of it. What each side alone gives is in section 10.
2. **The level of growth is set from outside.** Each century takes one of five published sources, which adds <!--=lean.moved-->+0.43 points a year from 2032 to 2040, +0.73 from 2041 to 2050, +0.50 and +0.26 in the next two decades and +0.15 from 2071 on, on average over the sources<!--/-->. <!--=lean.effect-->Without that the middle income of 2100 where AI does not explode would be $53,000, not $65,000.<!--/-->
3. **Conflict is counted wrong for the world.** The number of countries in conflict lies outside its 80% range in <!--=past.years-->32%<!--/--> of the years, where 20% would be right, and old starts expect too many wars between states: <!--=past.wars-->28 against 10 from 1980<!--/-->.
4. **Warming is no independent forecast.** The clean power behind it was set on the scenarios of the International Energy Agency, and the last starts expected too little of it: <!--=past.clean-->30% of the world’s power in 2025 against 43% from 2005, outside its range from two starts<!--/-->.
5. **It did not see the one great turn.** <!--=democracy.missed-->From 1980 and 1985 the engine expected the average country at 0.23 and 0.24 in 2025, on a scale of liberal democracy from 0 to 1, and 0.37 came. From 1985 it expected 5 of the 140 countries under 0.5 to pass that mark, and 54 did.<!--/--> No rule of those years could know the wave of 1990, and the ranges missed it too.

## What it found

Results of the record or of the test, and not of an assumption. The last three are about the engine itself.

1. **New conflicts are old ones.** Of the conflicts begun inside countries since 2000, <!--=relapses-->89%<!--/--> came in a country that had known one before (section 6).
2. **Growing rich shows no clear peace.** Rich countries fight less inside, but the slope of a new conflict on income is <!--=development.slopes-->−0.75 (standard error 0.10) between countries and −0.26 (standard error 0.15) within one country over time<!--/-->: the second lies within two standard errors of none. It matters: with no effect <!--=slope.none-->40 (15 to 79)<!--/--> countries are in conflict in 2100, in a range as wide as the past asks for, with the drawn effect <!--=slope.used-->25 (8 to 63)<!--/--> (section 6). <!--=slope.missed-->The starts of 2005 and 2010 foresaw 22 and 21 for 2025, and 33 came. Missed in the same proportion, the 25 of 2100 would be 38. If riches brought no peace, it would be 40.<!--/-->
3. **Great powers fight far from home only against states that are not free.** The record holds <!--=far.table-->14 such fights since 1951, every one against a state with a democracy score under 0.2<!--/-->. Of the other states of those years 48% stood under that. The mark of 0.2 is read off the same fights (section 7).
4. **Dear grain is not shown to start famines.** Over 23 famines since 1968 each 1% missing from the world’s harvest goes with 0.10 more in log-odds, with a standard error of 0.08. Every great famine since 2010 came with fighting (section 5).
5. **Arrivals are not shown to raise homicides.** Each 1% of people who arrived since 1995 went with <!--=hosts.rich-->3.8% more homicides across the 22 countries that were rich then (95% range −3.3% to +9.6%)<!--/-->. That cannot be told from none (section 11).
6. **The Monetary Fund’s six-year forecasts were worth <!--=fund.slope:2-->0.71<!--/--> of what they said** outside the largest economies (95% range <!--=fund.slopes.0:2-->0.63<!--/--> to <!--=fund.slopes.1:2-->0.83<!--/-->, <!--=fund.cases-->2,026<!--/--> forecasts, section 11).
7. **Half of a recent pace is worth keeping.** On 1870 to 1979 the average of the pace just seen and the long one misses the next 45 years by <!--=long.half-->1.25<!--/--> points a year, the pace alone by <!--=long.pace-->1.35<!--/--> and the long average alone by <!--=long.usual-->1.28<!--/--> (section 4). The gain is small and holds in all four tests.
8. **Simple rules are hard to beat** (section 13). On child deaths “every country at the typical pace” is closer from <!--=duels.child-->five<!--/--> of seven starts. <!--=past.names-->Over all starts the engine named 189 of the 273 countries where conflict came, and a formula with four facts, in the better of two ways to fit it, 176: a lead beyond luck from no start.<!--/-->
9. **No past start saw poor countries catch up.** From 1980 to 1990 the engine has the poor falling further behind, and they gained <!--=caught.came-->0.29 to 0.39<!--/--> points a year for each step of e in income. The change came after about 1990, and no earlier year holds it (section 15).
10. **What matters most depends on which futures count.** <!--=weights.rests-->Over all futures, the life score in 2100 rests most on whether an AI escapes control (41%) and wars between states and the bomb (31%). Among the futures that reach 2100, it rests most on wars between states and the bomb (27%) and who is right about AI and the bomb (19%) and votes, coups and democracy (18%).<!--/--> Of the differences in income the growth of the world makes <!--=weights.income-->43% over all futures and 58% among those that reach 2100<!--/--> (section 14).

## 1. What a run starts from

**The panel** (`panel.py`) has one row for each country and year: <!--=countries-->177<!--/--> places with at least 300,000 people in 2025, 1950 to 2025, <!--=panel.rows-->13,452<!--/--> rows.
Territories that are no state are left out ([the data](data.md)), but for Hong Kong and Puerto Rico, which have people and an economy and no conflict, coup or fight. Years before a country was a state do not count in the rates of conflict and coups.
Income is the World Bank’s in 2021 international dollars, carried back by the growth of its constant-dollar series and then of the Maddison Project.
Conflict inside a country has three levels: 0, 1 (25 battle deaths in the year) and 2 (1,000, called a war). The United States against al-Qaeda is left out from 2001.

**The start** (`start.py`, `starts/2025.json`) gives each country its people by age, income, inequality, life expectancy, child deaths, births, democracy, debt, carbon, clean electricity, clean air, fighting, years of peace and neighbours. The end of the file lists how gaps were filled.

- **Migration** starts from the average of the United Nations’ projection for 2030 to 2050, because one year of flight says little about the next fifty. Past starts use their own last ten years.
- **What has just happened still counts.** The start holds how much each country’s income grew in each of the last three years, and the year of its last conflict and coup. So a conflict of 2025, a coup of 2025 or a fall of output in 2024 weighs on 2027 as one begun in a future does (section 11): <!--=recent-->conflicts begun in Angola, Haiti, Iran, Lebanon, Russia and South Sudan, coups tried in Benin, Bangladesh, Bolivia, Gabon, Guinea-Bissau, Madagascar, Niger and Sudan, and output that fell by over 7% in Equatorial Guinea, Kuwait, Palestine, Sudan, South Sudan, Timor-Leste and Yemen, all from 2023 to 2025<!--/-->.
- **No country starts from the year of a disaster.** Where one of the last three years took more than 2.5 years of life at once, as in Gaza and in the flood of Derna in Libya, lives and child deaths start from the year before the blow, and what it took counts in the year of the start alone, as a dip. The two bounds are judged. The rule is weak where the blow goes on, as in North Korea from 1995.
- **Feeling safe** is the latest survey of adults walking alone at night (indicator 16.1.4), which <!--=safe.asked-->55<!--/--> countries have. For the <!--=safe.unasked-->122<!--/--> others it is <!--=safe.line-->`0.8 − 0.09 · ln(homicides per 100,000)`, held between 0.3 and 0.92<!--/--> (judged). In <!--=safe.region-->17<!--/--> of them homicides are missing too, and the middle of the region is taken.
- **Warheads** of the nine nuclear states, those each could use in 2026, come from the [Federation of American Scientists](https://fas.org/initiative/status-world-nuclear-forces/): <!--=warheads-->Russia 4,400, United States 3,700, China 620, France 290, United Kingdom 225, India 190, Pakistan 170, Israel 90, North Korea 60<!--/-->.
- **Temperature** is the average of 2015 to 2024 (`goods.ts`). Four small states take that of 1995 to 2014 (World Bank, Climate Change Knowledge Portal), Kosovo that of Albania.

**The country files** (`countries/*.json`), one for each of the <!--=countries-->177<!--/-->, were written by Claude from sources listed in each file, as of 23 December 2026. A file holds the actors, the parties, the divides with their sides, the rivals, the next election, the stories that could come true, and four tilts: civil war, coups, loss of democracy, growth. `cast.ts` keeps what the engine needs. A divide has a rung from 0 (none) to 5 (war), a trend from −2 to 2, a share of the country, and for each side its usual moves in calm and in tense years.

**2026 is read, not drawn.** Fights between states are set as section 7 says. Inside a country the count decides: the deadliest conflict from January to November 2026, scaled to twelve months (`seen-2026.json`, UCDP, provisional). With 25 dead it is a conflict, with 1,000 a war. The country file says which quarrel it is and how hot 2027 begins.

**Today is the end of 2026, and a year stands for its end.** 2027 is what holds on 31 December 2027, after all that happened in it. `clock.ts` says so once, and every page and every count of the futures starts from there: whether life or income in 2100 is worse than today, which wars are of today, and the first of the new ones, in 2027. What a country has today is the middle of 101 futures at the end of 2026 (`now.ts`), since the growth of that year is not counted yet. A figure measured in 2025 keeps its year.

- The files and the count do not always agree. <!--=seen.differ-->The files put fighting at rung 4 where the count is under 25 in Angola, Brazil, Ecuador, Libya, Mexico, Papua New Guinea, Rwanda, Chad and Togo. They put a war where the count is under 1,000 in Haiti, and less than a war where it is over in Lebanon and Palestine. The count has a conflict that no file has at rung 4 in Russia<!--/-->. Some of these files describe gangs or a war with another state, which the record leaves out.
- The dead of 2026, inside countries and between states, are this same count, and 2027 starts from there. In 2026 no sudden event is drawn and democracy moves only by its slow drift. A coup of that year counts where a source has it: <!--=tried-->the one that failed in Niger on 29 August ([Wikipedia](https://en.wikipedia.org/wiki/2026_Nigerien_coup_attempt))<!--/--> (`known-2026.json`). Each country grows as the Monetary Fund’s estimate says (section 11), give or take a little: the world’s growth has <!--=code.first.0-->0.3<!--/--> of its usual surprise and that of countries <!--=code.first.1-->0.4<!--/-->.

**The world files** (`world/*.json`) hold <!--=count.technologies-->72<!--/--> technologies, <!--=count.hazards-->40<!--/--> hazards, <!--=count.dates-->120<!--/--> dates already in the calendar, and the published numbers.

**The voices** (`judgement.json`) are <!--=count.readings-->five<!--/--> separate readings by Claude of what no record can measure, and <!--=count.panels-->five<!--/--> panels of forecasters written the same way (section 10).

## 2. What makes one century differ from another

Every random number is a hash of four things: the number of the century, the process, the place and the year (`draws.ts`). So century 4,812 is the same for everyone, and taking one event out leaves every other draw as it was.

**Drawn once for the whole century.** `z` is a draw from a bell curve. “Published range” means that the draw runs through the 10th, 50th and 90th hundredths of `parameters.json`, under the id given.

| What | How | Origin |
|---|---|---|
| Which fit of the rates holds | One of <!--=count.fits-->24<!--/-->, each fitted again on countries drawn with replacement | Fitted |
| Which voice holds | One of the <!--=count.readings-->five<!--/--> readings or of the <!--=count.panels-->five<!--/--> panels, each as likely | Read by Claude, or published |
| The path of AI | The fastest in every future of the site, whose AI comes by the end of 2027 (section 10). Where the year of AI is drawn: stall, steady, fast or explosive, by the voice’s chances | Assumed; read by Claude, or published |
| The year of remote work, of the billionth robot, and the size of the boost | The voice’s middle, times e to the power <!--=code.spreads.0-->0.3<!--/--> z, <!--=code.spreads.1-->0.25<!--/--> z and <!--=code.spreads.2-->0.35<!--/--> z. The robots come at least a year after remote work | Middle as above, spread judged |
| The power that explosive AI takes | <!--=datacentres.explosive-->4.4% to 20% of the world’s power, 9% in the middle<!--/--> (section 11) | Published range `ai-power-share`, its high end judged |
| How much of AI’s gains reaches the poorest | <!--=code.aiPoor.0:%-->45%<!--/--> to all of it, each as likely (section 10) | Judged |
| Whose figure for the growth of the world holds | One of five published sources, each as likely (section 4) | Published, the weights judged |
| Long-run growth of the world | Spread <!--=code.longRun.0-->0.92<!--/--> × <!--=published.growth-long-run-spread.value-->1.1<!--/--> points a year, in over <!--=code.longRun.1-->15<!--/--> years (section 4) | Published range `growth-long-run-spread`, the rest judged |
| How fast poor countries catch up | Between the fit on all years and the fit on the last thirty | Both ends fitted, even between them (judged) |
| Each country’s own pace of growth | See section 11 | Fitted |
| Warming for each tonne | <!--=published.warming-per-1000-gtco2.value-->0.45<!--/--> °C per 1,000 billion tonnes, spread <!--=warming.spread-->0.186<!--/-->. The published <!--=published.warming-per-1000-gtco2.low-->0.27<!--/--> to <!--=published.warming-per-1000-gtco2.high-->0.63<!--/--> holds two chances in three | Published: `warming-per-1000-gtco2` |
| Warming by other gases, output lost to heat, energy saved each year, price of lost supply, trade lost to a great war | Published range | `warming-other-gases`, `damage-world`, `energy-saving-yearly`, `oil-price-per-lost-supply`, `trade-lost-to-great-war` |
| Harvest swings for each degree, price of a lost harvest, famine for dear grain | Published range | `harvest-spread-per-degree`, `grain-price-per-lost-harvest`, `famine-per-dear-grain` |
| Conflict for each degree and for arrivals from wars, pacts honoured | Published range | `conflict-per-degree`, `conflict-per-arrivals`, `pacts-honoured` |
| What arrivals do to output and to homicides | One draw each, for all countries (section 11) | Published studies, `hosts.json` |
| How much more often natural epidemics come from 2050 on | <!--=published.pandemic-risk-growth.low-->1<!--/--> to <!--=published.pandemic-risk-growth.high-->3<!--/--> times today’s chance, <!--=published.pandemic-risk-growth.value-->2<!--/--> in the middle | Published range `pandemic-risk-growth` |
| Carbon of the land from 2085 on | See section 11 | Published, low end judged |
| Trend of the clean share of power | <!--=energy.power.cleanTrend-->0.053<!--/--> a year in log-odds, spread <!--=energy.power.cleanSpread:3-->0.019<!--/--> (section 11) | Middle judged between two published scenarios, spread fitted |
| The extra clean power | Its pace is e to the power <!--=code.pace.0-->0.5<!--/--> z, its middle year moves by <!--=code.clean.4-->6<!--/--> years for each z (section 11) | Judged |
| When each technology arrives | Through its 10th, 50th and 90th hundredths, never before half the road to the 10th | Read by Claude |
| Where births settle in the world and in each country | See section 11 | Fitted: `births.settle` in `fit.py` |
| How fast child deaths fall | Anywhere between two paces, that of the average person’s country and that of the middle country, then a bell curve around it | The paces and the width fitted |
| How far energy stops following income where people are rich | From not at all to the whole of the fit (section 11) | Both ends fitted, even between them (judged) |
| How much of the calm of rich countries comes to one that grows rich | From none to all (section 6) | Fitted: `shares` in `fit.py` |
| How deadly each country’s years of fighting are | See section 6 | Fitted: `pairs.py` |

**Drawn every year**: each event, each country’s surprise in growth, health, births, carbon, democracy and migration, and the slow walks below.

**Eras.** Four slow walks move the log-odds of fighting, wars inside countries, coups and fights between states for the whole world at once. Each year adds <!--=eraStep-->`0.055 · w · z`<!--/-->, less half its square, so that the walks widen the range of wars and hardly move their number. `w` is the stretch of section 13, learned for each walk from the misses of its own kind of violence. The step is judged. Child deaths, births, life expectancy, carbon and democracy have shared waves whose size and memory are fitted, and a slow pace that strays for a decade or so (sections 8 and 11), stretched by the misses of their own world average.

## 3. Technology (block 1 of the code)

Each technology has a road to travel, in years at the pace of 2026. A year covers `turmoil / (1 − θ + θ / s)` of it. θ is the part of the road that is thinking, and `s` rises from 1 to <!--=speed.top-->7<!--/--> as AI takes over remote work. Trials and building do not go faster. `turmoil` falls to <!--=code.turmoil.3-->0.5<!--/--> when the world economy is in a slump. After a catastrophe the pace falls as far as the world’s output stands below its highest, and the years of AI move back in the same way, because research has kept its share of output (1.9 to 2.6% from 1996 to 2023, [World Bank](https://ourworldindata.org/grapher/research-spending-gdp)). A technology waits for those it needs, and none arrives before 2027.

Once it arrives it spreads along an S-curve centred <!--=code.spreading.0-->7<!--/--> years after. Its effects on child deaths, life expectancy, clean power and carbon removal are totals. Its effect on growth is a yearly addition that ends <!--=code.spreading.3-->37<!--/--> years after arrival. Dates, thinking shares and effects are read by Claude, with sources. The speed-up and the shape of the spread are judged.

**<!--=technologies.acting-->24<!--/--> of the <!--=count.technologies-->72<!--/--> technologies change a number**: child deaths, life expectancy, growth, clean power or carbon taken from the air. The others are only told. <!--=Technologies.noted-->Fifteen<!--/--> files also note cheaper energy or more food (`energyCost`, `food`), which nothing reads: no source gives their size.

**Ordinary medicine is counted once.** The fitted pace of health holds vaccines, drugs and screening. Only what is new in kind comes on top: medicines against ageing, and cells made young again.

## 4. The world economy and scarce goods (blocks 2 and 3)

**World growth** of income per person each year:

<!--=formula.world-->

    shared(t) = m + L + 0.192 · (shared(t−1) − m − L) + noise

<!--/-->

`m` is <!--=rates.growth.world.mean:p2-->1.86<!--/-->% a year: half the average of the last 30 years, <!--=rates.growth.world.recent:p2-->2.16<!--/-->%, and half the average since 1870, <!--=rates.growth.world.usual:p2-->1.57<!--/-->%, both of the middle country. `L` is the century’s long-run draw. The noise gives `shared` the spread of the last 40 years, <!--=rates.growth.world.spread:p2-->1.53<!--/--> points, times `jumps`, as a bell curve: without 2020 and 2021 the world’s yearly growth since 1951 has hardly longer tails than one. What makes a year extreme here is an epidemic, a war, lost trade, a disaster or AI, each drawn on its own. Regions share a further shock. Below −<!--=code.slump.0:%-->1.2%<!--/--> the year is recorded as a world slump.
`jumps` is <!--=tuned.jumps:2-->0.82<!--/-->. It makes the income of the world jump from year to year as much as in the 40 years before the start: by <!--=jumps.record-->1.65<!--/--> points. The futures have <!--=dated.checks.jumps:2-->1.70<!--/-->. <!--=years.sentence-->Where AI adds nothing unusual the best year of a century is +5.5% in the middle (+3.8% to +7.7%) and the worst −5.2% (−14.9% to −1.8%). The record since 1961 has +5.7% in 2021 and −3.8% in 2020. 47% of these futures hold a better year, and 66% a worse one. Among all futures the best year is +6.3% in the middle.<!--/--> Six earlier years were worse: in 1914, 1930 to 1932, 1945 and 1946 the 36 countries with yearly numbers together lost 5.5% to 7.1% in each, weighed by their people of 1950 ([Maddison Project](https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-project-database-2023)).

**Two ceilings**, one for a country and one for the world. No country rises above <!--=code.lid-->2.3<!--/--> times the middle income of the 25 richest, but to get back what a catastrophe took from it: only sellers of oil and gas ever have, and of the others Luxembourg came closest, in 2001. And the world never needs over <!--=code.saved:%-->4%<!--/--> less energy a year for the same output. That is the pace governments promised in 2023 for 2030; the best year on record, 1980, had 3%. The energy it asks for grows by <!--=code.energy.0:%-->6%<!--/--> a year at most (section 11), so its output grows by the two together, <!--=code.output:p-->10<!--/--> log points or 10.5% a year: what would pass that is not made. With three years of output in capital, of which 5% wears out each year, that takes 45% of output invested, as much as China at its most. <!--=ceilings.sentence-->Where the year of AI is drawn, the limit on saving holds in some year of 28% of futures and that on demand in 7%. In 72% a country that began well below the first ceiling reaches it. The world’s output grows as fast as it may in some year of 6% of these futures. Their richest country of 2100 has $0.67 million a person in the middle, and $17 million in the most extreme of 947 futures.<!--/--> <!--=rich.sentence-->In the futures of the site a country passes $1 million a person by 2100 in 52% of cases. Singapore starts at $140,000, and 2.6% a year for 75 years is enough. In one future of a hundred the average person of the world ends above $917,000.<!--/--> These incomes add up yearly growth, and are no account of what people would buy. The highest come where AI explodes in a century whose long-run draw is high as well. A bound at the fastest 50 years that any country has had, 7.6% a year in China, would change few of them: in 400 futures, nine in ten of the countries above $1 million grew slower than that from 2050 to 2100.

**How much of a pace lasts.** Fast growth returns towards its long average ([Pritchett and Summers 2014](https://www.nber.org/papers/w20573)). How far was settled on old years alone (`long_run.py`): for 31 countries the Maddison Project has nearly every year from 1870 to 1979. Three rules forecast their next decades. No year after 1979 is read. The typical miss, in points of growth a year:

<!--=table.long-->

| Years seen | Years ahead | Cases | The pace just seen | The average since 1870 | Half and half |
|---|---|---|---|---|---|
| 20 | 20 | 310 | 1.64 | 1.59 | 1.54 |
| 30 | 30 | 186 | 1.57 | 1.53 | 1.51 |
| 20 | 45 | 155 | 1.35 | 1.28 | 1.25 |
| 30 | 45 | 93 | 1.42 | 1.42 | 1.37 |

<!--/-->

Half and half misses least in all four, and every start takes it. Before 1950 the average is the growth of the middle one of 74 countries from 1870 to 1950, 1.00% a year; from then on it is the panel’s. The two parts were <!--=mean.starts-->2.70% and 1.46% from 1980; 2.27% and 1.44% from 1990; and 1.84% and 1.46% from 2000<!--/-->.

**The level of growth is set from outside.** With nothing added the rule gives less growth than most who forecast a century, and they do not agree. So each century takes one of five published sources, each as likely as another (judged; `aim` and `weight` in `projections.json`). The level was set before a crisis left scars and before warming cost what it does now, and `tune.ts` keeps it unless asked with `--growth`. No source counts either, so both come off: where AI does not explode, the middle future lies a little under its source. The table is made where societies adapt badly.

<!--=table.outlooks-->

| Source | Its growth to 2050, % a year | and after | Added to 2050, points a year | and after | The engine’s middle where AI does not explode | Income in 2100: engine | as published |
|---|---|---|---|---|---|---|---|
| 13 economists | 2.59 | 1.58 | +1.11 | +0.21 | 1.63 (0.4–2.9) | $74,000 ($30,000–$190,000) | $92,000 |
| Müller, Stock and Watson | 2.05 | 2.04 | +0.55 | +0.63 | 1.68 (0.3–2.9) | $77,000 ($28,000–$199,000) | $101,000 |
| Rennert and others | 1.60 | 1.60 | +0.09 | +0.23 | 1.31 (0.1–2.5) | $59,000 ($23,000–$145,000) | $73,000 |
| SSP2, middle of the road | 1.88 | 1.60 | +0.38 | +0.23 | 1.46 (0.1–2.7) | $65,000 ($24,000–$169,000) | $78,000 |
| OECD, baseline | 1.62 | 1.25 | +0.11 | −0.09 | 1.15 (−0.1–2.5) | $52,000 ($20,000–$138,000) | $61,000 |

<!--/-->

On average the five have <!--=sources.first-->1.95<!--/-->% a year to 2050 and <!--=sources.second-->1.61<!--/-->% after, <!--=sources.whole-->1.73<!--/-->% over the 75 years. Some of them are kin: Rennert and others build on the method of Müller, Stock and Watson, and SSP2 and the OECD’s baseline are both scenarios without chances. With each of these pairs counted once the average is <!--=sources.paired-->1.76<!--/-->%.

- **AI that explodes comes on top**, and so does AI by the end of 2027. None of the five foresees it. The economists named AI among what could most lift growth, so what AI adds where it stalls, is steady or is fast lies inside their figure, and is not added to it.
- **Beside the record.** <!--=level.best-->The world’s best 25 years on record had 2.20% a year, from 1994 to 2019. The middle of the futures of the site has 3.34% to 2050. Where the year of AI is drawn and AI does not explode it is 1.65%.<!--/-->
- **To 2031 the Monetary Fund’s forecasts set the pace** (section 11). What the source adds comes in evenly over the <!--=code.slide.1-->10<!--/--> years after <!--=code.slide.0:y-->2031<!--/-->, the same for every country, the ten for which the Fund forecasts nothing among them. It goes to its later level over the <!--=code.slide.3-->30<!--/--> years to <!--=code.slide.2:y-->2070<!--/--> (judged). <!--=pace.soon-->Where the year of AI is drawn the middle future has 1.7% in 2030, 1.8% in 2031, 1.5% in 2032, 1.6% in 2033, 1.9% in 2035 and 2.5% in 2040.<!--/-->
- **What is added** is <!--=lean.moved-->+0.43 points a year from 2032 to 2040, +0.73 from 2041 to 2050, +0.50 and +0.26 in the next two decades and +0.15 from 2071 on, on average over the sources<!--/-->. `tune.ts --growth` finds it, on futures of each source. Section 15 gives the level with nothing added.
- **The spread.** `L` sets the centuries apart by about as much as the economists disagree. Its factor <!--=code.longRun.0-->0.92<!--/--> is judged, because yearly shocks and AI already give a part of the published spread. <!--=poorer.sentence-->In 2.5% of the futures that reach 2100 the average person is poorer then than today. Those that a machine, a war or an epidemic stops are left out: 9,233 of 10,000 remain.<!--/-->

<!--=table.growth-->

| Growth of income per person from 2026 to 2100 | Share of futures | Futures that reach 2100 | Middle, % a year | 80% range | Poorer in 2100 than today |
|---|---|---|---|---|---|
| **The site: AGI by the end of 2027** | 100% | 9,233 | 2.16 | 0.7–3.7 | 2.5% |
| **The year of AI drawn** | 100% | 9,482 | 1.65 | 0.3–3.1 | 6.5% |
| AI stalls | 14% | 1,374 | 1.19 | −0.1–2.4 | 11.3% |
| AI is steady | 27% | 2,584 | 1.35 | 0.1–2.6 | 9.3% |
| AI is fast | 35% | 3,334 | 1.66 | 0.3–2.9 | 5.5% |
| AI explodes | 24% | 2,190 | 2.36 | 1.0–3.8 | 1.6% |
| AI stalls or is steady | 41% | 3,958 | 1.30 | 0.0–2.5 | 10.0% |
| AI does not explode | 76% | 7,292 | 1.44 | 0.1–2.7 | 7.9% |
| The published sources, on average, and the lowest and the highest |  |  | 1.73 | 1.37–2.04 |  |

<!--/-->

**<!--=Count.goods-->Nine<!--/--> goods**: oil, gas, grain, fertilizer, chips, copper, rare earths and magnets, batteries, medicines. Who sells and who buys comes from BACI, 2024. A seller loses a part of its exports in a civil war, a war with another state on its soil, a disaster or a coup (judged, section 16).

- **Prices.** The price rises by `exp(squeeze · extra loss) − 1`, and <!--=code.price.0:%-->55%<!--/--> of the rise is left a year later. `squeeze` is measured for oil (`oil-price-per-lost-supply`) and taken to hold for the others, except grain, which has its own (`grain-price-per-lost-harvest`). More than <!--=code.shortage.0:%-->3.5%<!--/--> of supply lost over the usual is recorded as a shortage. Only what is lost beyond the first year played counts, because the exports of 2024 already hold the wars of that year.
- **Who pays.** A country pays or gains by its net purchases, <!--=code.bill.0:%-->8%<!--/--> of its income at most. A seller is paid for what it still sells. Net purchases are in dollars of trade, and income is put into them by each country’s own ratio of 2024 ([World Bank](https://data.worldbank.org/indicator/NY.GDP.MKTP.CD), `goods.ts`).
- **Straits and embargoes.** The record holds five sudden losses of oil in 54 years: 1973, 1979, 1980, 1990 and 2026. They took <!--=code.shut.3:%-->7.5%<!--/-->, <!--=code.shut.4:%-->8.5%<!--/-->, <!--=code.shut.5:%-->6.5%<!--/-->, <!--=code.shut.6:%-->6.5%<!--/--> and <!--=code.shut.7:%-->13%<!--/--> of the oil the world used ([4.5, 5.6, 4.3 for 1990 and 14 million barrels a day](https://www.khaleejtimes.com/world/mena/how-the-iran-war-oil-and-gas-supply-shock-compares-with-past-disruptions), and [4.1 when Iraq attacked Iran](https://govexec.com/magazine/features/2006/03/oil-crises/21422)). The loss of 2026 is in the prices the futures start from. From 2027 on one of these losses, any as likely as another, comes in <!--=code.shut.2:%-->4.5%<!--/--> of years, and in <!--=code.shut.1:%0-->25%<!--/--> of the years after a state on the Gulf has fought another state (both judged): in 9.5% of years together, where the record has 9.3%. The sellers behind the Strait of Hormuz lose it, in step with what they sell. It lasts one year.
- **The end of oil.** As the world burns less oil, those who sell oil and gas lose that income, dollar for dollar. What a country sells is a share of its output: its sales of 2024 times the world’s use of oil, over the largest output it has had since the start. From 2032 on that part of its output takes no share in the growth of the rest nor in that of its people; until then the Fund’s forecast counts it. The largest share today is <!--=oil.largest-->59%, in Guyana<!--/-->. What the money paid for at home is left out, so this is a floor: from 1980 to 1990, when prices fell, income per person fell by 55% in Saudi Arabia and by 32% in Kuwait.
- **A war between large economies breaks trade** for everybody. For the United States against China the loss of the first year is the one [Bloomberg Economics](https://www.insurancejournal.com/news/international/2026/02/12/857770.htm) computed in 2026: <!--=code.trade.8-->9.6<!--/-->% of the world’s output and <!--=code.trade.0-->40<!--/-->% of Taiwan’s (`trade-lost-to-great-war`). A war over Taiwan without the United States costs what the same source gives for a blockade, <!--=code.trade.10-->5.3<!--/-->%. For any other war the loss is judged: the same for all, in step with the smaller economy of the two. <!--=code.trade.14:%-->13%<!--/--> of what is lost comes back each year.
- **Failed harvests.** Each year the world’s harvest lands off its trend by a draw with long tails (Student’s t, <!--=code.harvest.0-->5<!--/--> degrees of freedom), as widely as since 1961: <!--=published.harvest-spread.value-->2.5<!--/-->% (`harvest-spread`, worked out from FAOSTAT). The swings widen by <!--=published.harvest-spread-per-degree.low-->4<!--/--> to <!--=published.harvest-spread-per-degree.high-->20<!--/-->% of themselves for each degree (`harvest-spread-per-degree`). A loss of 1% makes grain <!--=published.grain-price-per-lost-harvest.value-->4.5<!--/-->% dearer. More than <!--=code.harvest.3:%-->4%<!--/--> lost is recorded as a failed harvest. The slow loss of yields is part of the cost of warming.

## 5. Disasters and epidemics (block 4)

Each of the <!--=count.hazards-->40<!--/--> hazards has a yearly chance and three sizes of toll, taken by Claude from published studies. The damage to output is judged. Floods and storms come more often as the world warms, and epidemics by their own rule. The other chances do not change with the state of the world. A fault, a volcano or a slope that has broken stays quiet for the rest of the century; Nyiragongo alone rests for 19 years. An eruption as large as Tambora’s has no place: it takes its dead and its damage from every country, the poor before the rich.

**Every other great earthquake, flood and storm** comes from the record (`disasters.py`: EM-DAT through Our World in Data, 1965 to 2024). A disaster is great where it kills one person in 2,000, or <!--=disasters.great.2-->10,000<!--/-->, and <!--=disasters.great.1-->100<!--/--> at least (judged).

- Its yearly chance follows income, people and what the country itself has seen, all drawn together by one penalty. For floods the area and the region count too. For earthquakes and storms the ground and the sea do: how many people live in a year through shaking above VIII on the Mercalli scale, or through cyclone winds of category 3 or more ([INFORM Risk Index](https://data.humdata.org/dataset/inform-risk-index), 2025).
- Where fewer than 2 people in a million a year feel such shaking, or 100 in a million a cyclone of any strength, and the record before the start has no deadly one, none comes (both bounds judged). So <!--=disasters.quakes-->71<!--/--> countries can have a great earthquake and <!--=disasters.storms-->52<!--/--> a great storm.
- Its dead are drawn from the sizes on the same list up to three times the least that enters the fit. Above that they follow a Pareto law of power <!--=disasters.tails-->0.60 for earthquakes, 0.88 for floods and 0.67 for storms<!--/-->, each drawn towards that of all kinds, so that one can kill more than any since 1965. The most is the deadliest of its kind in history (<!--=disasters.most-->830,000; 3,700,000; and 500,000<!--/--> dead, [list](https://en.wikipedia.org/wiki/List_of_natural_disasters_by_death_toll)) and the largest share of a people that one has killed, <!--=disasters.worst-->2.3%<!--/--> (both judged). <!--=disasters.unseen-->From the seven past starts, on the years after each, the law expects 111 disasters of 10,000 dead or more, where 91 came and the sizes on the list alone expect 140, and 14 of 100,000 dead or more, where 20 came and the sizes on the list alone expect 16.<!--/-->

<!--=table.disasters-->

| In a century, on the countries of 1965 to 2024 | 10,000 dead or more: the rule | As from 1965 to 2024 | As from 1900 to 1964 | 100,000 dead or more: the rule | As from 1965 to 2024 | As from 1900 to 1964 |
|---|---|---|---|---|---|---|
| Earthquakes | 26.5 | 33.3 | 27.7 | 4.6 | 5.0 | 3.1 |
| Floods | 5.8 | 5.0 | 18.5 | 0.7 | 0.0 | 10.8 |
| Storms | 13.0 | 16.7 | 13.8 | 1.8 | 5.0 | 1.5 |

<!--/-->

- The floods of over 100,000 dead before 1965 were all in China, three of them in the famine years 1959 to 1961.
- Income sets how often a disaster comes and not how many it kills: on the list the logarithm of the dead moves with that of income by <!--=disasters.income-->−0.12 with a standard error of 0.11<!--/-->.
- Where a named danger stands in a country, its chance is taken off this one. No output is lost: on the record the countries struck grew as fast as before. Droughts, heat and eruptions are not in it. A future holds <!--=middle.often.hazards:0-->49<!--/--> disasters, with a name or without.

**Natural epidemics** come in three sizes: as large as COVID-19, <!--=hazard.pandemic-covid-size.yearly:%2-->0.66%<!--/--> a year; as large as 1918, <!--=hazard.pandemic-1918-size.yearly:%3-->0.097%<!--/-->; ten times larger, <!--=hazard.pandemic-ten-times-1918.yearly:%3-->0.017%<!--/-->. All three rise in a line from 2026 to 2050, to <!--=published.pandemic-risk-growth.low-->1<!--/--> to <!--=published.pandemic-risk-growth.high-->3<!--/--> times these chances (`pandemic-risk-growth`), as people and animals meet more, and stay there. The high is what a threefold rise in new pathogens would do ([Marani and others 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10041107/)), the middle is judged.
**Made epidemics**: the yearly chance rises from the voice’s value for now to its value for later in <!--=made.year-->2060<!--/-->, and a little beyond (section 10). Deaths are <!--=made.law-->`10 million · u^(−1/0.6)`<!--/-->, <!--=code.made.2:%-->60%<!--/--> of all people at most (judged).

**What they take.** The risk of dying rises by <!--=code.dip.0-->0.32<!--/--> times the share of people killed, set on COVID-19: 5 and 10 million more deaths than usual in 2020 and 2021 took 0.9 and 2.2 years of life expectancy (United Nations). The dead of fighting inside a country count <!--=code.dip.1-->0.78<!--/--> times, fitted on the wars since 1989, because fighting kills far more people than it counts. The world’s life expectancy falls by more than half a year in <!--=middle.checks.falls:%1-->1.8%<!--/--> of simulated years. <!--=falls.record-->The record since 1961 has two such years, 2020 and 2021.<!--/-->
An epidemic’s dead fall more on countries with high child deaths. World growth loses <!--=code.plagueCost.0:p-->1.5<!--/--> points, plus <!--=code.plagueCost.1-->6<!--/--> times the share of people killed, <!--=code.plagueCost.2:p-->12<!--/--> points at most (judged). <!--=code.plagueCost.7:%-->70%<!--/--> of it comes back, by <!--=code.plagueBack:p-->3.5<!--/--> points a year at most: output per person fell 6.0 points below its trend in 2020, and 4.2 of them had returned by 2024. No year since 1951 beat the average by more than 2021 did, by 3.5.

**Famine** (after the fighting, block 7b) follows the 23 famines of 100,000 deaths or more that began from 1968 to 2023 (World Peace Foundation, [data](https://ourworldindata.org/famines), `famines.json`). The yearly chance that one begins is a logistic of

<!--=famine.law-->

    −7.74 + 2.44 in a war − 0.98 · (ln income − 9) − 0.93 · (democracy − 0.4) + 0.34 · (ln people − 16)

<!--/-->

fitted by `fit.py` for each start.

- Above <!--=code.famineRich.0:$-->$8,600<!--/--> a person, the richest income on record where one began (Nigeria in 2016), the chance falls with the eighth power of income (judged): the record holds none above it in 5,400 country-years. Under <!--=code.famineRich.1-->5,000,000<!--/--> people it falls with their square: no state so small has had one, but for East Timor under occupation.
- Dear grain adds up to <!--=published.famine-per-dear-grain.high-->2<!--/--> for a doubled price (`famine-per-dear-grain`). The record cannot tell this from none: every great famine since 2010 came with fighting, six of the seven with a war.
- The dead are drawn from the same list, <!--=code.famineSize.0-->100,000<!--/--> at least and <!--=code.famineSize.2:%-->12%<!--/--> of the people at most, over one to <!--=code.famineYears.0-->6<!--/--> years. In a country of a few million the least is <!--=code.famineSize.1:%-->2%<!--/--> of the people. The living lose <!--=code.famineRich.2-->0.49<!--/--> of the share killed in a year from that year’s growth, an effect that the panel shows only weakly (standard error 0.46).
- Fitted before 2000 the rule <!--=famine.pairs-->expects 5.1 famines from 2000 to 2023, where 9 came, and gives a country in the year its famine begins a higher chance than another in 97 pairs of 100<!--/--> ([fit.md](fit.md)). Named as a list from the past starts it is hardly better than the poorest first: <!--=past.hungry-->Over the seven starts it named 67 countries, as many as saw a famine, and 21 of them did. Of as many countries taken from the poorest up, 18 did.<!--/--> <!--=famine.futures-->The futures hold 28 famines on average from 2027 to 2100.<!--/-->

### What kills slowly, and what stops coming

Five dangers act from 2025 on, in `dangers.ts` and `dangers.json`: heat, epidemics that take decades, the sea, groundwater that does not come back, and the services of nature. [The missing dangers](dangers.md) ranks them, with the source of each number and what was left out. From a past start none of them acts, since the record holds what they did then.

- **Heat** kills more where the year is hot and people are poor, and fewer die of cold where it is cool. A straight line through the published averages of poor and of rich countries says how many, at the temperature where people live and not that of the empty land.
- **A slow epidemic** comes as often as HIV did, once in the 105 years to 2025, and takes its dead over decades. Its size and the countries it strikes hardest are judged on that single case.
- **Nature and wells** take a share of income for good. The share is published. The years in which it goes are judged, one set for each of the three assumptions.
- **The sea** moves people in the ten countries that the source names. What they leave of its total for the world is shared among the others by the people who live under five metres (judged).

Growth is not tuned again after a change of these five. The published projections it is held to leave such damage out, and tuning would hand back what the dangers take. That is a choice, and it makes the futures poorer than those projections.

The dead of heat and of slow epidemics count in the levels. The yearly record of each country keeps them apart (`slow` beside `killed`), because the texts read `killed` as the dead of wars, hunger and disasters.

## 6. Fighting inside countries (blocks 5 and 6)

Every rate is a logistic model with a ridge penalty, fitted on what was known the year before, 1950 to 2024, on state-years only:

    chance = 1 / (1 + exp(−(base + Σ weight · input)))

<!--=table.rates-->

| Rate | Rows | Times it happened | Inputs | On unseen years (AUC, fitted to 1980, 1990, 2000) |
|---|---|---|---|---|
| A conflict starts | 9,185 | 273 | Income, population up to 100 million, income × democracy, growth of the last three years, share of people shut out of power, democracy, its square, years of quiet, share of recent years in conflict, a neighbour in conflict, youth, infant deaths, a recent coup, whether the share shut out is known, income above $25,000, long fighting before a young peace | 0.78, 0.84, 0.90 |
| It is a war at once | 273 | 35 | None: one rate for all | 0.50, 0.50, 0.50 |
| A conflict becomes a war | 1,185 | 114 | Income, a war in the last five years, a war in the last ten years, democracy, income × democracy, last year’s battle deaths, as a logarithm, how long the conflict has stayed small, up to 15 years | 0.65, 0.74, 0.77 |
| A conflict falls quiet | 1,185 | 220 | Income, population up to 100 million, growth of the last three years, share of people shut out of power, democracy, share of recent years in conflict, a neighbour in conflict, how long the fighting has lasted, up to ten years, last year’s battle deaths, as a logarithm, the number of conflicts beyond the first, up to three | 0.75, 0.75, 0.79 |
| A war cools to a conflict | 504 | 110 | Income, how long it has been a war, up to six years, last year’s battle deaths, as a logarithm | 0.58, 0.67, 0.73 |
| A war stops at once | 504 | 36 | Income, how long the fighting has lasted, up to ten years, last year’s battle deaths, as a logarithm, whether there is more than one conflict | 0.72, 0.69, 0.88 |
| Another conflict joins one under way | 1,433 | 120 | Population up to 100 million | 0.71, 0.67, 0.54 |
| One of several falls quiet | 374 | 106 | Population up to 100 million, the number of conflicts, as a logarithm | 0.56, 0.67, 0.65 |

<!--/-->

An AUC of 0.5 is a coin. Whether a conflict is a war at once is one share for all countries: on unseen years no input told them apart. A fight remembers its age: one that has just begun often ends within the year, an old war seldom does. Each rate also has a slow trend over the past, held flat after the start. Boosted trees did no better. Every score is in [fit.md](fit.md).

**A country can hold several conflicts at once**, one for power and one for each region, as UCDP numbers them. On the record 211 of 973 country-years with one conflict led to a quiet year, 11 of 160 with two and none of 70 with more. So the run counts them. Another joins, or one falls quiet, at fitted rates, and the one that is told is the last to end. On unseen years the count helps from all seven starts for a conflict that falls quiet, and from four for a war that stops. From the seven starts 13 countries with two conflicts or more were expected to see a quiet year within nine, where 8 of 36 did and 15 were expected without the count.

**A deadly war lasts, and a war comes back as a war.** How a war cools or stops and how a conflict falls quiet follow last year’s battle deaths, as a logarithm. On unseen years the log loss of a war that cools falls by 6 to 10% from 1995, 2000, 2005 and 2010, and not from 2015. Whether a conflict becomes a war follows a war of the last five years and one of the last ten: the second helps a little from all seven starts tried. The longer a conflict has stayed small, up to 15 years, the less often it becomes a war, which also helps from all seven.
India is the largest gap: of its conflicts since 2006 today’s rule expects 2.3 to become wars and none did, a chance of 8%, while in all countries it expects 37 and 33 came. A rate of the country’s own would bring India down, but it makes unseen years worse from six of the seven starts. [fit.md](fit.md) sets what came beside what was expected in 28 countries.

**When a civil war is over.** The pages call a civil war over in the year it falls under 1,000 battle deaths, unless it is back above them within four years (`fights.ts`). How it is settled can come later: up to ten years on, the settlement is given with its own year. Its dead are those of the fighting inside the country, without its famines and its wars with other states.

**What income does.** The rate of new conflicts has a bend at <!--=code.bend.0:$-->$25,000<!--/--> a person. Below it income says little once the other inputs are known; above it the chance falls by <!--=rich.double-->44%<!--/--> for each doubling.
Rich countries fight less than poor ones. Whether a country also fights less as it grows richer is another question ([Djankov and Reynal-Querol 2010](https://doi.org/10.1162/REST_a_00046)). The share of states in conflict went <!--=conflict.share-->from 9% of all states in 1960 to 23% in 1990 and 19% in 2025, or from 9 of 105 to 33 of 174,<!--/--> while the world’s income per person more than tripled. With population and five-year periods alone, the slope on the logarithm of income is <!--=development.slopes-->−0.75 (standard error 0.10) between countries and −0.26 (standard error 0.15) within one country over time<!--/-->. So each country’s income, child deaths and youth were split into its own mean and its distance from it, and the whole rate was fitted again for each share of that distance: <!--=development.shares-->none fits 45% as well as the best share, half 98% and all 68%<!--/-->. The record cannot tell. Each century draws one share for all countries, by how well it fits: <!--=development.middle-->53%, 46%, 54%<!--/--> on average for new conflicts, conflicts that become wars, and coups.
**Rich and free countries.** Since 1960 states with over $25,000 a person and a score over 0.6 spent 1,552 years at peace. The rule expects 1.9 new conflicts in them and 3 came: Spain in 1985 and 1991, Britain in 1998. In the 1,164 years since 1990 it expects 1.3 and 2 came, and none in the 915 since 2000. From 2025 it gives them 0.04% a year. Two cases in 1,164 years allow 0.02% to 0.62% and three in 1,552 allow 0.04% to 0.56% (95%), so nothing is changed.

**The long decline of conflict rests on this slope.** The same futures run three times (`slope.ts`), with the middle and the range of eight in ten. That range is drawn <!--=slope.wider-->1.46<!--/--> times as wide as the futures have it, because the test on the past asks for that (section 15). The slope is drawn for each century, and <!--=development.none-->5.1%<!--/--> of them draw no calm from riches at all.

<!--=table.slope-->

| What income does to a country that grows rich | Slope | Countries in conflict in 2050 | In 2100 |
|---|---|---|---|
| No effect: a country that grows rich fights as before | 0.00 | 36 (21–55) | 40 (15–79) |
| As within countries over time | −0.26 | 34 (20–50) | 28 (10–69) |
| As used: drawn for each century | −0.40 | 33 (19–49) | 25 (8–63) |

<!--/-->

**Other inputs.**

- **Conflict has come more and more to the same countries**, and since 2015 the fitted chances have been too close together. So the log-odds are stretched by a slope that changes in a line with time and is read at the start, and the last twenty years keep their total. The gain is small: over 45 years, each scored once on unseen years, the log loss falls by less than four, almost all of it since 2015. That the slope of 2025 holds to 2100 is an assumption. It helped no other rate.
- **Warming** makes new conflicts likelier in hot, poor countries: by <!--=published.conflict-per-degree.value-->10<!--/-->% for each degree beyond today’s, drawn each century between <!--=published.conflict-per-degree.low-->0<!--/-->% and <!--=published.conflict-per-degree.high-->28<!--/-->% (`conflict-per-degree`). It counts in full where the year averages 20 °C or more and income is $5,000 or less, and not at all under 15 °C or above six times that income. The studies follow hot years, not lasting warming, and authors disagree: [Burke and others (2024)](https://doi.org/10.1016/bs.hoec.2024.10.008) against [Buhaug (2010)](https://doi.org/10.1073/pnas.1005739107). Past starts do without.
- **Arrivals from wars.** Each 1% of the people who came from countries at war within about five years makes a new conflict <!--=published.conflict-per-arrivals.value-->10<!--/-->% likelier, drawn between <!--=published.conflict-per-arrivals.low-->−2<!--/-->% and <!--=published.conflict-per-arrivals.high-->23<!--/-->% (`conflict-per-arrivals`, measured by `arrivals.py` in [arrivals.md](arrivals.md)). The range includes no effect, which is what [Zhou and Shaver (2021)](https://doi.org/10.1017/S0003055421000502) find. The share of immigrants forecasts nothing. None of the 22 rich countries that took in more than 0.5% of their people from wars saw a civil conflict begin.
- **The share of people shut out of power** stays as it was in 2021, even after a coup or a change of rulers.
- **No help on unseen years, so left out**: a long memory of peace, `exp(−years of peace / 25)`; the age of a new state; more weight for recent years; whether the country ever had a conflict; a lasting risk of its own, whose spread the likelihood puts at zero; and a neighbour’s war or youth that counts for less where nobody had fought (eight forms).

**What the country file adds.** The chance of a start is multiplied by

<!--=formula.file-->

    tilt · exp(0.5 · (heat − rung) · min(1, 3 · share)) · (1 + 0.8 · shock)

<!--/-->

with the middle factor held between <!--=code.heat.2-->0.6<!--/--> and <!--=code.heat.3-->1.8<!--/--> and taken for the divide that has heated most. `heat` is the divide’s temperature this year, `rung` the one in the file. Then the chances are divided so that the expected totals are the fitted ones again. So a file says **where**, the record says **how many**.

- There are three totals: countries that never had a conflict, countries in their first <!--=code.stages.0-->3<!--/--> years of peace, and the others.
- No country has a chance over <!--=code.most.0-->0.5<!--/--> a year (judged: since 1990 a conflict came in 12 of the 26 country-years to which the fit gives more than that). The mean `shock` of all countries comes off first.
- Totals are put back in the same way for conflicts that grow into wars, for conflicts that are wars at once (<!--=rates.rates.onsetWar.yes-->35<!--/--> of <!--=rates.rates.onsetWar.rows-->273<!--/--> in the record), for coups, for losses and gains of democracy and for fights between states. The factors are judged; the tilts are read by Claude. Only the tilt on growth is not put back: it moves the growth of the world by <!--=tilt.world-->0.01<!--/--> points a year.
- The tilts go with the past: a correlation of <!--=tilt.past-->0.6<!--/--> with the years of conflict since 1960. So part of a country’s history counts twice.
- **What a file takes away.** Fighting that the record counts elsewhere takes its share of the quarrels with it (`share · arms · level`, below), in twelve countries. Ukraine keeps a seventh of its chance, because most of its quarrel is the war with Russia, and sees a new conflict inside by 2050 in <!--=soon.UKR-->3%<!--/--> of futures. A country whose file names no armed group keeps <!--=code.stake.0-->0.7<!--/--> of it (judged): since 1995 the countries that had never fought and stood above 2% a year began 9 conflicts, where the fit expected 12.7.

**Which divide breaks.** The record counts a conflict only when an organised armed group fights a state. So the divide is drawn by

    share · arms · level · exp(a · (heat − rung))

`share` is the file’s. `arms` is <!--=code.arms.0-->1<!--/--> with an armed group on a side, <!--=code.arms.1-->0.12<!--/--> with only a criminal group or an army, <!--=code.arms.2-->0.03<!--/--> with neither. `level` rises with the rung from <!--=code.level.0-->0.1<!--/--> to <!--=code.level.5-->3<!--/-->. `a` is <!--=code.level.6-->0.9<!--/-->. All are judged. In the futures <!--=middle.checks.arms.armed:%0-->70%<!--/--> of new conflicts start where a file names an armed group, <!--=middle.checks.arms.some:%0-->20%<!--/--> where it names a criminal group or an army, <!--=middle.checks.arms.none:%0-->11%<!--/--> where it names neither: there, a side has armed itself. How ready a divide is to be a war at once rises with its rung (section 16).
Only those with arms, or whoever governs, are a side of a fight; else an armed group that no file names fights for it. A quarrel in which the country’s army faces only another state’s force starts no conflict inside the country: that is a war between states (section 7).
UCDP files the fighting with Palestinian groups and with Hezbollah under Israel. Here the first counts in Palestine from 1994 and the second in Lebanon, where most of it was fought.
UCDP also files under one state some fights between its army and a neighbour’s. Three count between the two states here, and no longer inside: Armenia in Azerbaijan from 1991 to 2023, Russia in Georgia in 2008 and Russia in Ukraine from 2014. In <!--=armies.inside-->14<!--/--> more, such as Bosnia, Angola and Congo, the rebels fought on without the other army, and they stay inside. `between.json` gives the source of each case.

**How soon peace breaks.** Long fighting weighs on a young peace and fades with it: one input of the fit is the share of past years in conflict times a memory of five years. On unseen years it beats an input for the first year of peace alone by 3.9 of log-likelihood; six other forms gained less.

<!--=table.peace-->

| Year of peace | A new conflict followed, since 1990 | Since 2010 | In the futures, 2027 to 2049 |
|---|---|---|---|
| First | 44 of 159 (28%) | 19 of 51 (37%) | 33% |
| Second | 13 of 114 (11%) | 5 of 35 (14%) | 23% |
| Third | 13 of 102 (13%) | 4 of 28 (14%) | 16% |
| Fourth and fifth | 11 of 170 (6%) | 5 of 49 (10%) | 11% |
| Sixth to tenth | 18 of 348 (5.2%) | 7 of 104 (6.7%) | 5.5% |
| Later | 24 of 1,419 (1.7%) | 12 of 788 (1.5%) | 1.2% |
| No conflict on record before | 24 of 2,648 (0.9%) | 5 of 1,098 (0.5%) | 0.3% |

<!--/-->

The second year is above both records, and inside the 95% interval of the later one (7 to 30%). <!--=peace.three-->57%<!--/--> of the peaces of the futures break within three years, against 46% since 1990 and 58% since 2010. In the 25 years from 2027, <!--=peace.first-->5.9<!--/--> countries see the first conflict of their record. The last such windows of 25 years held 14 and 10, and fewer countries are left that never had one: <!--=pairs.never-->74<!--/-->.

**How the last conflict ended** moves the chance for <!--=code.returns.0-->10<!--/--> years. Each factor is what happened over what the fitted chances expected, in every year known at the start, with five imagined cases on both sides so that a small record says little (`comebacks` in `pairs.py`). What all endings together saw above the fit is taken off first:

<!--=table.returns-->

| How it ended | Countries at peace again | Saw another conflict within ten years | The fitted chances expected | So the chance is multiplied by |
|---|---|---|---|---|
| by fading | 88 | 65 | 55 | 1.17 |
| with a ceasefire | 35 | 20 | 24 | 0.87 |
| with an agreement | 36 | 20 | 28 | 0.77 |
| with a victory of the government | 46 | 19 | 31 | 0.67 |
| with one of the rebels | 25 | 21 | 8 | 2.08 |

<!--/-->

Self-rule for a region counts as a victory of the rebels. In the futures <!--=returns.engine-->75%, 70%, 68%, 66% and 95%<!--/--> of countries at peace again see another conflict within ten years, in the order of the table. A conflict of 2025 with under 25 dead in 2026, which the file has cooling with its armed side at rung 1 or less, counts as settled with an agreement (judged). It is Turkey with the PKK, which laid down its arms: a new conflict there by 2050 comes in <!--=soon.TUR-->59%<!--/--> of futures.

**Whether a small conflict becomes a war** depends most on how many it killed the year before. Since 1989 a war followed 2% of the years with under 50 dead and 33% of those above 700. So the fit has the logarithm of last year’s deaths, and how long the fighting has lasted, because old small conflicts grow less often. On unseen years both help from every start tried: fitted to 2012 the AUC rises from 0.69 to 0.80.

**How a conflict ends** follows <!--=ends.counted-->259<!--/--> endings on record up to the start: those of [UCDP](https://ucdp.uu.se/downloads/) Conflict Termination 3 up to 2019, then those in `endings.json` up to 2024, each with its source. An army’s own faction taking the capital is a coup (section 8), and a crowd that brings a government down is an uprising, so those are left out, also three that UCDP files as rebel victories (`apart` in `rebels.json`). One ending here closes all the fighting of a country, so an ending on record counts where the country was at peace the year after, or where rebels took the capital while others fought on, as the Taliban did in 2021.

- **The rebels win** with a chance fitted on every year of the record, <!--=ends.won-->35<!--/--> victories. In log-odds it is <!--=rebels.law-->`−3.30 + 0.69 if for the country + 0.96 after a war − 0.38 · (ln income − 9)`<!--/-->. Strength adds <!--=rebels.strength-->1.25<!--/--> for each step, from much weaker than the army to stronger. <!--=rebels.known-->In the 259 endings rebels stronger than the army won 5 of 6, its equals 11 of 30, weaker ones 17 of 130 and much weaker ones 2 of 93<!--/-->. The levels are those of the [Non-State Actor data 3.4](http://ksgleditsch.com/eacd.html) (Cunningham, Gleditsch and Salehyan), which end in 2011. The groups they miss won far more often, so each has a level: <!--=rebels.typed-->79 stand in that table under another name, and Claude read 40 from sources given in `rebels.json`<!--/-->, by their fighters against the soldiers of the army. Under a tenth is much weaker, up to a half weaker, up to one and a half an equal.
- **Today’s strength** is read from the arms and the fighters in the country file, against the strongest army or foreign force on another side of the same quarrel. As many arms make an equal, one or two levels fewer a weaker side, three or more a much weaker one. A band whose arms stand under level 2, about 500 fighters in the files, is much weaker from two levels below. What the file says counts for half as much every <!--=code.rebelStrength.0-->20<!--/--> years, and the rest is drawn from the rebels on record, where the strength of two fights in one country goes together by 0.51 within five years and 0.21 after twenty to thirty.
- **The richest state.** Above the income of the richest country that rebels had taken by the start the chance falls with the square of income (judged). From 2025 that is <!--=rebels.richest-->Libya in 2010, the year before its war, with $21,276<!--/--> a person.
- **Who can win.** The side with an armed group and without the army takes the country, and a movement whose arms the file puts at <!--=code.arms.3-->3<!--/--> or more counts as one; a side without an office of the state comes before one with it. Where there is none, rebels cannot win. A group that wins over a region, a people’s land or a trade runs that land, and the government stays. So does one whose file says it fights for one part of the country (`local`). The reverse holds where an armed side says it wants the government itself and UCDP counts the fight as one over government (`national`): the Fano of Amhara, the People’s Fighters Front in Baluchestan, the CRP in Ituri.
- **What a victory does.** The winners rule. The democracy score is <!--=code.install.0-->0.25<!--/--> at most, they hold <!--=code.install.1:%-->80%<!--/--> of the votes, and there is no vote for <!--=code.install.2-->5<!--/--> years (judged). No fighting starts again from their old quarrel. A country whose quarrels are all over sees no new conflict, and its chance goes to the others.
- **A side without arms** wins no battle. Where the quarrel is about who rules and a movement or a party without arms opposes the state, the end of the fighting is an uprising that brings the government down with a chance of <!--=published.mass-campaign-succeeds.value:%-->34%<!--/--> (`mass-campaign-succeeds`): the share of unarmed campaigns that did so since 2010 ([Chenoweth 2020](https://www.journalofdemocracy.org/articles/the-future-of-nonviolent-resistance-2/)). The movement governs, the country’s score of democracy rises by <!--=code.unarmed.0-->0.12<!--/-->, and it votes <!--=code.unarmed.2-->2<!--/--> years later (judged). Else the conflict ends in one of the other ways.
- **Every other ending** has the shares of the last 35 years before the start, because governments win less often than they did before 1990:

<!--=table.endings-->

| What they fought for | Fading | Ceasefire | Agreement | Government victory |
|---|---|---|---|---|
| A region, a people’s land, a trade, small conflict | 60% | 21% | 7% | 12% |
| A region, a people’s land, a trade, after a war | 19% | 35% | 27% | 19% |
| The country, small conflict | 49% | 18% | 20% | 13% |
| The country, after a war | 41% | 9% | 38% | 13% |

<!--/-->

- **One ending closes all fronts.** The main front ends as drawn, and any other falls quiet with nothing settled: its heat stays at <!--=code.heats.2-->2.6<!--/-->. What an ending does to the heat of a divide is judged. <!--=ends.futures-->In the futures 46% of conflicts end by fading, 20% with a ceasefire, 16% with an agreement, 12% with a victory of the government, 4% with one of the rebels and 2% with self-rule for a region.<!--/-->
- **From a past start no file names the sides.** What a fight is for is drawn at the moment it ends: a region as often as in the endings of the 35 years before the start, <!--=pairs.ends.1980.region:%0-->30%<!--/--> of them in 1980 and <!--=pairs.ends.2000.region:%0-->36%<!--/--> in 2000. The rebels win by the same formula, with a strength drawn from the record. The record is the takeovers of UCDP and `endings.json` after the start, up to 2024:

<!--=table.takeovers-->

| From | Rebels took power: record | Engine, 80% range | Record, times a year | Engine, times a year |
|---|---|---|---|---|
| 1980 | 19 | 16 (9–24) | 0.43 | 0.37 |
| 1985 | 18 | 11 (6–16) | 0.46 | 0.28 |
| 1990 | 16 | 12 (7–17) | 0.47 | 0.34 |
| 1995 | 11 | 14 (8–20) | 0.38 | 0.47 |
| 2000 | 8 | 10 (6–15) | 0.33 | 0.41 |
| 2005 | 6 | 7 (3–11) | 0.32 | 0.35 |
| 2010 | 6 | 3 (1–6) | 0.43 | 0.25 |

<!--/-->

**The files say who can win, and the record how often.** Taken alone the files halve the victories of rebels: many quarrels are over a region, or nobody in them is armed. So the chances of those who can win are multiplied each year until the world expects as many victories as the fitted chance gives without the files. No chance passes that of rebels stronger than the army. Rebels whom their file puts much weaker than the army keep what the fit gives such rebels. <!--=rebels.futures-->In the futures rebels take power 0.12 times a year on average to 2100. The record holds eight cases from 2000 to 2024, 0.32 a year.<!--/--> So few cases fit any rate from 0.16 to 0.68 a year. The engine lies below it, because fewer fights for a country end in a year.

**Who takes a capital by force**, the ten most likely:

<!--=table.capitals-->

| Country | Who takes the capital | By 2050 | By 2100 |
|---|---|---|---|
| South Sudan | SPLM/SPLA in Opposition, Political Bureau wing | 32% | 59% |
| Afghanistan | Afghanistan Freedom Front | 36% | 56% |
| Yemen | Ansar Allah (the Houthi movement) and its Supreme Political Council | 33% | 52% |
| Niger | Islamic State – Sahel Province (ISSP) | 24% | 50% |
| Burkina Faso | Group for the Support of Islam and Muslims | 29% | 50% |
| Somalia | Harakat al-Shabaab al-Mujahideen | 26% | 48% |
| Sudan | Rapid Support Forces | 21% | 41% |
| Mali | Jama’at Nusrat al-Islam wal-Muslimin | 18% | 40% |
| Burundi | RED-Tabara | 14% | 38% |
| DR Congo | Front for the Refoundation of the Nation | 18% | 37% |

<!--/-->

The names are less sure than the total: after 2050 a name stands for whoever fights the same quarrel.

- *Defensible.* JNIM in Burkina Faso and Mali, al-Shabaab, the Congolese rebels of the FRN, South Sudan’s SPLM-IO, the Rapid Support Forces and the Houthis hold land or cities today, against weak armies.
- *Defensible as a quarrel, not as a name.* The Afghanistan Freedom Front is small, but armed groups took Kabul in 1992, 1996 and 2021. The same holds of Niger’s jihadists.
- *Too high for the name.* RED-Tabara in Burundi is few and much weaker than the army it faces. Most of its share comes after 2050, from rebels drawn from the record.
- *Large countries.* Of the fights for the rule of a country of over 50 million people <!--=rebels.large-->25 have ended, the formula expects 2.7 victories, and one came: the People’s Liberation Army took China in 1949, with 544 million people<!--/-->. No rule is made of size.

**Battle deaths** are a place in the record of UCDP since 1989, <!--=pairs.fallen.2025.war.years-->277<!--/--> country-years of war and <!--=pairs.fallen.2025.small.years-->785<!--/--> of small conflict, around a usual place of the country’s own. Years eight to twelve apart still go together by <!--=pairs.fallen.2025.war.lasting:2-->0.20<!--/--> in wars and <!--=pairs.fallen.2025.small.lasting:2-->0.31<!--/--> in small conflicts: that part is the country’s and stays. It is drawn once for each century around what the country’s past years say, as if with eight middling years more. The rest goes from one year to the next by <!--=pairs.fallen.2025.war.carry:2-->0.66<!--/--> and <!--=pairs.fallen.2025.small.carry:2-->0.55<!--/--> (fitted). Starts before 2005 have too few years for a usual place and carry all of it on. A year kills <!--=code.fallen.0:%1-->0.5%<!--/--> of a country’s people at most in a war, the most on record (Palestine in 2023), and <!--=code.fallen.1:%-->0.2%<!--/--> in a small conflict.

**What the past starts say.** The engine expects conflict in too many countries from most starts: too many first ones in calm countries, too few returns in the others. Its years of civil war are too many from the starts of 1980 to 2000, after which fighting fell, and too few from 2005 and 2010, after which it rose. So from today it may expect too little war.

<!--=table.places-->

| From | New conflicts by 2025: record | Engine, 80% range | Countries where one began: record | Engine, 80% range | Of those at peace at the start: record | Engine | Years of civil war, added over all countries: record | Engine, 80% range |
|---|---|---|---|---|---|---|---|---|
| 1980 | 191 | 167 (111–254) | 80 | 88 (66–110) | 52 of 122 | 61 | 381 | 430 (224–787) |
| 1985 | 176 | 128 (89–184) | 77 | 80 (60–102) | 50 of 124 | 58 | 324 | 487 (274–839) |
| 1990 | 153 | 140 (101–195) | 71 | 83 (66–103) | 36 of 117 | 55 | 267 | 501 (329–755) |
| 1995 | 122 | 153 (109–206) | 63 | 81 (66–98) | 43 of 142 | 61 | 219 | 295 (195–429) |
| 2000 | 95 | 125 (87–173) | 53 | 68 (53–84) | 33 of 145 | 51 | 167 | 225 (147–321) |
| 2005 | 75 | 91 (61–134) | 46 | 53 (40–69) | 32 of 152 | 42 | 136 | 114 (75–172) |
| 2010 | 58 | 54 (36–81) | 40 | 37 (26–50) | 27 of 152 | 28 | 110 | 76 (45–119) |

<!--/-->

Whether the chances should be corrected by what earlier starts got wrong is tested in section 13. Only the forecasts for 2027 to 2029 will test the slope of the rate, which was chosen with all seven starts in view ([next-test.md](next-test.md)).
**The order of single countries deserves little trust.** A new conflict by 2050 comes to <!--=soon.level-->Tanzania in 75% of futures, Ivory Coast in 72%, Zimbabwe in 44%, Zambia in 56% and Malawi in 52%, and to Libya in 47% and Venezuela in 47%<!--/-->. Libya has two governments and fought until 2020; Zambia and Malawi never had a conflict that UCDP counts. One year ahead the level of the fit is right: countries that had never fought and stood above 2% a year began 28 conflicts from 1980 to 2024, where 29.5 were expected.
Nor does a recent conflict count for too little. Over the seven past starts it came within ten years to 69 countries at peace that had seen one in the ten years before, where the engine expected 72, and to 119 of the others, where it expected 133. Tanzania stands above Libya because it has ten times the people, more of them young, a neighbour at war and a conflict of its own in 2020. Without the number of people the fit does worse on unseen years.

## 7. Fighting between states (block 7)

**The rate** is fitted (`pairs.py`) on <!--=pairs.count-->15,576<!--/--> pairs of countries, 1950 to 2024, <!--=set.started-->76<!--/--> starts:

<!--=formula.pairs-->

    log-odds = −11.98 + 6.38 contact + 4.04 far reach + 3.91 · ln(1 + record)      record = the sum of exp(−age / 12) over the fights begun, 2.7 at most
               − 6.58 democracy + 0.55 either at war inside − 0.43 defence pact

<!--/-->

- `contact` is a land border or a claim: a quarrel over islands, waters or land that one state holds inside the other. `claims.json` lists <!--=claims.all-->53<!--/--> such pairs without a land border since 1950, written by hand with sources; <!--=claims.now-->42<!--/--> are open today. Pairs within 240 kilometres with neither a border nor a claim began no fight in 9,779 quiet years. Borders are those of the year: that of the Soviet Union counts as Russia’s, and those of Yugoslavia and Czechoslovakia as Serbia’s and Czechia’s.
- `far reach` is a pair without contact that has the United States, Russia, China, the United Kingdom or France in it. Each of the five is multiplied by its own record: its fights far from home up to the start over those the formula expects of it, drawn towards one by as many more of both as the likelihood asks for, <!--=pairs.drawn-->0.6<!--/-->. That is <!--=pairs.sent-->2.32 for the United States, 1.51 for the United Kingdom, 1.44 for France, 0.12 for Russia, 0.14 for China<!--/-->. The United States began or met nine such fights, the United Kingdom three, France two, Russia and China none. So only the first of these numbers is well known. France and the United Kingdom go where they once ruled: <!--=far.ruled-->four of their five such fights<!--/--> were with a state they had held since 1900 (`empires.json`), and the fifth was over one, Malaysia. A state they never ruled counts <!--=far.less-->0.11<!--/--> times as much, unless a file names a quarrel or the two have fought before. The numbers of the two above are counted with this rule in force.
- `democracy` is the lower of the two scores for neighbours and rivals, and the score of the other state for one of the five that fights far away.
- `record` is every fight that the two began, and every one that grew into a war once more, each worth less by a factor e after a number of years that the fit chooses: <!--=pairs.decays-->8 to 26<!--/-->, by the start. A coalition counts once. The count has a ceiling, chosen by likelihood: past <!--=pairs.ceiling-->2.7<!--/--> more fights change nothing.
- **India and Pakistan have a term of their own**, <!--=pairs.own-->1.34<!--/-->, because the record demands it from 1995 on: without it the log-likelihood to 2025 is 3.2 lower. No other pair was tried. After their third fight since 1961 <!--=own.after-->India and Pakistan began six more in 41 years, the seven other pairs five in 164 years together<!--/-->. <!--=own.backtest-->Of the 4 pairs with three fights or more by 2000, a constant rate of their own expects 3.6 to fight again by 2025. One did<!--/-->: India and Pakistan. For the other pairs the fit expects <!--=pairs.third-->8.4<!--/--> fights in the 213 quiet years after a third since 1946, and the record holds 6, four of them of Armenia and Azerbaijan.
- **Pacts** were fitted on the alliances of Correlates of War. Today’s <!--=pairs.pacts-->713<!--/--> pairs come from Wikipedia’s list of military alliances.

Every way of counting that was tried is in [pairs.md](pairs.md) with its score. The AUC on unseen years is <!--=pairs.auc-->0.98, 0.98 and 0.98<!--/-->: mostly the map.

**Whom the five fight far from home.** The record holds <!--=far.table-->14 such fights since 1951, every one against a state with a democracy score under 0.2<!--/-->, where 45% of the other states of those years stood under that. Ten of the fourteen had a conflict or a coup inside in that year or the five before, against 30% of the others. Hungary in 1956 and Afghanistan in 1979 are not among them: the Soviet Union bordered both.
So a state far away shows a reason where it had a coup, a conflict, an uprising or a fight of its own in the last <!--=code.distant.0-->5<!--/--> years, or where a file names a quarrel with that power. From 2025 nobody fights a distant state without one, as on the record. A past start has no files, so there such states keep what the record of its day gave them, <!--=far.quiet-->33% from 1980 and 18% from 2010<!--/-->. <!--=afar.sentence-->In the futures the five begin or meet 7.0 fights far from home by 2100.<!--/-->

**Every fight carries its reason** (`reason` of the event): a fight taken up again, a quarrel that a file or a claim names, an ally defended, a false alarm, a crisis, a civil war, an uprising or a coup in the state that is struck, or a war of its own. Two neighbours with none of these have only their border. <!--=reasons.sentence-->In the futures 57% take up an earlier fight, 31% rest on a named quarrel, 9% on what happened inside a state, and 3% on a border alone.<!--/-->

**The level** is set to the last 25 years. `tune.ts` moves it until the runs hold as many new fights a year from 2027 to 2036 as the record from 2001 to 2025, <!--=fights.yearly-->0.92<!--/-->. The last ten years held <!--=fights.lately-->1.1<!--/--> a year. <!--=fights.filed-->UCDP itself files 17 of the 23 between two states. The other 6 it files inside Azerbaijan, Georgia and Ukraine, and moving them here raises the level by 35%: without it the futures would hold 0.68 new fights a year, and 0.24 more would stay inside countries.<!--/--> Neighbours and distant pairs each have a level of their own. Runs with other seeds hold <!--=fights.reached-->0.707 against 0.720<!--/--> a year for neighbours, <!--=fights.far-->0.197 against 0.200<!--/--> for distant pairs. <!--=far.sentence-->On the record 5 of the 23 fights begun since 2001 were between distant states, and 8 of the 71 since 1961. In the futures it is 20% of those of the next 25 years.<!--/--> <!--=far.american-->The United States began or met 2.0 new fights in the 25 years from 2027, on average. From 2001 to 2025 it was 3.<!--/-->

**Which distant states can fight.** Besides the five, two distant rivals can reach each other where a country file puts them at rung <!--=code.reaches.0-->3<!--/--> or more, or at rung 1 or 2 and rising. That adds <!--=reaches.count-->40<!--/--> pairs. Where both files put them at rung 4 or more they count as neighbours: Iran with Israel and with the United States. At rung 3 and rising in both they are halfway there. Two distant states that have just fought count as neighbours too, less and less as the fight recedes (both judged; the record holds one new fight in 538 such pair-years, and the rule expects 1.1).

**2026 takes two witnesses.** What the record of 2025 says of a pair changes only as far as both the country files and UCDP’s count for 2026 say. A pair with 25 dead or more enters the record even if its fight was over by December: the United States with Venezuela and with Iraq.
Fights through armed groups, as between Congo and Rwanda, are not in the fit and leave no record. 

| Then, each year | Chance |
|---|---|
| A new fight is a war at once | <!--=set.warAtOnce:%0-->20%<!--/--> |
| A clash becomes a war | <!--=set.rise:%1-->4.5%<!--/--> |
| A clash ends the year after it began, and in any later year | <!--=set.fade.0:%0-->57%<!--/-->, <!--=set.fade.1:%0-->33%<!--/--> |
| A war ends the year after it began, and in any later year | <!--=set.over.0:%0-->60%<!--/-->, <!--=set.over.1:%0-->36%<!--/--> |
| A war that ends falls back to a clash | <!--=war.cools-->18%<!--/--> |

The first two rows are the shares of the last 25 years before the start, drawn towards the whole record as if by five more cases. They are one share for all pairs: of eight facts tried on the 113 pair-years that could step up, one adds more than 1.5 to the log-likelihood, which can be luck among eight. <!--=wars.sentence-->In the 25 years from 2027 the futures hold 6.0 new wars between states that kill 1,000 in a year. From 2001 to 2025 the record holds 6.<!--/-->

**Rivals.** A country file that names a rivalry multiplies the chance by <!--=rivals.law-->`exp(0.75 · (rung − 1.6)) · 1.15^trend`<!--/-->, one that names none by <!--=code.rivals.3-->0.15<!--/-->. The pair gets the mean of its two files. The numbers are judged, with the aim that about three new fights in four are between countries that already quarrel, as since 1994 (16 of 22). The futures have <!--=named.share-->96%<!--/-->. That is above the aim: quarrels that nobody can name today come too seldom here.

- The files’ word counts half as much every <!--=code.fades.1-->25<!--/--> years. The world’s totals are put back.
- The level and the files’ word move a pair less where its own record already speaks: by <!--=code.fades.2:%-->85%<!--/--> less where the record is 1 or more (judged). Where both files put a pair at rung 4 or more and it fought in 2026, their word counts in full until the two begin a new fight.
- **The chance for Korea is probably too low.** UCDP counts no fight between the two states since 1953 that killed 25 in a year, though [299 South Korean, 81 American and 397 North Korean soldiers were killed from 1966 to 1969](https://en.wikipedia.org/wiki/Korean_DMZ_Conflict) and [46 South Korean sailors in 2010](https://en.wikipedia.org/wiki/ROKS_Cheonan_sinking). The fit follows UCDP. With those two its chance of a new fight by 2050 would be about one in two, and not <!--=odd.korea-->8%<!--/-->.

**The pairs that fight most.** Two states fight here when their armies do, at an ally’s side too: UCDP counts the United States beside Israel against Iran since 2020. A pair’s own rate is that of its fights since 1961, as if it had lived a second such record with <!--=own.usual-->1.7<!--/--> fights, the average of the pairs that ever fought. <!--=fighters.groups-->Two great powers have fought each other three times since 1949: in Korea in 1950, over the Taiwan Strait in 1958, and on the border of China and the Soviet Union in 1969.<!--/--> In Korea Soviet pilots fought those of NATO’s members, which is the one such fight.

<!--=table.fighters-->

| Two states | Fights begun since 1949 | Since 1990 | A fight in 25 years at its own rate since 1961 | A new fight by 2050 | By 2100 | A new war by 2050 | A war by 2100 | Place by 2050 · by 2100 | Raised or lowered by the files |
|---|---|---|---|---|---|---|---|---|---|
| India and Pakistan | 9 | 4 | 87% | 83% | 89% | 37% | 62% | 1 · 1 | × 2.86 |
| Iran and Israel | 1 | 1 | 40% | 77% | 83% | 37% | 48% | 2 · 2 | × 12.81 |
| Russia and Ukraine | 1 | 1 | 40% | 66% | 71% | 30% | 37% | 3 · 3 | × 12.81 |
| Afghanistan and Pakistan | 1 | 1 | 40% | 59% | 67% | 33% | 43% | 4 · 5 | × 6.05 |
| Iran and United States | 1 | 1 | 40% | 57% | 68% | 25% | 37% | 5 · 4 | × 12.81 |
| Israel and Syria | 3 | 1 | 59% | 55% | 61% | 31% | 37% | 6 · 6 | × 6.05 |
| Cambodia and Thailand | 3 | 2 | 59% | 43% | 48% | 19% | 24% | 7 · 7 | × 2.86 |
| Eritrea and Ethiopia | 2 | 2 | 51% | 35% | 46% | 15% | 23% | 8 · 8 | × 6.96 |
| Armenia and Azerbaijan | 7 | 7 | 81% | 35% | 39% | 13% | 15% | 9 · 9 | × 0.55 |
| China and Taiwan | 3 | 0 | — | 22% | 37% | 22% | 37% | 10 · 10 | read, not fitted |
| Russia and any member of NATO | 1 | 0 | — | 30% | 52% | 7% | 15% | — | — |
| Any two great powers | 3 | 0 | — | 13% | 28% | 12% | 24% | — | — |

<!--/-->

**The engine is not shown to be better at naming pairs than the simplest rule.** <!--=pairs.naming-->Over the seven starts 30 of its 133 likeliest pairs came to fight. Of as many that had fought most by then, each fight counting less the longer ago it began, 27 did. The squared misses of the chances add up to 122.4 for the engine, 157.6 for that count taken as a forecast and 133 for “nobody fights”.<!--/--> The table is a reading of who quarrels today, not a tested forecast.

**Taiwan.** UCDP holds three fights over the strait, in [1949](https://en.wikipedia.org/wiki/Battle_of_Guningtou), [1954](https://en.wikipedia.org/wiki/First_Taiwan_Strait_Crisis) and [1958](https://en.wikipedia.org/wiki/Second_Taiwan_Strait_Crisis), all for small islands just off the mainland. The war meant here is for the main island, and the record holds none. So its chance is read, not fitted. The <!--=count.readings-->five<!--/--> readings give <!--=read.taiwan.range-->18% to 25%<!--/--> for a war by 2050. The engine spreads the reading over the years to 2050; after that the chance halves every <!--=code.taiwan.5-->25<!--/--> years, as for every rivalry of today (judged). No panel was asked: a century that follows one takes the middle of the readings, here and for how the war ends. It is a war each time, with a toll drawn like that of any war.
Beijing governs the island after <!--=read.strait.alone-->52% to 71%<!--/--> of such wars if the United States stays out, and <!--=read.strait.joined-->15% to 31%<!--/--> if it fights. Taiwan then has China’s score of democracy and holds no votes. It sells <!--=read.strait.chips-->10% to 13%<!--/--> of its chips for <!--=code.island.0-->5<!--/--> years; what is missing then halves every <!--=code.island.0-->5<!--/--> years (judged).

**Allies.** Of <!--=code.attacker.2-->40<!--/--> wars since 1823 between a great power and another state, the great power began <!--=code.attacker.1-->29<!--/--> (Correlates of War; Germany and Japan count as great powers). Between equals each side is as likely to attack. The side that was attacked calls on its pacts, unless it is <!--=code.giant.1-->5<!--/--> times as strong as its enemy: in 13 fights since 1957 nobody joined such a side.

- How often pacts are honoured is drawn each century: <!--=published.pacts-honoured.value:%-->41%<!--/--> in the middle (`pacts-honoured`), as defence pacts were in the wars of 1816 to 2003 ([Berkemeier and Fuhrmann 2018](https://doi.org/10.1177/2053168018779697)). The low end is <!--=published.pacts-honoured.low:%-->22%<!--/-->, the share for pacts of all kinds since 1945, the high end <!--=published.pacts-honoured.high:%-->75%<!--/-->, from a count that reads what each pact promised ([Leeds, Long and Mitchell 2000](https://doi.org/10.1177/0022002700044005006)). Since 1950 only 3 of 36 sides with a pact were joined.
- The rest is judged. All members come or none does. Those who come are the nuclear powers among the five and the members in contact with the enemy. A member stays out if it is bound to the other side as well, if no file puts it at rung 2 or more with the enemy, or if the war was already going on in 2026. When the war ends, the allies’ part of it ends too.
- A pact covers the soil of its members, as [article 6](https://www.nato.int/cps/en/natohq/official_texts_17120.htm) says for NATO.
- The starts in the past have the pacts of their year, typed in `pairs.py`: NATO, the Warsaw Pact, the Rio Treaty, that of 1992 in Tashkent and those of the United States, China and the Soviet Union in the Pacific.
- **The United States and Taiwan** have no pact in the list. The engine lets the United States fight for Taiwan in <!--=code.allies.0:%-->40%<!--/--> of cases, by judgment: the [Taiwan Relations Act](https://en.wikipedia.org/wiki/Taiwan_Relations_Act) promises arms only.

**Size.** Half of wars kill 1,000 to <!--=code.sizes.4-->7,061<!--/--> in battle; the rest follow <!--=sizes.law-->`7,061 · u^(−1/0.65)`<!--/-->. That power fits the 87 wars since 1823 without a great power on each side (Correlates of War); [Clauset (2018)](https://doi.org/10.1126/sciadv.aao3580) finds 0.53 with the great powers’ wars among them. In the 40 wars since 1948 the dead rise with the years of war (rank correlation 0.39), and with neither the output (0.03) nor the people (0.02) of the smaller side. So a war of two small states can be as large as any, up to three limits:

- **What a people can bear.** Since 1948 no state lost more than 3.7% of its people in battle in a war (Iraq) or 0.76% in a year (Eritrea). Here a side loses <!--=code.sizes.6:%-->4%<!--/--> at most, and <!--=code.sizes.7:%1-->0.8%<!--/--> in a year. A war that reaches the first goes on with <!--=code.sizes.8-->1,000<!--/--> deaths a year.
- **The largest war.** None passes <!--=code.largest.0-->1,250,000<!--/--> dead, those of Iran and Iraq, the most of the 87. Between two nuclear powers whoever loses more has the bomb (judged): <!--=largest.passed-->22%<!--/--> of the sizes drawn for two great powers lie above it, so wars of China and the United States that stay without the bomb pile up at that number. Only two great powers that do not both have the bomb can pass it.
- **Wars with a great power on each side** were far worse: of eleven since 1823, half killed more than 150,000 (Correlates of War, [data](https://correlatesofwar.org/data-sets/cow-war/)). The size of such a war is drawn from those eleven, by the mean and the spread of their logarithm (<!--=code.sizes.2-->11.9<!--/--> and <!--=code.sizes.3-->2.75<!--/-->). <!--=greatwars.futures-->In 10,000 futures 5,248 such wars ended, half of them with more than 29,000 dead in battle.<!--/--> One that kills ten million in battle comes in <!--=middle.checks.greatWars:%1-->0.0%<!--/--> of futures.
- **Who bears the dead.** Near home neither side is favoured: over <!--=pairs.borne.wars-->26<!--/--> wars since 1950 a side with e times the output had <!--=pairs.borne.slope-->1.03<!--/--> times the dead (Correlates of War). Each war draws its own split, one in three beyond <!--=pairs.borne.spread-->3.4<!--/--> to 1. The United States, the United Kingdom and France, fighting far from home against a state that is not a great power, had <!--=pairs.borne.far-->1.7%<!--/--> of the other side’s dead over <!--=pairs.borne.distant-->10<!--/--> wars. For the wars of 2026 the split is counted or published: Ukraine bears <!--=seen.ukraine-->27%<!--/--> of the dead ([CSIS](https://www.pravda.com.ua/eng/news/2026/01/28/8018210)), the United States <!--=seen.usa-->0.3%<!--/--> against Iran (UCDP).

**How a fight ends.** One side won <!--=between.won-->12 of the 27 fights that were wars to the end, and 9 of the 50 that ended small<!--/-->. In the last 35 years that was <!--=between.lately-->4 of 6 wars and 0 of 18 small fights<!--/-->. The engine takes the share of those years, drawn towards the whole record as if by five more cases: <!--=between.shares-->57% of wars and 4% of small fights<!--/--> have a winner.

- **Who wins.** The stronger side won <!--=between.larger-->17 of 20<!--/-->, every state that sent troops counted. Strength is output times income per person, the measure of [Beckley (2018)](https://doi.org/10.1162/isec_a_00328). Each log point adds <!--=between.slope-->0.75<!--/--> to the log-odds. Every state at war with the same enemy counts with its strength on a side. Where a nuclear power arms or protects the weaker side the chances are even (judged). Between two nuclear powers no winner is drawn.
- **The war in Ukraine** ends by these rules and nothing else. By strength alone Russia would win nine in ten of the decided ones; the judgment above makes it even.
- **A war against a giant is short.** Where one side is <!--=code.giant.0-->20<!--/--> times as strong as the other, and no nuclear power arms or protects the weaker one, <!--=giant.sentence-->8 years of such wars are on record, and every one was the last. With half a case added the chance that one ends is 94% a year<!--/-->. The deadliest killed 8,000, so the dead of such a war come from the smaller half of all wars.
- **When the government falls.** Eight of the 20 winners put their own government in the loser’s capital:

| The winner | Victories | Governments replaced |
|---|---|---|
| The United States or the Soviet Union, with over <!--=code.capital.0-->30<!--/--> times the loser’s output | <!--=code.capital.2-->7<!--/--> | <!--=code.capital.1-->6<!--/-->: Hungary 1956, Afghanistan 1979 and 2001, Grenada 1983, Panama 1989, Iraq 2003; not Iraq in 1991 |
| Another, with at least half the loser’s output | <!--=code.capital.4-->9<!--/--> | <!--=code.capital.3-->2<!--/-->: Uganda 1979, by Tanzania; Cambodia 1979, by Vietnam |
| Another, with less than half | 4 | None |

  No government falls that has the bomb, a nuclear power behind it or another state fighting beside it. The new government is the largest bloc that did not rule. Its democracy score moves 1/<!--=code.ousts.0-->3<!--/--> of the way to the victor’s, as in the six cases among the 177. Four of those six had fighting inside within three years, so a new conflict is <!--=code.ousts.3-->10<!--/--> times as likely for <!--=code.ousts.2-->3<!--/--> years. No state brings down a government that it backs in the country’s file.
- **When the enemy is not the government.** A rivalry in a country file can name the organisation that the other state fights (`fighter`), such as the Houthis for Saudi Arabia. The victory that would bring down a government then breaks that organisation.

Land that changes hands is not modelled. <!--=outcomes.futures-->In the futures 32% of the ends told have a winner who leaves the other side its government, 9% put a new government in the loser’s capital, and 59% have no winner. Beijing governs Taiwan by 2050 in 10% of futures and by 2100 in 20%.<!--/-->

**Nuclear weapons keep some peace, by judgment.** Two nuclear powers clash as often as the other inputs say. A new fight between them is a war at once, and a clash becomes a war, <!--=code.bomb.0-->0.5<!--/--> times as often ([Rauchhaus 2009](https://doi.org/10.1177/0022002708330387), contested). A nuclear power’s promise to defend one side holds a clash with another nuclear power back from war in the same way. The record shows no effect of such promises.

**Nuclear use.** The readings give <!--=read.nuclearUse.range-->0.5% to 0.9%<!--/--> a year for the whole world, and the two panels that were asked <!--=panels.nuclearUse-->0.509% and 0.639%<!--/-->. That chance is split between the quarrels that could turn nuclear, by the mean of two published answers: the chance superforecasters gave each state of [using a weapon first by 2030](https://ea.greaterwrong.com/posts/YyBoSSaWpNacLnCji/what-do-xpt-forecasts-tell-us-about-nuclear-risk) against a nuclear power or its ally (2022), and where experts see [a nuclear catastrophe by 2045](https://view.genially.com/673ba41f4ecf1bc67250d21a/interactive-content-onn-nulcear-forecast) begin (Forecasting Research Institute and Open Nuclear Network 2024, read from their page and not from the full report). The equal weights are judged.

<!--=table.bomb-->

| Quarrel | First use by 2030 | Catastrophe by 2045 | Mean of the two | Of the world’s chance in 2026 | Futures that see its first pair use one by 2100 |
|---|---|---|---|---|---|
| Russia and NATO | 48% | 26% | 37% | 25% | 9.4% |
| India and Pakistan | 19% | 19% | 19% | 13% | 7.6% |
| Korea | 17% | 20% | 18% | 12% | 5.9% |
| China with the United States and those it protects | 12% | 13% | 13% | 9% | 3.5% |
| Israel and Iran | 5% | 14% | 9% | 6% | 2.5% |
| Any other | not asked | 8% | 4% | 3% | — |
| Russia and Ukraine, while they are at war | not asked | not asked | — | 33% | 0.6% |

<!--/-->

- **Ukraine is a quarrel of its own while the war lasts.** The same superforecasters gave 4% to a weapon that kills more than 1,000 people by 2030, and 2.7% to a first use against a nuclear power or its ally. So a third of the chance lies outside the other quarrels, and the engine gives it to the war in Ukraine. [Samotsvety](https://samotsvety.org/blog/2022/10/03/samotsvety-nuclear-risk-update-october-2022/) gave it far more in October 2022: 16% within a year in Ukraine, 1.6% beyond.
- **The chance of a year follows the panels to 2100.** The tournament of 2022 asked for a weapon that kills over 1,000 people only by 2030. For a tenth of humanity killed it asked by 2030, 2050 and 2100 ([medians](https://ea.greaterwrong.com/posts/YyBoSSaWpNacLnCji/what-do-xpt-forecasts-tell-us-about-nuclear-risk) of 88 superforecasters and 13 experts). The engine takes the shape of the second for the first:

<!--=nuclear.path-->

|  | A tenth of humanity killed by 2030, 2050, 2100 | That is a year to 2050 | After 2050 | After against before | A weapon used by 2050 | By 2100 |
|---|---|---|---|---|---|---|
| Superforecasters of 2022 | 0.5, 1.83, 4% | 0.066% | 0.045% | 0.68 | 12% | 26% |
| Experts of 2022 | 1, 3.4, 8% | 0.123% | 0.098% | 0.79 | 14% | 33% |
| The engine, all futures | — | — | — | 0.76 | 13% | 30% |

<!--/-->

  The last two columns carry each panel’s chance of a use on from 2027 with its own shape. They are computed, not asked. After 2050 a year holds <!--=nuclear.after-->0.73<!--/--> of what a year before it held, the mean of the two panels.
- **The end of the war in Ukraine is already in these answers**. So the other quarrels take up its third, by the calendar and alike in every future. They carry <!--=nuclear.bearing-->1.5 times what they carried in 2026 from 2031 to 2050, and 1.2 times from 2075 on<!--/-->, and stand for new quarrels too, which no file can name. On average over the futures the engine holds <!--=nuclear.used-->1.00 times what the voices give up to 2050, where 1 is wanted, and 0.76 after, where 0.73 is<!--/-->: <!--=nuclear.engine-->with a chance of 0.58% a year up to 2050 and 0.47% after<!--/-->.
- **A use comes out of a fight, a crisis or an alarm.** One in five (<!--=code.alarms.0:%-->20%<!--/-->, judged) is a false alarm or a mistake. The others come out of crises. Of <!--=crises.sentence-->15 crises since 1949 between two states with the bomb 7 passed with fewer than 25 dead, which is no fight<!--/--> (`crises.ts`, after [Bell and Macdonald 2019](https://tnsr.org/2019/02/how-to-think-about-nuclear-crises/) and [Carnegie 2026](https://carnegieendowment.org/research/2026/01/a-quarter-century-of-nuclear-south-asia-nuclear-india-pakistan-crises)). So <!--=crises.unfought-->57%<!--/--> of uses come with no fight before them, between the two that name the quarrel, and such a crisis is only told as the reason of the use. In the futures it is <!--=nuclear.alarm-->56%<!--/-->. That each crisis is equally dangerous is judged; it moves what comes before a use and not how often one comes. The two that name a quarrel fight each other as often as their record and their files say.
- **Within a quarrel** the weights of a fight are judged. No war passes <!--=code.nuclear.6:%-->50%<!--/--> a year and no clash <!--=code.nuclear.7:%-->20%<!--/-->.

| The pair | Weight |
|---|---|
| Two nuclear powers at war | <!--=code.nuclear.1-->50<!--/--> |
| Two nuclear powers in a clash | <!--=code.nuclear.0-->5<!--/--> |
| One nuclear power at war with a neighbour that other nuclear powers arm or have promised to defend | <!--=code.nuclear.2-->8<!--/--> |
| The same with a neighbour that stands alone | <!--=code.nuclear.3-->1.5<!--/--> |
| The same with a country far away that can reach its soil | <!--=code.nuclear.4-->4<!--/--> |
| The same with any other country far away | <!--=code.nuclear.5-->1<!--/--> |
| The same with a country that stands alone and has less than a <!--=code.nuclear.8-->30<!--/-->th of its output | 0 |

`tune.ts` scales the weights of each quarrel so that its fights give their part on average from 2027 to 2050. A use ends the war it was made in, and those that others fight for its sake (judged; the record holds one case, Japan in 1945).

**What a use does.**

- **Weapons**: a few (1 to <!--=code.weapons.0-->3<!--/-->) in a war with one nuclear power. Between two, the voice says how often it is a few, a regional war (<!--=weapons.regional-->60 to 250<!--/-->) or a general one (<!--=weapons.general-->1,000 to 4,400<!--/-->). There are never more than twice the smaller stockpile, with that of the powers bound to defend a side. So only quarrels of Russia or China with the United States and its allies can reach a general war. <!--=generals.sentence-->They come in 5.0% (AI experts of 2026), 4.2% (Economists of 2026), 6.7% (Risk experts of 2022), 3.0% (Superforecasters of 2022), 5.6% (Superforecasters of 2026) and 4.8% (the readings) of the centuries that follow each voice. The two panels of 2022 gave 4% and 8%.<!--/-->
- **Killed at once**, for each weapon: <!--=published.nuclear-deaths-per-weapon.value-->330,000<!--/--> up to 250 weapons in the middle case (`nuclear-deaths-per-weapon`). Each use draws its own number, with one in ten under <!--=published.nuclear-deaths-per-weapon.low-->80,000<!--/--> and one in ten over <!--=published.nuclear-deaths-per-weapon.high-->510,000<!--/-->, the ends of the same table. It falls on a straight line to <!--=code.perWeapon.2-->80,000<!--/--> at <!--=code.perWeapon.1-->4,400<!--/--> weapons (the same source). <!--=code.perWeapon.0:%-->55%<!--/--> of both peoples at most (judged).
- **Left without food**, of the world’s people: a line through <!--=published.nuclear-famine-small-war.value:%-->4%<!--/--> at 100 weapons, <!--=published.nuclear-famine-regional-war.value:%-->21%<!--/--> at 250, <!--=code.famine.1:%-->37%<!--/--> at <!--=code.famine.0-->500<!--/--> and <!--=published.nuclear-famine-great-power-war.value:%-->76%<!--/--> at 4,400 (`nuclear-famine-*`). None after a few weapons. The lost harvest sets how many; income sets who, the poor before the rich (judged).
- These deaths come from [Xia and others (2022)](https://www.nature.com/articles/s43016-022-00573-0): one climate model, one crop model, no trade in food. The engine takes them all in the year of the war, the study in two. No later famine and no price of grain is charged to the cold.
- **The cold.** Smoke high in the air cools the world by <!--=published.nuclear-cooling-small-war.value-->1.25<!--/--> °C after 100 weapons ([Robock and others 2007](https://acp.copernicus.org/articles/7/2003/2007/)), <!--=published.nuclear-cooling-regional-war.value-->3.6<!--/--> after 250 ([Toon and others 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6774726/)) and <!--=published.nuclear-cooling-great-power-war.value-->7.5<!--/--> after 4,400 ([Robock, Oman and Stenchikov 2007](https://climate.envsci.rutgers.edu/pdf/RobockNW2006JD008235.pdf)). Half of it comes in the first year, and after ten years a little under half is left.

- **Weapons that were fired are gone**, and are built again in <!--=code.able.0-->20<!--/--> years, more slowly by a state in ruins (judged).

**A state laid waste fights less.** What it can begin, join or fire falls in proportion once it has less than half of its largest output left (judged). On the record states with half to four fifths left began or joined 15 fights in 492 years, as often as the others, with 132 in 9,974, and those with less than half one in 93.

**What a war between states costs those who fight.** Output grows by <!--=code.bleed.0:p-->0.5<!--/--> points less, plus <!--=code.bleed.1-->40<!--/--> times the share of the people killed, <!--=code.bleed.2:p-->18<!--/--> points at most, and by <!--=code.bleed.3-->0.15<!--/--> of that for one of the five that fights far from home (judged). Russia and China fight them near their own shore, and bear all of it. Broken trade comes on top (section 4).

**What the living lose.** When a share `d` of a people is killed by a bomb, by the famine that follows it or by machines, output per person falls by <!--=collapse.law-->`1.1 · (1 − exp(−d / 0.07))`<!--/--> in log points: <!--=collapse.three-->32%<!--/--> for 3% dead, <!--=collapse.ten-->57%<!--/--> for 10%. That is set by eye on the Maddison Project: incomes fell by 64% in Germany from 1944 to 1946, 58% in Greece from 1939 to 1944, 49% in Rwanda from 1990 to 1994 and 21% in China from 1958 to 1962.
Life expectancy falls by <!--=collapse.life-->5<!--/--> years for half of output and people feel less safe. <!--=regained.ten-->75%<!--/--> comes back in ten years, as in most of those countries, and far more slowly when the whole world was struck. Coups and new conflicts see that fall as the growth of the year. The influenza of 1918 killed 2% of the world and cost 6% of output ([Barro, Ursúa and Weng 2020](https://doi.org/10.3386/w26866)). So beyond <!--=code.plagueCost.4:%-->2%<!--/--> dead, an epidemic costs <!--=code.plagueCost.3-->0.25<!--/--> of what the same deaths cost by war.

**The dead count.** Three of the four parts of the life score are multiplied by the share of people still alive at the end of the year; the fourth, health, holds the dead through life expectancy. That is the score of the living. Where centuries are ranked or compared, on the shelf and in section 14, everyone killed in the century counts as 0. <!--=score.dead-->Future 6809 has 4.4 billion killed and 4.6 billion alive in 2100. The living stand at 81 of 100, the century at 42.<!--/-->

## 8. Rule (block 8)

**Coups.** Two rates: a coup is tried (<!--=rates.rates.coup.rows-->10,874<!--/--> state-years, <!--=rates.rates.coup.yes-->408<!--/--> times, AUC <!--=auc.coup-->0.80, 0.84 and 0.85<!--/--> on unseen years) and it succeeds (<!--=rates.rates.coupWins.yes-->219<!--/--> of <!--=rates.rates.coupWins.rows-->408<!--/-->; the inputs do not help, AUC <!--=auc.coupWins-->0.63, 0.56 and 0.42<!--/-->).

- A successful coup multiplies the democracy score by <!--=coup.after-->0.68<!--/-->: the fitted <!--=rates.democracy.afterCoup:2-->0.85<!--/-->, times a judged <!--=code.coup.0-->0.8<!--/--> for what follows in later years. The army rules, and nobody votes for 4 years, or 2 in a country above $25,000 a person, about as long as votes took to come back in low- and high-income countries ([International Monetary Fund, Working Paper 24/34](https://www.imf.org/-/media/files/publications/wp/2024/english/wpiea2024034-print-pdf.pdf)). In <!--=code.keeps.0:%-->60%<!--/--> of cases those who took power then hold four votes in five that count: since 1990 half of won coups have led to a new autocracy, and one in ten has only reshuffled the old one ([Wright and others](https://goodauthority.org/?p=67909)).
- No country with a score over <!--=code.freeCoup.0-->0.5<!--/--> and a higher income than Spain in 1981 has faced an attempt, in 2,000 country-years. Above <!--=code.freeCoup.1:$-->$25,000<!--/--> a person the chance is therefore judged to fall with the square of income.
- **Coups come back to the same countries.** Beside the rule stands each country’s own past: its attempts over those that the rule expected of it, both with two more. That lowers the log loss on unseen years from all seven starts, by 1.7 to 7.6, and more than any longer memory of the last attempt did. The tilts of the country files stand beside it; the two go together only in part (a correlation of <!--=coups.tilt-->0.3<!--/-->).
- The last ten years held more coups than the fitted rule expects. The level of the first ten years is halfway, as a geometric mean, between the rule and the ten years before the start, which held <!--=coups.record-->2.1<!--/--> a year. Alone, each of the two missed by more from five past starts. <!--=coups.futures-->The futures hold 1.7 a year from 2027 to 2036 and 0.8 from 2091 to 2100.<!--/-->

**Democracy** is V-Dem’s liberal index, 0 to 1. Fitted on country-years since 1955, scored by V-Dem:

<!--=formula.democracy-->

    change = wave of the world + 0.5 · (0.0025 − 0.0081 · score + 0.0011 · (ln income − 9)) + shock

<!--/-->

The part in brackets is the pull of a country towards the score that goes with its income. Half of it is taken: of all, half and none, half came closest to single countries over the seven past starts, by little. In <!--=rates.democracy.still:%0-->33%<!--/--> of years nothing moves. Otherwise the shock has very long tails and is largest halfway up the scale. Without a coup no score on record fell by more than a quarter of the scale in a year, though some rose by half of it, so a fall counts by <!--=code.falls.1:%-->50%<!--/--> beyond <!--=code.falls.0-->0.1<!--/-->. In the three years after a slump the shock is <!--=democracy.slump-->1.26<!--/--> times as large, and in the four after a coup or an attempt <!--=democracy.coup-->1.49<!--/--> times, up as well as down (fitted). A conflict that begins shows no clear effect, and gets none. Marches of the last two years draw rises to a country and arrests draw falls, <!--=code.marches.0-->1.5<!--/--> times, with the world’s total put back (judged). A move of <!--=code.regime.0-->0.12<!--/--> from where the country stood is recorded.
**The wave of the world** has two parts. Under a yearly wave of <!--=rates.democracy.wave.spread:4-->0.0064<!--/--> runs a slow one of <!--=rates.democracy.wave.slow.spread:4-->0.0039<!--/--> a year, of which <!--=rates.democracy.wave.slow.carry:%-->30%<!--/--> is left after ten years (judged). Each start reads both on its own past, averaged over the ten ways to cut it into decades. Since 1960 the average score of all countries moved by 0.044 to 0.052 in ten years, up or down. Much of that is the years around 1990.
**To 2100.** <!--=democracy.path-->From 0.37 in 2025 the average score of all countries goes to 0.38 (0.31 to 0.45) in 2035, 0.39 (0.27 to 0.51) in 2050, 0.42 (0.26 to 0.58) in 2075 and 0.44 (0.26 to 0.63) in 2100.<!--/--> Under a third of the climb is the pull of income. Most of the rest comes from falls that count by half: a trial that gave this back to the world came closer from 2005 and 2010, and further off from the five earlier starts.

**Elections** come on the date in the country file, which names who governs (`rules`). Whoever governs starts level with the largest party. The ruling party gains or loses with the last two years of growth, and loses some votes for having ruled. In a civil war <!--=code.putOff.0:%-->50%<!--/--> are put off.
The luck of the parties and the cost of ruling are set so that power changes hands as often as on the record. Since 1990 about 38% of national elections have changed the executive, and 47% in the OECD ([Marx, Pons and Rollet 2025](https://doi.org/10.1093/restud/rdae108), read off figure 1b). Here it is <!--=middle.checks.votes.free:%0-->49%<!--/--> over a democracy score of 0.65, <!--=middle.checks.votes.mixed:%0-->45%<!--/--> from 0.45 to 0.65, <!--=middle.checks.votes.tight:%0-->19%<!--/--> from 0.25 to 0.45 and <!--=middle.checks.votes.closed:%0-->1%<!--/--> below.

## 9. The sides’ moves (block 9)

Each year a side of each divide may bargain, campaign, protest, repress, split, arm, fight or settle. How loud the year is depends on the divide’s heat and on strain: a slump, a war, a coup, an election. Which move is drawn from the side’s habits in calm and tense years, written in the country file. An act of force is told of a member of the side that could do it, such as an army, an office of the state or an armed group; a side without one campaigns or marches instead. Whoever holds the country does not protest, arm or fight against it.
A move changes the heat (settle <!--=code.push.7-->−0.9<!--/-->, arm +<!--=code.push.5-->0.35<!--/-->, fight +<!--=code.push.6-->0.4<!--/-->). **Moves shift where fighting starts, never how often**, because the world’s total is put back. While a divide is in open fighting no side signs a settlement. The whole block is judged.

## 10. AI (blocks 1, 10 and 11)

Nothing here can be counted. Two kinds of voice stand in for a count, and each century follows one voice. **Readings**: Claude read the evidence of December 2026 <!--=count.readings-->five<!--/--> separate times; each reading gives every number, its reasons and its sources. **Panels**: <!--=count.panels-->five<!--/--> panels of forecasters, as published, are written in the same fields (`panels.ts`). **Half of the centuries follow a reading and half a panel. The half is a judgment**: nothing on record says who sees AI better.

<!--=table.readings-->

|  | Middle of the five | Lowest | Highest |
|---|---|---|---|
| The path: stall | 5% | 4% | 7% |
| steady | 24% | 18% | 32% |
| fast | 42% | 38% | 43% |
| explosive | 29% | 22% | 40% |
| AI does nine in ten tasks done at a computer: steady | 2063 | 2062 | 2067 |
| fast | 2036 | 2035 | 2037 |
| explosive | 2031 | 2030 | 2031 |
| Growth added at the peak, points a year: steady | 0.7 | 0.6 | 0.9 |
| fast | 1.9 | 1.9 | 2.7 |
| explosive | 6.5 | 5.5 | 8 |
| The billionth robot: steady | 2078 | 2074 | 2080 |
| fast | 2054 | 2053 | 2057 |
| explosive | 2043 | 2043 | 2045 |
| AI escapes human control in the century: steady | 1.2% | 1% | 1.5% |
| fast | 4.5% | 4% | 5% |
| explosive | 13% | 12% | 14% |
| An escape ends humanity | 35% | 35% | 45% |
| A country is taken over with AI: steady | 28% | 25% | 42% |
| fast | 40% | 38% | 56% |
| explosive | 50% | 45% | 60% |
| Nuclear use, a year | 0.7% | 0.5% | 0.9% |
| Between two nuclear powers it is a few weapons | 68.7% | 65% | 70% |
| a regional war | 17.2% | 16% | 20% |
| a general war | 14.1% | 12% | 18% |
| A made epidemic, a year: now | 0.15% | 0.12% | 0.15% |
| later | 0.25% | 0.2% | 0.28% |
| War over Taiwan by 2050 | 24% | 18% | 25% |

<!--/-->

One model read much the same evidence, so the spread of the readings is narrower than what is really unknown.

**The panels.** Where a dash stands nobody asked them, and the century takes the middle of the readings.

<!--=table.panels-->

|  | AI experts of 2026 | Superforecasters of 2026 | Economists of 2026 | Superforecasters of 2022 | Risk experts of 2022 |
|---|---|---|---|---|---|
| The path: stall | 20% | 20% | 40% | 20% | 20% |
| steady | 20% | 39.6% | 23% | 39.6% | 20% |
| fast | 37% | 26.4% | 23% | 26.4% | 37% |
| explosive | 23% | 14% | 14% | 14% | 23% |
| AI does nine in ten tasks done at a computer: steady | 2077 | 2063 | 2073 | 2063 | 2077 |
| fast | 2051 | 2039 | 2049 | 2039 | 2051 |
| explosive | 2032 | 2031 | 2031 | 2031 | 2032 |
| Growth added at the peak, points a year: steady | 1.2 | 1.1 | 0.7 | 1.1 | 1.2 |
| fast | 2.2 | 1.5 | 1.5 | 1.5 | 2.2 |
| explosive | 3.7 | 2.1 | 2.2 | 2.1 | 3.7 |
| AI escapes human control in the century: steady | 2.2% | 2.1% | 1.89% | 1.87% | 5.27% |
| fast | 5.49% | 3.15% | 5.03% | 2.8% | 13.2% |
| explosive | 11% | 5.25% | 10.1% | 4.66% | 26.4% |
| An escape ends humanity | – | – | – | 17.8% | 25% |
| Nuclear use, a year | – | – | – | 0.509% | 0.639% |
| Between two nuclear powers it is a few weapons | – | – | – | 69.8% | 65.2% |
| a regional war | – | – | – | 17.5% | 16.3% |
| a general war | – | – | – | 12.7% | 18.5% |
| A made epidemic, a year: now | 0.16% | 0.106% | – | 0.194% | 1.18% |
| later | – | – | – | 0.185% | 0.166% |

<!--/-->

How their answers became these numbers, and what was judged on the way:

- **Dates.** The panels of 2026 gave the chance of “AGI” before 2100, and the years by which it comes with 5, 25, 50, 75 and 95 chances in 100 if it does ([LEAP, wave 8](https://leap.forecastingresearch.org/reports/wave8)). Theirs is one system that beats nine professionals in ten at nine tenths of all work without hands, for five times the cost at most. The engine asks a little less of its machines, so the panels stand a little late. The chance that it never comes is the path “stall”. The explosive path has the chance they give to rapid progress by 2030 ([Karger and others 2026](https://doi.org/10.21033/wp-2026-07)). The years of the three other paths are those that give their five dates back.
- **Growth.** The boost of a path is the growth of the United States they expect from 2045 to 2049 if progress to 2030 is slow, moderate or rapid, less the 1.3% that the OECD expects without a word on AI. The Congressional Budget Office has 1.6%, which would make each boost 0.3 points smaller. How many years the boost takes to build up is left to the readings.
- **Escape.** The panels were asked how likely AI is to kill a tenth of humanity within five years ([LEAP, wave 9](https://leap.forecastingresearch.org/reports/wave9)). Their chance by 2100 is kept, and shared between the paths in the ratios they give. An escape in these centuries kills a tenth of humanity at least. The economists’ figure for rapid progress is not printed: it is taken as twice that for moderate progress, as for the experts.
- **The two panels of 2022** come from the [Existential Risk Persuasion Tournament](https://forecastingresearch.org/pdf/existential-risk-persuasion-tournament.pdf). They give the chance of a nuclear weapon that kills over 1,000 people by 2030, spread evenly over the years; of a nuclear catastrophe by 2100, which is taken for a general war, as a share of the uses that their own path to 2100 holds (section 7); and of a made pathogen that kills over 1% of people by 2050 and by 2100, turned into epidemics of ten million deaths by the engine’s own law of sizes. Their dates for AI are outdated (they put the gold medal of the mathematical olympiad in 2035, and AI took it in 2025), so dates and growth are those of the same kind of group in 2026.
- **Made epidemics** of two others come from a [survey](https://forecastingresearch.substack.com/p/forecasting-the-risk-of-a-large-scale) of epidemics caused by people before 2045.
- One survey’s dates and growth serve two panels, for the experts and for the superforecasters. The panels are not five independent opinions.

**Growth from AI** builds up over the years the voice gives (<!--=read.yearsToPeak.range-->9 to 13<!--/-->), then fades by a factor e every <!--=code.boost.1-->14<!--/--> years (judged). It starts at once in the United States, a year later in China, <!--=code.lag.3-->2<!--/--> to <!--=code.lag.4-->18<!--/--> years later elsewhere, by income in the year it begins there (judged). How much reaches the poor at all is drawn once for each century. At the low end the poorest gain <!--=code.aiPoor.0:%-->45%<!--/--> of what the rich do: a study of the Fund finds that growth from AI in rich countries “could be more than double that in low-income countries” ([Cerutti and others 2025](https://www.imf.org/en/Publications/WP/Issues/2025/04/11/The-Global-Impact-of-AI-Mind-the-Gap-566129)). At the high end they gain all of it, later (judged). A country in between gains by its income, from $<!--=code.gains.1-->3,000<!--/--> to $<!--=code.gains.0-->40,000<!--/-->. The pull towards the frontier then brings part of the difference back. No income is capped.

**Escape** is drawn each year once AI nears remote work, at the yearly chance that gives the voice’s over the rest of the century. If it does not end humanity it kills <!--=escape.law-->`1% · u^(−1/0.9)`<!--/-->, <!--=code.escape.3:%-->50%<!--/--> of all people at most (judged); where the century follows a panel a tenth stands in place of the first number. An ending kills <!--=code.escape.2:%-->97%<!--/--> and the century stops there. **Takeover** falls on a democracy, more often a weak or a large one, and sets its score to <!--=code.takeover.2-->0.12<!--/--> (judged). Where AI stalls there is neither.

**When AI does most desk work**, in the engine and to the panels. In the engine it is nine tenths of the work done at a computer. The panels of 2026 were asked for more: better than nine professionals in ten at nine tenths of all work without hands. They named five years; between those the chance runs in a line. The panel of 2022 was asked for general AI, as Nick Bostrom would judge it.

<!--=table.timing-->

| The chance that AI does it by | 2035 | 2040 | 2050 | 2100 |
|---|---|---|---|---|
| **The site assumes it** | 100% | 100% | 100% | 100% |
| **The year of AI drawn** | 33% | 45% | 55% | 84% |
| where it follows a reading | 46% | 64% | 71% | 94% |
| where it follows a panel | 19% | 25% | 39% | 74% |
| AI experts of 2026 | 13% | 22% | 40% | 80% |
| Superforecasters of 2026 | 17% | 27% | 44% | 80% |
| Economists of 2026 | 9% | 15% | 28% | 60% |
| Superforecasters of 2022 | – | – | 21% | 75% |

<!--/-->

**What each side alone would give**, over the futures that follow it, 80% ranges in brackets. Income is that of the futures that reach 2100.

<!--=table.voices-->

|  | All | Follow a reading | Follow a panel |
|---|---|---|---|
| Futures | 10,000 | 5,082 | 4,918 |
| Over half of humanity dies within a year | 7.7% | 7.8% | 7.5% |
| Over 900 million killed by 2100 | 18.5% | 16.6% | 20.5% |
| Over 4 billion killed | 10.9% | 10.4% | 11.4% |
| Growth of income per person, % a year | 2.16 (0.74–3.67) | 2.60 (1.21–4.05) | 1.76 (0.44–3.05) |
| Income per person in 2100 | $111,000 ($38,000 to $344,000) | $154,000 ($54,000 to $457,000) | $82,000 ($30,000 to $216,000) |
| Energy in 2100, against 2025 | 1.16 (0.62–2.33) | 1.40 (0.76–2.77) | 0.96 (0.55–1.71) |
| Warming in 2100, °C | 2.61 (1.98–3.56) | 2.77 (2.06–3.83) | 2.48 (1.93–3.22) |
| AI escapes human control | 12.3% | 13.0% | 11.6% |
| A country is taken over with AI | 49% | 49% | 49% |
| A nuclear weapon is used | 30% | 32% | 29% |
| A made epidemic | 18% | 17% | 18% |
| War over Taiwan | 37% | 36% | 38% |

<!--/-->

**Does the engine hand a view on?** <!--=voices.handed-->Two of the panels were asked in 2022 for the chance of a catastrophe that kills a tenth of humanity by 2100. The engine has over 900 million killed in 11% of the centuries that follow the superforecasters of 2022, who said 9%, and in 36% of the centuries that follow the risk experts of 2022, who said 20%. It follows their answers on what AI, the bomb and made epidemics may do, and assumes AI that can do most office work by the end of 2027, which they did not. So the two can differ, and neither shows the other right.<!--/-->

**One wrong figure.** <!--=voices.wrong-->Reading 5 quotes a source wrongly. The superforecasters of 2022 gave 4% by 2030, not by 2050. Without this reading, over 900 million people are killed by 2100 in 18.6% of centuries, against 18.5%, and the middle income of 2100 is $107,000, against $111,000.<!--/-->

### If AGI has come (`agi.ts`)

A run with `work: 'agi'` assumes that AI can do most work done at a computer by the end of 2027 and draws how fast it spreads. Trials, building, robots, medicine, pay, man-made epidemics and the danger of losing control then have rules of their own, with tests: [agi.md](agi.md). **Every result of the site assumes it.** Three others stand beside it:

- `work: 'later'` draws the year of AI from the voices and keeps every other rule. The front page and the page on AI and jobs set it beside the assumption (`later` in `ends.json`).
- `work: 'kept'` keeps every job.
- `work: 'drawn'` draws the year too, with the rules of 28 December 2026. The level of growth was set on it, published forecasts are read beside it (`middle-drawn.json`), and no run of it has changed since: published forecasters do not take AI by 2027 for granted, so the assumption cannot be held against them.

Runs that start in the past know nothing of this.

### When the work goes (`jobs.ts`)

The rules and their tests were written first: [ai-work.md](ai-work.md). Jobs go as AI spreads, at a pace drawn for each future ([agi.md](agi.md)). The page on [AI and jobs](https://doomanalysis.com/century/ai/) sets the same futures beside themselves with every job kept.

- **Jobs gone** = office jobs × the share AI has taken, along an S-curve. Office jobs are managers, professionals, technicians and clerks. <!--=jobs.surveyed-->144<!--/--> of <!--=countries-->177<!--/--> countries have a survey since 2015, <!--=jobs.modelled-->27<!--/--> others an estimate of the ILO. For the rest the share is read off income. Other jobs wait for robots.
- **Household income** loses what the jobs paid, less what the state gives back. Output does not lose it: the pay goes to the owners of the machines. So the income of the middle person falls while the average holds.
- **Output** falls too in the years when pay disappears, because less is bought. By how much is drawn for each future.
- **The state** loses the taxes on that work. Its debt carries them.
- **Coups, falls of democracy and new fighting** answer to the income of the middle person.
- **Graduates out of work** make coups and new fighting likelier by the odds of the record, which prove nothing: each margin holds no effect. Each future draws its strength from the margin. None of it acts where societies adapt, half where they adapt badly, all of it where crises set each other off (judged). How far they can grow stops at the highest share on record.
- **Falls of democracy** follow all the work that is lost and the income that households have lost, by the record since 1929 (rules 12 and 13 of [agi.md](agi.md)).

Judged: how fast jobs go, who finds work again, what states give back, how much less is bought.

## 11. Growth, health, births, moves, carbon (block 11)

**Growth of income per person** in a country is the sum of:

<!--=formula.growth-->

    the world’s growth
    + a pull: − 0.82% to − 0.97% · gap, drawn once for each century, − 4.70% · gap above the frontier      gap = ln(income / frontier)
    + the way back: + 3.67% · ln(best income of the last 20 years / income)
    + 0.71% · democracy + 0.79% for each 10 years more of life
    − the average of these three lines over all countries, weighed by output
    + 0.83% for each 10 points more of working age than the world had in 2025
    + what the published source of the century adds, from 2032 on
    − 1.02% in a conflict, − 3.27% in a war      × 10 million / people, 2 at most
    + the lead of the forecast to 2031 + the slow part of the country and of its area + a pace of its own, both less their average weighed by output + 0.35 · last year’s surprise + this year’s surprise
    + AI + technology + prices − heat − disaster − coup − war between states − broken trade − energy still owed

<!--/-->

All but the world’s growth and the last two lines are fitted on the country-years from 1955 to 2024 whose growth was measured. The frontier is the median of the 25 richest. Surprises have long tails (Student’s t, <!--=rates.growth.tails:1-->2.8<!--/--> degrees of freedom). Each country has its own size of surprise, from its last 40 years. Only part of that lasts: before 2025 a country whose growth jumped twice as much as the middle one’s in twenty years jumped <!--=luck.lasts-->1.4<!--/--> times as much in the next twenty. So its distance from the middle country is raised to the power <!--=luck.power-->0.50<!--/-->, fitted for each start on the years before it (`luck_to_come` in `fit.py`).

- **What sets countries apart does not move the world.** The pull, the way back, democracy and long lives are fitted on differences between countries within a year. So each year their average, weighed by output, is taken out of every country, and the slow part of each country is balanced in the same way. For single countries this scores slightly worse.
- **Ageing does move the world.** Everybody ages at once, so an average of the same year would hide it. The share of people at the ages of work, weighed by output, is set against that of the first year. <!--=ageing.sentence-->This moves growth by −0.10 points a year from 2025 to 2050, −0.45 points a year from 2050 to 2075 and −0.74 points a year from 2075 to 2100, in the middle of 94 futures. The same futures with fewer births end with 8.2 billion people, 58.0% of them at the ages of work, and 3.9% more income a person, those with more births with 11.4 billion people, 59.5% of them at the ages of work, and 4.2% less income a person.<!--/--> Fewer births first leave fewer children to raise, and the old weigh later.
- **A war weighs less where more people live.** A year counts as war from 1,000 battle deaths, in India as in Libya. What fighting takes from growth, lives and children is told for a country of 10 million. It falls in step with the number of people, and is <!--=code.heaviest-->2<!--/--> times that at most in a small one. From each of the eight starts this fits better than one harm for all sizes: twice the log-likelihood gains 47 to 172.
  Of the 15 countries with twelve years of war or more since 1960, the ten with under 30 million people multiplied their income by 0.43 times as much as the middle country, the five larger ones by 1.20 times. In the futures the small ones lose too little.
- **To 2031 income follows the International Monetary Fund.** The start holds its forecast of output ([World Economic Outlook](https://www.imf.org/external/datamapper/)), less the United Nations’ growth of people: 2026 alone, and the average of the six years from 2026 to 2031. **2026 is taken as the Fund gives it**, since that year was ending when the start was written and its war, closed ports and new oil are in the figure: <!--=first.extremes-->output per person is −18% in Iraq, −18% in Kuwait and −17% in Qatar, and +22% in Guyana and +11% in Taiwan<!--/-->. What the six years were worth is then left to the five that follow, so that a country whose ports were shut in 2026 has its way back. These forecasts run too high, the more so the further ahead ([Ho and Mauro 2014](https://www.imf.org/external/pubs/ft/wp/2014/wp14117.pdf)), so the engine takes what they were worth. Over <!--=fund.cases-->2,026<!--/--> forecasts of six years made from 2008 to 2020, growth outside the largest economies came at <!--=fund.base:2-->−0.08<!--/--> + <!--=fund.slope:2-->0.71<!--/--> times the forecast (95% range of the slope <!--=fund.slopes.0:2-->0.63<!--/--> to <!--=fund.slopes.1:2-->0.83<!--/-->, countries drawn whole, `fund.py`). The <!--=fund.largest.count:w-->ten<!--/--> largest economies of the time have a line of their own: <!--=fund.largest.base:2-->−0.20<!--/--> + <!--=fund.largest.slope:2-->0.90<!--/--> times the forecast (<!--=fund.largest.slopes.0:2-->0.54<!--/--> to <!--=fund.largest.slopes.1:2-->0.96<!--/-->). <!--=fund.alone-->One line for every country stood below the world’s growth in 10 of 12 years of forecasts, by 0.32 points a year on average. With two it does in 7, by 0.04.<!--/--> Most of the difference is China (every year of forecasts is in `fund.json`). <!--=fund.middle-->The Fund gives the middle country 2.4% a year to 2031 and the engine 1.6%. The middle country had 1.4% over the last ten years and 1.7% over the last twenty.<!--/--> What the forecast gives beyond the fitted rule is the country’s lead, held to ±<!--=code.lead.0:p-->6<!--/--> points a year. The draws, and what AI adds, come on top.

  **The range to 2031 is that of the misses.** <!--=near.sentence-->Eight in ten of those forecasts missed by 2.5 points a year too much to 1.9 too little, a width of 4.4. Eight in ten futures of a country lie within 4.2.<!--/--> To hold it there, a country’s own luck and that of its area count <!--=tuned.near:2-->0.79<!--/--> times until 2031, and what later sets countries apart begins in 2032.
  The forecast already holds usual shocks, usual heat, and all that anyone knew of a country. So until 2031 only heat beyond the usual pace is charged, and a country file’s tilt on growth waits until 2032. What bad luck still takes from the middle country is given back to all alike (<!--=tuned.early:p2-->0.09<!--/--> points a year, found by `tune.ts`). A civil war under way is taken to be in the forecast. Only where the Fund expects <!--=code.peace.0:p-->5<!--/--> points a year more than the average of the last three years is peace taken to be in it, and a war that goes on is charged: in 2026 that is <!--=peace.where-->Sudan and Yemen<!--/-->. A war between states is always charged.
  After 2031 only the lead of the middle year of the forecast goes on, since a new oil field in Suriname is no pace. It fades as countries’ own paces have, to <!--=rates.growth.slow.carry:%0-->23%<!--/--> after ten years, and to <!--=rates.growth.slow.area.carry:%0-->41%<!--/--> for the part an area shares. <!--=outlook.missing-->Ten countries have no such forecast: Afghanistan, Cuba, Eritrea, Kosovo, Lebanon, North Korea, Palestine, Senegal, Syria and Venezuela.<!--/--> <!--=first.others-->Of these, Venezuela has the Fund’s figure for 2026, and Cuba that of its government (−12%, [Al Jazeera](https://www.aljazeera.com/news-analysis/2026/12/18/cubas-gdp-collapses-us-imposes-new-sanctions-what-we-know)). The others grow by the rule from the start.<!--/--> Past starts use no such forecast, so this is not tested. The slope rests on years that held the financial crisis and the pandemic: if the next six are calmer, the engine is too low.

- **Back to its own best years.** A country under its best income of the last <!--=code.memory.0-->20<!--/--> years grows <!--=rates.growth.regain:p1-->3.7<!--/--> points a year faster for each step of e it has lost: <!--=regain.half-->2.5<!--/--> points for one that has lost half. It is fitted with the country’s pace of last year and of the last ten years held, because a bad pace that lasts hides the way back. The four starts give <!--=regain.starts-->4.1 from 1990, 4.1 from 2000 and 3.7 from 2025<!--/-->, and <!--=regain.first-->9.0<!--/--> from 1980 on 25 years of data (standard errors 1.2, 0.7, 0.7 and 2.5). It holds without the sellers of oil, and in years of peace alone.
  The share of countries left with under a half, a third, a fifth and a tenth of their income after 65 years was <!--=deep.record-->4.0%, 0.6%, 0.0%, 0.0%<!--/--> in 2025; <!--=deep.futures-->the futures without unusual AI hold 8.0%, 3.6%, 1.1%, 0.2%, and 10.8% of all futures take a country from over $8,000 a person to under $1,000<!--/-->. A war still ruins: it takes <!--=rates.growth.war:-p1-->3.3<!--/--> points a year from a country of 10 million for as long as it lasts.
- **The slow part** is what the rule misses about a country for ten years running. It keeps <!--=rates.growth.slow.carry:%0-->23%<!--/--> of itself from one decade to the next, and has a spread of <!--=rates.growth.slow.spread:p1-->2.3<!--/--> points (fitted). It starts where the country stands in the past and where the Fund says nothing, elsewhere at zero. Its spread is then stretched <!--=tuned.widen.growth:2-->1.53<!--/--> times, so that countries part over ten years as on the record (below).
- **A pace of its own.** Ten years explain only part of how far countries part over 25 and 45. So each country draws a pace once and keeps it from 2032 to the end, with a spread of <!--=tuned.ownPace:p2-->1.04<!--/--> points a year for a country of usual luck, and less where growth has been steady. <!--=steady.thirds-->On the record to 2025, from five past starts, the third of countries with the steadiest growth lay 1.0 to 1.4 points a year apart, the wildest third 2.0 to 2.2.<!--/-->
- **Neighbours share part of it.** Countries are put in seven areas, much as the World Bank does (`AREAS` in `fit.py`). The part an area shares has a spread of <!--=rates.growth.slow.area.spread:p1-->1.0<!--/--> points and keeps <!--=rates.growth.slow.area.carry:%0-->41%<!--/--> of itself after ten years. Child deaths, births, life expectancy and carbon have such a part too. The middle countries of the seven areas differed by <!--=areas.record-->0.64<!--/--> points of growth a year over the 65 years to 2025, and differ by <!--=middle.checks.areas:2-->0.57<!--/--> over the next 65 in the middle future.
- **Steady economies drift less.** The spread of a country between decades goes with its spread between years (a correlation of <!--=steady.together-->0.76<!--/--> on logarithms). So the drift is multiplied by the country’s yearly spread over <!--=code.swing.0:p-->4.7<!--/--> points, held between <!--=code.swing.1-->0.25<!--/--> and <!--=code.swing.2-->1.7<!--/-->.
- **No country falls under the poorest on record.** The lowest income of a country since 1960 is <!--=poorest.record-->$285 a person (China in 1961)<!--/-->. Below <!--=code.floor.1:$-->$900<!--/--> each fall counts for less, and none leads under <!--=code.floor.0:$-->$300<!--/-->.
- **An attempted coup** costs <!--=code.coupCost.0:p-->2<!--/--> points in its year. On the panel a won one costs 2.1 (standard error 0.4) and a failed one 1.7 (0.4).
- **The richest fall back.** Beyond the fitted rule each step of e above the frontier costs <!--=code.above.0:p-->3.5<!--/--> points a year. Over ten years the countries richer than the United States have lost 2.6 to 3.9 points a year for each such step since 1960, and all of that comes from the sellers of oil: the eleven others show no pull. It is taken for all by judgment: else the richest would pull ever further ahead of the world.
- **Heat** costs output each time the planet warms: <!--=published.damage-hot-country.value-->3<!--/-->% for each degree where the year averages 25 °C, <!--=published.damage-cool-country.value-->0.5<!--/-->% where it averages 10 °C (`damage-hot-country`, `damage-cool-country`), scaled so that the world loses what the assumption on how societies answer gives for each degree (end of this section). Each year is charged the cost of the warming it adds, in full from 2025 on. In past starts the fitted growth already bore the cost of those years, so only warming beyond their pace takes more. The dearer a degree, the more alike the countries: the highest estimates come from shocks to the whole planet, in which no group of countries gained. The first table gives the charge on the output of today’s world, beyond what today’s warming already costs, beside [DICE-2023](https://cowles.yale.edu/sites/default/files/2023-06/d2363.pdf) (Barrage and Nordhaus: 0.3467% times the square of the warming). [Bilal and Känzig](https://academic.oup.com/qje/article/141/2/889/8490467) find over 20% for a single degree; one future in ten is about as harsh.

<!--=table.damage-->

| World at | Middle | One future in ten under | One in ten over | DICE-2023 |
|---|---|---|---|---|
| 2 °C | 1.8% | 0.4% | 9.0% | 0.7% |
| 3 °C | 4.6% | 1.0% | 21.7% | 2.5% |
| 4 °C | 7.3% | 1.6% | 32.6% | 4.9% |

<!--/-->

  Futures bear more than the charge, because people and output move to the hot countries as the century goes. The second table compares each future with the same one where a degree costs nothing (`heat.ts`). <!--=heat.sentence-->Of 189 futures, none ends richer with the cost than without it.<!--/-->

<!--=table.heat-->

| World in 2100 | Futures | Middle warming | Income lost: one in ten under | Middle | One in ten over |
|---|---|---|---|---|---|
| Under 2.0 °C | 17 | 1.90 °C | 3.6% | 9.2% | 25.1% |
| 2.0 to 2.5 °C | 72 | 2.25 °C | 9.3% | 12.5% | 17.6% |
| 2.5 to 3.0 °C | 57 | 2.72 °C | 18.0% | 23.4% | 29.5% |
| 3.0 °C or more | 41 | 3.32 °C | 23.3% | 33.1% | 42.9% |

<!--/-->

**Energy** is an account. How it answers income lies between two rules, and each century draws where, any place as likely as another (`energy levels off`).

- At one end energy answers income alike at every level: one per cent of growth brings <!--=energy.alike-->0.60%, and use falls by 0.51% a year<!--/-->. Most of the evidence is of this kind: energy per person went with income to the power 0.7 across 99 countries in 1971 and in 2010 ([Csereklyei, Rubio-Varas and Stern 2016](https://doi.org/10.5547/01956574.37.2.zcse), read in the [working paper](https://ageconsearch.umn.edu/record/249502/files/ccep1417.pdf)). Their estimate within countries is 0.48 for rich ones and 0.40 for the others (standard errors 0.08).
- At the other end it answers less as a country grows rich: one per cent of growth brings <!--=energy.answers-->0.68% more energy at $2,000 a person, 0.57% at $8,100, 0.48% at $25,000 and 0.39% at the $77,000 of the United States<!--/-->. Beyond growth, use falls by <!--=energy.trends-->0.11% a year at $8,100, by 0.36% at $25,000 and by 0.61% at $77,000<!--/-->. Above the income of the United States the rule stays as it is there.
- Both are fitted on 647 spans of ten years from 1974 to 2025, each weighted by the square root of the energy used (`energy_income.py`). That the share shrinks with income, and that the rich save more, lie within their errors: **the record cannot tell the two ends apart**, so the draw is even. The trend of each is set so that it gives back the world of the years before the start. Each past start has the two rules of its own years.
- **Poor countries come up to the energy of others at their income.** A country under $<!--=code.poorEnergy.0-->25,000<!--/--> a person that uses less than the line of all countries at its income closes <!--=energy.rise-->3.6% to 4.2%<!--/--> of the distance each year, beside what growth asks. The line is fitted: <!--=energy.line-->4,923 kilowatt-hours a person at $8,100 in 2025, going with income to the power 1.22 and falling by 1.0% a year<!--/-->. From each of the eight starts the pull is 3.6 to 5.4% a year (standard errors 0.5 to 0.8). Above $25,000 it is 0.4% (0.9), so the rich have none; that cut was read on all years. In 40 runs from each past start the pull lowers the typical miss of energy, from all seven. With it the middle country over $25,000 uses too much from every start, and so does, by less, the middle one under $5,000.
- **In a catastrophe energy and carbon fall with output**, by the same rule, so by less than output. On the record, from 1990 to 1998 income fell to 0.58 of itself in Russia and energy to 0.70, in Ukraine to 0.42 and 0.52, and from 2013 to 2020 in Venezuela to 0.27 and 0.54.
- **No country gives off more carbon than its energy would as coal**: 0.341 tonnes for each 1,000 kilowatt-hours (IPCC guidelines 2006), less its clean power. The few above it at the start, for their cement or a gap in the count of their energy, keep that ratio at most.
- Each century saves more or less than that trend, by as much as 25 years of the rich countries have strayed from their average (`energy-saving-yearly`). What the world asks for grows by <!--=code.energy.0:%-->6%<!--/--> a year at most (judged: since 1965 it grew faster only in 1969 and 1970). What could not be supplied is added to the next year’s demand, and taken from the next year’s growth, until it is paid. Growth lost this way does not come back.
- **AI that explodes draws power of its own**, on top of what output needs: <!--=datacentres.explosive-->4.4% to 20% of the world’s power, 9% in the middle<!--/-->, at the height of AI, drawn once for a century (`ai-power-share`). The low end is the highest case of the International Energy Agency, for 2035. The middle is what BloombergNEF has for 2050, and what the [trend of RAND](https://www.rand.org/pubs/research_reports/RRA3572-1.html) gives for 2030. The high end keeps that trend two years longer (worked out here). Nobody has published a figure for an explosion. In other centuries the power of data centres is inside the energy that output needs.

A fall of more than <!--=code.slump.1:%-->4.5%<!--/--> is recorded as a slump, once in three years.

**Sub-Saharan Africa** ([africa.md](africa.md)). From 1990 and 2000 the engine expected more child deaths, more fighting and fewer births than came; from 1980 longer lives and fewer child deaths, both outside its range. Its middle income for 2023 was <!--=africa.past-->1.3 times the record from 1980, 0.9 times the record from 1990, 0.7 times the record from 2000<!--/-->, each time with the record inside its range.

**How far countries spread, and who ends poorer.** The slow part is stretched until the spread of income over ten years is that of the record before the start, <!--=rates.growth.apart.10.spread:2-->0.27<!--/-->. The paces of their own then give the spread over 25 and 45 years: <!--=rates.growth.apart.25.spread:2-->0.51<!--/--> and <!--=rates.growth.apart.45.spread:2-->0.76<!--/--> (standard deviation of the change of log income, middle of all windows since 1950). From 2025 the spans begin in 2031, because the Fund’s forecasts hold countries together until then. Over the 65 years to 2025 it was <!--=apart.record-->0.91<!--/-->; over the next 65 it is <!--=middle.checks.apart:2-->0.94<!--/--> in the middle future.

<!--=table.apart-->

|  | Record, 41 windows of 25 years | 25 years from 2025, no unusual AI | All futures | Record, 21 windows of 45 years | 45 years from 2025, no unusual AI | All futures |
|---|---|---|---|---|---|---|
| Countries poorer than at the start | 18% (10% to 36%) | 29% (10% to 54%) | 22% (7% to 48%) | 17% (14% to 20%) | 24% (4% to 58%) | 15% (3% to 45%) |
| Spread of the change of income (logarithm) | 0.51 (0.47 to 0.59) | 0.47 (0.43 to 0.54) | 0.49 (0.44 to 0.60) | 0.74 (0.72 to 0.77) | 0.70 (0.63 to 0.82) | 0.74 (0.65 to 0.86) |
| Growth for each step of e in income, points a year | −0.36 (−0.48 to −0.13) | 0.17 (−0.27 to 0.57) | 0.33 (−0.19 to 0.99) | −0.40 (−0.46 to −0.30) | 0.06 (−0.37 to 0.49) | 0.14 (−0.24 to 0.59) |
| Growth of the poorest quarter, % a year | 1.7 (0.9 to 2.5) | 0.6 (−1.1 to 2.4) | 0.8 (−0.9 to 2.4) | 1.8 (1.5 to 2.0) | 1.0 (−0.7 to 2.9) | 1.2 (−0.6 to 2.9) |
| Growth of the middle country, % a year | 1.6 (0.8 to 2.1) | 1.0 (−0.2 to 2.6) | 1.4 (0.1 to 3.2) | 1.6 (1.4 to 1.8) | 1.1 (−0.3 to 2.5) | 1.7 (0.2 to 3.3) |
| Its growth less the world’s, points a year | −0.22 (−0.55 to −0.02) | −0.23 (−0.65 to 0.29) | −0.35 (−0.97 to 0.23) | −0.13 (−0.29 to −0.04) | −0.01 (−0.48 to 0.35) | −0.16 (−0.66 to 0.30) |

<!--/-->

Record: the middle window since 1960, with the lowest and the highest. Futures: the middle one, with the range of eight in ten. Fewer countries end poorer over 45 years than on the record, though they spread as far: the middle country grows faster here.

**The fastest country.** <!--=fastest.sentence-->On the record the fastest country of over a million people grew by 7.1% to 8.8% a year over 25 years, 8.0% in the middle of 41 spans since 1960. Where AI adds nothing unusual the fastest of a future grows by 7.1% a year from 2025 to 2050, 8.1% a year from 2050 to 2075 and 7.8% a year from 2075 to 2100, in the middle; where AI may take any path the most is 8.7%.<!--/--> <!--=fastest.rich-->No country has yet grown by more than 4.5% a year over 25 years from above $25,000. In the futures without unusual AI the fastest country starts from above it in 13% of cases from 2025 to 2050, 25% of cases from 2050 to 2075 and 29% of cases from 2075 to 2100, because the whole world grows richer: its average person has $50,000 in 2050 in the middle future.<!--/-->

**Who is poor.** Income is spread around its middle as a lognormal curve, whose width comes from today’s inequality and never changes. The middle is set so that today’s measured share under $20 a day comes out; where that is under 5 or over 95 in 100, the World Bank’s own middle is taken. <!--=Median.held-->Seven<!--/--> countries are held to what like countries show ([the data](data.md)). The middle then follows <!--=code.middle.0-->0.92<!--/--> of growth (judged).

**Child deaths** fall by a pace that each future draws anywhere between two. The first is the middle of <!--=child.pace-->4.5%<!--/--> a year, that of the average person’s country over the 20 years before the start, and <!--=child.lately-->3.8%<!--/-->, that of the last ten. The second is <!--=child.typical-->3.4%<!--/-->, that of the middle country over the 20 years: “the typical pace”, which had come closer than the first from <!--=duels.child-->five<!--/--> of seven starts. It strays from there by <!--=rates.health.child.strays:p1-->0.8<!--/--> points, as far as the first missed the years after it before the start. All are before what slows them near zero. Counted over all births the world’s child deaths fell by 2.5% a year since 2015, because more births now come where many children die. Where income outgrows that of the average person, child deaths fall faster, by <!--=edges.follow:-2-->0.25<!--/--> points for each point of growth (fitted, standard error 0.05). To this comes each country’s own slow part, and a war takes <!--=rates.health.child.war:p1-->3.5<!--/--> points off the fall (for 10 million people, as above).

- **They fall slower as they near zero.** A fall is divided by 1 + <!--=edges.slowing-->1.3<!--/--> / child deaths per 1,000 (`income_health.py`: fitted on the falls of all countries since 1990, 95% range 0.6 to 2.2). None of the seven past starts could see it in its own years, because few countries stood near zero. None goes under <!--=code.lowest-->0.14<!--/-->, the lowest the United Nations projects for 2100. <!--=few.sentence-->In the middle future 60 countries end the century under 1 per 1,000, and 11 under 0.5. The United Nations expects 37 and 7.<!--/-->
- **They keep step with life expectancy.** On the record a life expectancy of 60, 70 or 80 years goes with <!--=tie.examples-->89, 27 and 5.5<!--/--> child deaths per 1,000. No country may leave the band that held 99 country-years in 100: when it would, each of the two gives way for half of the distance (the band fitted, the halves judged). Luck with one also goes with luck in the other (a correlation of <!--=rates.health.tie.together:2-->−0.63<!--/-->, fitted).
- **Each pace alone was surer than the test allows.** <!--=child.drawn-->Beside the first pace alone the typical miss by country is smaller from five of seven starts and larger from two, 0.336 against 0.340 on average, and the miss of the whole range 0.240 against 0.242<!--/-->. The draw was chosen after all seven scores were seen. This rule still does no better than “every country at the typical pace”. <!--=child.duel-->Its typical miss is 0.45 against 0.43 from 1980, 0.36 against 0.36 from 1990 and 0.30 against 0.30 from 2000.<!--/--> Before 2000 a country’s own pace did carry on for about half; after 2000 it did not, and no start could know that.

**Life expectancy** gains <!--=rates.health.life.base:2-->0.14<!--/--> years a year from 80 on, and <!--=rates.health.life.below:-3-->0.016<!--/--> more for each year below 80: <!--=life.at70-->0.30<!--/--> at 70. A war takes <!--=rates.health.life.war:-2-->0.67<!--/--> a year from a country of 10 million, and <!--=rates.health.life.after:2-->0.03<!--/--> a year comes back in the five years after it. What a war takes and gives back is fitted on single years. The first two numbers are fitted by **landing**: the rule is stepped through the 20 years before the start, and must end as close as it can to where countries stood. On single years a country whose lives shorten, as in southern Africa under HIV, looks as if it gained little because it stands low. Where births settle, and carbon, are fitted by landing too. The miss is counted by its size and not its square, so that the few countries struck by HIV or by the end of the Soviet Union do not set the rule for all. No line that would carry countries further apart is followed: for child deaths the slope has that sign in every window up to 2010, so they keep the typical pace.

**How fast the world gains is told by people, which countries gain faster by countries.** The slope is fitted with each country counted once. The level is the one with which the average person, and not the middle country, gained what he did over the 20 years before the start. Before each of the seven starts the average person’s lives had gained 0.01 to 0.08 years a year more than the rule of the middle country says. Added on, that takes the miss of the world’s next 20 years from 0.045 to 0.031 a year, and for child deaths from 0.78 to 0.65 points a year. For single countries the typical miss hardly moves.

**Half of each year’s change is that of the countries that stood where it stands.** Forecasts put together miss by less than their parts, and equal weights are hard to beat ([Clemen 1989](https://scholars.duke.edu/publication/765653), [Wang and others 2022](https://arxiv.org/abs/2205.04216)). So for life expectancy and births the change expected in a year is half that of the rules of this section and half that of a simple rule. War, famine, epidemics, medicine, AI and all luck come on top, whole. The simple rule is the one of four that came closest before the start (`fit_simple`): “still” (nothing changes), “trend” (its last ten years go on), “pace” (every country at the typical pace) and “peers” (the pace of the countries that stood at its level). Every span of 10, 15 and 20 years that ended by the start is forecast with each, read off the years before that span. For both it is “peers” at every start: a straight line from the level of a country to its yearly change. <!--=simple.best-->Known at the start of 2025 its typical miss is 2.65 years of life and 0.59 births, that of the next best rule 2.96 and 0.67.<!--/--> <!--=simple.spans-->Taken apart, the spans agree in 45 of 48 cases. The others: births over 15 years, known in 1980 (nothing changes); births over 20 years, known in 1980 (nothing changes); and births over 20 years, known in 1985 (nothing changes).<!--/--> For 2025 the yearly change is <!--=simple.lines-->1.35 − 0.0150 · life expectancy, and 0.016 − 0.0161 · births<!--/-->. With both halves, life expectancy gains <!--=simple.life-->0.30 at 70, 0.14 at 80 and 0.11 at 85<!--/--> a year.

- **Its level for life expectancy is told by people and with wars taken out**, as the engine’s own is. On the spans before a start this comes closer to single countries (2.54 years against 2.65 on all spans). For births it does worse at every start, so there the line stays as it is.
- **After <!--=code.simpleFades.1-->45<!--/--> years its part fades**, because no start has tested it for longer. It is gone after <!--=code.simpleFades.0-->90<!--/--> (judged). The line of today ends at <!--=simple.rest-->90 years and 1.0 births<!--/--> for all, which nobody has seen happen.
- **What it is worth** (`halves.ts`, 120 runs from each start without it; the rule was chosen after the scores of all starts were seen). With it births come closer from every start, by up to 0.06, and closer than the simple rule itself. For life expectancy the gain is lost in the noise: a typical miss of 2.45 years on average against 2.46. For life expectancy the weight was also drawn for each century, from none to all: neither the scores nor the range of 2100 moved, so it stays at half.
- **Child deaths, carbon and democracy take no such half.** The rule that had been best before a start helps them afterwards from one start of seven for child deaths, one for carbon and three for democracy.

**Nobody leaves the healthiest of the same income behind.** Life expectancy and child deaths are held to a line by income and by year that 99 country-years in 100 stayed behind from 1960 to the start (`income_health.py`, `edges.json`). Each start draws its own. Later years passed the line for length of life in 19% of cases from 1980, 9% from 1985, 2 to 3% from 1990 and 1995 and about 1% since, where 1% is due. The line for child deaths was passed in under 1% from every start.
The record says less of how the line goes on. From $<!--=code.rises.1-->8,000<!--/--> a person it rose after every start as it had before. Under $<!--=code.rises.0-->3,000<!--/--> a rise that halves every <!--=code.rises.2-->20<!--/--> years came closest, by little, and is taken. <!--=edge.example-->At $2,000 a person it stands at 73 years and 18 child deaths per 1,000 in 2023, and at 76 years and 11 child deaths per 1,000 in 2100.<!--/--> The nearer a poor country comes, the slower it gains on the line (judged). One whose income falls away under its health comes back <!--=code.healthiest:%-->20%<!--/--> of the distance a year, the pace on record for child deaths, so it stands above the line for some years. <!--=health.over-->Of the countries under $3,000 in 2100, 3% live over a year longer than the line, most of them after a fall in income.<!--/-->
Below that line health follows income hardly at all: from 1960 to 2018 health that ran ahead of income fell back towards it by 0.6% of the distance a year (standard error 0.3), and from 1980 on not measurably. In DR Congo life expectancy rose from 41 to 62 years between 1960 and 2023 while income per person fell by 59%.
**Lives grow steadier as they lengthen.** Above <!--=code.steadier.1-->75<!--/--> years the luck of the country and of the world shrinks by <!--=code.steadier.0:%-->10%<!--/--> for each year of life expectancy, as the spread of ten-year gains does on the panel. A country’s own slow part shrinks by <!--=fade.year-->6%<!--/--> for each year (fitted). The years 2020 to 2024 count at their average, so that COVID-19 and the recovery from it are not taken for noise.

**A country’s own pace** of births and of carbon starts from its last ten years, times the share that lasted in the past: ten years against the ten to twenty that followed, over all years since 1950 before the start. For 2025 that share is <!--=rates.health.births.slow.kept:2-->1.00<!--/--> for births, <!--=rates.health.carbon.slow.kept:2-->0.49<!--/--> for carbon and <!--=rates.growth.slow.kept:2-->0.50<!--/--> for growth, before the fade of each decade. In health a country’s own pace starts at zero. A third to a half of such a pace had lasted for another ten years at each start, but in the engine it makes life expectancy worse from every start.
**The pace of the whole world strays too.** What all countries share of the pace of child deaths, births, life expectancy and carbon is split in two, over all years before the start. How far its averages of ten years lie apart is a slow part with the memory of an area’s; how it moves within ten years is a yearly wave. For 2025 the slow part has a spread of <!--=shared.life-->0.09<!--/--> years a year for life expectancy, and of <!--=shared.rest-->0.4 points a year for child deaths, 0.7 for births and 0.8 for carbon<!--/-->. At the start each of these waves, and that of democracy, begins with a draw as wide as the record’s decades strayed.

**Births.** Above <!--=code.near.0-->2.1<!--/--> children per woman they fall by a fitted rule. Below it they move towards the country’s own settling point (half of each year’s change, as above), <!--=code.near.1:%-->4.5%<!--/--> of the way each year:

<!--=formula.births-->

    1.35 + 0.22 z(century) + 0.40 z(country) + 0.25 · (today’s births, 2.1 at most, − 1.6)      held between 0.7 and 2.05

<!--/-->

This line decides most of the world’s population in 2100. The rule is stepped through 20 years, and the point is the one that lands countries where they stood. It is read on the windows that end 0, 5, 10, 15 and 20 years before a start: their average, <!--=settle.middle-->1.35<!--/--> for 2025, is the point, and their spread, <!--=settle.century-->0.22<!--/-->, that of the century. What the countries under two children miss their point by, less their yearly luck, is the spread of the countries, <!--=settle.country-->0.40<!--/-->. The point is <!--=settle.starts-->1.81 from 1980, 1.64 from 1990, 1.41 from 2000 and 1.35 from 2025<!--/-->.
It stands under the United Nations’ level, <!--=others.births-2100.value-->1.8<!--/--> births for each woman in 2100. The other large forecast stands lower: 1.59 in 2100, 1.25 to 1.96 in 95% of its draws ([Global Burden of Disease study, 2024](https://doi.org/10.1016/S0140-6736(24)00550-6)). Judged are the 0.25, and the pace of <!--=code.near.1:%-->4.5%<!--/--> a year, which lies within the 3 to 6% a year of the countries under 2.1 since 1990.
Above <!--=code.near.0-->2.1<!--/--> births seldom rise, so what would raise them counts for <!--=code.seldom.0-->0.25<!--/--> (judged on the record since 1960). Twenty-five years on, as a change in logarithms:

<!--=table.births-->

| Births at the start |  | One in ten below | Middle | One in ten above | One in a hundred above |
|---|---|---|---|---|---|
| More than 4 | Record, starts since 1985 | −0.76 | −0.39 | −0.16 | 0.00 |
|  | Engine, from 2025 | −0.59 | −0.36 | −0.15 | −0.01 |
| 2.5 to 4 | Record, starts since 1960 | −0.70 | −0.46 | −0.20 | 0.06 |
|  | Engine, from 2025 | −0.52 | −0.32 | −0.12 | 0.02 |

<!--/-->

**Clean air.** The share of people with clean air goes some of the way to all of them each year: <!--=air.examples-->0.32%, 1.02% and 1.73%<!--/--> of what is missing at an income of $3,000, $8,100 and $22,000. That share is the part of a people under 35 micrograms of fine particles, worked out from the country’s average alone: around it the air people breathe is spread by 0.3 in logarithms, which fits the counts of 1990 to 2017 best. The pace is fitted on ten-year spans of the averages (`fit_air`). Extra clean power adds <!--=code.cleanAir.0-->0.35<!--/--> of itself (judged). Starts before 2000 have no such pace.

**Carbon dioxide** per person moves by <!--=carbon.rule-->+ 0.21% a year − 1.20% · ln(tonnes a person) + 0.66 · growth of income<!--/-->. What growth adds is fitted on single years, the rest by landing. Income itself has no part in it: read off the difference between rich and poor, it sends carbon further above the record from every start since 1990. The four largest emitters start on the pace of their last three years, for each person: China, India, the United States and the European Union, whose members all start on its pace (`carbon-pace-CHN` and the like). That pace fades as other countries’ own paces do. From 2025 on these rules only share the world’s carbon out between countries; the account of energy below sets the total. One term is added by judgment:

<!--=formula.clean-->

    − 2.7% a year · pace · 1 / (1 + exp(−(year − middle year) / 7))

<!--/-->

Clean power speeds up around <!--=code.clean.3:y-->2043<!--/-->, give or take <!--=code.clean.4-->6<!--/--> years, drawn once for each century (judged). China is <!--=code.clean.5-->8<!--/--> years ahead (judged): it built more than 60% of the world’s new renewable power in 2025 ([IEA](https://www.iea.org/reports/renewables-2026/renewable-electricity)). **The size of this speed-up was chosen so that the middle future lands near the IEA’s stated policies** (<!--=others.warming-stated.value:1-->2.5<!--/--> °C). The engine’s warming is therefore no independent forecast. New clean technologies add <!--=code.clean.2-->0.4<!--/--> of their effect to it when they come. What clean power moves, all judged:

- a country’s carbon, by <!--=code.cleanCut.0-->0.75<!--/--> + <!--=code.cleanCut.1-->0.15<!--/--> · (ln income − 9) of it, between <!--=code.cleanCut.2-->0.5<!--/--> and <!--=code.cleanCut.3-->1.15<!--/-->: rich countries turn first;
- its clean share of power, and the share of energy that goes through power stations.

**The trend of clean power** is drawn once for the century, in log-odds a year: <!--=energy.power.cleanTrend-->0.053<!--/--> in the middle, with a spread of <!--=energy.power.cleanSpread:3-->0.019<!--/-->. The middle is judged. It lies between the IEA’s two scenarios to 2050, which need 0.044 and 0.061 with the extra clean power taken out. Past starts expect half the pace of their last ten years to go on; the spread is the root mean square of what the seven missed by. <!--=clean.range-->In 2050 the clean share is 74% in the middle future, and 63 to 83% in eight of ten.<!--/-->

**One account of energy** gives the world’s energy, oil and carbon, so that they cannot contradict each other (`energy.ts`). Every quantity is counted against 2025:

<!--=formula.energy-->

    demand        the sum of what the countries ask for
    power         demand · wired / 0.41      wired: the share of demand that power stations meet, 41% in 2025
    fuels         demand · (1 − wired) / 0.59      oil goes with them
    burned        power · fossil share of power / its share of 2025
    energy        0.594 · fuels + 0.282 · burned + 0.124 + 0.247 · (power · clean share − clean share of 2025)
    carbon        0.59 · fuels + 0.41 · burned · (1 − 0.42 · part of the way to all clean)

<!--/-->

Demand counts a clean kilowatt-hour as the fuel that would have made it, as the record does. The energy supplied counts it as little more than itself, so a world that turns to clean power uses less energy for the same needs. The numbers for 2025 are those of the World Energy Outlook 2026. The share of demand that power stations meet rises by <!--=energy.power.wiredTrend:3-->0.016<!--/--> a year in log-odds, the pace of the years before the start, plus <!--=code.wired-->0.34<!--/--> times what clean power gains beyond its usual pace, which is what sets the IEA’s two scenarios apart. Coal closes before gas (judged).
Fed with the demand and the power of the IEA’s current and stated policies in 2050, the account gives back their energy and their carbon within 4% (a test). Power and heat plants give <!--=published.power-share-of-carbon.value:%-->41%<!--/--> of the carbon from energy and industry (`power-share-of-carbon`). Oil goes with the fuels burned outside power stations.

**Ships and aircraft** between countries give off <!--=code.ships.3-->1.24<!--/--> billion tonnes in 2025 (Global Carbon Budget). They follow the same fuels and count in the world’s carbon only.

**In past starts** the same account sets the world’s carbon, with the shares and trends of its own years, read off the record (`energy.json`). In 2025, in the middle and in eight runs of ten:

<!--=table.energies-->

| From | Energy, EJ | Oil, EJ | Clean share of power | Carbon, billion tonnes | Warming, °C |
|---|---|---|---|---|---|
| 1980 | 652 (466–895) | 148 (100–222) | 51% (25–77) | 32.1 (17.9–51.8) | 1.22 (0.87–1.62) |
| 1985 | 695 (542–887) | 171 (121–238) | 50% (31–72) | 36.7 (23.1–53.0) | 1.27 (0.95–1.65) |
| 1990 | 605 (497–726) | 177 (144–219) | 42% (33–53) | 35.9 (28.2–45.5) | 1.30 (1.02–1.61) |
| 1995 | 610 (475–759) | 191 (147–242) | 37% (30–46) | 38.0 (28.8–48.6) | 1.30 (1.05–1.59) |
| 2000 | **531 (438–633)** | 175 (141–213) | 34% (26–44) | 33.1 (26.5–40.7) | 1.26 (1.06–1.49) |
| 2005 | 629 (549–714) | 211 (179–245) | **30% (22–39)** | 40.2 (33.9–46.6) | 1.33 (1.14–1.54) |
| 2010 | 614 (553–676) | 193 (172–216) | **30% (25–37)** | 39.5 (35.0–44.4) | 1.34 (1.19–1.49) |
| What came | 636 | 199 | 43% | 37.7 | 1.37 |

<!--/-->

The clean share had fallen for ten years when the starts of 2005 and 2010 began, so they did not see it rise.

**Carbon does not fall at any speed.** Carbon for each unit of energy never falls faster than in Sweden, the quickest rich country: by <!--=code.quickest.1:%-->5.6%<!--/--> a year over <!--=code.quickest.0-->10<!--/--> years, and <!--=code.quickest.3:%-->3.5%<!--/--> over <!--=code.quickest.2-->20<!--/-->. In the first years of a run the bound counts the years there have been. Once <!--=code.quickest.4:%-->80%<!--/--> of power is clean the most allowed rises, up to twice as much when all of it is (judged). When it would fall faster, every country’s carbon goes up in proportion. <!--=floor.futures-->This floor binds in 0% of futures, and in 0.0% of all years.<!--/-->

**Warming** is <!--=published.warming-today.value-->1.37<!--/--> °C in 2025 (`warming-today`), plus all carbon since times the drawn warming for each tonne, plus the other gases (`climate.ts`). Land use adds <!--=code.land.0-->4<!--/--> billion tonnes in 2026. Over <!--=code.land.1-->60<!--/--> years it goes to the balance drawn for the century: <!--=code.land.3-->0.4<!--/--> in the middle, <!--=code.land.2-->−5<!--/--> in one century in ten, where forests are planted and burned plants have their carbon buried, <!--=code.land.4-->1.4<!--/--> in another. The low is set so that about one century in twenty reaches net zero by 2100, as in the [projections of Resources for the Future](https://pmc.ncbi.nlm.nih.gov/articles/PMC11411062/). <!--=zero.sentence-->In these futures 4.0% do.<!--/-->

**The other gases** (methane, nitrous oxide, and the haze that hides warming) follow carbon: <!--=published.warming-other-gases.value-->0.1<!--/--> °C for each 1,000 billion tonnes emitted from 2026 on, <!--=published.warming-other-gases-most.value-->0.3<!--/--> °C at most (`warming-other-gases`, `warming-other-gases-most`). The century’s draw adds more than <!--=gases.luck-->0.09<!--/--> °C in one century in ten and takes away as much in another one, over <!--=code.luck.0-->40<!--/--> years. Both numbers are worked out here. Fed with the [carbon of the IPCC’s scenarios](https://doi.org/10.5281/zenodo.4589756), the equation must give back the IPCC’s best estimates for 2081 to 2100 ([AR6, Table SPM.1](https://www.energy.gov/sites/default/files/2023-05/Attachment%20FF%20-%20IPCC%2C%20AR6%20Physical%20Science%20Summary%20for%20Policymakers.pdf)):

<!--=table.ipcc-->

| Scenario | Carbon from 2026 to 2100, billion tonnes | Engine | IPCC |
|---|---|---|---|
| SSP1-2.6 | 766 | 1.83 °C | 1.8 °C |
| SSP2-4.5 | 2,527 | 2.69 °C | 2.7 °C |
| SSP3-7.0 | 5,041 | 3.60 °C | 3.6 °C |
| SSP1-1.9, not used to set them | 44 | 1.46 °C | 1.4 °C |
| SSP5-8.5, not used to set them | 7,503 | 4.50 °C | 4.4 °C |

<!--/-->

**People** live in single years of age. Each year has births by the age of mothers, deaths by age from the life expectancy (United Nations life tables, 2024 to 2100), and birthdays. Under five, the country’s own child deaths decide. People who live by the table die as the table says (a test). Births are those of the people who live through the year, by each country’s own share of women and ages of mothers. The share of women nears <!--=code.women.0:%-->48.8%<!--/-->, the United Nations’ level for the long run, by 1/<!--=code.women.1-->40<!--/--> of the distance a year (judged), except in the Gulf.
What a country counted in the year of the start is kept: births and deaths above or below what the tables give its people, <!--=code.recorded.0:%-->10%<!--/--> and <!--=code.recorded.1:%-->25%<!--/--> at most (judged). Of that difference <!--=code.recorded.2-->0.896<!--/--> is left each year, a third after ten years, as in the middle of the record. 

**Who dies in a famine, an epidemic or a disaster.** Hunger kills a child under five <!--=code.tender.0-->4.4<!--/--> times as often as anyone else: 133,000 of the 258,000 dead in Somalia from 2010 to 2012 were that young ([United Nations](https://news.un.org/en/story/2013/05/438682)). An epidemic as large as COVID-19 takes no child under five, and the others in step with their usual risk. All other dead are taken from every age alike. The child deaths of the year hold all of these but those of battle.

**Moves.** Each country returns to the pace that goes with its income and size, and <!--=rates.moves.carry:%0-->51%<!--/--> of its distance from it is left after ten years:

<!--=formula.moves-->

    size · (3.9 + 5.5 · ln(income / income of the richest fifth, −0.9 at least))  people per 1,000 a year      size = (people / 10 million)^−0.1, between 0.35 and 1.6

<!--/-->

The richest fifth is that of the world’s people, at the average of their countries. The rule is fitted on 2005 to 2024, each country by its people, without the years of civil war and without the Gulf. From all seven starts it beats a pace that fades to zero, for single countries and by people.

- **Each country strays as far as it has strayed.** The size of a country’s luck is read off how far its decades since 1950 lay from the rule above and drawn towards the size that goes with its people: <!--=moves.own-->China 0.34, India 0.42, Brazil 0.31, Indonesia 0.48, Nigeria 0.74, Mexico 1.17, Bangladesh 1.29, United States 0.47, Canada 1.00 and Australia 1.11<!--/--> times the usual. A lasting level for each country, as in [Azose, Ševčíková and Raftery 2016](https://doi.org/10.1073/pnas.1606119113), does no better on this record: of the distance of one decade 0.51 is left after ten years, 0.16 after thirty and 0.12 after forty. Nor does the income of the countries next door.
- **As many arrive as leave.** Both sides give way by the same factor, once those who flee and those who go home are counted. All who leave go into one pool with the ages they have, and those who arrive are taken from it (a test counts the people of the world at every age before and after). Fewer leave as fewer are aged <!--=code.young.0-->15<!--/--> to 39, in step with their share at the start. Else a country could lose its young until only the old are left ([Welch, Ševčíková and Raftery 2024](https://arxiv.org/abs/2403.05566)).
- **Ages** follow the schedule of Rogers and Castro that the United Nations uses ([Technical Paper 2023](https://www.un.org/development/desa/pd/sites/www.un.org.development.desa.pd/files/undesa_pd_2023_tp_net_migration.pdf), table 1, “Western Standard”). No age loses more than <!--=code.mostLeave.0:%-->5%<!--/--> of its people in a year, or 40% in ten: of those aged 15 to 24 no country at peace has lost over 43% in ten years since 1950, the dead included. Those who arrive have the ages of those who left.
- **Coming and going.** Where more arrive than leave, <!--=code.come.0:%-->1.6%<!--/--> of the people also arrive and leave each year, those who leave two years older. They come from the countries that more people leave, and go back there. The share is read off the ages in the United Nations’ projection.
- **The Gulf.** In the six Gulf states <!--=gulf.home-->3% to 7%<!--/--> of those aged <!--=code.gulf.0-->35<!--/--> to 69 go home each year, a share of its own for each (`workers.py`), and as many aged <!--=code.gulf.2-->20<!--/--> to 34 come. They go to and come from the <!--=gulf.origins-->18<!--/--> countries their foreigners are counted from (`workers.json`, United Nations 2024). No origin loses more than half of an age. The shares are read off the United Nations’ projection to 2060; the past starts use them too, though nobody knew them then. For working age in the growth rule the six take the average of the other countries.
- **Flight.** A war sends out <!--=published.refugees-per-war-death.value-->18<!--/--> people for each battle death (`refugees-per-war-death`), <!--=published.refugees-to-neighbours.value:%-->65%<!--/--> of them next door (`refugees-to-neighbours`), with the ages of the country they leave. Neighbours take them in by the square root of their own people, <!--=code.flee.2:%-->6%<!--/--> of them a year at most; those who find no room go further. In peace <!--=code.home.0:%-->5%<!--/--> go home each year, and no country sends back more than it took in. Smaller conflicts send nobody. Those already abroad in 2025 are not counted.

**What arrivals change in the country that takes them in** (`hosts.ts`, numbers in `hosts.json`, worked out by `hosts.py` from [origins-work.md](origins-work.md) and [origins-crime.md](origins-crime.md)). A century draws one place in all ranges of output and one in those of homicides.

<!--=table.hosts-->

| For each 1% of the people who arrive | Output a person after 5 years, % | After 20 years, % | Homicides, % |
|---|---|---|---|
| Fled a war | −0.68 (−0.69 to −0.67) | −0.44 (−0.56 to −0.35) | +1.0 (0 to +2.8) |
| From a poor country at peace | −0.44 (−0.49 to −0.40) | −0.31 (−0.35 to −0.26) | +0.5 (0 to +2.8) |
| From a rich country | −0.25 (−0.31 to −0.20) | +0.08 (+0.06 to +0.11) | 0 |

<!--/-->

- **Output.** Fewer of those who arrive work, and those who do earn less, so output a person falls at first, stays there for five years, and wins back a part of the loss by the twentieth year. That is the average, and not what a resident earns. The pay and employment of four Nordic countries stand for every host (judged). The figures leave out that those who arrive are more often of working age, because the engine counts their ages itself. <!--=hosts.twin-->A Germany that takes in 5% of its people from Syria in one year has 3.0% less income a person than its twin after five years and 0.8% less after 20, and 0.6 and 0.4 fewer people in 100 feel safe. Their ages alone, which the engine counts by itself, add 0.2% and 1.0%.<!--/-->
- **What the growth rule holds already.** It was fitted on years in which people moved. So only arrivals above or below those that go with a country’s income and size count for income, and to 2031, where the Fund’s forecast holds the others, only those who flee. In the Gulf nothing counts: workers come for a job and go home.
- **Homicides.** With age and sex taken off, people are suspected, charged or convicted of violence <!--=hosts.violence-->1.7 to 2.2 times as often as residents for people from countries at war, 1.3 to 1.7 times for people from poor countries at peace and 1.0 to 1.1 times for people from rich ones<!--/--> (Norway and Finland, the two that publish it for many origins). The middle is the average excess of the two. The highest is that of all born abroad in Sweden for killings, <!--=hosts.killings-->3.8<!--/--> times. The lowest is no effect, because the record of whole countries cannot tell it from none: <!--=hosts.across-->for each 1% who arrived since 1995, homicides moved by +5.7% (−0.7% to +11.3%) across 36 rich countries, and by +3.8% (−3.3% to +9.6%) across the 22 that were rich then<!--/-->. More homicides lower the share who feel safe, by the slope of section 1. This does not fade: the sources do not show that it does.
- **Beside the record.** <!--=hosts.check-->Sweden took in 9.1% of its people from such countries from 1995 to 2024. The rule adds 8% to its homicides (0 to 26). They rose by 4%, and in the middle rich country they fell by 46%. Germany took in 4.0% of its people from such countries from 2015 to 2024. The rule adds 4% to its homicides (0 to 11). They fell by 7%, and in the middle rich country they fell by 15%.<!--/--> So the rule explains a small part of what set Sweden apart.
- **Not in.** Riots and disorder, because nobody measures them. Public finances: in Denmark 1% more people from countries at war change them by <!--=hosts.finances-->−0.25<!--/-->% of GDP a year, but debt moves nothing in the engine.

In <!--=arrivals.futures-->197<!--/--> futures, each run with these effects and without them, the middle and eight in ten:

<!--=table.arrivals-->

| To 2050 | People who arrive, % of the people | What they take off output a person, before their ages, % | Income a person against no effect, % | People who feel safe, in 100 |
|---|---|---|---|---|
| Sweden | 9.1 (2.8 to 18.5) | −3.5 (−6.8 to −1.0) | +0.6 (−1.8 to +2.4) | −0.4 (−2.3 to 0.0) |
| Germany | 6.9 (2.4 to 15.3) | −2.5 (−5.6 to −0.9) | +0.3 (−1.9 to +2.0) | −0.4 (−1.9 to 0.0) |
| France | 5.0 (0.8 to 12.0) | −1.8 (−4.5 to −0.3) | +0.7 (−1.6 to +2.0) | −0.2 (−1.7 to +0.1) |
| Türkiye | 3.4 (0.7 to 9.6) | −1.4 (−4.0 to −0.3) | +0.4 (−1.7 to +1.6) | −0.1 (−1.3 to 0.0) |
| Poland | 4.1 (1.2 to 7.5) | −1.5 (−2.8 to −0.4) | +0.7 (−0.5 to +1.9) | −0.2 (−1.1 to 0.0) |
| World | – | – | +0.1 (−0.2 to +0.3) | – |

<!--/-->

### What a crisis leaves behind, and the three assumptions

Until 26 December 2026 a war, a coup or a slump cost a country little after its year, and nothing led from one to the next. The record says otherwise ([tests.md](tests.md), tests 1 to 7). These rules act from 2025 on and in past starts, unless said.

- **Scars.** A new conflict goes on to take <!--=code.wounds.0:%-->8%<!--/--> of income and a coup <!--=code.wounds.1:%-->3.5%<!--/-->, spread over about ten years. Large countries lose less, as most conflicts there are far from most people. The averages fitted on the record already hold these costs, so a country gets back what one of its income and size usually loses (`healing.ts`): <!--=code.usualScar.0:%2-->0.03%<!--/--> a year at the frontier, and <!--=code.usualScar.1:%2-->0.12%<!--/--> more for each step of e below it.
- **Slumps heal late.** Ten years after a fall of output a country stands as far behind the others as it ever will: <!--=healing.record-->27% on the record, then 21% after twenty years and 24% after thirty<!--/-->. So a tenth of the fitted pull back to its best year counts for the first ten years, and the whole of it after. The futures give <!--=healing.futures-->23%, 25% and 26%<!--/--> (`healing.ts`).
- **One crisis brings another.** For three years after a conflict a coup is likelier, and after a fall of output both are. This moves crises towards countries already in trouble. It adds none to the total of the world, which stays that of the record, unless crises are assumed to spread.
- **Catching up stops and starts.** Poor countries gained on rich ones from the 1980s to about 2013, and not before nor since. To 2031 the pull is off and the Fund’s forecasts hold. Then it comes and goes, off for about twenty-five years and on for about thirty-three on average. While it is off, a poor country does not get the growth that published projections add for it.
- **Debt.** A state that owes much can fail, and a rich one less easily than a poor one ([debt.md](debt.md)).
- **Industry in Europe.** Dear energy and Chinese exports take growth from the countries whose factories face China most, until 2045 (`industry.json`). The share exposed is published for Germany, Italy and France, and set at half for the others. What it costs is judged: <!--=industry.cost.mild-->0.1<!--/-->, <!--=industry.cost.severe-->0.4<!--/--> or <!--=industry.cost.extreme-->0.8<!--/--> points a year times that share.
- **Russia and its neighbours in NATO.** The country files give each pair a chance to fight. For Estonia, Latvia, Lithuania, Poland, Finland and Norway it is raised threefold in 2026, on the warnings of their services, and what is added halves every five years (judged).
- **Great floods, storms and droughts** come more often as the world warms, by the count of the Intergovernmental Panel on Climate Change for a rain and a drought of one year in ten ([figure SPM.6](https://www.ipcc.ch/report/ar6/wg1/figures/summary-for-policymakers/figure-spm-6/)). How many they kill falls as countries grow rich.

What differs between the three:

| | Societies adapt | They adapt badly | Crises set each other off |
|---|---|---|---|
| Output lost for each degree | <!--=code.harms.0:y-->2.2<!--/--> to <!--=code.harms.2:y-->3.5<!--/-->% | <!--=code.harms.3:y-->12<!--/--> to <!--=code.harms.5:y-->20<!--/-->%, half as much again above 2 °C | <!--=code.harms.6:y-->20<!--/--> to <!--=code.harms.8:y-->30<!--/-->%, half as much again above 2 °C |
| Where it comes from | [Nath, Ramey and Klenow 2024](https://www.nber.org/papers/w32761) | [Bilal and Känzig](https://www.nber.org/papers/w32450) | judged, beyond any estimate |
| World total of conflicts and coups | that of the record | follows by half how far the share of people in a crisis is above the usual one, <!--=code.usualStress.0:%0-->16%<!--/--> | follows it in full |
| A failed state | brings no other | brings others by half | brings others in full |
| Riches gained after 2025 shield from floods and storms | in full | by half | not at all |
| Income under which people cannot escape great heat | $10,000 | $25,000 | nobody can |

**The five levels** (`levels.ts`) are those of [tests.md](tests.md). The dead are those of ten years in a row from wars, hunger, epidemics, disasters and AI, as a share of the people alive before. The dead and those who lost their living conditions are never added: a future takes the worse of the two levels. Deaths from heat are not counted, only the people who live in it. Lost living conditions are counted on two groups: people pushed under $10 a day for ten years beyond the fewest their country ever had, and people in a heat that few have ever lived in ([Xu and others 2020](https://www.pnas.org/doi/10.1073/pnas.1910114117)) whose country is too poor to shelter them. Held against the record since 1960 the rule never leaves level 2: its worst year is 2002, after the collapse of the Soviet Union and the slumps of Africa.

## 12. Stories, dates and the record (block 12)

**Stories** come from the country files. Each has years, a chance and conditions the engine knows, such as peace, a slump, warming past 2 °C or strong AI. They change nothing in the numbers, with three exceptions: a story that disarms, dissolves or sends home a group (`quits`) ends what that group does; a story that moves a place from one state to another, such as a vote for Irish unity, closes that quarrel for good (`settles`); and the story that makes Lake Kivu safe ends that danger (`before` in `hazards.json`).

- What can happen only once has one name wherever it is written (`once`). A story can wait for another (`after`) or be ruled out by one (`before`). What comes round on a calendar keeps its years (`cycle`), and a prize has one winner a year (`prize`). A story about a count, such as “fewer than 100 million people”, is told when the run’s own count gets there (`levels`).
- **A cause is named only where it is one.** The causes under an event are earlier events that moved its chance in the engine: a coup names a slump or fighting under way, a war names the last fight of the same two states. For stories, each condition accepts the kinds of event that can bring it about, for a judged number of years: a war for 40, a slump for 2, a coup for 3. A story about nature names warming or a technology and never a decision, a war or a people. Most stories name none. A slump names a disaster only if it cost a hundredth of the country’s output.
- **Dates**: <!--=count.law-->56<!--/--> set by law, <!--=count.plans-->39<!--/--> plans, <!--=count.sky-->25<!--/--> events in the sky. A goal or a building site is late in <!--=code.plans.0:%-->20%<!--/--> of cases. Any date but the sky’s can be stopped by war or a coup (judged).

**Life score.** Six parts of each country are recorded every year. The score is their geometric mean, each part held at <!--=code.score.0-->0.1<!--/--> or more, so that no strong part makes up for a terrible one. [The checks it was chosen by](life-score.md) were written before the formula.

| Share | How |
|---|---|
| Health | The chance of a newborn living to 70 at that year’s death rates, from life expectancy (fitted on the life tables) |
| Comfort | People above <!--=code.comfort.0:$-->$20<!--/--> a day |
| Safety | Feeling safe at night, up <!--=code.safe.0-->0.0586<!--/--> points for each 1% of growth. Those killed in battle in a year, inside the country or against another state, take up to <!--=code.fear.0:%-->45%<!--/--> of it, all of that where they are one in 10,000 people. A war between states on its own soil leaves <!--=code.fear.2-->0.65<!--/--> of the rest once it costs over <!--=code.fear.3:%-->1%<!--/--> of its output. When the fighting ends, 1/<!--=code.fear.4-->7<!--/--> of the fear goes each year (judged) |
| Surroundings | People with clean air, times those living where the year averages under <!--=code.hot.0-->29<!--/--> °C |
| Law | V-Dem’s rule of law index. It moves with liberal democracy, by <!--=rights.law-->0.774<!--/--> of its change: the slope of <!--=rights.decades-->849<!--/--> country-decades since 1975 |
| Liberties | The average of V-Dem’s indices of women’s civil liberties, freedom from forced labour included, and of everyone’s. It moves by <!--=rights.liberty-->0.86<!--/--> of the change in democracy |

- **Where nobody asked.** In <!--=rights.unasked-->35<!--/--> countries neither a survey nor a count of murders of the last ten years says how safe people are. Their score leaves safety out. War weighs on every score: it is multiplied by the square root of what the war leaves of safety (judged).
- **What a survey is worth.** <!--=safe.asked-->55<!--/--> countries have a survey of who feels safe walking alone at night (United Nations, indicator 16.1.4). In Russia 92% said so in 2024, in a year of war and with more murders for each person than in the United States. Where people cannot speak freely their answer counts for less: in full from a liberal democracy score of <!--=code.free-->0.2<!--/-->, and in step with the score under it. What murders say makes up the rest (judged). <!--=safe.sentence-->Russia starts at 39% and 38 points of 100, the United States at 60% and 83 points of 100, North Korea at 87% and 23 points of 100 and China at 87% and 46 points of 100.<!--/-->
- **Extreme heat** comes from the average of a whole country, plus a spread of 1 °C. It misses the hot plains of India. It is set so that the people of today would have about 5% above <!--=code.hot.0-->29<!--/--> °C at 1.5 °C of warming and 20% at 2.7 °C, as [Lenton and others 2023](https://doi.org/10.1038/s41893-023-01132-6) find.
- **Endings** are cut from the score: more than <!--=code.endings.2:%-->20%<!--/--> of people in countries graded Harsh, under <!--=code.endings.4-->0.35<!--/-->, is “uneven”, a score over <!--=code.endings.3-->0.65<!--/--> is “abundance”, one below today’s is “decline” (judged).

## 13. The test on seven past starts (`replay.ts`, `tune.ts`)

**What is run.** The engine starts from each of 1980, 1985, 1990, 1995, 2000, 2005 and 2010, 1,000 times, with every rule fitted on the years before. A start in the past has no country file, no forecast of the Fund, no technologies, hazards, trade or AI. Its warming is typed: <!--=code.past.1-->0.45<!--/--> °C in 1980, <!--=code.past.2-->0.65<!--/--> in 1990, <!--=code.past.3-->0.8<!--/--> in 2000, <!--=code.past.4-->1<!--/--> in 2010, and a straight line between them.

**The choice made blind** (`nested.ts`). The versions below were compared on all seven starts, so the engine in use was chosen after the scores were seen. Here each start chooses again. It takes the version whose typical miss, over that of the best simple forecast, was smallest from the starts at least ten years earlier, all stopped in its own first year. That choice is scored only on what came after. The first two starts have no older one to choose by. <!--=past.blind-->Chosen blind, each start takes the one of twelve versions of the engine that did best from starts at least ten years older. From five starts it then came closer than the best simple forecast in 17 of 35 comparisons, was level in 4 and further off in 14. Its miss was 6% smaller on average. The version in use was picked after the scores were seen. On the same 35 it is closer in 16, level in 2 and further off in 17.<!--/-->

<!--=table.blind-->

| Start | Chosen by | Version | Chosen blind: closer | level | further off | In use: closer | level | further off |
|---|---|---|---|---|---|---|---|---|
| 1990 | 1980 | 9 | 4 | 1 | 2 | 3 | 0 | 4 |
| 1995 | 1980 and 1985 | 9 | 4 | 0 | 3 | 3 | 0 | 4 |
| 2000 | 1980, 1985 and 1990 | 9 | 3 | 1 | 3 | 3 | 0 | 4 |
| 2005 | 1980, 1985, 1990 and 1995 | 10 | 3 | 1 | 3 | 4 | 0 | 3 |
| 2010 | 1980, 1985, 1990, 1995 and 2000 | 10 | 3 | 1 | 3 | 3 | 2 | 2 |

<!--/-->

So the scores do not come from picking the version that did best on them. Two things stay open. The versions were written by people and a language model who knew how those years went. And the starts share their years, so five of them are far fewer than five separate tests. Versions 2, 3, 5, 6 and 7 are left out: no copy of them that runs from all seven starts was kept, and they differ from 4 and 8 in details. 12b is 12 with later repairs. 13 draws the pace of child deaths between two rules (section 11): <!--=versions.last-->their typical miss goes from 1.05 to 1.02 times that of the best simple forecast<!--/-->. 14, in use, lets a country hold several conflicts at once, lets a crisis between nuclear powers end without a fight and takes growth from five sources. On the past it scores like 13.


**The simple forecasts** stand against every start. “Nothing changes” keeps the last value. “The trend goes on” repeats each country’s own change of 20 years. “The typical pace” moves every country as the middle one moved. “The pace of its peers” draws a straight line through all countries, from the level of each 20 years before the start to its yearly change since, and steps every country forward along it. Three more are each made for one quantity. For people, “its people grow older”: the ages of the start are born, grow older and die as in the engine, with births, lives and child deaths at the pace of the peers, and as many come or go each year as over the ten years before. The other two get what the engine reads from outside the record about where incomes and warming go. For income, “the average since 1870”: every country grows as the world has since then. For warming, “as much carbon as at the start”: the carbon of that year goes on, and warms as the IPCC says. Clean power reads nothing from outside: half its own pace of ten years. “The typical pace” and “the pace of its peers” have a range, made of how far each country’s own 20 years lay from them, which grows with the square root of time. None reads a year after the start. Middles are compared by their typical miss, ranges by the CRPS, and the engine wins only against the best of all.

The result is the table of the first page; the scores of every start are in [replay.md](replay.md) and [fresh.md](fresh.md), the world’s totals in section 15. <!--=past.ages-->On people the engine’s typical miss is 0.68 to 0.78 times that of the forecast that knows how old they are, and 0.54 to 0.66 times that of the best of the others.<!--/--> On child deaths, carbon and democracy the engine stays behind; section 11 says why the simple rule is not taken there.

**The formula for new conflicts** (`rival.py`) is a logistic regression on income, population, years of conflict in the last 20 and democracy. <!--=formula.ways-->The formula is fitted in two ways: one year at a time, with the chance held to the end, and on whole spans as long as the test that end by the start. From 1980 and 1985 the second has nothing to learn from: the record holds no earlier span of 45 and 40 years. On every score the engine meets the better of the two.<!--/--> Both know only the years before the start, and both meet the engine with the same draws of regions. The Brier score is the average of the squared misses of the chances: 0 is perfect.

<!--=table.formula-->

| From | Conflict came in | Formula, one year at a time: expected | named | Brier | Formula, the whole span at once: expected | named | Brier | Engine: expected | named | Brier | Ahead of the better beyond luck |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1980 | 52 | 71 | 35 | 0.208 | – | – | – | 61 | 39 | 0.150 | yes |
| 1985 | 50 | 68 | 35 | 0.193 | – | – | – | 58 | 38 | 0.149 | yes |
| 1990 | 36 | 58 | 24 | 0.181 | 49 | 22 | 0.168 | 55 | 25 | 0.165 | no |
| 1995 | 43 | 71 | 29 | 0.173 | 59 | 28 | 0.151 | 61 | 29 | 0.146 | no |
| 2000 | 33 | 62 | 19 | 0.163 | 52 | 17 | 0.144 | 51 | 21 | 0.131 | no |
| 2005 | 32 | 54 | 19 | 0.130 | 46 | 18 | 0.121 | 42 | 21 | 0.105 | yes |
| 2010 | 27 | 41 | 14 | 0.112 | 33 | 15 | 0.108 | 28 | 16 | 0.090 | no |

<!--/-->

**Other versions** of the formula change the window (5, 10 and 20 years, the chance held to the end), begin the record in 1950, or let in places that were not yet states and countries already in conflict. <!--=formula.versions-->Six more versions were tried. Against the best of all versions, chosen after the fact, the engine’s chances are closer beyond luck from 1980 and 1985, closer from 2005 and 2010, which could be luck, no closer from 1990, 1995 and 2000. From 2000 the best version scores 0.130 and the engine 0.131, where 0 is perfect.<!--/-->

**A published forecast of conflict.** [Hegre and others (2013)](https://www.prio.org/publications/5152) gave every country a chance of a conflict inside it in each year. Their forecasts were scored on 2001 to 2009, made with data to 2000, and on 2010 to 2018, made in 2011 with data to 2009 ([Hegre, Nygård and Landsverk 2021](https://academic.oup.com/isq/article/65/3/660/6104425), table 1). `published.ts` puts the engine to the same question: every country in every year is one case.

<!--=table.published-->

| Who | Years | Order (AUC) | Chance over 50%: caught · false alarms | Chance over 30%: caught · false alarms |
|---|---|---|---|---|
| Hegre and others | 2001–2009 | 0.944 | 37% · 1.0% | 66% · 3.7% |
| The engine, from 2000 | 2001–2009 | 0.952 | 75% · 3.9% | 84% · 7.9% |
| Who fought in 2000, then years of conflict in the last 20 | 2001–2009 | 0.925 | 76% · 6.2% | the same |
| Hegre and others | 2010–2018 | 0.919 | 28% · 0.6% | 66% · 3.5% |
| The engine, from 2010 | 2011–2018 | 0.944 | 59% · 2.0% | 72% · 3.4% |
| Who fought in 2010, then years of conflict in the last 20 | 2011–2018 | 0.877 | 64% · 3.6% | the same |

<!--/-->

**This is no win.** Theirs was written down before 2010 to 2018 came. The engine was changed after its scores were seen, and starts a year later. The two records do not count the same countries. <!--=published.top-->Of the 30 countries each put first for 2018, a conflict went on in 22 for the engine, in 19 for the past alone, and in 26 for theirs. They count 35 countries in conflict that year, this record 30.<!--/--> The monthly forecasts of VIEWS reach three years ahead, so they are compared on 2027 to 2029 only ([next-test.md](next-test.md)).

**The United Nations’ projections of the time**, where one was found (`un-then.json`). Its figures for the start have been revised since (<!--=un.counted-->6.06 billion people in 2000, 6.17 in today’s count<!--/-->). <!--=nations.sentence-->The United Nations counted the world of 2000 a little wrong, as everyone did. So each side is scored on the change it expected, not on the level it reached. The engine came closer on people, births per woman and child deaths. The United Nations came closer on life expectancy. They expected lives to grow by 5.9 years and the engine by 4.5. They grew by 5.8. The United Nations did not know how it would go; the people who built the engine did.<!--/--> <!--=nations.more-->The same test on 171 single countries: the engine came closer on all four. Their projection of 1980 gives two of these figures, people and life expectancy. The United Nations came closer on both. Their projection of 1990 gives one of these figures, people. The engine came closer on people.<!--/-->

<!--=table.nations-->

| From 2000, 171 countries | Engine, typical miss | United Nations |
|---|---|---|
| Life expectancy, years | 2.09 | 2.47 |
| Births per woman, births | 0.39 | 0.46 |
| Child deaths, log | 0.30 | 0.37 |
| Population, log | 0.10 | 0.12 |

<!--/-->

<!--=table.then-->

| The world | From | What happened | Engine, 80% range | United Nations, moved to today’s figure for the start | As printed |
|---|---|---|---|---|---|
| People in 2023, billion | 1980 | 8.08 | 8.45 (8.03–8.87) | 8.06 | 8.04 |
|  | 1990 | 8.08 | 8.36 (8.07–8.68) | 8.38 | 8.34 |
|  | 2000 | 8.08 | 7.99 (7.70–8.24) | 7.94 | 7.80 |
| Births per woman in 2023, births | 2000 | 2.18 | 2.24 (1.94–2.64) | 2.45 | 2.39 |
| Life expectancy in 2023, years | 1980 | 73.4 | 71.2 (70.0–72.4), outside | 74.4 | 70.5 |
|  | 2000 | 73.4 | 72.1 (70.3–73.5) | 73.5 | 71.4 |
| Child deaths in 2023, in 1,000 births | 2000 | 36 | 44 (36–55) | 46 | 48 |

<!--/-->

**The world year by year.** A range can hold the last year and miss most of the way there, so every year is counted. The number of countries with a conflict inside ([replay.md](replay.md) has it after 3, 5 and 10 years too):

<!--=table.paths-->

| Start | Years | Record inside the 80% range | Below it | Above it | Average miss of the middle, countries | “Nothing changes” |
|---|---|---|---|---|---|---|
| 1980 | 45 | 43 | 2 | 0 | 5.4 | 3.8 |
| 1985 | 40 | 33 | 7 | 0 | 6.4 | 4.1 |
| 1990 | 35 | 12 | 23 | 0 | 12.2 | 5.8 |
| 1995 | 30 | 20 | 10 | 0 | 6.0 | 3.8 |
| 2000 | 25 | 22 | 3 | 0 | 3.6 | 3.8 |
| 2005 | 20 | 10 | 0 | 10 | 7.5 | 7.5 |
| 2010 | 15 | 2 | 0 | 13 | 8.9 | 7.1 |

<!--/-->

Every line of the world, all seven starts together:

<!--=table.trusted-->

| The world, year after year | Record inside the 80% range | From 1990 on | Factor asked for from 1990 on |
|---|---|---|---|
| Countries with a conflict inside | 68% | 53% | 1.46 |
| Countries with a civil war | 85% | 78% | 1.21 |
| People | 73% | 79% | 1.03 |
| Income per person | 91% | 91% | 0.91 |
| Life expectancy | 79% | 83% | 0.98 |
| Births per woman | 67% | 89% | 0.81 |
| Child deaths | 78% | 63% | 1.22 |
| Carbon dioxide | 86% | 81% | 0.99 |
| World energy | 85% | 79% | 1.02 |
| World oil | 89% | 92% | 0.84 |
| Clean share of power | 68% | 56% | 1.29 |
| Liberal democracy, average of all countries | 44% | 74% | 1.88 |
| Warming since 1850 to 1900 | 98% | 100% | none |

<!--/-->

**How wide the ranges should be.** <!--=trusted.sentence-->From seven starts in the past, the 80% ranges held the record of fighting in 76% of the years, from 68% for countries with a conflict inside to 85% for countries with a civil war. They held the other lines in 78%, from 44% for liberal democracy, average of all countries to 98% for warming since 1850 to 1900. Made as wide as earlier starts alone asked for, the ranges of the four starts from 1995 hold fighting in 85%, against 75% as they are, and the other lines in 91%, against 85% as they are.<!--/--> <!--=trusted.starts-->Start by start, the ranges held fighting in 41% of the years (from 1990) to 98% (from 1980), and the other lines in 70% of the years (from 1990) to 91% (from 2005). Years in a row go wrong together and the starts share their years, so these shares rest on few separate cases.<!--/--> The page draws each range twice from 2025 on, as it is and as wide as this asks (`widen.ts`). A range that held too little is widened until it holds eight years in ten. One that held too much is narrowed by half of what that asks, as a ratio: on starts it had not seen, the whole step left the range of life expectancy too narrow. Warming is not narrowed, because how carbon warms the world was itself read off these years. The factors of 2025 are learned from the starts since 1990, so this is no blind test. One factor for all lines would hold <!--=trusted.alike-->93% of the years of fighting and 98% of the others<!--/-->, so each line has its own.

**The first three years.** The forecast for 2027 to 2029 asks ten numbers of the world besides warming. The same ten are asked of the first three years after each start. Violence and the rest each have their own factor, the smallest at which the past ranges hold eight in ten, and never under 1: <!--=soon.violence-->1<!--/--> and <!--=soon.rest-->1.39<!--/-->. Of its own futures such a range holds <!--=soon.own-->86%<!--/-->, because whole numbers cannot be cut finer. <!--=soon.sentence-->The same numbers, all but warming, were asked of the first three years after 7 past starts, 1980 to 2010. The ranges held 41 of 49 counts of conflicts, coups and wars, and 14 of 21 of famines, growth and carbon. The aim is eight in ten. The ranges of simple rules held 36 and 17. So the ranges here are 1.39 times as wide as the simulation gave them for famines, growth and carbon, and as it gave them for conflicts, coups and wars.<!--/-->

**What a start learns from earlier ones.** The engine starts again in the last two of 1980, 1990 and 2000 that lie ten years or more before the start it prepares, with nothing learned, and stops in the year of that start, <!--=code.half.2-->60<!--/--> times each. The start of 2000 learns from 1980 and 1990, stopped in 2000, and nothing later enters it. Those of 1980 and 1985 have no earlier start and learn nothing; those of 1990 and 1995 learn from 1980 alone. For 2025 this is a judgment without a test of its own.

- **The ranges learn, the middle does not.** Ranges that held fewer than 80 in 100 countries are stretched until they would have held them, by <!--=code.half.1-->2.5<!--/--> at most, on average over the two starts: child deaths <!--=tuned.widen.child:2-->1.22<!--/-->, births <!--=tuned.widen.births:2-->1.43<!--/-->, life expectancy <!--=tuned.widen.life:2-->1.18<!--/-->, carbon <!--=tuned.widen.carbon:2-->1.48<!--/-->, democracy <!--=tuned.widen.democracy:2-->1.49<!--/-->, migration <!--=tuned.widen.migration:2-->1.79<!--/-->. The misses of the middles hardly move and more of the truth falls inside:

<!--=table.learned-->

| Start | Countries inside the 80% range: nothing learned | With the wider ranges | Counts of violence inside: nothing learned | With the wider ranges | Other totals inside: nothing learned | With the wider ranges |
|---|---|---|---|---|---|---|
| 1990 | 70% | 82% | 4 of 7 | 6 of 7 | 8 of 11 | 10 of 11 |
| 1995 | 71% | 84% | 5 of 7 | 5 of 7 | 9 of 11 | 10 of 11 |
| 2000 | 72% | 85% | 5 of 7 | 5 of 7 | 10 of 11 | 10 of 11 |
| 2005 | 75% | 85% | 7 of 7 | 7 of 7 | 10 of 11 | 10 of 11 |
| 2010 | 74% | 83% | 6 of 7 | 6 of 7 | 10 of 11 | 10 of 11 |

<!--/-->

- **The slow pace of the world** is stretched until four years in five of the way from the earlier start would have lain inside: child deaths <!--=tuned.widen.childWorld:2-->1.80<!--/-->, births <!--=tuned.widen.birthsWorld:2-->1.24<!--/-->, life expectancy <!--=tuned.widen.lifeWorld:2-->1.07<!--/-->, carbon <!--=tuned.widen.carbonWorld:2-->1.53<!--/-->, democracy <!--=tuned.widen.democracyWorld:2-->2.50<!--/-->. For democracy the bound of <!--=code.half.1-->2.5<!--/--> decides at every start. The four walks of violence are stretched each by its own miss: conflicts inside countries <!--=tuned.widen.fighting:2-->1.83<!--/-->, those at war <!--=tuned.widen.war:2-->1.43<!--/-->, coups <!--=tuned.widen.coups:2-->1.00<!--/-->, fights between states <!--=tuned.widen.between:2-->1.32<!--/-->. `tuned.json` holds what the earlier starts asked for before the bounds of 1 and <!--=code.half.1-->2.5<!--/--> (`asks`).

- **A shift of the middle does not help.** <!--=Half-->Half<!--/--> of the steady error of growth, carbon, child deaths, births, life expectancy, new conflicts and conflicts that become wars was added to every later year. A shift would be used if it lowered the miss of what it shifts by 3% or more over the five starts that have earlier ones to learn from, the start it helps most left out. The last two columns are the change of that miss:

<!--=table.tried-->

| Shift | What it would be for 2025 | Miss of what it shifts, five starts | Without the start it helps most |
|---|---|---|---|
| Growth | 0.0027 log points a year | +6.1% | +7.1% |
| Carbon | −0.0004 log points a year | 0.0% | 0.0% |
| Child deaths | −0.0041 log points a year | +3.1% | +4.0% |
| Births | −0.0009 log points a year | +5.5% | +6.3% |
| Life expectancy | 0.0072 years a year | +1.0% | +1.4% |
| New conflicts | −0.0775 log-odds | +1.6% | +2.7% |
| Conflicts that become wars | −0.2762 log-odds | +3.5% | +4.1% |

<!--/-->

- **Six levels are set on the years before the start.** New fights between states: as many a year as in the last 25 years, <!--=tuned.lean.between:+3-->−0.531<!--/--> in logarithms for neighbours and <!--=tuned.lean.afar:+3-->−0.065<!--/--> for distant pairs. Coups: halfway between the rule and the last ten years, <!--=tuned.lean.coup:+3-->+0.239<!--/-->. The jumps of world growth: as in the last 40 years, times <!--=tuned.jumps:2-->0.82<!--/-->. The jumps of each country’s own growth: the median country’s income jumps as much within 20 years as it did in the last 40, times <!--=tuned.swing:2-->0.60<!--/-->. How far countries end apart: as over 10, 25 and 45 years on the record (section 11). The fitted jumps already hold the wars, prices and slumps that the engine adds again.
- **One level looks ahead, from 2025 only**: the lean on growth of section 4.

**Should the chances be corrected?** (`recalibrate.ts`). A map with a level and a slope on the log-odds was learned from the starts at least ten years older, stopped in the first year of the one it corrects. <!--=corrected.sentence-->For a new conflict the Brier score goes from 0.1272 to 0.1263, better from 3 of 5 starts. For a civil war, the chance the pages print, the Brier score goes from 0.0938 to 0.0973, better from 3 of 5 starts.<!--/--> That is too little to act on, so no chance is corrected, in the engine or on the pages. The excess sits in rich and free countries: <!--=corrected.free-->16.8 new conflicts were expected in countries over $25,000 a person and over 0.6 on the democracy index, and 2 came, over seven starts<!--/-->. It belongs to the old starts, which could not know how quiet these countries have been since 1998. Section 6 says why it is not carried to 2025.

<!--=table.corrected-->

| Start | Learned from | Level | Slope | Expected | Corrected | Came | Brier score | Corrected | Log score | Corrected |
|---|---|---|---|---|---|---|---|---|---|---|
| 1990 | 1980 | −0.24 | 0.62 | 55 | 50 | 36 | 0.165 | 0.160 | 0.509 | 0.495 |
| 1995 | 1980 and 1985 | 0.01 | 0.76 | 61 | 63 | 43 | 0.145 | 0.150 | 0.445 | 0.462 |
| 2000 | 1980, 1985 and 1990 | −0.12 | 0.90 | 51 | 50 | 33 | 0.131 | 0.127 | 0.404 | 0.396 |
| 2005 | 1980, 1985, 1990 and 1995 | −0.24 | 1.07 | 42 | 36 | 32 | 0.105 | 0.101 | 0.336 | 0.319 |
| 2010 | 1980, 1985, 1990, 1995 and 2000 | −0.48 | 1.13 | 28 | 19 | 27 | 0.090 | 0.095 | 0.293 | 0.302 |

<!--/-->

**How the rules of growth, health, births and carbon were chosen.** Each version ran from the seven starts, 120 to 300 times each, against the four simple forecasts of every quantity. Each number is the engine’s typical miss over that of the best of the four, averaged over the starts: under 1 the engine is closer. The last two columns count, of 49, the middles as close or closer and the ranges as good or better. On people every version stands at 0.57 to 0.59. These are the runs of the day each version was made; the first page has the engine as it is.

| Version | Income | Life expectancy | Child deaths | Births | Carbon | Democracy | Middles | Ranges |
|---|---|---|---|---|---|---|---|---|
| 1. Every rule fitted on single years, births settling at a typed level | 1.06 | 1.00 | 1.02 | 0.99 | 1.18 | 1.08 | 21 | 22 |
| 2. Rules fitted by landing, growth and democracy told against the others, half the pace since 1870, births settling where 20 years land, carbon without income | 0.90 | 0.90 | 1.02 | 0.81 | 0.99 | 1.12 | 29 | 34 |
| 3. As 2, democracy as in 1, child deaths slowed near zero, the share of a country’s own pace that lasts applied to carbon | 0.90 | 0.90 | 1.02 | 0.81 | 0.99 | 1.09 | 31 | 35 |
| 4. As 3, landing by the square of the miss | 0.89 | 0.94 | 1.02 | 0.80 | 0.96 | 1.09 | 33 | 35 |
| 5. As 3, the spread of where births settle learned too | 0.90 | 0.90 | 1.02 | 0.80 | 0.98 | 1.09 | 32 | 36 |
| 6. As 5, the settling point averaged over five windows | 0.90 | 0.90 | 1.02 | 0.80 | 0.98 | 1.09 | 34 | 37 |
| 7. As 6, waves stretched by every year on the way | 0.90 | 0.90 | 1.02 | 0.80 | 0.99 | 1.09 | 34 | 37 |
| 8. As 7, with a slow pace of the whole world | 0.90 | 0.90 | 1.02 | 0.80 | 0.99 | 1.09 | 32 | 37 |
| 9. As 8, energy, the healthiest line and child deaths near zero fitted for each start, growth weighed by output, war by people | 0.86 | 0.91 | 1.03 | 0.82 | 0.99 | 1.09 | 31 | 33 |
| 10. As 9, conflict fitted again, the level of health weighed by people, moves with a size of their own, a slow wave of democracy | 0.86 | 0.90 | 1.04 | 0.83 | 1.00 | 1.09 | 31 | 34 |
| 10b. The same with repairs to wars, moves and energy | 0.88 | 0.91 | 1.06 | 0.84 | 1.04 | 1.10 | 29 | 33 |
| 11. As that, half of each year’s change in births and life expectancy from “the pace of its peers” | 0.88 | 0.90 | 1.06 | 0.76 | 1.04 | 1.10 | 31 | 34 |
| **12. As 11, the level of that rule for life expectancy told by people, wars apart** | 0.88 | 0.90 | 1.06 | 0.75 | 1.04 | 1.10 | 30 | 34 |

- **Three choices went against or beside the scores.** Version 4 scores as well as 3, but the square lets the few countries struck by HIV or by the end of the Soviet Union set the rule of life expectancy for all: from 1995, 2000 and 2005 its miss is 13 to 17% larger. Version 9 takes later knowledge out of the past starts, and loses four comparisons of ranges by it. Version 12 wins one comparison less than 11, in which the world’s lives run behind the record (section 11).
- **Versions 8 and 10 are for the ranges of the world.** With 8 the record of the world’s people lies inside the 80% range in 71% of the years between a start and 2023, where 7 gives 60%.
- **The rules alone, without the engine**: fitted by landing and not year by year, their average miss over the seven starts fell from 0.525 to 0.415 for births, from 2.76 to 2.45 years for life expectancy and, without income, from 0.662 to 0.579 for carbon.
- **Nothing tried before version 13 brought child deaths nearer to the typical pace**: neither taking away the line of health by income, nor the band with life expectancy, nor what slows them near zero.

## 14. Taking an event out

A replay runs the same century again with one event removed.

1. Every event has a key, such as `conflict:SDN:2041`. When the engine meets a key in `removed`, it writes nothing down and undoes what it did: no war begins, the price does not rise, the score of democracy goes back.
2. Every other draw stays the same, because draws are hashes and not a sequence.
3. The twelve world factors that put totals back (new conflicts, wars, coups, fights between states, gains and losses of democracy) are taken from the first run (`scales`). Else one war less would make every other country a little more likely to fight.

What differs at the end is what the event led to, by the rules above and no others. Luck long after it can still decide the end of one history, so `hinges-average.ts` runs the strongest events again, 200 times with each and 200 without, with other luck after the year of the event (`swap`). The page tells the way from the event to its end by the causes that the events name (`hinge-steps.ts`), says so where there is none, and gives how often the same end came back and the average. Where it came back in less than half of the runs, the average comes first. Most events change nothing far away, because few links join countries (section 17).
Events that change nothing after them (elections, stories, dates, the marks of warming), the arrival of AI and robots, and what 2026 already holds cannot be taken out (`canCut` in `notes.ts`). `held` fixes a slow thing instead, such as the path of AI, and `swap` takes one group of draws from another century, which is how `weights.ts` measures what the outcome rests on:

<!--=table.weights-->

| What the differences between futures in 2100 rest on most | Over all futures (1,000) | Among those that reach 2100 |
|---|---|---|
| Life score | whether an AI escapes control 41%; wars between states and the bomb 31%; who is right about AI and the bomb 23% | wars between states and the bomb 27%; who is right about AI and the bomb 19%; votes, coups and democracy 18% |
| Income per person | growth of the world 43%; whether an AI escapes control 21%; who is right about AI and the bomb 21% | growth of the world 58%; who is right about AI and the bomb 18%; how fast AI and robots come and take jobs 17% |
| People | whether an AI escapes control 54%; wars between states and the bomb 25%; who is right about AI and the bomb 25% | wars between states and the bomb 42%; health, births and migration 30%; who is right about AI and the bomb 23% |
| Warming | climate and energy 41%; wars between states and the bomb 33%; who is right about AI and the bomb 21% | climate and energy 50%; wars between states and the bomb 22%; who is right about AI and the bomb 18% |

<!--/-->

## 15. The engine beside other forecasts

**What it gets wrong** from the seven past starts, the worst first. Of two numbers set against each other, the first is the middle of its runs and the second what came. Single cases that look wrong are listed in [next.md](next.md).

<!--=list.wrong-->

- **Too many wars between states** from 1980 and 1985. Calmer years followed than those a start takes its level from. From 2000 it did not see which states would fight. The chances it gave: Afghanistan and United States (2001) 2%, Iraq and United States (2003) 2%, Russia and Ukraine (2014) 4% and Iran and Israel (2018) 0%.
- **How many countries are in conflict, year by year.** From 7 starts the record lay inside the range in 68% of the years. That is too seldom: 80% would be right. The middle beat “nothing changes” by 3% or more from 1 of them. It lay below the range in 23 of 35 years from 1990, and above it in 13 of 15 from 2010. From 6 of 7 starts it spreads conflict over too many countries (section 6).
- **Which countries.** The engine’s chances lay closer to what came than the formula’s from all seven starts, but beyond luck only from 1980, 1985 and 2005; from 1980 and 1985, where only the weaker way could be fitted. Of the 288 countries given a chance under 15%, 7% on average, 3 saw a conflict: 1.0%. Of the 179 given 70% or more, 84% on average, 75% did.
- **Too many coups** from 1980, 1995 and 2000.
- **Simple forecasts often do as well**, country by country. “Nothing changes” beats it on liberal democracy (1990, 2000). “The typical pace” beats it on child deaths (1980, 1995, 2000, 2005, 2010). “The pace of its peers” beats it on life expectancy (1980, 1990), carbon per person (1990, 1995, 2000, 2005, 2010) and liberal democracy (1980, 1985). “The average since 1870” beats it on income per person (1995, 2000). With whole ranges, against the better of the two simple forecasts that have one, the engine wins 33 times out of 49 and loses 15: life expectancy (1980), child deaths (1980, 1990, 1995, 2000, 2005, 2010), carbon per person (1990, 1995, 2000, 2005, 2010) and liberal democracy (1980, 1985, 1990).
- **Ranges too narrow.** In 10 of 49 cases it held fewer than 70 in 100; the worst is life expectancy from 1980, with 49. Ten of them are from 1980 and 1985, which have no earlier start to learn from.
- **The democracy of the world** strays further than the engine lets it: the average of all countries lies inside the range in 92 of 210 years. From 1980 and 1985 the runs did not see the rise around 1990 coming.
- **Too many dead of famine from old starts**: 11.5 million against 5.1 from 1980, 11.5 million against 3.8 from 1985, 9.0 million against 3.6 from 1990 and 4.8 million against 2.8 from 1995. From 2010 it expected 2 famines (0–4), and 7 came.
- **How fighting ends.** From 2010, 44% of its wars go on three years later, against 70% on the record, and 48% of its conflicts are over within a year, against 28%.

<!--/-->

Every total of the world, in bold where outside the 80% range:

<!--=table.totals-->

| Engine’s middle/what came | From 1980 | From 1985 | From 1990 | From 1995 | From 2000 | From 2005 | From 2010 |
|---|---|---|---|---|---|---|---|
| New conflicts inside countries | 167/191 | 128/176 | 140/153 | 153/122 | 125/95 | 91/75 | 54/58 |
| Countries where a conflict began or came back | 88/80 | 80/77 | 83/71 | **81/63** | 68/53 | 53/46 | 37/40 |
| Countries with a conflict inside in 2025 | 36/33 | 38/33 | 45/33 | 36/33 | 30/33 | **22/33** | **21/33** |
| Years of civil war, all countries added up | 430/381 | 487/324 | **501/267** | 295/219 | 225/167 | 114/136 | 76/110 |
| Coups tried | **277/174** | 202/142 | 158/111 | **134/81** | **98/57** | 50/46 | 27/35 |
| New fights between two states | 55/42 | **58/37** | 43/30 | 32/27 | 25/23 | 17/20 | 11/17 |
| New wars between two states, 1,000 killed in a year | **28/10** | **24/10** | 16/8 | 12/7 | 7/6 | 5/4 | 3/4 |
| People in 2023, billion | 8.45/8.08 | 8.38/8.08 | 8.36/8.08 | 7.93/8.08 | 7.99/8.08 | 8.00/8.08 | 8.11/8.08 |
| Income per person in 2025 | $21,400/$21,900 | $18,800/$21,900 | $18,600/$21,900 | $17,100/$21,900 | $17,700/$21,900 | $18,800/$21,900 | $19,700/$21,900 |
| Life expectancy in 2023, years | **71.2/73.4** | 72.6/73.4 | 72.7/73.4 | 71.7/73.4 | 72.1/73.4 | 72.4/73.4 | 73.5/73.4 |
| Births per woman in 2023, births | **2.55/2.18** | 2.38/2.18 | 2.37/2.18 | 2.25/2.18 | 2.24/2.18 | 2.23/2.18 | 2.30/2.18 |
| Child deaths in 2023, in 1,000 births | 46/36 | 44/36 | 45/36 | **48/36** | 44/36 | 38/36 | 34/36 |
| Liberal democracy in 2025, average of all countries, of 1 | **0.23/0.37** | **0.24/0.37** | 0.33/0.37 | 0.37/0.37 | 0.39/0.37 | 0.41/0.37 | 0.42/0.37 |
| Carbon dioxide in 2025, billion tonnes | 32/38 | 37/38 | 36/38 | 38/38 | 33/38 | 40/38 | 40/38 |
| World energy in 2024, exajoules | 652/636 | 695/636 | 605/636 | 610/636 | **531/636** | 629/636 | 614/636 |
| World oil in 2024, exajoules | 148/199 | 171/199 | 177/199 | 191/199 | 175/199 | 211/199 | 193/199 |
| Clean share of power in 2025, % | 51/43 | 50/43 | 42/43 | 37/43 | 34/43 | **30/43** | **30/43** |
| Warming since 1850 to 1900 in 2025, °C | 1.22/1.37 | 1.27/1.37 | 1.30/1.37 | 1.30/1.37 | 1.26/1.37 | 1.33/1.37 | 1.34/1.37 |

<!--/-->

**The world’s totals beside the simple forecasts.** Each is made for every country, then added up over the same countries as the engine’s.

<!--=table.rules-->

| Average miss over the starts · starts, of 7, from which it is closer than the engine | Engine | “nothing changes” | “the trend goes on” | “the typical pace” | “the pace of its peers” | Made for this total |
|---|---|---|---|---|---|---|
| People in 2023 | 2% | 43% · 0 | 21% · 0 | 27% · 0 | 4% · 2 | “its people grow older”: 4% · 0 |
| Income per person in 2025 | 16% | 78% · 0 | 23% · 4 | 27% · 3 | 36% · 2 | “the average since 1870”: 15% · 6 |
| Life expectancy in 2023 | 1.1 years | 7.0 years · 0 | 4.6 years · 2 | 1.7 years · 3 | 1.0 years · 4 | – |
| Births per woman in 2023 | 7% | 42% · 0 | 13% · 3 | 17% · 1 | 6% · 4 | – |
| Child deaths in 2023 | 19% | 133% · 0 | 66% · 0 | 4% · 7 | 13% · 4 | – |
| Liberal democracy in 2025, average of all countries | 0.06 of 1 | 0.06 of 1 · 5 | 0.11 of 1 · 2 | 0.10 of 1 · 3 | 0.11 of 1 · 2 | – |
| Carbon dioxide in 2025 | 7% | 59% · 0 | 2,941% · 0 | 106% · 1 | 30% · 2 | – |
| World energy in 2024 | 6% | 71% · 0 | 32% · 2 | – | – | – |
| World oil in 2024 | 13% | 37% · 0 | 48% · 3 | – | – | – |
| Clean share of power in 2025 | 8.0 % | 8.3 % · 5 | 14.7 % · 2 | – | – | – |
| Warming since 1850 to 1900 in 2025 | 0.08 °C | 0.65 °C · 0 | 0.14 °C · 0 | – | – | “as much carbon as at the start”: 0.19 °C · 0 |

<!--/-->

**Counted.** <!--=rules.sentence-->On the world’s totals the simple forecasts are added up over countries and set against the engine’s middle, 77 times. Closer than the engine: “the pace of its peers” in 20 of 49, “the trend goes on” in 18, “the typical pace” in 18 of 49, “nothing changes” in 10, “the average since 1870” in 6 of 7, “its people grow older” in 0 of 7 and “as much carbon as at the start” in 0 of 7. The engine is closer than each of them in 32. “The average since 1870” is closer on income from six of seven starts. “The typical pace” is closer on child deaths from all seven starts.<!--/--> <!--=rates.sentence-->Conflicts and wars are set against a count that goes on as over the 20 years before the start, and countries in conflict against the number at the start. The engine is closer 17 times out of 35, the simple count 14. Coups are left out: the rule that sets their level was kept after seeing these totals.<!--/-->

**The middle and the 80% range** of <!--=middle.futures-->10,000<!--/--> futures (`pass.ts`), beside published projections (`projections.json`, `parameters.json`, where each has its source). <!--=reached.sentence-->A future that stops counts up to the year before: 9,233 of 10,000 reach 2100.<!--/-->

<!--=table.beside-->

| World | Engine: middle | 80% range | As wide as the past asks for | Published |
|---|---|---|---|---|
| People in 2050, billion | 9.63 | 9.36–9.82 | 9.35–9.83 | 9.66 (UN) |
| People in 2100, billion | 9.83 | 8.23–11.12 | 8.18–11.16 | 10.18, 80% range 9.4–11.0 (UN) |
| Births per woman in 2100, averaged over people | 1.60 | 1.37–1.80 | 1.41–1.76 | 1.80 (UN) |
| Life expectancy in 2100, averaged over people | 86.0 | 83.0–89.1 | 83.0–89.0 | 81.8 (UN) |
| Child deaths in 2050, per 1,000 births, averaged over people | 13.7 | 10.4–17.9 | 9.8–19.0 | 16.7 (UN) |
| Child deaths in 2100, the same | 4.7 | 2.6–8.4 | 2.3–9.6 | 10.6 (UN) |
| Growth of income per person, 2026–2100, % a year | 2.16 | 0.74–3.67 | 0.91 times as wide | none assumes AGI by 2027 |
| The same where the year of AI is drawn | 1.65 | 0.25–3.06 | 0.91 times as wide | 2.03, 80% range 0.60–3.47 (13 economists); 2.04, 67% range 1.06–2.96 (Müller, Stock and Watson); 1.69 (SSP2); 1.37 (OECD) |
| and AI does not explode | 1.44 | 0.13–2.72 | 0.91 times as wide | 1.73, the average of the five sources (section 4) |
| and AI stalls or is steady | 1.30 | 0.00–2.53 | 0.91 times as wide | – |
| Energy in 2050, against 2025 | 1.40 | 1.05–2.22 | 1.05–2.24 | 1.27 (IEA, current policies); 1.13 (IEA, stated policies) |
| Energy in 2100, against 2025 | 1.16 | 0.62–2.33 | 0.61–2.36 | 1.18 (SSP1); 2.10 (SSP2); 1.83 (SSP3); 1.29 (SSP4); 2.59 (SSP5) |
| Oil in 2050, against 2025 | 1.19 | 0.87–1.89 | 0.91–1.75 | 1.10 (IEA, current policies); 0.92 (IEA, stated policies) |
| Clean power in 2050, % of all power | 74 | 63–83 | 59–86 | 69 (IEA, current policies); 77 (IEA, stated policies) |
| Carbon dioxide in 2050, billion tonnes | 40.1 | 27.5–64.5 | 27.6–64.2 | 38.0 (IEA, current policies); 30.5 (IEA, stated policies) |
| Warming in 2100, °C | 2.61 | 1.98–3.56 | the same | 2.90 (IEA, current policies); 2.50 (IEA, stated policies); 2.80, 90% range 1.7–4.2 (Resources for the Future scenarios) |
| Countries with a conflict inside in 2050, % | 19 | 13–25 | 11–29 | 7 (Hegre and others) |

<!--/-->

<!--=table.groups-->

| Countries by income in 2025 | People in 2100, million: engine | United Nations | Life expectancy: engine | United Nations | Births per woman: engine | United Nations |
|---|---|---|---|---|---|---|
| World, 177 | 9,833 | 10,170 | 86.0 | 81.8 | 1.60 | 1.80 |
| Over $40,000 a person, 47 | 1,237 | 1,331 | 93.5 | 90.2 | 1.34 | 1.60 |
| $20,000 to $40,000, 30 | 1,263 | 1,242 | 91.5 | 88.6 | 1.28 | 1.48 |
| $8,000 to $20,000, 44 | 3,512 | 3,803 | 86.6 | 81.8 | 1.54 | 1.76 |
| Under $8,000, 56 | 3,729 | 3,795 | 81.2 | 76.7 | 1.80 | 2.01 |

<!--/-->

- **People.** <!--=people.sentence-->The world ends 3% below the United Nations’ medium projection for 2100. China 654 million against 633, India 1,268 million against 1,505, Nigeria 538 million against 477, United States 355 million against 421.<!--/--> <!--=people.why-->Fewer births do most of it in three: China 1.16 against 1.35 a woman in 2100, India 1.40 against 1.69 and the United States 1.31 against 1.65. In Nigeria longer lives do: 80 against 65 years.<!--/--> Moves add to the gap in the United States, where fewer arrive after 2050 than the United Nations expects. They start from its own numbers, so the two are not independent.
- **Life expectancy.** <!--=life.sentence-->The United Nations gives Nigeria 10 more years by 2100, the engine 25. The 21 countries that stood at 50 to 55 years in 1960 had gained 22 by 2023 in the middle, and 7 at the least.<!--/-->
- **Health by income.** Middle country of each band, with eight in ten of the futures’ countries in brackets:

<!--=table.health-->

| Income a person | Countries in 2023 | Life expectancy | Child deaths | Share of countries in 2100 | Life expectancy | Child deaths |
|---|---|---|---|---|---|---|
| Under $2,000 | 13 | 64 | 66 | 4.8% | 70 (64–74) | 25 (13–60) |
| $2,000 to $3,000 | 12 | 66 | 56 | 2.2% | 75 (71–77) | 11 (7.9–26) |
| $3,000 to $5,000 | 15 | 67 | 40 | 3.8% | 78 (73–81) | 7.7 (3.9–21) |
| $5,000 to $10,000 | 24 | 69 | 39 | 7.4% | 81 (75–86) | 4.9 (1.8–15) |
| $10,000 to $20,000 | 39 | 73 | 17 | 10.3% | 83 (78–88) | 3.3 (1.2–11) |
| $20,000 to $50,000 | 45 | 77 | 5.7 | 18.1% | 85 (80–90) | 2.3 (0.9–7.6) |
| Over $50,000 | 29 | 82 | 3.8 | 53.4% | 89 (83–93) | 1.2 (0.6–3.7) |

<!--/-->

- **Child deaths.** <!--=childs.sentence-->They fall further than the United Nations expects: 4.7 against 10.6 in 2100. The engine’s pace lies around those of the last 10 and 20 years. The United Nations expects 1.1% a year, under half of it. Its projection of 2000 was too slow: 45.6 for 2023, where 36.3 came. So the engine is not moved towards it.<!--/--> <!--=health.un-->In 17.3% of futures the average person of 2100 lives no longer than the United Nations expects, and in 6.5% as many children die.<!--/--> The record holds such falls, kept up for half a century: <!--=child.record-->the 51 countries that stood at 90 to 130 in some year from 1960 to 1973 had them fall by 3.8% a year to 2023 in the middle, and by 2.3% in the slowest tenth.<!--/-->
- **Energy.** <!--=energy.sentence-->Energy in 2050 is 10% above the IEA’s current policies and 24% above its stated policies. The IEA lets world output grow by 2.6% a year to 2050; the middle future here grows by 4.0%, partly from AI.<!--/--> <!--=oil.sentence-->Oil in 2050 is 8% above the IEA’s current policies and 29% above its stated ones, and 74% of power is clean, where they have 69% and 77%.<!--/--> Output here takes less energy than the IEA’s, because in most centuries richer countries need less for each step of income (section 11).
  **In the middle of all futures the world saves energy quicker than in its best 25 years.** <!--=thrift.sentence-->In the middle the world needs 1.55% less energy a year for the same output, over the 75 years, and 1.43% less where AI adds nothing unusual. The world’s quickest 25 years on record, to 2021, had 1.49%, the last 1.38%. To 2050 59% of futures are quicker than that, 48% of those without unusual AI.<!--/--> <!--=thrift.held-->Where every country saves less, so that the world keeps to the pace of its quickest 25 years, 1.49% a year, the middle future uses 0.86 times the energy of 2025 in 2100, not 0.83. It gives off 8.0 billion tonnes of carbon dioxide that year, land included, not 7.7, and is 2.39 °C warmer than before industry, not 2.38.<!--/--> The pace stays, because the record does not ask for a slower one. <!--=thrift.fed-->Given the incomes that came, the rule saves less energy than the world did from all seven past starts: 0.82% a year on average, where 1.36% came.<!--/--> Two things stand behind the pace. <!--=thrift.inside-->Since 1990 the world saved 1.33% a year, but countries 1.53%: output moved to those that use more energy for it, China first. Here countries save 1.33% a year in the middle, and output moves the other way, which brings the world to 1.55%.<!--/--> <!--=thrift.rich-->Countries of over $25,000 a person at the start of 25 years, taken together, cut it by 1.26% to 1.79% a year in the 30 spans since 1970, while their income grew by 1.2% to 2.1%. From 2050 the whole world has such an income. Where AI adds nothing unusual it then grows by 1.2% a year and cuts it by 1.42%, as they did.<!--/--> The IEA has 1.1% in its current policies and 1.4% in its stated ones to 2050, where its tables end. The world’s own record is no bound, because it broke its own from every start since 1990: <!--=thrift.past-->the world then saved 1.33% to 1.53% a year where the quickest pace known was 0.47% to 1.06%<!--/-->. This is the part of the energy account that rests most on a pace never seen for so long.
  Beside the SSP scenarios: <!--=energy.ssp-->In 2100 the middle future uses 1.16 times the energy of 2025. 7.2% of futures use more than the highest of the five scenarios (2.59), and 52% less than the lowest (1.18). With all power counted as if it came from fuel, the middle has 1.64, and 26% lie below the lowest.<!--/--> Those scenarios are baselines without climate policy and burn mostly fuel, where a unit of power takes nearly three of energy. Here a clean kilowatt-hour counts as little more than itself (section 11), as it does in theirs. <!--=energy.counted-->That closes 58% of the distance to SSP2. The rest is the pace of saving.<!--/-->
- **Carbon.** <!--=carbon.sentence-->In 2050 it is 5% above the IEA’s current policies and 31% above its stated ones. All three count international ships and flights.<!--/--> Neither carbon nor warming is an independent check, because the clean power behind both was set on the IEA’s scenarios (section 11). <!--=warming.sentence-->The scenarios of Resources for the Future, which carry chances as the engine does, have 2.8 °C in 2100 (90% range 1.7 to 4.2). Where the year of AI is drawn it is 2.41 °C here (1.8 to 3.3 over the same share of futures). They still give off 17.3 billion tonnes of carbon dioxide in 2100, land included, where the middle of these futures has 8.2. That is 310 billion tonnes less from 2026 to 2100, or about 0.1 °C. The rest of the distance is their climate model and their other gases.<!--/-->
  By country it fits less well. <!--=emitters.sentence-->In 2050, in billion tonnes: China 10.7 (8.9 and 6.8); United States 4.1 (4.3 and 3.3); India 4.8 (4.8 and 3.8); and European Union 2.1 (1.1 and 0.8), with the IEA’s current and stated policies in brackets.<!--/-->
- **Conflict.** <!--=conflict.sentence-->Hegre and others forecast 7% for 2050 from data to 2009, before the rise since 2010: 19% of the 177 countries had one in 2025. The middle future has 19%.<!--/-->

**The level of growth.** It is set on published sources, for the futures where AI does not explode, and what warming and crises cost comes off it (section 4). <!--=level.sentence-->The middle future of the site grows by 2.16% a year and reaches $111,000. Where the year of AI is drawn it is 1.65% and $75,000, and where AI adds nothing unusual 1.30% and $58,000. The first gap rests on the assumption that AGI comes by the end of 2027, the second on the 59% of drawn futures where AI is fast or explodes.<!--/-->

<!--=table.levels-->

| Income of the average person | Growth, % a year | 80% range | In 2050 | In 2100 |
|---|---|---|---|---|
| **The site: AGI by the end of 2027** | 2.16 | 0.7–3.7 | $50,000 | $111,000 |
| **Engine, the year of AI drawn** | 1.65 | 0.3–3.1 | $35,000 | $75,000 |
| **where AI stalls or is steady** | 1.30 | 0.0–2.5 | $32,000 | $58,000 |
| **where AI does not explode** | 1.44 | 0.1–2.7 | $33,000 | $65,000 |
| Engine, the year of AI drawn, nothing added | 1.34 | −0.1–2.8 | $32,000 | $60,000 |
| nothing added, where AI stalls or is steady | 1.05 | −0.3–2.3 | $29,000 | $48,000 |
| nothing added, where AI does not explode | 1.19 | −0.2–2.5 | $30,000 | $53,000 |
| Economists, Christensen and others 2018, 2010–2100 | 2.03 | 0.60–3.47 |  | $100,000 |
| Müller, Stock and Watson, 100 years from 2017 | 2.04 | 1.06–2.96 (67%) |  | $101,000 |
| Rennert and others, 2030–2100 | 1.60 |  |  | $73,000 |
| OECD, baseline, 2025–2100 | 1.37 |  |  | $61,000 |
| SSP1, sustainability | 1.98 | a scenario | $40,000 | $96,000 |
| SSP2, middle of the road | 1.69 | a scenario | $35,000 | $78,000 |
| SSP3, regional rivalry | 0.55 | a scenario | $29,000 | $33,000 |
| SSP4, inequality | 1.23 | a scenario | $34,000 | $55,000 |
| SSP5, fossil-fuelled growth | 2.62 | a scenario | $46,000 | $156,000 |

<!--/-->

**By part of the century.** <!--=quarters.sentence-->32% of the 389 futures without unusual AI grow faster after 2050 than before, and 27% of all 947 whose year of AI is drawn.<!--/-->

<!--=table.quarters-->

| Growth of world income per person, % a year | 2025–2050 | 2050–2075 | 2075–2100 | 2050–2100 | 2025–2100 |
|---|---|---|---|---|---|
| **Engine, the year of AI drawn** | 1.89 (0.4 to 3.9) | 1.76 (0.0 to 3.5) | 1.20 (−0.5 to 2.7) | 1.46 (0.0 to 2.9) | 1.61 (0.2 to 3.1) |
| **Engine, where AI stalls or is steady** | 1.54 (0.2 to 2.7) | 1.25 (−0.3 to 2.8) | 1.21 (−0.4 to 2.6) | 1.19 (−0.2 to 2.5) | 1.33 (0.0 to 2.5) |
| The five sources on average, for the futures where AI does not explode | 1.95 |  |  | 1.61 | 1.73 |
| Economists, Christensen and others 2018 | 2.59 (2010–2050) |  |  | 1.58 | 2.03 (2010–2100) |
| The statistical method of the same paper | 2.20 (2010–2050) |  |  | 2.20 | 2.20 (2010–2100) |

<!--/-->

The figures of one row do not add up: each is the middle of its own years.

**What the rule gives alone.** The lines marked “nothing added” leave out what the sources add. <!--=bare.sentence-->They stand on 1,000 futures of their own.<!--/--> <!--=bare.parts-->With nothing added the middle income where AI does not explode grows by 1.28% a year to 2050 and by 1.14% after.<!--/--> So the level and the shape of the century come from outside, and not from the record.

**AI is counted once.** What it adds where it stalls, is steady or is fast lies inside the sources (section 4), so those without unusual AI lie below them and those with fast AI above. Only an explosion comes on top. <!--=level.below-->Where AI adds nothing unusual growth is 0.35 points a year less than in all futures whose year of AI is drawn. The world has grown by 1.94% a year since 1960, and by 1.54% in its slowest 45 years, from 1975.<!--/--> By the path of AI, income per person in 2100: <!--=roads.sentence-->stall $53,000, steady $60,000, fast $76,000, explosive $128,000. In the futures of the site, where AGI comes by the end of 2027, it is $111,000. The richest country reaches $1 million in the middle future and $3.6 million in one in ten.<!--/--> No country has ever been near these incomes: they follow from adding up yearly growth under two ceilings (section 4), not from an account of what people would buy.

**On the years the panels were asked about**, by the path of AI, 80% ranges in brackets ([Karger and others 2026](https://doi.org/10.21033/wp-2026-07), table 13; nobody asked them about the world). They give <!--=panels.rapid-->14% to 23%<!--/--> to rapid progress by 2030, and note that what they expect for 2045 to 2049 is close to the growth of today:

<!--=table.window-->

| Growth of output, 2045 to 2049, % a year | Engine: world | Engine: United States | Asked of the United States | AI experts of 2026 | Superforecasters of 2026 | Economists of 2026 |
|---|---|---|---|---|---|---|
| AI stalls or is steady | 1.9 (0.0–3.9) | 1.6 (−1.1–4.5) | progress to 2030 is slow | 2.5 | 2.4 | 2.0 |
| AI is fast | 2.9 (0.7–5.2) | 2.9 (−0.3–6.0) | progress to 2030 is moderate | 3.5 | 2.8 | 2.8 |
| AI is explosive | 5.3 (2.6–8.6) | 4.9 (1.3–8.6) | progress to 2030 is rapid | 5.0 | 3.4 | 3.5 |
| The year of AI drawn | 2.8 (0.5–6.2) | 2.7 (−0.5–6.5) | no condition | 3.0 | 2.5 | 2.5 |
| The site: AGI by the end of 2027 | 4.6 (1.9–7.8) | 4.1 (0.6–7.6) | no condition | – | – | – |

<!--/-->

<!--=window.sentence-->

Where the year of AI is drawn the middle has 2.7% a year for the United States, where the panels have 2.5% to 3.0%. Where AI adds nothing unusual it has 1.6%, where the two forecasts that say nothing of AI have 1.3% and 1.6%.

<!--/-->

**Country by country.** Income is in dollars of 2021: each published growth is carried from the same income, that of 2025. The growth of the SSP scenarios, here and in the tables above, for the world and for each country, is that of their revision of 2025 ([IIASA](https://data.ece.iiasa.ac.at/ssp/), `ssp.py`). Their energy is that of the baselines of 2017 ([Riahi and others](https://doi.org/10.1016/j.gloenvcha.2016.05.009), through [Our World in Data](https://ourworldindata.org/grapher/ipcc-scenarios)). They are stories without a chance, so their middle is nobody’s forecast. The ten largest countries:

<!--=table.incomes-->

| Income per person | 2025 | Engine, 2100 | 80% range | Year of AI drawn, nothing unusual | SSP2, middle of the road | The five scenarios |
|---|---|---|---|---|---|---|
| India | $10,000 | $77,000 | $19,000 to $309,000 | $43,000 | $80,000 | $33,000 to $149,000 |
| China | $25,000 | $133,000 | $36,000 to $517,000 | $65,000 | $108,000 | $56,000 to $183,000 |
| United States | $77,000 | $350,000 | $106,000 to $1,297,000 | $173,000 | $144,000 | $100,000 to $251,000 |
| Indonesia | $15,000 | $95,000 | $21,000 to $441,000 | $52,000 | $71,000 | $32,000 to $127,000 |
| Pakistan | $6,000 | $23,000 | $5,000 to $100,000 | $13,000 | $63,000 | $18,000 to $142,000 |
| Nigeria | $8,000 | $24,000 | $5,000 to $131,000 | $14,000 | $57,000 | $19,000 to $134,000 |
| Brazil | $20,000 | $95,000 | $23,000 to $392,000 | $51,000 | $129,000 | $61,000 to $220,000 |
| Bangladesh | $9,000 | $37,000 | $9,000 to $143,000 | $21,000 | $80,000 | $30,000 to $153,000 |
| Russia | $42,000 | $157,000 | $33,000 to $830,000 | $76,000 | $153,000 | $86,000 to $270,000 |
| Ethiopia | $3,000 | $22,000 | $3,000 to $142,000 | $14,000 | $48,000 | $12,000 to $112,000 |

<!--/-->

The scenarios hold no AI. <!--=incomes.sentence-->Where AI adds nothing unusual the engine stands above SSP2 in 1 of the 20 largest countries, above all five scenarios in none, and under all five in Pakistan, Nigeria, Brazil, Bangladesh, Russia, Egypt, DR Congo, Türkiye and Thailand.<!--/-->

- **The largest economies.** <!--=largest.sentence-->In the middle of all futures the four largest economies are China, the United States, India and Indonesia in 2050, and the United States, China, India and Indonesia in 2080.<!--/--> PwC (2017) gives China, India, the United States and Indonesia for 2050; Goldman Sachs (2022) keeps China first in 2075 ([data.md](data.md)).
- **The poor catch up more slowly than in the scenarios.** The rule stays, because most poor countries never kept the pace of the scenarios. <!--=poor.record-->SSP2 gives Pakistan 3.3% a year to 2050. Of the countries of over a million people under $10,000 a person, 8% to 31% have kept such a pace for 25 years, by the year in which the span began (1974 to 1999); the middle one had 0.3% to 2.4%. From 1999 to 2024 it was 1.8% in Pakistan, 2.1% in Nigeria, 1.5% in the DR Congo and 4.7% in Bangladesh, and 1.4% in the United States, which SSP2 has at 1.0%.<!--/--> <!--=poor.sentence-->To 2050 income grows here, AI included, by 1.5% a year in Pakistan (3.3% in SSP2), 1.2% a year in Nigeria (2.2% in SSP2), 2.0% a year in Bangladesh (4.4% in SSP2) and 2.5% a year in Ethiopia (4.2% in SSP2).<!--/--> Part of the gap is that the Fund’s forecasts to 2031 count for what they were worth. Fast growth seldom lasts ([Pritchett and Summers 2014](https://www.nber.org/papers/w20573)), but since about 1990 poor countries have caught up, where before they had not ([Kremer, Willis and You 2021](https://www.nber.org/papers/w29484)). So each century draws the pull between the fit on all years, <!--=rates.growth.gap:p2-->−0.82<!--/--> points a year for each step of e in income, and the fit on the last 30, <!--=rates.growth.gapLately:p2-->−0.97<!--/-->, with the other weights held.
- **No start in the past saw the poor catch up.** From 1980 to 1990 the years before the start hold no such pull, so the poorest quarter grows too slowly and the slope has the wrong sign. The draw between two fits does not repair this: each start knows only its own years, and the change came after them. From 2025 the slope over 45 years is that of the record (section 11). Of each pair, the engine’s middle future with the range of eight in ten, then what came to 2025. Points a year, but for the last:

<!--=table.caught-->

| From | Growth for each step of e in income | came | Poorest quarter | came | Countries poorer | came |
|---|---|---|---|---|---|---|
| 1980 | 0.23 (0.06 to 0.40) | −0.39 | 0.6 (−0.3 to 1.7) | 1.8 | 18% (6% to 37%) | 17% |
| 1985 | 0.18 (0.02 to 0.36) | −0.32 | 0.6 (−0.5 to 1.9) | 1.9 | 20% (8% to 42%) | 15% |
| 1990 | 0.18 (−0.04 to 0.39) | −0.29 | 0.4 (−0.6 to 1.8) | 1.7 | 24% (9% to 48%) | 12% |
| 1995 | 0.06 (−0.16 to 0.30) | −0.38 | 0.6 (−0.6 to 2.1) | 2.0 | 27% (12% to 54%) | 11% |
| 2000 | 0.12 (−0.18 to 0.34) | −0.36 | 0.5 (−0.9 to 2.0) | 2.0 | 29% (12% to 54%) | 12% |
| 2005 | −0.03 (−0.34 to 0.23) | −0.34 | 0.9 (−0.3 to 2.6) | 2.0 | 29% (14% to 49%) | 12% |
| 2010 | −0.15 (−0.54 to 0.20) | −0.16 | 1.1 (0.0 to 2.9) | 1.8 | 32% (15% to 46%) | 16% |

<!--/-->

- **The middle country gains on the world here.** It is poorer than the average that output weighs, so the pull lifts it. <!--=gain.sentence-->On the record the middle country outgrew the world in 0 of 41 windows of 25 years and 0 of 21 of 45. Without China it did in 29 and in 20, by up to 0.43 points a year over 45 years.<!--/--> So the gain is what the record shows once China is left out.

## 16. Numbers typed in the engine

Every constant in the code that carries meaning, written from the code itself by `scripts/century/typed.ts`. Most are judged; where a number has a source or comes from the record, the row says so. `z` is a draw from a bell curve, `u` one between 0 and 1, and ln income is taken in international dollars.

<!--=list.typed-->

**The start**

- Homicides count as 0.3 per 100,000 at least, and as 4 where none are counted.
- The fear of fighting is taken out of a survey made during it, up to a share of 0.95 who feel safe.
- Where nothing is measured: a yearly average of 27 °C, 1 tonne of carbon dioxide a person, 30% clean power, a debt of 55% of output, growth of 2% a year, a usual jump of 4%.
- A country’s usual jump in growth is held between 1.2% and 7.5%, its place in the record of battle deaths between 0.02 and 0.995, its own pace within 2.5 spreads.
- Child deaths count as 1.5 per 1,000 at least, the starting pace of growth as ±10% a year at most.
- A number drawn from a published range stays between 0.4 of its middle and 1.4 times its high end.
- The Gini index is 38 where none is known, and held between 0.22 and 0.65. Before 1981 households have 55% of output.
- Between two states a rung of 4 in a country file is a small conflict in 2026, one of 5 a war.
- UCDP counts a war from 1,000 deaths in battle in a year and a conflict from 25.

**Harvests and famine**

- The draw of the harvest is divided by its own spread, 1.29.
- A famine kills 8% of a people in a year at most. A draw under its least toll is mirrored above it.

**Crises, warming and debt**

- Per cent of output lost for each degree, in eight centuries of ten: 2.2 to 3.5 where societies adapt, 12 to 20 where they adapt badly, 20 to 30 where crises set each other off. No draw goes under 0.7 of the low end or over 1.3 times the high one.
- Under the last two assumptions each degree above 2 costs 50% more, reached over 0.5 of a degree.
- How far the world’s total of conflicts and coups follows the share of people in a crisis: 0, 0.5 and 1 for the three assumptions, up to 3 times the usual.
- How much of what a country gains in income still shields it from storms and floods: 1, 0.5 and 0. For floods 0.6 of that. Income counts as 0.2 of the start at least.
- The income under which people cannot escape a heat above 29 °C: $10,000, $25,000, and nobody can under the last assumption.
- A new conflict goes on to cost 8% of income and a coup 3.5%, in a country of 20,000,000 people, a fifth of what is left each year. They weigh with the fourth root of the people, between 0.35 and 1.25.
- What these cost in a usual year of the record is given back: 0.03% of income in a country of 20 million at the frontier, and 0.12% more for each step of e below it, up to 2.5 steps.
- A country grows back to its best year at 0.1 of the fitted pace until 10 years have passed, and at the whole pace after.
- For 3 years a new conflict adds 0.7 to the log-odds of a coup, and a fall of output over 7% adds 0.3 to those of a conflict and 0.3 to those of a coup. A year after a new conflict is bad with a chance of 3%, and then costs 8% more, with up to 6% on top.
- A fall of output counts anew after 5 years.
- After 2031, poor countries stop catching up in 3% of the years in which they do, and begin again in 4% of the others.
- While they do not, a country keeps of what published projections add only as much as it is rich: nothing at a 20th of the income of the frontier.
- A state that owes over 75% of output fails more often: 4.5% a year times 0.4 of the way from there to 30 points more, and 0.5 of the way from 105% to 30 points more. Where people earn over $25,000 a year the chance is 0.3 of that. A failure costs 6% of output, with up to 6% on top, leaves 0.75 of the debt and spares the state for 5 years. Failures of the last 3 years raise the chance of the others by up to 4 times their share of the world’s output.
- A fight between Russia and a neighbour in NATO is 2 times likelier than the files make it, on top of them, and that addition halves every 5 years.
- Lost living conditions are those that last 10 years, and the dead those of 10 years in a row.

**Eras**

- The walk of fighting counts for 0.4 in how often a conflict becomes a war, that of wars for 0.5 in how a war lasts.

**AI and technology**

- AI takes over remote work along an S-curve 2.2 years wide, robots along one of 2.5.
- Growth from AI starts 3 years before remote work.
- Years behind the United States, but for China: 16 − 6 · (ln income − 8.5).
- Technology slows when the world grows by less than 0.5% a year, by 3 · 10 times the shortfall.
- A technology spreads along an S-curve 2.5 years wide (0.4 makes the years add up to one).
- What a technology adds to life expectancy counts for 0.4 + 0.3 · ln(income / $8,100), 0.2 at least, 1 at most.
- An escape or a takeover can come from 2 years before remote work. Its chance is spread over the years left, 5 at least.
- A takeover strikes a democracy scored over 0.5, by the weight (1.1 − score) · √people.

**If AGI has come (`agi.ts`)**

- AI has taken half of the office work it will ever take 3 to 20 years after the arrival in eight futures of ten, 7 in the middle, and never in less than 1 or more than 60. The width of the curve is that time over 3.
- Growth peaks 8 years after it begins at the earliest.
- Trials and building go 1.05 to 2.5 times faster in eight futures of ten, 1.4 in the middle.
- Medicine nobody can name adds 0 to 0.15 years of life a year in eight futures of ten, 0.04 in the middle.
- Those who find other work never get back 10% to 60% of their pay in eight futures of ten, 25% in the middle, and 90% at most.
- The dangers of AI fall by a factor e every 25 years.
- Of what the record says of graduates out of work, 0, 0.5 and 1 hold under the three assumptions.
- Lost work and lost income add to the odds of a fall for every 0.1 of workers or of income (`depressions.json`), divided by 1.6 in the logarithm.
- Lost income is counted from the best of the last 10 years.
- AI adds 0.1%, 0.65% and 1.2% a year to the chance of a man-made epidemic of 100,000 deaths under the three assumptions. The step to ten million deaths follows the power −0.6.
- Robots add 0.5 of its pace to building once they are many, and medicine nobody can name begins 5 years after the arrival.

**Lost jobs (`jobs.ts`)**

- AI takes in the end between 60% and 60% plus 35% of office jobs. Where the date of AI is drawn, they go along an S-curve 2 years wide.
- Where the date of AI is drawn, the years to half of the jobs gone: 3 in the middle, 1 to 8 in eight futures of ten.
- Of those out of work, 8% find other work each year in the middle, 3% to 18% in eight futures of ten, held between 1% and 30%.
- Output falls by 0.3 of the household income newly lost in the middle, 0.05 to 0.8 in eight futures of ten.
- Jobs outside offices go along an S-curve 2.5 years wide, from the billionth robot on. Nothing goes in a future where AI never learns office work, written as the year 2200.
- The odds that graduates out of work add to a move of democracy, counted over five years on the record, are divided by 1.6 in the logarithm.
- An office worker earns 1.5 times what another worker does.
- States raise on work between 2% of output, at an income of $2,500 and under, and 2% plus 14%, from $45,000 on.
- The state gives back 65% of lost pay where societies adapt, 45% where they adapt badly, 25% where crises set each other off, and less where it is poor.
- Work brings 65% of what households live on. The owners of the machines pay 30% of the taxes lost.

**World economy**

- The share of people of working age counts up to 72%.
- Broken trade, a shortage or lost pay is named as the cause of a slump from 1.5% of output on.
- Of a country’s usual surprise, 0.45 goes to a shock shared by its region and 0.89 to its own.
- What echoes into the next year is 15 points at most. Income a person changes by −35% to +30% a year.
- Debt, in % of output: +1.6 a year, −0.02 for each point above 60, +40 for each 1 (100%) of income lost beyond 1%, between 5 and 260. It only opens and closes stories.
- A shock lowers growth by up to 5 points.
- The fall of oil moves the growth of a seller by 8 points a year at most.

**Scarce goods**

- Share of its exports a seller loses: 0.3 in a civil war, 0.35 with a war between states on its soil, 0.2 after the worst disaster, 0.1 in the year of a coup and the next, 0.85 at most.
- What is usually missing follows the last years: 0.8 of the past, 0.2 of this one.
- A seller is named under a shortage from 1.5% of supply on.
- A loss of oil or gas matters less as the world burns less oil, down to 0.25 of today’s effect.
- After 25 years the bill for a good counts for 0.7 of itself. No good moves growth by more than 8 points in a year, and price moves under 1% count for nothing.

**Disasters and epidemics**

- A disaster kills 3 times its high toll at most, and 30% of a people. Its damage takes 40% of output at most, and 4 times that share is the year’s shock. A shock keeps 0.5 of itself a year. What has no place strikes every country, by child deaths to the power 0.25.
- The chance of a natural epidemic moves from today’s to the century’s draw over 24 years.
- The chance of a made epidemic goes on past its later value, to 1.3 of the rise.
- The dead of an epidemic fall on countries by child deaths to the power 0.25, 70% of a people at most.
- The shock of an epidemic is full at 0.4% of the world dead, and 0.6 at most.

**Fighting inside**

- Warming counts for conflict from an average of 15 °C, in full 5 °C above that; in full up to $5,000 a person, and not at all at 6 times that.
- Arrivals from wars count up to 10% of the people, and 0.8 of them a year later.
- The tilt counts to the power 0.5 in whether a conflict becomes a war.
- A divide counts by its rung, from 0 to 5: 0.1, 0.2, 0.5, 1, 2, 3.
- In whether a conflict becomes a war, last year’s battle deaths count as a logarithm less 5, from 25 up.
- In whether a war cools or stops, last year’s battle deaths count as a logarithm less 8, from 1,000 up.
- A side of a fight is an army, a foreign force, an armed or a criminal group, or a body with arms at 1 or more in the file.
- How ready a divide is to be a war, from rung 0 to 5: 0.15, 0.2, 0.45, 1, 1.5, 1.8.
- An uprising lifts the score of democracy to 0.92 at most.
- A fight’s age counts up to 10 years in how it falls quiet or stops, a war’s up to 6 in how it cools, the years a conflict has stayed small up to 15 in how it becomes a war. Of a country’s conflicts up to 4 count in how fighting falls quiet.
- A new conflict names the moves that heated its divide in the last 10 years.
- Heat of a divide: 4 when a conflict starts, one more when it is a war at once; 3 plus the level when it grows or cools; 2.6 after it faded, 1 after an agreement or self-rule, 2 after any other ending. 4 at least when it joins fighting under way, 2.6 when it falls quiet before the rest.
- The chance of a conflict to grow or cool in a year is 0.5 at most.

**Fighting between states**

- A rivalry with an organisation that is gone multiplies the chance by 0.15 at most.
- A nuclear power’s promise leaves 0.5 of the chance that a clash with another nuclear power becomes a war.
- A government put in by a victor holds no vote for 2 years.
- A shortage names the takeover of Taiwan for 3 years.
- A distant pair whose past fights are worth more than 5 needs no reason.
- The wars that allies join kill 1/2 as many in all as the first, but for one between great powers.
- Where the record of a fight under way names no toll, 1,000 a year.
- A war between the United States and China takes, in its first year, 23% of output in South Korea, 14.7% in Japan, 11% in China, 6.6% in the United States, 8% in India, 6.1% in Britain, 10.9% in the European Union and 9% elsewhere (Bloomberg Economics 2026). Any other war costs by the output of its smaller side against China’s share of the world’s, 14.7%. No country loses over 60%.
- People flee a war between states in its first two years; later years count for 0.2.

**Nuclear weapons**

- The other quarrels take up what the war in Ukraine leaves from 2026 to 2031, and move to their later level from 2050 to 2075 (years judged, both levels found by `tune.ts`).
- A general nuclear war takes 1,000 weapons, and 90% of a pair’s uses are general at most.
- The dead of each weapon of a small war stay between 0.4 of their low end and 1.4 times their high end.
- Who starves, by income: 1.5 − 0.35 · ln(income / $5,000), between 0.25 and 1.6, all scaled until they add up to the world’s share, 95% of a country at most.
- The smoke of 500 weapons cools the world by 5 °C (Toon and others 2019), 0.5 of it in the first year, and fades from the third by a factor e every 10 years. A degree of cold leaves e^(−1/6) of those with good surroundings (judged).

**Catastrophes**

- With lost output goes 0.12 · that loss of feeling safe.
- What a catastrophe took comes back by 13% a year, times e^(−1.5 · the world’s own loss).
- After a year that kills one person in 15 of the world, stories and dates wait 12 years. A century stops when 0.5 of all people die in a year.

**Rule**

- A score of democracy stays between 0.01 and 0.92, and between 0.02 and 0.9 in the year of a coup.
- The year’s luck with democracy is shaped like score^0.8 · (1 − score)^1.5, 0.12 of its highest at least, with tails of 1.6 degrees of freedom at least, 0.35 at most in a year (as in the fit).
- A slump is a fall of income of more than 4.5% in one of the last three years, and a coup counts for the 3 years after it, as in the fit.
- The world’s wave moves a country by 1.3 times itself at a score of 0.9 / 2, and less towards both ends (as in the fit).
- The mark that a move of democracy is held against follows by 0.04 of the distance a year. Under a score of 0.35, after a protest in the last two years, a move is an uprising.
- The ruling bloc’s votes move by 4 times the growth of the last two years, between −0.35 and +0.25, less 0.4; every bloc’s by a luck of 0.4. This counts in full 0.25 above a score of 0.25, and not at all under it, where the rulers gain 0.05 and the others lose 0.02. No bloc falls under 0.5%.
- Nobody votes in a year that kills over 10% of a people, nor for three years after a catastrophe that took over 0.2 of output in logarithms, while its shock is above 0.2.
- Of the votes that change nothing 0.25 are told.

**The sides’ moves**

- Heat of a divide: a bargain moves it by −0.22, a campaign by +0.03, a protest by +0.3, repression by +0.18, a split by +0.05.
- Strain of a year: 0.12, plus 4 times a fall of income, 0.25 with fighting, 0.12 after a coup, 0.12 in a year of elections, 0.15 times the shock, 0.1 with a war next door, and a luck of 0.15.
- Heat returns to the file’s rung by 0.12 of the distance a year. The rung drifts by 0.02 · trend a year for 20 years. For 12 years after a settlement heat falls by 0.1 more.
- A side moves in a year with a chance of 0.05 + 0.025 · heat + 0.25 · strain. The first side moves in 0.5 of cases.
- At peace a side fights 0.25 as often as its habits say, and heat stays under 3.8. No side settles under a heat of 1.2. In open fighting heat is 4 at least and 5.4 at most.

**Health and births**

- The luck with life expectancy shrinks no further from 75 + 10 years on.
- Within 3 years of life, or 30% of child deaths, of the line of the healthiest a poor country gains on it in step with what is left.
- How far a country outgrows the average person’s is an average that moves by 10% a year towards the growth of the year.
- Child deaths move by −16% to +12% in a year.
- Life expectancy stays between 35 and 104.
- Under 2.1 births a woman the luck of a country is 0.035 a year, and births stay between 0.6 and 2.3.
- Births make up 0.03 of the distance to the country’s plain path each year.
- Those who die under five have lived 1.2 years, the newborn 0.5 of a year at the end of their first.
- A country’s plain path of births rises by 1% a year at most. A rate of dying counts as 1.2 a year at most, and a country keeps 100 people at least.

**Moves of people**

- Net migration stays between −3% and +5% of a people a year, 6% after arrivals and departures are matched, by a factor of 10 at most.
- Of the refugees abroad 0.98 are still counted as refugees a year later.
- In a year 6% of a people flee at most, with a luck of 0.7.
- Coming and going takes 1.6% of a sending country’s people a year at most.
- A country in peace counts as poor for those who leave it under 46% of the income of the 13th richest ($30,000 in 2019).
- The peak of the ages of movers: 21.04 for all, 20.04 for those who arrive, 22.04 for those who leave. The schedule is the United Nations’.

**Energy, carbon and warming**

- Carbon dioxide stays between 0.01 and 60 tonnes a person a year, and starts from 0.03 at least.
- The clean share of power starts between 2% and 97%. In log-odds it stays between −6 and 4: 0.2% and 98%.
- Where nobody measured the energy a person uses at a past start: 6,400 kilowatt-hours at $8,100, and 1.35% more for each 1% more income.
- Ships and aircraft between countries gave off 0.44 billion tonnes of carbon dioxide in 1980, 0.56 in 1990 and 0.79 in 2000 (Global Carbon Budget).
- Under the limit of coal, clean power is 90% of a country’s energy at most.
- What sets China’s and India’s carbon apart from the rule in 2026 is held within 6% a year.
- A country’s luck with carbon counts for 0.6 of the fitted, and growth beyond 15% a year does not move its carbon.
- In past starts land use adds 4 billion tonnes a year throughout.
- The spread of warming per tonne is the width of the published range over 1.935. No less than 0.12 °C for 1,000 billion tonnes.
- At the top of the published cost of a degree, 12.1 points above its middle, countries stand 0.5 of the way to one cost for all.
- The cost of heat goes in a line from an average of 10 °C to 15 °C above that, and on past both, from −0.5 to 1.4 of that distance.
- Warming was 0.3 °C in 1970 and 1.37 in 2025, in ten-year averages.

**Life score and endings**

- Feeling safe stays between 0.1 and 0.95.
- The fear that battle deaths bring goes by the square root of their share. Before 1989 a conflict counts as 25 dead and a war as 1,000.
- Local warming is 0.84 °C at the start plus 1.05 for each degree of the world’s.
- A century ends in ruin with 0.5 of the people of the start or fewer, in collapse under 0.75 of the income.

**Stories and dates**

- Conditions of a story: boom over 3.5% growth in three years’ average, slump under −2%, rich over $40,000, poor under $8,000, democracy over a score of 0.45, autocracy under 0.28, ageing with over 20% aged 65, young with over 28% of adults under 25, cheap power over 75% clean at home or 70% in the world, oil in decline under 0.75 of today’s use, debt over 85% of output, living well with every part of the score over 0.6, a warm world from 2 °C and a hot one from 3 °C, as cooled by smoke that year.
- A protest counts for 2 years, a coup for 3, a settlement for 6, a truce for 1.
- A shortage names last year’s blow to the whole world where the seller still feels over 0.1 of it, a slump over 0.1. A slump names a disaster that cost 1% of output or more.

**Slow dangers (`dangers.ts`)**

- Heat is counted from 0.9 °C of warming, that of 2001 to 2010. What it kills falls as a country grows rich and rises as it grows poor, between 0.25 and 1.5 times.
- A slow epidemic kills in the middle the share that HIV killed of the 6,300 million people alive half-way.
- The size of a slow epidemic has a spread of 0.7 in logarithms. It strikes in step with $12,000 over income, to the power 0.7, between 0.05 and 4 times, with a luck of 0.8 for each country, and kills 1.2% of a country a year at most.
- Lost nature costs most under $3,000 a person and least from $30,000. It and the wells begin to give out in 2,030.
- Those whom the sea has moved count as without a home for 10 years, up to 50% of a country.
- The deaths that cold no longer causes leave 20% of the usual risk of each age at least.

<!--/-->

## 17. What is left out

- **Causes that move together.** Few are linked. A failed harvest makes grain dear and famine a little likelier, but starts no war, as on the record ([Buhaug and others 2015](https://iopscience.iop.org/article/10.1088/1748-9326/10/12/125015)). How AI, climate and conflict act on each other is mostly missing. Countries touch each other through neighbours at war, refugees, <!--=count.goods-->nine<!--/--> goods, trade broken by a war, allies, epidemics and world slumps, and nothing else.
- **Fighting without a state in it.** Conflicts between armed groups and violence against civilians only show through the country files.
- **Inequality within a country, and who is shut out of power,** never change.
- **Trade and finance** beyond those goods, what states owe and one shock shared by all. A bank that fails, a currency that falls and a government that saves have no place.
- **Minerals and soil.** Nothing runs out here but land, groundwater and some services of nature.
- **The electricity of robots, and that of data centres where AI does not explode.** It is inside the energy that output needs, and is not told apart. <!--=datacentres.sentence-->Data centres took 1.5% of the world’s power in 2024. The International Energy Agency [expects](https://www.iea.org/reports/energy-and-ai/energy-demand-from-ai) nearly 3% in 2030, and up to 4.4% in 2035 in its highest case.<!--/--> Nobody has published such a figure for robots.
- **The mix of energy.** Each country has one share of clean power. Coal, oil and gas are told apart for the world only; power lines, cars and heating are not modelled.
- **The sea, water and cities.** Warming acts on output, on the share of people in extreme heat, on floods, storms and droughts, on the swings of the world’s harvest and on new conflicts. The rise of the sea moves people but floods no city and costs no output, and wells that give out raise no price of grain. The harvest is one number for the world, so a local drought makes no famine by itself. Seasons are missing.
- **Hunger short of famine** is inside child deaths. A famine kills 100,000, or 2% of the people where that is less, or is not told.
- **New states and moved borders.** The map of 2025 stays. A war can have a winner, and a government can fall to an invader, but no land changes hands, and nobody occupies a country for years. Taiwan alone can come under another state.
- **What happens after a bomb falls.** Any use of a nuclear weapon ends that war at once, without a winner. After more than a few weapons the two lose the chance of a fight that is their own, and the rest falls with the output both have lost, and comes back with it (judged).
- **What epidemics depend on.** The chance of a fast one rises with the calendar, not with the travel, farms or health care of the future at hand.
- **What oil money pays for.** A seller of oil loses its exports as the world stops burning it, and not the salaries, buildings and imports that they pay for. Foreign workers go on coming to the Gulf at the pace of today, however little the oil earns.
- **What leaving does to a country**, the refugees of 2025, and those of conflicts below 1,000 deaths a year.
- **Far allies.** A pact with a country that is neither one of the five nor beside the enemy changes how often a fight starts, not who fights.
- **New nuclear powers.** The nine of today stay nine, with the stockpiles of 2026.
- **Countries under 300,000 people.**

## 18. Rebuild everything, in order

Run from the root of the repository. The Python scripts need [uv](https://docs.astral.sh/uv/), which installs the pinned packages. `<raw>` is the folder of downloads listed in [data.md](data.md); `<work>` a folder outside the repository.

```sh
node --experimental-strip-types scripts/century/near.ts <work>  # borders.csv, near.csv
uv run scripts/century/seen.py --raw <raw>/ucdp26 --out src/data/century/seen-2026.json  # until UCDP's final count, June 2027
uv run scripts/century/panel.py --raw <raw> --out <work>/panel.csv  # reads between.json
uv run scripts/century/long_run.py --raw <raw> --out src/data/century/long-run.json
uv run scripts/century/income_health.py --panel <work>/panel.csv --out src/data/century/edges.json  # read by fit.py
uv run scripts/century/energy_income.py --raw <raw> --panel <work>/panel.csv --out src/data/century/energy.json
uv run scripts/century/disasters.py --deaths <raw>/emdat/deaths.csv --exposure <raw>/inform/risk.csv --panel <work>/panel.csv --out src/data/century/disasters.json
uv run scripts/century/fit.py --panel <work>/panel.csv --out src/data/century/rates.json --report research/century/fit.md
uv run scripts/century/start.py --raw <raw> --panel <work>/panel.csv --out src/data/century
uv run scripts/century/debt.py --debt <raw>/imf-GGXWDG_NGDP/debt.json --history src/data/century/history.json --out research/century/debt.md  # a report
uv run scripts/century/fund.py --raw <raw> --panel <work>/panel.csv --out src/data/century/fund.json
uv run scripts/century/pairs.py --raw <raw> --panel <work>/panel.csv --out src/data/century/pairs.json --report research/century/pairs.md
# then fit.py, start.py and pairs.py once more, each with --starts 1985,1995,2005,2010: without it they take these years out of rates.json and pairs.json
uv run scripts/century/arrivals.py --panel <work>/panel.csv --migrants src/data/atlas/society/migration.json.gz --report research/century/arrivals.md  # a report
uv run scripts/century/hosts.py --panel <work>/panel.csv --work src/data/century/origins-work.json --crime src/data/century/origins-crime.json --migrants src/data/atlas/society/migration.json.gz --out src/data/century/hosts.json  # after origins_work.py and origins_crime.py
uv run scripts/century/workers.py --raw <raw> --migrants src/data/atlas/society/migration.json.gz --out src/data/century/workers.json
node --experimental-strip-types scripts/century/goods.ts <raw>/avgtemp/t.csv <raw>/gdp-usd
node --experimental-strip-types scripts/century/where.ts --write  # where.json, from the maps of the atlas
node --experimental-strip-types scripts/century/judgement.ts <readings.json>  # without a file it only writes the panels again
uv run --with pandas==2.3.3 --with country-converter==1.3.1 python scripts/century/ssp.py <raw>/ssp/SSP_database_2025.csv.gz
node --experimental-strip-types scripts/century/tune.ts  # also after any change of a country file or of the engine
node --experimental-strip-types scripts/century/tune.ts --growth --runs 30  # only for new sources of growth: it hands back what scars, warming and the slow dangers take (section 4)
uv run scripts/century/rival.py --panel <work>/panel.csv --out src/data/century/rival.json
uv run scripts/century/un.py --revision <wpp2000> --out src/data/century/world/un-2000.json  # <wpp2000>: the two files named at the head of un.py
node --experimental-strip-types scripts/century/replay.ts --runs 1000 --write
node --experimental-strip-types scripts/century/published.ts 1000
node --experimental-strip-types scripts/century/recalibrate.ts 400 2  # recalibrated.json
node --experimental-strip-types scripts/century/nested.ts --version <number> --name "<what changed>" --runs 200  # nested.json, once for each new version: the last is the one in use
node --experimental-strip-types scripts/century/pass.ts --workers 13  # every future once, for futures.json, spread.json, middle.json, ahead.json, levels.json, ends.json, parts.json, behind.json, worst.json and telling/shares.json: an hour and a half. --only levels,ends counts some of them
node --experimental-strip-types scripts/century/pass.ts --workers 13 --only worst  # worst.json alone, some half an hour: every kind of catastrophe with its dead, how the wars of today end, the civil wars of each country, the wars of each pair, the shortages, and each country in its bad futures
node --experimental-strip-types scripts/century/pass.ts --workers 13 --only spared  # levels-without.json, only after a change of what is not a slow danger
node --experimental-strip-types scripts/century/pass.ts --workers 13 --only drawn  # middle-drawn.json, the futures that draw the year of AI, after tune.ts
node --experimental-strip-types scripts/century/tests.ts 240 9 --write  # tests.json, the tests of tests.md, after replay.ts
node --experimental-strip-types scripts/century/dangers.ts 300 9 --write  # dangers-tests.json, tests 15 to 22 of tests.md, with and without the slow dangers
node --experimental-strip-types scripts/century/healing.ts  # healing.json, what a fall of output leaves after ten, twenty and thirty years
node --experimental-strip-types scripts/century/choose.ts  # only to choose anew the futures to write out
node --experimental-strip-types scripts/century/slope.ts 300 3  # slope.json
node --experimental-strip-types scripts/century/apart.ts 200  # apart.json
node --experimental-strip-types scripts/century/heat.ts 200  # heat.json
node --experimental-strip-types scripts/century/halves.ts --runs 120
node --experimental-strip-types scripts/century/first-lives.ts  # also after a history has been written
node --experimental-strip-types scripts/century/africa.ts 300  # a report
uv run scripts/century/pressure.py --raw <raw> --panel <work>/panel.csv --report research/century/pressure.md  # reads spread.json
node --experimental-strip-types scripts/century/weights.ts 1000 3
node --experimental-strip-types scripts/century/hinges.ts 1000 200 5
node --experimental-strip-types scripts/century/hinges-average.ts 200 4  # added to hinges.json
uv run scripts/century/bets.py --panel <work>/panel.csv --views <raw>/views/views.json --seen <raw>/views/seen.json --out src/data/century/bets-rivals.json
node --experimental-strip-types scripts/century/bets.ts  # after replay.ts. Refuses to write once 2027 has begun
node --experimental-strip-types scripts/century/ifs.ts
node --experimental-strip-types scripts/century/titles.ts  # reads telling/shares.json. Also after any change of the words
node --experimental-strip-types scripts/century/shelf.ts  # after any change of the futures or of the words
node --experimental-strip-types scripts/century/ai.ts 10000 7  # ai.json, for the page on AI and jobs
node --experimental-strip-types scripts/century/lucks.ts  # after ifs.ts: whether it was luck, for the events that the written histories offer to take out
node --experimental-strip-types scripts/century/guide.ts  # the numbers of this guide, of the method page and of limits.ts. --check only compares them
node --experimental-strip-types scripts/century/replay.ts --words  # last: prints the limits in replay.md and fresh.md, and runs nothing
```

**Runs that only count.** Most of these scripts run the engine with `quiet`, which leaves out what the named groups do between the great events, and the slumps. In 300 futures run both ways, conflicts, coups, wars, famines, the dead, the people and the income of 2100 came to within 2% of each other. The gains of democracy that a crowd forced are then counted among the others and not as uprisings. The same number is another future in a quiet run, so the 10,000 futures, the histories and the lives are full runs.
