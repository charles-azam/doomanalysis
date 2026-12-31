import type { Spine } from './shelf.ts'

/** The futures that take turns: those of the shelf that reach 2100, from the worst to the best, evenly spaced. Their numbers say nothing of what they hold, so in the order of the numbers good days and bad ones mix. */
export const turnsOf = ({ spines }: { spines: Spine[] }): number[] => spines.filter((spine) => spine.stops === null).map((spine) => spine.seed).sort((a, b) => a - b)

/** The first of them came on 24 December 2026. The day is the one on the reader's own calendar, the date that the page prints. */
const first = Date.UTC(2026, 11, 24)
export function futureOf({ turns, date }: { turns: number[]; date: Date }): number {
  const days = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - first) / 86_400_000)
  return turns[((days % turns.length) + turns.length) % turns.length]
}
