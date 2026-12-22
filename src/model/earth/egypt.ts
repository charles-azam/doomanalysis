import { magnitudeScale } from '../map-scale.ts'

export const egyptFile = '/atlas/earth/egypt/water.json'
export const egyptBoundaries = '/atlas/earth/egypt/boundaries.json'
export const riverPlan = 'https://faolex.fao.org/docs/pdf/egy147082.pdf#page=153'
export const seasonNames = {
  all: 'All seasons',
  winter: 'Winter',
  summer: 'Summer',
  nile: 'Nile season',
  fruit: 'Fruit',
}
export const seasons = Object.keys(seasonNames) as Season[]
export type Season = keyof typeof seasonNames
export type WaterAmounts = [number, number, number]
export type WaterBook = {
  page: number
  flows: Record<string, WaterAmounts> // Aswan, canal, field, in 1,000 m³
  fields: Record<string, number[]> // all, winter, summer, Nile, fruits
}
export type EgyptData = {
  editions: Record<string, string>
  areas: Record<string, string>
  irrigation: Record<string, WaterBook>
  systems: Record<string, WaterAmounts> // flood, sprinklers, drip, in 1,000 m³
  output: Record<string, number> // thousand tonnes
  drain: { areas: Record<string, number>; monthly: number[]; total: number } // Mm³
  municipal: {
    totals: Record<string, number[][]>
    holding: Record<string, number[]>
    capacity: number[]
    urban: Record<string, number[]>
  }
}
export type EgyptShapes = {
  source: string
  credit: string
  license: string
  licenseUrl: string
  paths: Record<string, string>
}

export function bulletin({ data, edition, page }: { data: EgyptData; edition: string; page: number }) {
  return data.editions[edition] + '#page=' + page
}
export function outerSeason(key: string): Season {
  return key.split('-')[0] as Season
}
export function irrigationName(key: string) {
  const part = outerSeason(key)
  if (part === key) return seasonNames[part]
  const crop = key.slice(part.length + 1).replaceAll('-', ' ')
  return (
    crop[0].toUpperCase() +
    crop.slice(1) +
    ' · ' +
    (part === 'nile' ? seasonNames[part] : seasonNames[part].toLowerCase())
  )
}

export function knownFlow(amounts: WaterAmounts) {
  const [aswan, canal, field] = amounts
  if (!(aswan > 0 && aswan >= canal && canal >= field && field >= 0)) return undefined
  return { reach: (100 * field) / aswan, spread: aswan - field, first: aswan - canal, last: canal - field }
}

// CAPMAS 2020, pp. 27, 40 and 46. Table 23 swaps the Arabic and English
// crop labels. Its upstream assignments disagree with the separate table 17.
export function irrigationFlow({ data, year, crop }: { data: EgyptData; year: string; crop: string }) {
  // In 2018, pp. 41 and 45 agree on the combined volume but differ by 79,000 m³ on each crop.
  if (year === '2018' && (crop === 'nile-soybean' || crop === 'nile-sesame')) return { disputed: true }
  if (year === '2020' && (crop === 'winter-lupine' || crop === 'winter-chickpeas')) return { disputed: true }
  const amounts = data.irrigation[year]?.flows[crop]
  return { disputed: false, ratio: amounts && knownFlow(amounts) }
}

// Model scope differs by crop. Never extrapolate to the omitted crop rows, or apply
// the national comparison to a governorate, another year, or an upstream withdrawal.
export function application({ data, year, key }: { data: EgyptData; year: string; key: string }) {
  if (year !== '2020') return
  const entries = Object.entries(data.systems).filter(([id]) => key === 'all' || id === key || outerSeason(id) === key)
  if (!entries.length) return
  const water: WaterAmounts = [0, 0, 0]
  for (const [, row] of entries) row.forEach((v, i) => (water[i] += v))
  const output = data.output[key]
  return {
    water,
    count: entries.length,
    output,
    coverage: (100 * water[0]) / data.irrigation[year].flows[key][2],
    rows: water.map((value) => ({
      value,
      reduction: water[0] - value,
      percent: (100 * (water[0] - value)) / water[0],
      kg: output == null ? undefined : (1000 * output) / value,
    })),
  }
}

export const volumes = {
  field: 'Irrigation at the field',
  drain: 'Drainage water reused',
  sea: 'Seawater desalination',
  brackish: 'Well water desalination',
  artesian: 'Artesian water',
  surface: 'Surface water · HCWW',
}
export type Volume = keyof typeof volumes
export const sources = ['sea', 'brackish', 'artesian', 'surface'] as const
export const plantTypes = ['Seawater', 'Well desalination', 'Artesian', 'Surface water']
export function plant({ data, area, source }: { data: EgyptData; area?: string; source: (typeof sources)[number] }) {
  const company = area ? data.municipal.holding[area] : data.municipal.capacity
  if (!company) return
  const col = sources.indexOf(source)
  const [amount, rate, capacity, stations] = company.slice(2 + 4 * col, 6 + 4 * col)
  const newCities = area ? data.municipal.urban[area] : data.municipal.totals['2023/24'][3].slice(2, 6)
  const extra = col < 2 ? (newCities?.[col * 2] ?? 0) : 0
  const otherCount = col < 2 ? (newCities?.[col * 2 + 1] ?? 0) : 0
  return {
    amount,
    rate,
    capacity,
    stations,
    extra,
    otherCount,
    value: Math.round((amount + extra) * 10) / 10,
    count: stations + otherCount,
  }
}

// The 2023/24 CAPMAS return runs from July through June, including 29 February.
// Allow for half a reported unit on both the annual and daily readings.
export function capacityConflict({ amount, rate, capacity, stations }: NonNullable<ReturnType<typeof plant>>) {
  if (stations === 0) return
  const byDay = (amount * 1_000_000) / 366
  if (rate > capacity || ((amount - 0.05) * 1000) / 366 > capacity + 0.5) return Math.round(byDay)
}
export function waterMap({
  data,
  year,
  season,
  source,
}: {
  data: EgyptData
  year: string
  season: Season
  source: Volume
}) {
  const book = data.irrigation[year]
  const column = seasons.indexOf(season)
  const rows = Object.entries(data.areas).map(([id, name]) => {
    const crop = book.fields[id]?.[column]
    const plants = source === 'field' || source === 'drain' ? undefined : plant({ data, source, area: id })
    const amount =
      source === 'field'
        ? crop == null
          ? undefined
          : crop / 1000
        : source === 'drain'
          ? data.drain.areas[id]
          : plants?.value
    return { id, name, amount, plants }
  })
  const total =
    source === 'field'
      ? book.flows[season][2] / 1000
      : source === 'drain'
        ? data.drain.total
        : plant({ data, source })!.value
  const period = source === 'field' ? year : source === 'drain' ? 'Aug 2019 – Jul 2020' : '2023/24'
  const href =
    source === 'field'
      ? bulletin({ data, edition: year, page: book.page - 11 })
      : source === 'drain'
        ? bulletin({ data, edition: '2020', page: 55 })
        : bulletin({ data, edition: '2023/24', page: 30 })
  const values =
    source === 'field'
      ? Object.values(data.irrigation).flatMap((d) => Object.values(d.fields).map((row) => row[0] / 1000))
      : rows.map((r) => r.amount ?? 0)
  const max = Math.max(...values)
  // One fixed irrigation key across every year and growing season.
  const scale = magnitudeScale({
    peak: Math.ceil(max / (max > 1000 ? 500 : 5)) * (max > 1000 ? 500 : 5),
    unit: 'million m³',
  })
  return { rows, period, total, href, scale }
}
