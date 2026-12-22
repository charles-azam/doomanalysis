import type { Coordinate } from './field.ts'
import type { Indicators } from './national.ts'
import { quantity, type SeriesBook, type RecordValue } from './observations.ts'
export const waterSubjects = {
  pre: 'Annual precipitation',
  balance: 'Climatic water balance',
  LC02: 'Cropland',
  pop: 'Population density',
  LC04: 'Tree cover',
  elevation: 'Elevation & depth',
}
export type BasinField = keyof typeof waterSubjects
export type Basin = {
  name: string
  center: Coordinate
  land: Record<string, number>
  anchors: Record<string, Coordinate>
}
export type Basins = Record<number, Basin>
export const basinSource = 'https://data.fao.org/catalog/dataset/d617520f-7ce4-4e54-ac2c-c550cd764a6b'
export const query =
  'https://api.data.apps.fao.org/api/v2/bigquery?sql_url=https://data.apps.fao.org/catalog/dataset/945666e6-7803-4621-b8ef-cfd885a84596/resource/4a000a1b-24f0-4328-aab6-b9b525892090/download/query_en.sql'
export const waterData = 'https://data.apps.fao.org/aquastat/'
export const waterDefinitions = 'https://www.fao.org/aquastat/en/overview/methodology/water-resources/'
export const withdrawalDefinitions = 'https://www.fao.org/aquastat/en/overview/methodology/water-use'
export const stressDefinition = 'https://www.fao.org/faoterm/viewentry/en/?entryId=172346'
export const egyptAccounts =
  'https://www.fao.org/docs/devrtpwslibraries/fourmsdocumnets/day2/patricia-mejias_water-resources_rne.pdf#page=10'
export const benchmark =
  'https://documents1.worldbank.org/curated/en/099222103142331203/pdf/P17729208d7ecb0f10abb608eec717ca6e2.pdf'
export const reuse =
  'https://www.presidency.eg/en/%D8%A7%D9%84%D9%85%D8%B4%D8%A7%D8%B1%D9%8A%D8%B9-%D8%A7%D9%84%D9%82%D9%88%D9%85%D9%8A%D8%A9/%D9%85%D8%AD%D8%B7%D8%A9-%D9%85%D8%B9%D8%A7%D9%84%D8%AC%D8%A9-%D9%85%D9%8A%D8%A7%D9%87-%D9%85%D8%B5%D8%B1%D9%81-%D8%A8%D8%AD%D8%B1-%D8%A7%D9%84%D8%A8%D9%82%D8%B1/'
