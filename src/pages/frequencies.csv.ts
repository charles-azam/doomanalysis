import { definitions, referenceKeys, study } from '../atlas/frequencies.ts'

export function GET() {
  const csv = ['key,series,iso3,year,prior_value,value,event,pooled,local,repeat']
  for (const key of referenceKeys) {
    for (const { rows } of study({ key }).annual) {
      for (const { iso, year, prior, value, outcome, estimate } of rows) {
        csv.push([key, definitions[key].id, iso, year, prior, value, outcome,
          estimate?.pooled, estimate?.local, estimate?.repeat].join(','))
      }
    }
  }
  return new Response(csv.join('\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="frequencies.csv"' },
  })
}
