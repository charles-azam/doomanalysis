import { play, wordData, wordsFor } from '../runtime.ts'
import { takeOut } from '../taking.ts'
import { toldHere } from '../told.ts'
import { volumeOf, type Opened, type Volume } from '../film.ts'
import { tell } from '../../../model/century/telling.ts'
import { scriptOf, without, type Script } from './script.ts'

/** Plays a century beside the page and finds its film; then the same century without the event that changes it most. */
export type Asked = { ask: 'film'; seed: number; /** How this browser tells it (told.ts). */ code: string | null } | { ask: 'without'; script: Script; /** The history as its author wrote it, else the one the last answer was made of. */ written: boolean }
export type Answer = { ask: 'film' | 'without'; script: Script }
const volumes = new Map<number, Volume>()
async function filmOf({ seed, code }: { seed: number; code: string | null }): Promise<Script> {
  const [run, words] = await Promise.all([play({ seed: seed }), wordData()]), told = await toldHere({ century: run, words: words, wordsFor: wordsFor, code: code })
  const volume = volumeOf({ run: run, data: tell({ century: run, words: told.words, book: told.book }), words: told.words })
  volumes.set(seed, volume)
  return scriptOf({ run: run, opened: { volume: volume, hinges: [], lucks: {} }, words: told.words })
}
async function filmWithout({ script, written }: { script: Script; written: boolean }): Promise<Script | null> {
  const { seed, cut } = script, whole = volumes.get(seed) ?? (written ? ((await (await fetch(`/century/future/${seed}.json`)).json()) as Opened).volume : null)
  if (whole === null || cut === null) return null
  const taken = await takeOut({ whole: whole, keys: [cut.key] }), [run, now, words] = await Promise.all([play({ seed: seed }), play({ seed: seed, removed: [cut.key] }), wordData()])
  return taken === null ? null : without({ script: script, whole: run, run: now, volume: taken, words: words })
}
self.addEventListener('message', (event: MessageEvent<Asked>) => {
  const asked = event.data
  void (asked.ask === 'film' ? filmOf(asked) : filmWithout(asked)).then((script) => { if (script !== null) self.postMessage({ ask: asked.ask, script: script } satisfies Answer) })
})
