# Research archive

[Start with the handoff](../HANDOFF.md) for the current direction. [How the site is made](methodology.md)
covers the data pipeline, editorial choices, production diagrams and release checks. The notes here are
research records. The website uses the committed data in `src/data/` and `public/`. The [root README](../README.md)
lists the build and update commands.

## The present world

| Guide | Scope |
|---|---|
| [Industries and national economies](industry-coverage.md) | Production, transport, energy, medicine, housing, trade, company figures and economic dependencies |
| [Climate, water, land and emissions](earth-coverage.md) | Spatial data, historical series, the national dictionary and offline verification |
| [Resources](resources-coverage.md) | Oceans, minerals, extraction, power potential, costs, deployment and grid constraints |
| [Population, migration and communities](society-coverage.md) | Definitions, settlement, demographic flows, local studies and source-specific notices |
| [Representation, conflict and relations](relations-coverage.md) | Elections, organizations, divides by country, dated country pairs, evidence coverage and the Lebanon case |

[The fact check of 23 December 2026](audit-2026-12-23.md) lists 30 findings among 1,575 figures, what was done about each and what was not checked.

## Forecasting research

[Read the agenda first](forecasting/README.md). These are working papers for discussion. The published forecast uses its existing sources and rules.

- [What counts as prosperity?](forecasting/prosperity.md) Draft objectives, a proposed test for abundance and open decisions.
- [What counts as doom?](forecasting/doom.md) Examples of catastrophe, recovery and geography, with proposed forecasting rules.
- [Who makes decisions?](forecasting/actors.md) Draft actor roles, population groups and a worked example of negotiating an energy shortage.
- [What can history teach the forecast?](forecasting/history.md) How to test a historical explanation across eras, starting with harvest failures and food prices.
- [Energy, technology and the cost of living](forecasting/energy.md) A proposed French energy test, including rebound, imports and system reliability.
- [What would it take to replace oil?](forecasting/oil.md) Tests by use, French synthetic aviation fuel costs and a proposal for modelling change beyond 2050.
- [How many years could superintelligence save?](forecasting/deployment.md) A test of the 2050 technology catalogue and a calculation from discovery to widespread use.
- [Robotics](forecasting/robotics.md) and [fusion](forecasting/fusion.md) are linked examples of how a visitor could investigate a technology. The earlier robotics exercise is distinct from the current interactive page.

## Older archives

The code that v0.1 to v0.3 mention (`src/data/cards/`, `judge/workflows/judges.js`, …) is in the Git tag `v0.3`. Historical notes retain the paths used when written. The site moved from an earlier repository in November 2026.

Keep raw downloads outside the repository. The coverage guides specify which source archives are needed
to reproduce a release. Some historical downloads may no longer be available at their original URLs.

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
