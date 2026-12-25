import { drawnUp, filled, fits, holds, type Line, type Reader } from './life-lines.ts'
import { visited } from './life-places.ts'

/**
 * Who says which line. Two people who compare their lives should not find the same private detail in both, so the lines of an occasion are
 * dealt out among the countries before anybody is born: for each age, the countries take in turn three of the lines that the ones before them have taken least.
 * A life says one of its own country's lines, and goes to the others when they are spent.
 */
export type Ways = { mine: string[]; rest: string[]; /** Lines that belong to other births of the country, for a place where something has to be said: those of the births furthest off first. */ spill?: string[] }
export const none: Ways = { mine: [], rest: [] }
export const waysIn = (ways: Ways): number => ways.mine.length + ways.rest.length
export const join = (...all: Ways[]): Ways => ({ mine: all.flatMap((ways) => ways.mine), rest: all.flatMap((ways) => ways.rest), spill: all.flatMap((ways) => ways.spill ?? []) })
export const mapWays = ({ ways, by }: { ways: Ways; by: (text: string) => string }): Ways => ({ mine: ways.mine.map(by), rest: ways.rest.map(by), spill: ways.spill?.map(by) })
export const keepWays = ({ ways, test }: { ways: Ways; test: (text: string) => boolean }): Ways => ({ mine: ways.mine.filter(test), rest: ways.rest.filter(test), spill: ways.spill?.filter(test) })

/** What the lines ask about a country as it is today: its middle income in dollars a day, its mean temperature and its people. */
export type Lands = Map<string, { income: number; heat: number; pop: number }>
/** How many lines of an occasion a country has at each age, how many one has that few come from, and how much richer than today a country is thought to be by the time it says them. */
const share = 3, wide = 5, richer = [1.5, 4]

const scatter = (text: string): number => { let hash = 2166136261; for (let k = 0; k < text.length; k++) hash = Math.imul(hash ^ text.charCodeAt(k), 16777619); return (hash ^ (hash >>> 15)) >>> 0 }

/**
 * Two births of one country who meet in one future should not find the same private line either. So within a future each line of a list belongs to the births of every so many years: the list is put in order
 * by the ages it is for, shuffled within them by the future and the country, and dealt out year by year. Two births less than eleven years apart have no line in common. The lists go round after different
 * numbers of years, so that a mother and a daughter of 24 years do not share a hand either.
 */
export const apartBy = 11
const longer = 5
type Birth = Pick<Reader, 'iso3' | 'born' | 'seed'>
const orders = new WeakMap<readonly unknown[], Map<string, { places: number[]; cycle: number }>>()
/** For each line of a list 0 where it is this reader's. For the others a number that is smallest where its owners were born furthest from the reader. */
export function turnsOf({ lines, birth: { iso3, born, seed } }: { lines: readonly unknown[]; birth: Birth }): number[] {
  if (seed === undefined) return lines.map(() => 0)
  let known = orders.get(lines)
  if (!known) { known = new Map(); orders.set(lines, known) }
  const id = `${seed} ${iso3}`
  let order = known.get(id)
  if (!order) {
    const from = (line: unknown): number => (Array.isArray(line) && typeof line[0] === 'number' ? 1000 * line[0] + Number(line[1]) : 0), called = `${id} ${lines.length} ${JSON.stringify(lines[0] ?? '').slice(0, 60)}`
    const cycle = apartBy + (scatter(`${called} cycle`) % longer), first = scatter(`${called} first`) % cycle, mixed = lines.map((_, k) => scatter(`${called} ${k}`)), places: number[] = []
    for (const [place, k] of lines.map((_, k) => k).sort((a, b) => from(lines[a]) - from(lines[b]) || mixed[a] - mixed[b]).entries()) places[k] = (first + place) % cycle
    order = { places: places, cycle: cycle }
    known.set(id, order)
  }
  const { places, cycle } = order
  return places.map((place) => { const turn = (((born - place) % cycle) + cycle) % cycle; return turn === 0 ? 0 : 0.1 + Math.abs(turn - cycle / 2 + 0.1) })
}
/** Takes the lines of a list that are this reader's, and keeps the others for a place that cannot stay empty. */
export function dealtOut<T>({ lines, birth, fits, say }: { lines: readonly T[]; birth: Birth; fits: (line: T) => boolean; say: (line: T) => string }): Ways {
  const turns = turnsOf({ lines: lines, birth: birth }), fit = lines.flatMap((line, k) => (fits(line) ? [k] : []))
  return { mine: fit.filter((k) => turns[k] === 0).map((k) => say(lines[k])), rest: [], spill: fit.filter((k) => turns[k] !== 0).sort((a, b) => turns[a] - turns[b]).map((k) => say(lines[k])) }
}
type Dealt = { load: number[]; of: Map<string, Set<number>> }
const dealt = new WeakMap<Lands, WeakMap<readonly Line[], Map<string, Dealt>>>()

