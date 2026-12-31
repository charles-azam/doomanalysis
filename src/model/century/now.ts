import { today } from './clock.ts'
import { century } from './engine.ts'
import type { Century, Setup } from './setup.ts'

/** How many futures are asked how the world stands today. They share what is known of 2026 and differ a little in what is not counted yet, as its growth. */
export const asked = 101
export type Now = {
  ids: string[]; /** The middle of those futures for one country, in the order of the engine. */ of: (args: { series: keyof Century['series']; at: number }) => number
  /** The same for the world. */ world: (args: { read: (year: Century['world'][number]) => number }) => number
}
/** The world today: the end of 2026, in the middle of the futures. */
export function nowOf({ setup }: { setup: Setup }): Now {
  const runs = Array.from({ length: asked }, (_, k) => century({ setup: setup, seed: 1 + k, to: today, quiet: true })), row = today - setup.start.year, { ids } = runs[0]
  const middle = (values: number[]): number => values.sort((a, b) => a - b)[asked >> 1]
  return {
    ids: ids, of: ({ series, at }) => middle(runs.map((run) => run.series[series][row * ids.length + at])),
    world: ({ read }) => middle(runs.map((run) => read(run.world[row]))),
  }
}
