import { forestYears as years } from '../atlas-period.ts'
import type { Indicators, Indicator } from './national.ts'
import type { SeriesBook } from './observations.ts'
import { changeDates } from './observations.ts'

export const assessment = 'https://fra-data.fao.org/assessments/fra/2025/WO/home/'
export const assessmentFiles =
  'https://fra-data.fao.org/api/file/bulk-download?assessmentName=fra&countryIso=WO&cycleName=2025&includeClimaticDomain=false&includeVoluntaryUpdates=false&lang=en'
export const forestTerms = 'https://www.fao.org/4/cc4691en/cc4691en.pdf'
export const woodArchive = 'https://bulks-faostat.fao.org/production/Forestry_E_All_Data_(Normalized).zip'
export const forestry = 'https://www.fao.org/faostat/en/#data/FO'
export { years }
const stocks = [0, 0.5, 2, 10, 50, 100, 300, 800]
const shares = [0, 5, 10, 20, 40, 60, 80, 100]
const logs = [0, 0.1, 1, 5, 20, 50, 100, 250, 500]
const mill = [0, 0.05, 0.5, 2, 5, 10, 25, 60, 140]
const rates = [0, 1, 5, 20, 100, 500, 2000, 6500]
const area = (name: string, code: string): Indicator => ({ name, code, unit: 'Mha', factor: 0.001, ticks: stocks })
const portion = (name: string, code: string): Indicator => ({
  name,
  code,
  unit: '%',
  denominator: '1a_forestArea',
  factor: 100,
  ticks: shares,
  note: 'Share of all forest',
})
const damage = (name: string, code: string): Indicator => ({
  name,
  code,
  unit: 'ha',
  factor: 1000,
  ticks: [0, 1, 10, 100, 500, 2000, 10000, 30000].map((v) => v * 1000),
  note: 'Forest area affected during the year',
})
const flow = (name: string, code: string): Indicator => ({
  name,
  code,
  unit: 'ha/yr',
  factor: 1000,
  ticks: rates.map((v) => v * 1000),
  note: 'Annual average during interval',
})
const removal = (name: string): Indicator => ({ name, unit: 'million m³/yr', factor: 1e-6, ticks: logs })
const product = (name: string, unit: string): Indicator => ({ name, unit, factor: 1e-6, ticks: mill })
const productsUSD = (name: string): Indicator => ({
  name,
  unit: 'bn USD',
  factor: 1e-6,
  ticks: [0, 0.1, 0.5, 1, 3, 7, 15, 30, 60],
  note: 'Wood, pulp and paper products · current values',
})
export const forestIndicators: Indicators = {
  landShare: {
    name: 'Forest · share of land',
    code: '1a_forestArea',
    unit: '%',
    factor: 100,
    denominator: '1a_landArea',
    ticks: shares,
  },
  area: area('Forest area', '1a_forestArea'),
  net: {
    name: 'Net forest change',
    unit: 'ha/yr',
    factor: 1000,
    ticks: [-6000, -1000, -100, -10, 0, 10, 100, 1000, 6000].map((v) => v * 1000),
    note: 'Difference in area ÷ years elapsed',
  },
  loss: flow('Deforestation', '1d_deforestation'),
  gain: flow('Expansion', '1d_expansion'),
  afforestation: flow('Afforestation', '1d_afforestation'),
  naturalGain: flow('Natural expansion', '1d_nat_exp'),
  primary: area('Primary forest', '1b_primary'),
  primaryShare: portion('Primary · share', '1b_primary'),
  natural: area('Naturally regenerating', '1b_naturallyRegeneratingForest'),
  planted: area('Planted forest', '1b_plantedForest'),
  plantedShare: portion('Planted · share', '1b_plantedForest'),
  plantations: area('Plantations', '1b_plantationForest'),
  mangroves: area('Mangroves', '1c_mangroves'),
  stock: {
    name: 'Growing stock',
    code: '2a_gs_tot_forest',
    unit: 'bn m³',
    factor: 0.001,
    ticks: [0, 0.1, 1, 5, 10, 25, 50, 120],
    note: 'Live trees · volume over bark',
  },
  stockHa: {
    name: 'Growing stock per hectare',
    code: '2a_gs_ha_forest',
    unit: 'm³/ha',
    ticks: [0, 25, 50, 100, 150, 200, 300, 500],
  },
  biomass: {
    name: 'Carbon above ground',
    code: '2d_carbon_agb_total',
    unit: 'Mt C',
    ticks: [0, 10, 100, 500, 2000, 10000, 25000, 50000],
    note: 'Carbon in above-ground forest biomass',
  },
  production: area('Managed primarily for production', '3a_prim_prod'),
  management: area('With a management plan', '3b_forMngt'),
  protected: area('Forest in protected areas', '3b_protected'),
  protectedShare: portion('Protected · share', '3b_protected'),
  private: area('Private ownership', '4a_priv_own'),
  public: area('Public ownership', '4a_pub_own'),
  fire: damage('Forest burned', '5b_fire_forest'),
  insects: damage('Insects', '5a_insect'),
  weather: damage('Severe weather', '5a_weather'),
  disease: damage('Disease', '5a_diseases'),
}
export const woodIndicators: Indicators = {
  round: removal('Roundwood removals'),
  fuel: removal('Wood fuel'),
  industrial: removal('Industrial roundwood'),
  roundIn: removal('Roundwood imports'),
  roundOut: removal('Roundwood exports'),
  sawn: product('Sawnwood', 'million m³/yr'),
  panels: product('Wood-based panels', 'million m³/yr'),
  paper: product('Paper and paperboard', 'Mt/yr'),
  pulp: product('Wood pulp', 'Mt/yr'),
  pellets: product('Wood pellets', 'Mt/yr'),
  woodIn: productsUSD('Forest product imports'),
  woodOut: productsUSD('Forest product exports'),
}
export const forestDisplay = { ...forestIndicators, ...woodIndicators }
export function annualInterval(year: number) {
  const prior = years[years.indexOf(year) + 1]
  return prior ? prior + '–' + year : String(year)
}
export function inventory(key: string) {
  const code = forestDisplay[key]?.code ?? key
  const isWood = Object.hasOwn(woodIndicators, key)
  const flow = code.startsWith('1d_') || key === 'net'
  const variable = code.startsWith('5')
  const dates = isWood
    ? changeDates({ from: key === 'pellets' ? 2012 : key === 'woodIn' || key === 'woodOut' ? 2000 : 1961, to: 2025 })
    : variable
      ? changeDates({ from: 2000, to: 2023 })
      : flow
        ? years.slice(0, -1)
        : code.startsWith('4')
          ? years.slice(1)
          : years
  return { isWood, flow, dates, defaultYear: variable ? 2022 : dates[0] }
}
export function forestSource(key: string) {
  return inventory(key).isWood ? forestry : assessment
}
export function forestHistory({ records, year }: { records?: SeriesBook; year: number }) {
  const first = years[years.indexOf(year) + 1]
  if (!first) return
  const before = records?.['1a_forestArea']?.[first]?.[0],
    after = records?.['1a_forestArea']?.[year]?.[0]
  if (before == null || after == null) return
  return { before, after, first, year, annual: (after - before) / (year - first) }
}
