import meta from '../../data/atlas/earth/emissions.json' with { type: 'json' }
import { changeDates, type SeriesBook, type Edition } from './observations.ts'
import type { Indicator, Indicators, ReportingAreas } from './national.ts'
import type { FieldLayer } from './field.ts'

export const carbonSource = {
  fossil: 'https://doi.org/10.5281/zenodo.23667912',
  gcb: 'https://globalcarbonbudget.org/the-data-hub-2026/the-latest-gcb-data-2026/',
  guide: 'https://globalcarbonbudget.org/download/3718/?tmstv=1793963806',
  global: 'https://globalcarbonbudget.org/download/3700/?tmstv=1793961822',
  footprint: 'https://globalcarbonbudget.org/download/3703/?tmstv=1793961822',
  change: 'https://globalcarbonbudget.org/download/3707/?tmstv=1793961822',
  edgar: 'https://edgar.jrc.ec.europa.eu/dataset_ghg2026',
  report: 'https://edgar.jrc.ec.europa.eu/report_2026',
  ch4: 'https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/EDGAR/datasets/EDGAR_2026_GHG/EDGAR_CH4_1970_2025.zip',
  n2o: 'https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/EDGAR/datasets/EDGAR_2026_GHG/EDGAR_N2O_1970_2025.zip',
  noaa: 'https://gml.noaa.gov/aggi/aggi.html',
  forcing: 'https://gml.noaa.gov/aggi/AGGI_Table.csv',
  ambient: 'https://gml.noaa.gov/aggi/NOAA_MoleFractions_2026.csv',
  gridLand: 'https://globalcarbonbudget.org/data2026/gcb2026_sland_2016-2025_maps.nc',
  gridChange: 'https://globalcarbonbudget.org/data2026/Landuse_carbon_flux_gridded_GCB2026_2016-2025_mean.nc',
  gridOcean: 'https://globalcarbonbudget.org/data2026/2026-09-08_GCB2026_SOCEAN_GOBMs_fgco2_maps_2016-2025_v1.nc',
  gridDrivers:
    'https://globalcarbonbudget.org/data2026/Land_carbon_uptake_DGVMs_drivers_gridded_GCB2026_2016-2025_mean.nc',
  world: '/atlas/earth/carbon/world.json',
}
export const emissionEdition: Edition = meta
export type Budget = {
  industry: number
  landUse: number
  air: number
  ocean: number
  land: number
  cement: number
  residual: number
  shipping?: number
  aviation?: number
}
export type Forcing = {
  co2: number
  ch4: number
  n2o: number
  cfc: number
  hcfc: number
  hfc: number
  total: number
  equivalent: number
  index: number
  ppm: number
  methane: number
  nitrous: number
}
export type GlobalCarbon = { budget: Record<number, Budget>; forcing: Record<number, Forcing> }
export const families = {
  co2: 'Fossil & industrial CO₂',
  land: 'Land-use CO₂',
  ch4: 'Methane · CH₄',
  n2o: 'Nitrous oxide · N₂O',
}
export type Family = keyof typeof families
export const totals: Record<Family, string> = { co2: 'territorial', land: 'landUse', ch4: 'ch4', n2o: 'n2o' }
export const names: Record<string, string> = {
  territorial: 'Territorial total',
  coal: 'Coal',
  oil: 'Oil',
  gas: 'Natural gas',
  cement: 'Cement process',
  flaring: 'Flaring',
  other: 'Other industry',
  ch4: 'All sources',
  n2o: 'All sources',
  landUse: 'Mean of three models',
  BLUE: 'BLUE',
  OSCAR: 'OSCAR',
  LUCE: 'LUCE',
  '1.A.1.a': 'Electricity & heat',
  '1.A.1.bc': 'Refining & other energy',
  '1.A.2': 'Manufacturing & construction',
  '1.A.3.a': 'Civil aviation',
  '1.A.3.b': 'Road transport',
  '1.A.3.c': 'Rail',
  '1.A.3.d': 'Water transport',
  '1.A.3.e': 'Other transport',
  '1.A.4': 'Homes & other sectors',
  '1.A.5': 'Unspecified fuel use',
  '1.B.1': 'Solid fuels · fugitive',
  '1.B.2': 'Oil & gas · fugitive',
  '2.B': 'Chemicals',
  '2.C': 'Metals',
  '2.G': 'Other products',
  '3.A.1': 'Livestock digestion',
  '3.A.2': 'Manure management',
  '3.C.1': 'Biomass burning',
  '3.C.4': 'Managed soils · direct',
  '3.C.5': 'Managed soils · indirect',
  '3.C.6': 'Manure · indirect',
  '3.C.7': 'Rice cultivation',
  '4.A': 'Solid waste disposal',
  '4.B': 'Biological waste treatment',
  '4.C': 'Waste burning',
  '4.D': 'Wastewater',
  '4.E': 'Other waste',
  '5.A': 'Atmospheric nitrogen deposition',
  '5.B': 'Fossil fuel fires',
}
export const footprintKeys = ['consumption', 'consumptionPerson', 'gap', 'gapPerson']
export const co2Sources = ['coal', 'oil', 'gas', 'cement', 'flaring', 'other']
export const models = ['BLUE', 'OSCAR', 'LUCE']
export const sourcesFor = (family: Family) =>
  family === 'land'
    ? models
    : family === 'co2'
      ? co2Sources
      : Object.keys(meta.variables).filter((k) => k.startsWith(family + '.'))
