# What if one exporter cuts shipments?

## Historical comparison design, 11 December 2026

Keep this exercise separate from the hypothetical futures. Use adjacent years 2022–23 and 2023–24 from the same BACI release. All eight selected products. Take the top eight exporters by recorded weight in the **earlier** year. For each, compare tonnes on the same origin–buyer routes with positive weights in both years. Flag an episode if the sum on these routes falls by at least 25%, the smallest full cut in the lab. Report matched coverage and every episode. This is a descriptive screen on revised estimates. It misses new or disappearing routes and can reflect changes in demand, errors or common shocks. Do not infer export restrictions.

For each episode, take buyers with a measured loss on the matched route. Sum the change on their other supplier routes observed with positive weights both years, for the same product. Require at least one such route. Count the cases where imports from those suppliers increased, and where that net increase at least equaled the loss. Show the fraction of total eligible lost tonnes covered by positive gains capped separately at each buyer's loss. Buyers may recur. This exercise cannot attribute a change to the original loss, determine intent or identify spare capacity. It does not fit the assumed expansion parameters.

## Inputs and reproduction

[CEPII BACI HS22 v202601](sources-trade.md), 2022–24. The 2024 estimates are provisional. The pinned archive, country definitions, licensing and release caveats in that register apply here. In the pipeline directory run `uv run python -m doom_pipeline.scenarios --cache /private/tmp/doom-trade`, substituting your cache directory. Each row of each product gives exporter code, buyer code and metric tonnes or null. Use the HS6 description for the precise scope. Includes re-exports. No summing over HS codes, no conversion of dollar shares into tonnes and no assumption that a missing weight is zero. The [audit](audits/scenarios.md) records unusually low implied unit values in oil and rice. Keep published values, flag the sensitive rankings and do not assign a replacement value.

[Historical screen](../../src/atlas/trade-history.ts) uses integer kilograms and both earlier years in shipments-prior.json. The two comparisons yield 26 flagged episodes in 128 exporter–product comparisons. Of 444 eligible buyer cases, 255 received more on other routes and 200 fully offset the loss. Some exporter matches cover very little of their earlier trade. A supplementary check **chosen after inspecting coverage** requires at least 90% matched weight in the earlier year. That leaves 390 cases, 172 fully offset. Multiple cases can involve the same buyer, shipment or external shock. Do not divide these counts to set a probability of replacement.

## Paired futures

[Code](../../src/atlas/scenarios.ts) · [tests](../../tests/scenarios.test.ts) · [live experiment](https://doomanalysis.com/scenarios/). Number the 2024 network in the order of the eight product codes in the code, then by exporter tonnes descending with ISO ties, the cuts 50%, 25%, 100%, and the durations 3, 1, 6 years. Keep the eight largest exporters for each good. This gives 576 addresses. Preserve this mapping or version links before refreshing to another release. Sampling another example is navigation. Every case has **no weight** as a forecast.

Repeat 2024 flows in each year 2026–35. For buyer j and disrupted exporter a, lost tonnes L are q(a,j) times c, where c is zero before 2027, the chosen cut for the chosen duration, half the cut one more year, then zero. Without substitution, the import gap equals L. In the alternative branch r = 0 in 2027, 0.5 in 2028 and 1 thereafter while disrupted.

1. For each existing alternative i, let A be that buyer's total measured imports from suppliers other than a. If positive, request q(i,j) × min(L/A, 0.5r). Otherwise no request.
2. Sum requests across buyers for each i. If the total R is positive, multiply each request by min(1, 0.1r × total baseline exports from i / R). This shares each supplier's limit among all requesting buyers.
3. Subtract the sum received from L. Treat discrepancies within one trillionth of L as floating-point noise. Divide the remainder by measured imports to shade the globe. Supplier totals and route limits are hypotheses. No second round, new routes, carryover, prices, stocks or upstream supply requirements.

The historical comparison includes simultaneous gains even in the first year. A zero first-year response in the experiment is a deliberately restrictive assumption. Estimating adaptation would require exogenous episodes, route entry and exit, reporting coverage, prices and a longer time series. A replay must hold out entire shocks.

## Domestic balances

[Code](../../src/atlas/stress.ts) · [tests](../../tests/stress.test.ts) · [sources](sources-balances.md). Annual FAO balances in 2024 are broader than individual trade codes. Work separately. With imports I, production P, stock additions S and positive domestic supply D, compare 0.3I, max(0, 0.3I − max(0,S)) and max(0, 0.15I − max(0,S)) as shares of D. The third calculation assumes half the original loss is replaced. Separately test 0.1P / D. Missing stocks or production suppress the relevant cases. A gap above 100% breaks the fixed commitments. A positive stock change is a flow that can hypothetically be cancelled. Total reserves are unknown.

For 2025 dry gas compute f = 0.3 × gross imports / consumption. Where f ≤ 1 and same-year electricity data exist, assume proportional rationing and unchanged efficiency. Compare f times generation from gas with electricity demand. No fuel switching, electricity trade adjustment or inference about outages. These are national accounts. They cannot resolve distribution to households or political outcomes.
