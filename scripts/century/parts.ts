import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { gradeOf, grades } from '../../src/model/century/grades.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { PartsFile } from '../../src/model/century/parts-file.ts'
import { leastPart, partsOfScore, scoreOf } from '../../src/model/century/score.ts'
import type { Century, Setup } from '../../src/model/century/setup.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * What the life score of each country is made of today, and what the same futures would show had law and liberties been counted as one part instead of two. Writes src/data/century/parts.json for the front page and the method.
 * nice node --experimental-strip-types scripts/century/parts.ts [futures, 10000] [workers, 7] [folder]
 * The futures are those of futures.json, under the middle assumption. About twelve minutes on thirteen workers.
 */
type Look = { at: number; safe: number; fear: number }
/** The score of each country in the last year run, by the rule in use and with law and liberties as one part. */
function scoresOf({ run, looks, asked }: { run: Century; looks: readonly Look[]; asked: ReadonlySet<string> }): { used: number[]; once: number[] } {
  const s = run.series, n = run.ids.length, row = (run.to - run.from) * n, used: number[] = [], once: number[] = []
  for (const { at, safe, fear } of looks) {
    const i = row + at, alive = s.pop[i] / (s.pop[i] + s.killed[i] + s.slow[i]), held = (part: number): number => Math.max(leastPart, part)
    const daily = [s.health[i], asked.has(run.ids[at]) ? Math.min(1, safe) * alive : null, s.comfort[i], s.surroundings[i]], law = s.law[i] * alive, liberty = s.liberty[i] * alive
    used[at] = s.score[i]
    once[at] = Math.min(scoreOf({ parts: [...daily, Math.sqrt(held(law) * held(liberty))], calm: fear }), alive)
  }
  return { used: used, once: once }
}
const living = ({ run, scores }: { run: Century; scores: number[] }): number => {
  const n = run.ids.length, row = (run.to - run.from) * n, people = scores.map((_, at) => run.series.pop[row + at])
  return scores.reduce((sum, score, at) => sum + score * people[at], 0) / people.reduce((sum, count) => sum + count, 0)
}
const played = ({ setup, seed, to }: { setup: Setup; seed: number; to: number }): { run: Century; looks: Look[] } => {
  let looks: Look[] = []
  const run = century({ setup: setup, seed: seed, to: to, watch: ({ countries }) => { looks = countries.map(({ at, safe, fear }) => ({ at: at, safe: safe, fear: fear })) } })
  return { run: run, looks: looks }
}
const askedIn = ({ setup }: { setup: Setup }): Set<string> => new Set(setup.start.countries.map(({ iso3 }) => iso3).filter((iso3) => !setup.rights!.unasked.includes(iso3)))

type One = { used: number; once: number } | null
if (!isMainThread) {
  const setup = loadSetup({ from: 2025 }), asked = askedIn({ setup: setup })
  parentPort!.on('message', ([from, to]: [number, number]) => parentPort!.postMessage(Array.from({ length: to - from + 1 }, (_, k): One => {
    const { run, looks } = played({ setup: setup, seed: from + k, to: 2100 })
    if (run.stopped !== null) return null
    const { used, once } = scoresOf({ run: run, looks: looks, asked: asked })
    return { used: gradeOf({ share: living({ run: run, scores: used }) }), once: gradeOf({ share: living({ run: run, scores: once }) }) }
  })))
} else {
  const futures = Number(process.argv[2] ?? 10000), crew = Number(process.argv[3] ?? 7), folder = process.argv[4] ?? 'src/data/century', step = 10, setup = loadSetup({ from: 2025 }), asked = askedIn({ setup: setup })
  const pool = Array.from({ length: crew }, () => new Worker(new URL(import.meta.url)))
  const all = (await share<[number, number], One[]>({ pool: pool, tasks: Array.from({ length: Math.ceil(futures / step) }, (_, at): [number, number] => [at * step + 1, Math.min(futures, (at + 1) * step)]), name: 'parts', began: Date.now() })).flat()
  await Promise.all(pool.map((worker) => worker.terminate()))
  // The first year as it stands before anything is played.
  const start = century({ setup: setup, seed: 1, to: 2025 }), looks: Look[] = []
  century({ setup: setup, seed: 1, to: 2026, watch: ({ countries, when, year }) => { if (year === 2026 && when === 'before moves' && looks.length === 0) looks.push(...countries.map(({ at, safe, fear }) => ({ at: at, safe: safe, fear: fear }))) } })
  const now = scoresOf({ run: start, looks: looks, asked: asked }), s = start.series, short = (value: number): number => Number(value.toFixed(3))
  const places = Object.fromEntries(start.ids.map((iso3, at) => [iso3, { score: short(now.used[at]), once: short(now.once[at]), war: short(1 - Math.sqrt(looks.find((look) => look.at === at)!.fear)), parts: partsOfScore.map((part) => (part === 'safety' && !asked.has(iso3) ? null : short(part === 'safety' ? Math.min(1, looks.find((look) => look.at === at)!.safe) : s[part][at]))) }]))
  const counted = (rule: 'used' | 'once'): number[] => grades.map((_, grade) => all.filter((one) => one !== null && one[rule] === grade).length)
  const file: PartsFile = { futures: futures, ended: all.filter((one) => one === null).length, used: counted('used'), once: counted('once'), places: places }
  writeFileSync(`${folder}/parts.json`, `${JSON.stringify(file)}\n`)
  if (folder === 'src/data/century') stamped({ results: ['parts.json'] })
  console.log(JSON.stringify({ ...file, places: { CHN: places.CHN, UKR: places.UKR, VNM: places.VNM } }))
}
