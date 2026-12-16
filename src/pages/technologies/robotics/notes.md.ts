import { topics, topicUrl, root } from '../../../data/robotics/library.ts'
import { bmw, firstNineMonths, scale, shift, sources, target, vendors } from '../../../data/robotics.ts'
import { assistance, requiredGrowth } from '../../../model/robotics.ts'
import { currentScale, rows, threshold } from '../../../model/robotics-research.ts'

const units = new Intl.NumberFormat('en-US')
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })

export function GET() {
  const notes = `# Humanoid robots | 16 December 2026

[Investigation](https://doomanalysis.com${root}) · [Robots and companies](https://doomanalysis.com${root}data/) · [Dated evidence and company plans](https://doomanalysis.com${root}timeline/) · [Structured data](https://doomanalysis.com${root}data.json)

## What is actually working?

- Commercial deployment. [GXO and Agility Robotics](${sources.gxo}) report over 100,000 containers moved at Flowery Branch. The figure is cumulative. Ask how many machines and paid human hours it took.
- Factory trial. [BMW](${sources.bmw}) reports over ${units.format(bmw.partsOver)} parts in about ${units.format(bmw.hoursAbout)} operating hours. Dividing the rounded totals gives about ${Math.round(bmw.partsOver / bmw.hoursAbout)} parts per operating hour. [Figure](${sources.figure}) describes a target of zero resets per shift. The report leaves the achieved rate open.
- AI. [Google DeepMind](${sources.gemini}) reports 96% success picking and packing automotive parts in a Mercedes-Benz pilot. Its reasoning model tracked progress while its action model controlled the arms and hands. A failed attempt can mean either a retry or a call to a person.

## How to test the economics

Compare a worker, a fixed arm and a humanoid on the same task and mix of parts. Divide the full cost of each shift by accepted parts. Count financing, integration, space, repairs, power, on-site labour and remote support. Compare rejected parts and downtime as well as output.

Illustration only. Assume every failed attempt needs a person for ${shift.minutesPerCall} minutes. Expected minutes of help = ${shift.attempts} attempts × (1 − unaided success rate) × ${shift.minutesPerCall}.

${[0.96, 0.99, 0.999].map((success) => `- ${percent.format(success)} unaided success implies ${Math.round(assistance({ ...shift, success }).minutes)} minutes of help.`).join('\n')}

Actual staffing depends on how often several robots need help at once. Neither pilot above gives the information needed to estimate jobs displaced. For a historical comparison, [Feigenbaum and Gross](${sources.operators}) distinguish workers already in an occupation from those entering the labour market after automation.

## Who leads, by which measure?

[Counterpoint](${sources.tracker}) estimates these global shares of humanoid shipments in Q3 2026.

${vendors.map(({ name, share }) => `- ${name} ${share.toFixed(1)}%`).join('\n')}

Service and guidance applications accounted for most of the additional volume. Shipment rankings say little about production hours. Compare the [established industrial robot suppliers, 2024 market data](${sources.industrial}) separately. [Components and suppliers](https://doomanalysis.com/robots/) include actuators, magnets, battery cells, image sensors and chips.

## What would change the assessment?

[GXO and Agility](${sources.gxo}) announced planned deployments in Statesville and Lebanon in early 2027. Verify whether they enter paid operation. Compare setup hours, human interventions, good units per hour and cost per unit on the same job across all three sites. A repeat order with a lower support burden would strengthen the case for expansion.

## How many could be in service?

[Counterpoint](${sources.tracker}) reports over ${units.format(firstNineMonths)} shipments through September 2026. Using the lower bound, ${units.format(firstNineMonths)} × 12 ÷ 9 ≈ ${units.format(Math.round(firstNineMonths * 12 / 9))}. We round to ${units.format(currentScale.base.units)} for a hypothetical year. This assumes a uniform pace across quarters. Replace this assumption when a comparable full-year figure is available.

1. Annual shipments in year Y = ${units.format(currentScale.base.units)} × (1 + annual growth) ^ (Y − ${currentScale.base.year}).
2. Every machine enters service for exactly ${currentScale.life} years. Sum 2026–2035 for the 2035 fleet and 2041–2050 for 2050.
3. Solve for the constant growth rate giving one billion machines at year-end 2050. The calculation uses the unrounded rate, about ${(threshold * 100).toFixed(5)}%. All other rates are examples. No probability is assigned to any path.

| Annual growth | In service 2035 | In service 2050 | Shipped in 2050 |
| --- | ---: | ---: | ---: |
${rows.map((row) => `| ${row.growth} | ${row.early} | ${row.late} | ${row.annual} |`).join('\n')}

Sensitivity checks for one billion machines in 2050

- If each lasts five years, the required growth rate is ${percent.format(requiredGrowth({ ...currentScale, life: 5, target }))}.
- If shipments stay at ${units.format(currentScale.base.units)} until the end of 2035, the remaining 15 annual increases must average ${percent.format(requiredGrowth({ ...currentScale, base: { ...currentScale.base, year: 2035 }, target }))} compounded. A design breakthrough buys extra years only if suppliers and factories can also start sooner.
- Starting instead at [Omdia’s 2025 estimate](${sources.shipments}) of ${units.format(scale.base.units)} gives ${percent.format(requiredGrowth({ ...scale, target }))}. Treat these as alternative starting assumptions. The two trackers may count different machines.

This calculation assumes unlimited demand, finance and supply. Check actuator orders, production lines, batteries, electricity and paid work before treating it as feasible. See [Jev’s separate forecast](https://doomanalysis.com/robots/#answers) for crossing the threshold at any time before each deadline. This research did not enter those requests.

## Questions to explore with an agent

${topics.map(({ id, subject: item }) => `### [${item.name}](https://doomanalysis.com${topicUrl(id)})\n\n${item.question}\n\n[Wikipedia](https://en.wikipedia.org/wiki/${item.wiki}) · [${item.paper}](${item.url})`).join('\n\n')}
`
  return new Response(notes, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
