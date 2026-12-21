import { cellAt, clamp, missing, type Coordinate, type FieldLayer } from './field.ts'
import { quantity } from './observations.ts'

export const exposureBase = '/atlas/earth/exposure/'
export const floodStudy = 'https://www.nature.com/articles/s41467-022-30727-4'
export const floodSupplement =
  'https://static-content.springer.com/esm/art%3A10.1038%2Fs41467-022-30727-4/MediaObjects/41467_2022_30727_MOESM1_ESM.pdf'
export const fireStudy = 'https://essd.copernicus.org/articles/15/5227/2023/'
export const gfed = 'https://zenodo.org/records/7668424'
export const spei = 'https://spei.csic.es/database.html'
export const cpc = 'https://psl.noaa.gov/data/gridded/data.cpc.globaltemp.html'
export const droughtLicence = 'https://opendatacommons.org/licenses/odbl/1-0/'
export const droughtContents = 'https://opendatacommons.org/licenses/dbcl/1-0/'
export const fileGuide = '/atlas/earth/readme.txt'
export const hazards = {
  spei03: 'Seasonal drought',
  spei12: 'Long-term drought',
  tmin25: 'Daily low ≥ 25 °C',
  burn: 'Burned area',
  cropFire: 'Cropland fires',
  forestFire: 'Forest fires',
} as const
export type Hazard = keyof typeof hazards
export const riskKeys = Object.keys(hazards) as Hazard[]
export type ExposureMeasure = 'people' | 'land'
export type ExposureView = {
  risk: Hazard
  year: number
  cut: number
  metric: ExposureMeasure
  relative: boolean
  change: boolean
}
export type Footprint = {
  start: number
  end: number
  thresholds: number[]
  bases: Record<string, [number, number]>
  series: Record<string, [number[], number[]][]>
}
export type Burns = {
  start: number
  end: number
  columns: string[]
  bases: Record<string, number>
  series: Record<string, number[][]>
}
export type FloodRow = [page: number, row: number, name: string, population: number, exposed: number, share: number]
export type Floods = Record<string, FloodRow>
export const fireParts = ['All fires', 'Cropland', 'Forest¹', 'Deforestation', 'Peatland', 'Other fires']
export const frequency = (risk: Hazard) =>
  risk.startsWith('spei') ? { first: 1961, years: 30 } : { first: 1994, years: 16 }
export const cpcGap = ({ risk, year }: { risk: Hazard; year: number }) =>
  risk.startsWith('tm') && [1981, 1983, 1984, 1985, 1986, 1992].includes(year)
