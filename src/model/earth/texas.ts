import { countryScale } from './national.ts'
export const texasFiles = {
  book: 'https://www.twdb.texas.gov/waterplanning/data/rwp-database/doc/2027StateWaterPlanDataSummaryWorkbook_v1.zip',
  home: 'https://www.twdb.texas.gov/waterplanning/data/rwp-database/index.asp',
  guide: 'https://www.twdb.texas.gov/waterplanning/rwp/planningdocu/2026/projectdocs/2026RWP_ExhibitD.pdf#page=48',
  portal: 'https://2027.texasstatewaterplan.org/',
  units: 'https://www.nist.gov/pml/us-surveyfoot/revised-unit-conversion-factors',
  data: '/atlas/earth/texas.json',
  counties: 'https://www.census.gov/geographies/mapping-files/2024/geo/carto-boundary-file.html',
}
export const cubicMetres = 1233.48183754752
export const txDecades = [2030, 2040, 2050, 2060, 2070, 2080]
export const waterTypes = {
  supply: 'Supply',
  conservation: 'Conservation',
  storage: 'Storage & recharge',
  nonpotable: 'Non-potable reuse',
  other: 'Other strategies',
}
export type SupplyClass = keyof typeof waterTypes
export const categories = Object.keys(waterTypes) as SupplyClass[]
export type WaterPlan = {
  geography: Record<string, { shape: string }>
  projects: Record<
    number,
    { name: string; online: number; work: string; places: number; investment: number; row: number }
  >
  destinations: Record<string, Buyer>
}
export type Buyer = {
  row: number
  name: string
  user: number
  county: string
  basin: string
  use: string
  existing: number[]
  proposed: number[]
  transfer: number[]
  demand: number[]
  net: number[]
  allocations: Allocation[]
}
export type Allocation = {
  row: number
  strategy: number
  name: string
  sponsor: string
  method: string
  kind: string
  detail: string
  source: string
  origin: string
  basin: string
  salinity: string
  sourceId: number
  costs: number[]
  volumes: number[]
  links: number[]
}
export type Screen = { buyer: string; year: number; cap: number; group: SupplyClass; focus?: number }
export const startScreen: Screen = { buyer: '2986', year: 2050, cap: 1.5, group: 'supply' }
export function selectedScreen({ plan, url }: { plan: WaterPlan; url: URL }): Screen {
  const query = url.searchParams
  const key = query.get('user'),
    requestedYear = Number(query.get('plan')),
    cap = query.get('cap')?.trim()
  const group = categories.find((k) => k === query.get('stream')) ?? startScreen.group
  const buyer = key && Object.hasOwn(plan.destinations, key) ? key : startScreen.buyer
  const focus = Number(query.get('allocation'))
  const year = txDecades.includes(requestedYear) ? requestedYear : startScreen.year
  return {
    buyer,
    year,
    cap: cap && Number.isFinite(Number(cap)) && Number(cap) >= 0 ? Number(cap) : startScreen.cap,
    group,
    focus: plan.destinations[buyer].allocations.find(
      (b) => b.row === focus && supplyGroup(b) === group && b.volumes[txDecades.indexOf(year)] > 0,
    )?.row,
  }
}
export const txLink = ({ buyer, year, cap, group, focus }: Screen) =>
  '/planet/water/?country=USA&user=' +
  buyer +
  '&plan=' +
  year +
  '&stream=' +
  group +
  '&cap=' +
  cap +
  (focus ? '&allocation=' + focus : '') +
  '#texas'
