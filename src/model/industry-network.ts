import { sectorPath, type Metric, type TransportSector, type PowerSector } from './sector.ts'

export const studies = {
  kiln: 'https://www.iea.org/reports/cement-3',
  concrete:
    'https://gccassociation.org/wp-content/uploads/2019/10/GCCA_Guidelines_SustainabilityFramework_v04i_AMEND.pdf#page=10',
  slag: 'https://gccassociation.org/wp-content/uploads/2024/10/GCCA_Blended_Cement_and_SCM_Policy-1.pdf#page=3',
  coal: 'https://www.iea.org/files/4192696b-6518-4cfc-bb34-acc9312bf4b2/CoalinNetZeroTransitions.pdf#page=111',
  bauxite: 'https://international-aluminium.org/landing/aluminium-carbon-footprint-faqs/',
  smelter:
    'https://international-aluminium.org/resources/development-of-the-aluminum-industry-and-technology-in-china/',
  recycle: 'https://international-aluminium.org/landing/aluminium-facts/',
  aluminium: 'https://pubs.usgs.gov/periodicals/mcs2025/mcs2025-aluminum.pdf#page=1',
  copper: 'https://www.iea.org/reports/copper-2',
  cables:
    'https://www.iea.org/files/70f2de45-6d84-4e07-bfd0-93833e205c81/ElectricityGridsandSecureEnergyTransitions.pdf#page=24',
  plastics:
    'https://plasticseurope.org/nl/wp-content/uploads/sites/6/2025/11/PE_TheFacts_25_digital-1pager-scrollable.pdf#page=1',
  cracker:
    'https://www.basf.com/global/en/who-we-are/organization/locations/europe/german-sites/ludwigshafen/the-site/production/the-production-verbund/Steamcracker',
  ethane:
    'https://corporate.exxonmobil.com/news/news-releases/2018/0726_exxonmobil-starts-up-new-ethane-cracker-in-baytown-texas',
  steel: 'https://worldsteel.org/about-steel/raw-materials/',
  ammonia: 'https://www.iea.org/reports/ammonia-technology-roadmap/executive-summary',
}
export function supplyPath({ id, slug, metric }: { id: string; slug: string; metric?: Metric }) {
  return sectorPath(slug, id) + (metric ? (id === 'WLD' ? '?' : '&') + 'measure=' + metric : '')
}

// These are process links. Only the observations attached to nodes have magnitudes.
export const inputs = [
  ['ironOre', 'Iron ore', 'steel', 'ironOre'],
  ['coal', 'Coal', 'coal', 'coalProd'],
  ['limestone', 'Limestone', 'cement', undefined],
  ['electricity', 'Electricity', 'electricity', 'power'],
  ['bauxite', 'Bauxite', 'aluminium', 'bauxite'],
  ['cuOre', 'Copper ore', 'copper', 'copper'],
  ['oil', 'Oil', 'oil', undefined],
  ['natural-gas', 'Natural gas', 'natural-gas', 'gasProd'],
] as const
export const uses = ['Construction', 'Transport', 'Power grids', 'Packaging', 'Agriculture', 'Health care'] as const
export const powerInputs = [
  ['uranium', 'Uranium', 'nuclear', 'uranium'],
  ['tower', 'Steel', 'steel', 'crudeSteel'],
  ['foundation', 'Cement', 'cement', 'cement'],
  ['wire', 'Copper', 'copper', 'refCopper'],
  ['pvSilicon', 'Silicon', 'solar', undefined],
  ['frame', 'Aluminium', 'aluminium', 'aluminium'],
  ['lithium', 'Lithium', 'critical-minerals', 'lithium'],
  ['graphite', 'Graphite', 'critical-minerals', 'graphite'],
] as const
const powerUses = ['District heat', 'Grid electricity', 'Storage', 'Vehicles'] as const
const mobilityInputs = [
  ['shipSteel', 'Steel', 'steel', 'crudeSteel'],
  ['roadMetal', 'Aluminium', 'aluminium', 'aluminium'],
  ['traction', 'Copper', 'copper', 'refCopper'],
  ['petroleum', 'Oil', 'oil', undefined],
  ['roadCells', 'Batteries', 'batteries', 'batteryOut'],
  ['motors', 'Electricity', 'electricity', 'power'],
  ['autoChips', 'Chips', 'semiconductors', '8542'],
] as const
const mobilityUses = ['Containers', 'Bulk goods', 'Passengers', 'Vehicles carried'] as const
type Link = {
  slug:
    | TransportSector
    | PowerSector
    | 'steel'
    | 'cement'
    | 'aluminium'
    | 'copper'
    | 'plastics'
    | 'fertilizers'
    | 'medicine'
  metric: Metric
  feed: (typeof inputs | typeof powerInputs | typeof mobilityInputs)[number][0][]
  uses: (typeof uses | typeof powerUses | typeof mobilityUses)[number][]
  note: string
  source: string
}
export const routes: Link[] = [
  {
    slug: 'steel',
    metric: 'crudeSteel',
    feed: ['ironOre', 'coal', 'electricity'],
    uses: ['Construction', 'Transport', 'Power grids'],
    note: 'Blast furnaces use coke to reduce iron ore. Electric furnaces can remelt scrap.',
    source: studies.steel,
  },
  {
    slug: 'cement',
    metric: 'cement',
    feed: ['limestone', 'coal', 'electricity'],
    uses: ['Construction', 'Power grids'],
    note: 'Kilns can burn coal to make clinker. Mills use electricity to grind it into cement.',
    source: studies.coal,
  },
  {
    slug: 'aluminium',
    metric: 'aluminium',
    feed: ['bauxite', 'electricity'],
    uses: ['Transport', 'Power grids', 'Packaging', 'Construction'],
    note: 'Smelters use electricity to turn refined alumina into primary metal.',
    source: studies.smelter,
  },
  {
    slug: 'copper',
    metric: 'refCopper',
    feed: ['cuOre', 'electricity'],
    uses: ['Construction', 'Power grids', 'Transport'],
    note: 'Refineries can use electricity to purify copper for wire and cables.',
    source: 'https://pubs.usgs.gov/periodicals/mcs2025/mcs2025-copper.pdf',
  },
  {
    slug: 'plastics',
    metric: 'resinOut',
    feed: ['oil', 'natural-gas'],
    uses: ['Construction', 'Packaging', 'Power grids', 'Health care'],
    note: 'Crackers turn oil-derived naphtha or gas-derived ethane into building blocks for plastics.',
    source: studies.cracker,
  },
  {
    slug: 'medicine',
    metric: 'medOut',
    feed: ['oil'],
    uses: ['Health care'],
    note: 'Many drug substances are built from petrochemical intermediates, and bags, pens and blisters from polymers.',
    source: 'https://www.ema.europa.eu/en/human-regulatory-overview/research-development/scientific-guidelines/quality-guidelines',
  },
  {
    slug: 'fertilizers',
    metric: 'nProd',
    feed: ['natural-gas', 'coal'],
    uses: ['Agriculture'],
    note: 'Nitrogen fertilizer plants need ammonia. Gas and coal are the main sources of its hydrogen.',
    source: studies.ammonia,
  },
]

