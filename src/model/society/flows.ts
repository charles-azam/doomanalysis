import { figure, keyedScale, share } from './figures.ts'
import { yearIn } from './population.ts'
import { dst, scb } from './registers.ts'
import { bounded, overview } from '../atlas-view.ts'

// Frame nearby pairs in the European atlas window. The map projects both
// endpoints before fitting them, so the geodesic remains aligned at high latitudes.
type Point = [number, number]
export function pairCamera({
  from,
  to,
  project,
}: {
  from?: Point
  to?: Point
  project: (point: Point) => Point | null
}) {
  const near = ([lon, lat]: Point) => lon >= -25 && lon <= 45 && lat >= 34 && lat <= 72
  if (!from || !to || !near(from) || !near(to)) return overview
  const a = project(from),
    b = project(to)
  if (!a || !b) return overview
  const k = Math.min(8, 460 / Math.max(1, Math.abs(a[0] - b[0])), 210 / Math.max(1, Math.abs(a[1] - b[1])))
  if (k <= 1) return overview
  return bounded({ k, x: 416 - (k * (a[0] + b[0])) / 2, y: 190 - (k * (a[1] + b[1])) / 2 })
}

export type FlowCell = [number, string?] | null | undefined
export type FlowSeries = FlowCell[]
export type FlowDirection = 'arrivals' | 'departures'
export type Report = Record<string, FlowSeries>
export type FlowRecord = { arrivals: Report; departures: Report }
export type FlowPublication = { years: number[]; places: Record<string, FlowRecord> }
export type FlowSource = 'eurostat' | 'register'
export type FlowBook = Record<FlowSource, FlowPublication> & { names: Record<string, string> }
export type Reporter = 'local' | 'partner'
export type FlowUnit = 'people' | 'share'
export type Side = { reporter: string; direction: FlowDirection; values?: FlowSeries; totals?: FlowSeries }
export type FlowPair = {
  id: string
  name: string
  arrivals: Side
  departures: Side
  outward: Side
  inward: Side
}
export const columns = ['arrivals', 'inward', 'departures', 'outward'] as const
export type PairColumn = (typeof columns)[number]
export const totals = ['total', 'eu', 'outside', 'unknown']
export const terms = 'https://ec.europa.eu/eurostat/help/copyright-notice'
export const movementMethod = 'https://ec.europa.eu/eurostat/cache/metadata/en/migr_immi_esms.htm'
export const danishPopulation =
  'https://www.dst.dk/en/Statistik/dokumentation/documentationofstatistics/the-population/statistical-presentation'
export const swedishPopulation =
  'https://www.scb.se/en/finding-statistics/statistics-by-subject-area/population-and-living-conditions/population-composition-and-development/population-statistics/'
export const releases = { eurostat: 'Eurostat', register: 'National registers' }
export function flowFile({
  source,
  side,
  year,
  flags,
}: {
  source: FlowSource
  side: Side
  year: number
  flags?: string
}) {
  const incoming = side.direction === 'arrivals'
  if (source === 'register')
    return side.reporter === 'SWE' ? scb(year === 2025 ? 6656 : 6039) : dst(incoming ? 'VAN1AAR' : 'VAN2AAR')
  const table = flags?.includes('t')
    ? incoming
      ? 'migr_imm8'
      : 'migr_emi2'
    : incoming
      ? 'migr_imm5prv'
      : 'migr_emi3nxt'
  return 'https://ec.europa.eu/eurostat/databrowser/view/' + table + '/default/table?lang=en'
}

export function flowFlags(flags?: string) {
  if (!flags) return ''
  const meanings: Record<string, string> = {
    e: 'estimated',
    p: 'provisional',
    b: 'break in series',
    t: 'separate all-ages table',
    r: 'disclosure protection',
  }
  return Array.from(flags, (k) => meanings[k]).join(', ')
}

export function flowBreaks({ years, values, totals }: { years: number[]; values?: FlowSeries; totals?: FlowSeries }) {
  return years.filter((_, i) => values?.[i]?.[1]?.includes('b') || totals?.[i]?.[1]?.includes('b'))
}

// Each reporting side measures a different population. Once the reader has
// seen a series, keep its reporter when navigating to a year with no report.
export function flowDate({ year, by, world }: { year: number; by: Reporter; world: boolean }) {
  return { movesYear: year, reportBy: world ? null : by }
}

export function localSide({
  data,
  id,
  direction,
  partner = 'total',
}: {
  data: FlowPublication
  id: string
  direction: FlowDirection
  partner?: string
}): Side {
  const report = data.places[id]?.[direction]
  return { reporter: id, direction, values: report?.[partner], totals: report?.total }
}

