import { figure, keyedScale, share } from './figures.ts'

// For a count, values start with total residents followed by age bands for
// males and then females. A survey starts with the number interviewed and
// stores weighted local shares in the same order. Never expand a sample.
export type RegionalArea = {
  id: string
  name: string
  d?: string
  point?: [number, number]
  tiny?: boolean
  values: (number[] | null)[]
  balance?: Record<number, number[]>
}
export type RegionalSheet = {
  kind: 'count' | 'survey'
  years: number[]
  bands: number[]
  labels: [number, number, string][]
  areas: RegionalArea[]
  sources: string[]
}
export type RegionalBook = Record<string, RegionalSheet>
export type RegionalOutlines = {
  areas: Pick<RegionalArea, 'id' | 'point' | 'd' | 'tiny'>[]
  labels: RegionalSheet['labels']
}

export function withOutlines({ data, outlines }: { data: RegionalSheet; outlines: RegionalOutlines }): RegionalSheet {
  const lookup = new Map(outlines.areas.map((area) => [area.id, area]))
  const areas = data.areas.map((area) => ({ ...area, ...lookup.get(area.id) }))
  return { ...data, areas, labels: outlines.labels }
}
export const regionalMeasures = {
  children: 'Under 15',
  preschool: 'Under 5',
  youth: 'Ages 15–24',
  working: 'Ages 15–64',
  older: 'Ages 65+',
  oldest: 'Ages 80+',
  female: 'Female',
  all: 'All ages',
}
export const regionalUnits = { share: 'Share', people: 'People', change: 'Change in share', growth: 'Growth per year' }
export type RegionalMeasure = keyof typeof regionalMeasures
export type RegionalUnit = keyof typeof regionalUnits
export type YearPair = { year: number; prior?: number }
export type RegionSelection = YearPair & { measure: RegionalMeasure; unit: RegionalUnit }
export type AreaSummary = {
  total?: number
  recorded: number
  sample?: number
  count?: number
  percent: number
}
export type LocalReading = {
  area: RegionalArea
  current?: AreaSummary
  earlier?: AreaSummary
  value?: number
  difference?: number
}

export function availableAges(data: RegionalSheet) {
  const starts = data.bands
  return (Object.keys(regionalMeasures) as RegionalMeasure[]).filter((key) => {
    if (key === 'all') return data.kind === 'count'
    if (key === 'working' || key === 'older') return starts.includes(65)
    if (key === 'oldest') return starts.includes(80)
    if (key === 'preschool') return starts.includes(5)
    if (key === 'youth') return starts.includes(25)
    return true
  })
}

export function availableUnits({
  data,
  measure,
  prior,
}: {
  data: RegionalSheet
  measure: RegionalMeasure
  prior?: number
}) {
  const units: RegionalUnit[] = []
  if (measure !== 'all') units.push('share')
  if (data.kind === 'count') units.push('people')
  if (prior != null) {
    if (measure !== 'all') units.push('change')
    if (data.kind === 'count') units.push('growth')
  }
  return units
}

export function regionChoice({ query, data }: { query: URLSearchParams; data: RegionalSheet }): RegionSelection {
  const ages = availableAges(data)
  const measure = ages.find((m) => query.get('regional') === m) ?? 'children'
  const year = data.years.find((y) => query.get('areaYear') === String(y)) ?? data.years.at(-1)!
  const previous = data.years.filter((y) => y < year)
  const suggested = previous.findLast((y) => year - y >= 10) ?? previous[0]
  const prior = previous.find((y) => query.get('areaFrom') === String(y)) ?? suggested
  const units = availableUnits({ data, measure, prior })
  const unit = units.find((u) => query.get('regionalUnit') === u) ?? units[0]
  return { measure, year, prior, unit }
}