export const isDrought = (key: Hazard) => key.startsWith('spei')
export const isFire = (key: Hazard) => key === 'burn' || key === 'cropFire' || key === 'forestFire'
export const fireIndex = (key: Hazard) => (key === 'burn' ? 0 : key === 'cropFire' ? 1 : 2)
export function dataPeriod(key: Hazard) {
  if (isFire(key)) return { start: 2001, end: 2020, width: 1440, unit: 'km²', steps: [] }
  if (isDrought(key)) return { start: 1902, end: 2024, width: 720, unit: 'months', steps: [1, 3, 6, 9] }
  return { start: 1979, end: 2025, width: 720, unit: 'days', steps: [1, 7, 30, 90] }
}
export function normalizeExposure(view: ExposureView): ExposureView {
  const { risk, cut, year } = view
  const { start, end, steps } = dataPeriod(risk)
  return {
    ...view,
    year: Number.isInteger(year) && year > 0 ? clamp(year, start, end) : end,
    cut: steps.includes(cut) ? cut : isDrought(risk) ? 3 : 30,
    change: !isFire(risk) && view.change,
  }
}
export function exposureFromQuery(q: URLSearchParams) {
  const risk = riskKeys.find((k) => k === q.get('risk')) ?? 'spei03'
  return normalizeExposure({
    risk,
    year: Number(q.get('year')),
    cut: Number(q.get('cut')),
    metric: q.get('weight') === 'land' ? 'land' : 'people',
    relative: q.get('unit') !== 'absolute',
    change: q.get('compare') === 'periods',
  })
}
export function exposed({ book, id, view }: { book?: Footprint; id: string; view: ExposureView }) {
  const row = view.metric === 'people' ? 0 : 1
  const base = book?.bases[id]?.[row]
  const counts = book?.series[id]?.[view.year - book.start]?.[row]
  if (!base || !counts || !book) return
  const column = book.thresholds.indexOf(view.cut)
  const matched = counts[0]
  if (!matched || column < 0) return
  const value = counts[column + 1]
  if (value == null || value < 0 || value > matched || matched > base) return
  const share = (value * 100) / matched
  const coverage = (matched * 100) / base
  return { base, matched, value, share, coverage, ranked: coverage >= 90 }
}
export function viewFootprint(r?: ReturnType<typeof exposed>) {
  return r?.ranked ? r : undefined
}
export function floodReading(row?: FloodRow) {
  if (!row || row[3] <= 0) return
  return {
    total: row[3] * 1000,
    value: row[4] * 1000,
    share: row[5],
    link: floodSupplement + '#page=' + row[0],
    sourceLabel: row[2],
    number: row[1],
  }
}
export function fireReading({ book, id, view }: { book?: Burns; id: string; view: ExposureView }) {
  const group = fireIndex(view.risk)
  const entry = book?.series[id]?.[view.year - book.start]
  if (!entry || !book || !isFire(view.risk) || !book.bases[id]) return
  const value = entry[group]
  const denominator = book.series.WLD[view.year - book.start][group]
  return {
    value,
    share: denominator > 0 ? (100 * value) / denominator : undefined,
    base: book.bases[id],
    entry,
    denominator,
  }
}
export function exposureTile({ point, risk }: { point: Coordinate; risk: Hazard }) {
  const { width, start, end } = dataPeriod(risk)
  const { row, col, center } = cellAt({ point, width })
  const side = width / 12,
    key = Math.floor(row / side) * 12 + Math.floor(col / side)
  const offset = (row % side) * side + (col % side)
  return {
    url: exposureBase + risk + '/pin' + key + '.bin',
    center,
    offset,
    length: end - start + 1,
    stride: side * side,
    bytes: side * side * (end - start + 1) * 2,
  }
}
export function localHistory({
  tile,
  risk,
  buffer,
}: {
  tile: ReturnType<typeof exposureTile>
  risk: Hazard
  buffer?: ArrayBuffer
}) {
  if (!buffer || tile.bytes !== buffer.byteLength) return
  const values = new Uint16Array(buffer)
  return Array.from({ length: tile.length }, (_, i) => {
    const v = values[tile.offset + i * tile.stride]
    return v === missing ? undefined : isFire(risk) ? burned(v) : v
  })
}
export function occurrencePair({ risk, cut, points }: { risk: Hazard; cut: number; points: (number | undefined)[] }) {
  if (isFire(risk)) return
  const { first, years } = frequency(risk)
  const i = first - dataPeriod(risk).start
  const both = points.slice(i, i + years * 2)
  if (both.length !== years * 2 || both.some((v) => v == null)) return
  const count = (arr: typeof both) => arr.filter((v) => v != null && v >= cut).length
  const a = count(both.slice(0, years)),
    b = count(both.slice(years))
  return { a, b, delta: b - a }
}
export const burned = (n: number) => (n / 1000) ** 2
export const deltaYears = (n: number) => (n % 256) - Math.floor(n / 256)
export const plainSigned = (n: number) => (n > 0 ? '+' + n : String(n).replace('-', '−'))
export function threshold({ risk, cut }: ExposureView) {
  const { unit } = dataPeriod(risk)
  return '≥ ' + cut + ' ' + (cut === 1 ? unit.slice(0, -1) : unit)
}
export function areaFormat(n: number) {
  return n > 0 && n < 0.01 ? '<0.01' : quantity(n, 3)
}
const range = ['#fff9e9', '#f4e3b2', '#ebc37d', '#df9150', '#bf5d36', '#933422', '#51192c']
export function exposureLayer(view: ExposureView): FieldLayer {
  const { risk, year, cut, change } = view
  const { width, start, unit } = dataPeriod(risk)
  const fire = isFire(risk),
    drought = isDrought(risk),
    period = drought ? (risk === 'spei03' ? 3 : 12) : undefined
  const { first, years } = frequency(risk)
  const file = exposureBase + risk + '/'
  const legend = fire ? [0, 0.1, 1, 5, 20, 100, 500] : drought ? [0, 1, 2, 3, 5, 8, 12] : [0, 1, 7, 30, 90, 180, 366]
  const source = fire
    ? [
        { label: 'Chen et al. · GFED5', href: gfed },
        { label: 'Method', href: fireStudy },
      ]
    : drought
      ? [
          { label: 'CSIC · SPEIbase 2.11', href: spei },
          { label: 'ODbL 1.0', href: droughtLicence },
        ]
      : [{ label: 'NOAA PSL · CPC', href: cpc }]
  const detail = cpcGap({ risk, year })
    ? 'Missing days · No complete annual record'
    : fire
      ? 'Annual burned surface per 0.25° cell · km²'
      : drought
        ? 'Months of severe drought · ' + period + '-month SPEI ≤ −1.5 · 0.5°'
        : 'Days at or above the threshold · 0.5°'
  const startLabel = first + '–' + (first + years - 1),
    endLabel = first + years + '–' + (first + 2 * years - 1)
  const extent = years === 30 ? 15 : 8
  return {
    title: hazards[risk],
    detail: change
      ? 'Years with ' +
        threshold(view) +
        (period ? ' at SPEI-' + period + ' ≤ −1.5' : ' at or above the threshold') +
        ' · ' +
        endLabel +
        ' minus ' +
        startLabel +
        ' · 0.5°'
      : detail + ' · ' + year,
    width,
    url: file + (change ? 'frequency' + cut : 'y' + (year - start)) + '.bin',
    unit: change ? 'years' : unit,
    decode: change ? deltaYears : fire ? burned : undefined,
    format: change ? plainSigned : fire ? areaFormat : undefined,
    stops: change
      ? [
          [-extent, '#135974'],
          [-4, '#67acb7'],
          [-1, '#c7e4dd'],
          [0, '#f8f6ea'],
          [1, '#f1d2a4'],
          [4, '#cc7545'],
          [extent, '#842429'],
        ]
      : legend.map((v, i) => [v, range[i]]),
    credit: [...source, { label: 'Data guide', href: fileGuide }],
    note: fire ? 'Sum of monthly area · CC BY 4.0' : drought ? 'Based on CRU TS 4.09' : '06–06 UTC · Complete years',
  }
}
export function monthsAtPin({
  tile,
  buffer,
  index,
}: {
  tile: ReturnType<typeof exposureTile>
  buffer?: ArrayBuffer
  index: number
}) {
  if (!buffer || tile.bytes !== buffer.byteLength || index < 0 || index >= tile.length) return
  const mask = new Uint16Array(buffer)[index * tile.stride + tile.offset]
  if (mask === missing || mask > 4095) return
  return Array.from({ length: 12 }, (_, i) => Boolean(mask & (1 << i)))
}

