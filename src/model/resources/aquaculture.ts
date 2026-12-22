import { cellAt, missing, type Coordinate, type FieldLayer } from '../earth/field.ts'

export const marineSources = {
  archive: 'https://doi.org/10.5063/F1CF9N69',
  article: 'https://www.nature.com/articles/s41559-017-0257-9',
  package: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/doi%3A10.5063%2FF1CF9N69',
  country: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/karakoenig.94.1',
  finfish: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/karakoenig.67.1',
  bivalves: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/karakoenig.66.1',
  exclusions: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/karakoenig.65.2',
  depth: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/kengmiller.18.2',
  oxygen: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/kengmiller.28.2',
  plankton: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/kengmiller.16.2',
  growth: 'https://knb.ecoinformatics.org/knb/d1/mn/v2/object/kengmiller.17.2',
  temperature: 'https://psl.noaa.gov/data/gridded/data.noaa.oisst.v2.highres.html',
  climate: 'https://downloads.psl.noaa.gov/Datasets/noaa.oisst.v2.highres/sst.mon.ltm.1991-2020.nc',
  ports: 'https://portwatch.imf.org/datasets/acc668d199d1472abaaf2467133d4ca4_0/explore',
  terms: 'https://www.imf.org/en/About/copyright-and-terms',
  archiveTerms: 'https://knb.ecoinformatics.org/js/themes/knb/templates/about.html',
  coordinates:
    'https://portwatch.imf.org/api/download/v1/items/acc668d199d1472abaaf2467133d4ca4/csv?redirect=true&layers=0',
  sites: 'https://www.fiskeridir.no/registre/akvakulturregisteret',
  limits: 'https://www.fiskeridir.no/akvakultur/biomasse',
  license: 'https://www.fiskeridir.no/statistikk-tall-og-analyse/lisens-for-bruk-av-fiskeridirektoratets-data',
} as const
const folder = '/atlas/resources/'
export const siteUrl = folder + 'salmon-sites.json'
export const portUrl = folder + 'sea-ports.json'

