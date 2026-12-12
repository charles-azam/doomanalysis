import { power, powerReplay } from '../atlas/power.ts'
export function GET() {
  const rows = ['iso3,origin,horizon,measure,actual,model,repeat,trend,generation_at_known_capacity_TWh']
  for (const c of powerReplay(power).cases)
    for (const key of ['generation', 'capacity'] as const) {
      rows.push(
        [
          c.iso,
          c.year,
          c.horizon,
          key === 'generation' ? 'generation_TWh' : 'capacity_GW',
          c.actual[key],
          c.model[key],
          c.repeat[key],
          c.trend[key],
          key === 'generation' ? c.knownCapacity : '',
        ].join(','),
      )
    }
  return new Response(rows.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/csv;charset=utf-8' } })
}