export function areaAt({
  values,
  data,
  measure,
}: {
  values?: number[] | null
  data: Pick<RegionalSheet, 'bands' | 'kind'>
  measure: RegionalMeasure
}): AreaSummary | undefined {
  if (!values) return
  const { bands, kind } = data
  const hasCount = kind === 'count'
  let recorded = 0
  let group = 0
  for (let i = 0; i < bands.length; i++) {
    const age = bands[i]
    const female = values[1 + bands.length + i]
    const sum = values[1 + i] + female
    recorded += sum
    if (measure === 'female') group += female
    else if (
      measure === 'all' ||
      (measure === 'children' && age < 15) ||
      (measure === 'preschool' && age < 5) ||
      (measure === 'youth' && age >= 15 && age < 25) ||
      (measure === 'working' && age >= 15 && age < 65) ||
      (measure === 'older' && age >= 65) ||
      (measure === 'oldest' && age >= 80)
    )
      group += sum
  }
  const percent = share({ count: group, total: recorded })
  if (percent == null) return
  if (!hasCount) return { recorded, sample: values[0], percent }
  return { recorded, total: values[0], count: measure === 'all' ? values[0] : group, percent }
}

export function localReading({
  data,
  area,
  settings,
}: {
  data: RegionalSheet
  area: RegionalArea
  settings: RegionSelection
}): LocalReading {
  const { year, prior, measure, unit } = settings
  const current = areaAt({ values: area.values[data.years.indexOf(year)], data, measure })
  const earlier =
    prior && prior < year ? areaAt({ values: area.values[data.years.indexOf(prior)], data, measure }) : undefined
  const asShare = unit === 'share' || unit === 'change'
  const difference =
    current && earlier
      ? asShare
        ? current.percent - earlier.percent
        : current.count != null && earlier.count && prior != null
          ? 100 * ((current.count / earlier.count) ** (1 / (year - prior)) - 1)
          : undefined
      : undefined
  const value = unit === 'share' ? current?.percent : unit === 'people' ? current?.count : difference
  return { area, current, earlier, value, difference }
}

export function ageScale({ measure, unit }: RegionSelection) {
  if (unit === 'people')
    return keyedScale({ breaks: [0, 1000, 10000, 100000, 1000000, 10000000, 100000000], unit: 'People' })
  if (unit === 'change')
    return keyedScale({ breaks: [-15, -4, -1, -0.15, 0, 0.15, 1, 4, 15], unit: 'Percentage points' })
  if (unit === 'growth') return keyedScale({ breaks: [-6, -2, -0.5, 0, 0.5, 2, 6], unit: '% per year' })
  const ranges = {
    children: [8, 13, 16, 19, 25, 34, 48],
    preschool: [1, 3.5, 4.5, 6, 9, 13, 20],
    youth: [4, 9, 11, 14, 17, 21, 28],
    working: [36, 50, 56, 61, 65, 71, 86],
    older: [0, 4, 8, 14, 20, 26, 40],
    oldest: [0, 1, 2, 4, 6, 8, 14],
    female: [36, 47, 49, 50, 51, 53, 64],
    all: [0, 100],
  }
  return keyedScale({ breaks: ranges[measure], unit: '% of local population' })
}
export function areaText({ value, unit, short = false }: { value?: number; unit: RegionalUnit; short?: boolean }) {
  return figure({
    value,
    decimals: unit === 'people' ? 0 : short ? 1 : 2,
    abbreviated: short && unit === 'people',
    signed: unit === 'change' || unit === 'growth',
    suffix: unit === 'people' ? '' : unit === 'change' ? ' pp' : '%',
  })
}

export function usBalance({ area, year, prior }: YearPair & { area: RegionalArea }) {
  if (!prior || !area.balance || prior >= year) return
  const result = { births: 0, deaths: 0, domestic: 0, international: 0, residual: 0 }
  for (let date = prior + 1; date <= year; date++) {
    const v = area.balance[date]
    if (!v || v.length !== 5) return
    result.births += v[0]
    result.deaths += v[1]
    result.domestic += v[2]
    result.international += v[3]
    result.residual += v[4]
  }
  return result
}

export function countyProfile({ id, state, data }: { id: string; state: string | null; data?: RegionalSheet }) {
  if (id !== 'USA' || !state || state === '11' || !/^\d{2}$/.test(state)) return
  const area = data?.areas.find((a) => a.id === state)
  return area && { path: 'US' + state, name: area.name }
}