export const sectorName = (key: string) => names[key.replace(/^(ch4|n2o)\./, '')]
export function emissionLink(key: string) {
  if (key === 'landUse' || models.includes(key)) return carbonSource.change
  if (footprintKeys.includes(key) || key === 'transfers') return carbonSource.footprint
  if (key.startsWith('ch4')) return carbonSource.ch4
  if (key.startsWith('n2o')) return carbonSource.n2o
  return carbonSource.fossil
}
const co2 = [0, 1, 5, 20, 100, 500, 2500, 13000]
const per = [0, 0.2, 0.5, 1, 2.5, 5, 10, 20, 40]
const signed = [-1600, -200, -25, -2, 0, 2, 25, 200, 1600]
const percentage = [0, 1, 5, 10, 25, 50, 75, 100]
const gasTicks = { ch4: [0, 1, 10, 50, 250, 1000, 5000, 20000, 55000], n2o: [0, 0.1, 1, 5, 20, 100, 500, 2500] }
const shareLabel = (unit: string) => 'Share of domestic ' + unit.split(' ').at(-1) + ' emissions'
function baseIndicators(family: Family): Indicators {
  if (family === 'land') {
    return Object.fromEntries(
      ['landUse', ...models].map((k) => [
        k,
        { name: names[k], ticks: signed, unit: 'Mt CO₂', note: 'Net land-use change · Negative = net removal' },
      ]),
    )
  }
  if (family !== 'co2')
    return {
      [family]: {
        name: 'All sources',
        ticks: gasTicks[family],
        unit: family === 'ch4' ? 'kt CH₄' : 'kt N₂O',
        note: 'EDGAR · Gas mass, excluding land-use change',
      },
    }
  const totalsNote = 'Fossil fuels & industry · Excludes international shipping and aviation fuel'
  return {
    territorial: { name: 'Territorial total', unit: 'Mt CO₂', ticks: co2, note: totalsNote },
    person: {
      name: 'Territorial per person',
      code: 'territorial',
      denominator: 'people',
      unit: 't CO₂/person',
      ticks: per,
      note: totalsNote,
    },
    consumption: {
      name: 'Consumption footprint',
      unit: 'Mt CO₂',
      ticks: co2,
      note: 'Fossil & industrial CO₂ assigned to final demand',
    },
    consumptionPerson: {
      name: 'Consumption per person',
      code: 'consumption',
      denominator: 'people',
      unit: 't CO₂/person',
      ticks: per,
      note: 'Fossil & industrial CO₂ assigned to final demand',
    },
    gap: {
      name: 'Consumption − territory',
      unit: 'Mt CO₂',
      ticks: signed,
      note: 'Positive = a larger footprint than domestic emissions',
    },
    gapPerson: {
      name: 'Difference per person',
      code: 'gap',
      denominator: 'people',
      unit: 't CO₂/person',
      ticks: [-10, -3, -1, -0.2, 0, 0.2, 1, 3, 10],
      note: 'Consumption minus territory',
    },
    since1990: {
      name: 'Cumulative since 1990',
      unit: 'Gt CO₂',
      factor: 0.001,
      ticks: [0, 0.05, 0.2, 1, 5, 20, 80, 260],
      note: 'Fossil & industrial CO₂ · Every year from 1990 included',
    },
  }
}
export function measuresFor(family: Family): Indicators {
  const indicators = baseIndicators(family)
  if (family === 'land') return indicators
  const total = totals[family],
    unit = indicators[total].unit
  const keys = sourcesFor(family)
  for (const key of keys) {
    const ticks =
      family === 'co2'
        ? key === 'cement' || key === 'flaring' || key === 'other'
          ? [0, 0.05, 0.2, 1, 5, 25, 100, 600]
          : co2
        : family === 'ch4'
          ? [0, 0.01, 0.1, 1, 10, 100, 1000, 10000, 25000]
          : [0, 0.01, 0.1, 1, 5, 25, 125, 700]
    indicators[key] = {
      name: sectorName(key),
      unit,
      ticks,
      note: family === 'co2' ? 'Fossil & industrial CO₂' : 'EDGAR · IPCC ' + key.slice(4),
    }
  }
  for (const key of keys)
    indicators[key + 'Share'] = {
      name: sectorName(key) + ' · %',
      unit: '%',
      code: key,
      denominator: total,
      factor: 100,
      ticks: percentage,
      note: shareLabel(unit),
    }
  return indicators
}
export const gases = Object.keys(families) as Family[]
export const selectors = Object.fromEntries(gases.map((f) => [f, measuresFor(f)])) as Record<Family, Indicators>
export const edgarAreas: ReportingAreas = {}
for (const [flag, name] of Object.entries(emissionEdition.flags)) {
  if (!flag.startsWith('JRC ')) continue
  const members = flag.slice(4).split('+')
  const group = { reporter: members[0], members, name }
  for (const id of members) edgarAreas[id] = group
}
export function optionsFor({ key, metric }: { key: string; metric: Indicator }) {
  const row = emissionEdition.variables[metric.code ?? key]
  const denominator = metric.denominator ? emissionEdition.variables[metric.denominator] : undefined
  return changeDates({
    from: Math.max(Number(row[2]), Number(denominator?.[2] ?? 0)),
    to: Math.min(Number(row[3]), Number(denominator?.[3] ?? 2025)),
  })
}
export function chooseEmission({ key, year }: { key: string; year?: number }) {
  const family = gases.find((f) => Object.hasOwn(selectors[f], key)) ?? 'co2'
  const display = selectors[family]
  const current = Object.hasOwn(display, key) ? key : totals[family]
  const metric = display[current],
    years = optionsFor({ key: current, metric })
  const date = year && Number.isInteger(year) ? Math.max(years[years.length - 1], Math.min(years[0], year)) : years[0]
  return { family, display, metric, current, years, year: date }
}
export type EmissionChoice = ReturnType<typeof chooseEmission>
export function closestFootprint({ data, year }: { data: SeriesBook; year: number }) {
  return Object.keys(data.consumption ?? {})
    .map(Number)
    .filter((y) => y <= year && data.territorial?.[y])
    .sort((a, b) => b - a)[0] as number | undefined
}
export function contributions({ data, year, family }: { data: SeriesBook; year: number; family: Family }) {
  const sum = data[totals[family]]?.[year]?.[0]
  return sourcesFor(family).map((key) => {
    const value = data[key]?.[year]?.[0]
    return {
      key,
      name: sectorName(key),
      value,
      share: family !== 'land' && value != null && sum > 0 ? (100 * value) / sum : undefined,
    }
  })
}

