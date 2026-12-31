import { allOut, fightsIn, fightsOf, type Fights, type FightsFile, type Old } from './fights.ts'
import { europeInNato } from './levels.ts'
import { slowDeadOf } from './measure.ts'
import type { Century, Happening } from './setup.ts'

/**
 * The bad side of the futures: every kind of catastrophe with its dead, the wars of each pair of states by how far they go, the shortages, and the life of each country in its
 * bad futures. A future that ends counts here as the worst there is: leaving it out makes a bad future look better than it is.
 */
type Kind = { id: string; group: 'war' | 'disease' | 'machines' | 'nature'; name: string; says: string; /** The dead from which an event of the kind is counted. */ least: number; /** Years over which it kills. */ years: number; /** Whether a history names it in the list of what else happened, and not in its text. */ listed?: boolean; is: (event: Happening) => boolean }
export const kinds: Kind[] = [
  { id: 'general', group: 'war', name: 'A nuclear war of great powers', says: '1,000 weapons or more', least: 0, years: 10, is: (event) => event.type === 'nuclear-use' && event.detail === 'general' },
  { id: 'regional', group: 'war', name: 'A regional nuclear war', says: '4 to 250 weapons', least: 0, years: 10, is: (event) => event.type === 'nuclear-use' && event.detail === 'regional' },
  { id: 'few', group: 'war', name: 'One to three nuclear weapons used', says: 'and no more', least: 0, years: 10, is: (event) => event.type === 'nuclear-use' && event.detail === 'few' },
  { id: 'war', group: 'war', name: 'An all-out war of two states', says: 'a new one, deadlier than that of Russia and Ukraine so far: 450,000 killed in battle or more', least: allOut, years: 10, is: (event) => event.type === 'interstate-end' },
  { id: 'civil', group: 'war', name: 'An all-out civil war', says: 'a new one, with 450,000 killed in battle or more', least: allOut, years: 10, is: () => false },
  { id: 'ruin', group: 'machines', name: 'Machines end human civilisation', says: 'an AI escapes and is not stopped', least: 0, years: 10, is: (event) => event.type === 'ruin' },
  { id: 'escape', group: 'machines', name: 'An AI escapes and is stopped', says: 'after it has killed many', least: 0, years: 10, is: (event) => event.type === 'ai' && event.about === 'escape' },
  { id: 'made', group: 'disease', name: 'A pandemic made by people', says: 'released on purpose or by accident', least: 0, years: 10, is: (event) => event.type === 'pandemic' && event.about === 'engineered' },
  { id: 'great', group: 'disease', name: 'A pandemic as deadly as that of 1918', says: 'or deadlier, from nature', least: 0, years: 10, is: (event) => event.type === 'pandemic' && (event.about === 'pandemic-1918-size' || event.about === 'pandemic-ten-times-1918') },
  { id: 'covid', group: 'disease', name: 'A pandemic like Covid-19', says: 'from nature', least: 0, years: 10, is: (event) => event.type === 'pandemic' && event.about === 'pandemic-covid-size' },
  { id: 'slow', group: 'disease', name: 'An epidemic that kills for decades', says: 'as HIV does', least: 0, years: 45, listed: true, is: (event) => event.type === 'epidemic' },
  { id: 'famine', group: 'nature', name: 'A famine that kills a million', says: 'or more, in one country', least: 1_000_000, years: 10, is: (event) => event.type === 'famine' },
  { id: 'disaster', group: 'nature', name: 'A natural disaster that kills 500,000', says: 'or more: an earthquake, a flood, a storm or a volcano', least: 500_000, years: 10, is: (event) => event.type === 'hazard' },
]
/** The years by which wars are counted. */
export const warYears = [2035, 2050, 2100] as const
/** A shortage counts from the year in which the price of the good is this many times what it was. */
export const dear = 2

type Struck = { /** Dead of the deadliest event of the kind, and its year. */ size: number; year: number; key: string; /** Dead of all of them. */ all: number; /** It killed more than everything else that began in the ten years around it. */ alone: boolean }
type Fought = { /** The first new war. */ year: number; allOut: number | null; nuclear: number | null }
export type Seen = { seed: number; stopped: number | null; struck: Record<string, Struck>; fights: Fights; wars: Record<string, Fought>; dear: string[]; /** Score of each country in 2100 and in its worst year from the second on: 0 where the record ends. */ last: number[]; worst: number[] }

