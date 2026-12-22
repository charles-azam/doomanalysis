import { changesDate, datedAnchor } from '../atlas-period.ts'
export type Coordinate = [number, number] // longitude, latitude
export type FieldLayer = {
  title: string
  detail: string
  url: string
  width: number
  stops: [number, string][]
  unit: string
  decode?: (raw: number) => number // identity by default. 65535 is always missing.
  format?: (value: number) => string // value only, excluding unit
  credit: { label: string; href: string }[]
  note?: string
  terrain?: boolean
  minus?: { url: string; valid?: (raw: number) => boolean }
  oceans?: boolean
  label?: (raw: number) => string
  clipToLand?: boolean
  frames?: { count: number; index: number } // Multiple grids in chronological order
}
export const missing = 65535
// Keep the legend and the surveyed-area backdrop in sync. Unsampled water
// needs a distinct colour from the first bin (including measured 0%).
export const noSample = { land: '#e2e1da', sea: '#c9d4d8' }
export const populationLayer: FieldLayer = {
  title: 'Population density',
  clipToLand: true,
  detail: '2020 · Residents per km² of the full grid cell · 5′',
  url: '/atlas/society/density.bin',
  width: 4320,
  unit: 'people/km²',
  decode: (raw) => Math.expm1(raw / 3000),
  format: (v) => (v > 0 && v < 0.05 ? '<0.05' : v.toLocaleString('en', { maximumFractionDigits: v < 10 ? 1 : 0 })),
  stops: [
    [0, '#f9f6ec'],
    [1, '#eee1c6'],
    [10, '#edc789'],
    [50, '#df9f5b'],
    [200, '#c66433'],
    [1000, '#8e2719'],
    [5000, '#35141b'],
  ],
  credit: [
    {
      label: 'Schiavina, Freire, Carioli & MacManus (2023), GHS-POP R2023A',
      href: 'https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE',
    },
    { label: 'Pesaresi et al. (2024)', href: 'https://doi.org/10.1080/17538947.2024.2390454' },
  ],
  note: '© European Union, CC BY 4.0 · Aggregated from 30″ to 5′.',
}

export const wide = 960,
  tall = 480
export const globalView = { x: 0, y: 0, k: 1 }
export type View = typeof globalView
export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}
export function fit({ x, y, k }: View): View {
  const scale = clamp(k, 1, 32)
  return { k: scale, x: clamp(x, wide * (1 - scale), 0), y: clamp(y, tall * (1 - scale), 0) }
}
export function magnify({
  view,
  ratio,
  pivot,
  center = false,
}: {
  view: View
  ratio: number
  pivot: Coordinate
  center?: boolean
}) {
  const k = clamp(view.k * ratio, 1, 32)
  return fit({
    k,
    x: (center ? wide / 2 : pivot[0]) - ((pivot[0] - view.x) * k) / view.k,
    y: (center ? tall / 2 : pivot[1]) - ((pivot[1] - view.y) * k) / view.k,
  })
}
export function positionInUrl(url: URL): Coordinate | undefined {
  const lat = url.searchParams.get('lat')?.trim(),
    lon = url.searchParams.get('lon')?.trim()
  if (!lat || !lon || !(Math.abs(+lat) <= 90 && Math.abs(+lon) <= 180)) return
  return [+lon, +lat]
}
export function cellAt({ point, width }: { point: Coordinate; width: number }) {
  const col = clamp(Math.floor(((point[0] + 180) * width) / 360), 0, width - 1),
    row = clamp(Math.floor(((90 - point[1]) * width) / 360), 0, width / 2 - 1)
  return {
    col,
    row,
    index: row * width + col,
    center: [((col + 0.5) * 360) / width - 180, 90 - ((row + 0.5) * 360) / width] as Coordinate,
  }
}
export function reading({ layer, data, point }: { layer: FieldLayer; data?: Uint16Array; point: Coordinate }) {
  const n = data?.[cellAt({ point, width: layer.width }).index]
  return n === undefined || n === missing ? undefined : layer.decode ? layer.decode(n) : n
}
export function compass(point: Coordinate, decimals = 2) {
  return (
    Math.abs(point[1]).toFixed(decimals) +
    '°' +
    (point[1] < 0 ? 'S' : 'N') +
    ' ' +
    Math.abs(point[0]).toFixed(decimals) +
    '°' +
    (point[0] < 0 ? 'W' : 'E')
  )
}
export function keyPosition({ value, stops }: { value: number; stops: FieldLayer['stops'] }) {
  const n = stops.length - 1
  if (value >= stops[n][0]) return 1
  for (let i = 1; i <= n; i++)
    if (value < stops[i][0]) {
      const lo = stops[i - 1][0],
        hi = stops[i][0]
      return Math.max(0, i - 1 + (value - lo) / (hi - lo)) / n
    }
  return 0
}
export function formatValue({ layer, value }: { layer: FieldLayer; value?: number }) {
  if (value === undefined || !Number.isFinite(value)) return 'No data'
  return (
    (layer.format ? layer.format(value) : value.toLocaleString('en', { maximumFractionDigits: 1 })) +
    (layer.unit ? ' ' + layer.unit : '')
  )
}
export type PhysicalGrid = Uint16Array
export function palette(layer: FieldLayer) {
  const lut = new Uint8ClampedArray(65536 * 3)
  const colors = layer.stops.map(([, hex]) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)))
  for (let i = 0; i < 65535; i++) {
    const p = keyPosition({ value: layer.decode ? layer.decode(i) : i, stops: layer.stops }) * (colors.length - 1)
    const l = Math.floor(p),
      h = Math.ceil(p)
    for (let j = 0; j < 3; j++) lut[i * 3 + j] = colors[l][j] + (colors[h][j] - colors[l][j]) * (p - l)
  }
  return lut
}
const home: Record<string, Coordinate> = {
  EGY: [31.22, 30.05],
  FRA: [2.35, 48.86],
  LBN: [35.55, 33.85],
  CHL: [-70.65, -33.46],
  PER: [-77.04, -12.05],
  NOR: [10.75, 59.91],
  BRA: [-47.88, -15.8],
  USA: [-77.04, 38.91],
  CHN: [116.41, 39.9],
  IND: [77.21, 28.61],
}
export function pointFor({
  countries,
  id,
  url,
}: {
  countries: { id: string; point?: Coordinate }[]
  id: string
  url: URL
}): Coordinate {
  return positionInUrl(url) ?? home[id] ?? countries.find((c) => c.id === id)?.point ?? [0, 0]
}
export function updateSearch(changes: Record<string, string | number | undefined>) {
  const url = new URL(location.href)
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined) url.searchParams.delete(key)
    else url.searchParams.set(key, String(value))
  }
  if (url.href !== location.href) {
    const updateDate = changesDate(changes)
    if (updateDate) url.hash = datedAnchor({ url, changes })
    history.replaceState(null, '', url)
    if (updateDate) window.dispatchEvent(new Event('atlas-position'))
  }
}
export function param<T extends string>({
  key,
  values,
  fallback,
}: {
  key: string
  values: readonly T[]
  fallback: T
}): T {
  const value = new URL(location.href).searchParams.get(key)
  return values.find((v) => v === value) ?? fallback
}
