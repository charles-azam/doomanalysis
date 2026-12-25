import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { ledgerOf, moves } from '../../src/components/century/ledger.ts'
import { lucks, withLuck, type LucksFile } from '../../src/components/century/lucks.ts'
import { offersOf } from '../../src/components/century/offers.ts'
import { openedOf } from '../../src/components/century/opened.ts'
import { passagesOf } from '../../src/components/century/passages.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import { writtenBooks } from '../../src/model/century/published.ts'
import type { Setup } from '../../src/model/century/setup.ts'
import { share } from './pool.ts'
import { stamp, stamped, stamps } from './stamp.ts'

/**
 * Whether it was luck, worked out beforehand for the events that the written histories offer to take out: the years after each of them are played ten more times with other luck, as the page
 * does for any other event. An event is left out where the page gives no sum: where one of the two records stops, or where the number of the killed hardly moves.
 * Run it after ifs.ts and shelf.ts, or after an ending was added to a book. With the numbers of some books, only these are played again. Writes src/data/century/lucks.json in about half a minute for each event.
 * nice node --experimental-strip-types scripts/century/lucks.ts [numbers of the books]
 */
type Task = { seed: number; cut: { key: string; year: number }; /** Which of the other lucks, or null for whether there is a sum at all. */ luck: number | null }
type Answer = number | boolean | null

if (!isMainThread) {
  const setup: Setup = loadSetup({ from: 2025 }), words = loadWords()
  /** Whether the page gives a sum of the killed for this event (Outcome.tsx). */
  const summed = ({ seed, cut }: Task): boolean => {
    const was = century({ setup: setup, seed: seed, to: 2100 }), now = century({ setup: setup, seed: seed, to: 2100, removed: new Set([cut.key]), scales: was.scales })
    return was.stopped === null && now.stopped === null && Math.abs(ledgerOf({ was: was, now: now, cut: cut, words: words }).fewer) >= moves
  }
  parentPort!.on('message', (task: Task) => parentPort!.postMessage((task.luck === null ? summed(task) : withLuck({ setup: setup, seed: task.seed, removed: [], cut: task.cut, luck: task.luck })) satisfies Answer))
} else {
  const path = 'src/data/century/lucks.json', began = Date.now(), all = writtenBooks().map((book) => book.seed), asked = process.argv.slice(2).map(Number)
  const seeds = asked.length === 0 ? all : asked
  const tasks = seeds.flatMap((seed): Task[] => {
    const opened = openedOf({ seed: seed }), { book, notes } = opened.volume.data
    return offersOf({ ...opened, passages: book.chapters.flatMap((chapter) => passagesOf({ chapter: chapter, notes: notes })) }).map(({ cut }) => ({ seed: seed, cut: { key: cut.key, year: cut.year }, luck: null }))
  })
  const pool = Array.from({ length: 2 }, () => new Worker(fileURLToPath(import.meta.url)))
  const holds = await share<Task, Answer>({ pool: pool, tasks: tasks, name: 'events', began: began }), kept = tasks.filter((_, k) => holds[k] === true)
  const again = await share<Task, Answer>({ pool: pool, tasks: kept.flatMap((task) => Array.from({ length: lucks }, (_, luck): Task => ({ ...task, luck: luck }))), name: 'plays', began: began })
  await Promise.all(pool.map((worker) => worker.terminate()))
  // What another engine made is not kept.
  const file: LucksFile = existsSync(path) && stamps()['lucks.json'] === stamp() ? (JSON.parse(readFileSync(path, 'utf8')) as LucksFile) : {}
  for (const seed of seeds) file[seed] = Object.fromEntries(kept.flatMap(({ seed: of, cut }, k) => (of === seed ? [[cut.key, again.slice(k * lucks, (k + 1) * lucks).filter((fewer): fewer is number => typeof fewer === 'number').map(Math.round)]] : [])))
  const lines = Object.entries(file).filter(([seed]) => all.includes(Number(seed))).map(([seed, events]) => ` "${seed}": {${Object.entries(events).map(([key, fewer]) => `\n  ${JSON.stringify(key)}: ${JSON.stringify(fewer)}`).join(',')}\n }`)
  writeFileSync(path, `{\n${lines.join(',\n')}\n}\n`)
  stamped({ results: ['lucks.json'] })
  console.log(`${kept.length} of ${tasks.length} events in ${seeds.length} books, ${Math.round((Date.now() - began) / 1000)} s`)
}
