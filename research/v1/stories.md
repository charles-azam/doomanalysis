# Play a future

The front page offers a conditional experiment. The world atlas at /atlas/ retains the observations. The lab at /lab/ accepts a complete experiment as URL parameters. Earlier /simulate/ lab links forward the original query and fragment.

## Reproduce a run

Open /simulate/?future=1 for the Kenya rice case. The URL can specify a chapter from 1 to 5, a choices integer from 0 to 31 and a country code to follow. The least significant bit removes the first chapter’s export limit. The next bit removes the second, and so on. Follow changes the reporting area only. A bare visit starts with Kenya and later bare visits in the same tab draw a new opening if session storage is available.

The generator in src/simulation/stories.ts combines 20 authored premises and eight sets of parallel events. A deterministic permutation chooses five different products and five different destinations, ending with a grain market. These are 1,000 distinct plans with recurring premises. Their frequency has no statistical interpretation. The 100 harvest calendars repeat across the plans. The selection of an event and its timing, duration, scale and narrative are fictional. No model assigns a chance. No language model runs in the browser or during the build.

All 24 years run in order. Chapters inspect 2029, 2034, 2039, 2044 and 2050. A chapter's main restriction lasts three years. Concurrent changes can overlap and include gains in production. They have no assumed causal relationship to the main restriction. Selected chapters call attention to a particular route. Other countries and other years remain available in the lab. Dotted routes on the globe show up to 14 other mapped buyers in order of baseline volume or value. Routes depict trading partners, not physical paths.

[Trade and grain equations](simulation.md) govern every run. The scenario uses domestic priority, full access to starting stocks, 10% extra sales and planting caps, population-scaled grain demand and a 0.1 sensitivity to urea losses. Reversing a decision removes only the named restriction. The comparison recomputes the ledger with that restriction restored while retaining all other choices, harvests and parallel events. The lab receives the exact shocks, year, reporting area, market and response parameters.

Kenya in the first run begins 2029 without carryover rice. Supply for domestic use is 215,229 tonnes of production and 577,078 tonnes of imports, with no exports or closing stocks. Against planned use of 1,012,802 tonnes, the gap is 220,496 tonnes. Values are independently rounded. Removing the Indian restriction gives a 50,922 tonne gap. This is a change in the model's total use account. It cannot establish a household food shortage.

## Population and conflict

A country panel shows UN World Population Prospects 2024 estimates for 2023 and medium projections for 2050. At constant use per person, the ratio of aggregate requirements equals the population ratio. Annual net migration cannot identify a bilateral flow or establish a causal effect on housing, living standards, public spending or conflict. The trade simulator makes no inference about political behaviour. See the separate observed conflict and forecast tests.

## Two oil questions

Future 14 sets all crude export limits to zero for 2028–30. Usual orders are valued at fixed 2024 BACI prices. The experiment measures gross trade exposure. It has no crude stocks, domestic extraction, refinery configuration, substitution, sectoral fuel needs or estimates of economic damage.

The /oil/ experiment uses the EIA petroleum release pinned in pipeline/doom_pipeline/balances.py. Rebuild from the same cache as the physical balances.

```sh
cd pipeline
uv run python -m doom_pipeline.oil --cache /path/to/atlas-cache
```

The importer selects world annual consumption in thousands of barrels per day, 2000 through 2025, from EIA rows marked Derived. It requires seven components and one total each year. It rejects duplicates, negative or missing figures, changes in attribution, and a discrepancy exceeding 500 barrels per day. This tolerance covers the separate totals in the snapshot. The table keeps the actual difference. The refined petroleum products aggregate overlaps the selected components and is excluded.

The counterfactual removes selected components from the daily volume for one historical year without substitution. Divide their sum by the full component sum for the share. Keep the unrounded numbers until display. This account includes other liquids and measures volume only. It cannot convert lost barrels into energy services or a probability of collapse. Source URL, release and SHA-256 are in /oil.json.

Run npm test for cases covering numbered plans, replay links, calendar and decision isolation, crude trade and reconciliation of all 26 years.
