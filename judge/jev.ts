import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { askDecisions } from './decisions.ts'
import { combine, factCount, forms, saidTo, type Question, type RawAnswer, type Stored } from '../src/model/ask.ts'
import type { CatalogueFile } from '../src/model/catalogue.ts'
import type { Chain } from '../src/model/chain.ts'
import { deepQuestions } from '../src/data/deep/questions.ts'
import { outsideFacts } from '../src/data/outside.ts'
import { placeQuestions } from '../src/data/place-questions.ts'
import { questions as worldQuestions } from '../src/data/questions.ts'

/**
 * Puts every question to a decision model through OpenRouter's Decisions API and stores the answers.
 *   node --experimental-strip-types judge/jev.ts                      (Jev, into src/data/answers/jev.json)
 *   node --experimental-strip-types judge/jev.ts --dry                (prints one request, calls nothing)
 *   node --experimental-strip-types judge/jev.ts --only link_         (only the questions whose id starts so)
 *   node --experimental-strip-types judge/jev.ts --resume             (skips the questions already answered, after a run that stopped)
 *   node --experimental-strip-types judge/jev.ts --model <id> --out src/data/answers/bench/<name>.json
 *   node --experimental-strip-types judge/jev.ts --set places        (where each cause starts, and each country in 2100,
 *                                                                     into src/data/answers/places.json)
 *   node --experimental-strip-types judge/jev.ts --set deep          (the things of the catalogue, their cross effects and
 *                                                                     each country by case, into src/data/answers/deep.json)
 * Needs OPENROUTER_API_KEY. Each question is asked in two or three forms; the stored answer is their average.
 * A danger-level question sends its five yes/no statements in one request per form.
 */
const root = resolve(import.meta.dirname, '..')
const flag = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : undefined
}
const model = flag('model') ?? 'typesafe/jev-1.14'
const set = flag('set') ?? 'world'
const out = resolve(root, flag('out') ?? (set === 'places' ? 'src/data/answers/places.json' : set === 'deep' ? 'src/data/answers/deep.json' : 'src/data/answers/jev.json'))
const workerCount = Number(flag('workers') ?? '4')
const only = flag('only')
const dry = process.argv.includes('--dry')
const resume = process.argv.includes('--resume')

const chainDir = join(root, 'src', 'data', 'chains')
const chains = readdirSync(chainDir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)
const catalogue = set === 'deep' ? (JSON.parse(readFileSync(join(root, 'src', 'data', 'deep', 'catalogue.json'), 'utf8')) as CatalogueFile) : null
/**
 * The questions of the set. The deep set is asked in stages: which things are already so today decides what is
 * asked about them next, so its questions are worked out again from the answers stored so far.
 */
const fixed = set === 'places' ? placeQuestions({ chains: chains }) : worldQuestions
const questionsFor = ({ stored }: { stored: Record<string, Stored> }): Question[] => (catalogue !== null ? deepQuestions({ catalogue: catalogue, chains: chains, stored: stored }) : fixed)
const extraFor = (ids: string[]): string[] => outsideFacts.filter((fact) => fact.chains.some((chain) => ids.includes(chain))).map((fact) => fact.text)

type File = { model: string; date: string | null; answers: Record<string, Stored>; failed: string[] }
const previous: File = existsSync(out) ? (JSON.parse(readFileSync(out, 'utf8')) as File) : { model: model, date: null, answers: {}, failed: [] }
const wanted = (question: Question, stored: Record<string, Stored>): boolean => (only === undefined || question.id.startsWith(only)) && !(resume && stored[question.id] !== undefined)
// A fresh run of the deep set starts from its first stage; a resumed one from what is stored.
const chosen = questionsFor({ stored: resume ? previous.answers : {} }).filter((question) => wanted(question, previous.answers))
const lacking = chosen.filter((question) => question.chains.some((id) => !chains.some((chain) => chain.id === id)))
if (lacking.length > 0) {
  console.error(`chains missing for ${lacking.map((question) => question.id).join(', ')}`)
  process.exit(1)
}

if (dry) {
  const sample = chosen[0]
  const list = forms({ question: sample, chains: chains, extra: extraFor(sample.chains), model: model })
  console.log(JSON.stringify(list[0].body, null, 2))
  const characters = chosen.reduce((total, question) => total + forms({ question: question, chains: chains, extra: extraFor(question.chains), model: model }).reduce((sum, form) => sum + form.body.state.length + Object.values(form.body.questions).reduce((length, asked) => length + asked.instructions.length, 0), 0), 0)
  console.log(`${chosen.length} questions, about ${Math.round(characters / 4 / 1000)} thousand tokens in all`)
  process.exit(0)
}

const key = process.env.OPENROUTER_API_KEY
if (key === undefined || key === '') {
  console.error('OPENROUTER_API_KEY is not set')
  process.exit(1)
}

const ask = (body: object): Promise<Record<string, RawAnswer>> => askDecisions({ body: body, key: key })

const answers: Record<string, Stored> = { ...previous.answers }
const failed: string[] = []
/** Written every few seconds and at the end, so a run that stops keeps what it has. Answers to questions no longer asked are dropped. */
const save = (): void => {
  const kept = Object.entries(answers).filter(([id]) => catalogue !== null || fixed.some((question) => question.id === id))
  const file: File = { model: model, date: new Date().toISOString().slice(0, 10), answers: Object.fromEntries(kept.sort(([a], [b]) => a.localeCompare(b))), failed: [...failed].sort() }
  writeFileSync(out, `${JSON.stringify(file, null, 1)}\n`)
}
let savedAt = 0
let batch: Question[] = chosen
let next = 0
async function worker(): Promise<void> {
  while (next < batch.length) {
    const question = batch[next++]
    const extra = extraFor(question.chains)
    const readings: { name: string; value: number[]; said: number[] }[] = []
    for (const form of forms({ question: question, chains: chains, extra: extra, model: model })) {
      const answers = await ask(form.body)
      const value = form.read(answers)
      if (value !== undefined) readings.push({ name: form.name, value: value, said: saidTo({ body: form.body, answers: answers }) })
    }
    if (readings.length === 0) {
      failed.push(question.id)
      console.log(`${question.id}: no answer`)
      continue
    }
    answers[question.id] = combine({ question: question, readings: readings, facts: factCount({ question: question, chains: chains, extra: extra }) })
    if (Date.now() - savedAt > 5000) {
      save()
      savedAt = Date.now()
    }
    console.log(`${question.id}: ${answers[question.id].value.map((share) => share.toFixed(3)).join(' ')}  (spread ${answers[question.id].spread.toFixed(3)}, ${readings.length} forms)`)
  }
}
const done = new Set<string>()
let total = 0
while (batch.length > 0) {
  for (const question of batch) done.add(question.id)
  total += batch.length
  next = 0
  await Promise.all(Array.from({ length: workerCount }, () => worker()))
  batch = questionsFor({ stored: answers }).filter((question) => !done.has(question.id) && wanted(question, answers))
  if (batch.length > 0) console.log(`next stage: ${batch.length} questions`)
}
// The deep set drops stale answers only at the end, once every stage is known.
if (catalogue !== null) {
  const asked = new Set(questionsFor({ stored: answers }).map((question) => question.id))
  for (const id of Object.keys(answers)) if (!asked.has(id)) delete answers[id]
}
save()
console.log(`${total - failed.length} of ${total} questions answered by ${model}; written to ${out}`)
process.exit(failed.length > 0 ? 1 : 0)
