import { unSource } from './energy.ts'
import { baci } from './trade-products.ts'
export const mcs = 'https://data.usgs.gov/datacatalog/data/USGS%3A69837e43b66b01367d7ec7c7'
export const yearbook = 'https://data.usgs.gov/datacatalog/data/USGS%3A6a8490171ba49b3133cd8055'
export const steelBook = (edition: number) =>
  'https://worldsteel.org/data/world-steel-in-figures/world-steel-in-figures-' + edition + '/'
export const nutrientArchive =
  'https://bulks-faostat.fao.org/production/Inputs_FertilizersNutrient_E_All_Data_(Normalized).zip'
export const sources = {
  worldsteel: steelBook(2025),
  'worldsteel 2026': steelBook(2026),
  FAOSTAT: 'https://www.fao.org/faostat/en/#data/RFN',
  UN: unSource,
  USGS: mcs,
  'USGS Vol. III': yearbook,
  BACI: baci,
}
export const sectors = {
  'natural-gas': {
    name: 'Natural gas',
    summary: 'Production · Pipelines · LNG terminals · Gas prices',
    metrics: ['gasProd', 'gasIn', 'gasOut', 'gasUse', 'gasGrid', 'gasRatio'],
    goods: ['271111', '271121'],
    links: ['electricity', 'coal', 'oil'],
  },
  electricity: {
    name: 'Electricity',
    summary: 'Generation mix · Grid flows · Costs & reliability',
    metrics: ['power', 'capacity', 'elecIn', 'elecOut', 'elecLoss', 'elecHomes'],
    goods: ['2716', '850423', '850231', '854143'],
    links: ['nuclear', 'natural-gas', 'critical-minerals'],
  },
  nuclear: {
    name: 'Nuclear',
    summary: 'Uranium · Fuel supply · Reactors · Construction',
    metrics: ['reactors', 'nuclearShare', 'reactorGW', 'uranium', 'nuclear', 'nuclearDelta'],
    goods: ['284410', '840130', '840140'],
    links: ['electricity', 'critical-minerals'],
  },
  coal: {
    name: 'Coal',
    summary: 'Coal & peat · Power stations · Coking coal · Steel',
    metrics: ['coalProd', 'coalIn', 'coalOut', 'coalGrid', 'coking', 'cokingIn'],
    goods: ['2701', '2702', '2704'],
    links: ['steel', 'electricity', 'natural-gas'],
  },
  steel: {
    name: 'Steel',
    summary: 'Iron ore · Scrap · Steelmaking routes · Mill power · End uses',
    metrics: ['crudeSteel', 'ironOre', 'scrapIn', 'steelPower', 'steelUse', 'steelPerson'],
    goods: ['7208', '2601', '7204', '7201', '7203', '7207', '7214', '7210'],
    links: ['coal', 'electricity', 'natural-gas'],
  },
  fertilizers: {
    name: 'Fertilizers',
    summary: 'Nitrogen · Phosphates · Potash · Farm use · Input prices',
    metrics: ['nProd', 'pProd', 'kProd', 'nUse', 'pUse', 'kUse'],
    goods: ['3102', '3103', '3104', '3105', '2814', '2510'],
    links: ['natural-gas', 'coal', 'agriculture'],
  },
  'critical-minerals': {
    name: 'Critical minerals',
    summary: 'Mine output · Refining concentration · Battery materials',
    metrics: ['cobalt', 'refCobalt', 'nickel', 'lithium', 'copper', 'refCopper', 'graphite', 'rareEarth'],
    goods: ['810520', '2822', '2604', '283691', '2603', '7403', '2504', '2846', '7502', '282520'],
    links: ['batteries', 'semiconductors', 'electricity'],
  },
  semiconductors: {
    name: 'Semiconductors',
    summary: 'Chip design · Foundries · Memory · Equipment · AI accelerators',
    metrics: ['8542', '854231', '854232', '3818', '848620', '848610'],
    goods: ['8542', '854231', '854232', '3818', '848620', '848610'],
    links: ['critical-minerals', 'electricity', 'robotics'],
  },
} as const
export type Sector = keyof typeof sectors
export type Metric = (typeof sectors)[Sector]['metrics'][number]
export type Product = (typeof sectors)[Sector]['goods'][number]
export const products: Record<Product, string> = {
  '2601': 'Iron ore & concentrates',
  '7201': 'Pig iron & spiegeleisen',
  '7203': 'Direct reduced iron & sponge iron',
  '7204': 'Ferrous scrap & remelting ingots',
  '7207': 'Semi-finished iron & non-alloy steel',
  '7208': 'Hot-rolled flat steel ≥600 mm',
  '7210': 'Coated flat steel ≥600 mm',
  '7214': 'Forged or hot-worked bars & rods',
  '2814': 'Ammonia',
  '2510': 'Natural phosphates',
  '3102': 'Nitrogen fertilizers',
  '3103': 'Phosphate fertilizers',
  '3104': 'Potassium fertilizers',
  '3105': 'Mixed, other & packaged fertilizers',
  '271111': 'LNG',
  '271121': 'Gaseous natural gas',
  '2716': 'Electricity',
  '850423': 'Liquid transformers >10 MVA',
  '850231': 'Wind generating sets',
  '854143': 'PV modules',
  '284410': 'Natural uranium & compounds',
  '840130': 'Fresh fuel elements',
  '840140': 'Reactor parts',
  '2701': 'Hard coal & briquettes',
  '2702': 'Lignite',
  '2704': 'Coke & semi-coke',
  '810520': 'Cobalt intermediates & unwrought',
  '2822': 'Cobalt oxides',
  '2604': 'Nickel ores',
  '7502': 'Unwrought nickel',
  '2603': 'Copper ores',
  '7403': 'Unwrought copper & alloys',
  '2504': 'Natural graphite',
  '2846': 'Rare-earth compounds',
  '283691': 'Lithium carbonate',
  '282520': 'Lithium oxide & hydroxide',
  '8542': 'Integrated circuits',
  '854231': 'Processors & controllers',
  '854232': 'Memory chips',
  '3818': 'Doped electronic materials',
  '848620': 'Device & chip machinery',
  '848610': 'Wafer & boule machinery',
}
export const series: Record<Metric, [title: string, unit: string, definition: string, source: keyof typeof sources]> = {
  crudeSteel: ['Crude steel', 'Mt', 'Steel output before rolling or finishing', 'worldsteel'],
  ironOre: ['Iron ore', 'Mt', 'Iron ore production by actual weight', 'worldsteel 2026'],
  scrapIn: ['Scrap imports', 'Mt', 'Imported ferrous scrap', 'worldsteel'],
  steelPower: ['Mill power', 'TWh', 'Electricity consumed in iron and steel production', 'UN'],
  steelUse: ['Steel use', 'Mt', 'Apparent use of finished steel products', 'worldsteel'],
  steelPerson: ['Per person', 'kg', 'Apparent use of finished steel per person', 'worldsteel'],
  nProd: ['N output', 'Mt', 'Nitrogen fertilizer production · N content', 'FAOSTAT'],
  pProd: ['P₂O₅ output', 'Mt', 'Phosphate fertilizer production · P₂O₅ equivalent', 'FAOSTAT'],
  kProd: ['K₂O output', 'Mt', 'Potash fertilizer production · K₂O equivalent', 'FAOSTAT'],
  nUse: ['N farm use', 'Mt', 'Agricultural use of nitrogen fertilizers · N content', 'FAOSTAT'],
  pUse: ['P₂O₅ farm use', 'Mt', 'Agricultural use of phosphate fertilizers · P₂O₅ equivalent', 'FAOSTAT'],
  kUse: ['K₂O farm use', 'Mt', 'Agricultural use of potash fertilizers · K₂O equivalent', 'FAOSTAT'],
  gasProd: ['Production', 'EJ', 'Natural gas extracted · Energy content', 'UN'],
  gasIn: ['Imports', 'EJ', 'Natural gas imported, including LNG', 'UN'],
  gasOut: ['Exports', 'EJ', 'Natural gas exported, including LNG', 'UN'],
  gasUse: ['Final use', 'EJ', 'Gas delivered to end users, including chemical feedstocks', 'UN'],
  gasGrid: ['Power & heat', 'EJ', 'Gas input to electricity, combined heat and power, and heat plants', 'UN'],
  gasRatio: ['Net imports', '%', 'Imports less exports ÷ domestic gas supply · Negative means net exporter', 'UN'],
  power: ['Generation', 'TWh', 'Gross electricity generated', 'UN'],
  capacity: ['Capacity', 'GW', 'Net installed generating capacity', 'UN'],
  elecIn: ['Imports', 'TWh', 'Electricity imported across borders', 'UN'],
  elecOut: ['Exports', 'TWh', 'Electricity exported across borders', 'UN'],
  elecLoss: ['Losses', 'TWh', 'Electricity lost during transmission and distribution', 'UN'],
  elecHomes: ['Households', 'TWh', 'Electricity consumed in homes', 'UN'],
  reactors: ['Generation', 'TWh', 'Gross nuclear electricity generated', 'UN'],
  nuclearShare: ['Power share', '%', 'Nuclear generation ÷ total generation', 'UN'],
  reactorGW: ['Capacity', 'GW', 'Net installed nuclear generating capacity', 'UN'],
  uranium: ['Uranium', 'kt', 'Mine production · Uranium metal content · Outside the US', 'USGS Vol. III'],
  nuclear: ['Heat supply', 'EJ', 'Nuclear heat before conversion to electricity', 'UN'],
  nuclearDelta: ['Change', 'GW', 'Change in reported net capacity since the previous year · Includes revisions', 'UN'],
  coalProd: ['Production', 'EJ', 'Primary coal and peat production · Energy content', 'UN'],
  coalIn: ['Imports', 'EJ', 'Primary coal and peat imports', 'UN'],
  coalOut: ['Exports', 'EJ', 'Primary coal and peat exports', 'UN'],
  coalGrid: [
    'Power & heat',
    'EJ',
    'Coal and peat input to electricity, combined heat and power, and heat plants',
    'UN',
  ],
  coking: ['Coking coal', 'Mt', 'Coking coal production · Coal suitable for metallurgical coke', 'UN'],
  cokingIn: ['Coking imports', 'Mt', 'Coking coal imports · Excludes coke itself', 'UN'],
  cobalt: ['Cobalt mine', 'kt', 'Mined cobalt · Metal content', 'USGS'],
  refCobalt: ['Refined Co', 'kt', 'Refined cobalt output · Outside the US', 'USGS Vol. III'],
  nickel: ['Nickel mine', 'kt', 'Mined nickel · Metal content', 'USGS'],
  lithium: ['Lithium', 'kt', 'Lithium mine production · Lithium content, US output withheld', 'USGS'],
  copper: ['Copper mine', 'kt', 'Mined copper · Metal content', 'USGS'],
  refCopper: ['Refined Cu', 'kt', 'Refined copper output', 'USGS'],
  graphite: ['Graphite', 'kt', 'Natural graphite production', 'USGS'],
  rareEarth: ['Rare earths', 'kt', 'Mine output · Rare-earth oxide equivalent', 'USGS'],
  '8542': ['All ICs', 'USD', 'Integrated circuit exports, including parts · HS 8542', 'BACI'],
  '854231': ['Processors', 'USD', 'Processor and controller exports · Subset of ICs', 'BACI'],
  '854232': ['Memory', 'USD', 'Memory chip exports · Subset of ICs', 'BACI'],
  '3818': ['Materials', 'USD', 'Doped elements and compounds for electronics · Exports', 'BACI'],
  '848620': ['Chip tools', 'USD', 'Machinery for semiconductor devices and IC production · Exports', 'BACI'],
  '848610': ['Wafer tools', 'USD', 'Machinery for making boules or wafers · Exports', 'BACI'],
}
export type Row = Record<string, number>
export type Annual = Record<number, Row>
export type TradeRow = [id: string, usd: number]
export type Market = { imports: TradeRow[]; exports: TradeRow[] }
export type SectorTrade = Partial<Record<Product, Market>>
export type Dataset = { history: Record<string, Annual>; trade: Record<string, SectorTrade> }
export const sectorFile = (id: string) => '/atlas/sectors/' + id + '.json'
export function sectorName(slug: string) {
  return (
    sectors[slug as Sector]?.name ??
    (
      {
        agriculture: 'Agriculture',
        'steel-copper': 'Steel & copper',
        batteries: 'Batteries',
        robotics: 'Robotics',
        oil: 'Oil',
      } as Record<string, string>
    )[slug]
  )
}
export function sectorPath(slug: string, id: string) {
  return slug === 'robotics'
    ? '/technologies/robotics/'
    : '/industries/' + slug + '/' + (id === 'WLD' ? '' : '?country=' + id + (slug === 'energy' ? '#balance' : ''))
}

