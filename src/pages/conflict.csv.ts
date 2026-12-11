import { histories, fatalities, political, years } from '../atlas/conflict.ts'

export function GET() {
  const columns = [
    'iso3', 'year',
    ...fatalities.flatMap(key => [key, key + '_low', key + '_high']),
    'intrastate_pairs', 'communal_pairs',
    ...political.flatMap(key => [key, key + '_low', key + '_high', key + '_coders']),
    'license', 'sources',
  ]
  const rows = Object.entries(histories).flatMap(([iso, data]) => years.map(year => {
    const row = data.find(r => r.year === year)
    return [
      iso, year,
      ...fatalities.flatMap(key => [row?.[key], ...(row?.[`${key}Range`] ?? [null, null])]),
      row?.pairs, row?.communal,
      ...political.flatMap(key => [row?.[key], ...(row?.[`${key}Range`] ?? [null, null]), row?.[`${key}N`]]),
      'CC BY-SA 4.0', 'https://doomanalysis.com/conflict/#sources',
    ].join(',')
  }))
  return new Response([columns.join(','), ...rows].join('\n') + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="conflict.csv"' },
  })
}
