import { legend, type Point, type Location, type Indicator } from './format.ts'
export type Metric = Pick<Indicator, 'id' | 'name' | 'unit' | 'source' | 'group'> & { year: number }
export type Series = Record<string, Point[]>
export const shortcuts = [
  ['life_expectancy', 'Life expectancy'],
  ['population', 'Population'],
  ['fertility', 'Fertility'],
  ['gdp_per_capita', 'Income'],
  ['electricity_per_capita', 'Electricity'],
  ['co2_per_capita', 'CO₂'],
]
export function rowsByYear({ series, places }: { series: Series; places: Location[] }) {
  const rows = new Map<number, (Location & { value: number })[]>()
  for (const p of places) {
    for (const [year, value] of series[p.iso] ?? []) {
      const list = rows.get(year) ?? []
      list.push({ ...p, value })
      rows.set(year, list)
    }
  }
  for (const list of rows.values()) list.sort((a, b) => b.value - a.value)
  return rows
}
// Fix boundaries to a single reference year so time travel never recolours an unchanged value.
export function scaleFor({ values }: { values: number[] }) {
  const { cuts, kind } = legend({ values })
  const breaks = cuts.slice(1)
  const ink = ['#f1d8a8', '#d2daa8', '#8cc3a4', '#439f96', '#146f78', '#083c52']
  const colors = cuts.map((_, i) => ink[cuts.length === 1 ? 3 : Math.round((i * 5) / (cuts.length - 1))])
  const shade = (value: number) => colors[breaks.filter((n) => value >= n).length]
  return { breaks, kind, colors, shade }
}
export function csvForYear({
  id,
  unit,
  source,
  year,
  places,
  series,
}: {
  id: string
  unit: string
  source: string
  year: number
  places: Location[]
  series: Series
}) {
  const quote = (v: string) => '"' + v.replaceAll('"', '""') + '"'
  const rows = places.map((p) => [
    p.iso,
    quote(p.name),
    id,
    year,
    series[p.iso]?.find(([y]) => y === year)?.[1] ?? '',
    id === 'undernourishment' && series[p.iso]?.find(([y]) => y === year)?.[1] === 2.5
      ? 'at or below'
      : id === 'net_migration' && year >= 2024 && series[p.iso]?.some(([y]) => y === year)
        ? 'UN projection period'
        : '',
    quote(unit),
    quote(source),
  ])
  return (
    [['iso', 'place', 'indicator', 'year', 'value', 'qualifier', 'unit', 'source'], ...rows].map((r) => r.join(',')).join('\r\n') + '\r\n'
  )
}
