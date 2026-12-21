import { unSource, formatEnergy } from './energy.ts'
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
  'USGS Yearbook': yearbook,
  BACI: baci,
  'IRENA · solar': 'https://ourworldindata.org/grapher/installed-solar-pv-capacity',
  'IRENA · wind': 'https://ourworldindata.org/grapher/cumulative-installed-wind-energy-capacity-gigawatts',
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
    links: ['nuclear', 'solar', 'wind', 'batteries', 'natural-gas', 'critical-minerals'],
  },
  nuclear: {
    name: 'Nuclear',
    summary: 'Uranium · Fuel supply · Reactors · Construction',
    metrics: ['reactors', 'nuclearShare', 'reactorGW', 'uranium', 'nuclear', 'nuclearDelta', 'fuelOut', 'fuelIn'],
    goods: ['840130', '284410', '840140'],
    links: ['electricity', 'steel', 'cement', 'copper', 'critical-minerals'],
  },
  solar: {
    name: 'Solar',
    summary: 'Electricity · Capacity · Silicon, cells & modules',
    metrics: ['solar', 'solarShare', 'solarCapacity', 'solarChange', 'moduleOut', 'moduleIn'],
    goods: ['854143', '854142', '280461', '850440'],
    links: ['electricity', 'batteries', 'aluminium', 'copper', 'semiconductors'],
  },
  wind: {
    name: 'Wind',
    summary: 'Electricity · Capacity · Turbine manufacturers',
    metrics: ['wind', 'windShare', 'windCapacity', 'windChange', 'turbineOut', 'turbineIn'],
    goods: ['850231', '850511', '850300', '850423'],
    links: ['electricity', 'batteries', 'steel', 'cement', 'copper', 'critical-minerals'],
  },
  batteries: {
    name: 'Batteries',
    summary: 'Lithium-ion trade · Cell makers · Materials · Grid storage',
    metrics: ['batteryOut', 'batteryIn', 'lithium', 'graphite', 'nickel', 'cobalt'],
    goods: ['850760', '850710', '850720', '850750', '850790', '283691', '282520', '2504', '7502', '810520'],
    links: ['critical-minerals', 'copper', 'electricity', 'solar', 'wind', 'transport'],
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
    links: ['coal', 'electricity', 'natural-gas', 'wind', 'nuclear'],
  },
  fertilizers: {
    name: 'Fertilizers',
    summary: 'Nitrogen · Phosphates · Potash · Farm use · Input prices',
    metrics: ['nProd', 'pProd', 'kProd', 'nUse', 'pUse', 'kUse'],
    goods: ['3102', '3103', '3104', '3105', '2814', '2510'],
    links: ['natural-gas', 'coal', 'agriculture'],
  },
  cement: {
    name: 'Cement',
    summary: 'Kiln heat · Clinker trade · Cement production · Concrete',
    metrics: ['cement', 'cementPerson', 'clinkerIn', 'clinkerOut', 'cementIn', 'cementOut'],
    goods: ['252329', '252310', '252321', '252330', '252390', '2520', '6810'],
    links: ['coal', 'electricity', 'steel', 'wind', 'nuclear'],
  },
  aluminium: {
    name: 'Aluminium',
    summary: 'Bauxite · Alumina · Smelter electricity · Scrap',
    metrics: ['aluminium', 'bauxite', 'alumina', 'alScrapIn', 'alOut', 'foilOut'],
    goods: ['7601', '2606', '2818', '7602', '7604', '7605', '7606', '7607'],
    links: ['electricity', 'copper', 'critical-minerals', 'solar'],
  },
  copper: {
    name: 'Copper',
    summary: 'Mines · Refineries · Scrap · Cathodes · Wire',
    metrics: ['copper', 'refCopper', 'cuOreIn', 'cuScrapIn', 'cathodesOut', 'wireOut'],
    goods: ['2603', '7403', '740311', '7402', '7404', '7408', '7411'],
    links: ['critical-minerals', 'electricity', 'aluminium', 'batteries', 'solar', 'wind', 'nuclear'],
  },
  plastics: {
    name: 'Plastics',
    summary: 'Feedstocks · Polymer trade · Packaging · Recycling',
    metrics: ['resinOut', 'resinIn', 'peOut', 'peIn', 'ppOut', 'plasticScrapIn'],
    goods: [
      '3901',
      '3902',
      '3903',
      '3904',
      '3905',
      '3906',
      '3907',
      '3908',
      '3909',
      '3910',
      '3911',
      '3912',
      '3913',
      '3914',
      '3915',
      '3917',
      '3923',
    ],
    links: ['oil', 'natural-gas', 'agriculture'],
  },
  'critical-minerals': {
    name: 'Critical minerals',
    summary: 'Mine output · Refining concentration · Battery materials',
    metrics: ['cobalt', 'refCobalt', 'nickel', 'lithium', 'copper', 'refCopper', 'graphite', 'rareEarth'],
    goods: ['810520', '2822', '2604', '283691', '2603', '7403', '2504', '2846', '7502', '282520'],
    links: ['copper', 'aluminium', 'batteries', 'semiconductors', 'electricity'],
  },
  semiconductors: {
    name: 'Semiconductors',
    summary: 'Chip design · Foundries · Memory · Equipment · AI accelerators',
    metrics: ['8542', '854231', '854232', '3818', '848620', '848610'],
    goods: ['8542', '854231', '854232', '3818', '848620', '848610'],
    links: ['critical-minerals', 'electricity', 'robotics'],
  },
} as const
export const powerSectors = ['nuclear', 'solar', 'wind', 'batteries'] as const
export type PowerSector = (typeof powerSectors)[number]
export const isPowerSector = (slug: string): slug is PowerSector => powerSectors.some((k) => k === slug)
export const equipment = {
  solar: ['854143', 'module'],
  wind: ['850231', 'turbine'],
  batteries: ['850760', 'battery'],
  nuclear: ['840130', 'fuel'],
} as const
export const equipmentProducts = powerSectors
  .flatMap((s) => [...sectors[s].goods] as Product[])
  .filter(
    (code) =>
      ![...sectors.nuclear.goods, ...sectors.electricity.goods, ...sectors['critical-minerals'].goods].some(
        (k) => k === code,
      ),
  )