export function flowPair({
  data,
  id,
  partner,
  name,
}: {
  data: FlowPublication
  id: string
  partner: string
  name: string
}): FlowPair {
  return {
    id: partner,
    name,
    arrivals: localSide({ data, id, direction: 'arrivals', partner }),
    departures: localSide({ data, id, direction: 'departures', partner }),
    inward: localSide({ data, id: partner, direction: 'departures', partner: id }),
    outward: localSide({ data, id: partner, direction: 'arrivals', partner: id }),
  }
}

export function flowPartners({ data, id, names }: { data: FlowPublication; id: string; names: Map<string, string> }) {
  const own = data.places[id]
  const keys = new Set([
    ...Object.keys(own?.arrivals ?? {}),
    ...Object.keys(own?.departures ?? {}),
    ...Object.keys(data.places),
  ])
  return Array.from(keys)
    .filter((k) => k !== id && !totals.includes(k))
    .map((key) => flowPair({ data, id, partner: key, name: names.get(key) ?? key }))
    .filter((pair) => columns.some((k) => pair[k].values))
}

export function annualSettings({
  book,
  id,
  query,
  names,
}: {
  book: FlowBook
  id: string
  query: URLSearchParams
  names: Map<string, string>
}) {
  const register = !!book.register.places[id]
  const source: FlowSource =
    register && query.get('movesScope') !== 'totals' && query.get('movesSource') !== 'eurostat'
      ? 'register'
      : 'eurostat'
  const data = book[source]
  const world = query.get('movesScope') === 'totals' && source === 'eurostat'
  const year = yearIn({ requested: query.get('movesYear'), available: data.years })
  const index = data.years.indexOf(year)
  const direction: FlowDirection = query.get('moves') === 'departures' ? 'departures' : 'arrivals'
  const rows = flowPartners({ data, id, names })
  const request = query.get('partner') ?? ''
  const partner = !world && request !== id && (names.has(request) || rows.some((r) => r.id === request)) ? request : ''
  const selected = partner
    ? (rows.find((r) => r.id === partner) ?? flowPair({ data, id, partner, name: names.get(partner) ?? partner }))
    : undefined
  const local = rows.some((row) => row[direction].values?.[index] != null)
  const other = direction === 'arrivals' ? 'inward' : 'outward'
  const requested = query.get('reportBy')
  const counterpart = rows.some((row) => row[other].values?.[index] != null)
  // On first load only, offer the partner series if the local map would be empty.
  // Both year controls save this choice explicitly via flowDate.
  const by: Reporter = world
    ? 'local'
    : requested === 'partner' || (requested !== 'local' && !local && counterpart)
      ? 'partner'
      : 'local'
  const key: PairColumn = by === 'local' ? direction : other
  const unit: FlowUnit = !world && query.get('movesUnit') === 'share' ? 'share' : 'people'
  return {
    register,
    source,
    data,
    world,
    year,
    index,
    direction,
    rows,
    partner,
    selected,
    by,
    key,
    local,
    counterpart,
    unit,
  }
}

export function valueOf({ side, index, unit = 'people' }: { side?: Side; index: number; unit?: FlowUnit }) {
  const count = side?.values?.[index]?.[0]
  return unit === 'share' ? share({ count, total: side?.totals?.[index]?.[0] }) : count
}

export function flowHistory({ side, years, unit }: { side: Side; years: number[]; unit: FlowUnit }) {
  return {
    values: years.map((_, index) => valueOf({ side, index, unit })),
    breaks: flowBreaks({ years, values: side.values, totals: unit === 'share' ? side.totals : undefined }),
  }
}
export function flowText({
  value,
  unit = 'people',
  full = false,
}: {
  value?: number | null
  unit?: FlowUnit
  full?: boolean
}) {
  return figure({ value, abbreviated: !full, decimals: unit === 'share' ? 2 : 0, suffix: unit === 'share' ? '%' : '' })
}
export function movementScale({ unit, world }: { unit: FlowUnit; world: boolean }) {
  if (unit === 'share') return keyedScale({ breaks: [0, 0.1, 1, 5, 20, 50, 100], unit: '% of reporter’s total' })
  return keyedScale({
    breaks: world ? [0, 10000, 50000, 100000, 500000, 3000000] : [0, 10, 100, 1000, 10000, 100000, 1500000],
    unit: 'moves',
  })
}
export function splitCoverage({ report, index }: { report?: Report; index: number }) {
  const total = report?.total?.[index]?.[0]
  const values = Object.entries(report ?? {}).flatMap(([key, data]) =>
    totals.includes(key) || data[index] == null ? [] : [data[index]![0]],
  )
  const count = values.length ? values.reduce((n, value) => n + value, 0) : undefined
  const parts = ['eu', 'outside', 'unknown'].map((k) => report?.[k]?.[index]?.[0])
  const gap =
    total != null && parts.every((k): k is number => k != null) ? total - parts.reduce((a, b) => a + b, 0) : undefined
  return { total, count, partners: values.length, share: share({ count, total }), gap }
}
