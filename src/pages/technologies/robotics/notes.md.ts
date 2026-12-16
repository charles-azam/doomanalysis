import { deployments, firstNineMonths, market, quarterOver, reviewDate, sources, target } from '../../../data/robotics.ts'
import { currentScale, rows, threshold } from '../../../model/robotics-research.ts'

const units = new Intl.NumberFormat('en-US')

export function GET() {
  const { base, end, life } = currentScale
  const notes = `# Humanoid robots · ${reviewDate}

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

## Customer deployments

${deployments.map(({ maker, model, customer, task, result, scope, reporter, source }) =>
  `- ${maker} · ${model} at ${customer} · ${task} · [${result}](${sources[source]}) · ${scope} · Reported by ${reporter}`).join('\n')}

## Global shipment shares · Q3 2026

[Counterpoint](${sources.tracker}) estimates over ${units.format(quarterOver)} units. Others = 100% minus the five listed shares.

${market.map(({ name, share, use }) => `- ${name} ${share.toFixed(1)}%${use === '—' ? '' : ' · ' + use}`).join('\n')}
`
  return new Response(notes, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
