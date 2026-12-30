# Doom Analysis

[Start here to work on it](HANDOFF.md) · [Research methods](research/methodology.md) · [Research index](research/README.md)

What could the world look like in 2100, and what does it look like today? The site answers the first question with Century,
a simulation of 177 countries run 10,000 times, and the second with an atlas of countries, trade, industries and resources.

It is an Astro site at [doomanalysis.com](https://doomanalysis.com/), served as static files by a Cloudflare Worker named `doom`.
`www.doomanalysis.com` and `doom.charlesazam.com` redirect there. So do the addresses of retired pages (`worker/index.ts`).

## The pages

| Menu | Addresses | What they show |
|---|---|---|
| The future | `/`, `/century/focus/`, `/century/`, `/century/you/`, `/century/hinges/`, `/century/2000/`, `/century/ai/` | How the 10,000 futures end, one future year by year with everything that happens in it, one century read as a history, one life, what an event changes, a guess tested on the past, and 2028, 2031 and 2036 if AI takes the jobs |
| The world today | `/today/`, `/countries/<name>/`, `/world/?country=`, `/economy/`, `/industries/`, `/technologies/robotics/`, `/planet/`, `/societies/` | One map of every country with 75 statistics since 1960, three of them simulated to 2100. It leads to a page per country, then to the subjects of the atlas under seven headings |
| Method | `/method/` | How a century is simulated, how it did on the past and what is left out, in two minutes; every test, judgment, source and equation under `/method/details/` |

The menu is in `src/model/site-navigation.ts`, the list of subjects in `src/model/subjects.ts`, the frame of every page in
`src/layouts/Base.astro`. The address of a country comes from `slugOf` in `src/model/country-path.ts`.

## Run it

```bash
npm ci                          # use the committed lockfile with Node 24
npm run dev                     # http://localhost:4321
```

Before merging:

```bash
npx astro sync                  # types, on a new checkout
npm test                        # end-to-end on mock data, then checks on the committed data
npx tsc --noEmit
npm run build
npx wrangler deploy --dry-run   # check the deploy without deploying
```

**Deploys go through Git.** Cloudflare Workers Builds deploys `main` to production. Contributors with write access merge
into `main` themselves once the checks pass. Never run `wrangler deploy` by hand: the next Git build would overwrite it.
The build needs 4 GB for Node, which `npm run build` asks for.

The build reads committed data only. It downloads nothing and calls no paid provider. It ends by reading the head of every page
(`src/integrations/page-heads.ts`). It stops on a missing or repeated title or description, a description of 160 characters
or more, a wrong canonical address or a missing picture, then writes `/sitemap.xml`. The pictures shown beside shared links are
in `public/share/`, with their alt texts in `src/data/share.ts`. `npm run pictures` redraws them from the committed data.

## The Century simulation

`/century/` runs in the reader's browser from committed data. [The engine](research/century/engine.md) says what is fitted, what is published and what is judged.

| Command | What it does |
|---|---|
| `npm run century:check` | Checks every country file, every telling and every written history, if there is one, against its rules |
| `node --experimental-strip-types scripts/century/record.ts 7 2030` | Prints what happens in one decade of future 7, with causes |
| `node --experimental-strip-types scripts/century/ensemble.ts 10000` | Runs all the futures and writes the figures of the shelf and of Your life |
| `node --experimental-strip-types scripts/century/levels.ts 10000` | Runs all the futures under each of the three assumptions and counts the worst level each reaches, for the method page |
| `node --experimental-strip-types scripts/century/ends.ts 10000 13` | Runs all the futures under each of the three assumptions and counts how people live in 2100, for the front page |
| `node --experimental-strip-types scripts/century/worst.ts 10000 13` | Runs all the futures and counts the catastrophes, how the wars of today end, the civil wars and the wars between states, for the front page |
| `node --experimental-strip-types scripts/century/parts.ts 10000 13` | Writes what the life score of each country is made of, and how the futures would end under another choice of weights |
| `node --experimental-strip-types scripts/century/tests.ts 240 9 --write` | Runs the tests of [tests.md](research/century/tests.md) and writes the table of the method page |
| `node --experimental-strip-types scripts/century/ai.ts` | Runs 2028 to 2036 with every job kept and with the jobs lost to AI, for `/century/ai/` |
| `node --experimental-strip-types scripts/century/countries.ts` | Runs all the futures again and writes the ranges and dangers of the country pages, `ahead.json` |
| `node --experimental-strip-types scripts/century/replay.ts --runs 1000 --write` | Starts the engine in 1980, 1985 and every fifth year to 2010 and scores it against what happened and simple rules |
| `node --experimental-strip-types scripts/century/bets.ts` | Writes the forecasts for 2027 to 2029, to be checked in 2030. It refuses once 2027 has begun |
| `node --experimental-strip-types scripts/century/guide.ts` | Writes the numbers of the engine guide from the data files and the code. To run last; `--check` only compares |

Data derived from others keep the terms of their source, some of them non-commercial: [the sources, their terms and how to cite them](research/century/data.md#terms-and-citations).

A change of the engine or of a country file changes every future. Rebuild in the order given in [the engine guide](research/century/engine.md)
and read `npm test`: it plays the written histories again and compares them with the committed files.

## World atlas and industries

The atlas at `/world/` compares annual country indicators. `/economy/` maps trading partners and shows national and bilateral product balances. Both use the committed data in
`src/data/atlas/`.
Run `npm run atlas -- --refresh` to update the snapshot from World Bank indicators, the World Happiness
Report workbook and IMF IMTS. Downloads use curl and unzip. Set `ATLAS_CACHE` to reuse a local directory
of raw inputs with `npm run atlas`. Update the year range, workbook edition and IMF query together.
The build itself runs offline. `/atlas/observations.json` provides every annual series since 1960 and `/atlas/FRA.json` is an
example of the per-country trade files. G001 is the world total. The mirror series uses partner reports.

Run `npm run atlas:totals -- --refresh` after updating the atlas to fetch the additional World Bank
series for the unit selector. The snapshot includes one prior year for annual changes. Direct series,
formulas and source codes live in `src/model/atlas-units.ts`. Missing inputs leave a gap.

Then run `npm run atlas:history -- --refresh` for 1960–2014. It reads the World Bank's CSV archive of each
indicator (97 files, 8 MB) and stops if a year shared with the two snapshots differs, so every chart stays within
one release. It writes `history.json.gz`, read at build time only, and `coverage.json`, the few numbers the page needs before it
loads a history: places reporting each year and the range of the colour scale. The page carries 2015 onwards and
fetches `/atlas/series/{code}.json` (`{code}.total.json` for a calculated total) for an earlier year or a country's chart.
Readings a measure rules out are withheld by `impossible` in `src/model/atlas-present.ts` and stay in the download.
Notes on borders and methods are in `src/data/atlas/breaks.ts`. After a release, revise the start years in
`src/model/atlas-search-dates.ts` if the tests ask for it.

Run `npm run atlas:products` for bilateral merchandise by HS heading. It downloads the CEPII BACI
HS22 January 2026 archive and UN Comtrade H6 labels into the same cache. The build reads the
committed compressed snapshot and serves one JSON file per buyer at `/atlas/products/FRA.json` etc.
Each four-digit heading maps to supplier code and USD pairs, largest first. The denominator includes
all origins, even codes outside the atlas. Keep BACI's 2024 values separate from the 2025 IMF series.
The build also groups these records by product at `/atlas/routes/{HS4}.json`, keyed by buyer.
For example, `/economy/?country=FRA&product=2709&flow=imports` maps France’s crude oil suppliers.
Omit `flow` for two-way trade, or use `flow=exports` for destinations. Add `partner=USA` for the bilateral balance.

The country picker is shared across Trade, `/economy/profile/?country=FRA` and
`/economy/dependencies/?country=FRA`. Use `&flow=exports` for customers, `&partner=CHN` for
a single majority partner or `&scope=all` for every leading partner in the product table.
Rebuild the four snapshots with `npm run atlas:structure`, `npm run atlas:fiscal`,
`npm run atlas:company-profile` and `npm run atlas:reliance`. Each accepts `-- --refresh`.
Run the last command after updating `atlas:products`. It follows the leading 2024 partner
back through the two earlier years of BACI HS22 and reads FAO food balances.
Production, physical energy and fertilizer balances, and shipping dependencies reuse
the other industry snapshots at build time. See [coverage and calculations](research/industry-coverage.md#country-economies).

France’s branch detail at `/economy/?country=FRA#economy` uses INSEE tables 6.201 and 6.202.
Run `npm run atlas:france -- --refresh` to fetch the 2005–2025 series again, or omit `--refresh`
to reuse `fr.xlsx` in `ATLAS_CACHE`. The branch hierarchy, energy and company figures and their
sources live in `src/data/atlas/france.ts`. The build creates one trade account per country at `/atlas/economy/{ISO3}.json` from the
existing BACI snapshot and industry tables. Branch shares use current prices. Compare real
growth using each branch’s own chain-linked series.

The agriculture page joins the 2024 trade records (including buyers outside the country atlas in
`other-buyers.json.gz`) to FAOSTAT crop series for 2000–2024. Run `npm run atlas:harvest -- --refresh`
to rebuild `harvest.json.gz` from the FAOSTAT QCL archive. The crop-to-HS mapping and scope notes are
in `src/model/agriculture.ts`. Check units and coverage before updating the common year. Each heading
has its own file, e.g. `/atlas/agriculture/1001.json` for wheat and meslin.

The energy and oil pages at `/industries/energy/` and `/industries/oil/` use UN energy balances
and commodity statistics (2000–2024) plus BACI 2024 weights and values for HS 2709 and 2710.
Run `npm run atlas:energy -- --refresh` to rebuild `src/data/atlas/energy.json.gz`, or omit
`--refresh` to reuse cached downloads. Keep the trade year in sync with `atlas:products`.
The build serves each history at `/atlas/energy/{ISO3}.json`. Field codes, unit conversions
and the treatment of stock changes and exports are in `src/model/energy.ts`.

Run `npm run atlas:materials` after refreshing the Economy product files to build Steel and Fertilizers.
This joins the published four-digit BACI trade routes with World Steel in Figures (2024–26 editions),
UN electricity use in iron and steel (7000, transaction 1211), and FAOSTAT Fertilizers by Nutrient.
The build combines `materials.json.gz` with the other sector data by country and year.
Keep nutrient mass separate from the customs categories, which group mixed products under HS 3105.

Run `npm run atlas:processes` for Cement, Aluminium, Copper and Plastics. Use `--refresh` to replace
cached USGS tables and the HS22 BACI archive. Run after updating World Bank population and keep
the same BACI edition as Economy. The snapshot adds to the steel and fertilizer series, reusing
the copper series and HS 2603 and 7403 markets from `atlas:sectors`. The electricity comparison
uses UN generation already in that snapshot. See [coverage and follow-up work](research/industry-coverage.md).
The supply-chain map at `/industries/` takes its routes and references from `src/model/industry-network.ts`.

Run `npm run atlas:generation` for solar and wind capacity, equipment trade, and hourly grid comparisons.
The command uses IRENA via Our World in Data, BACI HS22 and Fraunhofer ISE Energy-Charts. It writes
`generation.json.gz` and `grid-weeks.json`. Use `-- --refresh` to replace cached downloads.
The build joins these to the UN generation, nuclear and USGS series from `atlas:sectors` and computes generation shares.

Run `npm run atlas:medicine` for Medicine. It reads the committed BACI snapshot already published in
Economy, so it downloads no trade archive, and five World Bank health indicators (2000–25). It writes
`medicine.json.gz`: HS chapter 30 exports and imports for 2024, HS 3002 exports, and health spending,
the out-of-pocket share, DTP3 coverage, deaths before five and life expectancy by country and year.
Spending and the out-of-pocket share end in 2023, the other indicators in 2024. Use `-- --refresh` to
replace cached downloads. Keep the chapter-30 headings out of `atlas:sectors`, which would otherwise
count them twice.

Run `npm run atlas:sectors` after refreshing Energy to rebuild the fuel, power, mineral and chip data.
It reuses the energy snapshot and UN balance downloads, plus UN commodity statistics (2000–24),
USGS Mineral Commodity Summaries and Minerals Yearbook (2020–24), and CEPII BACI HS22 (2022–24).
Use `-- --refresh` to replace cached downloads. The build reads `sectors.json.gz` offline and emits
`/atlas/sectors/{ISO3}.json`. Keep six-digit product comparisons separate from their broader
Economy headings. Refined cobalt and uranium use international coverage excluding the US.

Run `npm run atlas:transport` after refreshing Energy to rebuild the transport indicators,
world rail totals and vehicle production (UIC and OICA PDFs via `uv` and PyMuPDF), electric car sales shares
and BACI equipment trade.
Run `npm run atlas:shipping` to refresh the separate PortWatch and country dependency data.
Both scripts cache downloads in `ATLAS_CACHE` or the temporary `doom-atlas` directory.
Pass `-- --refresh` to replace cached sources. See [coverage](research/industry-coverage.md) for periods and exclusions.

The [Divides pages](https://doomanalysis.com/societies/divides/) show who acts in a country and what divides them. They read one
file per country in `src/data/century/countries/`, in the format of `src/model/century/dossier.ts`. A new file adds its
page, its row and its place on the map at the next build. See [what the files hold](research/relations-coverage.md#divides).

The [coverage guides](research/README.md#the-present-world) document the Planet and Societies importers,
geographic boundaries, reuse notices, cache requirements and reproduction checks. Those datasets have
their own scripts under `scripts/earth/`, `scripts/resources/`, `scripts/society/` and `scripts/relations/`.

## Who controls each step: quotes from Wikipedia

Nine files in `src/data/chains/` hold figures quoted word for word from English Wikipedia, each at a pinned revision. Shares and
ratios are formulas on those figures (`src/model/chain.ts`). `src/data/world/tables.json` holds the whole table behind a box whose
largest holder is quoted from a table row, and the company tables of `src/data/world/extra-tables.ts`.
The industry pages read both. The rankings of `src/data/atlas/holders.json` are made from them.

```bash
npm run wiki -- search "copper production by country"
npm run wiki -- read "Copper"              # the article as plain text, cached under research/v0.4/wikipedia/ (not in Git)
npm run chain -- src/data/chains/*.json    # every quote at its revision, every formula
npm run facts                              # which quotes has Wikipedia changed since?
npm run tables                             # read the tables again into src/data/world/tables.json
node --experimental-strip-types scripts/atlas-holders.ts    # rebuild holders.json from the two
```

A quote may be edited by hand only as a copy from Wikipedia, and `npm run chain` must accept the file. Never edit `tables.json` by hand.
[What the research of each chain left unsure](research/README.md#the-chains) is kept with the instructions it followed.

`src/data/world/alliances.json` is the list of military alliances of one pinned revision. `scripts/century/pairs.py` reads it.

## Industry diagrams and technology research

The industries and the words that find them in the search are in `src/model/subjects.ts`.
Individual comparison pages use the series above, sector studies and selected pinned Wikipedia tables.
`src/data/atlas/industries.ts` supplies the older sector summaries. The interactive diagrams have a
[separate route registry](src/data/production/index.ts). Follow [the route guide](research/methodology.md#adding-or-revising-one-route)
when adding a process, evidence, an alternative or a cross-industry link.

The [Defence page](https://doomanalysis.com/industries/defense/) combines a SIPRI spending snapshot
with separately maintained tables of companies and transfers. See [the refresh notes](research/methodology.md#three-pages-with-their-own-conventions)
before changing the workbook or the comparison period.

The [Housing page](https://doomanalysis.com/industries/housing/) compares prices, rents, overcrowding,
slum housing and homes completed by country. `uv run scripts/industry-housing.py <empty-cache-directory>`
rebuilds its snapshot. Definitions and sources live in `src/model/housing.ts`.

The [robotics page](https://doomanalysis.com/technologies/robotics/) leads with production and shipments.
Its ability index is an invented editorial scale.
The interactive robot and its market definitions use `src/data/robot-atlas.ts`. Benchmark arithmetic is in
`src/model/robot-atlas.ts` and the separate US occupation sample is in `src/data/robot-work.ts`.
Four scenarios separate gains in unaided work per shift from
factory expansion. The page, Markdown calculations and annual JSON series share the sources
in `src/data/robotics.ts` and the projections in `src/model/robotics-research.ts`. Fleet arithmetic lives in
`src/model/robotics.ts`. Keep the reporting period, source links and review date together when updating the data.

## What was retired

Until December 2026 the front page showed a forecast made from sentences of Wikipedia and the answers of a decision model, Jev.
Its pages, data, commands and research are no longer in the tree. They are under the tag
[`v0.4`](https://github.com/charles-azam/doomanalysis/tree/v0.4). The tag [`v0.3`](https://github.com/charles-azam/doomanalysis/tree/v0.3)
holds the version before it. The Worker sends every old address to the page that now answers the same question.
