import type { Options } from './engine.ts'
import type { Setup } from './setup.ts'

/** What machines have done to work by the end of a year: the people they have left without any, and the share of the office jobs of the world that they do. */
export type Idle = { year: number; people: number; taken: number }
/** Counts it while a future is played. The countries are only looked at, so the future is the same. Where the engine keeps every job, both stay at zero. */
export function idleOf({ setup }: { setup: Setup }): { idle: Idle[]; watch: NonNullable<Options['watch']> } {
  const idle: Idle[] = [], jobs = setup.jobs?.places
  return { idle: idle, watch: ({ year, when, countries }) => {
    if (when !== 'end' || jobs === undefined) return
    let people = 0, offices = 0, taken = 0
    for (const c of countries) {
      const { office, workers } = jobs[c.iso3], at = c.pop * workers
      people += at * (office * c.idle.desks + (1 - office) * c.idle.hands); offices += at * office; taken += at * office * c.taken.desks
    }
    idle.push({ year: year, people: people, taken: taken / offices })
  } }
}
