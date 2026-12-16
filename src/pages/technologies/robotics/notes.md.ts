import { components, evidence, references, deployments, firstNineMonths, market, quarterOver, reviewDate, sources, target } from '../../../data/robotics.ts'
import { currentScale, rows, threshold, outcomes, scenarios, requirements, scaleTest, warehouse, siteCases, method } from '../../../model/robotics-research.ts'

const units = new Intl.NumberFormat('en-US')

export function GET() {
  const { base, end, life } = currentScale
  const notes = `# Humanoid robots · ${reviewDate}

## Customer deployments

${deployments.map(({ maker, model, customer, task, result, scope, reporter, source }) =>
  `- ${maker} · ${model} at ${customer} · ${task} · [${result}](${sources[source]}) · ${scope} · Reported by ${reporter}`).join('\n')}

## Global shipment shares · Q3 2026

[Counterpoint](${sources.tracker}) estimates over ${units.format(quarterOver)} units. Others = 100% minus the five listed shares.

${market.map(({ name, share, use }) => `- ${name} ${share.toFixed(1)}%${use === '—' ? '' : ' · ' + use}`).join('\n')}

## Components and constraints

[Demonstrations and simulated trials](${references.groot}) → trained model → [joint controller](${references.control}) → motors → grasp.
Joint positions return to the controller. [Cameras and touch sensors](${references.figure}) report the result of the grasp.
Examples come from different machines.

| Part | Input | Examples | Constraint | Engineering response |
| --- | --- | --- | --- | --- |
${components.map(({ part, input, examples, constraint, change }) => `| ${part} | ${input} | ${examples.map(([name, key]) => `[${name}](${references[key]})`).join(', ')} | ${constraint} | ${change} |`).join('\n')}

${evidence.map(({ title, source, label, detail }) => `- ${title} · ${detail} [${label}](${references[source]})`).join('\n')}

## Fleet scenarios

[Counterpoint](${sources.tracker}) estimates over ${units.format(firstNineMonths)} shipments in January–September 2026.
Starting assumption for ${base.year} = ${units.format(firstNineMonths)} × 12 / 9, rounded to ${units.format(base.units)}.
All robots enter service on delivery and retire after ${life} years. Annual shipment growth stays constant.

| Annual growth | In service 2035 | In service 2050 | Shipped in 2050 |
| --- | ---: | ---: | ---: |
${rows.map(({ growth, early, late, annual }) => `| ${growth} | ${early} | ${late} | ${annual} |`).join('\n')}

Annual shipments in year Y = ${units.format(base.units)} × (1 + growth)^(Y − ${base.year}).
Fleet in ${end} = sum of annual shipments from ${end - life + 1} through ${end}.
For ${units.format(target)} robots in service, solve that sum for growth.
The result is approximately ${(threshold * 100).toFixed(5)}% per year. The table uses the unrounded rate.
These scenarios count all humanoids, including those used in research and entertainment.

## Inputs for a billion robots in service by 2050

${rows.at(-1)?.annual} new robots in 2050 × [${scaleTest.motorsPerUnit.join('–')} motors per robot](${references.unitree}) = ${requirements.map(({ motors }) => (motors / 1e9).toFixed(1)).join('–')} billion motors.
Assuming ${scaleTest.assumedMagnetGramsPerMotor} g of magnets per motor, divide grams by one million to get ${requirements.map(({ magnetTonnes }) => units.format(Math.round(magnetTonnes))).join('–')} tonnes for new robots that year.
Motor counts use the G1 family as a design example. Magnet mass is an assumption. No allowance for replacements or manufacturing losses.

## Superintelligence and work · hypothetical paths

${method.map((step) => '- ' + step).join('\n')}

[ILO employment figures, overview, p. 1](${references.employment}) · [Annual series in JSON](https://doomanalysis.com/technologies/robotics/data.json)

| Scenario | Shipment growth 2036–40 | Shipment growth 2041–50 | Hours per shift in 2026 / 2035 / 2040 / 2050 |
| --- | ---: | ---: | ---: |
${scenarios.map(({ label, growthAfter2035, growthAfter2040, knots }) => `| ${label} | ${growthAfter2035 * 100}% | ${growthAfter2040 * 100}% | ${knots.map(({ hours }) => hours).join(' / ')} |`).join('\n')}

| 2050 | Fleet | Work years | Relative to 2025 employment | TWh per year | Annual gross value per working robot |
| --- | ---: | ---: | ---: | ---: | ---: |
${outcomes.map(({ label, fleet, workYears, world, electricity, value }) => `| ${label} | ${fleet} | ${workYears} | ${world} | ${electricity} | ${value} |`).join('\n')}

## Warehouse example · fixed output

Assume ${warehouse.workers} workers, ${warehouse.robots} working robots, ${warehouse.shiftsPerWeek} eight-hour shifts per week, ${warehouse.supportHoursPerShift} human hour of support per robot per shift.
Weekly time saved = (unaided hours − support) × robots × shifts. Share those savings across staff or divide by 40 for full-time positions.

${siteCases.map(({ hours2050, weeklyHours, hoursPerWorker, positions, labourBudgetUSD }) => `- ${hours2050} unaided hours. ${weeklyHours} hours saved per week, or ${hoursPerWorker} ${hoursPerWorker === 1 ? 'hour' : 'hours'} per worker, or ${positions} positions at unchanged hours. Annual labour savings per robot before other costs = $${units.format(labourBudgetUSD)}.`).join('\n')}
`
  return new Response(notes, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