export const carbonLayerNames = {
  land: 'Land uptake',
  ocean: 'Ocean uptake',
  change: 'Land-use emissions',
  landCO2: 'Land · effect of CO₂',
  landClimate: 'Land · effect of climate',
  seaCO2: 'Ocean · effect of CO₂',
  seaClimate: 'Ocean · effect of climate',
}
export type Flux = keyof typeof carbonLayerNames
export const fluxes = Object.keys(carbonLayerNames) as Flux[]
export function fluxInfo(key: Flux) {
  const sea = key === 'ocean' || key.startsWith('sea')
  const driver = key.endsWith('CO2') || key.endsWith('Climate')
  const href = sea
    ? carbonSource.gridOcean
    : key === 'change'
      ? carbonSource.gridChange
      : driver
        ? carbonSource.gridDrivers
        : carbonSource.gridLand
  const width = sea ? 360 : key === 'change' ? 1440 : 720
  const noun = key === 'change' ? 'emissions' : driver ? 'change in uptake' : 'uptake'
  const positive = key === 'change' ? 'Land to air' : driver ? 'More uptake' : sea ? 'Air to ocean' : 'Air to land'
  const negative = key === 'change' ? 'Air to land' : driver ? 'Less uptake' : sea ? 'Ocean to air' : 'Land to air'
  const description =
    key === 'change'
      ? 'Net emissions from changes in land use. The models include regrowth and peat emissions.'
      : key === 'land'
        ? 'Land response to CO₂ and climate. The grid excludes land-use change and the adjustment applied in the global accounts.'
        : key === 'ocean'
          ? 'Net exchange with the air, including natural outgassing. The global budget also uses observation-based products and adjustments.'
          : key.endsWith('CO2')
            ? 'Effect of rising atmospheric CO₂ on uptake in paired model runs.'
            : 'Effect of changing climate on uptake in paired model runs.'
  return { sea, driver, width, href, noun, positive, negative, description }
}
export function carbonLayer(key: Flux): FieldLayer {
  const { sea, driver, width, href, positive, negative } = fluxInfo(key)
  const limits = sea ? (key === 'seaClimate' ? [5, 15, 50] : [10, 40, 120]) : [10, 60, 300]
  const colors = ['#7b2c20', '#be6440', '#ecc398', '#faf6e9', '#a8d1c2', '#458883', '#11444d']
  if (key === 'change') colors.reverse()
  const points = [...limits.map((v) => -v).reverse(), 0, ...limits]
  return {
    title: carbonLayerNames[key],
    detail: 'Model mean · 2016–25 · ' + 360 / width + '° · Tonnes CO₂/km²/yr',
    url: '/atlas/earth/carbon/' + key + '.bin',
    width,
    unit: 't CO₂/km²/yr',
    oceans: sea,
    stops: points.map((v, i) => [v, colors[i]]),
    decode: (raw) => (raw - 14000) / 10,
    format: (v) => (v > 0 ? '+' : '') + v.toLocaleString('en', { maximumFractionDigits: 1 }),
    credit: [
      { label: 'GCB 2026 · Figure ' + (driver ? '12' : '6'), href: carbonSource.gcb },
      { label: 'Source grid · netCDF', href },
      { label: 'Simulation definitions', href: carbonSource.guide },
    ],
    note: 'Negative · ' + negative.toLowerCase() + '   /   Positive · ' + positive.toLowerCase(),
  }
}

