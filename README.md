# Doom Analysis · Futures and world atlas

The [homepage](https://doomanalysis.com/) deals a fictional future from 2027 through 2050. A fresh visit starts playback unless reduced motion is enabled. A shared scene preserves the film, year, topic and optional country in a paused link. [Edition one](research/astra/edition-one/README.md) combines eight concurrent storylines into 256 films. The [opening selection](src/chronicle/deal.ts) gives 16 opening scenes and skips the previous opening subject when available. [Extended links](https://doomanalysis.com/century/?film=239&year=2061&story=world) retain the original stories through 2100.

[Women’s lives](https://doomanalysis.com/women/) compares three places at a time. A [world map](https://doomanalysis.com/women/#map) shows the legal tests and their sources. Reproduce the four extracts from the notes on [World Bank legal rights](research/v1/rights.md), [UNICEF wealth fifths](research/v1/middle.md), [Pew affiliation](research/v1/religion.md) and [ILO task exposure](research/v1/ai-work.md). Each [country profile](https://doomanalysis.com/women/EGY.json) is also in the [full download](https://doomanalysis.com/women.json). The comparison includes national economic and conflict indicators. The wealth breakdown applies only to the UNICEF rows.

The [world atlas](https://doomanalysis.com/atlas/) opens on a map with a time slider, country comparisons and CSV exports. Explore [countries](https://doomanalysis.com/world/), [systems](https://doomanalysis.com/systems/) and [trade](https://doomanalysis.com/goods/). Each country uses the same indicator definitions, balance identities and trade accounting. An observation can be a statistical estimate. The site keeps reported history, arithmetic, published projections, conditional scenarios and scored probabilities separate.

Start with [the method](research/v1/methodology.md), [source registers and audits](research/README.md) and [repository instructions](AGENTS.md). The atlas uses no decision model. The earlier Wikipedia and Jev experiment remains available at /futures/, /future-world/ and /experiment/.

[Coverage](https://doomanalysis.com/coverage/) reports every place and indicator, including gaps. [Bilateral trade](research/v1/bilateral.md) covers both directions between partners. [Companies and facilities](research/v1/chains.md) give selected examples of actual installations. Keep them separate from trade flows.

[Production and use](https://doomanalysis.com/production/) compares 131 resource accounts. See the [physical source register](research/v1/sources-balances.md) for the geography, annual electricity history, snapshot dates and downloadable tables.

[Supply chains](research/v1/chains.md) and [named conflicts](research/v1/struggles.md) connect to the country dossiers. [Trade disputes](research/v1/disputes.md) cover WTO filings through 2011. [Annual event frequencies](research/v1/frequencies.md) and [historical comparisons](research/v1/analogues.md) use observed changes.

[National P(doom)](https://doomanalysis.com/p-doom/nations/?country=FRA) asks about a sustained loss of life expectancy in 2027–2050. [Human extinction](research/astra/README.md) at `/p-doom/` asks whether the number of living humans ever reaches zero by the end of 2100. Both experiments publish subjective GPT-6.3 Astra judgments with unknown calibration. Changing the film leaves the estimates fixed. See the [national protocol and reproduction steps](research/astra/national/README.md) and [full record](https://doomanalysis.com/national.json). The [historical comparisons](research/astra/national/evaluation.md), [episode references](research/astra/national/episodes.md) and [source checks](research/astra/national/sources.md) test the sensitivity of the definition. These checks do not establish forecast calibration.

[Play a trade scenario](research/v1/stories.md) at `/simulate/` and inspect the same experiment in the lab. The [full simulator](research/v1/simulation.md) at `/lab/` follows twelve markets over 24 years. Compare one decision on 100 historical harvest calendars. [Global grain stress](research/v1/doom.md) at `/doom/` tests a narrower failure condition. No odds are assigned by the scenarios.

[Elite opposition](research/v1/society.md), [US House aspirants](research/v1/aspirants.md) and [food supply](research/v1/pressure.md) are separate historical tests. The [2027 political activity benchmark](research/v1/mobilization.md) freezes 120 rows for later scoring against V-Dem. Check the original file with `node --experimental-strip-types scripts/mobilization.ts check`. The register stays untouched on refresh.

[The 100 films](research/v1/futures.md) at `/outlooks/` are separate fiction through 2050. Their source is in `src/cinema/`. No LLM key or generation step is needed. The numbered replays depend on the pinned input releases and ordering. Never feed their authored events back into the atlas or forecast register.

[Petroleum use](/research/v1/stories.md#two-oil-questions) at `/oil/` uses the pinned EIA release in the atlas cache. The rebuild command is in the methodology.

## Run and verify

Use Node 24. A normal build reads committed snapshots, needs no API keys and makes no statistical data requests.

```sh
npm ci
npm run dev                         # http://localhost:4321
npm test
npx tsc --noEmit
npm run lint
npm run build
npm run check:atlas                 # internal links, fragments, search and trade details
npm run check:century               # chronology, coverage, text checks and edition digest
npx wrangler deploy --dry-run
npm run preview                     # compiled site
```

Preview visual changes locally. A push to main triggers Cloudflare Workers Builds for the Worker named doom. Never deploy manually. The Worker serves the static build and redirects old addresses.

## Reproduce the inputs

With Python 3.13 and uv, run these from the root after npm ci. Allow space for the raw archives. The first run downloads missing inputs. Later runs use the same local files.

```sh
ATLAS_CACHE="$HOME/.cache/doom-atlas" npm run atlas:refresh
(cd pipeline && uv run python -m pytest -q)
```

The nineteen importers pin inputs and stop when the publisher changes a file. Review new versions, reuse terms, schema, geography, denominators, missingness and historical revisions before updating pins. Keep the old raw files outside Git. Run the full checks after regeneration and review the diff. The refresh deliberately leaves [issued forecasts](research/v1/forecasting.md) unchanged. Preserve their original input vintage for replay when moving to newer observations.

The refresh now includes CEPII HS12 as well as HS22, USDA PSD, EIA electricity, six V-Dem vintages, campaign records and US House primaries. Keep enough disk space for both trade archives and decompressed inputs. Recheck the [simulation audit](research/v1/audits/world.md) with `node --experimental-strip-types scripts/audit-world.ts` after changing inputs or equations.

## Extend the atlas

- A new cross-country series starts in `pipeline/doom_pipeline/atlas_catalog.py`. Supply a code, group, label and unit. The WDI reader checks metadata and coverage. The atlas then builds the country rows, search, shared history and comparison page.
- A balance or bilateral flow needs a source register, explicit units and boundaries, input verification and accounting tests. Use `balances.py` and `trade.py` as examples. Keep overlapping categories separate.
- Curate country questions in `src/atlas/focus.ts`. Compute each fact from a linked observation, trade row or physical balance. Absent evidence stays absent. A theme is an editorial choice.
- [Projection](research/v1/population.md), [debt scenario](research/v1/debt.md), [abundance calculation](research/v1/abundance.md) and [forecast](research/v1/forecasting.md) illustrate distinct types of claims. Only the last assigns a probability.

## Conditional scenarios and historical tests

- [Trade scenarios](research/v1/scenarios.md) follow individual HS6 shipments in tonnes. Compare the two branches with the [matched-route history](https://doomanalysis.com/trade-history/). The domestic experiments have their own activity and stock boundaries.
- [Violence and politics](research/v1/conflict.md) and the [historical conflict test](research/v1/conflict-test.md) use UCDP and V-Dem. The conflict importer runs as a standalone uv script with its own dependency metadata.
- [Dietary supply](research/v1/supply-test.md) and [life expectancy](research/v1/life.md) preserve annual histories. See [/tests/](https://doomanalysis.com/tests/) for historical forecast errors. These tests do not evaluate either P(doom) experiment.

## Archived simulation

The following commands and architecture describe the original experiment. They are unnecessary for atlas updates. `npm run dev:mock` is for local simulation previews only.

### Layers

1. **Facts** (`src/data/chains/<id>.json`): nine chains of boxes. Every figure is a sentence or a table row quoted
   word for word from English Wikipedia at a pinned revision. Shares and ratios are formulas on those figures,
   evaluated by `src/model/chain.ts`, which also ranks the boxes. `src/data/outside.ts` holds the one source that is
   not Wikipedia.
2. **Questions** (`src/data/questions.ts`): what is put to the decision model, and the links between domains.
   `src/model/ask.ts` builds each request (every quote of the chains the question names, the computed figures,
   what to take as given) in three forms.
3. **Answers** (`src/data/answers/jev.json`): what Jev answered, per question and per form. Written by `npm run judge`.
   `src/model/assemble.ts` arranges them for the simulation; it splits the danger levels, asked for all causes at
   once, between the causes.
4. **Futures** (`src/model/futures.ts`, `src/data/model.json`): the simulation of 100,000 futures to 2100 built from
   the answers, and its summary. Written by `npm run simulate`. The browser draws single futures with the same code.
5. **Tables** (`src/data/world/tables.json`): the whole Wikipedia table behind each box whose largest holder is
   quoted from a table row, and the company tables named in `src/data/world/extra-tables.ts`, read at their pinned
   revisions by `npm run tables` (`src/model/tables.ts`). The same command reads Wikipedia's country lists
   (`src/data/world/country-tables.ts`) into `src/data/world/countries.json`.
6. **Places** (`src/data/place-questions.ts`, `src/data/answers/places.json`, `src/model/dress.ts`): where each
   catastrophe starts, and how a woman of the low or middle class lives in each country today and in 2100, asked
   of Jev with every table row that names the country (`npm run judge -- --set places`). Each dealt future draws
   its places from these answers.
7. **Deep futures** (`src/data/deep/`, `src/model/catalogue.ts`, `src/model/deep.ts`, `src/model/chronicle.ts`):
   the technologies, diseases, wars, breakdowns of states, tipping points and supply cuts of Wikipedia's lists
   (`npm run catalogue`, into `src/data/deep/catalogue.json`), Jev's chances for each and the cross effects between
   them (`npm run judge -- --set deep`, into `src/data/answers/deep.json`), and 500 futures in which they
   happen year by year, with Jev's judgement of how far each war and catastrophe reaches (`npm run futures`, into
   `src/data/answers/reach.json`, `src/data/deep/model.json` and `public/deep/`).
8. **Pages** (`src/pages/`): home (P(doom), a deep future is dealt, then the charts), `/events/` (everything that can
   happen), `/world/` (the countries), `/domains/`, one page per chain, `/holders/` (every holder of every box, by
   category, with a globe), `/method/`.

### Commands (from the repository root)

```bash
npm test                                   # end-to-end on mock data, then checks on the real chains and answers
npx tsc --noEmit
npm run build
npx wrangler deploy --dry-run              # check the deploy without deploying

npm run wiki -- search "copper production by country"
npm run wiki -- read "Copper"              # the article as plain text, tables kept, cached under research/v0.4/wikipedia/
npm run chain -- src/data/chains/*.json    # every quote at its revision, every formula, the ranking
npm run facts                              # which quotes has Wikipedia changed since?
npm run judge -- --dry                     # print one request to the decision model
npm run judge                              # ask Jev everything (needs OPENROUTER_API_KEY)
npm run judge -- --set places               # ask Jev about places: where catastrophes start, each country's grades
npm run simulate                           # build the futures from the answers
npm run simulate -- --mock                 # the same from the made-up answers, for dev:mock
npm run tables                             # read the whole tables behind the boxes, for the world page
npm run requests                           # check that every line quoted to Jev is in its pinned Wikipedia revision
npm run catalogue                          # read the lists of the deep futures at their pinned revisions (--fresh: the latest)
npm run judge -- --set deep --workers 8    # ask Jev about every thing of the catalogue, in stages
npm run futures                            # scale the deep model, deal 500 futures, ask Jev how far each event reaches
```

### Updating

1. `npm run facts`. For each quote Wikipedia changed, read the article again and correct the quote in its chain file;
   `npm run chain` must accept the file.
2. `npm run judge`, then `npm run simulate`, then `npm run tables`.
3. For the deep futures: `npm run catalogue -- --fresh` (or change a pin in `src/data/deep/sources.ts`), then
   `npm run judge -- --set deep`, then `npm run futures`. Jev's answers about reach are kept by request, so only
   what changed is asked again.
4. Run the checks, look at the pages locally, merge into `main`.

To research a chain again, run `judge/workflows/chains-research.js` with Claude Code's Workflow tool
(`args: { root: "<absolute path of this checkout>" }`); the prompts are `research/v0.4/chain-research.md` and
`research/v0.4/chain-check.md`.

### What is left of v0.3

The Git tag `v0.3` holds the site as it was until the rebuild: 76 cards, forecasts judged by Claude agents, pages per
country and region. `pipeline/` (Python) and `src/data/generated/` are its country data, kept for the day countries
come back; nothing reads them now. `research/` keeps every prompt and answer of the earlier versions.
