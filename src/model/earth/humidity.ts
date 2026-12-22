import { cellAt, missing, type Coordinate, type FieldLayer } from './field.ts'
const start = 'https://www.metoffice.gov.uk/hadobs/hadisdh/'
export const hadURL = start
export const landData = start + 'downloadLAND.html'
export const qualitySource = start + 'downloadEXTREMES.html'
export const paperLand = 'https://doi.org/10.5194/cp-10-1983-2014'
export const paperExtreme = 'https://doi.org/10.1007/s00376-023-2347-8'
export const govLicence = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'
export const folder = '/atlas/earth/humidity/'
export const firstYear = 1973,
  lastYear = 2024
export const monthlyCount = (lastYear - firstYear + 1) * 12
export const months = 'January February March April May June July August September October November December'.split(' ')
const cells = 72 * 36
const pages = monthlyCount * 3 + 12
export const airBytes = cells * pages * 2
export const airVariables = {
  rh: ['Relative humidity', 'landRH', '%'],
  q: ['Specific humidity', 'landq', 'g/kg'],
  temp: ['Air temperature', 'landT', '°C'],
  tw: ['Wet-bulb temperature', 'landTw', '°C'],
  peak: ['Wet-bulb peak', 'extremesTwX', '°C'],
  hot: ['Days ≥35°C · air', 'extremesTX35', '%'],
  wet25: ['Days ≥25°C · wet bulb', 'extremesTwX25', '%'],
  wet27: ['Days ≥27°C · wet bulb', 'extremesTwX27', '%'],
  wet29: ['Days ≥29°C · wet bulb', 'extremesTwX29', '%'],
  wet31: ['Days ≥31°C · wet bulb', 'extremesTwX31', '%'],
  wet33: ['Days ≥33°C · wet bulb', 'extremesTwX33', '%'],
  wet35: ['Days ≥35°C · wet bulb', 'extremesTwX35', '%'],
} as const
export type AirMeasure = keyof typeof airVariables
export type AirView = { measure: AirMeasure; year: number; month: number }
export const measures = Object.keys(airVariables) as AirMeasure[]
export const isExtreme = (k: AirMeasure) => airVariables[k][1].startsWith('extremes')
export function airURL(k: AirMeasure) {
  return (
    start +
    'data/HadISDH.' +
    airVariables[k][1] +
    '.' +
    (isExtreme(k) ? '1.2.0' : '4.6.1') +
    '.2024f_FLATgridHOM5by5_anoms9120.nc'
  )
}
export function fromAirQuery(q: URLSearchParams): AirView {
  const name = q.get('air')
  const year = Number(q.get('airYear') ?? q.get('year')),
    month = Number(q.get('month'))
  return {
    measure: measures.find((k) => k === name) ?? 'rh',
    year: Number.isInteger(year) && year >= firstYear && year <= lastYear ? year : lastYear,
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : 7,
  }
}
const unit = (k: AirMeasure) => airVariables[k][2]
export const airValue = (v: number) => (v === 60001 ? 0.0025 : (v - 10000) / 100)
export const airFormat = (v: number) => (v === 0.0025 ? '<0.005' : v.toLocaleString('en', { maximumFractionDigits: 2 }))
const heat = ['#2a6083', '#8db2bf', '#f6efd3', '#f1cb85', '#df9850', '#bd5b32', '#772623', '#46142a']
const water = ['#bd7f40', '#dcad65', '#f5d992', '#f9f2d4', '#c4dbc0', '#7eafa5', '#337d87', '#13486a']
const days = ['#f6f2e4', '#f8e2b2', '#f2ca78', '#e59d49', '#ca743a', '#ab492a', '#7f2826', '#461322']
const index = ({ year, month }: Pick<AirView, 'year' | 'month'>) => (year - firstYear) * 12 + month - 1
export function airLayer(s: AirView): FieldLayer {
  const k = s.measure,
    extreme = isExtreme(k)
  const degree = unit(k) === '°C'
  const stops = degree
    ? [-20, 0, 10, 15, 20, 25, 30, 35]
    : k === 'rh'
      ? [0, 20, 35, 50, 65, 75, 85, 100]
      : k === 'q'
        ? [0, 2, 4, 8, 12, 16, 20, 25]
        : [0, 1, 5, 10, 25, 50, 75, 100]
  const colors = degree ? heat : extreme ? days : water
  const details =
    k === 'peak'
      ? 'Mean of station monthly peaks'
      : extreme
        ? 'Station mean · % of days reaching threshold'
        : 'Station mean · ' + unit(k)
  return {
    title: airVariables[k][0],
    detail: details + ' · ' + months[s.month - 1] + ' ' + s.year + ' · 5° cells',
    width: 72,
    url: folder + k + '.bin',
    frames: { count: pages, index: index(s) },
    unit: unit(k),
    decode: airValue,
    format: airFormat,
    stops: stops.map((n, i) => [n, colors[i]]),
    credit: [
      { label: 'Met Office · HadISDH.' + (extreme ? 'extremes' : 'land'), href: extreme ? qualitySource : landData },
      { label: 'Source NetCDF', href: airURL(k) },
      { label: 'Willett et al. (2014)', href: paperLand },
      ...(extreme ? [{ label: 'Willett (2023)', href: paperExtreme }] : []),
      { label: 'OGL v3.0', href: govLicence },
    ],
    note: 'Monthly grids · 1973–2024',
  }
}
export function qualityLabel(score: number) {
  if (score === 0) return 'Excellent'
  if (score <= 4) return 'Good'
  if (score <= 6) return 'Moderate'
  return score < 10 ? 'Poor' : 'Very poor'
}
export function humidPoint({ point, buffer, view }: { point: Coordinate; buffer?: ArrayBuffer; view: AirView }) {
  if (buffer?.byteLength !== airBytes) return
  const cell = cellAt({ point, width: 72 })
  const values = new Uint16Array(buffer)
  const get = (step: number) => values[step * cells + cell.index]
  function sample({ year, month }: Pick<AirView, 'year' | 'month'>) {
    const i = index({ year, month })
    if (i < 0 || i >= monthlyCount || month < 1 || month > 12 || !Number.isInteger(year) || !Number.isInteger(month))
      return
    const raw = get(i),
      stations = get(monthlyCount + i),
      q = get(2 * monthlyCount + i),
      base = get(3 * monthlyCount + month - 1)
    const extreme = isExtreme(view.measure)
    return {
      value: raw === missing ? undefined : airValue(raw),
      stations: stations === missing ? undefined : stations,
      score: extreme && q !== missing ? q : undefined,
      uncertainty: !extreme && q !== missing ? q / 100 : undefined,
      reference: base === missing ? undefined : airValue(base),
    }
  }
  const current = sample(view)!
  const series = Array.from(
    { length: lastYear - firstYear + 1 },
    (_, i) => sample({ year: i + firstYear, month: view.month })?.value,
  )
  const seasonal = Array.from({ length: 12 }, (_, i) => sample({ year: view.year, month: i + 1 })!)
  const start = index(view) * cells
  let observed = 0
  for (let i = start; i < start + cells; i++) if (values[i] !== missing) observed++
  return { cell, current, series, seasonal, observed, sample }
}
export function humidCSV({ view, point, buffer }: { view: AirView; point: Coordinate; buffer: ArrayBuffer }) {
  const at = humidPoint({ view, point, buffer })
  if (!at) return
  const header = [
    'cell_lon',
    'cell_lat',
    'year',
    'month',
    'measure',
    'unit',
    'value',
    'reference_1991_2020',
    'stations',
    'HQscore',
    'uncertainty_2sigma',
    'source',
  ]
  const rows = [header.join(',')]
  for (let year = firstYear; year <= lastYear; year++)
    for (let month = 1; month <= 12; month++) {
      const v = at.sample({ year, month })!
      const format = (n?: number) => (n === 0.0025 ? '<0.005' : n)
      rows.push(
        [
          ...at.cell.center,
          year,
          month,
          airVariables[view.measure][0],
          unit(view.measure),
          format(v.value),
          format(v.reference),
          v.stations,
          v.score,
          v.uncertainty,
          airURL(view.measure),
        ].join(','),
      )
    }
  return rows.join('\n') + '\n'
}
