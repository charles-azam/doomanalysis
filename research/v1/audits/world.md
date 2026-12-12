# World simulation audit

12 December 2026. Independent checks of the inputs, solver, scenario definitions and sharing format in `src/simulation/{types,network,world,solve,editions}.ts` and the tests in `tests/simulation.test.ts`. This review covers the arithmetic behind the experiments. It does not evaluate the interface, establish predictive accuracy or assign probabilities.

## Findings and changes during the audit

1. **Boundary accounting.** The first version of the global export intervention left all unmatched grain imports at baseline. Even a total shutdown retained 14.088 million tonnes of rice, 49.123 million of wheat and 47.693 million of maize. The revised solver applies the global fraction to the unmatched inbound account as well. In a separate check, a 100% global export cut now gives zero imports and exports on every ledger in all twelve markets for all 24 years. A cut to one country alone still affects only identifiable incoming routes plus that exporter’s own outbound account. Applying the same cuts individually to all countries differs from applying ALL. Preserve this distinction in saved links.
2. **Numerical failure corrected.** A first sweep with the low-stock brake enabled encountered 49 failed plans. In the monsoon case with home priority, full draw, full brake and other responses off, the 2030 wheat calculation suppressed small propagated losses while retaining the policy losses. Independently reconstructed omitted quantities totalled 0.00031068 tonnes, chiefly in Turkey. The aggregate tolerance was only 0.00022751 tonnes. The revised solver sums both cuts and additional reductions from the individual edges before rounding and checks the identity again. Keep this configuration as a regression case.
3. **Input handling.** Early code accepted an ALL oil production intervention and silently applied no changes. It also accepted a fractional cut in the solver that could not survive the link format. Both are now rejected. Test malformed response strings, overlapping individual and ALL changes, and sharing of edits made to an ALL case. Use the compact input for sharing. An expanded plan is an internal calculation that loses its global flag if serialised through the six-field shock format.
4. **Open accounting.** The 2024 exporter and importer totals differ by construction. The aggregate grain identity includes unassigned inbound volume and unassigned outbound volume separately. A balanced domestic account does not establish a closed world. These flows can insulate some locations or make other locations appear less influential. Taiwan has no matched grain routes. Keep the BACI area S19 distinct. Chad also lacks a matched maize supplier. A localised ban alone cannot identify its effect on those inbound volumes.
5. **Gross purchases can be reciprocal.** The wheat corridor case in 2027 gives the EU 1.604 million tonnes of extra purchases and 2.790 million tonnes of extra sales. These are separate gross flows. A pair of traders can also buy and sell the same incremental amount, leaving both unchanged in net terms. Do not equate purchases with extra food available or avoided shortage. Compare realised use and closing stocks against a paired run. For net redistribution, cancel reciprocal incremental flows before attributing benefit. Existing tests verify rationing, without testing such a two-way exchange.
6. **Quantities and values.** Grain mass is tracked explicitly. The nine other ledgers are current-dollar shipment equivalents at the baseline values. An expansion there has no production, domestic demand, stock or price balance. Its ceiling is a stress assumption. The urea link multiplies the fraction of gross import dollars missing by the chosen response and next year’s gross crop. It has no domestic fertiliser denominator. A 100% global urea cut with the response set to 1 wipes out the next crop wherever covered urea imports are positive, however small. This is a severe sensitivity test. Never describe these results as observed yield responses.
7. **Stock, use and planting.** The starting stock is the last closing balance and its historical maximum is a storage proxy. Steady use equals production plus imports less exports. This differs from reported annual use by the stock change. For Trinidad and Tobago wheat the reported 140 thousand tonnes becomes 193 thousand, and Argentina wheat moves from 7,150 to 5,214 thousand. Keep the measured and balanced quantities visible separately. The planting increment is a one-season volume response to replenishment need and unmet use. It assumes additional productive capacity, with no land, fuel or crop competition. Grain use includes non-food uses.
8. **Convergence.** The fixed-point iteration starts at upper bounds and can only reduce dispatches. A nearly closed re-export cycle can still exceed the 500-pass limit on valid synthetic data. Example with two areas in thousand tonnes, zero stocks, each importing and exporting 100, the first producing and using one and the second producing and using zero. Give each direction a 99,999 tonne link. A 1% cut in the first harvest under home priority triggers the limit. The current data did not encounter this issue. Fail visibly on any such case. For future networks, consider solving near-closed components directly.

## Measured inputs and checks

