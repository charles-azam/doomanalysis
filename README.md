# Doom Analysis: P(doom), based on Wikipedia and Jev

An Astro site, deployed to `doomanalysis.com` as a Cloudflare Worker (named `doom`) that serves the static build.
`www.doomanalysis.com` and the original `doom.charlesazam.com` redirect there, and so do the addresses of v0.3
(`worker/index.ts`). Before working on it, read `AGENTS.md`: the owner's decisions, the page rules and what is open.

**Deploys go through Git.** Cloudflare Workers Builds deploys `main` to production. Contributors with write access merge
into `main` themselves once the checks pass; never run `wrangler deploy` by hand, the next Git build would overwrite it.

```bash
npm install
npm run dev        # http://localhost:4321, the real answers only
npm run dev:mock   # http://localhost:4322, made-up answers under a red banner, to work on the pages
```

## Layers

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
7. **Pages** (`src/pages/`): home (P(doom), a future is dealt, then the charts), `/world/` (every holder of every box,
   by category, with a globe), `/domains/`, one page per chain, `/method/`.

## Commands (from the repository root)

```bash
npm test                                   # end-to-end on mock data, then checks on the real chains and answers
npx tsc --noEmit
npm run build
npx wrangler deploy --dry-run              # check the deploy without deploying

npm run wiki -- search "copper production by country"
npm run wiki -- read "Copper"              # the article as plain text, tables kept, under research/v0.4/wikipedia/
npm run chain -- src/data/chains/*.json    # every quote at its revision, every formula, the ranking
npm run facts                              # which quotes has Wikipedia changed since?
npm run judge -- --dry                     # print one request to the decision model
npm run judge                              # ask Jev everything (needs OPENROUTER_API_KEY)
npm run judge -- --set places               # ask Jev about places: where catastrophes start, each country's grades
npm run simulate                           # build the futures from the answers
npm run simulate -- --mock                 # the same from the made-up answers, for dev:mock
npm run tables                             # read the whole tables behind the boxes, for the world page
npm run requests                           # check that every line quoted to Jev is in its pinned Wikipedia revision
```

## Updating

1. `npm run facts`. For each quote Wikipedia changed, read the article again and correct the quote in its chain file;
   `npm run chain` must accept the file.
2. `npm run judge`, then `npm run simulate`, then `npm run tables`.
3. Run the checks, look at the pages locally, merge into `main`.

To research a chain again, run `judge/workflows/chains-research.js` with Claude Code's Workflow tool
(`args: { root: "<absolute path of this checkout>" }`); the prompts are `research/v0.4/chain-research.md` and
`research/v0.4/chain-check.md`.

## What is left of v0.3

The Git tag `v0.3` holds the site as it was until the rebuild: 76 cards, forecasts judged by Claude agents, pages per
country and region. `pipeline/` (Python) and `src/data/generated/` are its country data, kept for the day countries
come back; nothing reads them now. `research/` keeps every prompt and answer of the earlier versions.