export function pinTable({
  points,
  risk,
  tile,
  calendar,
}: {
  points: (number | undefined)[]
  risk: Hazard
  tile: ReturnType<typeof exposureTile>
  calendar?: ArrayBuffer
}) {
  const { start, unit } = dataPeriod(risk)
  const source = isFire(risk) ? gfed : isDrought(risk) ? spei : cpc
  const license = isFire(risk) ? 'CC BY 4.0' : isDrought(risk) ? 'ODbL 1.0 / DbCL 1.0' : 'NOAA PSL'
  const extra = isDrought(risk) && calendar
  const months = extra ? 'jan,feb,mar,apr,may,jun,jul,aug,sep,oct,nov,dec,' : ''
  const header = 'year,longitude,latitude,layer,unit,value,' + months + 'source,terms'
  const values = points.map((n, index) => {
    const hits = extra
      ? (monthsAtPin({ tile, buffer: calendar, index })?.map((v) => Number(v)) ?? new Array(12).fill(''))
      : []
    return [
      index + start,
      ...tile.center,
      risk,
      unit,
      n == null ? '' : isFire(risk) ? n.toFixed(6) : n,
      ...hits,
      source,
      license,
    ].join(',')
  })
  return [header, ...values].join('\r\n') + '\r\n'
}
