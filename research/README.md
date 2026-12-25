# Research index

[Start here](../HANDOFF.md) · [How the atlas is made](methodology.md) · [Commands](../README.md)

These notes say where the figures come from and what they cannot say. The pages read the committed data in `src/data/` and `public/`.
The method page also shows [the engine guide](century/engine.md).

## The present world

| Guide | Scope |
|---|---|
| [Industries and national economies](industry-coverage.md) | Production, transport, energy, medicine, housing, trade, company figures and economic dependencies |
| [Climate, water, land and emissions](earth-coverage.md) | Spatial data, historical series, the national dictionary and offline verification |
| [Resources](resources-coverage.md) | Oceans, minerals, extraction, power potential, costs, deployment and grid constraints |
| [Population, migration and communities](society-coverage.md) | Definitions, settlement, demographic flows, local studies and source-specific notices |
| [Representation, conflict and relations](relations-coverage.md) | Elections, organizations, divides by country, dated country pairs, evidence coverage and the Lebanon case |

[The fact check of 23 December 2026](audit-2026-12-23.md) lists 30 findings among 1,575 figures, what was done about each and what was not checked.

## Century

| Note | Scope |
|---|---|
| [The engine guide](century/engine.md) | Every rule in the order of the code, its evidence, its test on the past, and how to rebuild everything |
| [What to correct next](century/next.md) | Known faults, the worst first |
| [Data and licences](century/data.md) | Sources, terms and how to cite them |
| [The past starts](century/replay.md), [the fresh ones](century/fresh.md) and [the next test](century/next-test.md) | Scores against what happened and against simple forecasts |
| [Design](century/design.md) and [earlier work](century/earlier-work.md) | Why it is built this way, and what others did before |
| [Country research](century/country-research.md) and [its check](century/country-check.md) | How a country file is written and checked |
| [Written histories](century/books.md), [told histories](century/telling-general.md) and [events taken out](century/hinges.md) | The briefs behind the books and the hinges |
| [Migrants by origin and host](century/origins.md) | Work and crime, each figure with its source and its limits |

## The chains

The nine files of `../src/data/chains/` quote Wikipedia word for word at pinned revisions. The industry pages use them.

- `v0.4/chain-research.md`: the standard and the file format given to the agent that researched each chain.
- `v0.4/chain-check.md`: the task of a second agent that looked for what the first had missed.
- `v0.4/reports/<chain>.md`: what both reported, with what Wikipedia does not give and what they were unsure about. Read it before changing a chain.
- `v0.4/wikipedia/`: the articles as plain text, one file per revision read. It is not in Git. `npm run wiki`, `npm run chain` and `npm run tables` fill it again.

These notes were written for the forecast of version 0.4 and mention its pages and its model. Only what they say of the chains still applies.

## Archives of earlier versions

Nothing on the site reads these folders. Their notes keep the paths used when they were written.

- `v0.1/`, `v0.2/` and `v0.3/`: prompts, answers and tables of the first three versions. Their code is under the tag [`v0.3`](https://github.com/charles-azam/doomanalysis/tree/v0.3).
- `si-article/`: the research behind [an essay on superintelligence and the physical world](https://charlesazam.com/blog/superintelligence-physical-world/), written before this site.

The research of the retired forecast and the working papers for a successor are under the tag [`v0.4`](https://github.com/charles-azam/doomanalysis/tree/v0.4/research), in `research/v0.4`, `research/v0.5` and `research/forecasting`.

Keep raw downloads outside the repository. The coverage guides say which source archives a release needs.
