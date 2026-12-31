import { unSource, formatEnergy } from './energy.ts'
import { baci } from './trade-products.ts'
import { pageTitle } from './page-title.ts'
import { subjectAt } from './subjects.ts'
export const mcs = 'https://data.usgs.gov/datacatalog/data/USGS%3A69837e43b66b01367d7ec7c7'
export const yearbook = 'https://data.usgs.gov/datacatalog/data/USGS%3A6a8490171ba49b3133cd8055'
export const steelBook = (edition: number) =>
  'https://worldsteel.org/data/world-steel-in-figures/world-steel-in-figures-' + edition + '/'
export const nutrientArchive =
  'https://bulks-faostat.fao.org/production/Inputs_FertilizersNutrient_E_All_Data_(Normalized).zip'
export const transportIndicators = {
  railKm: 'IS.RRS.TOTL.KM',
  railFreight: 'IS.RRS.GOOD.MT.K6',
  railPassengers: 'IS.RRS.PASG.KM',
  airPassengers: 'IS.AIR.PSGR',
  airFreight: 'IS.AIR.GOOD.MT.K1',
  departures: 'IS.AIR.DPRT',
  containers: 'IS.SHP.GOOD.TU',
} as const
export const healthIndicators = {
  healthSpend: 'SH.XPD.CHEX.PC.CD',
  oopShare: 'SH.XPD.OOPC.CH.ZS',
  vaccinated: 'SH.IMM.IDPT',
  childRate: 'SH.DYN.MORT',
  lifeYears: 'SP.DYN.LE00.IN',
} as const
const wb = 'https://data.worldbank.org/indicator/'
export const sources = {
  OICA: 'https://oica.net/wp-content/uploads/2025/10/By-country-region-2024.pdf#page=1',
  IEA: 'https://ourworldindata.org/grapher/electric-car-sales-share',
  'Rail km': wb + transportIndicators.railKm,
  'Rail freight': wb + transportIndicators.railFreight,
  'Rail passengers': wb + transportIndicators.railPassengers,
  UIC: 'https://uic.org/media-files/2026-10/Table_2024.pdf',
  'ICAO · passengers': wb + transportIndicators.airPassengers,
  'ICAO · freight': wb + transportIndicators.airFreight,
  'ICAO · departures': wb + transportIndicators.departures,
  UNCTAD: wb + transportIndicators.containers,
  worldsteel: steelBook(2025),
  'worldsteel 2026': steelBook(2026),
  FAOSTAT: 'https://www.fao.org/faostat/en/#data/RFN',
  UN: unSource,
  USGS: mcs,
  'USGS Vol. III': yearbook,
  'USGS Yearbook': yearbook,
  BACI: baci,
  'Health spending': wb + healthIndicators.healthSpend,
  'Out-of-pocket': wb + healthIndicators.oopShare,
  'DTP3 coverage': wb + healthIndicators.vaccinated,
  'Child mortality': wb + healthIndicators.childRate,
  'Life expectancy': wb + healthIndicators.lifeYears,
  'IRENA · solar': 'https://ourworldindata.org/grapher/installed-solar-pv-capacity',
  'IRENA · wind': 'https://ourworldindata.org/grapher/cumulative-installed-wind-energy-capacity-gigawatts',
}
export const sectors = {
  shipping: {
    name: 'Shipping',
    summary: 'Ports · Chokepoints · Container lines · Shipbuilding',
    metrics: ['containers', 'marineFuel', 'shipOut', 'shipIn', 'tankerOut', 'cargoOut'],
    goods: ['8901', '890120', '890190', '890130', '890110', '8609'],
    links: ['oil', 'steel', 'agriculture', 'automotive', 'railways', 'aviation'],
  },
  automotive: {
    name: 'Cars',
    summary: 'Vehicle production · Electric cars · Assemblers · Components',
    metrics: ['vehicles', 'evShare', 'carOut', 'carIn', 'evOut', 'partOut'],
    goods: ['8703', '870380', '870360', '870370', '8704', '8702', '8708', '4011', '850760'],
    links: ['batteries', 'steel', 'aluminium', 'copper', 'oil', 'semiconductors', 'shipping'],
  },
  aviation: {
    name: 'Aviation',
    summary: 'Aircraft & engines · Passenger traffic · Freight · Jet fuel',
    metrics: ['airPassengers', 'airFreight', 'departures', 'jetFuel', 'planeOut', 'planeIn'],
    goods: ['880240', '880230', '880730', '841112', '841191', '880720'],
    links: ['oil', 'aluminium', 'semiconductors', 'railways', 'shipping'],
  },
  railways: {
    name: 'Railways',
    summary: 'Route length · Passengers · Freight · Rolling stock',
    metrics: ['railKm', 'railFreight', 'railPassengers', 'railOut', 'railIn', 'railParts'],
    goods: ['8601', '8602', '8603', '8605', '8606', '8607', '7302'],
    links: ['steel', 'electricity', 'batteries', 'copper', 'shipping', 'aviation'],
  },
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
    links: ['nuclear', 'solar', 'wind', 'batteries', 'natural-gas', 'critical-minerals', 'railways'],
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
    links: ['critical-minerals', 'copper', 'electricity', 'solar', 'wind', 'automotive', 'railways'],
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
    links: ['coal', 'electricity', 'natural-gas', 'wind', 'nuclear', 'automotive', 'railways', 'shipping'],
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
    links: ['electricity', 'copper', 'critical-minerals', 'solar', 'aviation', 'automotive'],
  },
  copper: {
    name: 'Copper',
    summary: 'Mines · Refineries · Scrap · Cathodes · Wire',
    metrics: ['copper', 'refCopper', 'cuOreIn', 'cuScrapIn', 'cathodesOut', 'wireOut'],
    goods: ['2603', '7403', '740311', '7402', '7404', '7408', '7411'],
    links: [
      'critical-minerals',
      'electricity',
      'aluminium',
      'batteries',
      'solar',
      'wind',
      'nuclear',
      'automotive',
      'railways',
    ],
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
    links: ['copper', 'aluminium', 'batteries', 'semiconductors', 'electricity', 'automotive'],
  },
  medicine: {
    name: 'Medicine',
    summary: 'Medicines · Vaccines · Devices · Spending & outcomes',
    metrics: ['medOut', 'medIn', 'vaccineOut', 'healthSpend', 'oopShare', 'vaccinated', 'childRate', 'lifeYears'],
    goods: ['3004', '3002', '3003', '3006', '3005', '3001', '2941', '2937', '9018', '9021', '9022', '3822'],
    links: ['plastics', 'agriculture', 'nuclear', 'semiconductors', 'oil'],
  },
  semiconductors: {
    name: 'Chips',
    summary: 'Chip design · Foundries · Memory · Equipment · AI accelerators',
    metrics: ['8542', '854231', '854232', '3818', '848620', '848610'],
    goods: ['8542', '854231', '854232', '3818', '848620', '848610'],
    links: ['critical-minerals', 'electricity', 'robotics', 'automotive', 'aviation'],
  },
} as const
export const transportSectors = ['shipping', 'automotive', 'aviation', 'railways'] as const
export type TransportSector = (typeof transportSectors)[number]
export const isTransportSector = (slug: string): slug is TransportSector => transportSectors.some((k) => k === slug)
export const transportProducts: Product[] = transportSectors
  .flatMap((k) => [...sectors[k].goods] as Product[])
  .filter((code) => code !== '850760')
