import { fraction, mass } from './format.ts'
export const usgs = 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026.pdf'
export const sourceFile = 'https://data.usgs.gov/datacatalog/data/USGS%3A69837e43b66b01367d7ec7c7'
export const commodityNames = {
  copper: 'Copper',
  lithium: 'Lithium',
  nickel: 'Nickel',
  iron: 'Iron ore',
  phosphate: 'Phosphate rock',
  potash: 'Potash',
  antimony: 'Antimony',
  barite: 'Barite',
  bauxite: 'Bauxite & alumina',
  cobalt: 'Cobalt',
  fluorspar: 'Fluorspar',
  gold: 'Gold',
  graphite: 'Natural graphite',
  gypsum: 'Gypsum',
  iodine: 'Iodine',
  lead: 'Lead',
  manganese: 'Manganese',
  molybdenum: 'Molybdenum',
  niobium: 'Niobium',
  pgm: 'Platinum group',
  'rare-earths': 'Rare earths',
  rhenium: 'Rhenium',
  silver: 'Silver',
  tantalum: 'Tantalum',
  tin: 'Tin',
  tungsten: 'Tungsten',
  vanadium: 'Vanadium',
  zinc: 'Zinc',
} as const
export type Mineral = keyof typeof commodityNames
export const minerals = Object.keys(commodityNames) as Mineral[]
export const chapterGroups: Record<string, Mineral[]> = {
  'Metals & fertilizers': ['copper', 'lithium', 'nickel', 'iron', 'phosphate', 'potash'],
  'Other materials': minerals.slice(6),
}
export const measureNames = {
  reserve: 'Reserves',
  resource: 'Measured & indicated resources',
  mine: 'Mine output',
  refinery: 'Refinery output',
  crude: 'Crude ore reserves',
  usable: 'Usable ore output',
  recoverable: 'Recoverable ore reserves',
  platinum: 'Platinum mine output',
  palladium: 'Palladium mine output',
}
export type Measure = keyof typeof measureNames
export type Observation = number | string
export type MineralRow = Partial<Record<Measure | `${Measure}24`, Observation>>
export type Chapter = { page: number; rows: Record<string, MineralRow> }
export type MineralData = Record<Mineral, Chapter>