/** A war that was already being fought at the start is not a new one. */
const isNew = (event: Happening | undefined): boolean => event !== undefined && (event.type === 'interstate-war' || event.type === 'interstate-rise') && event.detail !== 'known'
export const pairsOf = (places: string[]): string[] => { const sides = [...places.slice(0, 2)].sort(); return [sides.join('-'), ...(sides.includes('RUS') && sides.some((iso3) => europeInNato.includes(iso3)) ? ['NATO-RUS'] : [])] }

export function seenIn({ run, old }: { run: Pick<Century, 'seed' | 'stopped' | 'events' | 'ids' | 'world' | 'from' | 'to'> & { series: Pick<Century['series'], 'score' | 'civil' | 'fallen'> }; /** The wars between states at the start (`oldOf`). */ old: Old }): Seen {
  const byNumber = new Map(run.events.map((event) => [event.n, event])), begun = (event: Happening): boolean => event.because.some((n) => isNew(byNumber.get(n)))
  // An epidemic that kills for decades has killed only a part of its toll when the record stops.
  const dead = new Map(run.events.map((event) => [event.n, event.type === 'epidemic' ? slowDeadOf({ century: run, event: event }) : (event.size ?? 0)])), sizeOf = (event: Happening): number => dead.get(event.n)!
  const deadly = run.events.filter((event) => kinds.some(({ least, is }) => is(event) && sizeOf(event) > 0 && sizeOf(event) >= least) && (event.type !== 'interstate-end' || begun(event)))
  const struck: Seen['struck'] = {}
  for (const { id, is } of kinds) {
    const own = deadly.filter(is)
    if (own.length === 0) continue
    const top = own.reduce((a, b) => (sizeOf(b) > sizeOf(a) ? b : a)), others = deadly.filter((event) => event !== top && Math.abs(event.year - top.year) < 10).reduce((sum, event) => sum + sizeOf(event), 0)
    struck[id] = { size: sizeOf(top), year: top.year, key: top.key, all: own.reduce((sum, event) => sum + sizeOf(event), 0), alone: others < sizeOf(top) }
  }
  // A civil war has no event that holds its dead: it is joined from its years.
  const fights = fightsIn({ run: run, old: old }), great = fights.civil.filter(({ dead }) => dead >= allOut)
  if (great.length > 0) { const top = great.reduce((a, b) => (b.dead > a.dead ? b : a)); struck.civil = { size: top.dead, year: top.year, key: top.key, all: great.reduce((sum, { dead }) => sum + dead, 0), alone: true } }
  const wars: Seen['wars'] = {}
  for (const event of run.events) for (const pair of event.places.length < 2 ? [] : pairsOf(event.places)) {
    const entry = wars[pair]
    if (isNew(event)) wars[pair] ??= { year: event.year, allOut: null, nuclear: null }
    else if (event.type === 'nuclear-use') wars[pair] = { year: entry?.year ?? event.year, allOut: entry?.allOut ?? event.year, nuclear: entry?.nuclear ?? event.year }
    else if (event.type === 'interstate-end' && begun(event) && (event.size ?? 0) >= allOut && entry !== undefined) entry.allOut ??= event.year
  }
  const count = run.ids.length, { score } = run.series, end = run.world.length - 1
  return {
    seed: run.seed, stopped: run.stopped, struck: struck, fights: fights, wars: wars, dear: [...new Set(run.events.filter((event) => event.type === 'shortage' && (event.size ?? 0) >= dear).map((event) => event.about!))],
    last: run.ids.map((_, at) => (run.stopped === null ? score[end * count + at] : 0)),
    worst: run.ids.map((_, at) => { if (run.stopped !== null) return 0; let low = 1; for (let year = 1; year <= end; year++) low = Math.min(low, score[year * count + at]); return low }),
  }
}

export type Range = [low: number, middle: number, high: number]
export type Told = { futures: number; /** Dead of the deadliest one in each future that holds one: the middle eight in ten. */ dead: Range; /** Dead of all of them, on the average of every future. */ mean: number; year: number; example: { seed: number; year: number; dead: number; /** Per thousand of its people whom it kills, by country. */ killed: Record<string, number> } | null }
export type WorstFile = {
  futures: number; ended: number; kinds: Record<string, Told>; fights: FightsFile
  /** Futures with a new war by each of `warYears`, then with an all-out war and with a nuclear one by the last. */
  wars: [pair: string, first: number, second: number, third: number, allOut: number, nuclear: number][]
  dear: Record<string, number>; /** Futures in which any good doubles in price. */ anyDear: number
  /** Life score of each country in 2100 in its bad, middle and good future, then in its worst year: in the middle future and in the bad one. */
  places: Record<string, [...Range, worstMiddle: number, worstBad: number]>
}
const near = (value: number, digits = 3): number => Number(value.toPrecision(digits))
/** The value under which a share of the futures lies. */
export const quantile = ({ values, at }: { values: number[]; at: number }): number => { const row = [...values].sort((a, b) => a - b); return row[Math.min(row.length - 1, Math.floor(at * row.length))] }

