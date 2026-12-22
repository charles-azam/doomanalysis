import raw from '../../data/atlas/resources/uranium.json' with { type: 'json' }

export const uraniumMeasures = {
  recovered: 'Recoverable resources',
  ground: 'In the ground',
  assured: 'Recoverable · assured',
  inferred: 'Recoverable · inferred',
  near: 'Near production centres',
  mine: 'Mine output',
  need: 'Reactor requirements',
} as const
export type UraniumMeasure = keyof typeof uraniumMeasures
export type UraniumStock = keyof typeof raw.stocks
export type UraniumView = { measure: UraniumMeasure; cost: number; year: number }
export const { costs, report: redBook } = raw
export const productionYears = [2020, 2021, 2022, 2023]
const starts: Record<UraniumStock, number> = { recovered: 24, ground: 26, assured: 30, inferred: 34 }
const stocks: Record<UraniumStock, Record<string, number[]>> = raw.stocks
const output: Partial<Record<string, number[]>> = raw.output
const needs: Partial<Record<string, number>> = raw.needs
const nearby: Record<string, number> = raw.near
const flags: Record<string, string> = raw.flags
const estimated: Record<string, number[]> = raw.estimated
export const redPage = (page: number) => redBook + '#page=' + page
export const isStock = (measure: UraniumMeasure): measure is UraniumStock => Object.hasOwn(stocks, measure)
export const isAnnual = (measure: UraniumMeasure) => measure === 'mine' || measure === 'need'
export function readUranium(query: URLSearchParams): UraniumView {
  const requested = query.get('measure')
  const measure = requested && Object.hasOwn(uraniumMeasures, requested) ? (requested as UraniumMeasure) : 'recovered'
  const cost = costs.find((c) => String(c) === query.get('cost')) ?? 130
  const year = productionYears.find((y) => String(y) === query.get('period')) ?? 2022
  return { measure, cost: measure === 'near' ? 130 : cost, year: measure === 'mine' ? year : 2022 }
}
export function uraniumQuery({ measure, cost, year }: UraniumView) {
  return {
    mineral: 'uranium',
    measure,
    cost: measure === 'near' ? 130 : cost,
    period: measure === 'mine' ? year : null,
  }
}

export function evidence({ measure, id = '' }: { measure: UraniumMeasure; id?: string }) {
  if (measure === 'mine') return redPage(86)
  if (measure === 'need') return redPage(114)
  if (measure === 'near') return redPage(46)
  return redPage(starts[measure] + Number(raw.continuations[measure].includes(id)))
}

// Cost tables use zero for both an empty range and no disclosure. The
// production and reactor tables, by contrast, explicitly report annual zeros.
export function stockAt({ measure, id, cost }: { measure: UraniumStock; id: string; cost: number }) {
  const value = stocks[measure][id]?.[costs.indexOf(cost)]
  return value > 0 ? value : undefined
}
export function uraniumValue({ id, measure, cost, year }: UraniumView & { id: string }) {
  if (isStock(measure)) return stockAt({ id, measure, cost })
  if (measure === 'mine') return output[id]?.[productionYears.indexOf(year)]
  if (measure === 'need') return needs[id]
  return nearby[id]
}
export const proximity = Object.entries(nearby).map(([id, value]) => {
  const recovered = stocks.recovered[id][costs.indexOf(130)]
  return { id, recovered, value, share: value / recovered }
})
export const eight = proximity.reduce(
  (acc, r) => ({ value: acc.value + r.value, recovered: acc.recovered + r.recovered }),
  { value: 0, recovered: 0 },
)
export const annualAccounts = [...new Set([...Object.keys(output), ...Object.keys(needs)])]
  .filter((id) => id !== 'WLD')
  .map((id) => ({ id, production: output[id], need: needs[id] }))
export const worldAccount = { production: raw.output.WLD, need: raw.needs.WLD }
export function sectorLink({ id, trade = false }: { id: string; trade?: boolean }) {
  return '/industries/nuclear/?country=' + id + '&measure=uranium' + (trade ? '&product=284410#trade' : '')
}
export function estimatedOutput({ id, year }: { id: string; year: number }) {
  return estimated[id]?.includes(year) ?? false
}
export function expenseNotes({ id }: { id: string }) {
  const notes: string[] = []
  const foot = flags[id] ?? ''
  if (id === 'AUS') notes.push('Australia does not report either low-cost band.')
  if (id === 'GRL') notes.push('Denmark reports these resources for Greenland.')
  if (foot.includes('d')) notes.push('No cost breakdown. The full estimate appears under $260.')
  if (foot.includes('g')) notes.push('The report includes unconventional resources in this row.')
  if (foot.includes('h'))
    notes.push(
      'Only the total below $260 is public. Lower bands are Secretariat estimates. The US omits inferred resources.',
    )
  if (foot.includes('f')) notes.push('Finland’s separate unconventional estimate is excluded.')
  if (foot.includes('b')) notes.push('The underlying assessment was over five years old in 2023.')
  if (foot.includes('c')) notes.push('Values carried over from the previous edition.')
  if (foot.includes('*')) notes.push('Secretariat estimate.')
  if (foot.includes('a')) notes.push('The Secretariat applied a recovery factor to material in the ground.')
  if (foot.includes('e')) notes.push('The Secretariat adjusted some recovery factors.')
  return notes
}
export function stockProfile(id: string) {
  return costs.map((cost) => {
    const value = (measure: UraniumStock) => stockAt({ measure, id, cost })
    return {
      cost,
      ground: value('ground'),
      recovered: value('recovered'),
      assured: value('assured'),
      inferred: value('inferred'),
    }
  })
}