const heat = 'https://www.iea.org/reports/the-path-to-a-new-era-for-nuclear-energy/status-of-nuclear-energy/'
const flexibility = 'https://www.iea.org/reports/electricity-2026/flexibility'
export const windParts =
  'https://www.energy.gov/sites/default/files/2022-02/Wind%20Supply%20Chain%20Report%20-%20Final%202.25.22.pdf#page=16'
export const pvParts =
  'https://www.energy.gov/sites/default/files/2023-02/Building_a_Bridge_to_a_More_Robust_and_Secure_Solar_Energy_Supply_Chain.pdf#page=7'
export const cells =
  'https://www.iea.org/files/ef5e9b70-3374-4caa-ba9d-19c72253bfc4/GlobalCriticalMineralsOutlook2025.pdf#page=59'
export const powerRoutes: Link[] = [
  {
    slug: 'nuclear',
    metric: 'reactors',
    feed: ['uranium', 'tower', 'foundation', 'wire'],
    uses: ['District heat', 'Grid electricity'],
    note: 'Reactors produce heat. Some plants also supply local heating networks alongside electricity.',
    source: heat,
  },
  {
    slug: 'wind',
    metric: 'wind',
    feed: ['tower', 'foundation', 'wire'],
    uses: ['Grid electricity', 'Storage'],
    note: 'Onshore turbines typically stand on reinforced concrete. Generators and cables use copper.',
    source: windParts,
  },
  {
    slug: 'solar',
    metric: 'solar',
    feed: ['pvSilicon', 'frame', 'wire'],
    uses: ['Grid electricity', 'Storage'],
    note: 'Manufacturers slice silicon into wafers, turn wafers into cells and connect cells inside modules.',
    source: pvParts,
  },
  {
    slug: 'batteries',
    metric: 'batteryOut',
    feed: ['lithium', 'graphite', 'wire'],
    uses: ['Grid electricity', 'Storage', 'Vehicles'],
    note: 'Lithium-ion cells serve vehicles and stationary storage. Export values cover all uses.',
    source: cells,
  },
]
const ships = 'https://unctad.org/system/files/official-document/rmt2025_en.pdf'
const cars = 'https://www.iea.org/reports/global-ev-outlook-2026/'
const rail = 'https://uic.org/media-files/2026-10/Table_2024.pdf'
const air =
  'https://www.iata.org/en/iata-repository/publications/economic-reports/global-outlook-for-air-transport-june-2026/'
