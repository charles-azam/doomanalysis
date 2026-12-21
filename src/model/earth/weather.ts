import { type Coordinate, cellAt, type FieldLayer } from './field.ts'
const source = 'https://crudata.uea.ac.uk/cru/data/hrg/cru_ts_4.10/'
export const cruURL = source + 'crucy.2606161920.v4.10/countries/'
export const odbl = { label: 'ODbL 1.0', href: 'https://opendatacommons.org/licenses/odbl/1-0/' }
export const cru = { label: 'UEA · CRU TS 4.10', href: source }
export const article = { label: 'Harris et al. (2020)', href: 'https://doi.org/10.1038/s41597-020-0453-3' }
export const relief: FieldLayer = {
  title: 'Elevation & depth',
  detail: '2022 · Mean surface elevation in metres · 5′ cells',
  url: '/atlas/earth/elevation.bin',
  width: 4320,
  unit: 'm',
  decode: (n) => n - 12000,
  stops: [
    [-6000, '#1d3550'],
    [-3000, '#447a9f'],
    [-200, '#9cc7d5'],
    [0, '#e5e9d8'],
    [200, '#b4c29c'],
    [1000, '#d7c693'],
    [2000, '#b38459'],
    [4000, '#715144'],
    [6000, '#efe6db'],
  ],
  credit: [
    { label: 'NOAA · ETOPO 2022', href: 'https://www.ncei.noaa.gov/products/etopo-global-relief-model' },
    {
      label: 'Source grid · 1′',
      href: 'https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif',
    },
  ],
  note: '5 × 5 mean · Negative values below sea level.',
  terrain: true,
  oceans: true,
}
export const regional = {
  pre: 'Annual precipitation',
  tmp: 'Mean temperature',
  tmx: 'Hottest month',
  wet: 'Wet days',
  frs: 'Frost days',
  vap: 'Vapour pressure',
  pet: 'Evaporative demand',
  balance: 'Climatic water balance',
}
export const variables = { ...regional, elevation: 'Elevation & depth' }
export type ClimateKey = keyof typeof variables
export const periods = {
  '91': '1991–2020',
  '61': '1961–1990',
  '25': '2025',
  d91: 'Change from 1961–90',
  d25: '2025 anomaly',
}
export type Era = keyof typeof periods
export type Nation = { file: string; pre: number[]; tmp: number[] }
export type Nations = Record<string, Nation>
export const zoneSource = (row: Nation, key: 'pre' | 'tmp') =>
  cruURL + key + '/crucy.v4.10.1901.2025.' + row.file + '.' + key + '.per'
