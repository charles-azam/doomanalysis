import { by4, coverLayer, geodata } from './cover.ts'
import type { Coordinate, FieldLayer } from './field.ts'
import type { Indicators, Indicator } from './national.ts'

export const landSource = 'https://www.fao.org/faostat/en/#data/RL'
export const landArchive = 'https://bulks-faostat.fao.org/production/Inputs_LandUse_E_All_Data_(Normalized).zip'
export const priceSource = 'https://www.fao.org/faostat/en/#data/PP'
export const priceArchive = 'https://bulks-faostat.fao.org/production/Prices_E_All_Data_(Normalized).zip'
export const yieldMethod = 'https://github.com/un-fao/gaezv5/wiki/09.-Module-VII-(Yield-and-production-gaps)'
export const gridMethod =
  'https://github.com/un-fao/gaezv5/wiki/07.-Module-V-(Integration-of-climatic-and-edaphic-evaluation)'
export const inputsMethod = 'https://github.com/un-fao/gaezv5/wiki/04.-Module-II-(Biomass-and-yield-calculation)'
export const cropArchive = '/atlas/earth/land/'
export const earthCrops = {
  WHE: ['Wheat', '1001', 13],
  MZE: ['Maize', '1005', 14],
  RCW: ['Rice', '1006', 13],
  SOY: ['Soybeans', '1201', 9],
  BRL: ['Barley', '1003', 13],
} as const
export type CropCode = keyof typeof earthCrops
export const cropCodes = Object.keys(earthCrops) as CropCode[]
export const caseCrops = {
  WHE: 'Wheat',
  MZE: 'Maize',
  RCW: 'Wetland rice',
  RCD: 'Dryland rice',
  SOY: 'Soybeans',
  BRL: 'Barley',
}
export type CaseCrop = keyof typeof caseCrops
// GAEZ models two rice systems but allocates one combined paddy harvest.
// FAOSTAT supplies a single paddy price for the two comparisons.
export const harvestCrop = (crop: CaseCrop): CropCode => (crop === 'RCD' ? 'RCW' : crop)
export function cropHref({ id, product }: { id: string; product: string }) {
  const crop = cropCodes.find((c) => earthCrops[c][1] === product)
  return '/planet/land/?country=' + id + (crop ? '&crop=' + crop : '')
}
export const cropLayers = {
  production: 'Mapped harvest',
  gap: 'Apparent production gap',
  area: 'Harvested area',
  actual: 'Yield on harvested land',
  rain: 'Rain-fed yield',
  irrigation: 'Irrigated yield',
  difference: 'Irrigated − rain-fed',
  water: 'Net irrigation need',
  cover: 'Cropland cover',
}
export type CropLayer = keyof typeof cropLayers
export type Inputs = 'H' | 'L'
export const choices = ['H', 'L'] as const
export const codes: Record<string, [string, string]> = {
  production: ['RES06-PRD', '6b9e59f6-89be-46a1-a62b-1d1d16450a1c'],
  area: ['RES06-HAR', 'febec0c6-dcf1-4897-8003-0b627cdd21bb'],
  actual: ['RES06-YLD', '0afc719d-9498-4d32-b137-50993f7a3a9b'],
  gap: ['RES07-QGA', '9a4b2110-f1ca-4c49-b909-c727ee045894'],
  yield: ['RES05-YCX', 'b20a9cad-449d-49de-9605-e8ada5543961'],
  water: ['RES05-WDC', 'https://data.apps.fao.org/gismgr/api/v2/catalog/workspaces/GAEZ-V5/mapsets/RES05-WDC'],
}
export type Plate = {
  production: number | null
  harvest: number
  matched: number | null
  base: number | null
  gap: number | null
  irrigated: number | null
  rain: number | null
  point?: Coordinate
}
export type Harvested = Record<CropCode, Record<string, Plate>>
export type Cases = Record<CaseCrop, Record<string, [number, number, number, number, number, number]>>
export type Rates = Record<CropCode, Record<string, Record<number, [number, string]>>>
export const isOption = (layer: CropLayer) => ['rain', 'irrigation', 'difference', 'water'].includes(layer)
export const cropSource = (key: string) => (key === 'water' ? codes.water[1] : geodata + codes[key][1])
export function cropRaster({ key, crop, inputs = 'H' }: { key: CropLayer; crop: CaseCrop; inputs?: Inputs }) {
  if (key === 'cover') return '/atlas/earth/land/LC02.bin'
  const stem = key === 'water' ? 'water' : ''
  const regime = inputs + (key === 'rain' ? 'R' : 'I') + 'LM'
  return cropArchive + (isOption(key) ? stem + crop + regime : key + harvestCrop(crop)) + '.bin'
}
export function originalRaster({ key, crop, inputs = 'H' }: { key: CropLayer; crop: CaseCrop; inputs?: Inputs }) {
  if (key === 'cover') return coverLayer('LC02').credit[1].href
  const id = isOption(key) ? (key === 'water' ? 'water' : 'yield') : key
  const group = codes[id][0]
  return (
    'https://storage.googleapis.com/fao-gismgr-gaez-v5-data/DATA/GAEZ-V5/MAPSET/' +
    group +
    '/GAEZ-V5.' +
    group +
    '.' +
    (isOption(key)
      ? 'HP0120.AGERA5.HIST.' + crop + '.' + inputs + (key === 'rain' ? 'R' : 'I') + 'LM'
      : harvestCrop(crop) + '.WST') +
    '.tif'
  )
}
export const recoverData = (raw: number) => Math.expm1(raw / 5000)
export function cropField({ key, crop, inputs }: { key: CropLayer; crop: CaseCrop; inputs: Inputs }): FieldLayer {
  if (key === 'cover') return coverLayer('LC02')
  const field = key === 'gap' ? 'gap' : key === 'water' ? 'water' : isOption(key) ? 'yield' : key
  const dry = field === 'yield'
  const change = key === 'difference'
  const values = change
    ? [-8, -4, -1, 0, 1, 4, 8]
    : dry
      ? [0, 1, 2, 4, 6, 9, 14]
      : key === 'water'
        ? [0, 50, 100, 200, 400, 700, 1100]
        : key === 'area'
          ? [0, 10, 50, 200, 800, 2500, 6000]
          : key === 'actual'
            ? [0, 1, 2, 4, 6, 9, 14]
            : key === 'gap'
              ? [0, 25, 100, 500, 2000, 6000, 15000]
              : [0, 50, 200, 1000, 3000, 10000, 30000]
  const colors = change
    ? ['#8d3329', '#c67449', '#ecd2a2', '#f8f6e8', '#abceb9', '#388484', '#133d52']
    : key === 'water'
      ? ['#f5f2dd', '#dae2bd', '#9ecfb7', '#6aafad', '#318093', '#204f73', '#162c55']
      : key === 'gap'
        ? ['#fbf2da', '#f7dea0', '#efbd67', '#da8b43', '#b95830', '#7d3029', '#461d28']
        : ['#f5f1d7', '#e7e2a5', '#c6d085', '#91b061', '#519165', '#246853', '#0d3d34']
  const unit = dry ? 't dry/ha' : key === 'water' ? 'mm' : key === 'actual' ? 't/ha' : key === 'area' ? 'ha' : 't'
  const credit = [
    { label: 'FAO & IIASA · GAEZ v5', href: cropSource(field) },
    { label: change ? 'Irrigated grid' : 'Source grid', href: originalRaster({ key, crop, inputs }) },
  ]
  if (change) credit.push({ label: 'Rain-fed grid', href: originalRaster({ key: 'rain', crop, inputs }) })
  const date = isOption(key)
    ? '2001–2020 climate · ' + (inputs === 'H' ? 'High' : 'Low') + ' inputs'
    : '2019–2021 statistics · mapped to 2020'
  const meaning = change
    ? 'Irrigated − rain-fed'
    : key === 'water'
      ? 'Current cropland · crop cycle'
      : dry
        ? 'Current cropland'
        : key === 'gap'
          ? 'Modelled gap'
          : key === 'actual'
            ? 'Downscaled estimate'
            : 'Estimate per cell'
  return {
    title: cropLayers[key],
    width: 4320,
    terrain: true,
    url: cropRaster({ key, crop, inputs }),
    detail: date + ' · ' + meaning + ' · ' + unit,
    credit: [...credit, by4],
    unit,
    note: '5′ cells · ' + (isOption(key) ? 'GAEZ model' : 'Allocated estimates'),
    decode: change ? (v) => (v - 32768) / 1000 : dry ? (v) => v / 1000 : key === 'water' ? undefined : recoverData,
    format: (n) => (n > 0 && n < 0.001 ? '<0.001' : n.toLocaleString('en', { maximumSignificantDigits: 4 })),
    stops: values.map((n, i) => [n, colors[i]]),
    minus: change ? { url: cropRaster({ key: 'rain', crop, inputs }) } : undefined,
  }
}
export function cropValue({ dryKg, moisture, price }: { dryKg: number; moisture: number; price: number }) {
  if (![dryKg, moisture, price].every(Number.isFinite) || moisture < 0 || moisture >= 100 || price < 0) return
  const tonnes = dryKg / (1000 * (1 - moisture / 100))
  return { tonnes, value: tonnes * price }
}
export function measuredGap({ plate }: { plate?: Plate }) {
  if (
    !plate ||
    plate.gap == null ||
    plate.base == null ||
    !plate.matched ||
    !plate.harvest ||
    plate.base + plate.gap <= 0
  )
    return
  return {
    coverage: (100 * plate.matched) / plate.harvest,
    ratio: (plate.base / (plate.gap + plate.base)) * 100,
    perHa: plate.gap / plate.matched,
  }
}
export const landBins = [0, 0.2, 1, 5, 20, 50, 100, 200]
const landArea = (name: string, code: string): Indicator => ({
  name,
  code,
  unit: 'Mha',
  factor: 0.001,
  ticks: landBins,
})
const fraction = (name: string, code: string, denominator = '6601'): Indicator => ({
  name,
  code,
  unit: '%',
  denominator,
  factor: 100,
  ticks: [0, 1, 5, 10, 20, 40, 60, 100],
  note: denominator === '6601' ? 'Share of land' : 'Share of cropland',
})
export const landIndicators: Indicators = {
  cropland: landArea('Cropland', '6620'),
  cropShare: fraction('Cropland · share', '6620'),
  arable: landArea('Arable land', '6621'),
  arableShare: fraction('Arable · share', '6621'),
  utilized: { ...landArea('Agricultural land', '6610'), ticks: [0, 1, 5, 20, 50, 100, 250, 600] },
  agriculturalShare: fraction('Agricultural · share', '6610'),
  permanent: landArea('Permanent crops', '6650'),
  pastures: { ...landArea('Permanent meadows and pastures', '6655'), ticks: [0, 1, 5, 20, 50, 100, 250, 600] },
  pastureShare: fraction('Pasture · share', '6655'),
  seasonal: landArea('Temporary crops', '6630'),
  fallow: landArea('Temporary fallow', '6640'),
  meadow: landArea('Temporary meadows and pastures', '6633'),
  equipped: landArea('Equipped for irrigation', '6690'),
  watered: landArea('Cropland actually irrigated', '6694'),
  waterShare: fraction('Cropland irrigated · share', '6694', '6620'),
  organic: landArea('Organic cropland', '6668'),
  forest: { ...landArea('Forest land', '6646'), ticks: [0, 1, 10, 30, 100, 200, 400, 850] },
  inland: landArea('Inland waters', '6680'),
  land: { ...landArea('Land area', '6601'), ticks: [0, 1, 10, 50, 200, 500, 1000, 1700] },
}
