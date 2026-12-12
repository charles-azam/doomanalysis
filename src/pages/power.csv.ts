import { power, usableFleet } from '../atlas/power.ts'

export function GET() {
  const rows = [
    'iso3,year,capacity_GW,generation_TWh,consumption_TWh,distribution_losses_TWh,imports_TWh,exports_TWh,source_series_estimate_flags,usable_capacity_and_generation,eia_release',
  ]
  for (const [iso, series] of Object.entries(power.countries))
    for (const row of series) {
      const v = row.values
      rows.push(
        [
          iso,
          row.year,
          v.capacity,
          v.generation,
          v.consumption,
          v.losses,
          v.imports,
          v.exports,
          row.estimates.join('|'),
          Number(usableFleet(row)),
          power.source.release,
        ].join(','),
      )
    }
  return new Response(rows.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/csv;charset=utf-8' } })
}
