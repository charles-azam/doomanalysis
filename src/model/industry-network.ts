import { sectorPath, type Metric } from './sector.ts'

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
export const uses = ['Construction', 'Transport', 'Power grids', 'Packaging', 'Agriculture'] as const
type Link = {
  slug: 'steel' | 'cement' | 'aluminium' | 'copper' | 'plastics' | 'fertilizers'
  metric: Metric
  feed: (typeof inputs)[number][0][]
  uses: (typeof uses)[number][]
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
    uses: ['Construction', 'Packaging', 'Power grids'],
    note: 'Crackers turn oil-derived naphtha or gas-derived ethane into building blocks for plastics.',
    source: studies.cracker,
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

export const applications: Record<(typeof uses)[number], [string, string, string]> = {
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
  Packaging: [
    'plastics',
    'Plastic containers and aluminium foil are separate markets. Compare packaging trade with foil exports.',
    studies.aluminium,
  ],
  Construction: [
    'cement',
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
  const input = inputs.find(([key]) => key === focus)
  const use = uses.find((label) => label === focus)
  const material = routes.find((r) => r.slug === focus)
  const selected = routes.filter((r) =>
    input ? r.feed.includes(input[0]) : use ? r.uses.includes(use) : r === (material ?? routes[0]),
  )
  return { input, use, selected, material: input || use ? undefined : (material ?? routes[0]) }
}

// Reference intensities applied to output, never observed domestic consumption.
export function inputExample({ slug, row }: { slug: string; row: Record<string, number> }) {
  if (slug === 'aluminium' && row.aluminium > 0)
    return { quantity: row.aluminium * 13.448, unit: 'TWh', source: studies.smelter }
  if (slug === 'cement' && row.cement > 0)
    return { quantity: row.cement * 0.71 * 3.6, unit: 'PJ', source: studies.kiln }
}
