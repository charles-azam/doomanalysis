import type { MagnitudeScale } from '../map-scale.ts'
import { keyPosition } from './field.ts'
import {
  datasetFile,
  quantity,
  type Snapshot,
  type SeriesBook,
  type RecordValue,
  type Edition,
} from './observations.ts'
export type Indicator = {
  name: string
  code?: string
  unit: string
  ticks: number[]
  note?: string
  factor?: number
  denominator?: string
}
export type Indicators = Record<string, Indicator>
export type ReportingAreas = Record<string, { name: string; reporter: string; members: string[] } | undefined>
export function reportingPlaces<T extends { id: string; name: string }>({
  countries,
  groups,
}: {
  countries: T[]
  groups?: ReportingAreas
}) {
  // A combined inventory belongs on each constituent shape. Count it once
  // in the ranking and retain the actual country for other pages.
  return countries.map((place) => {
    const group = groups?.[place.id]
    return {
      ...place,
      name: group?.name ?? place.name,
      reporter: group?.reporter ?? place.id,
      searchTerms: group ? [group.name, ...group.members].join(' ') : place.name + ' ' + place.id,
    }
  })
}
export function measure({
  value,
  baseline,
  metric,
}: {
  value?: RecordValue
  baseline?: RecordValue
  metric: Indicator
}) {
  if (!value) return
  if (metric.denominator && (!baseline || baseline[0] <= 0)) return
  const denominator = metric.denominator ? baseline![0] : 1
  return (value[0] / denominator) * (metric.factor ?? 1)
}
export function annual({ data, id, key, metric }: { data?: Snapshot; id: string; key: string; metric: Indicator }) {
  const row = data?.[id]
  return measure({
    value: row?.[metric.code ?? key],
    baseline: metric.denominator ? row?.[metric.denominator] : undefined,
    metric,
  })
}
export function longitudinal({
  data,
  year,
  key,
  metric,
}: {
  data?: SeriesBook
  year: number
  key: string
  metric: Indicator
}) {
  return measure({
    value: data?.[metric.code ?? key]?.[year],
    baseline: metric.denominator ? data?.[metric.denominator]?.[year] : undefined,
    metric,
  })
}

export function comparisonCountry({
  requested,
  id,
  countries,
  book,
  edition,
}: {
  requested: string | null
  id: string
  countries: { id: string; name: string }[]
  book: string
  edition: Pick<Edition, 'original'>
}) {
  if (!requested || requested === id) return
  const place = countries.find((c) => c.id === requested)
  if (!place) return
  const url = Object.hasOwn(edition.original, place.id) ? datasetFile(book, place.id) : undefined
  return { id: place.id, name: place.name, url }
}

// Keep a calendar slot for each year. Inventory surveys remain isolated dots,
// and a missing denominator in one country leaves only that country's gap.
export function historyPoints({
  data,
  years,
  key,
  metric,
}: {
  data?: SeriesBook
  years: number[]
  key: string
  metric: Indicator
}) {
  const start = Math.min(...years)
  const points = Array<number | undefined>(Math.max(...years) - start + 1).fill(undefined)
  for (const year of years) points[year - start] = longitudinal({ data, year, key, metric })
  return { start, points, observed: points.some((value) => value != null) }
}
const light = [230, 238, 205],
  deep = [22, 41, 77]
const palette = [light, [168, 213, 181], [75, 174, 157], [39, 129, 148], [42, 78, 124], deep]
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 })
export function countryScale({ ticks, unit }: Indicator): MagnitudeScale {
  const steps: [number, string][] = ticks.map((value) => [value, ''])
  const position = (value: number) => keyPosition({ value, stops: steps })
  const tones =
    ticks[0] < 0 && ticks.at(-1) === -ticks[0]
      ? [
          [117, 43, 29],
          [188, 97, 54],
          [231, 180, 118],
          [248, 244, 228],
          [176, 208, 167],
          [73, 143, 124],
          [14, 78, 79],
        ]
      : palette
  const shade = (value?: number) => {
    if (value == null) return '#e5e5e2'
    const f = position(value) * (tones.length - 1)
    const l = Math.floor(f),
      r = Math.ceil(f)
    return 'rgb(' + tones[l].map((v, i) => Math.round(v + (f - l) * (tones[r][i] - v))).join(',') + ')'
  }
  return {
    unit,
    position,
    shade,
    ticks: ticks.map((v) => ({
      value: v,
      at: position(v),
      label: Math.abs(v) <= 9999 ? String(v).replace('-', '−') : compact.format(v),
    })),
    gradient: 'linear-gradient(to right,' + tones.map((v) => 'rgb(' + v.join(',') + ')').join(',') + ')',
  }
}
export function ratioExpression({
  row,
  metric,
  code,
  edition,
}: {
  row: Snapshot[string]
  metric: Indicator
  code: string
  edition: Pick<Edition, 'variables'>
}) {
  const base = metric.denominator
  if (!base || !row[code] || !row[base] || row[base][0] <= 0) return
  const term = (k: string) => {
    const unit = edition.variables[k][1]
    const amount = row[k][0]
    return unit === '1000 ha' ? quantity(amount / 1000, 6) + ' Mha' : quantity(amount, 6) + ' ' + unit
  }
  return term(code) + ' ÷ ' + term(base) + ((metric.factor ?? 1) === 1 ? '' : ' × ' + metric.factor)
}
export function labelFor({ value, unit }: { value?: number; unit: string }) {
  return value == null ? '—' : quantity(value, 4) + (unit === '%' ? '%' : ' ' + unit)
}