export function average({ data, from, to }: { data: (number | null | undefined)[]; from: number; to: number }) {
  const subset = data.slice(from, to)
  if (subset.length !== to - from || subset.some((v) => v == null)) return
  return (subset as number[]).reduce((a, b) => a + b, 0) / subset.length
}
export function annualChange(data: (number | null | undefined)[]) {
  const old = average({ data, from: data.length - 65, to: data.length - 35 })
  const recent = average({ data, from: data.length - 35, to: data.length - 5 })
  return old === undefined || recent === undefined ? undefined : recent - old
}
export function climateTile(point: Coordinate) {
  const { col, row } = cellAt({ point, width: 720 })
  return {
    url: '/atlas/earth/points/' + Math.floor(row / 60) + '-' + Math.floor(col / 60) + '.bin',
    index: (row % 60) * 60 + (col % 60),
  }
}
const keys = ['tmp', 'pre', 'tmx', 'pet', 'vap', 'wet', 'frs'] as const
const historyStart = 3 * keys.length * 12
export const tileBytes = (historyStart + 4 * 65) * 3600 * 2
export function weatherPoint({ data, index }: { data: ArrayBuffer; index: number }) {
  const values = new Uint16Array(data)
  function read(position: number, scale = 1, offset = 0) {
    const value = values[index + position * 3600]
    return value === 65535 ? undefined : (value - offset) / scale
  }
  const each = (start: number, n: number, scale = 1, offset = 0) =>
    Array.from({ length: n }, (_, i) => read(start + i, scale, offset))
  return {
    monthly(key: (typeof keys)[number], era: Era) {
      const year = era === '61' ? 0 : era.endsWith('25') ? 2 : 1
      const start = (year * keys.length + keys.indexOf(key)) * 12
      return each(start, 12, 10, key === 'tmp' || key === 'tmx' ? 1000 : 0)
    },
    history(key: 'tmp' | 'pre') {
      return key === 'tmp' ? each(historyStart, 65, 10, 10000) : each(historyStart + 65, 65)
    },
    stations(key: 'tmp' | 'pre') {
      return each(historyStart + (key === 'tmp' ? 130 : 195), 65)
    },
  }
}
export type WeatherPoint = ReturnType<typeof weatherPoint>
export const fieldUnit = {
  pre: 'mm',
  tmp: '°C',
  tmx: '°C',
  wet: 'days',
  frs: 'days',
  pet: 'mm',
  vap: 'hPa',
  balance: 'mm',
}
const details = {
  pre: 'Rain and snow, water equivalent',
  tmp: 'Daily mean',
  tmx: 'Mean daily high in each year’s warmest month',
  wet: 'Days with precipitation',
  frs: 'Frost frequency',
  pet: 'Annual potential evapotranspiration',
  vap: 'Mean water vapour pressure',
  balance: 'Annual precipitation less potential evapotranspiration',
}
const green = ['#fcf7e9', '#e4e6b9', '#b2cf9a', '#7fbc9a', '#429c93', '#21767c', '#124969', '#10283e']
const water = ['#d9b477', '#edd5a1', '#f6ebc9', '#adcfbc', '#57aba8', '#217e91', '#2d5985', '#1b2b51']
const temp = ['#183852', '#4688ac', '#a1c9da', '#eef0da', '#f7dda4', '#e7ae6a', '#c45c34', '#872627']
const diverge = ['#883e20', '#c57b43', '#ebc796', '#f5f2e7', '#a1d2c8', '#438f98', '#163b6c']
function ticks(values: number[], colors: string[]): FieldLayer['stops'] {
  return values.map((n, i) => [n, colors[i]])
}
const keysByVar = {
  pre: ticks([0, 100, 250, 500, 1000, 1500, 2500, 4000], water),
  tmp: ticks([-25, -10, 0, 10, 15, 20, 25, 32], temp),
  tmx: ticks([0, 10, 15, 20, 25, 30, 35, 45], temp),
  vap: ticks([0, 5, 10, 15, 20, 25, 30, 35], green),
  wet: ticks([0, 20, 50, 80, 120, 160, 220, 300], water),
  frs: ticks([0, 5, 15, 30, 60, 120, 210, 300], green),
  pet: ticks([0, 250, 500, 750, 1000, 1500, 2000, 3000], temp),
  balance: ticks([-2000, -1000, -250, 0, 250, 1000, 2000], diverge),
}
export function weatherLayer({ key, era }: { key: ClimateKey; era: Era }): FieldLayer {
  if (key === 'elevation') return relief
  const changing = era.startsWith('d')
  const isC = key === 'tmp' || key === 'tmx'
  const date = era === 'd91' ? '1991–2020 − 1961–1990' : era === 'd25' ? '2025 − 1991–2020' : periods[era]
  const stops = changing
    ? key === 'pre'
      ? ticks([-500, -200, -50, 0, 50, 200, 500], diverge)
      : ticks([-3, -2, -1, 0, 1, 2, 3], diverge.slice().reverse())
    : keysByVar[key]
  const factor = isC || key === 'vap' ? 100 : key === 'wet' || key === 'frs' ? 10 : 1
  const offset = changing ? 32768 : isC ? 10000 : key === 'balance' ? 20000 : 0
  return {
    title: variables[key],
    detail: (changing ? date + ' · ' : '') + details[key] + ' · ' + fieldUnit[key] + ' · 0.5° cells',
    width: 720,
    unit: fieldUnit[key],
    url: '/atlas/earth/weather/' + key + '-' + era + '.bin',
    decode: (v) => (v - offset) / factor,
    format: (v) =>
      (changing && v > 0 ? '+' : '') +
      v.toLocaleString('en', { maximumFractionDigits: isC && changing ? 2 : factor > 1 ? 1 : 0 }),
    stops,
    terrain: true,
    credit: [cru, article, odbl],
    note: changing ? '≥80% of months with station input in each period.' : 'Interpolated over land.',
  }
}
