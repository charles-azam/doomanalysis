import { pressureSample, replayPressure, specifications } from '../atlas/pressure.ts'
export function GET() {
  const data = pressureSample()
  const predictions = replayPressure({ sample: data })
  const rows = data.map((r) => {
    const held = predictions.find((h) => h.target === r.target && h.iso === r.iso)
    return [
      r.iso,
      r.target,
      r.target - 3,
      r.supply.prior,
      r.supply.current,
      r.supply.change,
      Number(r.supply.event),
      r.growth,
      r.inflation,
      ...r.elite,
      ...r.history,
      ...r.social,
      r.category,
      Number(r.lowHistory),
      r.event,
      held?.train,
      ...specifications.map((k) => held?.p[k]),
    ].join(',')
  })
  const header = [
    'iso',
    'target',
    'material_year',
    'previous_kcal',
    'current_kcal',
    'fraction_change',
    'fall_ge_5pct',
    'growth_pct',
    'inflation_pct',
    'party_share',
    'business_share',
    'level_t2',
    'level_t3',
    'level_t4',
    'mobilization',
    'power',
    'polarization',
    'rating_t2',
    'three_lower_inputs',
    'outcome',
    'training_n',
    ...specifications,
  ].join(',')
  return new Response([header, ...rows].join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8' } })
}
