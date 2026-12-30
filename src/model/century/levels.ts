import type { Century } from './setup.ts'

/** The five levels of research/century/tests.md. */
export const levels = [
  { level: 1, name: 'Limited', from: 0, says: 'under 1% of humanity', color: '#dfe7ec', dark: false },
  { level: 2, name: 'Serious', from: 0.01, says: '1 to 10%', color: '#f3cf9b', dark: false },
  { level: 3, name: 'Severe', from: 0.1, says: '10 to 50%', color: '#e08a4f', dark: false },
  { level: 4, name: 'Global catastrophe', from: 0.5, says: 'over 50%, and the world recovers', color: '#a8322c', dark: true },
  { level: 5, name: 'Doom', from: 0.9, says: 'no recovery, or the end of human control', color: '#161513', dark: true },
] as const
export type Level = 1 | 2 | 3 | 4 | 5
/** The same levels in the words of the front page, which shows no numbers for them: the first two together, since hardly a future stays under the first. `from` and `to` are levels. */
export const outcomes = [
  { from: 1, to: 2, name: 'Fewer than 1 person in 10', like: 'as in the Second World War, or less', color: levels[1].color },
  { from: 3, to: 3, name: '1 to 5 people in 10', like: 'as in Europe during the Black Death', color: levels[2].color },
  { from: 4, to: 4, name: 'More than half of humanity', like: 'and the world recovers', color: levels[3].color },
  { from: 5, to: 5, name: 'Humanity never recovers', like: 'or machines take control', color: levels[4].color },
] as const
export const levelOfShare = (share: number): Level => (share < 0.01 ? 1 : share < 0.1 ? 2 : share < 0.5 ? 3 : 4)

/** The worst level a century reaches: by its dead over any ten years, by the people who have lost decent living conditions, and by the worse of the two. The two are counted apart and never added. */
export function levelOf({ run }: { run: Pick<Century, 'world' | 'stopped' | 'ending'> }): { dead: Level; lost: Level; both: Level; deadMost: number; lostMost: number } {
  const lived = run.world.filter(({ year }) => run.stopped === null || year < run.stopped)
  const deadMost = Math.max(...lived.map(({ killed10 }) => killed10)), lostMost = Math.max(...lived.map(({ lost }) => lost))
  // Nothing is simulated after more than half of all people died in a year. Whether such a world recovers is judged: it does unless nine in ten are dead. Machines that take over leave no way back.
  if (run.stopped !== null) {
    const before = lived[lived.length - 1]?.pop ?? 1, after = run.world.find(({ year }) => year === run.stopped)?.pop ?? 0
    const end: Level = run.ending === 'machines' || after < before * 0.1 ? 5 : 4
    return { dead: end, lost: levelOfShare(lostMost), both: end, deadMost: 1, lostMost: lostMost }
  }
  return { dead: levelOfShare(deadMost), lost: levelOfShare(lostMost), both: levelOfShare(Math.max(deadMost, lostMost)), deadMost: deadMost, lostMost: lostMost }
}

/** What brings a future to level 3 or worse. */
export const causes = ['war', 'disease', 'machines', 'poverty', 'heat'] as const
export type Cause = (typeof causes)[number]
/** What did most: the deadliest event of the ten worst years where the dead alone reach the level, and otherwise what took decent living conditions from more people. */
export function causeOf({ run }: { run: Pick<Century, 'world' | 'stopped' | 'ending' | 'events'> }): Cause {
  if (run.stopped !== null) return run.ending === 'machines' ? 'machines' : run.ending === 'war' ? 'war' : causeOfDead({ events: run.events, year: run.stopped })
  const { dead, lost } = levelOf({ run: run }), worst = run.world.reduce((a, b) => (dead >= lost ? b.killed10 > a.killed10 : b.lost > a.lost) ? b : a)
  if (dead >= lost) return causeOfDead({ events: run.events, year: worst.year })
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
  levels: number[]; dead: number[]; lost: number[]; reached: number[][]; causes: Record<Cause, number>; boom: Part; plain: Part; poorer: Range; atWar: number[]
  world: Record<'lost' | 'inHeat' | 'warming' | 'income', Range[]>; wars: [pair: string, first: number, second: number, third: number][]
}
export type LevelsFile = { futures: number; years: number[]; until: number[]; rows: Record<'mild' | 'severe' | 'extreme', Row> }

/** The members of NATO in Europe. A war of Russia with any of them is counted once more under `NATO-RUS`, since it is spread over many pairs. */
export const europeInNato = ['ALB', 'BEL', 'BGR', 'CZE', 'DEU', 'DNK', 'ESP', 'EST', 'FIN', 'FRA', 'GBR', 'GRC', 'HRV', 'HUN', 'ISL', 'ITA', 'LTU', 'LUX', 'LVA', 'MKD', 'MNE', 'NLD', 'NOR', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'SWE']
/** The three assumptions, in the words of the pages. */
export const answersSaid = {
  mild: { name: 'Societies adapt', says: 'Warming costs what economists find for losses that do not last. A crisis in one country leaves the others alone.' },
  severe: { name: 'They adapt badly', says: 'A degree costs about five times as much. Crises spread by half.' },
  extreme: { name: 'Crises set each other off', says: 'A degree costs a quarter of output. Crises spread in full, and income shields nobody from storms.' },
} as const
export const causeNames: Record<Cause, string> = { war: 'Nuclear war', disease: 'Disease', machines: 'AI out of control', poverty: 'People pushed back into poverty', heat: 'Heat that people cannot escape' }
