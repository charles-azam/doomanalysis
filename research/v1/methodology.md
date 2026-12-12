# The atlas

Our unit of work is a question about a place or a system. Identify what can be measured, over what period, how the system balances, what crosses the boundary and where the evidence runs out. Link the same indicator across places. A new country inherits the same definitions.

## Publishing evidence

* Prefer the original statistical agency, then a documented harmonization by a reputable publisher. Inspect definitions, release dates, territorial boundaries, terms of reuse, revisions and known breaks. Record access and transformation instructions alongside each importer. Block publication of series with unresolved reuse issues.
* Label a publisher's estimate, reported observation, projection, calculation and conditional scenario according to the available metadata. A statistical series may mix estimates and reports. Say so if individual observation status is unavailable. Use the date measured on screen and the release or extraction date in provenance.
* Preserve original units and precision in data. Display rounding belongs in the UI. No arithmetic across incompatible scopes, units, years, price bases or geographic boundaries. Identify coverage before aggregation. Prefer a publisher's world aggregate. Never sum percentages or add world totals to their parts.
* Missing, suppressed and undefined values stay absent. Do not fill gaps or turn them into zero. Publish sample sizes. No country score. National averages do not establish conditions for women, a median household or a particular region.
* Use dated, attributed excerpts for historical context, keep original wording and revision links. No generated summaries, ratings or predictions. A research agent can find evidence. Its assertion is never itself evidence.
* Name the denominator, time window and direction of each ratio. A trading partner is not necessarily the producer. Stock, flow, value, volume, direct exposure and dependency are different quantities.
* Check a change against known rows and edge cases, reproduce from the same inputs, examine the biggest changes and log unresolved gaps. Do not silently overwrite previous issued forecasts. Run the tests and open the affected pages before publishing.

## Looking at a country through a woman’s daily life

The [comparison](https://doomanalysis.com/women/) separates [legal conditions](rights.md), [wealth fifths](middle.md), individual experience measured in surveys, and the wider economy. Use the middle wealth fifth only within the survey that ranked participants. Keep its original age, year and exclusions. Never use a national average to complete a missing breakdown. Task exposure uses the occupation mix by sex in [ILO studies](ai-work.md). Compare levels and dates together.

On the legal map each atlas location contributes at most one answer to a single World Bank question. Filter by [Pew 2020 majority affiliation](religion.md) only when a reported share exceeds 50%. Show places without a majority and missing observations separately. These descriptive counts cannot identify why a law exists, how it is enforced, or the circumstances of a given resident.

[National health forecasts](../astra/national/README.md) and [their retrospective checks](../astra/national/evaluation.md) remain separate. Fiction through 2050 and the model judgments cannot change a country’s record.

## Connecting records

[Supply chains](chains.md) show documented input relationships. A country's largest measured export share in each diagram is a comparison within that product list. [Named conflict records](struggles.md) preserve the publisher's classification, period, parties and location. [Trade disputes](disputes.md) describe filings. Do not infer identity, cause, political sentiment or future conflict from group membership or a blank record.

[One-year frequencies](frequencies.md) and [export comparisons](analogues.md) publish historical denominators. [Futures](futures.md) is a separate use of these records. Fiction supplies a stress assumption. The replay shows its arithmetic alongside a path using the same observations alone. The odds of drawing a particular historical sequence give no estimate of the odds of a fictional event.

## Decisions and alternate paths

[Build a future](simulation.md) uses parallel harvest histories across reporting areas and independent trade restrictions. A domestic stock carries into the next year. Shared historical years preserve simultaneous departures, including good harvests and bad. A policy comparison changes one rule for all places. The full calendar test repeats the same decision across the 100 specified paths. Count a reversal only if total unmet use both increases and decreases across different paths. Document conditional exposure separately from forecast performance. [Grain reserves](reserves.md), [replacement orders](replacement.md) and [power construction](power.md) each include temporal tests. The [global stress grid](doom.md) measures a specific joint material condition.

[Political opposition](society.md), [candidate competition](aspirants.md) and [dietary supply changes](pressure.md) test separate questions. Identify an outcome before selecting a proxy. The [2027 political benchmark](mobilization.md) predicts an expert-coded activity rating. Keep its original forecast file, missing outcomes and competing rules even if a different method later performs better.

## Forecasts

Start with clearly resolvable questions. Specify the population, outcome, deadline, data release, handling of revisions, evaluation sample and minimum history before comparing methods. Keep accounting constraints, estimated parameters and assumptions separate. Compare against persistence and a simple trend or historical frequency. At each historical origin, use only observations up to that origin. Label revised-data evaluations as retrospective. Compare on identical cases, publish errors and coverage by horizon and disclose common shocks or overlapping windows. A Brier score measures average squared probability error. Use observed event rates by probability band to assess calibration separately. Record future predictions before resolution and preserve failed models. Do not extrapolate performance to different questions or horizons.

A stress test fixes an input. It has no probability unless the distribution of that input has its own defensible evidence. Scenario differences require all other assumptions to be held fixed. Separate chronology from causal evidence. Long-run uncertainty, including extinction, stays open.

## From local shocks to global risk

Keep the [trade experiments](scenarios.md), [dietary supply replay](supply-test.md), [political and conflict histories](conflict.md), [internal fighting test](conflict-test.md) and [life expectancy evidence](life.md) separate. Each question names the observation that resolves it. An estimated probability of a local threshold crossing cannot be reused as a probability of a civil war or state failure.

An extinction event and a persistent global decline in living standards require separate definitions. Before estimating a lasting loss, specify the population, baseline, material threshold, duration, recovery window, territorial coverage and treatment of missing observations during crises. Track world population affected once per episode. Do not count people twice when the same shock affects food and power. Test recovery as well as onset, account for shared shocks and evaluate entire unseen episodes. No available replay identifies irreversible global loss.

## Experiments outside the atlas

[National P(doom)](../astra/national/README.md) defines a severe health shock as five consecutive years in 2027–2050 with period life expectancy at birth at least ten years below the place’s 2020–2024 mean. The historical comparison counts complete, overlapping windows. It cannot establish country odds. The separate [extinction experiment](../astra/README.md) asks whether the number of living humans ever reaches zero from 12 December 2026 through 31 December 2100. Shared shocks can affect many places. Adding the national estimates cannot answer the global question.

Both experiments publish subjective judgments from three sessions of the same model. Keep the estimates and their input vintages fixed for later evaluation. The [fictional films](../astra/edition-one/README.md) use a different input packet. Film selection and event frequencies have no role in the judgments or the statistics.

## Exploring the current release

[Coverage](/coverage/) counts annual WDI records by place and indicator. Rebuild with the site. See src/atlas/availability.ts and tests/coverage.test.ts. The span includes intervening gaps. Counts include flagged observations, model estimates and the projection period supplied in the source. Never combine these counts with the separate physical accounts. Dots on the overview map use the centre of the largest land polygon or the documented substitute from world-atlas in src/atlas/data.ts. Where symbols overlap, a leader connects the displaced dot to the original point.

Production and use compare two fields of a single country, resource and year. See src/atlas/production.ts. Generation pairs with demand for electricity, production with consumption for fuel and primary energy, with agricultural use for fertilisers and with domestic supply for food. Production of petroleum liquids has no paired consumption measure in these accounts. Counts can overlap across products. Negative values remain in the full tables but are flagged on comparisons. Missing figures have no bar. Colour carries no judgment. See [bilateral trade](bilateral.md) for what the customs figures can establish.
