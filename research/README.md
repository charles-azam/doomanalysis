# Research archive

Everything the agents wrote while building Doom Analysis, kept so a new contributor (or their agent) has the full context.
The site reads none of it: the live data is in `src/data/`, and the commands are in `../README.md`. The code that
v0.1 to v0.3 mention (`src/data/cards/`, `judge/workflows/judges.js`, …) is in the Git tag `v0.3`. Files keep the paths
they had when written (`pdoom/...`, local temp folders): the site lived in `pdoom/` of Charles's website repository until
26 November 2026.

Downloaded sources (reports, PDFs, datasets, about 1.7 GB) are not stored here. Every number on a card cites its source
URL, and the data pipeline downloads what it needs (see `../README.md`).

## v1 · World atlas · December 2026

- [Supply chains](v1/chains.md), [named struggles](v1/struggles.md) and [trade disputes](v1/disputes.md)
- [Historical frequencies](v1/frequencies.md) and [comparisons with export changes](v1/analogues.md)
- [World simulation and 100 harvest calendars](v1/simulation.md), [numerical audit](v1/audits/world.md) and [global grain stress](v1/doom.md)
- [Grain inventories](v1/reserves.md), [import replacement](v1/replacement.md) and [electricity supply](v1/power.md)
- [Elite opposition](v1/society.md), [competition for nominations](v1/aspirants.md), [material pressures](v1/pressure.md) and [2027 political activity register](v1/mobilization.md)
- [Fiction through 2050 and the replay calculation](v1/futures.md)

- [Publication method](v1/methodology.md) and [country research workflow](v1/country-research.md)
- [Trade scenarios and domestic stress](v1/scenarios.md), [independent audit](v1/audits/scenarios.md) and [dietary supply test](v1/supply-test.md)
- [Violence and politics](v1/conflict.md), [internal conflict test](v1/conflict-test.md) and [pandemic life expectancy](v1/life.md)
- [Historical series](v1/sources-series.md), [trade](v1/sources-trade.md) and [physical balances](v1/sources-balances.md)
- [Forecast register and evaluation](v1/forecasting.md), [population](v1/population.md), [abundance](v1/abundance.md) and [EU government debt](v1/debt.md)
- Independent checks of [historical observations and forecasts](v1/audits/forecast.md), [physical flows and trade](v1/audits/physical.md) and [the release](v1/audits/release.md)

## v0.5 (6 December 2026): deep futures and local news

- `v0.5/design.md`: the design of the deep futures.
- `v0.5/audit-causes.md` and `.json`: where doom starts, asked in reworded forms and of other decision models
  (`../scripts/audit-causes.ts`).
- `v0.5/review-<set>.md`: GPT-6 Luna's reading of the answers whose forms disagree most (`npm run review`).
- `v0.5/superintelligence.md`: what Wikipedia says of the shapes superintelligence could take, 132 quotes.
- `v0.5/news-sources.md`: Wikipedia lists for richer news (crime, climate, wars under way).
- `v0.5/local/<family>.json`: what the Sonnet agents found for each family of local news asked of every country
  (debt, prices, malaria, HIV and tuberculosis, hunger, access to power and the internet, governance, migration,
  education): the tables, each checked with `../scripts/try-table.ts`, the events they proposed, the topic article,
  and what Wikipedia lacks. The families on the site (`../src/data/deep/local.ts`) were taken from them, and crime
  and the local climate from `v0.5/news-sources.md`.
- `v0.5/struggles/proposed.json`: each country's own struggles as the research agents proposed them, with the
  sentences they copied; `v0.5/struggles/review.json`: a second agent's corrections of titles and tones. `npm run
  struggles` applies them and keeps the struggles whose quotes it finds word for word (`../src/data/deep/struggles.json`).

## v0.4 (5–6 December 2026), the rebuild

"P(doom), based on Wikipedia and Jev." The facts live in `../src/data/chains/*.json`, each quote pinned to a Wikipedia
revision; nothing here is read by the site.

- `v0.4/chain-research.md`: the standard and the file format given to the agent that researched each chain.
- `v0.4/chain-check.md`: the task of the second, independent agent that looked for what the first had missed.
- `v0.4/wikipedia/`: the articles as plain text, one file per revision read (not in Git; `npm run wiki` and
  `npm run chain` download them again).
- `v0.4/reports/<chain>.md`: what the two agents reported for each chain on 6 December 2026: what they ranked first,
  what Wikipedia does not give, and what they were unsure about. Read these before changing a chain.
- The workflow that ran both agents over the nine chains is `../judge/workflows/chains-research.js` (18 agents;
  700 quotes from 237 articles, all found word for word by `npm run chain`).
- `v0.4/jev-levels-as-a-scale-2026-12-06.json` and `v0.4/jev-levels-per-cause-2026-12-06.json`: Jev's answers to two
  ways of asking how bad each cause gets that were dropped the same day (each with every other answer of its run).
  As a six-level scale, Jev graded how bad a catastrophe would be, not how likely it is. As yes/no levels cause by
  cause, each cause claimed the whole risk. The site asks the levels once for all causes, then which cause starts
  them (`../AGENTS.md`, "Danger levels").

## v0.3 (25–26 November 2026), kept as the Git tag `v0.3`

- `plan.md`: the plan Charles approved for v0.3, with every modelling decision and why.
- `brief.md`: the contract given to the card research agents (scales, card format, sources).
- `judge-curves-world-countries-timeline/`: prompts (`curves/`, `world/`, `countries/`, `timeline/`), the jobs given to
  the judge workflow (`country-jobs.json`), and every answer (`answers/`).
- `judge-countries-channels/`: the second country round, with the superintelligence channel readings.
- `judge-level2/`: the level 2+ round, by cause and over time.
- `spot-check.json`, `spot-comment.md`: an independent check of 30 card values against their sources (28 confirmed,
  2 unverifiable).

The card research itself was written straight into `src/data/cards/*.ts` and `src/content/explainers/` by the workflow
in `../judge/workflows/cards-research.js`.

## v0.2 (24 November 2026)

- `brief.md`: the brief given to the research agents.
- `research/`: their findings as JSON, by group (AI, climate, people, resources, society, projections).
- `judge/`: the world prompt and answers, and the country batches.
- `work_resources/`, `scripts/`, `scripts_people/`, `extract.py`, `check-country.ts`: the tables and scripts used to
  build v0.2's numbers (essentials, fiscal data, population, superintelligence timing).

## v0.1 (23 November 2026)

- `judge-prompt.md` and `judge/`: the first judge prompt and its three runs.
- `research/projections.json`: the first projections.

## The superintelligence article

`si-article/`: the research notes behind "2050: P(SI) ≈ 67%, P(abundance | SI) ≈ 25%, P(doom | SI) ≈ 7%" on
charlesazam.com/blog/superintelligence-physical-world/, the essay that came before this site (energy, compute,
robotics, planetary limits). Its code stays in the website's repository.