export function countryYears({
  family,
  key,
  year,
  previous,
}: {
  family: Family
  key: string
  year: number
  previous: Family
}) {
  const source = key.replace(/^(ch4|n2o)\./, '')
  // Preserve the same IPCC row across gases if it exists. Avoid silently
  // changing the date when jumping between annual and consumption totals.
  const candidate = family + '.' + source
  return chooseEmission({
    key: family === previous ? key : Object.hasOwn(selectors[family], candidate) ? candidate : totals[family],
    year,
  })
}
export function historicalBudget({
  budget,
  start,
  end,
}: {
  budget: GlobalCarbon['budget']
  start: number
  end: number
}) {
  const years = changeDates({ from: start, to: end })
  if (!years.length || years.some((y) => !budget[y])) return
  const total = (key: keyof Budget) => years.reduce((sum, y) => sum + (budget[y][key] ?? 0), 0)
  const industry = total('industry'),
    landUse = total('landUse'),
    air = total('air'),
    ocean = total('ocean'),
    land = total('land'),
    cement = total('cement'),
    residual = total('residual')
  const released = industry + landUse
  return {
    industry,
    landUse,
    air,
    ocean,
    land,
    cement,
    residual,
    released,
    airborne: released > 0 ? (100 * air) / released : undefined,
  }
}
export function sourcePath({ key, id, year }: { key: string; id: string; year?: number }) {
  const code = key.replace(/^(ch4|n2o)\./, '')
  const path: Record<string, string> = {
    coal: 'industries/coal',
    oil: 'planet/fuels',
    gas: 'industries/natural-gas',
    cement: 'industries/cement',
    flaring: 'planet/fuels',
    '1.A.1.a': 'industries/electricity',
    '1.A.1.bc': 'planet/fuels',
    '1.A.3.a': 'industries/aviation',
    '1.A.3.b': 'industries/automotive',
    '1.A.3.c': 'industries/railways',
    '1.A.3.d': 'industries/shipping',
    '1.B.1': 'industries/coal',
    '1.B.2': 'planet/fuels',
    '3.A.1': 'industries/agriculture',
    '3.A.2': 'industries/agriculture',
    '3.C.4': 'industries/fertilizers',
    '3.C.5': 'industries/fertilizers',
    '3.C.6': 'industries/agriculture',
    '3.C.7': 'planet/land',
  }
  if (!path[code]) return
  const root = '/' + path[code] + '/?country=' + id
  if (code === '3.C.7')
    return root + '&crop=RCW' + (year && year >= 2000 && year <= 2024 ? '&harvest=' + year + '#harvest' : '')
  if (path[code] === 'planet/fuels')
    return root + (code === 'oil' ? '&fuel=oil' : '') + (year && year >= 1980 && year <= 2025 ? '&year=' + year : '')
  return root
}