export type StockKind = 'finfish' | 'bivalves'
export type CoastalZone = {
  key: string
  label: string
  zone: number
  finfish: number
  bivalves: number
  pins?: Partial<Record<StockKind | 'depth', number[]>>
}
export type Port = { name: string; country: string; point: Coordinate; page: string }
export type SalmonSite = {
  id: string
  name: string
  county: string
  municipality: string
  area: number
  point: Coordinate
  cap: number
  sample: 'kept' | 'depth' | 'oxygen' | 'other'
}
export const farmLabels = {
  finfish: 'Finfish · retained',
  bivalves: 'Bivalves · retained',
  depth: 'Water up to 200 m',
  oxygen: 'Depth & oxygen',
  plankton: 'Depth & plankton',
  cold: 'Coldest month',
  warm: 'Warmest month',
  distance: 'Port distance',
} as const
export type FarmLayer = keyof typeof farmLabels
const source = marineSources
const study = { label: 'Gentry et al. · KNB', href: source.archive }
const degrees = [
  { label: 'NOAA PSL · OISST', href: source.temperature },
  { label: 'Monthly normals', href: source.climate },
]
const percentStops: FieldLayer['stops'] = [
  [0, '#e1e9e9'],
  [5, '#acd5d5'],
  [20, '#78b7b7'],
  [50, '#3b908f'],
  [80, '#116466'],
  [100, '#083d43'],
]
const fraction = (n: number) => n % 101
const intermediate = (n: number) => Math.floor(n / 101)
const degreesC = (n: number) => Math.floor(n / 12) / 10 - 3
export function farmLayer(key: FarmLayer): FieldLayer {
  const path = (name: string) => folder + 'sea-' + name + '.bin'
  const title = farmLabels[key]
  if (key === 'cold' || key === 'warm')
    return {
      title,
      url: path(key),
      width: 1440,
      oceans: true,
      unit: '°C',
      detail: 'Sea surface · ' + (key === 'cold' ? 'Coldest' : 'Warmest') + ' monthly mean · 1991–2020 · ¼°',
      decode: degreesC,
      format: (v) => v.toFixed(1),
      credit: degrees,
      stops: [
        [-2, '#163a58'],
        [5, '#377b9e'],
        [10, '#78b0bd'],
        [15, '#cbddd2'],
        [20, '#efd38d'],
        [25, '#d48943'],
        [30, '#892e1f'],
        [35, '#4e1510'],
      ],
    }
  if (key === 'distance')
    return {
      title,
      url: path(key),
      width: 4320,
      oceans: true,
      unit: 'km',
      detail: 'Nearest commercial port from the centre of each 5′ block with shallow water · straight line',
      stops: [
        [0, '#083d43'],
        [25, '#116466'],
        [100, '#3b908f'],
        [250, '#78b7b7'],
        [500, '#acd5d5'],
        [1000, '#d7e6e5'],
        [5000, '#e1e9e9'],
      ],
      credit: [{ label: 'IMF PortWatch', href: source.ports }, { label: 'IMF terms', href: source.terms }, study],
      note: 'Dec 2026 port snapshot · 2017 depth screen · Routes may cross land. Local landing sites can be closer.',
    }
  const raster = key === 'plankton' ? 'bivalves' : key === 'oxygen' ? 'finfish' : key
  const pass = key === 'oxygen' || key === 'plankton'
  const detail = {
    finfish: 'Finfish · Share of each 5′ block retained after all filters',
    bivalves: 'Bivalves · Share of each 5′ block retained after all filters',
    depth: 'Seabed 0–200 m below sea level · Share of each 5′ block',
    oxygen: 'Water up to 200 m passing the study’s oxygen filter · Missing oxygen passes',
    plankton: 'Water up to 200 m passing both chlorophyll filters · Share of each 5′ block',
  }[key]
  return {
    title,
    url: path(raster),
    width: 4320,
    oceans: true,
    unit: '%',
    credit: [study, { label: '2017 study', href: source.article }],
    detail: detail + ' · 2017 model',
    decode: pass ? intermediate : fraction,
    stops: percentStops,
    note: '100 source samples per block, including land. Only blocks with at least one shallow sample appear.',
  }
}
export type SeaGrids = Partial<Record<StockKind | 'depth' | 'cold' | 'warm', Uint16Array>>
export function marineCell({ point, grids }: { point: Coordinate; grids: SeaGrids }) {
  const { index, center } = cellAt({ point, width: 4320 })
  const seaIndex = cellAt({ point, width: 1440 }).index
  function raw(key: keyof SeaGrids, i = index) {
    const n = grids[key]?.[i]
    return n === missing ? undefined : n
  }
  const row = (key: StockKind) => {
    const n = raw(key)
    return n === undefined ? undefined : { kept: fraction(n), early: intermediate(n) }
  }
  const temp = (key: 'warm' | 'cold') => {
    const n = raw(key, seaIndex)
    if (n === undefined) return
    return { month: n % 12, celsius: degreesC(n) }
  }
  return {
    index,
    center,
    depth: raw('depth'),
    finfish: row('finfish'),
    bivalves: row('bivalves'),
    cold: temp('cold'),
    warm: temp('warm'),
  }
}
const rad = Math.PI / 180
export function surfaceDistance({ from, to }: { from: Coordinate; to: Coordinate }) {
  const a =
    Math.sin((rad * (to[1] - from[1])) / 2) ** 2 +
    Math.cos(rad * from[1]) * Math.cos(rad * to[1]) * Math.sin((rad * (to[0] - from[0])) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)))
}
export function closestPort({ ports, center }: { ports: Port[]; center: Coordinate }) {
  let best: { port: Port; km: number } | undefined
  for (const port of ports) {
    const km = surfaceDistance({ from: center, to: port.point })
    if (!best || km < best.km) best = { port, km }
  }
  return best
}
export function blockKm2({ center, count }: { center: Coordinate; count: number }) {
  const half = 1 / 24
  return (
    (6371 ** 2 * (rad / 12) * (Math.sin(rad * (center[1] + half)) - Math.sin(rad * (center[1] - half))) * count) / 100
  )
}
export function coastPoint({ zone, layer }: { zone?: CoastalZone; layer: FarmLayer }) {
  const pins = zone?.pins
  const focus =
    layer === 'bivalves' || layer === 'plankton'
      ? 'bivalves'
      : layer === 'finfish' || layer === 'oxygen'
        ? 'finfish'
        : 'depth'
  return (pins?.[focus] ?? pins?.depth ?? pins?.finfish ?? pins?.bivalves) as Coordinate | undefined
}

export const sampleName = {
  kept: 'Retained',
  depth: 'Outside depth mask',
  oxygen: 'Oxygen excluded',
  other: 'Other exclusion',
} as const
export function farmAt({ sites, point }: { sites: SalmonSite[]; point: Coordinate }) {
  if (point[0] < 3 || point[0] > 33 || point[1] < 56 || point[1] > 73) return
  let distance = 3
  let result: SalmonSite | undefined
  for (const site of sites) {
    const gap = surfaceDistance({ from: point, to: site.point })
    if (gap < distance) {
      result = site
      distance = gap
    }
  }
  return result ? { site: result, km: distance } : undefined
}
export function thermalLabel(temp?: { month: number; celsius: number }) {
  return temp
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][temp.month] +
        ' ' +
        temp.celsius.toFixed(1) +
        ' °C'
    : '—'
}
