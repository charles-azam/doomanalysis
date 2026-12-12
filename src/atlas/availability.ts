import { countries, indicators, places, release } from './data.ts'
import type { Point } from './format.ts'
export type Span = [number, number, number] | null
export function extent({ points }: { points?: Point[] }): Span {
  if (!points?.length) return null
  return [points[0][0], points.at(-1)![0], points.length]
}
export const inventory = places.map(({ iso }) => indicators.map(({ id }) => extent({ points: countries[iso].series[id] })))
export function inventoryCSV() {
  const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"'
  return (
    [
      'iso,place,indicator,name,unit,first_year,last_year,years_present,missing_inside_span,source,release,source_url',
      ...places.flatMap((p, i) =>
        indicators.map((m, j) => {
          const span = inventory[i][j]
          return [
            p.iso,
            quote(p.name),
            m.id,
            quote(m.name),
            quote(m.unit),
            ...(span ? [...span, span[1] - span[0] + 1 - span[2]] : ['', '', 0, '']),
            quote(m.source),
            release.date,
            m.url,
          ].join(',')
        }),
      ),
    ].join('\r\n') + '\r\n'
  )
}
