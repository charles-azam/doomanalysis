import type { Century } from './setup.ts'

/** The five levels of research/century/tests.md. */
export const levels = [
  { level: 1, name: 'Limited', from: 0, says: 'under 1% of humanity' },
  { level: 2, name: 'Serious', from: 0.01, says: '1 to 10%' },
  { level: 3, name: 'Severe', from: 0.1, says: '10 to 50%' },
  { level: 4, name: 'Global catastrophe', from: 0.5, says: 'over 50%, and the world recovers' },
  { level: 5, name: 'Doom', from: 0.9, says: 'no recovery, or the end of human control' },
] as const
export type Level = 1 | 2 | 3 | 4 | 5
export const levelOfShare = (share: number): Level => (share < 0.01 ? 1 : share < 0.1 ? 2 : share < 0.5 ? 3 : 4)

/** The worst level a century reaches: by its dead over any ten years, by the people who have lost decent living conditions, and by both together. */
export function levelOf({ run }: { run: Pick<Century, 'world' | 'stopped' | 'ending'> }): { dead: Level; lost: Level; both: Level; deadMost: number; lostMost: number } {
  const lived = run.world.filter(({ year }) => run.stopped === null || year < run.stopped)
  const deadMost = Math.max(...lived.map(({ killed10 }) => killed10)), lostMost = Math.max(...lived.map(({ lost }) => lost)), bothMost = Math.max(...lived.map(({ killed10, lost }) => killed10 + lost))
  // Nothing is simulated after more than half of all people died in a year. Whether such a world recovers is judged: it does unless nine in ten are dead. Machines that take over leave no way back.
  if (run.stopped !== null) {
    const before = lived[lived.length - 1]?.pop ?? 1, after = run.world.find(({ year }) => year === run.stopped)?.pop ?? 0
    const end: Level = run.ending === 'machines' || after < before * 0.1 ? 5 : 4
    return { dead: end, lost: levelOfShare(lostMost), both: end, deadMost: 1, lostMost: lostMost }
  }
  return { dead: levelOfShare(deadMost), lost: levelOfShare(lostMost), both: levelOfShare(bothMost), deadMost: deadMost, lostMost: lostMost }
}

/** What brings a future to level 3 or worse. */
export const causes = ['war', 'disease', 'machines', 'poverty', 'heat'] as const
export type Cause = (typeof causes)[number]
/** What did most: the deadliest event of the ten worst years where the dead come first, and otherwise what took decent living conditions from more people. */
export function causeOf({ run }: { run: Pick<Century, 'world' | 'stopped' | 'ending' | 'events'> }): Cause {
  if (run.stopped !== null) return run.ending === 'machines' ? 'machines' : run.ending === 'war' ? 'war' : causeOfDead({ events: run.events, year: run.stopped })
  const worst = run.world.reduce((a, b) => (b.killed10 + b.lost > a.killed10 + a.lost ? b : a))
  if (worst.killed10 > worst.lost) return causeOfDead({ events: run.events, year: worst.year })
  return worst.inHeat > worst.lost / 2 ? 'heat' : 'poverty'
}
function causeOfDead({ events, year }: { events: Century['events']; year: number }): Cause {
  const near = events.filter((event) => event.year > year - 10 && event.year <= year && (event.type === 'nuclear-use' || event.type === 'pandemic' || event.type === 'ai' || event.type === 'ruin'))
  const largest = near.reduce<(typeof near)[number] | null>((a, b) => (a === null || (b.size ?? 0) > (a.size ?? 0) ? b : a), null)
  return largest === null || largest.type === 'nuclear-use' ? 'war' : largest.type === 'pandemic' ? 'disease' : 'machines'
}

type Range = [low: number, middle: number, high: number]
type Part = { futures: number; levels: number[]; poorer: Range; income: Range }
/** One of the three answers of societies. Levels are counted from 1 to 5; ranges hold eight futures in ten. `reached` holds the levels by the end of each of `years`, `wars` the share of futures with a war of two states by each of `until`. */
export type Row = {
  levels: number[]; dead: number[]; lost: number[]; reached: number[][]; causes: Record<Cause, number>; boom: Part; plain: Part; poorer: Range; score: Range; atWar: number[]
  world: Record<'lost' | 'inHeat' | 'warming' | 'income', Range[]>; wars: [pair: string, first: number, second: number, third: number][]
}
export type LevelsFile = { futures: number; years: number[]; until: number[]; rows: Record<'mild' | 'severe' | 'extreme', Row> }