export function measures(mineral: Mineral): Measure[] {
  if (mineral === 'iron') return ['reserve', 'mine', 'crude', 'usable']
  if (mineral === 'copper' || mineral === 'bauxite') return ['reserve', 'mine', 'refinery']
  if (mineral === 'pgm') return ['reserve', 'platinum', 'palladium']
  if (mineral === 'lithium') return ['resource', 'reserve', 'mine']
  if (mineral === 'potash') return ['reserve', 'mine', 'recoverable']
  return ['reserve', 'mine']
}
export function annual(measure: Measure) {
  return (
    measure === 'mine' ||
    measure === 'refinery' ||
    measure === 'usable' ||
    measure === 'platinum' ||
    measure === 'palladium'
  )
}
export function observed({
  row,
  measure,
  year = 2025,
}: {
  row?: MineralRow
  measure: Measure
  year?: number
}): Observation | undefined {
  if (year === 2024 && annual(measure)) return row?.[`${measure}24`]
  return row?.[measure]
}
export function mineralSource(chapter: Chapter) {
  return usgs + '#page=' + chapter.page
}
export function measureTitle({ mineral, measure }: { mineral: Mineral; measure: Measure }) {
  if (mineral === 'bauxite')
    return measure === 'refinery' ? 'Alumina output' : measure === 'mine' ? 'Bauxite output' : 'Bauxite reserves'
  if (mineral === 'iron' && measure === 'reserve') return 'Reserves · iron content'
  if (mineral === 'iron' && measure === 'mine') return 'Mine output · iron content'
  if (mineral === 'potash' && measure === 'reserve') return 'Reserves · K₂O'
  if (mineral === 'potash' && measure === 'mine') return 'Mine output · K₂O'
  if (mineral === 'pgm' && measure === 'reserve') return 'All platinum-group reserves'
  return measureNames[measure]
}
export function basis({ mineral, measure }: { mineral: Mineral; measure: Measure }) {
  if (measure === 'usable') return 'Usable ore'
  if (measure === 'crude') return 'Crude iron ore'
  if (measure === 'recoverable') return 'Recoverable potash ore'
  if (measure === 'palladium') return 'Palladium content'
  if (measure === 'platinum') return 'Platinum content'
  if (mineral === 'bauxite') return measure === 'refinery' ? 'Alumina · calcined equivalent' : 'Bauxite · dry weight'
  const specific: Partial<Record<Mineral, string>> = {
    potash: 'K₂O equivalent',
    phosphate: 'Marketable phosphate rock',
    iron: 'Contained iron',
    graphite: 'Natural graphite',
    barite: 'Barite',
    fluorspar: 'Fluorspar',
    gypsum: 'Gypsum',
    iodine: 'Elemental iodine',
    pgm: 'All platinum-group metals',
    'rare-earths': 'Rare-earth oxide equivalent',
  }
  return specific[mineral] ?? commodityNames[mineral] + ' content'
}
export const labels: Record<string, string> = {
  included: 'In total',
  unknown: 'N/A',
  withheld: 'Withheld',
  large: 'Large',
  small: 'Small',
}
export function mineralLabel(value?: Observation) {
  if (typeof value === 'number') return mass(value)
  if (value?.startsWith('>')) return '>' + mass(Number(value.slice(1)))
  return labels[value ?? ''] ?? '—'
}
export function comparable({
  mineral,
  measure,
  id,
  chapter,
  year = 2025,
}: {
  mineral: Mineral
  measure: Measure
  id: string
  chapter: Chapter
  year?: number
}) {
  const value = observed({ row: chapter.rows[id], measure, year })
  const world = observed({ row: chapter.rows.WLD, measure, year })
  const metric = typeof value === 'number' ? value : undefined
  const excludesUs = measure === 'mine' && ['lithium', 'bauxite', 'iodine', 'barite', 'antimony'].includes(mineral)
  const share =
    metric != null && typeof world === 'number' && world > 0 && !(excludesUs && id === 'USA')
      ? (metric * 100) / world
      : undefined
  return { metric, value, world, share, excludesUs }
}
export function mineralShare(share?: number) {
  return share == null ? '—' : fraction({ value: share, sum: 100 })
}
export const resourceNotes: Partial<Record<Mineral, string>> = {
  copper: '2015 assessment · 1.5 Gt of identified, unmined copper. USGS also estimated 3.5 Gt undiscovered.',
  lithium:
    'About 150 Mt measured and indicated worldwide. Bolivia’s 23 Mt enters this category. USGS gives no separate Bolivian reserve estimate.',
  nickel: 'Over 350 Mt of nickel in resources, with 54% in laterites and 35% in magmatic sulphides.',
  iron: 'More than 900 Gt of ore containing over 260 Gt of iron worldwide.',
  phosphate: 'More than 300 Gt of phosphate rock worldwide. Some reserve reports specify ore tonnage and grade only.',
  potash: 'About 250 Gt worldwide. Some US deposits sit deeper than 1,800 m.',
  bauxite: 'Estimated world resources of 55–75 Gt of bauxite.',
  cobalt: 'About 25 Mt identified on land worldwide. Ocean deposits are separate.',
  lead: 'Over 2 Gt of lead identified worldwide, often alongside zinc, copper or silver.',
  molybdenum: 'About 5.4 Mt identified in the US and 20 Mt in the rest of the world.',
  vanadium: 'Over 63 Mt of vanadium in resources worldwide.',
  zinc: 'About 1.9 Gt of zinc identified worldwide.',
}
export const chapterNotes: Partial<Record<Mineral, string>> = {
  'rare-earths':
    'The corrected May edition gives Brazil 11 Mt and the world over 75 Mt. The earlier CSV listed 21 Mt and over 85 Mt.',
  manganese: 'The corrected May edition raises world reserves from the CSV’s 1.7 Gt to 1.8 Gt.',
  vanadium: 'The printed reserve column reports thousands of tonnes. The CSV omits that multiplier.',
  pgm: 'USGS combines six metals in reserves. Its production table lists palladium and platinum separately.',
  bauxite: 'Alumina is a processed oxide. Its mass cannot be added to bauxite ore.',
  copper: 'Refiners process imported concentrates and scrap. Adding mine and refinery output would double-count metal.',
  graphite: '“In total” means USGS includes the reserve in the world figure without a national quantity.',
  potash: 'Israel and Jordan have reserves described as large. USGS gives no tonnage for either.',
  phosphate: 'China’s production entry covers large mines. Morocco follows the geographic grouping in the USGS table.',
  iodine: 'The corrected May edition rounds Chile’s 2024 output to 22 kt and the published total to 33 kt.',
  zinc: 'For India and Kazakhstan, the May edition revises 2024 mine output to 870 kt and 380 kt.',
}
export type TradeSide = 'exports' | 'imports'
export type ProductFlow = [partner: string, usd: number, tonnes: number | null]
export type MineralMarkets = Record<string, Record<TradeSide, ProductFlow[]>>
export function tradeFigures(rows?: ProductFlow[]) {
  if (!rows?.length) return
  const value = rows.reduce((sum, row) => sum + row[1], 0)
  const missing = rows.filter((row) => row[2] == null).length
  const tonnes = missing ? undefined : rows.reduce((sum, row) => sum + row[2]!, 0)
  return { value, tonnes, missing }
}
export const anto = {
  company: 'https://www.antofagasta.co.uk/our-business/mining-division/los-pelambres',
  report: 'https://sr2025.antofagasta.co.uk/downloads/annual-report-2025.pdf',
  actual: 'https://www.antofagasta.co.uk/media/4885/20260129_aplc25q4prodreport-jan26-vf.pdf#page=5',
  current: 'https://www.antofagasta.co.uk/media/4976/20261015_aplc26q3prodreport-oct26-vf.pdf',
  water: 'https://www.antofagasta.co.uk/media/4892/20260217-anto-fy25-results-press-release.pdf#page=7',
  design: 'https://www.jbic.go.jp/en/business-areas/environment/projects/image/61023_20.pdf#page=20',
  equipment: 'https://www.bechtel.com/projects/los-pelambres-copper-mine/',
  commission:
    'https://www.cochilco.cl/web/download/1014/2026/15677/proyeccion-de-consumo-de-energia-electrica-de-la-mineria-del-cobre-periodo-2025-2034.pdf',
  forecast:
    'https://www.cochilco.cl/web/download/1014/2026/15581/informe-proyeccion-de-la-demanda-de-agua-en-la-mineria-del-cobre-en-chile-periodo-2025-2034.pdf',
}

