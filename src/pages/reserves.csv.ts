import { load } from '../atlas/data.ts'
import { grains, type ReserveData } from '../atlas/reserves.ts'

export function GET() {
  const { countries, source } = load<ReserveData>('reserves')
  const rows = [
    'area,grain,marketing_year,opening_kt,production_kt,imports_kt,exports_kt,domestic_use_kt,closing_kt,USDA_PSD_release',
  ]
  for (const [iso, country] of Object.entries(countries))
    for (const grain of grains)
      for (const r of country[grain] ?? [])
        rows.push([iso, grain, r.year, r.opening, r.production, r.imports, r.exports, r.use, r.closing, source.release].join(','))
  return new Response(rows.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/csv;charset=utf-8' } })
}
