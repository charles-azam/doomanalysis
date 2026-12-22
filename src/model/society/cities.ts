import { isSurface, cityYears, measure, type Surface } from './urban.ts'
import { yearIn } from './population.ts'

export type Sample = [
  population: number,
  area: number | null,
  built: number | null,
  lon: number,
  lat: number,
  quality: number,
]
export type City = { id: number; name: string; owner: string; first: number; samples: Sample[] }
export type CityBook = Record<string, City[]>
export const confidence = ['Low', 'Moderate', 'High']
export function getSample({ city, year }: { city: City; year: number }) {
  return city.samples[(year - city.first) / 5] as Sample | undefined
}
export type CityRow = {
  city: City
  sample: Sample
  point: [number, number]
  before?: number
  value: number
  change?: number
  delta?: number
  rank: number
}

export function citySettings({ query }: { query: URLSearchParams }) {
  const requested = query.get('cityMeasure')
  const unit: Surface = isSurface(requested) ? requested : 'people'
  const dates = unit === 'people' ? cityYears : cityYears.filter((y) => y <= 2020)
  const year = yearIn({ requested: query.get('cityYear'), available: dates })
  const earlier = dates.filter((y) => y < year)
  const start = Number(query.get('cityFrom'))
  const from = earlier.includes(start) ? start : (earlier[0] as number | undefined)
  return { year, from, unit, dates, earlier, world: query.get('cityScope') === 'world' }
}

export function cityRows({ cities, unit, year, from }: { cities: City[]; unit: Surface; year: number; from?: number }) {
  const rows: CityRow[] = []
  for (const city of cities) {
    const sample = getSample({ city, year })
    const value = measure({ unit, reading: sample })
    if (!sample || value == null) continue
    const before = from != null && from < year ? measure({ unit, reading: getSample({ city, year: from }) }) : undefined
    rows.push({
      city,
      sample,
      value,
      before,
      point: [sample[3] / 10000, sample[4] / 10000],
      change: before ? (value / before - 1) * 100 : undefined,
      delta: before != null ? value - before : undefined,
      rank: 0,
    })
  }
  rows.sort((a, b) => b.value - a.value || a.city.id - b.city.id)
  rows.forEach((row, i) => {
    row.rank = i && row.value === rows[i - 1].value ? rows[i - 1].rank : i + 1
  })
  return rows
}

export const cityChanges = {
  Higher: '#126658',
  Lower: '#a85520',
  Unchanged: '#406b9c',
  'Earlier figure unavailable': '#868e8a',
}
export function cityColor({ row, compare }: { row: CityRow; compare: boolean }) {
  if (!compare) return cityChanges.Higher
  if (row.delta == null) return cityChanges['Earlier figure unavailable']
  if (row.delta < 0) return cityChanges.Lower
  return row.delta === 0 ? cityChanges.Unchanged : cityChanges.Higher
}

export function findCity({ text }: { text: string }) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}
