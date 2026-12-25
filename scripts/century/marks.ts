import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { claimsOf } from '../../src/model/century/subject.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * In how many futures each claim about a century holds (src/model/century/subject.ts): that two states went to war, that a country had an uprising, that an epidemic killed a billion people.
 * One of them stands under the title of a told history, with this count behind it. What came in fewer than one future in two hundred is left out, and the page says “fewer than 1 of 100”.
 * Run it after the engine or its data have changed. Writes src/data/century/telling/shares.json in about five minutes.
 * nice node --experimental-strip-types scripts/century/marks.ts [futures]
 */
const rare = 0.005
const step = 25

if (!isMainThread) {
  const setup = loadSetup({ from: 2025 })
  parentPort!.on('message', (first: number) => {
    const found: string[][] = Array.from({ length: step }, (_, k) => [...new Set(claimsOf({ century: century({ setup: setup, seed: first + k, to: 2100 }) }).map(({ id }) => id))])
    parentPort!.postMessage(found)
  })
} else {
  const futures = Math.ceil(Number(process.argv[2] ?? 2000) / step) * step, began = Date.now()
  const pool = Array.from({ length: 2 }, () => new Worker(fileURLToPath(import.meta.url)))
  const found = (await share<number, string[][]>({ pool: pool, tasks: Array.from({ length: futures / step }, (_, k) => 1 + k * step), name: 'marks', began: began })).flat()
  await Promise.all(pool.map((worker) => worker.terminate()))
  const times = new Map<string, number>()
  for (const id of found.flat()) times.set(id, (times.get(id) ?? 0) + 1)
  const claims = Object.fromEntries([...times].filter(([, count]) => count / futures >= rare).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, count]) => [id, Number((count / futures).toFixed(4))]))
  writeFileSync('src/data/century/telling/shares.json', `{\n "futures": ${futures},\n "claims": ${JSON.stringify(claims)}\n}\n`)
  stamped({ results: ['shares.json'] })
}
