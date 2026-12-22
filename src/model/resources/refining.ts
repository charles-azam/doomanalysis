import chart from '../../data/atlas/resources/refining.json' with { type: 'json' }
import mines from '../../data/atlas/resources/minerals.json' with { type: 'json' }
import { comparable, mineralSource, type Chapter, type Mineral } from './minerals.ts'

export const refiningSource = { ...chart.source, copper: mineralSource(mines.copper) }
export const copperRefinery = comparable({
  chapter: mines.copper,
  mineral: 'copper',
  measure: 'refinery',
  id: 'CHN',
  year: 2025,
})
export const processingLabels = {
  copper: ['Copper', 'Copper content', 'Refined copper'],
  nickel: ['Nickel', 'Nickel content', 'Refined nickel'],
  cobalt: ['Cobalt', 'Cobalt content', 'Refined cobalt'],
  lithium: ['Lithium', 'Lithium content, excluding US output', 'Lithium chemicals'],
  manganese: ['Manganese', 'Manganese content', 'Manganese sulphate'],
  graphite: ['Graphite', 'Mined natural graphite', 'Battery-grade graphite'],
  'rare-earths': ['Rare earths', 'All rare earths as oxide equivalent', 'Magnet rare earths'],
} as const satisfies Partial<Record<Mineral, readonly [string, string, string]>>
export type ProcessKey = keyof typeof processingLabels
type Series = { key: string; prior: number; billionUSD?: number; shares: Record<string, number | undefined> }

export function productionLeader({ chapter, mineral }: { chapter: Chapter; mineral: ProcessKey }) {
  const reported = Object.keys(chapter.rows).flatMap((id) => {
    if (id === 'OTH' || id === 'WLD') return []
    const { metric, world, share } = comparable({ chapter, mineral, id, measure: 'mine', year: 2025 })
    if (share == null || metric == null || typeof world !== 'number') return []
    return [{ id, tonnes: metric, world, share }]
  })
  return reported.sort((a, b) => b.tonnes - a.tonnes)[0]
}
function concentration(row: Series) {
  if (!Object.hasOwn(processingLabels, row.key)) throw new Error('Unmatched material ' + row.key)
  const key = row.key as ProcessKey
  const [name, ore, product] = processingLabels[key]
  const chapter = mines[key]
  const mine = productionLeader({ chapter, mineral: key })
  const shares = Object.entries(row.shares)
    .flatMap(([id, share]) => (share != null && share > 0 ? [{ id, share }] : []))
    .sort((a, b) => b.share - a.share)
  const refiner = shares.find(({ id }) => id !== 'Others' && id !== 'Europe')
  if (!mine || !refiner) throw new Error('Missing leader for ' + key)
  const coverage = shares.reduce((a, b) => a + b.share, 0)
  return {
    key,
    name,
    ore,
    product,
    mine,
    source: mineralSource(chapter),
    shares,
    coverage,
    refiner,
    prior: row.prior,
    change: refiner.share - row.prior,
    market: row.billionUSD,
  }
}
export const processing = chart.series.map(concentration)
export type ProcessRow = (typeof processing)[number]

export function stageLink({ id, key, view }: { id: string; key: ProcessKey; view: 'mine' | 'trade' }) {
  const query = new URLSearchParams({ country: id, mineral: key, measure: 'mine', period: '2025' })
  return '/planet/minerals/?' + query.toString() + (view === 'mine' ? '#mineral-map' : '#mineral-trade')
}