export function oreRequired({ grade, recovery }: { grade: number; recovery: number }) {
  if (!(grade > 0 && grade <= 100 && recovery > 0 && recovery <= 100))
    throw RangeError('Grade and recovery must be percentages above zero.')
  return 10_000 / (grade * recovery)
}
// Reproduce the engineering scale of the 2025 throughput, before payable metal, timing or inventory adjustments.
export function oreCase({ grade, recovery }: { grade: number; recovery: number }) {
  const tonnes = oreRequired({ grade, recovery })
  const reference = 172_500 / oreRequired({ grade: 0.54, recovery: 90 })
  return { tonnes, reference, throughput: (tonnes * reference) / 1000, atOption: 205_000 / tonnes }
}
export function waterDuty({
  litresPerSecond,
  lift,
  distance,
  price,
}: {
  litresPerSecond: number
  lift: number
  distance: number
  price: number
}) {
  if (![litresPerSecond, lift, distance, price].every((v) => Number.isFinite(v) && v >= 0))
    throw RangeError('Invalid flow, lift, distance or price.')
  const m3 = litresPerSecond * 31_536
  const desal = 3.27
  const pump = 0.004696 * lift + 0.001592 * distance
  const gwh = (m3 * (desal + pump)) / 1e6
  return { m3, desal, pump, gwh, electricity: gwh * 1_000 * price }
}
