import { keyPosition, type Coordinate, type FieldLayer } from './field.ts'
import { basinSource } from './water.ts'

export const storageRoot = '/atlas/earth/storage/'
export const reservoirRoot = storageRoot + 'reservoirs/'
export const storageCredit = {
  grs: 'https://doi.org/10.5281/zenodo.7855477',
  grsPaper: 'https://www.nature.com/articles/s41467-023-38843-5',
  gdw: 'https://doi.org/10.6084/m9.figshare.25988293',
  guide: 'https://ndownloader.figshare.com/files/47913739',
  wells: 'https://www.nature.com/articles/s41586-023-06879-8',
  figures:
    'https://static-content.springer.com/esm/art%3A10.1038%2Fs41586-023-06879-8/MediaObjects/41586_2023_6879_MOESM3_ESM.zip',
  tables: 'https://doi.org/10.5281/zenodo.10003697',
  csr: 'https://www2.csr.utexas.edu/grace/RL0603_mascons.html',
  mass: 'https://doi.org/10.15781/cgq9-nh24',
  methods: 'https://doi.org/10.1002/2016JB013007',
}
export type StorageProfile = { area: number; land: number; mm: number[] }
export type Period = [string, string, string]
export type WaterMass = { periods: Period[]; basins: Record<number, StorageProfile> }
export type Datum = { stamp: string; value?: number; interpolated?: boolean; initial?: boolean }
export const comparisonModes = { season: 'Same month · 2004–09', mean: 'All months · 2004–09' }
export type WaterMode = keyof typeof comparisonModes
export const units = { mm: 'Depth equivalent · mm', volume: 'Volume · km³' }
export type WaterUnit = keyof typeof units
export type WaterReference = { mode: WaterMode; unit: WaterUnit }
export type Scale = FieldLayer['stops']
const warmCool = ['#7b321c', '#b4683c', '#e4bc90', '#fcf8ed', '#abcfcb', '#4b8b99', '#183f65']
export const massScale: Scale = [-500, -200, -60, 0, 60, 200, 500].map((x, i) => [x, warmCool[i]])
export const volumeScale: Scale = [-500, -100, -20, 0, 20, 100, 500].map((x, i) => [x, warmCool[i]])
export const depthScale: Scale = [-1, -0.5, -0.1, 0, 0.1, 0.5, 1].map((x, i) => [x, warmCool[6 - i]])
export const fillScale: Scale = [
  [0, '#7b321c'],
  [20, '#d39b6d'],
  [40, '#f3e5c4'],
  [60, '#a4cdc0'],
  [80, '#3f868d'],
  [100, '#173e64'],
]
export const capacityScale: Scale = [
  [0, '#e1edde'],
  [0.01, '#c7dec7'],
  [0.1, '#93bfb4'],
  [1, '#508f8c'],
  [10, '#205b6c'],
  [100, '#122e4b'],
]
export const waterMonth = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const displayMonth = (stamp: string, withDay = false) =>
  (withDay ? Number(stamp.slice(8)) + ' ' : '') + waterMonth[Number(stamp.slice(5, 7)) - 1] + ' ' + stamp.slice(0, 4)
export function signed(value: number, digits = 1) {
  const rounded = Number(value.toFixed(digits))
  return (
    (rounded > 0 ? '+' : rounded < 0 ? '−' : '') +
    Math.abs(rounded).toLocaleString('en', { maximumFractionDigits: digits })
  )
}
export function monthMean({ periods, mm }: { periods: Period[]; mm: number[] }) {
  const groups = Array.from({ length: 12 }, () => ({ sum: 0, count: 0 }))
  periods.forEach(([stamp], i) => {
    if (stamp >= '2004' && stamp < '2010') {
      const item = groups[Number(stamp.slice(5, 7)) - 1]
      item.sum += mm[i]
      item.count++
    }
  })
  return groups.map((item) => (item.count ? item.sum / item.count : undefined))
}
export function massHistory({
  record,
  periods,
  reference,
}: {
  record: StorageProfile
  periods: Period[]
  reference: WaterReference
}): Datum[] {
  const season = monthMean({ periods, mm: record.mm })
  return periods.map(([stamp], i) => {
    const base = reference.mode === 'season' ? season[Number(stamp.slice(5, 7)) - 1] : 0
    return {
      stamp,
      value: base == null ? undefined : (record.mm[i] - base) * (reference.unit === 'volume' ? record.land / 1e6 : 1),
    }
  })
}
export function storageLayer({
  mode,
  unit,
  values,
  stamp,
}: {
  mode: WaterMode
  unit: WaterUnit
  values: Record<number, number>
  stamp: string
}): FieldLayer {
  const changes = unit === 'volume'
  return {
    title: 'Water stored on land',
    detail:
      'Window centred on ' +
      displayMonth(stamp, true) +
      ' · Difference from ' +
      (mode === 'season' ? waterMonth[Number(stamp.slice(5, 7)) - 1] + ' in 2004–09' : 'the 2004–09 mean') +
      ' · Basin estimates',
    width: 4320,
    url: storageRoot + 'basins.bin',
    stops: changes ? volumeScale : massScale,
    unit: changes ? 'km³' : 'mm',
    format: (value) => signed(value),
    decode: (key) => values[key] ?? Number.NaN,
    credit: [
      { label: 'CSR · GRACE & GRACE-FO RL06.3', href: storageCredit.csr },
      { label: 'FAO basins', href: basinSource },
    ],
    note: 'Groundwater, soils, surface water, snow and ice combined.',
  }
}
export const responseColor = ({ value, stops }: { value?: number; stops: Scale }) => {
  if (value == null || !Number.isFinite(value)) return '#deded8'
  const phase = keyPosition({ value, stops }) * (stops.length - 1)
  const lo = Math.floor(phase),
    hi = Math.ceil(phase)
  const left = parseInt(stops[lo][1].slice(1), 16),
    right = parseInt(stops[hi][1].slice(1), 16)
  const rgb = [16, 8, 0].map((shift) =>
    Math.round(((left >> shift) & 255) * (1 - phase + lo) + ((right >> shift) & 255) * (phase - lo)),
  )
  return 'rgb(' + rgb.join(',') + ')'
}
export type Site = { idx: number; iso: string[]; point: Coordinate }
export type Reservoir = Site & {
  name?: string
  dam?: string
  gid: number
  river?: string
  use?: string
  year: number | null
  register: number | null
  reference: number
  lake?: string
}
export type ReservoirIndex = Record<string, Omit<Reservoir, 'idx'>>
export type Aquifer = Site & {
  name: string
  parent?: string
  area: number
  n: number
  deep: number
  fast: number
  rate: number
  earlier?: number
  aridity: number
  crop: number
}
export const formatSite = (site: Reservoir | Aquifer) => site.name || ('dam' in site && site.dam) || 'GRanD ' + site.idx
export const maxReservoirId = 7320,
  blockWidth = 48
