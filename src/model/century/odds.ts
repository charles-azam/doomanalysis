import type { Facts } from './words.ts'

/** What all the futures hold for one country, with the facts of today that no country file keeps: one small file for each country. */
export type Range = [number, number, number]
export type Odds = {
  futures: number
  /** The years at which the ranges are read, today first. */
  years: number[]
  /** The 10th, 50th and 90th hundredths of the middle income in dollars a day, of life expectancy, and of how life is, from 0 to 1 (the average of the four shares in grades.ts). */
  income: Range[]; life: Range[]; well: Range[]
  /** The share of futures in which each thing has happened by each of those years. */
  ever: Record<string, number[]>
  /** Life expectancy at birth in each year from 1960 to 2025. */
  lives: number[]
  facts: Facts
}
/** The kinds counted by scripts/century/ensemble.ts, as a row of the figure is called and as a sentence says it. */
const kinds: Record<string, { name: string; does: string }> = {
  'civil war': { name: 'A civil war', does: 'has a civil war' },
  'war with a state': { name: 'A war with another state', does: 'goes to war with another state' },
  coup: { name: 'A coup', does: 'has a coup' },
  'stops being a democracy': { name: 'Stops being a democracy', does: 'stops being a democracy' },
  'becomes a democracy': { name: 'Becomes a democracy', does: 'becomes a democracy' },
  'peace treaty': { name: 'A peace signed at home', does: 'signs a peace at home' },
}
/**
 * What the file counts, whatever it counts, in its own order. A country that is a democracy today can only become one after it has stopped being one: then at no time have more futures
 * seen the second than the first. In every other country it is the other way round, and what comes second stands second.
 */
export function countedIn({ odds }: { odds: Odds }): { kind: string; name: string; does: string | null }[] {
  const [stops, starts] = ['stops being a democracy', 'becomes a democracy'], free = (odds.ever[stops] ?? []).every((share, k) => share >= (odds.ever[starts]?.[k] ?? 0))
  const later: Record<string, { name: string; does: string }> = free ? { [starts]: { name: 'Is a democracy again', does: 'becomes a democracy again' } } : { [stops]: { name: 'Loses its democracy again', does: 'becomes a democracy and stops being one again' } }
  const order = Object.keys(odds.ever), [one, two] = [order.indexOf(stops), order.indexOf(starts)]
  if (one >= 0 && two >= 0) { order[Math.min(one, two)] = free ? stops : starts; order[Math.max(one, two)] = free ? starts : stops }
  return order.map((kind) => ({ kind: kind, name: later[kind]?.name ?? kinds[kind]?.name ?? kind[0].toUpperCase() + kind.slice(1), does: later[kind]?.does ?? kinds[kind]?.does ?? null }))
}

/** A series read between two of its years, along a straight line. */
export function readAt({ years, values, year }: { years: number[]; values: number[]; year: number }): number {
  if (year <= years[0]) return values[0]
  const next = years.findIndex((y) => y >= year)
  if (next < 0) return values[values.length - 1]
  const part = (year - years[next - 1]) / (years[next] - years[next - 1])
  return values[next - 1] + part * (values[next] - values[next - 1])
}
/** Life expectancy at birth in the year someone was born, where a record has it. */
export const livesThen = ({ odds, born }: { odds: Odds | null; born: number }): number | null => odds?.lives[born - 1960] ?? null

/** The two ages at which a reader's ranges are read out beside today: 60 and 80 if they still lie ahead, else the round ages nearest to them. */
export function agesAhead({ born, years }: { born: number; years: number[] }): number[] {
  const from = Math.max(years[0] + 4, born + 9), to = years[years.length - 1]
  return [60, 80, 40, 90, 20, 70, 50, 30, 100, 10].filter((age) => born + age >= from && born + age <= to).slice(0, 2).sort((a, b) => a - b)
}
/** So many futures of a hundred, in the words of a book. */
export function ofHundred({ share }: { share: number }): string {
  const count = Math.round(share * 100)
  return share <= 0 ? 'no future' : count < 1 ? 'fewer than 1 of 100 futures' : count >= 100 ? 'nearly every future' : `${count} of 100 futures`
}
/** The longest stretch of years, five at the least, in which the line runs on one side of the band. */
export function outside({ own, low, high }: { own: number[]; low: number[]; high: number[] }): { from: number; to: number; above: boolean } | null {
  const side = own.map((value, n) => (value > high[n] ? 1 : value < low[n] ? -1 : 0))
  let best: { from: number; to: number; above: boolean } | null = null
  for (let from = 0; from < side.length;) {
    let to = from
    while (to + 1 < side.length && side[to + 1] === side[from]) to += 1
    if (side[from] !== 0 && to - from >= 4 && (best === null || to - from > best.to - best.from)) best = { from: from, to: to, above: side[from] === 1 }
    from = to + 1
  }
  return best
}
