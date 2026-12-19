import { modelHistory, horizon, partHistory, factoryEvidence, siMechanisms } from '../../../data/robot-research.ts'
import { engineeringTests, offers, costMethod, costInputs, usefulCost, lineExample } from '../../../model/robot-atlas.ts'
import { atlasSources as ref, indexMethod, milestones, parts, abilityAxes, futureTests, experiments, checks, handEvidence } from '../../../data/robot-atlas.ts'
import { carInputs, comparisons, productionMethod, mechanics, torque, jointSetYield, skillPaths, pace, finger, fingerLoad, recoveryTest as recovery } from '../../../model/robot-atlas.ts'
import { occupations, workSample, workMethod, workView } from '../../../data/robot-work.ts'
import { evidence, references, deployments, firstNineMonths, market, quarterOver, reviewDate, sources, target } from '../../../data/robotics.ts'
import { currentScale, rows, threshold, outcomes, scenarios, requirements, scaleTest, warehouse, siteCases, method } from '../../../model/robotics-research.ts'

const units = new Intl.NumberFormat('en-US')

export function GET() {
  const { base, end, life } = currentScale
  const notes = `# Humanoid robots · ${reviewDate}

## Invented capability index · Robotics ability

[Honda ASIMO history](${ref.asimo})

${indexMethod.join('\n\n')}

${abilityAxes.map(([axis,...levels]) => '- ' + axis + ' · ' + levels.join(' → ')).join('\n')}

| Year | Editorial points (levels in order above) | Milestone | Evidence | Limitation |
| --- | ---: | --- | --- | --- |
${milestones.map(({ year, score, grades, name, story, limit, source }) => `| ${year} | ${score} (${grades.join(", ")}) | [${name}](${ref[source]}) | ${story} | ${limit} |`).join('\n')}

[Helix · varied packaging in 2025](${ref.helix})

${pace.map(({from,to,gain,perYear}) => `- ${from}–${to} · ${gain} points ÷ ${to-from} years = ${perYear.toFixed(2)} points/year`).join('\n')}

## Robot models · company results on different tests

${modelHistory.map(([date,model,change,detail,source]) => `- ${date} · [${model}](${ref[source]}) · ${change}. ${detail}`).join('\n')}

[Physical Intelligence](${ref.pi1}) · ${horizon.series.map(([name,time]) => name+' '+time).join(' → ')}. ${horizon.definition}

## AI experiments · task-specific evidence

${experiments.map(({title,value,detail,source}) => `- [${title}](${ref[source]}) · ${value} · ${detail}`).join('\n')}

## Hypothetical recovery target

[Apollo 2 · ${recovery.successPercent}%](${ref.gemini}). ${recovery.assumption}
${recovery.attempts} × (1 − ${recovery.successPercent}%) = ${recovery.misses} misses. With ${recovery.allowedResets} human reset allowed, automatic recovery must handle ${recovery.recoveries} of ${recovery.misses} misses (${recovery.recoveryPercent}%).

## Invented milestones · illustrative dates and criteria

${futureTests.map(({year,title,test,mechanism,limit},i) => `### ${year} · ${title}

${test} ${mechanism} ${limit}

${skillPaths.map(({label,points}) => `- ${label} · ${points[i+1].score} points (${points[i+1].grades.join(', ')})`).join('\n')}`).join('\n\n')}

## Customer deployments

${deployments.map(({ maker, model, customer, task, result, scope, reporter, source }) =>
  `- ${maker} · ${model} at ${customer} · ${task} · [${result}](${sources[source]}) · ${scope} · Reported by ${reporter}`).join('\n')}

## Global shipment shares · Q3 2026

[Counterpoint](${sources.tracker}) estimates over ${units.format(quarterOver)} units. Others = 100% minus the five listed shares.

${market.map(({ name, share, use }) => `- ${name} ${share.toFixed(1)}%${use === '—' ? '' : ' · ' + use}`).join('\n')}

## Inside a humanoid

Examples from different machines. Market figures describe the industries named, including upstream supply. A supplier example does not imply a sales contract.

${parts.map(({ id, name, category, market, suppliers, constraint, response, detail, evidence }) =>
  `### ${name} · ${category}

- ${market ? `[${market.label}](${ref[market.source]}) · ${market.scope}` : 'No comparable global market share in the cited reports.'}
- ${suppliers.map(([label, key]) => `[${label}](${ref[key]})`).join(' · ')}
${partHistory[id].map(([date,text,key]) => `- [${date}](${ref[key]}) · ${text}`).join('\n')}
- Engineering assessment · ${constraint} ${response}
- Proposed test · ${checks[id]}
- [${detail}](${ref[evidence]})`).join('\n\n')}

${evidence.map(({ title, source, label, detail }) => `- ${title} · ${detail} [${label}](${references[source]})`).join('\n')}

## Engineering limits · independent illustrative calculations

${engineeringTests.map(({name,fact,source,result,math,fix}) => `- ${name} · ${result} · [${fact}](${ref[source]}) · ${math} ${fix}`).join('\n')}

## Finger mechanics · illustrative loads

${finger.scope}

- Joint torque = ${finger.assumedForceN} N × ${finger.reachMm} mm = ${fingerLoad.requiredMilliNm} mN·m.
- [maxon ECX](${ref.ecx}) · ${finger.motorDiameterMm} mm diameter. Continuous torque ${finger.continuousMilliNm} mN·m, stall torque ${finger.stallMilliNm} mN·m. Ideal reduction = ${fingerLoad.requiredMilliNm} ÷ ${finger.continuousMilliNm} ≈ ${Math.round(fingerLoad.idealReduction)}:1. Speed falls by the same factor.
- Net tendon tension = ${fingerLoad.requiredMilliNm} mN·m ÷ ${finger.momentArmMm} mm = ${fingerLoad.netTensionN} N.

${handEvidence.map(({title,text,label,source}) => `- ${title} · ${text} [${label}](${ref[source]})`).join('\n')}

## Mechanics · illustrative loads and yield

${mechanics.equations}

- [Static load](${ref.torque}) · ${mechanics.loadKg} kg × ${mechanics.gravity} m/s² × ${mechanics.reaches.join(' or ')} m gives ${torque.map((value) => value.toFixed(1)).join(' or ')} N·m.
- [Motor heating](${ref.heat}) · I²R at three times the current gives nine times the winding heat per second.
- Assume 30 independent joints. The chance all pass first inspection under a 99% yield assumption is 0.99^30 ≈ ${(jointSetYield * 100).toFixed(0)}%. This example is separate from [Figure’s production results](${ref.botq}).

## US blue-collar work · 2050 high adoption scenario

[Employment counts](${workSample.source}) · ${workMethod.join(' ')}

| Occupation | Jobs | Assumed hours per shift | Machine task | Obstacle |
| --- | ---: | ---: | --- | --- |
${occupations.map(({ name, jobs, hours, task, limit, source }) => `| [${name}](${source}) | ${units.format(jobs)} | ${hours} of 8 | ${task} | ${limit} |`).join('\n')}

${units.format(workSample.jobs)} jobs × 2,000 hours = ${units.format(workSample.annualHours)} hours. Exposed hours = ${units.format(workSample.exposedHours)} or ${(workSample.share * 100).toFixed(1)}%. ${workView}

## Cost per useful hour

${offers.map(({product,price,scope,source})=>`- [${product}](${ref[source]}) · ${price} · ${scope}`).join('\n')}

${costMethod}

${usefulCost.map(({label,hours2050,annualCost,perHour})=>`- ${label} · $${units.format(annualCost)} ÷ (${costInputs.shifts} × ${hours2050}) = $${perHour.toFixed(2)}/h`).join('\n')}

## Car production as a benchmark

${factoryEvidence.map(([name,text,key])=>`- [${name}](${ref[key]}) · ${text}`).join('\n')}

Hypothetical · ${lineExample}

${productionMethod.join('\n\n')}

- [ACEA cars](${ref.cars}) · [OICA vehicles](${ref.vehicles})
- [Model 3](${ref.tesla}) ${carInputs.model3Kg} kg ÷ [Figure 03](${ref.f03}) ${carInputs.figureKg} kg ≈ ${comparisons.massRatio.toFixed(1)} robots by mass.
- [Toyota Texas](${ref.toyota}) ≈60 seconds between vehicles. [Figure BotQ](${ref.botq}) demonstrated one robot per hour in April 2026.

| Relative labour hours | Robots per car | Annual output at equal labour hours |
| ---: | ---: | ---: |
${comparisons.rates.map(({ effort, robotsPerCar, annual }) => `| ${effort} | ${robotsPerCar} | ${units.format(annual)} |`).join('\n')}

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

${siMechanisms.map(([name,detail,source,mechanism,test]) => `- ${name} · [${detail}](${ref[source]}) SI hypothesis · ${mechanism} ${test}`).join('\n')}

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