export type Sector = keyof typeof sectors
export type Metric = (typeof sectors)[Sector]['metrics'][number]
export type Product = (typeof sectors)[Sector]['goods'][number]
export const products: Record<Product, string> = {
  '252329': 'Portland cement, excluding white',
  '252310': 'Cement clinker',
  '252321': 'White Portland cement',
  '252330': 'Aluminous cement',
  '252390': 'Other hydraulic cements',
  '2520': 'Gypsum, anhydrite & plasters',
  '6810': 'Cement, concrete & artificial stone articles',
  '7601': 'Unwrought aluminium',
  '2606': 'Aluminium ores & concentrates',
  '2818': 'Aluminium oxide, artificial corundum & hydroxide',
  '7602': 'Aluminium waste & scrap',
  '7604': 'Aluminium bars, rods & profiles',
  '7605': 'Aluminium wire',
  '7606': 'Aluminium plates, sheets & strip',
  '7607': 'Aluminium foil',
  '740311': 'Refined copper cathodes & cathode sections',
  '7402': 'Unrefined copper & anodes for refining',
  '7404': 'Copper waste & scrap',
  '7408': 'Copper wire',
  '7411': 'Copper tubes & pipes',
  '3901': 'Ethylene polymers',
  '3902': 'Propylene & other olefin polymers',
  '3903': 'Styrene polymers',
  '3904': 'Vinyl chloride & other halogenated olefin polymers',
  '3905': 'Vinyl acetate & other vinyl polymers',
  '3906': 'Acrylic polymers',
  '3907': 'Polyesters, polyethers, epoxy resins & related polymers',
  '3908': 'Polyamides',
  '3909': 'Amino & phenolic resins and polyurethanes',
  '3910': 'Silicones',
  '3911': 'Petroleum resins & other specified polymers',
  '3912': 'Cellulose & chemical derivatives',
  '3913': 'Natural & modified natural polymers',
  '3914': 'Polymer ion exchangers',
  '3915': 'Plastic waste & scrap',
  '3917': 'Plastic tubes, pipes, hoses & fittings',
  '3923': 'Plastic packing articles & closures',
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
  '854142': 'PV cells outside modules',
  '280461': 'Silicon ≥99.99% · All uses',
  '850440': 'Static converters · All uses',
  '850511': 'Metal permanent magnets · All uses',
  '850300': 'Motor & generator parts · All uses',
  '850760': 'Lithium-ion batteries',
  '850710': 'Lead-acid starter batteries',
  '850720': 'Other lead-acid batteries',
  '850750': 'Nickel-metal hydride batteries',
  '850790': 'Battery parts',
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
  cement: ['Cement', 'Mt', 'Hydraulic cement production', 'USGS Yearbook'],
  cementPerson: ['Per person', 'kg', 'Cement production per resident · USGS ÷ World Bank population', 'USGS Yearbook'],
  clinkerIn: ['Clinker imports', 'Mt', 'Cement clinker imports', 'BACI'],
  clinkerOut: ['Clinker exports', 'Mt', 'Cement clinker exports', 'BACI'],
  cementIn: ['Cement imports', 'Mt', 'Hydraulic cement imports, excluding clinker', 'BACI'],
  cementOut: ['Cement exports', 'Mt', 'Hydraulic cement exports, excluding clinker', 'BACI'],
  aluminium: ['Primary metal', 'Mt', 'Primary aluminium production, excluding recycled metal', 'USGS Yearbook'],
  bauxite: ['Bauxite', 'Mt', 'Bauxite mine output · Wet-only reports omitted', 'USGS Yearbook'],
  alumina: ['Alumina', 'Mt', 'Alumina refinery output', 'USGS Yearbook'],
  alScrapIn: ['Scrap imports', 'Mt', 'Aluminium waste and scrap imports', 'BACI'],
  alOut: ['Metal exports', 'Mt', 'Unwrought aluminium exports, including alloys', 'BACI'],
  foilOut: ['Foil exports', 'kt', 'Aluminium foil exports', 'BACI'],
  cuOreIn: ['Ore imports', 'USD', 'Copper ore and concentrate imports', 'BACI'],
  cuScrapIn: ['Scrap imports', 'kt', 'Copper waste and scrap imports · Gross product mass', 'BACI'],
  cathodesOut: ['Cathode exports', 'kt', 'Refined copper cathode and cathode section exports', 'BACI'],
  wireOut: ['Wire exports', 'kt', 'Copper wire exports, including alloys', 'BACI'],
  resinOut: ['Polymer exports', 'USD', 'Exports of polymers in primary forms · HS 3901–3914', 'BACI'],
  resinIn: ['Polymer imports', 'USD', 'Imports of polymers in primary forms · HS 3901–3914', 'BACI'],
  peOut: ['Ethylene polymers out', 'Mt', 'Ethylene polymer exports · Primary forms', 'BACI'],
  peIn: ['Ethylene polymers in', 'Mt', 'Ethylene polymer imports · Primary forms', 'BACI'],
  ppOut: ['Propylene group out', 'Mt', 'Propylene and other olefin polymer exports · Primary forms', 'BACI'],
  plasticScrapIn: ['Scrap imports', 'Mt', 'Plastic waste and scrap imports', 'BACI'],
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
  solar: ['Generation', 'TWh', 'Gross solar electricity generated', 'UN'],
  wind: ['Generation', 'TWh', 'Gross wind electricity generated', 'UN'],
  solarShare: ['Power share', '%', 'Solar generation ÷ total generation', 'UN'],
  windShare: ['Power share', '%', 'Wind generation ÷ total generation', 'UN'],
  solarCapacity: [
    'Capacity',
    'GW',
    'Installed solar capacity · Photovoltaics and concentrated solar power',
    'IRENA · solar',
  ],
  windCapacity: ['Capacity', 'GW', 'Installed wind capacity · Onshore and offshore', 'IRENA · wind'],
  solarChange: [
    'Net change',
    'GW',
    'Change in solar capacity since previous year · Includes revisions',
    'IRENA · solar',
  ],
  windChange: ['Net change', 'GW', 'Change in wind capacity since previous year · Includes revisions', 'IRENA · wind'],
  moduleIn: ['Module imports', 'USD', 'Photovoltaic module imports · HS 854143', 'BACI'],
  moduleOut: ['Module exports', 'USD', 'Photovoltaic module exports · HS 854143', 'BACI'],
  turbineIn: ['Turbine imports', 'USD', 'Wind generating set imports · HS 850231', 'BACI'],
  turbineOut: ['Turbine exports', 'USD', 'Wind generating set exports · HS 850231', 'BACI'],
  batteryIn: ['Li-ion imports', 'USD', 'Lithium-ion accumulator imports · All uses · HS 850760', 'BACI'],
  batteryOut: ['Li-ion exports', 'USD', 'Lithium-ion accumulator exports · All uses · HS 850760', 'BACI'],
  fuelIn: ['Fuel imports', 'USD', 'Unirradiated fuel element imports · HS 840130', 'BACI'],
  fuelOut: ['Fuel exports', 'USD', 'Unirradiated fuel element exports · HS 840130', 'BACI'],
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
        transport: 'Transport',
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
  if (slug === 'batteries' && sectors['critical-minerals'].goods.some((k) => k === product))
    return marketMetric({ slug: 'critical-minerals', product })
  if (slug === 'nuclear' && product === '284410') return 'uranium'
  if (isPowerSector(slug) && equipment[slug][0] === product) return (equipment[slug][1] + 'Out') as Metric
  if (isProcess(slug)) return processMetrics[slug][product]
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

export const processes = ['cement', 'aluminium', 'copper', 'plastics'] as const
export type Process = (typeof processes)[number]
export const isProcess = (slug: string): slug is Process => processes.some((s) => s === slug)
export const processProducts = processes
  .flatMap((s) => [...sectors[s].goods] as Product[])
  .filter((code) => !sectors['critical-minerals'].goods.some((k) => k === code))
const processMetrics: Record<Process, Partial<Record<Product, Metric>>> = {
  cement: { '252310': 'clinkerIn', '252329': 'cement', '252321': 'cement', '252330': 'cement', '252390': 'cement' },
  aluminium: { '2606': 'bauxite', '2818': 'alumina', '7601': 'aluminium', '7602': 'alScrapIn', '7607': 'foilOut' },
  copper: { '2603': 'copper', '7403': 'refCopper', '740311': 'cathodesOut', '7404': 'cuScrapIn', '7408': 'wireOut' },
  plastics: { '3901': 'peOut', '3902': 'ppOut', '3915': 'plasticScrapIn' },
}
export const materialSectors = ['steel', 'fertilizers'] as const
export const materialProducts = materialSectors.flatMap((s) => [...sectors[s].goods] as Product[])
export function linkedProduct({ slug, metric, current }: { slug: Sector; metric: Metric; current?: Product }): Product {
  if (slug === 'nuclear' && metric === 'reactors') return '840130'
  if (isPowerSector(slug) && series[metric][3] === 'BACI') return equipment[slug][0]
  if (slug === 'cement' && metric === 'clinkerOut') return '252310'
  if (slug === 'plastics' && metric === 'peIn') return '3901'
  if (slug === 'fertilizers') return metric.startsWith('p') ? '3103' : metric.startsWith('k') ? '3104' : '3102'
  if (slug === 'steel') {
    if (metric === 'ironOre') return '2601'
    if (metric === 'scrapIn') return '7204'
    if (metric === 'steelPower') return current ?? '7208'
    return '7208'
  }
  const goods: readonly Product[] = sectors[slug].goods
  return (
    goods.find((product) => marketMetric({ slug, product }) === metric) ??
    (isProcess(slug) ? goods[0] : (current ?? goods[0]))
  )
}

// Use a smaller mass unit on individual labels. The colour key stays in the chart unit.
export function sectorQuantity(value: number | undefined, unit: string) {
  if (value != null && value > 0) {
    if (unit === 'Mt' && value < 0.001) return formatEnergy(value * 1e6, 't')
    if (unit === 'Mt' && value < 0.1) return formatEnergy(value * 1000, 'kt')
    if (unit === 'kt' && value < 0.1) return formatEnergy(value * 1000, 't')
    if (unit === '%' && value < 0.01) return '<0.01%'
  }
  return formatEnergy(value, unit)
}