export const stampAt = (m: number) => 1999 + Math.floor(m / 12) + '-' + String(1 + (m % 12)).padStart(2, '0')
export const reservoirDates = Array.from({ length: 240 }, (_, m) => stampAt(m))
export type Fill = { pct: number; interpolated: boolean; initial: boolean }
export function fill(raw?: number): Fill | undefined {
  if (raw == null || raw < 0 || raw >= 40004 || !Number.isInteger(raw)) return
  const flags = Math.floor(raw / 10001)
  return { pct: (raw % 10001) / 100, interpolated: Boolean(flags & 1), initial: Boolean(flags & 2) }
}
export function reservoirMonth({ data, site, month }: { data?: Uint16Array; site: number; month: number }) {
  return fill(data?.[(month % 12) * (maxReservoirId + 1) + site])
}
export type History = Datum & { volume?: number; area?: number }
export function reservoirHistory({ data, site }: { data: Float32Array; site: number }): History[] {
  return reservoirDates.map((stamp, i) => {
    const k = ((site % blockWidth) * 240 + i) * 3
    const record = fill(data[k])
    return record
      ? {
          stamp,
          value: record.pct,
          interpolated: record.interpolated,
          initial: record.initial,
          volume: data[k + 1],
          area: data[k + 2],
        }
      : { stamp }
  })
}
export const reservoirMeasures = { fill: 'Fill · %', content: 'Water stored · km³', reference: 'Study capacity · km³' }
export type ReservoirMeasure = keyof typeof reservoirMeasures
export function coverage(rows: Datum[]) {
  const used = rows.filter((r) => r.value != null)
  return {
    available: used.length,
    interpolated: used.filter((r) => r.interpolated).length,
    initial: used.filter((r) => r.initial).length,
  }
}
export const aquiferMeasures = {
  rate: 'Depth trend · 2000–22',
  earlier: 'Depth trend · 1980–2000',
  acceleration: 'Difference in trends',
}
export type WellMode = keyof typeof aquiferMeasures
export function depth({ record, mode }: { record: Aquifer; mode: WellMode }) {
  return mode === 'acceleration' ? (record.earlier == null ? undefined : record.rate - record.earlier) : record[mode]
}
export function medianValue(data: number[]) {
  const rows = data.slice().sort((a, b) => a - b)
  const n = rows.length
  return n ? (rows[Math.floor(n / 2)] + rows[Math.floor((n - 1) / 2)]) / 2 : undefined
}
export function calendarPeers({ data, index }: { data: Datum[]; index: number }) {
  const active = data[index]
  const peers = data
    .filter((d) => d.stamp.slice(5, 7) === active.stamp.slice(5, 7) && d.value != null && !d.initial)
    .sort((a, b) => a.value! - b.value!)
  return { peers, median: medianValue(peers.map((d) => d.value!)) }
}
export function nameKey(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}
export function selectedSite<T extends Site>({
  sites,
  id,
  index,
  wanted,
}: {
  sites: T[]
  id: string
  index?: number
  wanted: (s: T) => number
}) {
  const selected = sites.find((s) => s.idx === index && s.iso.includes(id))
  if (selected) return selected
  let pick: T | undefined
  for (const s of sites) if (s.iso.includes(id) && (!pick || wanted(s) > wanted(pick))) pick = s
  return pick
}

export function csvLink(lines: (number | string | undefined)[][]) {
  const cell = (value: number | string | undefined) =>
    typeof value === 'number' ? value.toString() : '"' + (value ?? '').replaceAll('"', '""') + '"'
  return (
    'data:text/csv;charset=utf-8,' +
    encodeURIComponent(lines.map((line) => line.map(cell).join(',')).join('\r\n') + '\r\n')
  )
}
