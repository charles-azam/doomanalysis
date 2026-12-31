# Start here

[Website](https://doomanalysis.com/) · [Commands](README.md) · [Repository rules](AGENTS.md) · [Research methods](research/methodology.md) · [Research index](research/README.md)

Check the latest commit and the working tree first. This page says what the site is, which decisions hold, and where to read next.

## What the site is

It has two parts.

- **Century** simulates 177 countries, a year at a time, from 2026 to 2100, 10,000 times. A percentage is the share of futures in which a thing happens. The record sets the chance of what it can count, such as wars and coups. What no record can count is judged by Claude and by panels of forecasters, half and half. Every future assumes that AI can do most office work by the end of 2027, and draws how fast it spreads ([the rules](research/century/agi.md)). A future is read by the worst of five levels it reaches. How societies answer to crises cannot be measured, so the same futures are run under three assumptions and the site gives the range. [The engine guide](research/century/engine.md) gives every rule, its evidence and its test on the past.
- **The atlas** shows the world today: statistics since 1960, trade, natural resources, societies and industries, each figure with its source.

The country files in `src/data/century/countries/` serve both: the Divides pages show them and the engine reads them. Nothing else on an atlas page moves a future until the data of Century is rebuilt.

## The menu

| Word | Address | Pages under it |
|---|---|---|
| The future | `/` | Read a century, One life, What if, Test your guess, AI and jobs, all under `/century/` |
| The world today | `/today/` | One map of every country, year by year, then every subject of the atlas under seven headings. A country opens its own page, `/countries/<name>/` |
| Method | `/method/` | How Century works and what it leaves out, in two minutes. Every test, judgment, source and equation is under `/method/details/` |

The menu is in `src/model/site-navigation.ts`. The list of subjects is in `src/model/subjects.ts`: a page of the atlas belongs to one subject, and the line under the menu is made from that list. A new page needs a place in it.

Retired addresses are redirected in `worker/index.ts`, each straight to its last destination.

## Paths to try after a change

| Start | What to try | What to keep |
|---|---|---|
| [The front page](https://doomanalysis.com/) | Read how people live in 2100, pass over a country on the six maps, then press a catastrophe. Watch the events pass under the globe, and press one | The counts come from `src/data/century/ends.json`, for the page and for the picture of a shared link. Only the globe and the list under it show a single future: everything else on the page counts all of them. The bad futures, the catastrophes, the civil wars and the wars between states come from `worst.json`, where a future that ends counts as the worst. All-out means deadlier than the war in Ukraine so far, by the same count (`src/model/century/fights.ts`). The squares, the globe and the maps share one scale. The three assumptions stand together |
| [One future](https://doomanalysis.com/century/focus/) | Press Another future, then a mark of the timeline | The 250 to 450 events that matter in one future, with what led to each (`src/model/century/chronicle.ts`); the film stops at the heaviest of them. The wars of today end in their own way in each future (`src/model/century/fights.ts`), and machines take jobs at their own pace (`idle.ts`). `?future=13&year=2083&killed=682000` opens on one catastrophe |
| [2027](https://doomanalysis.com/century/2027/) | Open a prediction, then its sources | `src/data/year-2027.json` was closed on 31 December 2026 and a test holds its fingerprint: never change it, even to correct it. What came goes into `src/data/year-2027-came.json`, with a source, and the page counts the score. A chance is Claude’s reading of the news and says so; the simulation, the record and other forecasters stand beside it |
| [A century](https://doomanalysis.com/century/) | Open an event, take it out, compare the two worlds | Every event leads to its causes in that future and to a source of today |
| [One life](https://doomanalysis.com/century/you/) | Choose a year and a country, then share the link | The title of the shared link says whose life it is |
| [Test your guess](https://doomanalysis.com/century/2000/) | Name five countries, then read the scores | The engine starts with what was known then |
| [The world today](https://doomanalysis.com/today/) | Pass over a country, press it, play the years, choose another statistic | A colour keeps its meaning from year to year. 2026 is estimated, and what comes after it is simulated and says so |
| [France and China](https://doomanalysis.com/economy/?country=FRA&partner=CHN) | Sort the products by balance, then look at [France’s crude oil](https://doomanalysis.com/economy/?country=FRA&product=2709&flow=imports) | Product trade and total goods can have different years and definitions |
| [Planet](https://doomanalysis.com/planet/) | Compare [Egypt’s water](https://doomanalysis.com/planet/water/?country=EGY) and [Chile’s minerals](https://doomanalysis.com/planet/minerals/?country=CHL) | A resource, what can be extracted and what is produced are three things |
| [Divides](https://doomanalysis.com/societies/divides/) | Open a country, a divide and its sources | Organisations act, communities do not. How far a divide has gone is a judgment and says so |
| [Industries](https://doomanalysis.com/industries/) | Compare [steel](https://doomanalysis.com/industries/steel/) and [chips](https://doomanalysis.com/industries/semiconductors/), open a step | The change of matter, the supplier’s role, the limit and the evidence are read together |
| [Robots](https://doomanalysis.com/technologies/robotics/) | Compare shipments, then inspect a component | The ability index is invented and says so |

## Decisions that hold

- **Short to enter, deep to explore.** The useful picture and its measure come first. Methods, limits and calculations stand at the point of use or one action away. One page per industry.
- **One look.** Computer Modern serif, restrained colour, thin rules, proportionate bars, precise units, sensible missing values.
- **Several kinds of reader.** A specialist can check a number quickly. A newcomer sees which part to investigate.
- **Competing routes get equal care.** The first example never stands for the whole field.
- **Real scale.** Units, dates and a comparison the reader knows. An invented index, an assumption or a scenario is marked where its result is read.
- **Named actors.** Sides of a conflict are organisations with sources, never a people or a faith.
- **Judged is said to be judged.** So is what a language model wrote.

## Where to read next

| Task | Read |
|---|---|
| Change the engine or a country file | [The engine guide](research/century/engine.md), then its section 18 for the order of a rebuild, about four hours |
| Know what the forecast had to pass, and how it did | [The tests](research/century/tests.md), written before the engine they judge. Their limits do not move |
| See what is wrong with the engine | [What to correct next](research/century/next.md) |
| Know which slow dangers it holds, and which were left out | [The ranking and its sources](research/century/dangers.md) |
| Write or repair a history | [The brief for written histories](research/century/books.md) and [the brief for told ones](research/century/telling-general.md) |
| Add a country file | [How a country is researched](research/century/country-research.md) |
| Refresh an observation or add a production route | [Methods and contributor guide](research/methodology.md) and [the commands](README.md#world-atlas-and-industries) |
| Know what the source files cover | [The coverage guides](research/README.md#the-present-world) |
| Correct a quote from Wikipedia | [Who controls each step](README.md#who-controls-each-step-quotes-from-wikipedia) |

After a change of the engine, `tests/century-stamps.test.ts` names every result that another engine made.

## What was retired

The twenty histories written by hand told the futures of the engine before 26 December 2026. A future with the same number is another one today, so they were taken down. They are in the history of the repository, at commit `1d56278`.

The forecast made from Wikipedia and the decision model Jev is under the tag [`v0.4`](https://github.com/charles-azam/doomanalysis/tree/v0.4), with its data, commands and research, and with the working papers for a successor. Nothing in the tree reads it.

This repository is public. Keep durable decisions, methods, sources and limits here. Keep private conversations, personal details, local paths, credentials and raw source archives out.