export const medicineProducts: Product[] = [...sectors.medicine.goods]
// World Bank rail series end in 2021, but China has no freight after 2019 and South Korea, Japan and
// Germany drop out of passenger traffic. Countries are compared in the last year with the large networks.
export const metricYear = (metric: Metric) =>
  metric === 'railKm'
    ? 2021
    : ['railFreight', 'railPassengers'].includes(metric)
      ? 2019
      : ['airPassengers', 'airFreight', 'departures', 'healthSpend', 'oopShare'].includes(metric)
        ? 2023
        : 2024
type WorldTotal = { source: keyof typeof sources; from: number; year: number; countriesTo: number; gap: string }
const uic = { source: 'UIC', from: 2004, year: 2024, countriesTo: 2021 } as const
// Measures whose world total has its own publisher. Adding up the reporting countries
// would show a fall each time a large network leaves the series.
export const worldTotals: Partial<Record<Metric, WorldTotal>> = {
  railKm: { ...uic, gap: 'Japan, Brazil and Australia are missing.' },
  railFreight: { ...uic, gap: 'Later years lack China.' },
  railPassengers: { ...uic, gap: 'Later years lack South Korea, then Japan and Germany.' },
}
export const measureYear = ({ metric, id }: { metric: Metric; id: string }) =>
  (id === 'WLD' ? worldTotals[metric]?.year : undefined) ?? metricYear(metric)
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
  '8901': 'Passenger and cargo vessels',
  '890120': 'Tankers',
  '890190': 'Other cargo and mixed vessels',
  '890130': 'Refrigerated vessels',
  '890110': 'Passenger ships and ferries',
  '8609': 'Intermodal freight containers',
  '8703': 'Passenger vehicles',
  '870380': 'Electric-only passenger vehicles',
  '870360': 'Petrol plug-in hybrids',
  '870370': 'Diesel plug-in hybrids',
  '8704': 'Goods vehicles',
  '8702': 'Buses and other large passenger vehicles',
  '8708': 'Vehicle parts and accessories',
  '4011': 'New pneumatic tyres · All uses',
  '880240': 'Aircraft over 15 t unladen',
  '880230': 'Aircraft over 2 t to 15 t unladen',
  '880730': 'Other aeroplane and helicopter parts',
  '841112': 'Turbojets over 25 kN',
  '841191': 'Turbojet and turboprop parts',
  '880720': 'Landing gear and parts',
  '8601': 'Electric locomotives',
  '8602': 'Other locomotives and tenders',
  '8603': 'Self-propelled railcars and trams',
  '8605': 'Passenger coaches and service cars',
  '8606': 'Rail freight wagons',
  '8607': 'Rail vehicle parts',
  '7302': 'Steel track material',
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
  '3004': 'Medicines in doses or retail packs',
  '3002': 'Vaccines, blood & cultures',
  '3003': 'Medicines in bulk, unpackaged',
  '3006': 'Sutures, contrast media & kits',
  '3005': 'Dressings & bandages',
  '3001': 'Glands, organ extracts & heparin',
  '2941': 'Antibiotics in bulk',
  '2937': 'Hormones & analogues in bulk',
  '9018': 'Medical & surgical instruments',
  '9021': 'Orthopaedic & prosthetic appliances',
  '9022': 'X-ray & other radiation apparatus',
  '3822': 'Diagnostic & laboratory reagents',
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
  vehicles: ['Production', 'M units', 'Motor vehicles produced · Coverage varies by country', 'OICA'],
  evShare: ['EV sales share', '%', 'Battery-electric and plug-in hybrid share of new car sales', 'IEA'],
  carOut: ['Car exports', 'USD', 'Passenger vehicle exports · HS 8703', 'BACI'],
  carIn: ['Car imports', 'USD', 'Passenger vehicle imports · HS 8703', 'BACI'],
  evOut: ['Electric exports', 'USD', 'Electric-only passenger vehicle exports · Included in car exports', 'BACI'],
  partOut: ['Parts exports', 'USD', 'Motor vehicle parts and accessories exported · HS 8708', 'BACI'],
  containers: ['Port traffic', 'M TEU', 'Containers handled at ports · Million twenty-foot equivalents', 'UNCTAD'],
  marineFuel: ['Marine fuel', 'PJ', 'Petroleum products supplied to international shipping', 'UN'],
  shipOut: ['Ship exports', 'USD', 'Passenger and cargo ship exports · HS 8901', 'BACI'],
  shipIn: ['Ship imports', 'USD', 'Passenger and cargo ship imports · HS 8901', 'BACI'],
  tankerOut: ['Tanker exports', 'USD', 'Tanker exports · Included in ship exports', 'BACI'],
  cargoOut: ['Other cargo', 'USD', 'Other cargo and mixed vessel exports · HS 890190', 'BACI'],
  airPassengers: ['Passengers', 'M trips', 'Passengers carried by nationally registered airlines', 'ICAO · passengers'],
  airFreight: [
    'Air freight',
    'bn t-km',
    'Freight carried by nationally registered airlines · Billion tonne-km',
    'ICAO · freight',
  ],
  departures: [
    'Departures',
    'k flights',
    'Departures by nationally registered airlines · Thousands',
    'ICAO · departures',
  ],
  jetFuel: ['Aviation fuel', 'PJ', 'Petroleum products supplied to international aviation', 'UN'],
  planeOut: ['Aircraft exports', 'USD', 'Aircraft over 15 t unladen exported · HS 880240', 'BACI'],
  planeIn: ['Aircraft imports', 'USD', 'Aircraft over 15 t unladen imported · HS 880240', 'BACI'],
  railKm: ['Network', 'km', 'Rail route length', 'Rail km'],
  railFreight: ['Rail freight', 'bn t-km', 'Billion tonne-kilometres', 'Rail freight'],
  railPassengers: ['Passengers', 'bn p-km', 'Billion passenger-kilometres', 'Rail passengers'],
  railOut: ['Railcar exports', 'USD', 'Self-propelled railcar and tram exports · HS 8603', 'BACI'],
  railIn: ['Railcar imports', 'USD', 'Self-propelled railcar and tram imports · HS 8603', 'BACI'],
  railParts: ['Parts exports', 'USD', 'Rail vehicle parts exported · HS 8607', 'BACI'],
  clinkerIn: ['Clinker imports', 'Mt', 'Cement clinker imports', 'BACI'],
  clinkerOut: ['Clinker exports', 'Mt', 'Cement clinker exports', 'BACI'],
  cementIn: ['Cement imports', 'Mt', 'Hydraulic cement imports, excluding clinker', 'BACI'],
  cementOut: ['Cement exports', 'Mt', 'Hydraulic cement exports, excluding clinker', 'BACI'],
  aluminium: ['Primary metal', 'Mt', 'Primary aluminium production, excluding recycled metal', 'USGS Yearbook'],
  bauxite: ['Bauxite', 'Mt', 'Bauxite mine output · Dry weight where reported', 'USGS Yearbook'],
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
  ironOre: ['Iron ore', 'Mt', 'Usable iron ore mined, actual weight', 'USGS Yearbook'],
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
  medOut: ['Medicine exports', 'USD', 'Pharmaceutical exports · HS chapter 30', 'BACI'],
  medIn: ['Medicine imports', 'USD', 'Pharmaceutical imports · HS chapter 30', 'BACI'],
  vaccineOut: ['Vaccines & blood', 'USD', 'Exports of blood products, vaccines and cultures · HS 3002', 'BACI'],
  healthSpend: ['Health spending', 'USD', 'Current health spending per person · Current US dollars', 'Health spending'],
  oopShare: ['Paid out of pocket', '%', 'Household out-of-pocket share of current health spending', 'Out-of-pocket'],
  vaccinated: [
    'DTP3 coverage',
    '%',
    'Children aged 12–23 months immunised against diphtheria, tetanus and pertussis',
    'DTP3 coverage',
  ],
  childRate: ['Child deaths', 'per 1,000', 'Deaths before age five per 1,000 live births', 'Child mortality'],
  lifeYears: ['Life expectancy', 'years', 'Life expectancy at birth, both sexes', 'Life expectancy'],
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
// FAOSTAT marks each value A official, E estimated, I imputed, P provisional or X external. One letter per year from 2000.
export const firstFlag = 2000
export type Dataset = {
  history: Record<string, Annual>
  trade: Record<string, SectorTrade>
  flags?: Record<string, Record<string, string>>
}
export const sectorFile = (id: string) => '/atlas/sectors/' + id + '.json'
const sectorHome = (slug: string) => (slug === 'robotics' ? '/technologies/robotics/' : '/industries/' + slug + '/')
/** The title of an industry's page, and nothing for a word that is not one. */
export function sectorName(slug: string) {
  const path = sectorHome(slug)
  return subjectAt({ path }) && pageTitle({ path })
}
export function sectorPath(slug: string, id: string) {
  const chosen = id === 'WLD' || slug === 'robotics' ? '' : '?country=' + id + (slug === 'energy' ? '#balance' : '')
  return sectorHome(slug) + chosen
}

