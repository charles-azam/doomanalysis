import type { Century, Happening } from './setup.ts'

/** How an event led to a later one, by the record of its own century: every event names its causes. */

const same = (a: readonly string[], b: readonly string[]): boolean => [...a].sort().join() === [...b].sort().join()
const war = (event: Happening): boolean => ['interstate-war', 'interstate-rise', 'war-start', 'conflict-rise', 'conflict-start'].includes(event.type)
const over = (event: Happening): boolean => event.type === 'interstate-end' || event.type === 'conflict-end'

/** The shortest way from an event back to an earlier one, cause by cause, in the order of the years. Null where no cause of the later one goes back to the earlier one. */
export function wayTo({ run, from, to }: { run: Century; from: Happening; to: Happening }): Happening[] | null {
  const next = new Map<number, number>(), line = [to.n]
  for (let at = 0; at < line.length; at++) {
    if (line[at] === from.n) {
      const way = [from.n]
      while (way.at(-1) !== to.n) way.push(next.get(way.at(-1)!)!)
      return way.map((n) => run.events[n])
    }
    for (const cause of run.events[line[at]].because) if (cause >= from.n && cause !== to.n && !next.has(cause)) { next.set(cause, line[at]); line.push(cause) }
  }
  return null
}

/**
 * What stands between an event and a great one that followed from it: the events of the way that the other history does not hold, and the nuclear weapons used along it.
 * Three years at most lie between the first and the last. Shots at a border and the like go before a war does.
 */
export function between({ run, other, way }: { run: Century; other: ReadonlySet<string>; way: Happening[] }): Happening[] {
  const root = way[0], last = way[way.length - 1]
  const arms = run.events.filter((event) => event.type === 'nuclear-use' && event.n > root.n && event.n < last.n && wayTo({ run: run, from: root, to: event }) !== null && wayTo({ run: run, from: event, to: last }) !== null)
  const events = [...new Set([...way.slice(1, -1), ...arms])].filter((event) => !other.has(event.key)).sort((a, b) => a.year - b.year || a.n - b.n)
  const years = [...new Set(events.map((event) => event.year))].filter((year) => year > root.year && year < last.year), heavy = (year: number): boolean => events.some((event) => event.year === year && (war(event) || event.type === 'nuclear-use'))
  const kept = [...years.filter(heavy).slice(-3), ...years.filter((year) => !heavy(year))].slice(0, 3)
  return events.filter((event) => event.year === root.year || event.year === last.year || kept.includes(event.year))
}

/**
 * A war that the event ended. Without the event it goes on, and the great event of the other history comes out of it.
 * The other history has no cause to name for it: what is missing there is the end of the war.
 */
export function endedBy({ run, without, root, result }: { run: Century; without: Century; root: Happening; result: Happening }): Happening | null {
  const ends = run.events.filter((event) => over(event) && event.n > root.n && event.because.includes(root.n))
  return without.events.find((event) => event.n < result.n && war(event) && run.events.some((entry) => entry.key === event.key) && ends.some((end) => same(end.places, event.places)) && wayTo({ run: without, from: event, to: result }) !== null) ?? null
}
