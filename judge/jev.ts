import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { combine, factCount, forms, saidTo, type RawAnswer, type Stored } from '../src/model/ask.ts'
import type { Chain } from '../src/model/chain.ts'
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
const out = resolve(root, flag('out') ?? (set === 'places' ? 'src/data/answers/places.json' : 'src/data/answers/jev.json'))
const only = flag('only')
const dry = process.argv.includes('--dry')
const resume = process.argv.includes('--resume')

const chainDir = join(root, 'src', 'data', 'chains')
const chains = readdirSync(chainDir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)
const questions = set === 'places' ? placeQuestions({ chains: chains }) : worldQuestions
const extraFor = (ids: string[]): string[] => outsideFacts.filter((fact) => fact.chains.some((chain) => ids.includes(chain))).map((fact) => fact.text)
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))

type File = { model: string; date: string | null; answers: Record<string, Stored>; failed: string[] }
const previous: File = existsSync(out) ? (JSON.parse(readFileSync(out, 'utf8')) as File) : { model: model, date: null, answers: {}, failed: [] }
const chosen = questions.filter((question) => (only === undefined || question.id.startsWith(only)) && !(resume && previous.answers[question.id] !== undefined))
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

async function ask(body: object): Promise<Record<string, RawAnswer>> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch('https://openrouter.ai/api/alpha/decisions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (response.ok) return ((await response.json()) as { answers?: Record<string, RawAnswer> }).answers ?? {}
    if ((response.status === 429 || response.status >= 500) && attempt < 5) {
      await wait(5000 * attempt)
      continue
    }
    throw new Error(`the Decisions API answered ${response.status}: ${(await response.text()).slice(0, 300)}`)
  }
}

// Answers to questions that are no longer asked are dropped.
const answers: Record<string, Stored> = Object.fromEntries(Object.entries(previous.answers).filter(([id]) => questions.some((question) => question.id === id)))
const failed: string[] = []
/** Written after every answer, so a run that stops keeps what it has. */
const save = (): void => {
  const file: File = { model: model, date: new Date().toISOString().slice(0, 10), answers: Object.fromEntries(Object.entries(answers).sort(([a], [b]) => a.localeCompare(b))), failed: [...failed].sort() }
  writeFileSync(out, `${JSON.stringify(file, null, 1)}\n`)
}
let next = 0
async function worker(): Promise<void> {
  while (next < chosen.length) {
    const question = chosen[next++]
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
    save()
    console.log(`${question.id}: ${answers[question.id].value.map((share) => share.toFixed(3)).join(' ')}  (spread ${answers[question.id].spread.toFixed(3)}, ${readings.length} forms)`)
  }
}
await Promise.all(Array.from({ length: 4 }, () => worker()))
save()
console.log(`${chosen.length - failed.length} of ${chosen.length} questions answered by ${model}; written to ${out}`)
process.exit(failed.length > 0 ? 1 : 0)
