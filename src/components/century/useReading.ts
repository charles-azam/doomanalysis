import type { Beat, Stop } from './film.ts'

export const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Where the film is after so many seconds. Between two stops the globe already turns to the next. With `even` every year on the way takes as long, for a film with the events of each year beside it. */
export function sceneAt({ reel, clock, even = false }: { reel: Stop[]; clock: number; even?: boolean }): { year: number; places: string[]; beat: Beat | null; over: boolean } {
  const at = reel.findLastIndex((stop) => stop.at <= clock), now = reel[at], next = reel[at + 1]
  if (!next) return { year: now.year, places: now.places, beat: now.beat, over: true }
  const left = now.at + now.hold
  if (clock < left) return { year: now.year, places: now.places, beat: now.beat, over: false }
  const part = (clock - left) / (next.at - left), eased = even ? part : part * part * (3 - 2 * part), reached = now.year + (next.year - now.year) * eased
  return { year: Math.min(next.year - 1, even ? Math.floor(reached) : Math.round(reached)), places: next.places, beat: null, over: false }
}
