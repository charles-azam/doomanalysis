import { boundary, mapScope, supplyGroups, supplyPlaces, supplySources } from '../../../data/robot-supply.ts'
import { supplyStress } from '../../../model/robot-supply.ts'
import { modelHistory, horizon, partHistory, factoryReports, factoryEvidence, siMechanisms } from '../../../data/robot-research.ts'
import { engineeringTests, offers, lineExample } from '../../../model/robot-atlas.ts'
import { atlasSources as ref, indexMethod, milestones, parts, abilityAxes, experiments, checks, handEvidence } from '../../../data/robot-atlas.ts'
import { carInputs, comparisons, productionMethod, mechanics, torque, jointSetYield, pace, finger, fingerLoad, recoveryTest as recovery } from '../../../model/robot-atlas.ts'
import { labourThreshold, studies } from '../../../model/robot-work.ts'
import { shiftInputs, shiftMethod } from '../../../data/robot-work.ts'
import { evidence, references, firstNineMonths, firstHalf, profiles, productExamples, market, quarterOver, reviewDate, sources, target } from '../../../data/robotics.ts'
import { shipmentMethod, shipmentComparison, currentScale, rows, threshold, requirements, scaleTest } from '../../../model/robotics-research.ts'

const units = new Intl.NumberFormat('en-US')

