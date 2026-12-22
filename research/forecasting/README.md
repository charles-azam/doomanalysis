# From the atlas to a forecast

**Research agenda · December 2026**

[Project handoff](../../HANDOFF.md) · [Current methods](../methodology.md) · [Published forecast](https://doomanalysis.com/method/)

The long-term question is whether advances in intelligence and technology will translate into exceptionally good lives for most people. An invention can work, its industry can grow, and ordinary households can still see little benefit. We want to follow the whole sequence and learn where it breaks. We also want to recognize a catastrophe even when the people who survive it eventually prosper.

These are working notes for a successor model. The live site still uses Jev for probabilities and still runs through 2100. The studies here have no effect on its forecasts. Treat the illustrative numbers as examples. Check the original evidence, coverage and publication dates again before turning any paper into inputs.

## What we have decided and what we still need to decide

| Direction to carry forward | Question still open |
|---|---|
| Judge the consequences for people in each country. The ambition is for 90% to live exceptionally well. | Which observable standard qualifies someone, and how long must it hold? |
| Give the most importance to health, safety, material comfort and environmental quality. | Should each have a minimum? Can health compensate for insecurity? How should freedom and safety trade off? |
| Track essential services for everyone, including those outside the 90%. Keep the possibility of advancement visible. | Can we measure genuine access, opportunity and mobility across generations? |
| Count scientific and cultural life, meaningful activity and practical competence. | Which measures describe them credibly? Which are part of the threshold? |
| Distinguish a catastrophe by a date from living conditions on a date. Keep deaths, displacement and voluntary moves separate. | What severity, duration, geography and evidence of irreversibility make an event doom? |
| Model constraints on resources, time, money and construction. Allow technology and substitution to change what is possible. | Which limits bind for a particular service, in which countries, at what cost? |
| Treat AI as a collection of changing capabilities. Whether humans retain control is insufficient to classify a world by itself. | Which capabilities change outcomes, by how much and over what delay? |
| Learn from historical cases, including older societies. Give modern data the most weight for current estimates. | What carries across technologies, institutions, boundaries and eras? Which hypotheses survive a test elsewhere? |

A higher income for someone already far above the standard does not by itself increase the share doing well. Distribution still matters for who can buy a home, withstand a shock, start a firm or access healthcare. A life without paid employment may contain meaningful work. A degree count alone says little about what people can do. Population growth, hours worked, national power and GDP are possible explanatory variables. None settles whether life is good.

### The first choice to make together

Take the same households and evaluate two candidate rules. One would require a floor in all four primary dimensions. Another would impose a smaller set of essential floors and allow specified trade-offs above them. Find cases where the classifications differ and ask which judgment is defensible before choosing weights. Keep the candidate thresholds fixed across countries. Switzerland, Singapore, Norway, Denmark, Japan and South Korea are useful reference cases. Their status under either rule is open.

The key difficulty is counting the same people. If 95% meet each of four standards, the fraction meeting all four can be anywhere from 80% to 95%. A country could cross the 90% threshold solely because of an assumption about overlap. The [prosperity paper](prosperity.md) gives the arithmetic. Report bounds until linked evidence can narrow them. National averages do not identify that fraction.

Housing illustrates the same problem. Cheap accommodation can be cramped, unsafe or far from work. A robot that halves one construction task may change the final rent very little. Trace land, materials, labour, financing, regulation, location, quality, demand, the existing stock and how a cost reduction reaches a tenant. Compare the cost of obtaining a specified standard of housing to what households can pay.

## A proposed first study

**Proposal for discussion. Start with one service, keeping a home warm in France.** It connects energy, technology, physical reliability, household budgets and living conditions. It also exposes a genuine measurement problem. A meter records the energy used. It cannot say whether someone was warm.

### Evidence we can use now

The [energy reader](../../src/data/atlas/energy.ts) and [balance definitions](../../src/model/energy.ts) provide annual energy delivered to households in terajoules, transaction `9:50`. For France, the UN balance includes Monaco. Check that boundary before matching price or household surveys. Run the following from the repository root with dependencies installed.

```sh
node --experimental-strip-types --input-type=module - <<'JS'
import { data } from './src/data/atlas/energy.ts'
for (const iso of ['FRA', 'DEU', 'NOR', 'CHN', 'JPN', 'USA']) {
  const rows = Object.entries(data[iso] ?? {}).filter(([, r]) => r.homes != null)
  console.log(iso, rows.length, rows[0]?.[0], rows.at(-1)?.[0], data[iso]?.[2024]?.homes)
}
JS
```

At the December release all six have 25 household observations for 2000–2024. France in 2024 has about 1,359,988 TJ, or 378 TWh of delivered energy across fuels and household uses. The conversion divides by 3,600. This is a useful check on scale. Space heating is just one use, and electricity is just one carrier. The [annual file](https://doomanalysis.com/atlas/energy/FRA.json) cannot resolve a cold hour, a household bill or indoor temperature.

### A study small enough to disprove

1. **Write the question down before looking at outcomes.** Choose a forecast date, winter, geography, population, unit, data release dates and a measure of error. A first target could be monthly residential heating energy by fuel and region. Separately record the fraction unable to afford adequate warmth where it was actually surveyed. If only annual totals exist, narrow the claim or stop at a coverage report.
2. **Inventory the missing inputs.** Find observations of weather, dwelling stock and insulation, heating systems and turnover, tariffs, subsidies, household resources, fuel use by purpose, peak loads and reported comfort. Record publication delay, revisions, sampling and geographic coverage. Identify any proxy by name. A contemporary archive may be unavailable.
3. **Establish a baseline.** Predict with last winter’s corresponding observations and a simple weather relationship. Keep actual future weather out of a forecast. A run with observed weather supplied is a conditional replay. Make that a separate comparison.
4. **Build the smallest physical account.** Estimate useful heat needed to meet the chosen comfort level. Divide heat served by the seasonal efficiency of each heating system, or by its coefficient of performance for a heat pump, in consistent units. Constrain output by installed equipment, available fuel and the hourly grid. Carry the stock forward as opening units plus installations less retirements. Report shortages explicitly.
5. **Account for money and behaviour.** Apply fixed charges, variable tariffs, tax, support and financing once. Track the cost to the household and the wider system separately. Compare fixed comfort with a response to changing costs. A warmer home after insulation can use some expected savings while improving life. A cold home after a price spike can reduce demand while making life worse.
6. **Test outside the fit.** Withhold later winters, entire regions and a difficult common shock. Compare errors in energy, peak power, bills and comfort independently where measured. Keep a log of gaps, exclusions and large misses. A more complex model must justify itself against the baseline. A prediction that works only with observed weather remains useful for conditional studies.
7. **Deliver a small result first.** A coverage table, frozen inputs or reproducible references, runnable calculation, test of conservation, baseline comparison and one chart of observed versus predicted values with the failures visible. Leave the published model unchanged. Record what finding would make us abandon the approach.

Germany and Norway are candidate next comparisons. China, Japan and the United States could test whether relationships survive very different systems. The broader ambition is to reconstruct past worlds and see how well we could have anticipated what followed. A present-day revised series used to replay 2000–2025 is a retrospective reconstruction. A true historical forecast exercise also needs what was knowable at each cutoff. The energy series ends in 2024. Do not silently fill 2025.

## How a larger model might work

This is a candidate architecture. Each part should be useful in isolation and independently testable.

| Part | Job | What would expose an error |
|---|---|---|
| Physical accounts | Conserve stocks and flows of energy, materials, goods and population. Use the time step the constraint requires. | A negative inventory, electricity supplied twice, a battery that never empties or a migrant counted in both countries |
| Economy | Convert inputs to services through existing and new equipment, investment, trade, prices, budgets and substitution. | A replacement factory opens before it could be built, or the same grant pays two buyers |
| Technology | Track an experiment, integrated prototype, approval, commercial operation, factory output, adoption and retirement separately. | An earlier invention automatically advances a delivery date even while financing or crews are unavailable |
| Decisions | Give named institutions and firms choices where their authority and information matter. Model households by exposure and resources. | Decisions that use future knowledge or a coalition that can act without the votes it needs |
| Outcomes | Estimate who receives services and experiences health, safety, material comfort and environmental quality. Retain the distribution. | Benefits accrue to a few but the whole population is credited |
| Events and narrative | Record what actually changed and render a readable dated account from those records. | A generated story adds a consequence that cannot be found in the calculation |

The choice between equations, probabilities and agents can be made separately for each question. Use equations where accounting determines the result. Estimate uncertain relationships on comparable data. Use scenarios to ask what follows from a specified shock. A conditional loss given a war is separate from the probability of war. Comparing two model runs reveals what changed inside that model. A real-world causal claim needs its own evidence.

Start with rules for decisions. Compare a historical policy estimate and an agent on the same feasible choices. The [small allocation trial](actors.md#first-allocation-experiment) found a useful warning. A model chose a valid allocation but gave a wrong account of the remaining shortage. Have code enforce and describe the balances. Record the input visible to each decision-maker, choices, commitments, dates, version, random seed where applicable and reasons for rejection. Estimate time and cost from measured calls before attempting a global run. No trial here establishes the budget or accuracy of a world simulation.

### Superintelligence and the clock

A successor model should allow capabilities to improve unevenly without requiring agreement on a date when “SI arrived”. For one process, vary design time, failed trials, labour per unit, material intensity or reliability. Measure the date people receive the service, units delivered, cost, resource use and access. Run paired cases with the same outside shocks. Preserve the current with/without-SI comparison in the existing model.

In the [worked example](deployment.md#worked-example--electricity-in-france), bringing design forward by eight years brings the first operating plant forward by two. The site, financing and crews determine the remaining delay. The same issue arises between finding a treatment and treating a patient. A useful next result may be a required improvement that no one has demonstrated yet. Leave its date and probability open.

Use 2050 as a candidate checkpoint for the successor. Longer conditional runs may be needed for fleet renewal, resources and climate. The idea that much of what matters in 2050 already exists in laboratories is a hypothesis worth testing against failed projects as well as successes.

## Reading order by question

| Working paper | What to keep from it |
|---|---|
| [Prosperity](prosperity.md) | Joint coverage, essential services, culture, opportunity and the open trade-offs |
| [Doom](doom.md) | Examples that distinguish mortality, recovery, migration and regional outcomes |
| [Actors](actors.md) | A proposed 10–20 decision-makers per country, shared institutions and the allocation test |
| [History](history.md) | How to compare harvest failures and automation across settings while guarding against hindsight |
| [Energy](energy.md) | Delivered services, hourly reliability, imports, rebound and a winter stress calculation |
| [Oil](oil.md) | Replacement by use, the economics of synthetic jet fuel and timing of equipment replacement |
| [Deployment](deployment.md) | How discovery, construction and diffusion can move on different schedules |
| [Robotics](robotics.md) | Intervention rates, adoption and a deliberately hypothetical fleet calculation |
| [Fusion](fusion.md) | Distinguishing experimental gain, delivered electricity and affordable deployment |

The robotics paper predates the current [interactive page](https://doomanalysis.com/technologies/robotics/). Its growth assumptions are a historical exercise. For the live presentation and current research data, use the page and its linked exports.
