export const energyStart = 2000
export const energyYear = 2024
export const unSource = 'https://unstats.un.org/unsd/energystats/data/'
export const balanceURL = (year: number) =>
  'https://data.un.org/ws/rest/data/DF_UNData_EnergyBalance/all?startPeriod=' + year + '&endPeriod=' + (year + 4)
export const powerURL =
  'https://data.un.org/ws/rest/data/DF_UNDATA_ENERGY/A..7000+7000G+7000H+7000N+7000O+7000S+7000T+7000W+4100.01+03+04+086?startPeriod=2000&endPeriod=2024'
export const coverage: Record<string, string> = {
  FRA: 'France incl. Monaco',
  ITA: 'Italy incl. San Marino',
  CHE: 'Switzerland incl. Liechtenstein (balance)',
  NOR: 'Norway incl. Svalbard and Jan Mayen',
}
// Energy balance cells are commodity number : transaction number. All in TJ.
export const balanceKeys = {
  production: '9:1',
  imports: '9:2',
  exports: '9:3',
  marine: '9:4',
  aviation: '9:5',
  stocks: '9:6',
  supply: '9:7',
  difference: '9:8',
  transfers: '9:9',
  conversion: '9:10',
  own: '9:22',
  loss: '9:23',
  final: '9:24',
  endUse: '9:25',
  industry: '9:26',
  transport: '9:40',
  other: '9:47',
  homes: '9:50',
  materials: '9:52',
  renewable: '10:7',
  coal: '0:7',
  coke: '1:7',
  primary: '2:7',
  refined: '3:7',
  gas: '4:7',
  bio: '5:7',
  nuclear: '6:7',
  electric: '7:7',
  heat: '8:7',
  oilProduction: '2:1',
  oilIn: '2:2',
  oilOut: '2:3',
  oilMarine: '2:4',
  oilAir: '2:5',
  oilStocks: '2:6',
  fuelMarine: '3:4',
  fuelAir: '3:5',
  fuelStocks: '3:6',
  fuelIn: '3:2',
  fuelOut: '3:3',
  oilFinal: '2:24',
  fuelFinal: '3:24',
  fuelTransport: '3:40',
  fuelRoad: '3:41',
  fuelIndustry: '3:26',
  fuelMaterials: '3:52',
  fuelOther: '3:47',
  electricFinal: '7:25',
}
export const powerKeys = {
  crude: '4100:01',
  crudeImports: '4100:03',
  crudeExports: '4100:04',
  refinery: '4100:086',
  power: '7000:01',
  thermal: '7000T:01',
  hydro: '7000H:01',
  solar: '7000S:01',
  wind: '7000W:01',
  reactors: '7000N:01',
  geo: '7000G:01',
  marinePower: '7000O:01',
}
export type Key = keyof typeof balanceKeys | keyof typeof powerKeys
export type Reading = Partial<Record<Key, number>> & { est?: Key[] }
export type History = Record<number, Reading>
export type OilLink = { id: string; tonnes: number | null; usd: number }
export type OilTrade = Record<string, { imports: OilLink[]; exports: OilLink[] }>
export type EnergyPlace = { id: string; numeric: string; name: string; point?: [number, number]; current: Reading }
export const energyMetrics = {
  production: 'Production',
  supply: 'Supply',
  endUse: 'Final energy',
  dependence: 'Net imports',
  power: 'Electricity',
  renewables: 'Renewables',
}
export const oilMetrics = {
  crude: 'Production',
  crudeImports: 'Imports',
  crudeExports: 'Exports',
  refinery: 'Refining',
  fuelFinal: 'Final use',
  oilDependence: 'Net imports',
}
export type Metric = keyof typeof energyMetrics | keyof typeof oilMetrics
export function unit(metric: Metric) {
  if (metric === 'crude' || metric === 'refinery' || metric === 'crudeImports' || metric === 'crudeExports') return 'Mt'
  if (metric === 'power') return 'TWh'
  if (metric === 'dependence' || metric === 'oilDependence' || metric === 'renewables') return '%'
  return 'EJ'
}
export function netOil(r: Reading) {
  return (r.oilIn ?? 0) + (r.fuelIn ?? 0) + (r.oilOut ?? 0) + (r.fuelOut ?? 0)
}
export function value({ r, metric }: { r?: Reading; metric: Metric }) {
  if (!r) return
  if (metric === 'dependence')
    return r.supply && r.supply > 0 ? (100 * ((r.imports ?? 0) + (r.exports ?? 0))) / r.supply : undefined
  if (metric === 'oilDependence') {
    const supply = (r.primary ?? 0) + (r.refined ?? 0)
    return supply > 0 ? (100 * netOil(r)) / supply : undefined
  }
  if (metric === 'renewables')
    return r.supply && r.supply > 0 && r.renewable != null ? (100 * r.renewable) / r.supply : undefined
  const raw = r[metric]
  if (raw != null) return raw / (unit(metric) === 'EJ' ? 1e6 : 1000)
}
export function formatEnergy(v?: number, units = '') {
  if (v == null) return '—'
  const digits =
    v === 0
      ? '0'
      : Math.abs(v) < 0.001
        ? Math.abs(v).toExponential(1)
        : Math.abs(v).toLocaleString('en-US', { maximumSignificantDigits: 3 })
  return (v < 0 ? '−' : '') + digits + (units === '%' ? '%' : units ? ' ' + units : '')
}

// The central pool is total domestic supply. Power generated from fuels cannot enter twice.
export function balanceBands(r: Reading) {
  const sources: [string, number, string][] = [
    ['Coal & peat', r.coal! + r.coke!, 'Primary coal and peat plus their products'],
    ['Oil', r.primary! + r.refined!, 'Primary oil plus oil products, after trade, bunkers and stocks'],
    ['Natural gas', r.gas!, 'Gas available for direct use and conversion'],
    ['Biofuels & waste', r.bio!, 'Includes solid biofuels and non-renewable waste'],
    [
      'Electricity & heat',
      r.electric! + r.heat!,
      'Primary electricity and heat plus net trade. Fuel-fired generation enters through its fuel.',
    ],
    ['Nuclear heat', r.nuclear!, 'Reactor heat before conversion to electricity'],
  ]
  const uses: [string, number, string][] = [
    ['Industry', r.industry!, 'Manufacturing, construction and non-fuel mining'],
    ['Transport', r.transport!, 'Domestic transport. International bunkers are excluded.'],
    ['Households', r.homes!, 'Energy delivered to homes'],
    ['Other users', r.other! - r.homes!, 'Services, agriculture, fishing and other uses'],
    ['Non-energy use', r.materials!, 'Materials and chemical feedstocks'],
    ['Conversion losses', -r.conversion!, 'Net transformation losses including power plants and refineries'],
    ['Own use & losses', -r.own! - r.loss!, 'Energy used by energy industries plus distribution and other losses'],
    ['Adjustments', r.difference! - r.transfers!, 'Statistical differences less transfers and recycling'],
  ]
  return { sources, uses }
}
export const energyFile = (id: string) => '/atlas/energy/' + id + '.json'
export type EnergyDetail = { history: History; oil: OilTrade }