export function sectorSelection({
  slug,
  places,
  query,
}: {
  slug: Sector
  places: readonly { id: string }[]
  query: URLSearchParams
}) {
  const keys: readonly Metric[] = sectors[slug].metrics,
    goods: readonly Product[] = sectors[slug].goods
  const key = query.get('measure'),
    code = query.get('product'),
    country = query.get('country')
  const good = goods.find((p) => p === code) ?? goods.find((p) => p.slice(0, 4) === code)
  const metric = keys.find((m) => m === key) ?? (good ? marketMetric({ slug, product: good }) : undefined) ?? keys[0]
  return {
    id: places.find((p) => p.id === country)?.id ?? 'WLD',
    metric,
    product: good ?? linkedProduct({ slug, metric }),
  }
}
export function mineralPath({ id, mineral }: { id: string; mineral: string }) {
  const params = new URLSearchParams({ mineral })
  if (id !== 'WLD') params.set('country', id)
  else if (mineral === 'uranium') params.set('country', 'AUS')
  if (mineral === 'uranium') params.set('cost', '130')
  return '/planet/minerals/?' + params + (mineral === 'uranium' ? '#mineral-map' : '')
}

export function marketMetric({ slug, product }: { slug: Sector; product: Product }): Metric | undefined {
  if (isTransportSector(slug))
    return (
      {
        '8901': 'shipOut',
        '890120': 'tankerOut',
        '890190': 'cargoOut',
        '8703': 'carOut',
        '870380': 'evOut',
        '8708': 'partOut',
        '880240': 'planeOut',
        '8603': 'railOut',
        '8607': 'railParts',
      } as Partial<Record<Product, Metric>>
    )[product]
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
  if (slug === 'medicine') {
    if (product === '3002') return 'vaccineOut'
    return product.startsWith('30') ? 'medOut' : undefined
  }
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
  if (isTransportSector(slug)) {
    if (metric === 'railIn') return '8603'
    return sectors[slug].goods.find((product) => marketMetric({ slug, product }) === metric) ?? sectors[slug].goods[0]
  }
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

/** The electricity or the gas behind a share, for the same country and year. Sales of electric cars and doses are not in the data. */
export function amountBehind({ row, metric }: { row: Partial<Record<Metric, number>>; metric: Metric }): { value: number; unit: string } | undefined {
  if (metric === 'gasRatio') return row.gasIn == null && row.gasOut == null ? undefined : { value: (row.gasIn ?? 0) - (row.gasOut ?? 0), unit: series.gasIn[1] }
  const counted = metric === 'solarShare' ? 'solar' : metric === 'windShare' ? 'wind' : metric === 'nuclearShare' ? 'reactors' : undefined
  const value = counted && row[counted]
  return value == null || counted === undefined ? undefined : { value: value, unit: series[counted][1] }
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
