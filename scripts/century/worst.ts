import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { oldOf } from '../../src/model/century/fights.ts'
import { examplesOf, killedBy, kinds, seenIn, worstOf, type Seen, type Told } from '../../src/model/century/worst.ts'
import { marksIn, openedAt } from '../../src/components/century/passages.ts'
import { published } from '../../src/model/century/published.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * The bad side of the futures: every kind of catastrophe with its dead and one future that shows it, the wars of each pair, the civil wars of each country, how the wars of today end, the shortages, and the life of each country in its bad futures.
 * Writes src/data/century/worst.json for the front page, on the middle assumption.
 * nice node --experimental-strip-types scripts/century/worst.ts [futures, 10000] [workers, 7] [folder]
 * The futures are those of levels.json and ends.json. About fifteen minutes on thirteen workers.
 */
/** How many futures the maps are taken from: the first of the ten thousand. */
const shown = 1000
type Task = { from: number; to: number }
/** Whether the text of a future, opened at a year, tells an event. */
const tells = ({ data, n, year, also }: { data: ReturnType<typeof published>['data']; n: number; year: number; also: boolean }): boolean => marksIn(openedAt({ chapters: data.book.chapters, notes: data.notes, year: year, also: also })?.content ?? '').includes(n)
if (!isMainThread) {
  const setup = loadSetup({ from: 2025 }), old = oldOf({ setup: setup })
  parentPort!.on('message', ({ from, to }: Task) => parentPort!.postMessage(Array.from({ length: to - from + 1 }, (_, at) => seenIn({ run: century({ setup: setup, seed: from + at, to: 2100, response: 'severe' }), old: old }))))
} else {
  const futures = Number(process.argv[2] ?? 10000), crew = Number(process.argv[3] ?? 7), folder = process.argv[4] ?? 'src/data/century', step = 10
  const pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url)))
  const tasks = Array.from({ length: Math.ceil(futures / step) }, (_, at): Task => ({ from: at * step + 1, to: Math.min(futures, (at + 1) * step) }))
  const seen = (await share<Task, Seen[]>({ pool: pool, tasks: tasks, name: 'worst', began: Date.now() })).flat()
  const setup = loadSetup({ from: 2025 }), ids = setup.start.countries.map(({ iso3 }) => iso3)
  await Promise.all(pool.map((worker) => worker.terminate()))
  const examples: Record<string, NonNullable<Told['example']>> = {}, counted = worstOf({ seen: seen, ids: [], examples: {} })
  for (const { id, years, listed = false } of kinds) {
    // A map is taken from the first futures, and only from one whose text, opened at the year of the event, tells it.
    for (const { seed, struck } of examplesOf({ seen: seen.slice(0, shown), id: id, middle: counted.kinds[id]?.dead[1] ?? 1 })) {
      const { data, run } = published({ seed: seed })
      // A war is told from the year it began, and taken out by its beginning.
      const end = run.events.find(({ key }) => key === struck.key)!, cause = id === 'war' ? run.events.find(({ n }) => n === end.because.find((from) => run.events.some((event) => event.n === from)))! : end
      if (!tells({ data: data, n: cause.n, year: cause.year, also: listed })) continue
      const without = century({ setup: setup, seed: seed, to: 2100, response: 'severe', removed: new Set([cause.key]), scales: run.scales })
      const at = run.ids.indexOf(cause.places[0]), people = run.series.pop[(cause.year - run.from) * run.ids.length + at]
      // Two futures drift apart, and what differs elsewhere years later is not the war's doing: its dead are those of its own country, or of its two sides.
      const all = id === 'civil' ? { [cause.places[0]]: Number(((1000 * struck.size) / people).toPrecision(2)) } : killedBy({ run: run, without: without, year: cause.year, years: years })
      const killed = id === 'war' ? Object.fromEntries(Object.entries(all).filter(([iso3]) => cause.places.includes(iso3))) : all
      // One in a thousand is the least that the map can show. A war of giants can kill as many as it takes, and neither side be coloured.
      if (!Object.values(killed).some((dead) => dead >= 1)) continue
      examples[id] = { seed: seed, year: cause.year, dead: Number(struck.size.toPrecision(3)), killed: killed }
      break
    }
  }
  const file = worstOf({ seen: seen, ids: ids, examples: examples })
  writeFileSync(`${folder}/worst.json`, `${JSON.stringify(file)}\n`)
  if (folder === 'src/data/century') stamped({ results: ['worst.json'] })
  for (const [id, told] of Object.entries(file.kinds)) console.log(id, told.futures, told.dead.join(' '), 'mean', told.mean, 'year', told.year, 'example', told.example?.seed, told.example?.year, told.example?.dead)
  console.log(JSON.stringify(file.wars.slice(0, 12)), JSON.stringify(file.dear), file.anyDear)
  console.log('new civil wars a future', file.fights.each.join(' '), 'FRA', JSON.stringify(file.fights.civil.FRA))
  for (const [id, { on, over, ways, again, dead }] of Object.entries(file.fights.today)) console.log(id, 'on in 2030', on[2030 - file.fights.first], 'over', over.join(' '), JSON.stringify(ways), 'back', again, 'dead', dead.join(' '))
}
