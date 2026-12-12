// Diagrams are selected, documented input paths. An edge never carries a quantity.
const references = {
  semiconductor: ['OECD · Mapping the semiconductor value chain, §2', 'https://www.oecd.org/content/dam/oecd/en/publications/reports/2025/06/mapping-the-semiconductor-value-chain_5ba52971/4154cdbf-en.pdf#page=9'],
  capacity: ['OECD · The chip landscape, fig. 1', 'https://www.oecd.org/content/dam/oecd/en/publications/reports/2025/12/the-chip-landscape_27ef5d87/02dbd028-en.pdf#page=14'],
  packaging: ['NIST · CHIPS Program Office, January 2025', 'https://www.nist.gov/system/files/documents/2025/01/10/The%20CHIPS%20Program%20Office%20Vision%20for%20Success%20-%20Two%20Years%20Later.pdf#page=4'],
  servers: ['IEA · Energy demand from AI', 'https://www.iea.org/reports/energy-and-ai/energy-demand-from-aI'],
  centres: ['IEA · Energy and AI, 2025', 'https://www.iea.org/reports/energy-and-ai/executive-summary'],
  energy: ['U.S. EIA · Electricity generation', 'https://www.eia.gov/energyexplained/electricity/how-electricity-is-generated.php'],
  delivery: ['U.S. EIA · Delivery to consumers', 'https://www.eia.gov/energyexplained/electricity/delivery-to-consumers.php'],
  crudeTrade: ['U.S. EIA · Domestic and exported crude', 'https://www.eia.gov/tools/faqs/faq.php?id=268&t=6'],
  oilTrade: ['U.S. EIA · Imported crude and product exports', 'https://www.eia.gov/tools/faqs/faq.php?id=32&t=11'],
  refining: ['U.S. EIA · Refinery inputs and outputs', 'https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-inputs-and-outputs.php'],
  refineryGas: ['U.S. EIA · Refinery fuel and hydrogen, tables 10a–b', 'https://www.eia.gov/petroleum/refinerycapacity/table10.pdf'],
  distillation: ['U.S. EIA · Operable refinery capacity', 'https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-refinery-rankings.php'],
  solar: ['U.S. DOE · Photovoltaic technology', 'https://www.energy.gov/cmei/systems/solar-photovoltaic-technology-basics'],
  photovoltaic: ['U.S. DOE · Silicon PV manufacturing', 'https://www.energy.gov/cmei/systems/solar-photovoltaic-manufacturing-basics'],
  pvCapacity: ['IEA · Energy Technology Perspectives 2026', 'https://www.iea.org/reports/energy-technology-perspectives-2026/supply-chain-risks-and-industrial-competitiveness'],
  ammonia: ['IEA · Ammonia Technology Roadmap', 'https://www.iea.org/reports/ammonia-technology-roadmap/executive-summary'],
  fertiliser: ['IEA · Ammonia and fertilisers', 'https://www.iea.org/reports/ammonia-technology-roadmap'],
  rock: ['USGS · Phosphate rock', 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-phosphate.pdf'],
  crops: ['FAO · Fertilizer use by crop in India, table 13', 'https://www.fao.org/4/a0257e/A0257E05.htm'],
  copper: ['USGS · Copper', 'https://www.usgs.gov/centers/national-minerals-information-center/copper-statistics-and-information'],
  bauxite: ['USGS · Bauxite and alumina', 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-bauxite-alumina.pdf'],
  smelting: ['U.S. EIA · Industrial demand, aluminium', 'https://www.eia.gov/outlooks/aeo/nems/documentation/industrial/pdf/IDM_AEO2025.pdf#page=124'],
  wire: ['IEA · Grid materials', 'https://www.iea.org/reports/the-role-of-critical-minerals-in-clean-energy-transitions/mineral-requirements-for-clean-energy-transitions/'],
  insulin: ['NIH · Insulin and diabetes treatment', 'https://www.niddk.nih.gov/health-information/diabetes/overview/insulin-medicines-treatments'],
  label: ['DailyMed · Insulin product label', 'https://www.dailymed.nlm.nih.gov/dailymed/getFile.cfm?setid=ae27bb66-5dbe-4f01-a89e-f4fa7cb09c99&type=pdf#page=45'],
  scanner: ['Radiology · Imaging equipment power', 'https://pubmed.ncbi.nlm.nih.gov/41979461/'],
  imaging: ['FDA · Magnetic resonance imaging', 'https://www.fda.gov/radiation-emitting-products/mri-magnetic-resonance-imaging/benefits-and-risks'],
  care: ['WHO · Electricity access in health care, 2023', 'https://www.who.int/news/item/14-01-2023-close-to-one-billion-people-globally-are-served-by-health-care-facilities-with-no-electricity-access-or-with-unreliable-electricity'],
} as const

type Reference = keyof typeof references
type Context = { fact: string; basis: string; period: string; scope: string; source: Reference; site?: boolean }
type Stage = {
  name: string
  hs?: string
  balance?: [string, string, string]
  fuel?: 'gasoline' | 'distillate' | 'jet'
  context?: Context
  related?: string
}

const stages: Record<string, Stage> = {
  wafers: { name: 'Doped materials', hs: '381800' },
  equipment: { name: 'Chipmaking tools', hs: '848620' },
  assembly: { name: 'Assembly & handling tools', hs: '848640' },
  fabrication: {
    name: 'Wafer fabrication',
    context: { fact: '87%', basis: 'Capacity in 5 economies', period: 'Sep 2025', source: 'capacity',
      scope: 'Share of world wafer capacity in production in China, Chinese Taipei, Korea, Japan and the United States. All chip types.' },
  },
  packaging: {
    name: 'Chip packaging',
    context: { fact: '≈3%', basis: 'US advanced capacity', period: 'Jan 2025 report', source: 'packaging',
      scope: 'United States share of global advanced packaging capacity. The report gives an approximate share without a separate measurement date.' },
  },
  chips: { name: 'Integrated circuits', hs: '8542' },
  computers: { name: 'Computers', hs: '8471' },
  batteries: { name: 'Backup batteries', hs: '8507' },
  datacentres: {
    name: 'Data centres',
    context: { fact: '≈415 TWh', basis: 'Global electricity use', period: '2024', source: 'centres',
      scope: 'IEA estimate for all data centres. Shares of consumption include the United States (45%), China (25%) and Europe (15%).' },
  },
  gas: { name: 'Natural gas', balance: ['gas', 'production', 'Dry gas output'], related: '2711' },
  coal: { name: 'Coal', balance: ['coal', 'production', 'Coal output'], related: '2701' },
  silicon: { name: 'High-purity silicon', hs: '280461' },
  pvWafers: {
    name: 'Solar wafers',
    context: { fact: '95%', basis: 'China · Capacity share', period: '2024', source: 'pvCapacity',
      scope: 'IEA estimate of China’s share of global photovoltaic wafer manufacturing capacity. The estimate gives no production volume or export share.' },
  },
  cells: { name: 'Solar cells', hs: '854142', related: '8541' },
  panels: { name: 'Solar panels', hs: '854143', related: '8541' },
  gaspower: { name: 'Gas power', balance: ['electricity', 'gas', 'Gas generation'] },
  coalpower: { name: 'Coal power', balance: ['electricity', 'coal', 'Coal generation'] },
  solar: { name: 'Solar power', balance: ['electricity', 'solar', 'Solar generation'] },
  electricity: { name: 'Electricity', balance: ['electricity', 'generation', 'Generation'], related: '2716' },
  transformers: { name: 'Large transformers', hs: '850423' },
  grids: { name: 'Grid delivery', balance: ['electricity', 'demand', 'Power demand'] },
  crude: { name: 'Crude & condensate', balance: ['oil', 'crude', 'Output'], related: '2709' },
  crudeTrade: { name: 'Crude oil trade', hs: '2709' },
  refining: {
    name: 'Refining',
    context: { fact: '656,400', basis: 'Motiva · barrels per calendar day', period: '1 Jan 2026', source: 'distillation', site: true,
      scope: 'Motiva Enterprises LLC, Port Arthur, Texas. EIA lists Saudi Aramco as the corporation. The figure measures operable atmospheric crude distillation capacity. The register gives no throughput or customers for this site.' },
  },
  products: { name: 'Non-crude oils', hs: '2710' },
  gasoline: { name: 'Motor gasoline', fuel: 'gasoline' },
  distillate: { name: 'Distillate fuel oil', fuel: 'distillate' },
  jet: { name: 'Jet fuel', fuel: 'jet' },
  ammonia: { name: 'Anhydrous ammonia', hs: '281410' },
  rock: { name: 'Phosphate rock', hs: '2510' },
  nitrogen: { name: 'Nitrogen', balance: ['nitrogen', 'production', 'N output'], related: '3102' },
  phosphate: { name: 'Phosphate', balance: ['phosphate', 'production', 'P₂O₅ output'], related: '3103' },
  potash: { name: 'Potash', balance: ['potash', 'production', 'K₂O output'], related: '3104' },
  farms: { name: 'Farming', balance: ['water', 'agriculture', 'Farm withdrawals'] },
  wheat: { name: 'Wheat', balance: ['wheat', 'production', 'Output incl. products'], related: '1001' },
  maize: { name: 'Maize', balance: ['maize', 'production', 'Output incl. products'], related: '1005' },
  rice: { name: 'Rice', balance: ['rice', 'production', 'Output incl. products'], related: '1006' },
  ore: { name: 'Copper ores', hs: '2603' },
  copper: { name: 'Refined copper & alloys', hs: '7403' },
  wire: { name: 'Copper wire', hs: '740819' },
  bauxite: { name: 'Aluminium ores', hs: '2606' },
  alumina: { name: 'Alumina', hs: '281820' },
  aluminium: { name: 'Aluminium', hs: '7601' },
  ingredients: { name: 'Insulin & salts', hs: '293712' },
  medicines: { name: 'Insulin medicines', hs: '300431', related: '3004' },
  syringes: { name: 'Syringes', hs: '901831' },
  imaging: { name: 'MRI scanners', hs: '901813' },
  hospitals: {
    name: 'Health facilities',
    context: { fact: '≈1 billion', basis: 'People served without reliable power', period: '2023 report', source: 'care',
      scope: 'WHO estimate for people served by health facilities with unreliable or absent electricity in low- and lower-middle-income countries. Survey years vary.' },
  },
}

type Diagram = {
  slug: string
  title: string
  note: string
  positions: [string, number, number][]
  edges: [string, string, Reference][]
}

const diagrams: Diagram[] = [
  {
    slug: 'ai', title: 'AI computing', note: 'Trade and electricity cover all uses. AI shares are unavailable.',
    positions: [
      ['equipment', 0, 0], ['wafers', 0, 1], ['assembly', 0, 2],
      ['fabrication', 1, 0.5], ['packaging', 1, 2],
      ['chips', 2, 2], ['electricity', 2, 0], ['batteries', 2, 1],
      ['computers', 3, 2], ['datacentres', 3, 0.5],
    ],
    edges: [
      ['equipment', 'fabrication', 'semiconductor'], ['wafers', 'fabrication', 'semiconductor'],
      ['fabrication', 'packaging', 'semiconductor'], ['assembly', 'packaging', 'semiconductor'],
      ['packaging', 'chips', 'semiconductor'], ['chips', 'computers', 'servers'],
      ['computers', 'datacentres', 'servers'], ['batteries', 'datacentres', 'servers'], ['electricity', 'datacentres', 'servers'],
    ],
  },
  {
    slug: 'energy', title: 'Electricity', note: 'Selected generation sources and grid equipment. Demand equals generation plus net imports.',
    positions: [
      ['electricity', 2, 0.5], ['gas', 0, 0], ['coal', 0, 1], ['panels', 0, 2],
      ['gaspower', 1, 0], ['coalpower', 1, 1], ['solar', 1, 2],
      ['transformers', 2, 2], ['grids', 3, 1],
    ],
    edges: [
      ['gas', 'gaspower', 'energy'], ['coal', 'coalpower', 'energy'], ['panels', 'solar', 'solar'],
      ['gaspower', 'electricity', 'energy'], ['coalpower', 'electricity', 'energy'], ['solar', 'electricity', 'energy'],
      ['transformers', 'grids', 'delivery'], ['electricity', 'grids', 'delivery'],
    ],
  },
  {
    slug: 'solar', title: 'Solar', note: 'Crystalline silicon route. Metal and silicon exports cover all uses. Generation includes all solar technologies.',
    positions: [
      ['panels', 2, 1], ['silicon', 0, 0], ['pvWafers', 1, 0], ['cells', 2, 0],
      ['alumina', 0, 1.5], ['aluminium', 1, 1.5], ['solar', 3, 1],
      ['transformers', 2, 2], ['grids', 3, 2],
    ],
    edges: [
      ['silicon', 'pvWafers', 'photovoltaic'], ['pvWafers', 'cells', 'photovoltaic'],
      ['cells', 'panels', 'photovoltaic'], ['alumina', 'aluminium', 'smelting'],
      ['aluminium', 'panels', 'photovoltaic'], ['panels', 'solar', 'solar'],
      ['solar', 'grids', 'photovoltaic'], ['transformers', 'grids', 'delivery'],
    ],
  },
  {
    slug: 'food', title: 'Food', note: 'Selected crop inputs. Water withdrawals cover all agriculture.',
    positions: [
      ['nitrogen', 1, 1], ['gas', 0, 0], ['ammonia', 1, 0], ['rock', 0, 2], ['phosphate', 1, 2],
      ['potash', 2, 0], ['farms', 2, 1.5], ['wheat', 3, 0], ['maize', 3, 1], ['rice', 3, 2],
    ],
    edges: [
      ['gas', 'ammonia', 'ammonia'], ['ammonia', 'nitrogen', 'fertiliser'], ['rock', 'phosphate', 'rock'],
      ['nitrogen', 'farms', 'crops'], ['phosphate', 'farms', 'crops'], ['potash', 'farms', 'crops'],
      ['farms', 'wheat', 'crops'], ['farms', 'maize', 'crops'], ['farms', 'rice', 'crops'],
    ],
  },
  {
    slug: 'materials', title: 'Grid metals', note: 'Primary metal routes. Trade covers all uses, including those outside the grid.',
    positions: [
      ['copper', 1, 0], ['ore', 0, 0], ['wire', 2, 0], ['bauxite', 0, 1.5], ['alumina', 1, 1],
      ['electricity', 1, 2], ['aluminium', 2, 1.5], ['grids', 3, 0.75],
    ],
    edges: [
      ['ore', 'copper', 'copper'], ['copper', 'wire', 'wire'], ['wire', 'grids', 'wire'],
      ['bauxite', 'alumina', 'bauxite'], ['alumina', 'aluminium', 'smelting'],
      ['electricity', 'aluminium', 'smelting'], ['aluminium', 'grids', 'wire'],
    ],
  },
  {
    slug: 'health', title: 'Health care', note: 'Insulin, injection supplies and clinical equipment. Trade covers all uses.',
    positions: [
      ['medicines', 2, 0], ['ingredients', 1, 0], ['syringes', 2, 1], ['imaging', 2, 2],
      ['electricity', 0, 1.5], ['grids', 1, 2], ['hospitals', 3, 1],
    ],
    edges: [
      ['ingredients', 'medicines', 'label'], ['medicines', 'hospitals', 'insulin'],
      ['syringes', 'hospitals', 'insulin'], ['imaging', 'hospitals', 'imaging'], ['electricity', 'grids', 'delivery'], ['grids', 'imaging', 'scanner'],
    ],
  },
  {
    slug: 'oil', title: 'Oil', note: 'Refining shows capacity at one US site. Fuel use covers the world. Arrows describe the industry, without attributing shipments to Motiva.',
    positions: [
      ['crude', 0, 1.25], ['crudeTrade', 1, 0], ['gas', 1, 2],
      ['refining', 2, 1.25], ['products', 2, 0],
      ['gasoline', 3, 0], ['distillate', 3, 1], ['jet', 3, 2],
    ],
    edges: [
      ['crude', 'crudeTrade', 'crudeTrade'], ['crude', 'refining', 'refining'],
      ['crudeTrade', 'refining', 'oilTrade'], ['gas', 'refining', 'refineryGas'],
      ['refining', 'products', 'oilTrade'], ['refining', 'gasoline', 'refining'],
      ['refining', 'distillate', 'refining'], ['refining', 'jet', 'refining'],
    ],
  },
]

export const chainMenu = diagrams.map(({ slug, title }) => ({ slug, title }))
export function diagram({ slug }: { slug: string }) {
  const d = diagrams.find((item) => item.slug === slug)!
  return {
    ...d,
    nodes: d.positions.map(([id, x, y]) => ({
      id, x, y, ...stages[id],
      context: stages[id].context ? { ...stages[id].context, reference: references[stages[id].context!.source] } : undefined,
      links: diagrams.filter((other) => other !== d && other.positions.some(([key]) => key === id)).map(({ slug, title }) => ({ slug, title })),
    })),
    edges: d.edges.map(([from, to, reference]) => ({ from, to, reference: references[reference] })),
  }
}
