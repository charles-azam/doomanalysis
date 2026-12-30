import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { century, responses, type Response } from '../../src/model/century/engine.ts'
import { endOf, endsOf, type End, type EndsFile } from '../../src/model/century/ends.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * How the average person lives in 2100 in each future, under each of the three assumptions. Writes src/data/century/ends.json for the front page.
 * nice node --experimental-strip-types scripts/century/ends.ts [futures, 10000] [workers, 7] [folder]
 * The futures are those of levels.json and futures.json. About forty minutes on thirteen workers.
 */
type Task = { response: Response; from: number; to: number }
if (!isMainThread) {
  const setup = loadSetup({ from: 2025 })
  parentPort!.on('message', ({ response, from, to }: Task) => parentPort!.postMessage(Array.from({ length: to - from + 1 }, (_, at) => endOf({ run: century({ setup: setup, seed: from + at, to: 2100, response: response }) }))))
} else {
  const futures = Number(process.argv[2] ?? 10000), crew = Number(process.argv[3] ?? 7), folder = process.argv[4] ?? 'src/data/century', step = 10
  const pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url)))
  const tasks = responses.flatMap((response) => Array.from({ length: Math.ceil(futures / step) }, (_, at): Task => ({ response: response, from: at * step + 1, to: Math.min(futures, (at + 1) * step) })))
  const answers = await share<Task, End[]>({ pool: pool, tasks: tasks, name: 'ends', began: Date.now() })
  await Promise.all(pool.map((worker) => worker.terminate()))
  const now = century({ setup: loadSetup({ from: 2025 }), seed: 1, to: 2026, quiet: true }).world[0].living
  const file: EndsFile = { futures: futures, now: Number(now.toPrecision(4)), rows: Object.fromEntries(responses.map((response) => [response, endsOf({ ends: answers.flatMap((answer, at) => (tasks[at].response === response ? answer : [])) })])) as EndsFile['rows'] }
  writeFileSync(`${folder}/ends.json`, `${JSON.stringify(file)}\n`)
  if (folder === 'src/data/century') stamped({ results: ['ends.json'] })
  for (const response of responses) console.log(response, JSON.stringify(file.rows[response]))
}
