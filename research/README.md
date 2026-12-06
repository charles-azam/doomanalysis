# Research archive

Everything the agents wrote while building Doom Analysis, kept so a new contributor (or their agent) has the full context.
The site reads none of it: the live data is in `src/data/`, and the commands are in `../README.md`. The code that
v0.1 to v0.3 mention (`src/data/cards/`, `judge/workflows/judges.js`, …) is in the Git tag `v0.3`. Files keep the paths
they had when written (`pdoom/...`, local temp folders): the site lived in `pdoom/` of Charles's website repository until
26 November 2026.

Downloaded sources (reports, PDFs, datasets, about 1.7 GB) are not stored here. Every number on a card cites its source
URL, and the data pipeline downloads what it needs (see `../README.md`).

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
