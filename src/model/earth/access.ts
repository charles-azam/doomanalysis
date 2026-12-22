import { by4, coverLayer } from './cover.ts'
import type { FieldLayer } from './field.ts'
import { caseCrops, cropArchive, type CaseCrop, type Inputs } from './land.ts'
import { quantity } from './observations.ts'

export const suitableSource = 'https://data.apps.fao.org/catalog/dataset/f5fee0e3-1275-421a-9a40-3b19428d07fc'
export const classSource = 'https://data.apps.fao.org/gismgr/api/v2/catalog/workspaces/GAEZ-V5/mapsets/RES05-SIX30AS'
export const exclusionSource = 'https://data.apps.fao.org/catalog/dataset/2305ca63-e1b1-4a0b-a6cf-a77bc89c3e83'
export const exclusionFile = 'https://storage.googleapis.com/fao-gismgr-gaez-v5-data/DATA/GAEZ-V5/MAP/GAEZ-V5.EXCL.tif'
export const coverSource = coverLayer('LC02').credit[0].href
const bucket =
  'https://storage.googleapis.com/fao-gismgr-gaez-v5-data/DATA/GAEZ-V5/MAPSET/RES05-SIX30AS/GAEZ-V5.RES05-SIX30AS.HP0120.AGERA5.HIST.'
export const accessFolder = cropArchive + 'screen/'
export const waterSystems = { R: 'Rain-fed', I: 'Irrigated' } as const
export const surfaces = {
  all: 'Good or better',
  outside: 'After exclusions',
  crop: 'Of which cropland',
  grass: 'Grass & shrub',
} as const
export type WaterSystem = keyof typeof waterSystems
export type Surface = keyof typeof surfaces
export type Scenario = { crop: CaseCrop; inputs: Inputs; supply: WaterSystem }
export type Screen = Scenario & { surface: Surface }
export const surfaceList = Object.keys(surfaces) as Surface[]
export const caseList = Object.keys(caseCrops) as CaseCrop[]
export const classNames = [
  'Unclassified',
  'Very high',
  'High',
  'Good',
  'Medium',
  'Moderate',
  'Marginal',
  'Very marginal',
  'Unsuitable',
  'No cropland',
  'Water',
]
export const cutoffs = ['', '>85', '>70', '>55', '>40', '>25', '>10', '>0', '0', '', '']
export const minCoverage = 90
// First index is the FAO class number (0–10). Within each grade, the
// four flags are disjoint. The last three columns use unflagged land.
type Grade = [number, number, number, number, number, number, number, number]
export type Graded = Record<string, Grade[]>
type Area = [number, number, number, number]
export type Matched = Record<string, Area[]>
export function systems(crop: CaseCrop): Scenario[] {
  return (crop === 'MZE' ? (['H'] as const) : (['H', 'L'] as const)).flatMap((inputs) =>
    (['R', 'I'] as const).map((supply) => ({ crop, inputs, supply })),
  )
}
export const available = ({ crop, inputs }: Scenario) => crop !== 'MZE' || inputs === 'H'
export const systemKey = ({ crop, inputs, supply }: Scenario) => crop + inputs + supply + 'LM'
export const gradeFile = (s: Scenario) => (available(s) ? accessFolder + systemKey(s) + '.json' : undefined)
export const matchFile = (crop: CaseCrop) => accessFolder + crop + '-matched.json'
export const rasterSource = ({ crop, inputs, supply }: Scenario) => bucket + crop + '.' + inputs + supply + 'LM.tif'
export function screeningLayer(s: Screen): FieldLayer | undefined {
  if (!available(s)) return
  const method = {
    all: 'Good or better',
    outside: 'Good or better after exclusions',
    crop: 'Cropland after exclusions',
    grass: 'Grasses & shrubs after exclusions',
  }
  return {
    title: caseCrops[s.crop] + ' · ' + surfaces[s.surface],
    detail: method[s.surface] + ' · % of each 5′ cell · 2001–20 climate',
    unit: '%',
    width: 4320,
    clipToLand: true,
    url: accessFolder + systemKey(s) + '-' + s.surface + '.bin',
    // The placeholder is exclusively for colouring the <0.05% bin.
    decode: (raw) => (raw === 1001 ? 0.025 : raw / 10),
    format: (v) => (v === 0.025 ? '<0.05' : quantity(v, 4)),
    stops: [
      [0, '#f8f6ea'],
      [1, '#eee4c6'],
      [5, '#ecd395'],
      [15, '#c7c173'],
      [35, '#84a763'],
      [70, '#387455'],
      [100, '#053e3c'],
    ],
    credit: [
      { label: 'FAO & IIASA · GAEZ v5', href: suitableSource },
      { label: 'Source grid · 30″', href: rasterSource(s) },
      { label: 'Exclusions', href: exclusionSource },
      { label: 'Land cover', href: coverSource },
      by4,
    ],
    note: 'Area-weighted · Suitability index >55',
  }
}
export function gradeLedger(rows?: Grade[]) {
  if (!rows || rows.length !== 11) return
  const sum = (col: number, lo = 1, hi = 3) => rows.slice(lo, hi + 1).reduce((a, r) => a + r[col], 0)
  const frame = sum(0, 0, 10),
    graded = sum(0, 1, 8)
  if (!(graded > 0)) return
  const coverage = (100 * graded) / frame
  const all = sum(0),
    wdpa = sum(1),
    kba = sum(2),
    wet = sum(3),
    trees = sum(4)
  const outside = Math.max(0, all - wdpa - kba - wet - trees)
  const crop = sum(5),
    grass = sum(6) + sum(7)
  const other = Math.max(0, outside - crop - grass)
  return {
    frame,
    graded,
    coverage,
    ranked: coverage >= minCoverage,
    all,
    wdpa,
    kba,
    wet,
    trees,
    outside,
    crop,
    grass,
    other,
    share: (100 * all) / graded,
  }
}
// Each bit marks a farming system in systems() order. The joined rows
// cover only pixels with a 1–8 grade in every published system for this crop.
export function compareSystems({ crop, rows }: { crop: CaseCrop; rows?: Area[] }) {
  const choices = systems(crop)
  if (!rows || rows.length !== 1 << choices.length) return
  const ha = (position: number, test: (mask: number) => boolean = () => true) =>
    rows.reduce((v, r, i) => (test(i) ? v + r[position] : v), 0)
  const graded = ha(0)
  if (!graded) return
  const cases = choices.map((s, i) => {
    const use = (mask: number) => Boolean(mask & (1 << i))
    return { ...s, all: ha(0, use), outside: ha(1, use), cropArea: ha(2, use), grass: ha(3, use) }
  })
  const switches = (['H', 'L'] as const).slice(0, choices.length / 2).map((inputs, i) => {
    const rain = 1 << (2 * i),
      water = 2 << (2 * i)
    const split = (a: number, b: number) => ha(1, (mask) => !!(mask & a) && !(mask & b))
    return {
      inputs,
      rain: split(rain, water),
      irrigated: split(water, rain),
      both: ha(1, (mask) => !!(mask & rain) && !!(mask & water)),
    }
  })
  return { graded, cases, switches }
}
export const countryUnits = (hectares?: number) =>
  hectares == null ? '—' : hectares > 0 && hectares < 1000 ? '<0.001' : quantity(hectares / 1e6, 4)
