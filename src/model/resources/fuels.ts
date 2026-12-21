import type { Coordinate, FieldLayer } from '../earth/field.ts'
import { amount, total } from './format.ts'

export const fuelNames = { oil: 'Crude oil', gas: 'Natural gas', coal: 'Coal' }
export type Fuel = keyof typeof fuelNames
export const coalNames = {
  metallurgical: 'Metallurgical',
  anthracite: 'Anthracite',
  bituminous: 'Bituminous',
  subbituminous: 'Subbituminous',
  lignite: 'Lignite',
}
export type Coal = keyof typeof coalNames
export type Metric = 'production' | 'reserves' | 'shale' | Coal
export type ResourceView = { fuel: Fuel; measure: Metric; year: number }
type Observations = Record<string, (number | null)[]>
export type Hydrocarbons = {
  eia: Record<Fuel, Observations> & Record<Coal | 'coalRes', Record<string, number>>
  shale: Record<string, { date: string; report: string; gas: number; oil: number }>
  dallas: { area: string; operate: (number | null)[]; drill: (number | null)[] }[]
}
export type ReserveFile = {
  oil: Record<string, number>
  gas: Record<string, number>
  year: number
  license: string
  source: string
}
export const fuelSources = {
  international: 'https://www.eia.gov/opendata/bulk/INTL.zip',
  browser: 'https://www.eia.gov/international/data/world',
  shale: 'https://www.eia.gov/analysis/studies/worldshalegas/',
  registry: 'https://www.fossilfuelregistry.org/api',
  license: 'https://creativecommons.org/licenses/by-sa/4.0/',
  reserves: '/atlas/resources/reserves-2025.json',
  oil: 'https://publications.opec.org/asb/chapter/show/154/2827/2832',
  gas: 'https://publications.opec.org/asb/chapter/show/154/2872/2876',
  oilSands: 'https://www.eia.gov/international/content/analysis/countries_long/Canada/pdf/Canada_FY2024.pdf#page=7',
  bulletin: 'https://www.opec.org/assets/assetdb/asb-2025.pdf#page=24',
  drilling: 'https://www.dallasfed.org/research/surveys/des/2026/2601',
  prices: 'https://www.dallasfed.org/-/media/documents/research/surveys/des/documents/breakeven.xlsx',
  conventional: 'https://pubs.usgs.gov/fs/2012/3042/fs2012-3042.pdf',
  province: 'https://pubs.usgs.gov/dds/dds-069/dds-069-ff/',
  guyana: 'https://www.eia.gov/international/content/analysis/countries_long/Guyana/pdf/Guyana%202024%20CAB.pdf#page=6',
  heavy: 'https://pubs.usgs.gov/fs/2009/3028/pdf/FS09-3028.pdf',
  fields: 'https://factpages.sodir.no/en/field/TableView/',
  norway: 'https://www.sodir.no/en/whats-new/publications/reports/resource-accounts/resource-accounts-2025/appendices/',
  nlod: 'https://data.norge.no/nlod/en',
}
export const fuelYear = 2025
export const startYear = 1980
export const fuelIndustry = { oil: 'oil', gas: 'natural-gas', coal: 'coal' }
export const annualUnit = { oil: 'million bbl/day', gas: 'billion m³/yr', coal: 'Mt/yr' }
export const reserveUnit = { oil: 'bn bbl', gas: 'bn m³', coal: 'Mt' }
export const flowUnit = { oil: 'M bbl/d', gas: 'bn m³/yr', coal: 'Mt/yr' }
export const commodity = {
  oil: 'Crude oil including lease condensate',
  gas: 'Dry natural gas',
  coal: 'Coal of all grades',
}
export const reserveTotals = { oil: 1572.46, gas: 219610 }
export const seriesId = {
  oil: '57-1-TBPD',
  gas: '26-1-BCF',
  coal: '7-1-MT',
  coalRes: '7-6-MST',
  metallurgical: '130-1-MT',
  anthracite: '11-1-MT',
  bituminous: '12-1-MT',
  subbituminous: '119-1-MT',
  lignite: '14-1-MT',
}
export const fuelYears = Array.from({ length: fuelYear - startYear + 1 }, (_, i) => fuelYear - i)

export function metrics(fuel: Fuel): Partial<Record<Metric, string>> {
  const common = { production: 'Production', reserves: fuel === 'coal' ? 'Coal reserves' : 'Proved reserves' }
  return fuel === 'coal'
    ? { ...common, ...coalNames }
    : { ...common, shale: fuel === 'oil' ? 'Tight oil · historical' : 'Shale gas · historical' }
}
export function normalizeFuel({ fuel, measure, year }: ResourceView): ResourceView {
  return {
    fuel,
    measure: Object.hasOwn(metrics(fuel), measure) ? measure : 'production',
    year: fuelYears.includes(year) ? year : fuelYear,
  }
}

