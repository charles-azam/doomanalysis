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
- Never edit by hand `src/data/answers/*.json`, `src/data/model.json`, `src/data/world/tables.json` or
  `src/data/world/countries.json`: they come from `npm run judge`, `npm run simulate` and `npm run tables`. A fact in `src/data/chains/*.json` may be edited by hand only as a quote copied from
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
  domain is fine.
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
- Not done: migration ("swarmed by migrants") and how one country's fate moves another's.

## Page rules (Charles's words in quotes)

Artificial Analysis (artificialanalysis.ai) is the standard.

- Charts first. Each chart has a title, one grey line (what is measured · Lower/Higher is better) and the chart.
  No prose between charts; explanations belong on the method page.
- Remove every sentence that is not necessary. No version history, no "Update: …" notes ("nobody cares").
- Don't open with one big figure ("typical analysis is not starting with one figure"). But P(doom) must be easy to
  find, as in v0.3: the home page opens on a chart of it (all futures, with and without SI, by cause).
- A lean first view; more appears as you scroll. Each domain keeps one colour on every chart; no emoji.
- Home: P(doom) by 2100 and where doom starts → the dealt future (with its globe of places) → How it ends → How bad, and why → Over time →
  What leads to what → Domains.
- `/domains/`: the nine domains, each with its five highest-ranked boxes. The nav's "Domains" goes there.
- `/world/`: "how the world works", by category ("semi conductor we see all companies, petrol we see the shares").
  One card per box that someone holds, in each domain's ranking order: every holder Wikipedia names, the largest
  first, read from the whole table behind the box (`npm run tables`: the table a chain's top holder is quoted from,
  plus the company tables in `src/data/world/extra-tables.ts`), or from the sentences when there is no table. A
  globe beside the list is shaded by the category in view. A table behind several boxes is shown once.
- `/<domain>/`: the schema, the ranking, what Jev answers, the links, every quoted fact, what Wikipedia does not say.
  A box shows the figure it is ranked by; a box with no such figure carries no rank.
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
  statement, scale or options turned around), because Jev answers the same request the same way every time. The
  published answer is the average; the gap between forms is shown. A request carries every quote of the chains
  its question names, each sentence once (Jev reads 262,144 tokens; a request with all nine chains is about 66,000).
- **Danger levels** are asked for all causes at once, with all nine chains: one yes/no question per level, "will
  there actually be a catastrophe, whatever its cause, that…", in one request per form. Then, for each level, a
  pick among the seven causes: where the chain of events starts. Each cause gets that share of the level's yearly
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

- **The OpenRouter key** in Charles's shell profile is a new one since 6 December 2026 (free tier, $50 limit,
  expires 5 January 2027). A full `npm run judge` costs about $0.15.
- **What the ranking misses.** A supply chain is ranked by how few hands hold a box, not by how much rests on it:
  oil (31.8% of primary energy, many producers) ranks 15th of 17 in energy, and gallium leads materials. Wikipedia
  gives no uniform figure for how much rests on a box. Charles has not ruled on this.
- **What the agents were unsure about** is listed per chain in `research/v0.4/reports/`: single contested
  estimates (25% of humanity for an impact winter, 2 billion for a Toba-size eruption), low ends of ranges,
  figures where Wikipedia disagrees with itself, "hit" meaning exposed in one box and dead in another.
- **Countries, next**: migration, and links between countries (a war in one country moving another's fate).
  `pipeline/` and `src/data/generated/` are the country data of v0.3, kept untouched and read by nothing.
- **Re-reading on a schedule**: `npm run facts`, then judge and simulate again, so that the headline moves when
  Wikipedia does; not set up yet.
- **A benchmark of decision models** on the same questions (OpenRouter lists 48); the runner supports it, no run yet.
- **Hacker News**: two plain posts ("P(doom)") got no votes. The plan is one Show HN on a weekday morning, US
  Eastern time, with a first comment explaining why and how.
- **Cloudflare branch previews** failed on every non-`main` branch while builds came from the website repository;
  not yet tried from this one. Verify locally either way.
- Visitors: Cloudflare Web Analytics, automatic setup, on doomanalysis.com. It may be set to exclude EU visitors.