* [CEPII BACI HS22 v202601](../sources-trade.md), 2024 provisional. Independently parsed all 54,064 selected source rows with decimal arithmetic from the pinned ZIP. Converted positive weights and shipment values with the product mappings stored in `corridors.json`, respecting nulls. The missing-weight lists matched exactly. The largest aggregate pair discrepancy was 0.000000001 tonne in wheat. This checks application of the stored conversion factors, without validating the wheat content of every processed product. Product labels and the included groups warrant review when definitions change.
* The [USDA reserve snapshot](../../../src/data/atlas/reserves.json) gives local marketing years. The 2024 trade network is a calendar-year estimate. Each grain edge is capped at the smaller of the exporter and importer scales and its observed size. EU domestic links leave the grain network before this step. This is a partial match between distinct systems. The count of raw pairs includes pairs later removed or merged. Individual country comparisons use the allocated network.
* The population setting uses the [UN WPP medium series](../population.md) on selected dates with linear interpolation and rounding in between. Demographic totals cover every grain node. The EU is a regional aggregate in the grain books. Do not add its population to its member states. Age groups can differ slightly from the total due to independent source and interpolation rounding, by at most nine people in the checked dates.

| Product | Balance areas | Retained links | Baseline imports, Mt | Baseline exports, Mt | Matched, Mt | Unassigned inbound, Mt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rice | 103 | 1,265 | 58.154 | 61.435 | 44.066 | 14.088 |
| Wheat | 123 | 2,671 | 201.577 | 210.842 | 152.454 | 49.123 |
| Maize | 125 | 1,257 | 186.521 | 187.583 | 138.828 | 47.693 |

## Reproduce the stress sweep

Run from the root with Node 24. The 128 policy settings per example use both priority orders, fixed or population-adjusted use, and both endpoints of the accessible stock, response, sowing, urea and brake ranges. A separate initial run per example keeps the authored default policies. All calendar years and markets are traversed. The shortened check below rebuilds domestic and cross-border accounts from transaction rows, traversing links in reverse order. It also checks total shutdowns. No external service or key is needed.

```sh
node --experimental-strip-types --test tests/simulation.test.ts
node --experimental-strip-types --input-type=module - <<'JS'
import assert from 'node:assert/strict'
import { worldInputs } from './src/simulation/world.ts'
import { editions, initial, expand } from './src/simulation/editions.ts'
import { keys, isGrain, adaptive } from './src/simulation/types.ts'
import { simulate } from './src/simulation/solve.ts'
const world = worldInputs()
let runs = 0, seasons = 0, passes = 0, mass = 0, budget = 0
for (const edition of editions) {
  const plan = initial({edition})
  for (let c = -1; c < 128; c++) {
    const rules = c < 0 ? plan.rules : {
      priority:c&1?'contracts':'home', draw:(c>>1)&1, reroute:(c>>2)&1, sow:(c>>3)&1,
      nutrition:c&16?'population':'fixed', fertilizer:(c>>5)&1, brake:(c>>6)&1,
    }
    const result = simulate({world,plan:expand({world,plan:{...plan,rules}})})
    runs++
    for (const key of keys) {
      const book = world.books[key]
      let prior
      for (const season of result[key]) {
        seasons++
        passes = Math.max(passes,season.iterations)
        if (!isGrain(key) && prior?.rows === season.rows) continue
        let net = 0, extra = 0
        const received = {}, sent = {}
        for (let i=book.routes.length-1;i>=0;i--) {
          const [a,b,v] = book.routes[i]
          const order = season.extra[i] ?? 0
          const q = v*season.delivered[a]+order
          assert(order >= 0 && order <= v/2+1e-6 && q >= 0)
          received[b] = (received[b]??0)+q
          sent[a] = (sent[a]??0)+q
          extra += order
        }
        assert(Math.abs(extra-season.replaced) < 1e-4+extra*1e-12)
        for (const n of Object.values(book.nodes)) {
          const id = n.iso, r = season.rows[id]
          const inbound = (n.imports-n.knownIn)*(1-season.boundaryCut)
          const outbound = (n.exports-n.knownOut)*season.delivered[id]
          assert(Math.abs((received[id]??0)+inbound-r.imports) < 1e-4+r.imports*1e-12)
          assert(Math.abs((sent[id]??0)+outbound-r.exports) < 1e-4+r.exports*1e-12)
          assert(r.extraSales <= n.exports*rules.reroute+1e-4)
          assert(r.closing >= 0 && r.closing <= n.capacity)
          assert.equal(r.opening,prior?.rows[id].closing??n.stock)
          assert.equal(r.addedHarvest,prior?.rows[id].sown??0)
          if (isGrain(key)) {
            mass = Math.max(mass,Math.abs(r.opening+r.production+r.imports-r.use-r.exports-r.closing-r.unallocated))
            net += r.opening+r.production+inbound-outbound-r.closing-r.unallocated-r.use
          }
        }
        budget = Math.max(budget,Math.abs(net))
        prior = season
      }
    }
  }
}
console.log({runs,seasons,passes,mass,budget})
const shocks = keys.map(key => ({key,iso:'ALL',kind:'exports',pct:-100,start:2027,end:2050}))
const shut = simulate({world,plan:expand({world,plan:{rules:adaptive,shocks}})})
for (const s of Object.values(shut).flat()) {
  for (const r of Object.values(s.rows)) assert(r.imports===0 && r.exports===0)
}
JS
```