export function marketMetric({ slug, product }: { slug: Sector; product: Product }): Metric | undefined {
  if (slug === 'steel') {
    if (product === '2601') return 'ironOre'
    if (product === '7204') return 'scrapIn'
    return 'crudeSteel'
  }
  if (slug === 'fertilizers') {
    if (product === '3105') return
    if (product === '3103' || product === '2510') return 'pProd'
    return product === '3104' ? 'kProd' : 'nProd'
  }
  if (slug === 'semiconductors') return sectors.semiconductors.metrics.find((m) => m === product)
  if (slug === 'critical-minerals') {
    const byProduct: Partial<Record<Product, Metric>> = {
      '810520': 'cobalt',
      '2822': 'refCobalt',
      '2604': 'nickel',
      '7502': 'nickel',
      '283691': 'lithium',
      '282520': 'lithium',
      '2603': 'copper',
      '7403': 'refCopper',
      '2504': 'graphite',
      '2846': 'rareEarth',
    }
    return byProduct[product]
  }
}

export const materialSectors = ['steel', 'fertilizers'] as const
export const materialProducts = materialSectors.flatMap((s) => [...sectors[s].goods] as Product[])
export function linkedProduct({ slug, metric, current }: { slug: Sector; metric: Metric; current?: Product }): Product {
  if (slug === 'fertilizers') return metric.startsWith('p') ? '3103' : metric.startsWith('k') ? '3104' : '3102'
  if (slug === 'steel') {
    if (metric === 'ironOre') return '2601'
    if (metric === 'scrapIn') return '7204'
    if (metric === 'steelPower') return current ?? '7208'
    return '7208'
  }
  const goods: readonly Product[] = sectors[slug].goods
  return goods.find((product) => marketMetric({ slug, product }) === metric) ?? current ?? goods[0]
}
