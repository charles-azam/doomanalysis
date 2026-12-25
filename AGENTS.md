# Doom Analysis: context for agents

Read [HANDOFF.md](HANDOFF.md) first for the current site, recent decisions and where to resume.
[README.md](README.md) lists commands. [Research methods](research/methodology.md) covers the atlas,
evidence, diagrams and tests. [The research index](research/README.md) links the source coverage guides.

## Current direction · 22 December 2026

- World (`/world/`) opens on global statistics. Economy, Planet and Societies belong to World.
  Economy has its own trade map, profiles and dependencies. Keep country selection local to its subject.
- Industries (`/industries/`) includes Robotics (`/technologies/robotics/`) and Defence (`/industries/defense/`).
  Keep each industry on a single page. Provide alternative supply routes and explain how things work.
  Keep the overview compact, the detail close to the selected step and the sources visible.
  See [the production guide](research/methodology.md#adding-or-revising-one-route).
- Century (`/century/`, added 23 December 2026) simulates 177 countries to 2100 and tells each run as a history written in 2100.
  Statistics fitted on the record decide how often things happen, and accounting decides what is possible. Claude wrote the country files
  and the sentences. What no record holds follows Claude’s readings in half of the centuries and panels of forecasters in the other half.
  It uses no Jev. Read [the engine guide](research/century/engine.md) first.
  Sides of a conflict are named organisations with sources, never a people or a faith. No jokes about victims, no living person in a future.
  Hand-edited in `src/data/century/`: `countries/`, `telling/`, `books/`, `endings.json`, `rebels.json`, `claims.json`, `between.json`, `empires.json`, `famines.json`, `projections.json`, `emitters.json`, `film-lines.json`, `film-stops.json`
  and `world/` but for `un-2000.json`, each with its sources. The other data files there come from scripts.
  The forecasters’ figures are typed in `scripts/century/panels.ts`.
- Futures stays at `/`. Its country comparison is `/country-futures/`. The published forecast uses Wikipedia
  and Jev through 2100. The forecast-specific instructions below apply to this model.
  The atlas and industry pages use separately cited research. Keep these out of Jev’s inputs.
- [The forecasting agenda](research/forecasting/README.md) is a proposal for discussion.
  The next open question is how to measure prosperity and test a model against historical observations.
  Preserve the published model during this discussion.
- This repository is public. Record methods, evidence, decisions and limits. Keep personal notes, conversations,
  credentials, account information, raw download caches and machine-specific paths out of commits.

## Why it exists

The project asks whether progress in AI will translate into abundance and what could prevent it.
Investigate energy, resource and environmental constraints alongside technical progress, institutions
and delivery times. Make the evidence, assumptions, calculations and judgments independently inspectable.

## How to ship

- Contributors with write access merge into `main` on their own, without waiting for Charles: open a pull request
  and merge it, or push to `main` directly, once the checks below pass.
- Checks before merging: `npm test`, `npx tsc --noEmit`, `npm run build`, `npx wrangler deploy --dry-run`.
- `main` is what goes live: every push to `main` triggers a Cloudflare Workers Build (`npm run build`, then
  `npx wrangler deploy`) that deploys the Worker `doom` within a few minutes. Build logs are in the Cloudflare
  dashboard under Workers & Pages → doom → Deployments. Never run `wrangler deploy` by hand; the next Git build
  overwrites it.
- Nothing goes live with a made-up chance. `DOOM_MOCK=1` (`npm run dev:mock`) fills the pages with invented answers
  and a red banner, for previews only. A page built without it shows only what Jev answered.
- Never edit by hand `src/data/answers/*.json`, `src/data/model.json`, `src/data/world/tables.json`,
  `src/data/world/countries.json`, `src/data/deep/catalogue.json`, `src/data/deep/proposals.json`,
  `src/data/deep/model.json` or `public/deep/`: they come from `npm run judge`, `npm run simulate`, `npm run tables`,
  `npm run catalogue`, `npm run propose` and `npm run futures`. A fact in `src/data/chains/*.json` may be edited by hand only as a quote copied from
  Wikipedia, and `npm run chain` must accept it.
- Show visual changes in the local preview (`npm run dev`) before shipping.

## The rebuild of 5 December 2026 (v0.4), decided by Charles

The earlier version relied on judgments across 76 cards that were difficult for readers to check.
The replacement makes each input and the calculation behind each result inspectable.

- **Forecast sources.** Use verbatim English Wikipedia sentences and table rows for the chains. Jev supplies the
  probabilities. Keep exceptions for forecast inputs explicit in `src/data/outside.ts` (Artificial Analysis Progress Index).
- **Technology research (13 December 2026).** Charles approved publishing separately labelled research alongside
  the forecasts. Cite primary studies, industry statistics, manufacturer specifications and company reports at
  the figures they support. Identify the source, distinguish targets from results and mark hypothetical calculations.
  The robotics data and sources live in `src/data/robotics.ts` (`/technologies/robotics/`). Keep this material separate
  from Jev's requests and from the simulation. The research page can display existing Jev answers.
- **Technology pages (16 December 2026).** Keep each technology on a single page. Lead with measured
  capabilities, companies and market shares. Give a few order-of-magnitude scenarios with their assumptions.
  Use short headings and compact comparisons. Omit the question-led introduction and separate research pages.
- **Data apart from reasoning.** "We should distinguish the data we use and the reasoning we use." The data layer
  is quotes plus arithmetic a reader can redo. Whatever a model wrote is said to be so on the page.
- **When Wikipedia has no figure, say so.** Nothing is estimated in its place (`missing` in the chain files).
- **Rank, don't pick.** His examples are not the spec: "you put copper because I talked about copper, but maybe
  there are things that are way more important". Every box of a chain carries the same kinds of figure, and code
  ranks the boxes.
- **No small interactivity.** He rejected sliders ("interactivity for nothing", "nobody is surprised with a slider")
  and toggles. What he wants is "seeing the world or seeing the future in some way that is very ambitious… we need
  to surprise them", because "people only want to live within their ChatGPT window" and the site must go deep to
  be read at all. He chose the centrepiece: a future is dealt to each visitor. A static schema of dependencies per
  domain is fine. One slider is wanted (6 December 2026): through the years of the future being played, "back to
  today, all the way to 2100", with a picker for any future's number and another future at the end.
- **World first, then countries.** Countries entered the futures on 6 December 2026, as places (below).
- v0.3 is the Git tag `v0.3`. Its addresses redirect (`worker/index.ts`).

## Places in the futures (6 December 2026, decided by Charles)

He asked for "a globe with some great places to live in and awful places" in each future, a chain of events with
places ("war with that country… lost access to energy… climate disaster"), each country's population, how happy
its people are and why doom reached it, and the state of every country visible without a click ("clicking only
gives more information"). Then he set the yardstick:

- **Country grades** describe how a woman in a low- or middle-income household lives today and in 2100.
  Use the same absolute scale everywhere (`src/data/living.ts`) — great, good, hard, harsh, unlivable.
  The assessment includes environmental hazards, economic conditions, health, safety and women’s rights.
- **"Momentum is also important"**: each country's request carries the trends Wikipedia gives (growth 2013–2025,
  maternal deaths since 1985, change in human development and fragility), and Jev is told to count where the
  country is heading.
- **Her life, from Wikipedia** (`src/data/world/country-tables.ts`, Charles: "take data from the associated
  wikipedia page, as well as any other relevant data for how people live"): genital mutilation (the prevalence the
  article's infobox lists for ages 15–49 and 0–14, each country's paragraph, the law), child marriage, rape in
  marriage, polygamy, abortion, women's literacy and life expectancy, the gender gap since 2006, maternal and
  under-five deaths; then her household: safe water, poverty, median income, inequality (Gini, inequality-adjusted
  HDI). The country card shows them in two groups, hers first. Jev re-answered every country with them.
- The questions (`src/data/place-questions.ts`, `npm run judge -- --set places`, answers in
  `src/data/answers/places.json`): per cause, where the chain of events starts (for climate, where it strikes
  hardest: asked where it starts, Jev named the emitters); per country of at least a million people, her grade
  today and in 2100 under each world outcome short of doom, struck or spared, eleven picks in one request.
- In a future (`src/model/dress.ts`): a catastrophe's place is drawn from Jev's pick; a country is struck by a
  catastrophe of level 2 or more that names it; each country's 2100 grade is drawn on its own, leaving out grades
  Jev gave under 3% (its floor: about 1% on most grades it does not believe). One luck shared by every country was
  tried and dropped: in a few futures in a hundred it put every country on its best grade, even in a collapse. On the home globe: her life today at
  the start, struck countries in red as the film runs, 2100 grades at the end; a click opens the country's card.
- The published forecast has no general migration accounting model. The observed migration data are under Societies.
- The card's label for genital cutting is "Special discrimination towards women" (Charles, 6 December 2026: the
  article's name was "a little bit too much"). The quotes stay word for word.

## Deep futures (6 December 2026, decided by Charles)

He asked for futures "way more developed, meaning that each year something should happen, or not": wars between
countries, breakthroughs made by named countries and "shared with other countries or not, or at least sold", "all
kinds of diseases" (a list of the diseases to cure), states breaking down, and countries feeling what happens to the
others: in a Russia–China nuclear war, "I don't see how Europe stays perfectly blue while the others are
suffering". "Go deep. Take your time. Surprise me." His rules:

- **Wikipedia, Jev, arithmetic.** "Every data point comes from Wikipedia. The core of what we are doing is
  Wikipedia, Jev, and simple order-of-magnitude computations." A cross probability comes from Jev or from a
  computation simple enough to state; "for any data we need that we are missing, we'll be asking Jev". Most text on
  the site is Wikipedia's own: each thing is shown with the opening of its article ("I'm a huge Wikipedia nerd").
- **Re-runnable.** Part of the result is "deterministically written based on simple but clear and correct
  reasoning, and the rest is based on one model that can be swapped". The following commands rebuild it from the pinned
  revisions: `npm run catalogue`, `npm run propose`, `npm run catalogue` again, `npm run judge -- --set deep`,
  `npm run futures`.
- **Research and review.** GPT-6 Luna
  (`openai/gpt-6-luna` through OpenRouter, `judge/luna.ts`) does two jobs and gives no number:
  - `npm run propose` (`src/data/deep/proposals.json`): it names wars between two states that no list holds, and for
    each technology the countries that lead it. Each enters only with sentences it copied from the Wikipedia
    article, found there character for character by code; its own words are kept nowhere. A war it proposed says
    so on `/events/`.
  - `npm run review -- --set <set>` (`research/v0.5/review-<set>.md`): it reads the answers whose forms disagree
    most and says whether a form looks misread. Its first reading of the world set found opposites that were not
    exact negations ("at the end of 2050" against "before the end of 2050", "ruin" against "lastingly ruin"); they
    were reworded and the world set asked again (P(doom) 21.1% → 20.0%, part of it Jev's sampling noise).
- **Five hundred detailed futures.** The release uses two forms of each reach question for 500 futures.
  Keep the number of futures separate from the number of judgments requested for each.
- **Absolute grades.** A country’s 2100 grade is the one Jev finds likeliest for its case, with no draw.
- **Show the interdependencies** (climate leading to war, one country shutting down and the others): arcs on the
  globes, "what leads to what" on `/events/`, "reached most often by events in" on `/country-futures/`.

How it works:

- **Catalogue** (`npm run catalogue`, `src/data/deep/sources.ts`, readers in `src/model/catalogue.ts`): the emerging
  technologies of "List of emerging technologies"; causes of death from "List of causes of death by rate" (injuries
  left out, under 0.5 deaths per 100,000 a year left out); "Eradication of infectious diseases"; wars between two
  states (territorial disputes, the war chain's boxes, every pair of nuclear powers in no common alliance); a
  breakdown for every country asked; the climate tipping elements; a supply cut wherever one country holds half of a
  box. What joins countries: land borders, military alliances, leading trade partners, research spending, warheads.
- **Jev, once** (`src/data/deep/questions.ts`, `src/data/answers/deep.json`), in stages: what is already so in
  2025; the chance by 2035, 2050 and 2100 with and without superintelligence (of the end, for what is already so);
  a technology's first country and how it spreads; cross effects chosen by rule (`deepLinks`); each country's
  grade in 2100 by world outcome × ruined / at war / touched / spared × new technologies early / late.
- **Simulation** (`src/model/deep.ts`): yearly chances on top of the skeleton's futures, scaled until each thing
  happens as often as Jev said. A skeleton catastrophe of war or civil war happens through a war or breakdown of
  the catalogue: one under way grows into it, else (from level 2) a new one is drawn by Jev's chances. Size rules: a
  war of 10% of humanity needs two nuclear powers; a war or breakdown of 1% needs 1% of humanity among its people.
  Of several cross effects on one thing that have happened, only the strongest raise and the strongest lowering
  count: Jev judged each pair alone, and multiplied together they made wars snowball (55 a future, a war between
  Canada and the United States in 52% of futures where Jev said at most 12%; now 36 and 13%). Scaling never sets a
  stretch of years to zero (a zero cannot be raised again), and up to 2035 the chances with superintelligence take
  the scaling of the world without it, for futures where it comes before 2035.
- **Jev in every future** (`src/data/deep/reach.ts`, `src/data/answers/reach.json`, kept by a hash of the request):
  how far each war, breakdown, cut and catastrophe reaches the countries code lists (neighbours, allies, trade
  partners; everyone for 10% of humanity or more), with the history of that future, twenty countries a request.
  A request carries the places' rows of borders and trade, and a listed country's trade row only where it names a
  place. Estimate a new run from actual request sizes and cache hits.
- **Fates** (`src/model/chronicle.ts`): the likeliest of Jev's answers for each country's case. Output:
  `public/deep/futures/<n>.json`, `public/deep/catalogue.json`, `public/deep/countries.json`.

## Local news (6 December 2026, decided by Charles)

"I hope the calendar will be more full of local data and local things happening. It could be good or bad. For
instance, debt crisis in France, Nigeria, reducing malaria." Then: "every country, when going on that page, should
feel like, okay, we know your situation and your internal struggles… that website was written by a guy from
Colombia because I'm from Colombia, and I recognize some local problems."

- **Families asked of every country** (`src/data/deep/local.ts`): debt, prices and jobs, malaria, HIV, tuberculosis and
  cholera, hunger, migration, power and the internet, rule (coups, corruption, press freedom), school, crime, heat,
  water and floods. Each has its own
  Wikipedia tables (in `src/data/world/country-tables.ts` with `local: true`: shown folded on the country card, never
  sent with the country's grade, so the grades Jev gave stay as asked). Each also has the country's own article on
  the subject ("Economy of France", else the next title listed), whose matching sentences are quoted. Each event has
  rules for the countries it is asked of, any one enough: a figure in a table ("debt above 90% of GDP"), or, for
  malaria, tuberculosis and cholera, which have no table by country, the article naming them. No malaria event in
  Norway; none either where a sentence says the country is free of it ("In 2024, Egypt was officially certified as
  malaria-free", in its own article or in "Eradication of malaria"): asked there, Jev gave China, certified in
  2021, a 43% chance of being certified by 2035. The catalogue lists each country left out and why. Sonnet agents found the
  tables and checked each with the site's reader (`scripts/try-table.ts`); their findings are in
  `research/v0.5/local/`. Events whose tone would be a political judgment were left out (a share of residents born
  abroad). The events are statements with {year}, never figures.
- **Each country's own struggles** (`src/data/deep/struggles.json`, from `npm run struggles`): research agents read
  each country's Wikipedia articles and proposed its named struggles: the ELN in Colombia, pension strikes in France.
  The raw proposals are in `research/v0.5/struggles/proposed.json`; a second agent checked each title and tone
  against its statements (`review.json`, applied by the same command). Each enters only with whole sentences found
  character for character in the article, pinned to the revision read. Tone is how a low or middle-class woman lives
  there, never politics: a political event that is not clearly good or bad for her (an independence referendum, an
  election annulled) stays, grey, with the tone `neutral`.
- **Jev**: one request per family and country, every event by 2035, 2050 and 2100, with and without
  superintelligence (question kind `series`). Then, per country, how each event changes if its state breaks down or
  it goes to war, and whether the events marked `breaks` (a debt crisis, a famine, a coup) break the state. These
  are cross effects like the others.
- **Futures**: local news is simulated like every other thing. A future's file keeps it apart, one short row per event
  (`local` in `DeepFutureFile`). Each country's news and the lines Jev was sent are in `public/deep/countries/<iso3>.json`,
  fetched when the country is opened. The film lists local news under the world's events and dots the year's news
  on the globe. The country card and `/country-futures/` show what the country is going through, with Jev's chance by 2100.
- **Opposite news kept apart**: Jev gives high chances by 2035 to many events at once, so a country could see
  malaria deaths fall tenfold and malaria resurge in the same year. The pairs of events that tell opposite stories
  (`apart` in each family) happen at least five years apart in one country (`apartYears` in `src/model/deep.ts`): the
  second one's chance waits, and scaling still gives back Jev's chances. No pair holds an event that `breaks`, the
  only local events that move anything else, so the wars, breakdowns and catastrophes of a future do not change.

## Page rules (Charles's words in quotes)

Artificial Analysis (artificialanalysis.ai) is the standard.

- Charts first. Each chart has a title, one grey line (what is measured · Lower/Higher is better) and the chart.
  No prose between charts; explanations belong on the method page.
- Remove every sentence that is not necessary. No version history, no "Update: …" notes ("nobody cares").
- The method is taught by small details, not by text (Charles, 6 December 2026, on a block of definitions: "It's
  already too much text… comments are slop"). Visitors judge the site in five seconds, on the map and the future
  breaking down year by year. Who is judged is said once, in the legend under the globe ("how a woman of the low or
  middle class lives"); what a grade means shows on hover; a country where she cannot live carries a warning sign
  with a few words on why. Definitions go in a chart's grey line or on the method page.
- Don't open with one big figure ("typical analysis is not starting with one figure"). The home page opens on the
  future being played (Charles, 6 December 2026: visitors judge in five seconds, so "start with a simulation"); the
  chart of P(doom) (all futures, with and without SI, by cause) comes right after it.
- A lean first view; more appears as you scroll. Each domain keeps one colour on every chart; no emoji.
- **Every figure opens where it comes from** (Charles, 6 December 2026: "I need to be able to click on 20% to understand
  where that data comes from"; less on screen, more behind a click). On the home page each figure and cause opens a
  panel (`src/data/why.ts`, `WhyPanel.astro`, native `popover`): Jev's question word for word, the option or what was
  taken as given, its answer in each form, the facts sent, then the arithmetic or the simulation.
- Home: the dealt future (a deep future: its globe, its year slider, its chronicle year by year; hovering a country
  says what has struck it) → P(doom) by 2100 and where doom starts → How it ends → How bad, and why → Over time → What leads to what → Domains.
- The chronicle (Charles, 6 December 2026: "i need to be able to pause and to click on each event… there are too many
  events"): one block per year, its weightiest events first (catastrophes, superintelligence and the other steps,
  wars, breakdowns, cuts, tipping points, cures, technologies), three per past year, more for the year being played,
  then local news by country, most populous first. "+ N more" or the year opens it in full. The film holds while the
  pointer is over the list, and stops when a line is clicked or touched.
- `/events/`: every thing of the catalogue by kind, with Jev's chances and how often it happened; then what leads
  to what.
- `/domains/`: the nine domains, each with its five highest-ranked boxes. The nav's "Domains" goes there.
- `/country-futures/` compares countries in the published forecast. Show her life today and
  in 2100 side by side, a globe each, and the people in each grade today and in 2100 ("both to see a before / after
  comparison"); how often each country is struck, its ties, and where the events that reach it start.
- `/holders/` shows the holders of forecast inputs by category.
  One card per box that someone holds, in each domain's ranking order: every holder Wikipedia names, the largest
  first, read from the whole table behind the box (`npm run tables`: the table a chain's top holder is quoted from,
  plus the company tables in `src/data/world/extra-tables.ts`), or from the sentences when there is no table. A
  globe beside the list is shaded by the category in view. A table behind several boxes is shown once.
- `/<domain>/`: the schema, the ranking, what Jev answers, the links, every quoted fact, what Wikipedia does not say.
  A box shows the figure it is ranked by and, under it, what that figure counts; a box with no such figure carries
  no rank. A formula is shown with the quoted figures in place of its names, each linking to its quote (Charles: the
  names of the variables were not worth showing); a figure quoted as it is needs no formula.
- `/method/` (Charles, 6 December 2026: "it is what I plan on reading to understand your work", then "make it as
  dense as possible"): one card per step, each a list of a term and one dense line; numbers computed from the data
  (the quotes it counts are every quote the site uses, `src/data/quoted.ts`).
- On SI, Charles cares about which domains and technologies it changes, not who gains by country.

## The model (v0.4)

- **Danger scale 0–5**, by the share of humanity that dies or lastingly loses decent living conditions:
  1 under 1% (COVID-19), 2 1–10% (World War II, about 3%), 3 10–50% (the Black Death in Europe), 4 over half,
  recovery possible, 5 doom (extinction or no recovery within a century).
- **Seven root causes**: climate and Earth systems, resources and energy, war between states, civil war and state
  breakdown, pandemics and disease, AI takeover, natural disasters and the unknown. Each future has one worst level
  and one root cause, so P(doom) is the sum of the causes.
- **Six outcomes in 2100** against 2025: abundance (nine people in ten at five times today's rich-world average),
  better (a quarter above), stagnation, decline (a quarter to a half poorer), collapse (more than twice as poor, or
  an essential lost), doom.
- **Nine chains** (`src/data/chains/<id>.json`): compute, robots, energy, materials (what a good future needs) and
  climate, war, pandemics, AI, nature (how people get hurt). A chain is boxes joined by "needs"; each box has
  holders (a country or a company, with its share of the world), measures (a formula on numbered facts: need over
  supply, years of reserves, share of humanity hit, how often) and the figures Wikipedia lacks. Every fact is a
  quote pinned to a revision. `src/model/chain.ts` ranks the boxes: in a supply chain, need over supply above 1
  first, then the largest holder's share; in a chain of harm, the share of humanity hit, then how often. A box
  with none of these figures comes last, unranked. A `need` is a demand over a supply and nothing else: a ratio
  that is not one (an efficiency, a share of a whole) must stay below 1 or it takes the first rank.
- **Questions** (`src/data/questions.ts`): superintelligence by 2030, 2040, 2100; a billion humanoid robots, energy
  abundance, a stop of leading-edge chip production; how bad the century gets; how people live in 2100; and the
  links between domains, each as "the chance of B if A happens before 2050" and "if A never happens". Every
  question is asked with and without superintelligence ("exists from 2035"), in three forms (plain, facts reversed,
  statement, scale or options turned around). Jev was deterministic when this was built; on 6 December 2026 the same
  request sent four times gave 0.39, 0.41, 0.47 and 0.42, so the forms now also average its sampling noise, and a
  run is re-run from the stored answers, not by asking again. The published answer is the average; the gap between
  forms is shown. A request carries every quote of the chains
  its question names, each sentence once (Jev reads 262,144 tokens; a request with all nine chains is about 66,000).
- **Danger levels** are asked for all causes at once, with all nine chains: one yes/no question per level, "will
  there actually be a catastrophe, whatever its cause, that…", in one request per form. Then, for each level, a
  pick among the seven causes: where the chain of events starts, with two rules taken as given (AI counts only when
  it escapes human control; a war over energy or materials starts with energy and materials). The option wording
  moves most of the split (Open threads, "Where doom starts"). Each cause gets that share of the level's yearly
  chance (`splitLevels` in `src/model/assemble.ts`), so the causes together reach each level as often as Jev said.
  Two designs failed on 6 December 2026 and their answers are kept in `research/v0.4/`: a six-level scale per cause
  (Jev graded how bad a catastrophe would be: 97% for war killing more than half of humanity) and yes/no levels
  per cause (each cause claimed the whole risk: 81% to 86% doom over the seven). A chance that rises from one
  level to the next is averaged with the level below.
- **Futures** (`src/model/futures.ts`): 100,000 futures, year by year to 2100. Each thing has a yearly chance; a
  link multiplies the yearly chance of its target from the year after its trigger; the yearly chances are then
  scaled until every one of Jev's answers comes back out of the simulation, so a link moves what happens together,
  never how often. A future is drawn from its number alone: future 48,213 is the same for everyone, and the home
  page plays one per visit.
- Horizon 2100. One probability per question, no optimistic or pessimistic scenarios.

## How the numbers are made

1. **Research** (`judge/workflows/chains-research.js`, prompts in `research/v0.4/`): one Claude agent per chain
   reads Wikipedia through `npm run wiki`, writes the chain file and checks it with `npm run chain`; a second,
   independent agent looks for what the first missed. The agents choose boxes and hang quotes on them. They write
   no figure of their own. Their reports, with what each was unsure about, are in `research/v0.4/reports/`.
   The reader sends the site's address in its User-Agent (Charles, 6 December 2026): Wikipedia allows 10 requests
   a minute to a client it cannot identify, 200 to one with a contact URL. It sends three requests at a time at
   most and keeps every revision read, the titles Wikipedia lacks and its searches (`research/v0.4/wikipedia/`,
   not in Git).
2. **Check** (`npm run chain -- src/data/chains/*.json`): every quote is found word for word at its pinned
   revision, every formula is evaluated, the graph is connected. `npm run facts` reads the latest revisions and
   lists the quotes that changed. `npm run requests` checks what Jev is sent: every quoted line of every request,
   chains and country rows alike, found character for character at its pinned revision, and the lines from outside
   Wikipedia listed apart. Run it before judging.
3. **Judge** (`npm run judge`): sends every question to Jev (`typesafe/jev-1.14`) through OpenRouter's Decisions
   API with the facts of the chains it names. Needs `OPENROUTER_API_KEY`. `--dry` prints one request; `--model`
   and `--out` put the same questions to another decision model, as a benchmark only. `--set places` asks the
   questions about places instead (`src/data/answers/places.json`).
4. **Simulate** (`npm run simulate`): builds `src/data/model.json` from the answers and prints how closely the
   simulation gives them back.
5. **Review** (`npm run review -- --set world`): GPT-6 Luna reads the answers whose forms disagree most; a flag is a
   reason to reword a question and judge again, never a number.

## Conventions

- TypeScript: strict; functions take one object and are called with named fields (`fn({ chain: chain })`).
- Python 3.13 (`pipeline/`, unused by v0.4): full typing without `Any`, keyword arguments at every call, absolute
  imports, no logic in `__init__.py`, no `try/except` unless necessary.
- Tests: end-to-end with mock data first, then checks on the real data (`tests/`), plain functions with `node:test`.
- Astro templates: keep comparisons with `<` in the frontmatter; the compiler reads them as tags. Check them with
  `npm run build`: `npx astro check` stops on a prompt to install a package.
- Prose on the site: plain words, short sentences, no hedging; one figure per claim, with its source.
- Wikipedia is quoted word for word (CC BY-SA 4.0), never rewritten, and every quote links to its revision.

## Open threads

- **Where doom starts, audited** (6 December 2026, Charles: "AI takeover seems like an unlikely risk… wars much more
  likely… we are already fighting over energy today"). `scripts/audit-causes.ts`, results in
  `research/v0.5/audit-causes.md`. The published pick of the cause offers "AI escaping human control, or being used to
  take control of people": Jev gives it 77% of doom with superintelligence and 43% without. Asked with AI as takeover
  only (people using AI start where that use starts), AI falls to 17% and 11%, war rises to 58% and 57%. Asked with
  wars over energy or materials counted as energy and materials, that cause rises from 1% to 52% and 56%. Two other
  decision models on the published wording give AI 2% to 3% of doom without superintelligence; they put P(doom)
  itself far higher (46% to 65% with superintelligence, Jev 21%). Charles chose both rewordings (`causeRules` and the
  phrases in `src/data/questions.ts`); the links between domains keep their wording (`harm`).
- **Provider access.** Only generation commands need model access. Use environment configuration.
  Check the request count and current cost before a deliberate rerun. Ordinary builds use committed data.
- **What the ranking misses.** A supply chain is ranked by how few hands hold a box, not by how much rests on it:
  oil (31.8% of primary energy, many producers) ranks 15th of 17 in energy, and gallium leads materials. Wikipedia
  gives no uniform figure for how much rests on a box. Charles has not ruled on this.
- **What the agents were unsure about** is listed per chain in `research/v0.4/reports/`: single contested
  estimates (25% of humanity for an impact winter, 2 billion for a Toba-size eruption), low ends of ranges,
  figures where Wikipedia disagrees with itself, "hit" meaning exposed in one box and dead in another.
- **Countries, next**: migration. Links between countries now go through Jev's reach in the deep futures; a
  country's fate does not yet move its neighbours' chances of war or breakdown beyond the rules of `deepLinks`.
  `pipeline/` and `src/data/generated/` are the country data of v0.3, kept untouched and read by nothing.
- **Re-reading on a schedule**: `npm run facts`, then judge and simulate again, so that the headline moves when
  Wikipedia does; not set up yet.
- **A benchmark of decision models** on the same questions (OpenRouter lists 48); the runner supports it, no run yet.
- **Cloudflare branch previews** failed on every non-`main` branch while builds came from the website repository;
  not yet tried from this one. Verify locally either way.
- Visitors: Cloudflare Web Analytics, automatic setup, on doomanalysis.com. It may be set to exclude EU visitors.