export const waterUnit = 'km³/yr'
const flow = [0, 1, 10, 50, 200, 1000, 3000]
const withdrawal = [0, 0.5, 2, 10, 50, 150, 500, 800]
export const waterIndicators: Indicators = {
  '4550': {
    name: 'Water stress',
    unit: '%',
    ticks: [0, 10, 25, 50, 100, 250, 1000, 4000],
    note: 'Freshwater withdrawals ÷ renewable supply after environmental flows',
  },
  '4192': {
    name: 'External dependence',
    unit: '%',
    ticks: [0, 20, 40, 60, 80, 100],
    note: 'Accounted inflow ÷ (inflow + internal supply)',
  },
  '4190': {
    name: 'Renewable supply per person',
    unit: 'm³/person/yr',
    ticks: [0, 500, 1000, 2500, 10000, 50000, 250000, 1000000],
  },
  '4158': {
    name: 'Internal renewable supply per person',
    unit: 'm³/person/yr',
    ticks: [0, 500, 1000, 2500, 10000, 50000, 250000, 1000000],
    note: 'Renewed within the country',
  },
  '4188': { name: 'Total renewable supply', unit: waterUnit, ticks: [0, 5, 50, 200, 1000, 4000, 9000] },
  '4157': { name: 'Internal renewable supply', unit: waterUnit, ticks: [0, 5, 50, 200, 1000, 4000, 9000] },
  '4159': { name: 'Surface water entering', unit: waterUnit, ticks: flow },
  '4177': { name: 'Groundwater entering', unit: waterUnit, ticks: [0, 0.1, 0.5, 1, 2, 5, 20] },
  '4182': { name: 'External renewable supply', unit: waterUnit, ticks: [-50, 0, 1, 10, 50, 200, 1000, 3000] },
  '4263': { name: 'Freshwater withdrawals', unit: waterUnit, ticks: withdrawal },
  '4253': { name: 'All withdrawals', unit: waterUnit, ticks: withdrawal },
  '4250': { name: 'Agricultural withdrawals', unit: waterUnit, ticks: withdrawal },
  '4251': { name: 'Municipal withdrawals', unit: waterUnit, ticks: [0, 0.1, 0.5, 2, 5, 20, 100] },
  '4252': { name: 'Industrial withdrawals', unit: waterUnit, ticks: [0, 0.1, 0.5, 2, 5, 20, 100, 300] },
  '4262': { name: 'Fresh groundwater withdrawals', unit: waterUnit, ticks: withdrawal },
  '4264': { name: 'Desalinated water', unit: waterUnit, ticks: [0, 0.01, 0.05, 0.1, 0.5, 2, 5, 15] },
  '4535': { name: 'Direct use of treated wastewater', unit: waterUnit, ticks: [0, 0.01, 0.05, 0.1, 0.5, 2, 5, 15] },
  '4197': {
    name: 'Reservoir capacity',
    unit: 'km³',
    ticks: [0, 1, 5, 20, 100, 300, 900],
    note: 'Storage volume in dams',
  },
}
export function annualSource(key: string, year: number) {
  return query + '&area=World&variable=' + key + '&year=' + year + '&type=country'
}
export const dependencyDefinition = 'https://www.fao.org/faoterm/viewentry/en/?entryId=100431'
type Reading = (code: string) => RecordValue | undefined
// Match AQUASTAT 4192 to its components. Border rivers are already included
// in 4164. Using 4182 after downstream allocations can even reverse the sign.
export function dependenceInputs({ at }: { at: Reading }) {
  const surface = at('4164')?.[0],
    groundwater = at('4452')?.[0],
    internal = at('4157')?.[0]
  if (surface == null || groundwater == null || internal == null) return
  const inflow = surface + groundwater
  const basis = inflow + internal
  if (basis <= 0 || inflow < 0 || internal < 0) return
  return { surface, groundwater, internal, inflow, basis, ratio: (100 * inflow) / basis }
}
function stressInputs({ at }: { at: Reading }) {
  const freshwater = at('4263')?.[0],
    eco = at('4549')?.[0],
    renewable = at('4188')?.[0]
  if (freshwater == null || eco == null || renewable == null || renewable <= eco) return
  return { freshwater, eco, renewable, stress: (100 * freshwater) / (renewable - eco) }
}
export function waterStress({ records, year }: { records: SeriesBook; year: number }) {
  return stressInputs({ at: (code) => records[code]?.[year] })
}
// The published percentage always wins. Show arithmetic only where the
// inputs agree within half a hundredth of a percentage point.
export function waterExpression({ at, key }: { at: Reading; key: string }) {
  const published = at(key)?.[0]
  if (published == null) return
  const n = (v: number) => quantity(v, 6)
  if (key === '4192') {
    const d = dependenceInputs({ at })
    if (d && Math.abs(published - d.ratio) < 0.005)
      return n(d.inflow) + ' ÷ (' + n(d.inflow) + ' + ' + n(d.internal) + ')'
  }
  if (key === '4550') {
    const s = stressInputs({ at })
    if (s && Math.abs(published - s.stress) < 0.005)
      return n(s.freshwater) + ' ÷ (' + n(s.renewable) + ' − ' + n(s.eco) + ')'
  }
}
// The last row is production at a plant. The five entries can be
// compared to withdrawals but do not constitute a closed water balance.
export function withdrawalRows({ records, year }: { records: SeriesBook; year: number }) {
  const sources = ['4261', '4262', '4451', '4535', '4264']
  const total = records['4253']?.[year]?.[0]
  if (total == null || !sources.every((code) => records[code]?.[year])) return
  const amounts = sources.map((code) => records[code][year][0])
  const sum = amounts.reduce((a, b) => a + b, 0)
  return { sum, total, amounts }
}

export function productionRate(million: number) {
  return million < 0.1 ? quantity(Math.round(million * 1_000_000), 4) + ' m³/day' : quantity(million, 4) + 'm m³/day'
}
export function annualEnergy(min: number, max = min) {
  const factor = max > 0 && max < 0.1 ? 1000 : 1
  const unit = factor === 1 ? ' TWh' : ' GWh'
  const first = quantity(min * factor, 4)
  return first + (max === min ? '' : '–' + quantity(max * factor, 4)) + unit
}
export type SupplyInputs = { volume: number; power: number; head: number; efficiency: number; uptime: number }
export const plantDefaults: SupplyInputs = { volume: 1, power: 50, head: 500, efficiency: 80, uptime: 90 }
export function supply({ volume, power, head, efficiency, uptime }: SupplyInputs) {
  if (
    [volume, power, head, efficiency, uptime].some((v) => !Number.isFinite(v)) ||
    volume <= 0 ||
    power < 0 ||
    head < 0 ||
    efficiency <= 0 ||
    efficiency > 100 ||
    uptime <= 0 ||
    uptime > 100
  )
    return
  const lift = (1000 * 9.80665 * head) / ((efficiency / 100) * 3_600_000)
  const plant = (volume * 1000) / ((365 * uptime) / 100) // million cubic metres per day
  const liftCost = (lift * power) / 1000
  const electricityPerM3 = [(3.5 * power) / 1000, (4 * power) / 1000]
  // If electricity alone rules out either endpoint of the old cost range,
  // show the power bill at the chosen tariff and withhold the mixed estimate.
  const powerOnly = electricityPerM3[0] > 0.8
  const priceAtGate = (powerOnly ? electricityPerM3 : [0.8, 1.2]).map((v) => v + liftCost)
  return {
    lift,
    plant,
    liftCost,
    electricityPerM3,
    powerOnly,
    ratio: plant / 0.917,
    low: 3.5 * volume,
    high: 4 * volume,
    annualPump: lift * volume,
    priceAtGate,
    totalCost: priceAtGate.map((v) => v * volume),
  }
}
