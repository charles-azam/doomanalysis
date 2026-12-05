import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Stored } from '../src/model/ask.ts'
import { missingAnswers, toAnswers } from '../src/model/assemble.ts'
import { buildModel, reproduce, summarize, type ModelFile } from '../src/model/futures.ts'
import { plan } from '../src/data/plan.ts'

/**
 * Builds the simulation from the stored answers and counts 100,000 futures.
 *   node --experimental-strip-types scripts/simulate.ts          (from src/data/answers/jev.json into src/data/model.json)
 *   node --experimental-strip-types scripts/simulate.ts --mock   (from made-up answers into src/data/model.mock.json, for previews only)
 */
const root = resolve(import.meta.dirname, '..')
const mock = process.argv.includes('--mock')
const total = 100_000
let stored: Record<string, Stored>
let judge: string
let date: string | null
if (mock) {
  stored = (await import('../tests/fixtures/mock-answers.ts')).mockStored
  judge = 'made-up answers'
  date = null
} else {
  const file = JSON.parse(readFileSync(resolve(root, 'src/data/answers/jev.json'), 'utf8')) as { model: string; date: string | null; answers: Record<string, Stored> }
  stored = file.answers
  judge = file.model
  date = file.date
}
const out = resolve(root, mock ? 'src/data/model.mock.json' : 'src/data/model.json')
const missing = missingAnswers({ stored: stored, plan: plan })
if (missing.length > 0) {
  const empty: ModelFile = { date: null, judge: judge, mock: mock, futures: total, model: null, summary: null, reproduced: [] }
  writeFileSync(out, `${JSON.stringify(empty)}\n`)
  console.error(`${missing.length} answers are missing (${missing.slice(0, 6).join(', ')}${missing.length > 6 ? ', …' : ''}); wrote an empty model to ${out}`)
  process.exit(1)
}
const model = buildModel({ answers: toAnswers({ stored: stored, plan: plan }), futures: 20_000, rounds: 10 })
const summary = summarize({ model: model, futures: total })
const reproduced = reproduce({ model: model, futures: 20_000 })
const file: ModelFile = { date: date, judge: judge, mock: mock, futures: total, model: model, summary: summary, reproduced: reproduced.map((row) => ({ ...row, simulated: Number(row.simulated.toFixed(4)) })) }
writeFileSync(out, `${JSON.stringify(file)}\n`)
const worstGap = Math.max(...reproduced.map((row) => Math.abs(row.simulated - row.answer)))
console.log(`superintelligence by 2100: ${(summary.si * 100).toFixed(1)}%`)
console.log(`outcomes: ${Object.entries(summary.outcomes).map(([key, share]) => `${key} ${(share * 100).toFixed(1)}%`).join(', ')}`)
console.log(`worst level at least 2, 3, 4, 5: ${summary.atLeast.slice(1).map((share) => `${(share * 100).toFixed(1)}%`).join(', ')}`)
console.log(`largest gap between an answer and its simulated share: ${(worstGap * 100).toFixed(1)} points`)
console.log(`written to ${out}`)