export const transportRoutes: Link[] = [
  {
    slug: 'shipping',
    metric: 'containers',
    feed: ['shipSteel', 'petroleum'],
    uses: ['Containers', 'Bulk goods', 'Vehicles carried', 'Passengers'],
    note: 'Ports count containers in twenty-foot equivalents. A transfer between ships can count the same box twice.',
    source: 'https://data.worldbank.org/indicator/IS.SHP.GOOD.TU',
  },
  {
    slug: 'railways',
    metric: 'railKm',
    feed: ['shipSteel', 'traction', 'petroleum', 'motors'],
    uses: ['Containers', 'Bulk goods', 'Passengers', 'Vehicles carried'],
    note: 'Route length counts a double-track line once. Passenger-km and tonne-km measure how much it carries.',
    source: 'https://data.worldbank.org/indicator/IS.RRS.TOTL.KM',
  },
  {
    slug: 'automotive',
    metric: 'vehicles',
    feed: ['shipSteel', 'roadMetal', 'traction', 'petroleum', 'roadCells', 'motors', 'autoChips'],
    uses: ['Passengers', 'Bulk goods', 'Containers'],
    note: 'Car and truck production draws on metals and chips. Electric vehicles also depend on cells and charging networks.',
    source: cars,
  },
  {
    slug: 'aviation',
    metric: 'airPassengers',
    feed: ['roadMetal', 'petroleum', 'autoChips'],
    uses: ['Passengers', 'Containers'],
    note: 'Airlines carry freight in dedicated aircraft and in the holds of passenger flights.',
    source: air,
  },
]
export const applications: Record<
  (typeof uses | typeof powerUses | typeof mobilityUses)[number],
  [string, string, string]
> = {
  Containers: [
    'shipping',
    'Ports transfer freight between ships, trains and trucks. Air cargo uses its own containers.',
    ships,
  ],
  'Bulk goods': ['railways', 'Bulk cargo can travel from mine to port by train or truck, then by ship.', rail],
  Passengers: ['aviation', 'Airlines and rail operators report different measures of passenger traffic.', air],
  'Vehicles carried': [
    'automotive',
    'Vehicles can travel from factories by rail and cross oceans on roll-on, roll-off ships.',
    ships,
  ],
  'District heat': [
    'nuclear',
    'Some reactors supply heat to nearby buildings through district heating networks.',
    heat,
  ],
  'Grid electricity': [
    'electricity',
    'Generators supply electricity. Batteries return previously stored energy to the grid.',
    flexibility,
  ],
  Storage: ['batteries', 'Batteries can move wind and solar energy into hours of higher demand.', flexibility],
  Vehicles: ['automotive', 'Electric vehicles use cells assembled into battery packs.', cells],
  'Power grids': [
    'electricity',
    'Steel and concrete support power lines. Aluminium and copper carry current. Polymers insulate cables.',
    studies.cables,
  ],
  Agriculture: [
    'agriculture',
    'Plants use nitrogen to grow. Fertilizer producers supply it in compounds made from ammonia.',
    studies.ammonia,
  ],
  'Health care': [
    'medicine',
    'Medicines, vaccines and devices reach patients through hospitals and pharmacies.',
    'https://www.who.int/publications/i/item/B09474',
  ],
  Packaging: [
    'plastics',
    'Plastic containers and aluminium foil are separate markets. Compare packaging trade with foil exports.',
    studies.aluminium,
  ],
  Construction: [
    'housing',
    'Cement binds concrete. Steel reinforces it. Buildings also need wiring, fittings and pipes.',
    studies.concrete,
  ],
  Transport: [
    'transport',
    'Vehicle makers use steel and aluminium for structures and copper for wiring.',
    studies.aluminium,
  ],
}
export function traceSupply(focus: string) {
  const power =
    powerRoutes.some((r) => r.slug === focus) ||
    powerInputs.some((i) => i[0] === focus) ||
    powerUses.some((u) => u === focus)
  const transport =
    transportRoutes.some((r) => r.slug === focus) ||
    mobilityInputs.some((i) => i[0] === focus) ||
    mobilityUses.some((u) => u === focus)
  const feed = transport ? mobilityInputs : power ? powerInputs : inputs,
    ends = transport ? mobilityUses : power ? powerUses : uses,
    paths = transport ? transportRoutes : power ? powerRoutes : routes
  const input = feed.find(([key]) => key === focus)
  const use = ends.find((label) => label === focus)
  const material = paths.find((r) => r.slug === focus) ?? paths[0]
  const selected = paths.filter((r) =>
    input ? r.feed.includes(input[0]) : use ? r.uses.includes(use) : r === material,
  )
  return {
    input,
    use,
    selected,
    material: input || use ? undefined : material,
    power,
    transport,
    inputs: feed,
    uses: ends,
    routes: paths,
  }
}

// Reference intensities applied to output, never observed domestic consumption.
export function inputExample({ slug, row }: { slug: string; row: Record<string, number> }) {
  if (slug === 'aluminium' && row.aluminium > 0)
    return { quantity: row.aluminium * 13.448, unit: 'TWh', source: studies.smelter }
  if (slug === 'cement' && row.cement > 0)
    return { quantity: row.cement * 0.71 * 3.6, unit: 'PJ', source: studies.kiln }
}
