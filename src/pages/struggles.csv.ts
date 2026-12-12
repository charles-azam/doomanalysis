import { locations, pairs, placeName, sources } from '../atlas/struggles.ts'

const cell = (value: string | number | null) =>
  typeof value === 'string' ? '"' + value.replaceAll('"', '""') + '"' : value ?? ''

export function GET() {
  const columns = [
    'location_key', 'country_id', 'source_location', 'atlas_label', 'year', 'dyad_new_id', 'conflict_new_id',
    'side_a_new_id', 'side_a', 'side_a_english', 'side_b_new_id', 'side_b', 'side_b_english',
    'type_of_violence', 'category', 'deaths_best', 'deaths_low', 'deaths_high', 'event_count', 'incompatibility',
    'release', 'license', 'source',
  ]
  const rows = Object.entries(locations).flatMap(([code, site]) => site.rows.map(([year, id, kind, best, low, high, n, issue]) => {
    const p = pairs[id]
    return [
      code, site.gw, site.sourceName, placeName(code), year, id, p.conflict, p.idA, p.a, p.fullA ?? '',
      p.idB, p.b, p.fullB ?? '', p.type, kind, best, low, high, n, issue, 'UCDP 26.1', 'CC BY 4.0', sources.events,
    ].map(cell).join(',')
  }))
  return new Response([columns.join(','), ...rows].join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="struggles.csv"' },
  })
}
