# Doom Analysis v1 — the world atlas

Charles approved the new direction on 11 December 2026. This section supersedes conflicting instructions below. The earlier notes document the archived experiment only. Keep its URLs and generated files separate. The atlas starts with measured conditions, cross-border flows and physical constraints. Do not use Jev, generated claims or invented chances in the atlas. On 12 December 2026 Charles requested a separate P(doom) experiment using Wikipedia, high-quality sources and actual GPT-6.3 Astra judgments, plus detailed year-by-year fictional futures. Preserve the Jev archive separately. The measured atlas remains the priority and homepage. See research/v1/atlas-week.md for progress. Use trustworthy primary statistical data and attributed quotations. Open research/v1/methodology.md before extending it. Preserve reproducibility, source links, years and units, gaps, testable formulas and comparable history. No arbitrary aggregate scores. Research agents may search, code and audit. Their prose and judgments are not data.

The previous shipping checks, local preview requirement, Git-based deployment, generated-file protections and strict typing still apply. Keep forecast evaluation separate from historical observations. Use the README for rebuild steps.

## Historical decisions through 6 December 2026

# Doom Analysis: context for agents

doomanalysis.com estimates the chance of doom, collapse, decline, stagnation, a better life and abundance by 2100,
with and without superintelligence (SI). Its tagline is Charles's: "P(doom), based on Wikipedia and Jev. Those are
our two sources." Charles Azam owns it and makes the calls; this file records them. `README.md` has the commands
and the layers of the code; `research/README.md` indexes everything the agents wrote.

## Why it exists

Elon Musk argues that superintelligence makes abundance very likely. Charles thinks superintelligence is very likely
("already here or very close") but doubts that abundance follows. He reads Jean-Marc Jancovici and the Shift Project:
energy and resource limits weigh heavily (conventional oil peaked around 2008), and climate is a serious cause, not
a rounding error. The site makes that disagreement concrete and checkable. P(doom) is the headline metric; SI appears
both as a counterforce and as a risk.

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

He called v0.3 "vibe-coded" and "AI slop": numbers judged by Claude agents from 76 cards nobody could check.

- **Two sources.** Facts are sentences and table rows quoted word for word from English Wikipedia ("be a proxy for
  Wikipedia"). Chances come from Jev, a decision model, and from no other model. A source outside Wikipedia is used
  only when Charles names it; so far the Artificial Analysis Progress Index (`src/data/outside.ts`).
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

- **A country is judged by "how one woman from the low/middle class would live"** there, today and in 2100, on five
  grades the same everywhere (`src/data/living.ts`): great, good, hard, harsh, unlivable. Not relative to today:
  "you need to be realistic… nobody wants to live in a country like Bangladesh with over population, great natural
  risks, low economy and disastrous woman (and yes half of the world are woman)"; Egypt, "where 60% of woman are
  genitally mutilated" (Wikipedia: 87% of women and girls aged 15 to 49).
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
- Not done: migration ("swarmed by migrants").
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
  reasoning, and the rest is based on one model that can be swapped". Three commands redo it from the pinned
  revisions: `npm run catalogue`, `npm run propose`, `npm run catalogue` again, `npm run judge -- --set deep`,
  `npm run futures`.
- **A language model, for what is not a chance** (6 December 2026, Charles: "you are allowed to use gpt 6 luna";
  Claude Haiku 5.5 offered too, same price, left aside because it needs a separate Anthropic key). GPT-6 Luna
  (`openai/gpt-6-luna` through OpenRouter, `judge/luna.ts`) does two jobs and gives no number:
  - `npm run propose` (`src/data/deep/proposals.json`): it names wars between two states that no list holds, and for
    each technology the countries that lead it. Each enters only with sentences it copied from the Wikipedia
    article, found there character for character by code; its own words are kept nowhere. A war it proposed says
    so on `/events/`.
  - `npm run review -- --set <set>` (`research/v0.5/review-<set>.md`): it reads the answers whose forms disagree
    most and says whether a form looks misread. Its first reading of the world set found opposites that were not
    exact negations ("at the end of 2050" against "before the end of 2050", "ruin" against "lastingly ruin"); they
    were reworded and the world set asked again (P(doom) 21.1% → 20.0%, part of it Jev's sampling noise).
- **Five hundred futures, each big.** "100 or 1,000 of them is already enough and should always be big and
  expensive." He offered $100 of Jev; the key's limit is $50. Judging how far each event reaches costs about $0.07 a
  future (about 200 requests, each asked in two forms); Charles chose 500 futures asked twice over 1,000 asked once.
- **Absolute grades.** "I don't really want to see countries doing better. I want to see countries doing good…
  Libya will likely never be blue." A country's 2100 grade is the one Jev finds likeliest for its case; no draw.
- **Show the interdependencies** (climate leading to war, one country shutting down and the others): arcs on the
  globes, "what leads to what" on `/events/`, "reached most often by events in" on `/world/`.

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
  place: about 3,500 tokens, so 500 futures cost about $35.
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
  on the globe. The country card and `/world/` show what the country is going through, with Jev's chance by 2100.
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
- `/world/`: the countries (Charles, 6 December 2026: "make the world page the countries page"): her life today and
  in 2100 side by side, a globe each, and the people in each grade today and in 2100 ("both to see a before / after
  comparison"); how often each country is struck, its ties, and where the events that reach it start.
- `/holders/`: what `/world/` was before, "how the world works", by category ("semi conductor we see all companies, petrol we see the shares").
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
   questions about places instead (`src/data/answers/places.json`, about $0.16 for all of them).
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
- **The OpenRouter key** in Charles's shell profile is a new one since 6 December 2026 (free tier, $50 limit,
  expires 5 January 2027). A full `npm run judge` costs about $0.15.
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
- **Hacker News**: two plain posts ("P(doom)") got no votes. The plan is one Show HN on a weekday morning, US
  Eastern time, with a first comment explaining why and how.
- **Cloudflare branch previews** failed on every non-`main` branch while builds came from the website repository;
  not yet tried from this one. Verify locally either way.
- Visitors: Cloudflare Web Analytics, automatic setup, on doomanalysis.com. It may be set to exclude EU visitors.