export function supplyGroup(a: Pick<Allocation, 'kind' | 'method' | 'detail'>): SupplyClass {
  if (a.kind === 'Demand Reduction' || a.method.endsWith('conservation')) return 'conservation'
  if (a.detail.includes('Non-Potable')) return 'nonpotable'
  if (a.method === 'Aquifer storage and recovery' || a.method === 'Aquifer recharge (AR)') return 'storage'
  if (a.method === 'Other strategies' || a.method === 'Water recycling reuse') return 'other'
  return 'supply'
}
export const millionM3 = (af: number) => (af * cubicMetres) / 1e6
export const txScale = countryScale({
  name: 'Assigned volume',
  unit: 'million m³/yr',
  ticks: [0, 0.1, 1, 5, 20, 50, 100, 300],
})
export function waterBlock({ line, period }: { line: Allocation; period: number }) {
  const af = line.volumes[period]
  const cost = line.costs[period]
  return { line, af, volume: millionM3(af), cost, price: cost > 0 ? cost / cubicMetres : undefined }
}
export type Block = ReturnType<typeof waterBlock>
export function portfolio({ buyer, year, cap, group, focus }: Omit<Screen, 'buyer'> & { buyer: Buyer }) {
  const period = txDecades.indexOf(year)
  const assigned = buyer.allocations
    .filter((row) => row.volumes[period] > 0)
    .map((line) => waterBlock({ line, period }))
  const raw = assigned.filter(({ line }) => supplyGroup(line) === group)
  const blocks = raw.filter((b) => b.price != null).sort((a, b) => a.cost - b.cost || a.line.row - b.line.row)
  const included = blocks.filter((b) => b.price! <= cap)
  const sum = (arr: Block[]) => arr.reduce((s, b) => s + b.af, 0)
  const groupTotals = Object.fromEntries(
    categories.map((k) => [k, sum(assigned.filter((b) => supplyGroup(b.line) === k))]),
  ) as Record<SupplyClass, number>
  return {
    raw,
    blocks,
    included,
    atCap: sum(included),
    priced: sum(blocks),
    unpriced: sum(raw) - sum(blocks),
    selected: raw.find((b) => b.line.row === focus) ?? included.at(-1) ?? blocks.at(0) ?? raw.at(0),
    groupTotals,
  }
}
export function localVolumes({ plan, group, year, cap }: { plan: WaterPlan } & Pick<Screen, 'group' | 'year' | 'cap'>) {
  const period = txDecades.indexOf(year)
  const counties: Record<
    string,
    { total: number; priced: number; atCap: number; buyers: { key: string; volume: number }[] }
  > = {}
  for (const [key, buyer] of Object.entries(plan.destinations)) {
    const county = (counties[buyer.county] ??= { total: 0, priced: 0, atCap: 0, buyers: [] })
    let amount = 0
    for (const a of buyer.allocations) {
      if (supplyGroup(a) !== group) continue
      const { af, price } = waterBlock({ line: a, period })
      amount += af
      if (price != null) {
        county.priced += af
        if (price <= cap) county.atCap += af
      }
    }
    county.total += amount
    county.buyers.push({ key, volume: amount })
  }
  for (const rec of Object.values(counties))
    rec.buyers.sort(
      (a, b) => b.volume - a.volume || plan.destinations[a.key].name.localeCompare(plan.destinations[b.key].name, 'en'),
    )
  return counties
}
export type CountyVolumes = ReturnType<typeof localVolumes>
export function screenValue({ county }: { county: CountyVolumes[string] }) {
  return county.priced ? millionM3(county.atCap) : undefined
}
export function blockSteps({ blocks }: { blocks: Block[] }) {
  let start = 0
  return blocks.map((block) => {
    const x = start
    start += block.volume
    return { x, end: start, ...block }
  })
}
// A small allocation can carry a whole project's annual cost. Preserve all points
// and widths, capping the drawing only if the upper 1% dominates the vertical scale.
export function priceAxis({ steps }: { steps: ReturnType<typeof blockSteps> }) {
  const last = steps.at(-1)
  if (!last || last.price == null) throw new RangeError('Price axis needs a priced allocation')
  const nearTop = steps.find((s) => s.end >= last.end * 0.99)!.price!
  const axis = costTicks({ peak: last.price > 8 * nearTop ? nearTop : last.price })
  const above = steps.filter((s) => s.price! > axis.max)
  return { ...axis, above, peak: last.price, at: (value: number) => axis.at(Math.min(value, axis.max)) }
}
function costTicks({ peak }: { peak: number }) {
  const useLog = peak > 20
  if (useLog) {
    const max = 10 ** Math.ceil(Math.log10(peak))
    return {
      max,
      useLog,
      ticks: [0, 1, ...Array.from({ length: Math.log10(max) }, (_, i) => 10 ** (i + 1))],
      at: (value: number) => Math.log1p(value) / Math.log1p(max),
    }
  }
  const step =
    [0.00025, 0.0005, 0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 1.5, 2, 3, 4, 5].find(
      (n) => n * 4 >= peak,
    ) ?? 5
  const max = step * 4
  return { max, useLog, ticks: [0, step, step * 2, step * 3, max], at: (value: number) => value / max }
}

// Stress test one named strategy or one linked project at a time.
// WMS relationships document associations, not the feasibility of substitution.
export function dependence({
  buyer,
  group,
  cap,
  strategy,
  project,
}: { buyer: Buyer; group: SupplyClass; cap: number } & (
  { strategy: number; project?: undefined } | { project: number; strategy?: undefined }
)) {
  return txDecades.map((year) => {
    const { included, atCap } = portfolio({ buyer, year, cap, group })
    const linked = included.filter(({ line }) =>
      project === undefined ? line.strategy === strategy : line.links.includes(project),
    )
    const removed = linked.reduce((s, b) => s + b.af, 0)
    return { year, atCap, removed, remaining: atCap - removed, rows: linked.map((b) => b.line.row) }
  })
}
