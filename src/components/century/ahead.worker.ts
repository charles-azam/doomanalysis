import type { Century, Setup } from '../../model/century/setup.ts'
import { centuryWithout, isOpen, setupWithout } from '../../model/century/without.ts'
import { withLuck } from './lucks.ts'

/** Runs centuries beside the page, so that the page can be read and scrolled while they run. */
export type Asked = { id: number; seed: number; removed: string[]; scales: Float32Array }
export type Answer = { id: number; run: Century }
/** One more time with other luck (lucks.ts), and how many fewer people are killed then. */
export type Lucky = { id: number; seed: number; removed: string[]; cut: { key: string; year: number }; luck: number }
export type Spared = { id: number; fewer: number | null }
let setup: Promise<Setup> | null = null
self.addEventListener('message', (event: MessageEvent<Asked | Lucky>) => {
  const asked = event.data, { id, seed, removed } = asked
  setup ??= fetch('/century/engine.json').then((answer) => answer.json() as Promise<Setup>)
  void setup.then((data) => self.postMessage('cut' in asked
    ? { id: id, fewer: withLuck({ setup: setupWithout({ setup: data, removed: removed }), seed: seed, removed: removed.filter((key) => !isOpen(key)), cut: asked.cut, luck: asked.luck }) } satisfies Spared
    : { id: id, run: centuryWithout({ setup: data, seed: seed, removed: removed, scales: asked.scales }) } satisfies Answer))
})
