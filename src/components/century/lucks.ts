import { century } from '../../model/century/engine.ts'
import type { Setup } from '../../model/century/setup.ts'

/** The seeds of the other luck lie far from those of the futures, and the second half of a bell-curve draw is made at a distance from its year (draws.ts), as in scripts/century/hinges-average.ts. */
const elsewhere = 1_000_000, half = 100_003
/** How often the years after an event are played again to tell what is chance. */
export const lucks = 10
/** What was worked out beforehand for the written histories (scripts/century/lucks.ts): for each history, and each event it offers to take out, how many fewer people are killed without it each time. */
export type LucksFile = Record<string, Record<string, number[]>>
/**
 * How many fewer people are killed without an event when the years after it are played again with other luck: the same new luck for the history with it and for the one without.
 * Null where the event does not come, since the two would be one. What is drawn once for a whole century stays.
 */
export function withLuck({ setup, seed, removed, cut, luck }: { setup: Setup; seed: number; /** The events already out of both. */ removed: string[]; cut: { key: string; year: number }; /** Which of the other lucks: 0, 1, 2. */ luck: number }): number | null {
  const swap = { seed: elsewhere + luck, takes: (_process: string, _place: string | number, at: number): boolean => at % half > cut.year }
  const was = century({ setup: setup, seed: seed, to: 2100, swap: swap, removed: new Set(removed) })
  if (!was.events.some((event) => event.key === cut.key)) return null
  const now = century({ setup: setup, seed: seed, to: 2100, swap: swap, removed: new Set([...removed, cut.key]), scales: was.scales })
  return was.world[was.world.length - 1].dead - now.world[now.world.length - 1].dead
}
