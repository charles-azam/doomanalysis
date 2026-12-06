import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { askLuna, lunaModel, type JsonSchema } from '../judge/luna.ts'
import { forms, type Question, type Stored } from '../src/model/ask.ts'
import type { CatalogueFile } from '../src/model/catalogue.ts'
import type { Chain } from '../src/model/chain.ts'
import { deepQuestions } from '../src/data/deep/questions.ts'
import { placeQuestions } from '../src/data/place-questions.ts'
import { questions as worldQuestions } from '../src/data/questions.ts'

/**
 * Reads Jev's answers for questions it may have misread, with GPT-6 Luna. Jev answers each question in several forms
 * (plain, facts in reverse order, turned around); where the forms disagree most, Luna reads the question as Jev saw it
 * in each form, with each form's answer, and says whether a form looks misread. Its notes go to
 * research/v0.5/review-<set>.md and change no number: a question it flags is reworded in the code and asked again.
 *   npm run review -- --set deep            (the 60 widest gaps)
 *   npm run review -- --set world --top 20
 */
const root = resolve(import.meta.dirname, '..')
const flag = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : undefined
}
const set = flag('set') ?? 'deep'
const top = Number(flag('top') ?? '60')
const key = process.env.OPENROUTER_API_KEY ?? ''
if (key === '') {
  console.error('OPENROUTER_API_KEY is not set')
  process.exit(1)
}
const answersPath = join(root, 'src', 'data', 'answers', set === 'places' ? 'places.json' : set === 'deep' ? 'deep.json' : 'jev.json')
const file = JSON.parse(readFileSync(answersPath, 'utf8')) as { model: string; answers: Record<string, Stored> }
const chainDir = join(root, 'src', 'data', 'chains')
const chains = readdirSync(chainDir)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)
const cataloguePath = join(root, 'src', 'data', 'deep', 'catalogue.json')
const questions: Question[] =
  set === 'deep' && existsSync(cataloguePath)
    ? deepQuestions({ catalogue: JSON.parse(readFileSync(cataloguePath, 'utf8')) as CatalogueFile, chains: chains, stored: file.answers })
    : set === 'places'
      ? placeQuestions({ chains: chains })
      : worldQuestions
const byId = new Map(questions.map((question) => [question.id, question]))

/** How far apart the forms are: the widest gap between two forms on any one number of the answer. */
const gapOf = ({ stored }: { stored: Stored }): number => {
  if (stored.forms.length < 2) return 0
  return Math.max(...stored.value.map((_, index) => Math.max(...stored.forms.map((form) => form.value[index] ?? 0)) - Math.min(...stored.forms.map((form) => form.value[index] ?? 0))))
}
const widest = Object.values(file.answers)
  .filter((stored) => byId.has(stored.id))
  .map((stored) => ({ stored: stored, gap: gapOf({ stored: stored }) }))
  .filter((entry) => entry.gap > 0)
  .sort((a, b) => b.gap - a.gap)
  .slice(0, top)
console.log(`${Object.keys(file.answers).length} answers; reading the ${widest.length} whose forms disagree most (gap ${widest.at(-1)?.gap.toFixed(2) ?? '-'} to ${widest[0]?.gap.toFixed(2) ?? '-'})`)

const verdictSchema: JsonSchema = {
  name: 'verdict',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['verdict', 'form', 'why', 'rewording'],
    properties: {
      verdict: { type: 'string', enum: ['fine', 'misread', 'unclear question'] },
      form: { type: 'string' },
      why: { type: 'string' },
      rewording: { type: 'string' },
    },
  },
}
type Verdict = { id: string; gap: number; verdict: string; form: string; why: string; rewording: string }
const verdicts: Verdict[] = []
let next = 0
const worker = async (): Promise<void> => {
  while (next < widest.length) {
    const { stored, gap } = widest[next++]
    const question = byId.get(stored.id)
    if (question === undefined) continue
    const asked = forms({ question: question, chains: [], extra: [], model: file.model }).filter((form) => stored.forms.some((reading) => reading.name === form.name))
    const lines = asked.map((form) => {
      const reading = stored.forms.find((entry) => entry.name === form.name)
      return [`Form "${form.name}": the questions as sent`, JSON.stringify(form.body.questions, null, 1), `Its answer, read back as the plain question's chance (one number per level, option or case): ${JSON.stringify(reading?.value ?? [])}`].join('\n')
    })
    const answer = (await askLuna({
      key: key,
      system: 'You check the questions put to a forecasting model that only returns probabilities. You never give a probability yourself. Answer in JSON only.',
      schema: verdictSchema,
      prompt: [
        'A forecasting model was asked the same question in several forms: plainly, with its facts in reverse order, and turned around (the opposite statement, or the options in reverse order). Each answer below is already read back in the direction of the plain question, so the forms should agree. They disagree. Decide whether one form was likely misread: the model answered something other than what was asked (how bad instead of how likely, a different date or place, an option taken for its opposite, a negation missed), or whether the question itself is unclear. If the gap looks like honest uncertainty, say "fine".',
        'The form "facts reversed" sends the very same questions with the quoted facts in reverse order; the facts are not shown here, so its questions look identical to the plain form. An answer about danger levels has one number per level, from level 0 (none) to level 5.',
        'Give the name of the form you think was misread (or an empty string), why in one or two plain sentences, and, if the question should be reworded, the rewording (else an empty string).',
        '',
        `Question id: ${question.id}`,
        ...(question.assume.length === 0 ? [] : ['Taken as given:', ...question.assume.map((line) => `- ${line}`)]),
        '',
        ...lines,
      ].join('\n'),
    })) as Omit<Verdict, 'id' | 'gap'>
    verdicts.push({ id: stored.id, gap: gap, ...answer })
  }
}
await Promise.all(Array.from({ length: 8 }, () => worker()))
verdicts.sort((a, b) => b.gap - a.gap)

const outDir = join(root, 'research', 'v0.5')
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, `review-${set}.json`), `${JSON.stringify({ model: lunaModel, date: new Date().toISOString().slice(0, 10), answers: answersPath.slice(root.length + 1), verdicts: verdicts }, null, 1)}\n`)
const flagged = verdicts.filter((verdict) => verdict.verdict !== 'fine')
writeFileSync(
  join(outDir, `review-${set}.md`),
  [
    `# GPT-6 Luna reads Jev's answers: ${set}`,
    '',
    `The ${verdicts.length} answers of \`${answersPath.slice(root.length + 1)}\` whose forms disagree most, read by \`${lunaModel}\` on ${new Date().toISOString().slice(0, 10)}. Its words, not a source: a flag is a reason to reword a question and ask Jev again, never a number.`,
    '',
    `${flagged.length} flagged, ${verdicts.length - flagged.length} fine.`,
    '',
    ...flagged.flatMap((verdict) => [`## ${verdict.id} (gap ${verdict.gap.toFixed(2)}): ${verdict.verdict}${verdict.form === '' ? '' : `, form "${verdict.form}"`}`, '', verdict.why, ...(verdict.rewording === '' ? [] : ['', `Rewording: ${verdict.rewording}`]), '']),
  ].join('\n'),
)
console.log(`${flagged.length} flagged of ${verdicts.length}; written research/v0.5/review-${set}.md`)
for (const verdict of flagged.slice(0, 30)) console.log(`  ${verdict.id} (${verdict.gap.toFixed(2)}) ${verdict.verdict} ${verdict.form}: ${verdict.why}`)