export function countryFuel({
  fuel,
  measure,
  year,
  data,
  stocks,
  id,
}: ResourceView & { data: Hydrocarbons; stocks?: ReserveFile | null; id: string }) {
  if (measure === 'production') return data.eia[fuel][id]?.[year - startYear] ?? undefined
  if (measure === 'reserves') return fuel === 'coal' ? data.eia.coalRes[id] : stocks?.[fuel][id]
  if (measure === 'shale') {
    const report = data.shale[id]
    if (!report || fuel === 'coal') return
    return fuel === 'gas' ? report.gas * 28.316846592 : report.oil
  }
  return fuel === 'coal' ? data.eia[measure][id] : undefined
}
export function showFuel(value?: number | null) {
  if (value == null) return '—'
  if (value > 0 && value < 0.001) return '<0.001'
  if (value > 0 && value < 1) return total(value)
  return value >= 1000 ? value.toLocaleString('en', { maximumFractionDigits: 0 }) : amount(value)
}

export type Assessment = {
  id: string
  name: string
  title: string
  region: string
  province: string
  inputProvince: string
  observed: string
  minimum: number
  chance: number
  page: string
  pin: number[]
  count: number
  oil: number[]
  gas: number[]
  associated: number[]
}
export type AssessmentBook = { areas: Assessment[]; cells: number[][] }
export const basinNames = { oil: 'Oil in oil fields', gas: 'Gas in gas fields', associated: 'Gas in oil fields' }
export type BasinMetric = keyof typeof basinNames
export function geology({ unit, measure }: { unit: Assessment; measure: BasinMetric }) {
  const values = unit[measure]
  if (!values.length) return
  const [low, median, high, mean] = values.map((v) => v / 1000)
  return { low, median, high, mean }
}
export function atLocation({ book, code, measure }: { book: AssessmentBook; code?: number; measure: BasinMetric }) {
  const stack = code != null ? book.cells[code] : undefined
  return (stack ?? []).map((idx) => book.areas[idx]).sort((a, b) => (b[measure][3] ?? -1) - (a[measure][3] ?? -1))
}
export function provinceLayer({ book, measure }: { book: AssessmentBook; measure: BasinMetric }): FieldLayer {
  const maxima = book.cells.map((_, code) => atLocation({ book, code, measure })[0]?.[measure]?.[3] / 1000)
  const scale = measure === 'oil' ? [0, 0.1, 0.5, 2, 5, 15, 50] : [0, 1, 5, 15, 50, 150, 650]
  const palette = ['#f6edd1', '#f0d195', '#d7a65a', '#ac773a', '#88432f', '#5b252b', '#2d1629']
  return {
    title: basinNames[measure],
    detail: 'USGS 2012 · Undiscovered, technically recoverable at assessment · Mean per geological unit',
    oceans: true,
    width: 4320,
    unit: measure === 'oil' ? 'bn bbl' : 'Tcf',
    url: measure === 'gas' ? '/atlas/resources/basins-gas.bin' : '/atlas/resources/basins.bin',
    format: showFuel,
    decode: (raw) => maxima[raw] ?? Number.NaN,
    stops: scale.map((n, i) => [n, palette[i]]),
    credit: [
      { label: 'USGS · 2012 assessment', href: fuelSources.conventional },
      { label: 'Tables & boundaries', href: fuelSources.province },
      { label: 'Grid key & estimates', href: '/atlas/resources/fuels/basins.json' },
    ],
    note: '5′ cells · 313 units in 171 selected provinces, including Arctic assessments. Overlaps show the largest mean.',
  }
}
export type FieldAccount = {
  id: string
  name: string
  operator: string
  sea: string
  type: string
  well: string
  discovery: number | null
  depth: number | null
  pin: number[] | null
  capital: number | null
  plan: number | null
  oil: number | null
  liquids: number | null
  accounts: (number | null)[][]
}
export const petroleumUnits = { oil: 'million Sm³', gas: 'billion Sm³' }
export type FieldFuel = keyof typeof petroleumUnits
export const fieldNames = { oil: 'Oil', gas: 'Gas' }
export function fieldBook({ field, year = 2025, fuel }: { field: FieldAccount; year?: number; fuel: FieldFuel }) {
  const row = field.accounts.find((r) => r[0] === year)
  const prior = field.accounts.find((r) => r[0] === year - 1)
  const recoverableIndex = fuel === 'oil' ? 4 : 6
  const flow = row?.[fuel === 'oil' ? 1 : 2]
  const previous = prior?.[recoverableIndex + 1]
  const recoverable = row?.[recoverableIndex]
  const remaining = row?.[recoverableIndex + 1]
  const water = row?.[3]
  const change = flow != null && remaining != null && previous != null ? remaining + flow - previous : undefined
  return { year, flow, previous, remaining, recoverable, water, change }
}
export function recovery(field: FieldAccount) {
  const { recoverable } = fieldBook({ field, fuel: 'oil' })
  if (
    field.type !== 'OIL' ||
    field.liquids !== 0 ||
    field.oil == null ||
    field.oil <= 0 ||
    recoverable == null ||
    recoverable > field.oil
  )
    return
  return recoverable / field.oil
}
export function fieldLink(id: string) {
  return 'https://factpages.sodir.no/en/field/PageView/All/' + id
}
export function fieldPin(field: FieldAccount) {
  return field.pin as Coordinate | null
}