## Results after the corrections

The sweep used the solver with SHA-256 prefix `e2b4d95b79a5`, network `05d6a9edbf98`, inputs `c317e6098fa3`, types `27de418781c5` and editions `a7d23cb11a8e`. All 903 plans completed, covering 260,064 market years. With unchanged dollar ledgers counted once per distinct calculation, the independent checks traversed 10,054,776 domestic ledgers and 147,035,232 route rows. No negative ledger or supplier selling extra while short of its own grain target was found. Peak clearing iterations were 96. All seven original simulation tests passed.

* Largest independently computed absolute grain ledger residual was 7.46 × 10⁻⁸ tonnes or less. The largest aggregate imbalance after accounting for both boundary flows was below 1.81 × 10⁻⁷ tonnes. The largest error in reconstructing a grain inlet or outlet from reversed route order was below 4.48 × 10⁻⁸ tonnes.
* Thresholding tiny shortfalls can leave a discrepancy between target and use plus shortfall. In the sweep it reached about 0.00147 tonnes for grain and USD 3.65 in the dollar books. Retain small positive values internally if exact decompositions are important. Present rounded results separately.
* Additional checks covered 1%, 25% and 100% simultaneous export cuts, 64 consecutive or concurrent ALL changes, and 50 seeded mixed plans with continuous response parameters and integer shocks. Each mixed plan survived a compact share-link round trip and a simulation. The mixed sample produced a largest reported grain residual below 0.000001 tonne. These checks cover arithmetic and link handling, without testing the likelihood of any of these inputs.

| Default edition | Focus market and year | Focus place | Gross loss | Extra purchases | Shortfall |
| --- | --- | --- | ---: | ---: | ---: |
| Monsoon | Rice 2029, t | Kenya | 190,797 | 79,984 | 33,194 |
| Strait | Urea 2028, USD | India | 768,632,432 | 171,356,886 | 597,275,546 |
| Bread | Wheat 2028, t | Egypt | 2,175,807 | 58,357 | 0 |
| Silicon | Processors 2028, USD | China | 3,554,364,080 | 1,924,467,705 | 1,629,896,375 |
| Harvest | Rice 2035, t | Nigeria | 73 | 0 | 0 |
| Breakup | Rice 2029, t | Senegal | 412,859 | 0 | 13,246 |
| Blank | Rice 2027, t | Kenya | 0 | 0 | 0 |

Values are rounded to whole units. A grain shortfall measures the remaining use gap after the stock, supply and trade calculations. It cannot be inferred by subtracting purchases from the gross import loss alone.

## Release rerun with calendars and the loop correction

The candidate now accelerates nearly closed shipping loops after pass 128. The example in finding 8 is a regression test with a 10-tonne production loss. Area A exports zero, B exports one tonne and A's unmet use is 8.00001 tonnes. The release includes the [typed audit](../../../scripts/audit-world.ts) and a paired-path check against the complete solver. Run from the repository root with Node 24 and the experimental type-stripping flag.

All 1,131 plans passed, comprising eight starting configurations at default and 128 extreme response combinations each, plus the 99 remaining calendars for the long scenario. The sweep checked 325,728 market years, 13,230,816 ledgers and 193,443,492 route rows, rechecking only distinct dollar calculations. Peak iterations were 96. Maximum local grain imbalance was below 2.77 × 10⁻⁷ tonnes, global imbalance below 3.23 × 10⁻⁷ tonnes. Rounding tiny shortfalls left discrepancies of at most 0.00757 tonnes or USD 3.65 in target versus use plus reported shortfall. In 187,931 ledger rows an area both bought and sold replacements. The sweep verifies accounting, not behavioural realism.
