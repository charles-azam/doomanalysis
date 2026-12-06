import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { askDecisions } from '../judge/decisions.ts'
import { combine, factCount, forms, saidTo, type Question, type Stored } from '../src/model/ask.ts'
import type { Chain } from '../src/model/chain.ts'
import { outsideFacts } from '../src/data/outside.ts'
import { causeText, questions } from '../src/data/questions.ts'
import type { RootCause } from '../src/model/types.ts'

/**
 * An audit of where doom starts (Charles, 6 December 2026: "AI takeover seems like an unlikely risk, and wars, on the
 * other hand, seem much more likely… we are already fighting over energy today"). Asks the published pick of the
 * cause again in reworded variants, and the published questions to other decision models, as a benchmark. Nothing it
 * writes reaches the site: research/v0.5/audit-causes.json and .md.
 *   node --experimental-strip-types scripts/audit-causes.ts
 */
const root = resolve(import.meta.dirname, '..')
const key = process.env.OPENROUTER_API_KEY ?? ''
if (key === '') {
  console.error('OPENROUTER_API_KEY is not set')
  process.exit(1)
}
const chainDir = join(root, 'src', 'data', 'chains')
const chains = readdirSync(chainDir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)
const extraFor = (ids: string[]): string[] => outsideFacts.filter((fact) => fact.chains.some((chain) => ids.includes(chain))).map((fact) => fact.text)
const published = JSON.parse(readFileSync(join(root, 'src', 'data', 'answers', 'jev.json'), 'utf8')) as { answers: Record<string, Stored> }

const causes = Object.keys(causeText) as RootCause[]
const picks = questions.filter((question) => question.id.startsWith('cause_'))

type Variant = { name: string; what: string; phrase: Partial<Record<RootCause, string>>; assume: string[] }
const variants: Variant[] = [
  {
    name: 'takeover only',
    what: 'AI is only AI escaping control; people using AI as a weapon start where that use starts.',
    phrase: { ai: 'AI systems escaping human control and acting against people on their own', war: 'war between states, whether nuclear, biological or conventional, AI weapons included' },
    assume: ['A catastrophe in which people use AI as a weapon or as a tool of control starts where that use starts (a war between states, a civil war, an engineered pandemic), not with AI.'],
  },
  {
    name: 'wars over energy',
    what: 'A war fought over energy or materials starts with energy and materials.',
    phrase: { resources: 'competition for energy or materials, or a shortage of them, fertiliser, water and soil included' },
    assume: ['A war fought over energy or materials starts with energy and materials, not with war.'],
  },
  {
    name: 'both',
    what: 'Both rewordings at once.',
    phrase: { ai: 'AI systems escaping human control and acting against people on their own', war: 'war between states, whether nuclear, biological or conventional, AI weapons included', resources: 'competition for energy or materials, or a shortage of them, fertiliser, water and soil included' },
    assume: ['A catastrophe in which people use AI as a weapon or as a tool of control starts where that use starts (a war between states, a civil war, an engineered pandemic), not with AI.', 'A war fought over energy or materials starts with energy and materials, not with war.'],
  },
]
const reworded = ({ question, variant }: { question: Question; variant: Variant }): Question => ({
  ...question,
  assume: [...question.assume, ...variant.assume],
  options: causes.map((cause) => ({ id: cause, text: `It starts with ${variant.phrase[cause] ?? causeText[cause].phrase}.` })),
})

const benchmarks = ['google/gemini-decision-1', 'microsoft/microsoft-decision-1.1', 'perplexity/pplx-decider-v1.3:free']
type Job = { run: string; model: string; question: Question }
const jobs: Job[] = [
  ...variants.flatMap((variant) => picks.map((question): Job => ({ run: variant.name, model: 'typesafe/jev-1.14', question: reworded({ question: question, variant: variant }) }))),
  ...benchmarks.flatMap((model) => [...picks, ...questions.filter((question) => question.id.startsWith('levels_'))].map((question): Job => ({ run: `benchmark ${model}`, model: model, question: question }))),
]

type Result = { run: string; model: string; id: string; stored: Stored | null; error: string | null }
const results: Result[] = []
let next = 0
const worker = async (): Promise<void> => {
  while (next < jobs.length) {
    const job = jobs[next++]
    const extra = extraFor(job.question.chains)
    const readings: { name: string; value: number[]; said: number[] }[] = []
    let error: string | null = null
    for (const form of forms({ question: job.question, chains: chains, extra: extra, model: job.model })) {
      const answers = await askDecisions({ body: form.body, key: key }).catch((failure: unknown) => {
        error = String(failure).slice(0, 200)
        return null
      })
      if (answers === null) break
      const value = form.read(answers)
      if (value !== undefined) readings.push({ name: form.name, value: value, said: saidTo({ body: form.body, answers: answers }) })
    }
    const stored = readings.length === 0 ? null : combine({ question: job.question, readings: readings, facts: factCount({ question: job.question, chains: chains, extra: extra }) })
    results.push({ run: job.run, model: job.model, id: job.question.id, stored: stored, error: error })
    console.log(`${job.run} ${job.question.id}: ${stored === null ? `no answer ${error ?? ''}` : stored.value.map((share) => share.toFixed(2)).join(' ')}`)
  }
}
await Promise.all(Array.from({ length: 6 }, () => worker()))

const outDir = join(root, 'research', 'v0.5')
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'audit-causes.json'), `${JSON.stringify({ date: new Date().toISOString().slice(0, 10), variants: variants, results: results }, null, 1)}\n`)

const percent = (share: number): string => `${(share * 100).toFixed(0)}%`
const row = ({ label, value }: { label: string; value: number[] | null }): string => `| ${label} | ${value === null ? 'no answer' : value.map(percent).join(' | ')} |`
const runs = ['published', ...variants.map((variant) => variant.name), ...benchmarks.map((model) => `benchmark ${model}`)]
const lines: string[] = [
  '# Where doom starts: an audit',
  '',
  'Each table gives, for a catastrophe of the level named, the share of the pick Jev (or another decision model) gave each cause. "published" is what the site shows. A variant rewords the options; a benchmark asks the published wording of another decision model. Nothing here reaches the site.',
  '',
  ...variants.flatMap((variant) => [`- **${variant.name}**: ${variant.what}`]),
  '',
]
for (const question of picks) {
  lines.push(`## ${question.id}`, '', `| run | ${causes.map((cause) => causeText[cause].name).join(' | ')} |`, `|---|${causes.map(() => '---').join('|')}|`)
  for (const run of runs) {
    const value = run === 'published' ? (published.answers[question.id]?.value ?? null) : (results.find((result) => result.run === run && result.id === question.id)?.stored?.value ?? null)
    lines.push(row({ label: run, value: value }))
  }
  lines.push('')
}
for (const id of ['levels_with', 'levels_without']) {
  lines.push(`## ${id} (level 0 to level 5)`, '', '| run | 0 | 1 | 2 | 3 | 4 | 5 |', '|---|---|---|---|---|---|---|')
  lines.push(row({ label: 'published', value: published.answers[id]?.value ?? null }))
  for (const model of benchmarks) lines.push(row({ label: model, value: results.find((result) => result.run === `benchmark ${model}` && result.id === id)?.stored?.value ?? null }))
  lines.push('')
}
writeFileSync(join(outDir, 'audit-causes.md'), `${lines.join('\n')}\n`)
console.log('written research/v0.5/audit-causes.md')