/** Gives a country some of the lines that fit it, those that are taken least. */
function take({ fit, iso3, load, own, some }: { fit: number[]; iso3: string; load: number[]; own: Set<number>; some: number }): void {
  const free = fit.filter((k) => !own.has(k)).sort((a, b) => load[a] - load[b] || scatter(`${iso3} ${a}`) - scatter(`${iso3} ${b}`))
  for (const k of free.slice(0, Math.max(0, some - fit.filter((k) => own.has(k)).length))) own.add(k)
}
/** The lines of one occasion at one age, dealt out among the countries that are read most. */
function dealOf({ lines, lands, reader }: { lines: readonly Line[]; lands: Lands; reader: Reader }): Dealt {
  const age = Math.max(...lines.map(([from]) => from).filter((from) => from <= reader.age), 0)
  const here = lines.flatMap((line, k) => (line[0] <= age && line[1] >= reader.age ? [k] : []))
  const key = [here.join(), reader.calm, reader.nth > 1, holds.promised(reader), holds.later(reader), reader.given, reader.hundred, ...(reader.memory ? [reader.memory.kind, reader.memory.close, holds.six(reader), holds.ten(reader), holds.eighteen(reader), holds.old(reader)] : [])].join('|')
  let lists = dealt.get(lands)
  if (!lists) { lists = new WeakMap(); dealt.set(lands, lists) }
  let deals = lists.get(lines)
  if (!deals) { deals = new Map(); lists.set(lines, deals) }
  const known = deals.get(key)
  if (known) return known
  const deal: Dealt = { load: lines.map(() => 0), of: new Map() }
  for (const iso3 of visited) {
    const land = lands.get(iso3), own = new Set<number>()
    if (!land) continue
    const incomes = richer.map((times) => land.income * times).filter((income, k, all) => k === 0 || drawnUp(income) !== drawnUp(all[0]))
    for (const income of incomes) take({ fit: here.filter((k) => fits({ line: lines[k], reader: { ...reader, iso3: iso3, heat: land.heat, pop: land.pop, income: income } })), iso3: iso3, load: deal.load, own: own, some: share })
    for (const k of own) deal.load[k]++
    deal.of.set(iso3, own)
  }
  deals.set(key, deal)
  return deal
}

const nothing: readonly Line[] = []
/** The lines of an occasion that fit a reader: those written for the country and those dealt to it, then the others, the least used first. */
export function waysOf({ lines, own = nothing, reader, lands }: { lines: readonly Line[]; own?: readonly Line[]; reader: Reader; lands: Lands }): Ways {
  const { load, of } = dealOf({ lines: lines, lands: lands, reader: reader }), { iso3 } = reader
  const fit = lines.flatMap((line, k) => (fits({ line: line, reader: reader }) ? [k] : [])), mine = new Set([...(of.get(iso3) ?? [])].filter((k) => fit.includes(k)))
  // A country that nobody is expected from, or one that has become richer than anybody thought, takes what is least used.
  take({ fit: fit, iso3: iso3, load: load, own: mine, some: of.has(iso3) ? share : wide })
  const say = (line: Line): string => filled({ text: line[2], reader: reader }), turns = turnsOf({ lines: lines, birth: reader }), its = (k: number): boolean => turns[k] === 0
  const byLoad = (a: number, b: number): number => load[a] - load[b] || scatter(`${iso3} ${a}`) - scatter(`${iso3} ${b}`)
  // What was written for the country has as good a chance as what was dealt to it.
  const written = dealtOut({ lines: own, birth: reader, fits: (line) => fits({ line: line, reader: reader }), say: say })
  return {
    mine: [...written.mine, ...written.mine, ...[...mine].filter(its).map((k) => say(lines[k]))], rest: fit.filter((k) => !mine.has(k) && its(k)).sort(byLoad).map((k) => say(lines[k])),
    spill: [...(written.spill ?? []), ...fit.filter((k) => !its(k)).sort((a, b) => turns[a] - turns[b]).map((k) => say(lines[k]))],
  }
}
/**
 * News from far away reaches more readers than there are lines about it. Where it touched nothing of theirs, only some of them have something of their own to say, the fewer the shorter the list,
 * and the others are told the news alone. Of what the whole world hears on one day (`everybody`) a reader says something only where it is the country's own line and the birth's.
 */
export function heard({ ways, lines, reader, everybody = false }: { ways: Ways; lines: readonly Line[]; reader: Reader; everybody?: boolean }): Ways {
  const speaks = ways.mine.length > 0 || (!everybody && scatter(`heard ${reader.iso3} ${reader.born} ${reader.seed} ${lines[0]?.[2] ?? ''}`) % 100 < Math.min(65, 2 * lines.length))
  return speaks ? { mine: ways.mine, rest: everybody ? [] : ways.rest } : none
}
