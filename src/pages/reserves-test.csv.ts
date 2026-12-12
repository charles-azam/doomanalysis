import { load } from '../atlas/data.ts'
import { grains, reserveReplay, type ReserveData } from '../atlas/reserves.ts'

export function GET() {
  const data = load<ReserveData>('reserves')
  const rows = [
    'area,grain,origin_market_year,horizon,after_harvest_drop_20pct,metric,observed_kt,model_kt,repeat_kt,five_year_mean_kt,diagnostic_observed_inputs_kt',
  ]
  for (const grain of grains)
    for (const c of reserveReplay({ data, grain }).cases)
      for (const key of ['production', 'use', 'closing'] as const)
        rows.push(
          [
            c.iso,
            grain,
            c.origin,
            c.horizon,
            Number(c.decline),
            key,
            c.actual[key],
            c.model[key],
            c.repeat[key],
            c.mean[key],
            key === 'production' ? '' : c.conditional[key],
          ].join(','),
        )
  return new Response(rows.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/csv;charset=utf-8' } })
}
