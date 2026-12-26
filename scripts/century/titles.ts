import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { choicesOf } from '../../src/model/century/book.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * Keeps the ten thousand told futures apart: no two of them have the same title, nor the same line under it. A future has the titles that go with what its office said, and its event can be put in
 * several ways. Each future takes the first that no other has, those with the fewest first. The list holds which one, a character for each future.
 * Run it after the engine, its data or the sentences of the telling have changed. Writes src/data/century/telling/titles.json in about half an hour.
 * nice node --experimental-strip-types scripts/century/titles.ts [futures] [workers, 3]
 */
const step = 25, most = 36
type Choices = { titles: string[]; subjects: string[]; further: string[] }

if (!isMainThread) {
  const setup = loadSetup({ from: 2025 }), words = loadWords()
  parentPort!.on('message', (first: number) => {
    const found: Choices[] = Array.from({ length: step }, (_, k) => choicesOf({ century: century({ setup: setup, seed: first + k, to: 2100 }), words: words }))
    parentPort!.postMessage(found.map(({ titles, subjects, further }) => ({ titles: titles.slice(0, most), subjects: subjects, further: further.slice(0, most - subjects.length) })))
  })
} else {
  const futures = Math.ceil(Number(process.argv[2] ?? 10000) / step) * step
  const pool = Array.from({ length: Number(process.argv[3] ?? 3) }, () => new Worker(fileURLToPath(import.meta.url)))
  const found = (await share<number, Choices[]>({ pool: pool, tasks: Array.from({ length: futures / step }, (_, k) => 1 + k * step), name: 'titles', began: Date.now() })).flat()
  await Promise.all(pool.map((worker) => worker.terminate()))
  /** Each takes the first that is free. One that finds none asks the holder of one of its own to take another, and then takes the first free one of its `further` ones, which stand behind its own. */
  const deal = (lists: string[][], further: string[][] = []): { places: string; twice: number } => {
    const holder = new Map<string, number>(), place = new Map<number, number>()
    const settle = (future: number, seen: Set<string>): boolean => {
      for (const [k, text] of lists[future].entries()) {
        if (seen.has(text)) continue
        seen.add(text)
        const other = holder.get(text)
        if (other === undefined || settle(other, seen)) { holder.set(text, future); place.set(future, k); return true }
      }
      return false
    }
    const left = lists.map((_, future) => future).sort((a, b) => lists[a].length - lists[b].length || a - b).filter((future) => lists[future].length > 0 && !settle(future, new Set())).filter((future) => {
      const free = (further[future] ?? []).findIndex((text) => !holder.has(text))
      if (free < 0) return true
      holder.set(further[future][free], future)
      place.set(future, lists[future].length + free)
      return false
    })
    return { places: lists.map((_, future) => (place.get(future) ?? 0).toString(36)).join(''), twice: left.length }
  }
  const titles = deal(found.map((entry) => entry.titles)), subjects = deal(found.map((entry) => entry.subjects), found.map((entry) => entry.further))
  writeFileSync('src/data/century/telling/titles.json', `{\n "futures": ${futures},\n "titles": "${titles.places}",\n "subjects": "${subjects.places}"\n}\n`)
  stamped({ results: ['titles.json'] })
  console.log(`${futures} futures: ${titles.twice} share their title, ${subjects.twice} share the line under it, ${found.filter((entry) => entry.subjects.length === 0).length} have no line`)
}
