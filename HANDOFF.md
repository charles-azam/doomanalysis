# Doom Analysis · Start here

**25 December 2026 · [Website](https://doomanalysis.com/) · [All releases](https://github.com/charles-azam/doomanalysis/commits/main)**

Read this first, then [how the site is built](research/methodology.md) for a change to the website or [the forecasting brief](research/forecasting/README.md) for the next discussion. [AGENTS.md](AGENTS.md) has the repository rules. These notes describe the release of 22 December and [what the release of 25 December added](#added-on-25-december-2026). Check the latest commit and the working tree before assuming nothing has changed.

## Where we left off

We spent the last phase trying to make the world as it is today worth exploring in its own right. We have reached a good stopping point for that phase. Every industry now has a choice of processes. Defence is live. The website still serves the existing Wikipedia and Jev futures through 2100.

The last discussion was about whether we know enough to return to forecasting. **The recommendation was to start designing and testing the next model. The design has not been agreed.** No new model has been commissioned, no change to the published probabilities is implied, and the atlas has no automatic path into the forecast.

A productive opening for a new conversation would be this.

> A family can afford to keep its home warm. After a gas shock its bill falls by a quarter. Did better equipment save it money, did a subsidy move the cost elsewhere, or did the family stop heating the bedrooms? What would we need to observe to tell those stories apart?

This gets us straight to the unsettled question about prosperity. We know the outcomes we care about. We still need to decide what counts as doing exceptionally well, how many people meet that standard simultaneously, and which of those things we can actually measure. [The proposed first study](research/forecasting/README.md#a-proposed-first-study) uses heating to make the choice concrete. It is an invitation to discuss the method before implementing it.

### A prompt for the next discussion

> Read the handoff and the forecasting brief. Help me decide how to measure prosperity before we build a new simulation. Use concrete cases where two plausible definitions disagree. Start with one family’s heating bill and work up to what we can honestly say about 90% of a country. Tell me what you would measure, what the site already has and what is missing. Keep the existing forecasts in place.

## What the site should let someone do

Start with a country, a product, an industry or a technology. Follow a question far enough to understand how something works, what limits it, who provides it, who depends on it and how much the answer could matter. A useful page should still be worth opening when the reader has a capable AI assistant beside them.

Try these paths in the published site. They double as checks after a change.

| Starting point | What to try | Detail worth preserving |
|---|---|---|
| [World statistics](https://doomanalysis.com/world/) | Choose a measure, select a country and inspect its history. Compare another country. Switch between a rate and a total where available. Play [fertility since 1960](https://doomanalysis.com/world/?metric=SP.DYN.TFRT.IN&year=1960). | The first view is the world, and it loads 2015 onwards only. The legend has values and units. A year change keeps its colour scale. |
| [France and China](https://doomanalysis.com/economy/?country=FRA&partner=CHN) | Inspect trade in each direction and sort the products by balance. Then look at [France’s crude oil suppliers](https://doomanalysis.com/economy/?country=FRA&product=2709&flow=imports). | A selected pair isolates that relationship. Product trade and total goods can have different years and definitions. |
| [Economic profile](https://doomanalysis.com/economy/profile/?country=FRA) and [dependencies](https://doomanalysis.com/economy/dependencies/?country=FRA) | Move from the structure of the economy to the suppliers that dominate particular imports. | A high import share identifies a question about substitution. It alone cannot establish the severity of a shortage. |
| [Planet](https://doomanalysis.com/planet/) | Compare [Egypt’s freshwater](https://doomanalysis.com/planet/water/?country=EGY), [Peru’s oceans](https://doomanalysis.com/planet/oceans/?country=PER) and [Chile’s minerals](https://doomanalysis.com/planet/minerals/?country=CHL). | Separate the physical endowment, technical potential, economically recoverable supply, installed capacity and actual output. Show the gaps in evidence. |
| [Societies](https://doomanalysis.com/societies/) | Trace [Lebanon](https://doomanalysis.com/societies/lebanon/) through communities, institutions, elections and documented conflicts. | Use dates and named organizations. A population share alone says nothing about an individual’s decisions or the cause of a war. |
| [Divides](https://doomanalysis.com/societies/divides/) | Open [France](https://doomanalysis.com/societies/divides/fra/), then a divide, its sides and its sources. Follow a rival state to its own page. | Organizations act, communities do not. How far a divide has gone is a judgment and says so. Points a second reader could not confirm stay listed. |
| [Industries](https://doomanalysis.com/industries/) | Compare [steelmaking](https://doomanalysis.com/industries/steel/), [agriculture](https://doomanalysis.com/industries/agriculture/) and [semiconductors](https://doomanalysis.com/industries/semiconductors/). Open a stage and follow an input. | Read the physical transformation, the supplier’s role, the constraint and the evidence together. Products belong in context. |
| [Medicine](https://doomanalysis.com/industries/medicine/) | Follow a tablet, an antibody and a saline bag, then compare where active ingredients are registered with what countries spend and how many children die. | Registers count permissions, not tonnes. Trade value and health outcomes belong on one page without being divided into each other. |
| [Energy](https://doomanalysis.com/industries/energy/) | Compare generation, heat, fuel and storage. Open a diagram, select a step, inspect the prepared question and follow the source. | Generating electricity and moving it in time serve different purposes. A comparison should say which service a route provides. |
| [Robotics](https://doomanalysis.com/technologies/robotics/) | Compare shipments, then inspect the robot and a component. Check the scoring appendix. | A manufacturer’s shipments cover a range of models. The ability index is editorial. A pilot, a benchmark and commercial deployment answer different questions. |
| [Housing](https://doomanalysis.com/industries/housing/) | Compare a concrete block, a timber house and a deep retrofit. Then change country and measure. | Rent burden, cost overburden and overcrowding count different people. Homes completed depend on what each office counts. |
| [Defence](https://doomanalysis.com/industries/defense/) | Change country, rank by real spending change, compare supplier and recipient tables. Reopen [hull assembly](https://doomanalysis.com/industries/defense/#make-shipyard-4). | Expenditure, arms revenue and transfer volume are three distinct measures. A support programme belongs alongside new production. |
| [Futures](https://doomanalysis.com/) | Pause a future, inspect the events, then trace a result through [Method](https://doomanalysis.com/method/) and [country futures](https://doomanalysis.com/country-futures/). | The published scenarios are a separate model. Its country grades are judgments, while the World atlas displays observations and labelled calculations. |

## Decisions that took several iterations

**Keep the main navigation stable.** World, Industries and Futures stay in place. Statistics, Economy, Planet and Societies are sections of World. Robotics belongs to Industries even though its long-standing address begins with `/technologies/`. The home address still opens Futures. A country control belongs beside the information it changes.

**Make the page short to enter and deep to explore.** Put the useful visual and the measure near the top. Keep a single industry page. Give competing approaches equal care across all industries. The first detailed example should never silently stand for the entire field. Keep the comparison within reach on the small diagram and inside the expanded view. A reader on a phone should be able to see what changed after tapping.

**Preserve the visual language.** Computer Modern serif, the feel of a technical publication, restrained colour, thin rules, legible labels and proportionate bars. Numerical legends, comparable scales, precise units, natural sorting and sensible missing states matter more than decoration. Reserve movement for things such as the direction of a flow or the mechanics of a joint. Avoid a wall of controls, a long introduction, a row of rhetorical questions or a separate sentence beneath every number.

**Assume different levels of knowledge.** A specialist should be able to audit a number quickly. A newcomer should see enough to know which part to investigate. Put methods, caveats, references and calculations at the point of use or one action away. Let readers take a question and its sources to their own assistant. Keep the interaction voluntary.

**Say what would change an answer.** For a robot hand, “dexterity” barely identifies the question. Follow the route from motor size, gearing, heat and mass to fingertip force. A remote motor can shift the problem to tendon friction, control and maintenance. Ask what could be measured, what would improve it, and which constraint would remain. Apply the same effort to a reactor cooling loop or a grain terminal.

**Start with real scale.** Show units, dates and a comparison the reader knows. Cars per year can illustrate factory scale for robots. A conversion from car plants to robot output still needs evidence about parts, cycle times, yield and labour. An arbitrary growth-rate chart adds little. Mark any invented index, assumptions or scenarios where readers see the result.

## Where to work

| Task | Read next |
|---|---|
| Reproduce a release, update an observation or add a route | [Methods and contributor guide](research/methodology.md) and [commands](README.md) |
| Understand what the source files cover | [Five coverage guides](research/README.md#the-present-world) |
| Resume the discussion of abundance, catastrophe, resources, AI or history | [Forecasting brief and nine working papers](research/forecasting/README.md) |
| Understand the existing forecast or rerun it deliberately | [Forecast layers](README.md#published-forecast-layers), [agent instructions](AGENTS.md) and [cause audit](research/v0.5/audit-causes.md) |

## Added on 25 December 2026

- **World statistics** go back to 1960. The page carries 2015 onwards and fetches a measure’s full series when an earlier year or a country’s chart needs it.
- **Medicine** and **Housing** are new industry pages. There are now 30 industry entries plus the steel and copper comparison, 114 distinct diagrams and 756 distinct steps.
- **Divides**, under Societies, has one page per country file in `src/data/century/countries/`. A new file adds its page, its row and its place on the map.
- **A fact check** of 1,575 figures reported 30 findings. 29 were corrected and one was rejected. [The record](research/audit-2026-12-23.md) says what is still unchecked, including the new pages.
- **Every page** now has its own title, a description under 160 characters, a canonical address and a picture for shared links. The build stops otherwise, and it writes `/sitemap.xml`.
- **Two sections under Societies**: the same origin in different countries (work and crime of migrants by origin and host, each with its source and its limits, [the notes](research/century/origins.md)) and what the law says of leaving a religion. Both speak of groups, laws and records, never of a faith as a whole.
- **Century** (`/century/`) is a new section: a simulation of 177 countries from 2026 to 2100, told as a history written in 2100.
  It uses no Jev and no model of another company. Start with the first page of [the engine guide](research/century/engine.md) and its “What it found”, then
  [the brief for the written histories](research/century/books.md), [the brief for the told ones](research/century/telling-general.md), [the hinges](research/century/hinges.md),
  [the past starts](research/century/replay.md) and [what is still wrong](research/century/next.md). Twenty futures have a history written by Claude. A program tells the others.
  After a change to the engine, rebuild in the order of section 18 of the guide: about three hours. `tests/century-stamps.test.ts` names every result that another engine made. Then `check-book.ts --carry` moves the marks of the written histories to the new events, and each history has to be read against its new record.
- Century and the published forecast at `/` are two separate models and disagree in places. Neither reads the other's data.

## Release and history

At the release of 22 December there were **28 industry entries plus the steel and copper comparison**, **99 distinct diagrams** and **654 distinct steps**. A route can appear on several pages. The release passed 640 tests, type checking, the static build and the Worker dry run. The comparison was exercised at phone width across all 29 diagram pages. All 30 published pages including the directory matched the tested build after normalizing build-specific identifiers and minute SVG rounding differences.

One important detail for a new session reading Git history. Earlier experiments with a different atlas and 2050 simulation precede [the deliberate restoration](https://github.com/charles-azam/doomanalysis/commit/8cfc3ddf75e5a2f2e9c60f3d96d5fc70b5a41042). They are useful prior work. Their appearance in the history does not mean they are part of the current application. Start from the checked-out tree, current tests and published routes.

This is a public repository. Keep durable decisions, methods, sources, limitations, worked examples and failed tests. Leave private conversations, personal details, local environment information, credentials and unpublished source archives out of the handoff. Update this document when the next decision changes where someone should start.