/** The futures that can show a kind, the best first: their dead are the nearest to the middle, nothing else killed as many around it, and all its years are lived. */
export function examplesOf({ seen, id, middle, to = 2100 }: { seen: Seen[]; id: string; middle: number; to?: number }): { seed: number; struck: Struck }[] {
  const { years } = kinds.find((kind) => kind.id === id)!, all = seen.flatMap(({ seed, struck }) => (struck[id] === undefined ? [] : [{ seed: seed, struck: struck[id] }]))
  const off = ({ struck }: (typeof all)[number]): number => Math.abs(Math.log(struck.size / middle))
  return all.filter(({ struck }) => struck.alone && struck.year + years - 1 <= to).sort((a, b) => off(a) - off(b))
}
/** Per thousand of the people of each country whom one event killed: the dead of the future less those of the same future without it. Over the decades of a slow epidemic the two futures drift apart, so only its own kind of death is compared. */
export function killedBy({ run, without, year, years }: { run: Century; without: Century; year: number; years: number }): Record<string, number> {
  const slowly = years > 10, count = run.ids.length, first = year - run.from, last = Math.min(run.world.length - 1, first + years - 1, run.stopped === null ? Infinity : run.stopped - run.from)
  return Object.fromEntries(run.ids.map((iso3, at) => {
    let more = 0
    for (let k = first; k <= last; k++) { const i = k * count + at; more += run.series.slow[i] - without.series.slow[i] + (slowly ? 0 : run.series.killed[i] - without.series.killed[i]) }
    return [iso3, near(Math.min(1000, Math.max(0, (1000 * more) / run.series.pop[(first - 1) * count + at])), 2)]
  }))
}
export function worstOf({ seen, ids, examples }: { seen: Seen[]; ids: string[]; examples: Record<string, NonNullable<Told['example']>>; }): WorstFile {
  const told = kinds.flatMap(({ id }): [string, Told][] => {
    const own = seen.flatMap(({ struck }) => (struck[id] === undefined ? [] : [struck[id]])), sizes = own.map(({ size }) => size)
    return own.length === 0 ? [] : [[id, { futures: own.length, dead: [0.1, 0.5, 0.9].map((at) => near(quantile({ values: sizes, at: at }))) as Range, mean: near(own.reduce((sum, { all }) => sum + all, 0) / seen.length), year: quantile({ values: own.map(({ year }) => year), at: 0.5 }), example: examples[id] ?? null }]]
  })
  const pairs = new Map<string, number[]>()
  for (const { wars } of seen) for (const [pair, { year, allOut: far, nuclear }] of Object.entries(wars)) {
    const row = pairs.get(pair) ?? [0, 0, 0, 0, 0]
    warYears.forEach((last, at) => { if (year <= last) row[at]++ })
    row[3] += Number(far !== null); row[4] += Number(nuclear !== null)
    pairs.set(pair, row)
  }
  const goods = [...new Set(seen.flatMap((one) => one.dear))]
  return {
    futures: seen.length, ended: seen.filter(({ stopped }) => stopped !== null).length, kinds: Object.fromEntries(told),
    fights: fightsOf({ seen: seen.map(({ fights }) => fights), ids: ids, years: warYears, from: 2025, to: warYears[2] }),
    wars: [...pairs].sort((a, b) => b[1][2] - a[1][2] || a[0].localeCompare(b[0])).slice(0, 60).map(([pair, counts]) => [pair, ...counts] as WorstFile['wars'][number]),
    dear: Object.fromEntries(goods.map((good): [string, number] => [good, seen.filter((one) => one.dear.includes(good)).length]).sort((a, b) => b[1] - a[1])), anyDear: seen.filter((one) => one.dear.length > 0).length,
    places: Object.fromEntries(ids.map((iso3, at) => { const last = seen.map((one) => one.last[at]), worst = seen.map((one) => one.worst[at]); return [iso3, [...[0.1, 0.5, 0.9].map((q) => near(quantile({ values: last, at: q }))), ...[0.5, 0.1].map((q) => near(quantile({ values: worst, at: q })))] as WorstFile['places'][string]] })),
  }
}
