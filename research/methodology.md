# How the atlas and industry pages are made

[Start here](../HANDOFF.md) · [Commands for the current snapshots](../README.md#world-atlas-and-industries) · [Research index](README.md) · [The engine guide of Century](century/engine.md)

A map of French oil imports, a diagram of a refinery and a simulated oil shortage answer three different questions. One summarizes reported trade, one explains how a process works, and one depends on assumptions about a possible future. Preserve the differences all the way from the source file to the caption.

## What kind of claim is this?

| Kind | What to keep | Example |
|---|---|---|
| Observation or reported estimate | Publisher, source location, edition, period, unit, geography, definition and flags | A country’s reported output, including the publisher’s estimate marker |
| Calculation | The inputs, formula, denominator, unit conversion, year and missing-value rule | A buyer’s imports from one supplier divided by its imports from all suppliers for the same product |
| Technical explanation | The physical change, evidence, scope, role of the named firm and a concrete limit | A cooling system’s water requirement under a particular design |
| Editorial comparison | The choice of categories or scoring rule and what a reader cannot conclude from it | One illustrative constraint per route, or the invented robotics ability index |
| Conditional exercise | A stated starting value, horizon and assumptions the reader can vary on paper | Machines in service under a specified lifetime and shipment path |
| Forecast | A defined event, horizon, evidence, stated method and source of probability | The share of Century’s futures in which a country has a coup |

An industry report can describe a measured result, an estimate, a sales target and an engineering limit on the same page. Read the underlying table, specification or methods section. Put the source beside the figure. Prefer the actual document, page, table or data series to a corporate homepage. Link a company claim as such. Show competing estimates separately when their definitions differ.

Agents helped locate documents, extract observations, write importers and tests, propose process descriptions and review the result. Those are research tasks. A citation still has to support the precise claim. A passing test can certify arithmetic or a valid reference key without establishing the truth of a sentence.

## From files to a public page

1. **Acquire.** Choose the edition and the reporting unit. Save raw archives in the appropriate cache outside Git. Keep the original URL and any published flags. Some sources change at the same URL. Compare digests where the importer has a manifest and distinguish a new release from a replay.
2. **Normalize.** Read source codes as codes. Preserve leading zeros on products. Map places to atlas identifiers without inventing territorial splits. Keep original categories, geographic boundaries, years and unknowns. Separate estimates, withheld cells, observed zero and unavailable data.
3. **Reconcile.** Check one published total, a small country, a missing case and an extreme value. Test physical balances, denominators, rounding and signs against source examples. When the source changes, understand the change before revising expected values.
4. **Save a release.** Importers write compact data under [src/data/atlas](../src/data/atlas/) and selected map assets under [public/atlas](../public/atlas/). Use the source-specific notices and redistribution terms. Keep only the material intended for public use. Ordinary builds read the committed snapshots. They need no new research downloads or paid model calls.
5. **Calculate.** Keep transformations testable in [src/model](../src/model/). Astro creates static pages and [data endpoints](../src/pages/atlas/). Large histories and product books can be fetched per country or product. Format numbers at display time. Sort by the underlying numeric values.
6. **Present.** The [base layout](../src/layouts/Base.astro) supplies navigation and search. Astro renders the page, with React components for interactive views and small browser scripts for controls such as the production diagrams. Place the method or definition close to the chart. Make every number traceable.
7. **Validate.** Test the model and the built result. A map that appears with correct figures before its controls start working is still broken. Select a different country and confirm an actual change in units, numbers or URL.

### Which files to open

| Area | Source and calculation | Page or component |
|---|---|---|
| Navigation and search | [Site sections](../src/model/site-navigation.ts), [atlas sections](../src/model/atlas-sections.ts), [selection transfer](../src/model/carried.ts), [search entries](../src/data/atlas/directory.ts), [ranking](../src/model/atlas-directory.ts) | [AtlasFinder](../src/components/AtlasFinder.tsx), [Base](../src/layouts/Base.astro) |
| Statistics | [Indicator metadata](../src/data/atlas/metrics.ts), [units](../src/model/atlas-units.ts), [years and formatting](../src/model/atlas-present.ts), [history since 1960](../src/model/atlas-history.ts), [colour scale](../src/model/map-scale.ts) | [World](../src/pages/world.astro), [PresentAtlas](../src/components/PresentAtlas.tsx), [AtlasMap](../src/components/AtlasMap.tsx) |
| Trade and economic profiles | [Products](../src/model/trade-products.ts), [national accounts](../src/model/economy.ts), [dependencies](../src/model/reliance.ts) | [EconomyAtlas](../src/components/EconomyAtlas.tsx), [CountryEconomy](../src/components/CountryEconomy.tsx) |
| Planet | [Earth](../src/model/earth/), [resources](../src/model/resources/) | [Planet pages](../src/pages/planet/) |
| Societies | [Population and communities](../src/model/society/), [relations and institutions](../src/model/relations/) | [Societies pages](../src/pages/societies/) |
| Industry directory | [Subjects and the words that find them](../src/model/subjects.ts), [sector links](../src/model/sector.ts), [connections between industries](../src/model/industry-network.ts) | [Directory](../src/pages/industries/index.astro), [industry pages](../src/pages/industries/), [shared industry charts](../src/components/IndustryCharts.tsx) |
| Production diagrams | [Route groups and links](../src/data/production/index.ts), [stage types and graph](../src/data/production/recipe.ts), [evidence](../src/data/production/evidence.ts) | [ProductionMap](../src/components/ProductionMap.astro), [RouteComparison](../src/components/RouteComparison.astro), [styles](../src/styles/production.css) |
| Presentational details | [Map scales](../src/model/map-scale.ts), [series formatting](../src/model/atlas-present.ts) | [React sorting](../src/components/useRanking.tsx), [static table sorting](../src/components/SortableTables.astro), [styles](../src/styles/) |

## World and Economy

The country selector covers 221 economies and territories in this release. Few indicators have observations for all of them. A country can be selectable even if the map has no polygon for it. World opens globally. A selected place belongs to the section it controls. Preserve a country, comparison, year or product across navigation only when the destination understands it.

**Statistics.** Series run from 1960, or the first year the World Bank publishes, to 2025. The map opens on the most recent year with at least 80% of the peak reporting coverage that also has China, India and the United States. Income, life expectancy and people run on from 2025 as the middle of the simulated futures, in another colour and called simulated. The profile can use separate latest dates for each series. Keep the year visible, and beside it how many places report that year: a rank of 110 countries in 1960 and one of 198 in 2025 compare different sets. Keep a source’s impossible readings in the download and out of the charts, by a rule that names the measure and never the country. A zero can stand for a missing figure: Venezuela’s exports read 0% of GDP from 1991 to 2011. Current-dollar amounts move with exchange rates. See the [history tests](../tests/atlas-history.test.ts). To derive a headcount, check that the denominator refers to the same population, territory, period and age group. A percentage of employed people cannot be multiplied by the entire population. Keep the original rate available. See the [unit tests](../tests/atlas-units.test.ts).

**Colour.** The [world map](../src/components/WorldMap.tsx) has classes with round edges, the same in every year of the record: up to five for a share or a rate, up to eight for an amount, because China is thousands of times Tonga and has to stay apart from France. Two words turn the map from a share to the amount behind it, and a share without an amount in the data says so by having no second word. Where more of a measure is a better or a worse life, they run between the red and the blue of the front page. Other measures run from pale yellow to dark blue, darker for more, and brown to blue around zero. The edges come from the bulk of the figures, or [by hand](../src/data/atlas/measures.ts) where the rule would hide what matters. The maps of the subjects use a continuous scale. Large positive amounts can use square roots so smaller producers remain visible. Bounded scores and shares can use linear scales. Signed measures need both signs and a meaningful zero. Label actual ticks and units, leave absent values grey and test two very different magnitudes. Other maps have domain-specific scales. A transformed colour scale should not transform the displayed amount or the sort order.

**Trade.** World statistics answer how a country changed. Economy answers who traded with whom. All goods uses IMF partner data for 2025 in this release. A product selection switches to the CEPII BACI HS22 2024 records. BACI reconciles reporters and uses its own valuation. Pair a seller with a buyer once. For a four-digit heading sum its six-digit children. Preserve unknown quantities even when value is available. The [trade page](../src/pages/economy.astro) documents the different rules for absent observations and product balances.

Follow [France’s crude imports](https://doomanalysis.com/economy/?country=FRA&product=2709&flow=imports) through the data.

- [The product importer](../scripts/atlas-products.ts) prepares merchandise records. [The product reader](../src/data/atlas/product-routes.ts) groups the shipments. The static build provides [France as buyer](https://doomanalysis.com/atlas/products/FRA.json) and [the same product across buyers](https://doomanalysis.com/atlas/routes/2709.json).
- An origin’s share divides its value by all French imports of that heading, including origins outside the drawn map. Select a partner to inspect the two directions of trade. Balance from France’s point of view is exports less imports. Reversing the country perspective changes what the labels mean.
- A country receiving more than half of a product’s import value from one origin has a concentrated import flow by that definition. To infer a shortage, we would also need domestic output, stocks, usable substitutes, transport and replacement time. A customs code can include several grades. A line drawn between countries does not establish a shipping path.
- Compare physical oil weights with [energy accounts](../src/model/energy.ts) only after checking products, dates, scope and units. See [the reconciliation tests](../tests/energy.test.ts).

**Planet and Societies.** Climate grids, basins, administrative districts, national accounts and historical polities have different boundaries. Do not assign a multi-country total to every member. Distinguish exposure from recorded harm and a resource estimate from annual deliverable output. On social data preserve the survey wording, dates, sampling, denominator and source categories. Country of birth, citizenship, religion, language, electoral list and organization membership answer different questions. Use documented actors and dated relationships to explain coalitions and conflicts. The [Lebanon case](relations-coverage.md#lebanon) shows why the time and place of a relationship matter.

The five [coverage guides](README.md#the-present-world) contain the detailed import order, source notices, archive requirements and known exclusions. A normal site build and a full data reproduction exercise are different jobs.

## How to add depth to an industry

Start with the product or service. For electricity, ask which route makes power, which delivers it, and which moves supply to a different hour. For steel, distinguish ore reduction from melting scrap. For a semiconductor, distinguish wafer manufacture, fabrication, memory stacking and final packaging. Some processes are alternatives, some complement one another, and a process can appear in more than one industry.

Follow each input until a further step would stop changing the explanation of scale, cost, performance, reliability, geographic dependence or substitution. Link to the shared upstream page there. A power price might govern the economics of aluminium. That is a reason to document electricity use and connect to the power system, without duplicating every possible generator on the aluminium page.

Separate three representations.

- The [industry network](../src/model/industry-network.ts) connects sectors. Its process links carry no inferred transaction volumes.
- The [production routes](../src/data/production/) describe transformations, input branches, co-products and constraints. A company can illustrate a stage without supplying the adjacent company. Document an actual commercial relationship before drawing that conclusion.
- The rankings and trade tables contain measured quantities. State whether a share concerns shipments, revenue, installed stock, annual production or trade. Market leadership in one component says little about another.

### Adding or revising one route

1. Pick a concrete output and identify alternative ways to provide it. Start with a nearby definition such as [the chip routes](../src/data/production/technology.ts) or [the power routes](../src/data/production/generation.ts). Keep the route ID stable and the short name recognizable.
2. Write the main steps in physical order. The [stage tuple](../src/data/production/recipe.ts) contains a label, example actor, input → output, mechanism, constraint, evidence keys and an optional destination. For a bottleneck explain the limiting mechanism, what would relieve it and the trade-off that survives. Keep unsupported market shares out.
3. Add evidence keys and direct URLs to [evidence.ts](../src/data/production/evidence.ts). A stage lists space-separated keys. Put `[visible figure|key]` in a mechanism or constraint for an inline citation and include that key in the stage list. Check the figure in context. The other keys appear below the explanation.
4. Give each main step one illustration key from [figures.ts](../src/data/production/figures.ts). The focus and branch column are one-based. An `above` or `below` branch feeds its main step. An `out` branch leaves it. Avoid overlaps, backwards material flows and artificial chains of companies.
5. Register the route under the appropriate end use in [routeGroups](../src/data/production/index.ts). Reuse it across relevant industries. Add its short label, key input and one illustrative constraint to [compare.ts](../src/data/production/compare.ts). Use `detailRoutes` for another diagram reachable from a named step. A separate link can lead to a related industry.
6. Check the small strip and the expanded diagram. A URL such as `/industries/defense/#make-shipyard-4` opens a specific step. The number refers to the graph’s ordered nodes, main steps first and branches afterwards. Reordering steps can change existing links even when the route ID stays the same. Preserve old targets where practical and test shared URLs.
7. Check [the question builder](../src/model/production-prompt.ts). It takes the public page path and anchor, current stage, mechanism, constraint, sources and other routes in the section. The user can preview, copy and paste the question. Opening ChatGPT sends no prepared question. Never include a visitor’s personal selections or query string.
8. For a new industry, also update the directory, search aliases, country-aware links, data sources, page and navigation tests. Some pages have their own Astro file. Others are generated by `src/pages/industries/[slug].astro`. Robotics uses [its original page](../src/pages/technologies/robotics.astro). Check the generated URL for collisions.

The [production tests](../tests/production.test.ts) currently require at least four routes per page and five main steps per route. They check connectivity, arrow direction, citations, destinations, comparison coverage and the prompt. Those counts are regression checks. Choose routes for their explanatory value. A clean test run cannot identify a major process that the research omitted.

### Three pages with their own conventions

**Defence.** [The importer](../scripts/industry-defense.py) reads the SIPRI 1949–2025 expenditure workbook, edition 1.2. Run `uv run scripts/industry-defense.py path/to/workbook.xlsx` to use a retained copy. Omitting the path downloads the edition named in the file. The result is [a compact snapshot](../src/data/atlas/defense.json). The workbook provides spending, GDP share, spending per resident and series for real change. The importer converts millions to dollars, proportions to percentages and computes 100 × (2025 / 2015 − 1) using constant 2024 dollars. A growth flag can come from either endpoint. At release, 151 places had data and 146 had both endpoints. Keep the published world total separate from the sum of visible rows.

The figures for the world GDP share and per-person amount, the ten contractors, the suppliers and recipients and their partners are maintained separately in [defense.ts](../src/model/defense.ts). Refresh them against the linked SIPRI reports, including the footnotes, reporting years and flags. The two directions of the 2021–25 transfers table each have their own worldwide denominator. A partner’s percentage is conditional on the country in its row. Expenditure includes operating costs. Revenues include foreign sales. Transfers measure volume. Adding these measures would count different things and sometimes the same purchase twice. See [the page notes](../src/pages/industries/defense.astro), [tests](../tests/defense.test.ts) and [SIPRI terms](https://www.sipri.org/about/terms-and-conditions).

**Housing.** [The importer](../scripts/industry-housing.py) runs as `uv run scripts/industry-housing.py path/to/empty/cache`. It downloads each source once and writes [the snapshot](../src/data/atlas/housing.json) and [the yearly series](../src/data/atlas/housing-history.json). Counts for Germany, Austria and Poland come from releases and are written in the script. Change the period constants, the reference years copied from the OECD notes and [the model](../src/model/housing.ts) together.

- Eurostat’s cost overburden includes energy, repairs and taxes. The OECD rent burden covers rent alone and tenants alone. Keep them apart.
- OECD and BIS house price levels are indices. Compare changes since 2015, never levels. The rent index follows all tenants, so it trails the rents asked for new leases.
- The OECD table of completed dwellings mixes completions, starts and permits. Use the statistics offices, and name what each one counts beside its figure. Leave out a country that publishes only permits or starts.
- UN-Habitat marks some slum shares as the country’s own definition. They appear with † when the country is selected and stay off the map and the ranking.
- ILO modelled values after 2024 are projections in the edition used. Construction (ISIC F) covers roads and offices as well as homes.
- The US cost survey rests on 41 answers. Its shares describe the builders who replied.

**Robotics.** Keep the shipment window and definition beside the market chart. A pictured model is an example of a manufacturer’s range. Label the ability index as invented. Do not fit one trend to success rates on unrelated tasks. Separate design gains from intervention rates, uptime, factory capacity, fleet retirement and the tasks people still perform. Check the [Markdown](https://doomanalysis.com/technologies/robotics/notes.md) and [JSON](https://doomanalysis.com/technologies/robotics/data.json) exports against the same source records as the page.

## Boundary with Century

The atlas shows observations and labelled calculations. [Century](century/engine.md) simulates possible futures. A page of the atlas can stand beside a future, and it never sets a chance. The country files in `src/data/century/countries/` serve both: the Divides pages show them, and the engine reads them. [Its data note](century/data.md) lists what else the engine reads.

The chains quoted from Wikipedia use exact sentences from pinned revisions and arithmetic that a reader can redo. [Commands and rules](../README.md#who-controls-each-step-quotes-from-wikipedia).

## Practical checks before a release

From a clean checkout use a Node version with TypeScript stripping. Node 24 was used for the December release. Install the lockfile with `npm ci`. Use `npm run dev` to preview changes. The standard checks in [AGENTS.md](../AGENTS.md) apply before merging. For a focused pass while editing, run the relevant subset first.

```sh
node --experimental-strip-types --test tests/production.test.ts tests/defense.test.ts tests/housing.test.ts tests/site-navigation.test.ts
node --experimental-strip-types --test tests/atlas-*.test.ts tests/economy.test.ts tests/energy.test.ts
```

- On desktop and a narrow phone, change the measure, sort both directions, inspect a missing observation and return to the world view. Select a bilateral trade pair and switch products. Ensure the map, heading, ranking and denominator follow the same selection.
- On a diagram, choose a different route in the overview and again in the dialog. Try a branch, a keyboard step, a source link and a direct URL after reload. Check the question preview and that country and query information stay out. Verify Escape, back navigation and the absence of horizontal page overflow.
- Check the built site with `npm run preview` as well as the development preview. A successful static render can conceal a browser error that prevents interaction. Use a fresh preview if dependency caches change during testing.
- Inspect `git status` and the staged diff, especially generated files. Keep mock data, private notes, input archives and access credentials out. Publish verified changes through Git on `main`. Check the automatic Cloudflare build for that commit and open the affected public URLs after it completes. Never run a manual production deployment.
