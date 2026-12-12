import { isWaterShare, type Country, type Indicator, type Point } from './format.ts'

export const historyURL = ({ id }: { id: string }) => '/world/history/' + id + '.json'

export function qualifier({id, year, value}: {id:string;year:number;value?:number}) {
  if (value === undefined) return ''
  if (id === 'undernourishment' && value === 2.5) return 'at or below'
  if (id === 'net_migration' && year >= 2024) return 'UN projection period'
  return ''
}

/** Match both axes of the visible chart. Leave gaps empty, including between observations. */
export function historyCSV({measure, traces}: {
  measure: Pick<Indicator, 'id' | 'code' | 'name' | 'unit' | 'source' | 'url'> & { release: string }
  traces: {iso: string; name: string; points: Point[]}[]
}) {
  const {id, code, name, unit, source, url, release} = measure
  const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"'
  const years = traces.flatMap(t => t.points.map(([y]) => y))
  const lines = ['iso,place,indicator,code,measure,year,value,qualifier,unit,source,release,url']
  const from = Math.min(...years), to = Math.max(...years)
  for (const trace of traces) {
    const data = new Map(trace.points)
    for (let year = from; year <= to; year++) {
      const value = data.get(year)
      lines.push([trace.iso, quote(trace.name), id, code ?? '', quote(name), year, value ?? '',
        qualifier({id, year, value}), quote(unit), quote(source), release, quote(url)].join(','))
    }
  }
  return lines.join('\r\n') + '\r\n'
}

/** One shared static file per indicator. Leave flagged water shares in the country source tables only. */
export function countryHistory({ id, countries }: { id: string; countries: Record<string, Country> }): Record<string, Point[]> {
  const result: Record<string, Point[]> = {}
  for (const [iso, country] of Object.entries(countries)) {
    const rows = country.series[id]
    if (!rows) continue
    const points = isWaterShare(id) ? rows.filter(([, value]) => value >= 0 && value <= 100) : rows
    if (points.length) result[iso] = points
  }
  return result
}

export const highlights = [
  'life_expectancy', 'population', 'consumption', 'electricity_per_capita', 'fertility',
  'gdp_per_capita', 'urban', 'population_growth',
]

// World totals would make most countries' histories disappear on a shared linear scale.
export function defaultComparison({ id, unit }: { id: string; unit: string }) {
  return id === 'gdp_ppp' || ['people', 'ha', 'km²', 'tonnes', 'billion m³', 'current US$', 'TEU', 'million tonne-km', 'applications', 'Mt CO₂e', 'cases'].includes(unit)
    ? '' : 'WLD'
}

export function countryPlot({ home, peer }: { home: Point[]; peer: Point[] }) {
  const observations = [...home, ...peer]
  if (!observations.length) return
  const years = observations.map(([year]) => year)
  const values = observations.map(([, v]) => v)
  const from = Math.min(...years)
  const to = Math.max(...years)
  const min = Math.min(...values)
  const max = Math.max(...values)
  // Avoid magnifying rounding noise in nearly constant series such as land area.
  const span = Math.max(max - min, Math.abs(max) * 0.01) || 1
  const scale = 10 ** Math.floor(Math.log10(span / 4))
  const interval = [1, 2, 2.5, 5, 10].find((n) => n * scale >= span / 4)! * scale
  const padding = (span - (max - min)) / 2
  const low = Math.floor((min - padding) / interval) * interval
  const high = Math.ceil((max + padding) / interval) * interval
  const x = (year: number) => from === to ? 50 : 100 * (year - from) / (to - from)
  const y = (value: number) => 100 * (high - value) / (high - low)
  const step = [1, 2, 5, 10].find((n) => n * 4 >= to - from) ?? Math.ceil((to - from) / 4)
  const margin = Math.ceil((to - from) / 6)
  const labels = [from]
  for (let year = Math.ceil((from + margin) / step) * step; year < to && year <= to - margin; year += step) labels.push(year)
  if (to !== from) labels.push(to)
  const ticks = min === max ? [min] : Array.from({ length: Math.round((high - low) / interval) + 1 },
    (_, i) => (Math.round(low / interval) + i) * interval)
  const common = home.filter(([year]) => peer.some(([other]) => other === year))
  const latest = common.at(-1)?.[0] ?? home.at(-1)?.[0] ?? to
  function line({ points }: { points: Point[] }) {
    return points.map(([year, value], i) =>
      (points[i - 1]?.[0] === year - 1 ? 'L' : 'M') + x(year).toFixed(3) + ',' + y(value).toFixed(3),
    ).join('')
  }
  return { from, to, labels, ticks, x, y, line, latest, common: common.length }
}
