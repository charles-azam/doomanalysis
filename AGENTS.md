# Doom Analysis: context for agents

Read [HANDOFF.md](HANDOFF.md) first: what the site is, the decisions that hold and where to read next.
[README.md](README.md) lists the pages and the commands. [Research methods](research/methodology.md) covers the atlas,
its evidence, diagrams and tests. [The engine guide](research/century/engine.md) covers the simulation.

## Current direction · 30 December 2026

- The menu has three words: **The future** (`/`), **The world today** (`/today/`) and **Method** (`/method/`).
  It is in `src/model/site-navigation.ts`. Every page of the atlas belongs to one subject of `src/model/subjects.ts`;
  a new page needs a place there.
- **One map leads to every country.** `/today/` holds the only world map of national statistics (`WorldMap.tsx`): pass over a country for its figure
  and its history since 1960, press it to keep it, open its page. Three figures run on to 2100. There is no separate list of countries
  (Charles: a tab for them "seems like a small subset" of the page of today). What a page can show it shows there: never behind a link to a second map.
- **Few pages, few words** (Charles, 31 December 2026: "we don't need too many information"). What told a future a second time, or let a reader play with one, is gone: the book of a century,
  one life, what if, and the guess tested on the past. Do not bring them back under another name. A new page has to say something that no page says.
- **The front page is for statistics on all the futures** (Charles: "the front page is only for stats on all futures"). The globe is the one exception. What belongs to a single future,
  such as its timeline, is on `/century/focus/`. There the ends of the wars of today, and what AI does to work, are events among all the others: no kind of event gets a weight of its own because it was asked for.
- **One scale for how people live.** The front page reads the 10,000 futures, the globe and the maps in the same five grades, from great to harsh
  (`src/model/century/grades.ts`), today first: a country that has collapsed is shown collapsed. The dead are not in an average life, so the catastrophes
  are marked beside it (`src/model/century/ends.ts`). The weights of the score are a choice, the method page shows what another choice gives, and they are not changed to please one country.
- **No code without its words.** A reader does not know what level 3 is. The five levels of killed and ruined stay under `/method/details/`.
- **Century is the only forecast of the site.** It simulates 177 countries to 2100, 10,000 times. A percentage is the share of
  futures in which a thing happens. Statistics fitted on the record decide how often things happen, and accounting decides what is
  possible. What no record holds follows Claude’s readings in half of the futures and panels of forecasters in the other half.
- **The predictions for 2027 are the one exception** (`/century/2027/`). Their chances are Claude’s reading of the news of December 2026, because the simulation moves by whole years and
  does not follow the news; what it gives stands beside them, and both are scored as the year goes. Closed before the year began, they are never changed.
- **AGI by the end of 2027 is assumed in every future** (Charles, 30 December 2026: "it has to be our main hypothesis now"). AI can then do most office work, and how fast it
  spreads is drawn. [The rules and their tests](research/century/agi.md). It is an assumption and no finding: most forecasters put it later, and a page that rests on it says so. The same futures
  with the forecasters’ years stand beside it (`work: 'later'`, and `'drawn'` for what is held against published forecasts).
- **A range, never one number.** A future is read by the worst of five levels it reaches at any time, deaths and lost living conditions
  apart. The same futures are run under three assumptions on how societies answer to crises. Nobody knows which is right, and the site says so.
- **The tests come first.** [Their limits](research/century/tests.md) were written before the engine and do not move. A test that fails is
  shown as failed under `/method/details/`, and named on the method page.
- The forecast made from Wikipedia and the decision model Jev was retired on 25 December 2026. It is under the tag `v0.4` with its
  data, commands, research and rules. Nothing in the tree reads it. Its addresses redirect in `worker/index.ts`.
- What it found on who controls each step of a supply chain stays, on the industry pages (`src/data/chains/`, `Holders.astro`).
- **Today is the end of 2026** (`src/model/century/clock.ts`), and 2027 is the first simulated year. Pages and counts of futures take today from there, never from the first row of a run, which is 2025.
  A figure measured in 2025 keeps its year.
- **No page starts on a country the reader did not choose**, and none guesses one: readers come from everywhere, first of all
  the United States and China. A page of the atlas opens on the world. A choice is kept from page to page.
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
- Show visual changes in the local preview (`npm run dev`) before shipping.
- Nothing goes live with a made-up chance.

## The simulation