export function GET() {
  const { base, end, life } = currentScale
  const { agibot, figure } = factoryReports
  const notes = `# Humanoid robots · ${reviewDate}

## Humanoids at work

| Setting | Task | Reported result | Evidence | Still unknown |
| --- | --- | --- | --- | --- |
${studies.map(({deployment:d}) => `| ${d.setting} | ${d.task} · ${d.customer} | [${d.result}](${sources[d.source]}) | ${d.scope} | ${d.gap} |`).join('\n')}

## Labour savings needed to break even

${labourThreshold.basis}

Annual cost = installed cost ÷ ${shiftInputs.lifeYears} years + $${units.format(shiftInputs.serviceUSD)} service + ${shiftInputs.shifts} × ${shiftInputs.shiftHours} h × ${shiftInputs.powerKW} kW × $${shiftInputs.electricityUSD}/kWh. Divide by the hourly cost of labour. Excludes financing, facilities, materials and lost production.

| Installed cost | Annual cost | ${labourThreshold.rows[0].rates.map(r=>'$'+r.hourlyUSD+'/h').join(' | ')} |
| ---: | ---: | ---: | ---: | ---: |
${labourThreshold.rows.map(row => `| $${units.format(row.installedUSD)} | $${units.format(row.annualUSD)} | ${row.rates.map(r => units.format(r.netHours)+' h').join(' | ')} |`).join('\n')}

## Illustrative task scenarios · 2026–2050

[Figure’s BMW timing requirements](${ref.wrist}) · [Annual series in JSON](https://doomanalysis.com/technologies/robotics/data.json)

${shiftMethod.map(step => '- ' + step).join('\n')}

${studies.map(({deployment:d,task,series,ranked,ceiling}) => `### ${d.task} · ${d.model} · ${d.customer}

[${d.reporter} · ${d.result}](${sources[d.source]}) · ${d.scope}. ${d.detail}

Acceptance · ${task.acceptance} ${task.improvement}

Assume ${task.handlingSeconds} seconds of handling, ${task.batch} per batch, ${task.missedPercent}% misses, ${task.resetMinutes} minutes per manual reset and 90 minutes offline. Target ${task.target} ${task.plural} per shift.

| Path | Error / hardware halving years | Target year | Year | Accepted units | Human minutes | Cost USD | USD/unit | Break-even seconds/unit |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
${series.flatMap(({label,errorYears,hardwareYears,firstYear,years}) => years.filter(row => [2026,2035,2050].includes(row.year)).map(r => `| ${label} | ${errorYears} / ${hardwareYears} | ${firstYear ?? 'Beyond horizon'} | ${r.year} | ${r.units.toFixed(2)} | ${r.humanMinutes.toFixed(2)} | ${r.costUSD.toFixed(2)} | ${r.costPerUnit.toFixed(3)} | ${(60*r.breakEvenMinutes).toFixed(1)} |`)).join('\n')}

2050 · Faster AI with zero misses on the same machine · ${ceiling.units.toFixed(1)} ${task.plural}. Maximum downtime at target · ${ceiling.maxOfflineMinutes.toFixed(1)} minutes.

2050 · Faster AI · Extra units from a 20% reduction in each input separately

${ranked.map(({label,gain})=>'- '+label+' +'+gain.toFixed(3)).join('\n')}

Field test · ${task.verify}`).join('\n\n')}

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

## Global shipment shares · Q3 2026

[Counterpoint](${sources.tracker}) estimates over ${units.format(quarterOver)} units. Others = 100% minus the five listed shares.

${shipmentMethod}

${shipmentComparison.map(({ name, share, use, approxUnits }) => `- ${name} ${share.toFixed(1)}% · ≈${units.format(approxUnits)} units${use === '—' ? '' : ' · ' + use}`).join('\n')}

${market.map(({name}) => `- ${name} · ${profiles[name]}`).join('\n')}

Product examples · Standing or maximum height. Customer lists cover the whole company.

${Object.entries(productExamples).map(([maker,p]) => `- [${maker} ${p.model}](${p.url}) · ${p.base} · [${p.heightMm} mm](${p.heightSource}) · [${p.capability}](${p.taskSource}) · ${p.spec} · ${p.customers}`).join('\n')}

## Share of worldwide shipments · January–June 2026

[Counterpoint](${firstHalf.source}) · Over ${units.format(firstHalf.unitsOver)} units. Only comparable named vendors are shown. Applications are rounded. Examples illustrate uses across dates.

${Object.entries(firstHalf.shares).map(([name, share]) => `- ${name} ${share!.qualifier}${share!.value}%`).join('\n')}
${firstHalf.demand.map(d => `- ${d.sector} ${d.qualifier}${d.share}% · [${d.example}](${d.source === 'firstHalf' ? firstHalf.source : sources[d.source]})`).join('\n')}

## Industrial dependencies

${boundary}

${mapScope}

${supplyGroups.map(g => `### ${g.name}

${g.branches.map(b => `**${b.label}** · ${b.path.join(' → ')}
- [${b.signal}](${supplySources[b.source]}) · ${b.scope}
${b.evidence.map(([stage, fact, source]) => `- ${stage} · [${fact}](${supplySources[source]})`).join('\n')}
- Assessment · ${b.implication}`).join('\n\n')}`).join('\n\n')}

### Documented locations

${supplyPlaces.map(p => p.records.map(([type, activity, source, ids]) => `- ${p.name} · ${type} · [${activity}](${supplySources[source]}) · ${ids.join(', ')}`).join('\n')).join('\n')}

### Inputs for ${units.format(supplyStress.annual)} new robots per year

${supplyStress.scope}
- [${supplyStress.motorsPerUnit.join('–')} motors per Unitree G1](${ref.unitree}) × ${units.format(supplyStress.annual)} = ${supplyStress.motors.map(v => v/1e9).join('–')} billion motors.
- Assume ${supplyStress.gramsPerMotor} g per motor. Divide total grams by 1,000,000 to get ${supplyStress.magnetTonnes.map(v=>units.format(v)).join('–')} tonnes of magnets.
- [${supplyStress.packKWh} kWh per Figure 03](${ref.pack}) × ${units.format(supplyStress.annual)} = ${supplyStress.cellGWh} GWh. Divide by [more than ${supplyStress.capacityFloorGWh} GWh of annual lithium-ion production capacity at end 2025](${ref.cells}) to get less than ${supplyStress.capacityShareBelowPercent}%.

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

## Advertised prices · December 2026

${offers.map(({product,price,scope,source})=>`- [${product}](${ref[source]}) · ${price} · ${scope}`).join('\n')}

## Factory reports

### ${agibot.scope}

${agibot.milestones.map(m => `- [${m.month} · ${units.format(m.robots)}](${ref[m.source]})`).join('\n')}

${agibot.reading}

### [${figure.scope}](${ref[figure.source]})

${figure.results.map(([metric,value]) => `- ${metric} · ${value}`).join('\n')}

${figure.reading}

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

## Hypothetical fleet target · required growth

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

`
  return new Response(notes, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