- Hand-edited in `src/data/century/`: `countries/`, `telling/`, `openings.json`, `endings.json`, `rebels.json`,
  `claims.json`, `between.json`, `empires.json`, `famines.json`, `projections.json`, `emitters.json`, `film-lines.json` and `world/` but for `un-2000.json`, each with its sources. The other data files there come from scripts.
  The forecasters’ figures are typed in `scripts/century/panels.ts`.
- A change of the engine or of a country file changes every future. Rebuild in the order of section 18 of the engine guide.
  `tests/century-stamps.test.ts` names every result that another engine made.
- `ends.json` and `worst.json` (the front page), `levels.json` (the method page), `futures.json` and `ahead.json` (the country pages) count the same 10,000 futures. A numbered
  future follows the middle assumption. A run with `quiet` gives other futures under the same numbers: use it for counting only,
  never beside a numbered future.
- Sides of a conflict are named organisations with sources, never a people or a faith. No jokes about victims, no living
  person in a future. What a language model wrote or judged is said to be so.

## Data

- **Data apart from reasoning** (Charles: "We should distinguish the data we use and the reasoning we use"). A reader can redo
  the arithmetic. An assumption, an index or a scenario is marked where its result is read.
- Cite primary studies, statistics, manufacturer specifications and company reports at the figures they support. Distinguish
  targets from results.
- When the source has no figure, say so. Nothing is estimated in its place.
- **Rank, don't pick.** His examples are not the spec: "you put copper because I talked about copper, but maybe
  there are things that are way more important".
- `src/data/chains/*.json` holds quotes from Wikipedia, word for word (CC BY-SA 4.0), each at a pinned revision. Edit one by hand
  only as a copy, and `npm run chain` must accept it. Never edit by hand `src/data/world/tables.json` (`npm run tables`) or
  `src/data/atlas/holders.json` (`scripts/atlas-holders.ts`).

## Page rules (Charles's words in quotes)

Artificial Analysis (artificialanalysis.ai) is the standard.

- Charts first. Each chart has a title, one grey line (what is measured) and the chart. No prose between charts;
  explanations belong on the method page.
- Remove every sentence that is not necessary. No version history, no "Update: …" notes ("nobody cares").
- The method is taught by small details, not by text ("It's already too much text… comments are slop"). Visitors judge
  the site in five seconds.
- Don't open with one big figure ("typical analysis is not starting with one figure"). The home page opens on a future being
  played ("start with a simulation"), then shows how all the futures end.
- A lean first view; more appears as you scroll. Each industry is a single page: the overview compact, the detail close to the
  selected step, the sources visible, other supply routes beside the first. See
  [the production guide](research/methodology.md#adding-or-revising-one-route).
- **Every figure opens where it comes from** ("I need to be able to click on 20% to understand where that data comes from");
  less on screen, more behind a click.
- Whatever plays can be paused ("i need to be able to pause and to click on each event… there are too many events").
- **No small interactivity.** He rejected sliders "for nothing" and toggles. The one slider wanted runs through the years of the
  future being played. What he wants is "seeing the world or seeing the future in some way that is very ambitious… we need
  to surprise them".
- A country page should make its reader feel: "okay, we know your situation and your internal struggles".
- `/method/` is short: "understandable and easy to read", two minutes, a few sections in plain words. Everything else is under `/method/details/`. The numbers of both are computed from the data.
- One colour for one meaning on every chart. Computer Modern serif. No emoji.

## Conventions

- TypeScript: strict; functions take one object and are called with named fields (`fn({ chain: chain })`).
- Python 3.13: full typing without `Any`, keyword arguments at every call, absolute imports, no logic in `__init__.py`,
  no `try/except` unless necessary.
- Tests: end-to-end with mock data first, then checks on the real data (`tests/`), plain functions with `node:test`.
  A module that uses `import.meta.glob` cannot be imported by a test: pass what it reads as an argument.
- Astro templates: keep comparisons with `<` in the frontmatter; the compiler reads them as tags. Check them with
  `npm run build`: `npx astro check` stops on a prompt to install a package.
- Prose on the site: plain words, short sentences, no hedging; one figure per claim, with its source.

## Open threads

- **What still fails.** Some countries are ruined further than any has been on record, and deadly weather grows rarer where societies
  adapt. Metals, tipping points and drug resistance [were weighed and left out](research/century/dangers.md). See
  [what to correct next](research/century/next.md).
- **What the ranking of the chains misses.** A supply chain is ranked by how few hands hold a box, not by how much rests on it.
- **Cloudflare branch previews** fail on branches other than `main`. Verify locally.
- Visitors: Cloudflare Web Analytics, automatic setup, on doomanalysis.com. It may be set to exclude EU visitors.
