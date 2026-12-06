import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Quote } from '../src/model/catalogue.ts'
import type { StrugglesFile, Struggle } from '../src/data/deep/local.ts'
import { askedCountries } from '../src/data/place-questions.ts'
import { readArticle } from './wiki.ts'

/**
 * Each country's own struggles (the ELN in Colombia, pension strikes in France), as research agents proposed them
 * from the country's Wikipedia articles (research/v0.5/struggles/proposed.json), kept only with what Wikipedia
 * itself says: every quote must be found character for character in its article, pinned to the revision read. A
 * struggle with no quote found is dropped; so is one whose statements lack their dates. A second agent read every
 * title against its statements (research/v0.5/struggles/review.json): its corrections of a title or a tone, and the
 * struggles it found unfit, are applied here. The agents give no chance: Jev judges every struggle with the other
 * local events. Writes src/data/deep/struggles.json.
 *   npm run struggles
 */
type Proposed = { model: string; countries: { iso3: string; read: string[]; struggles: { id: string; tone: string; title: string; yes: string; no: string; breaks: boolean; quotes: { article: string; sentence: string }[] }[] }[] }
type Review = { model: string; changes: { iso3: string; id: string; title?: string; tone?: 'good' | 'bad' | 'neutral'; drop?: string }[] }

const root = resolve(import.meta.dirname, '..')
const proposedPath = join(root, 'research', 'v0.5', 'struggles', 'proposed.json')
const out = join(root, 'src', 'data', 'deep', 'struggles.json')
if (!existsSync(proposedPath)) {
  console.error(`no proposals at ${proposedPath}`)
  process.exit(1)
}
const proposed = JSON.parse(readFileSync(proposedPath, 'utf8')) as Proposed
const reviewPath = join(root, 'research', 'v0.5', 'struggles', 'review.json')
const review = existsSync(reviewPath) ? (JSON.parse(readFileSync(reviewPath, 'utf8')) as Review) : null
const changeOf = ({ iso3, id }: { iso3: string; id: string }): Review['changes'][number] | undefined => review?.changes.find((change) => change.iso3 === iso3 && change.id === id)
const previous = existsSync(out) ? (JSON.parse(readFileSync(out, 'utf8')) as StrugglesFile) : null
// An article keeps the revision it was checked at, so the quotes stay put when Wikipedia moves on.
const pinned = new Map((previous?.countries ?? []).flatMap((country) => country.struggles.flatMap((struggle) => struggle.quotes.map((quote) => [quote.source.article, quote.source.revision] as [string, number]))))
const asked = new Set(askedCountries.map((country) => country.iso3))
const dropped: string[] = []
const texts = new Map<string, { quote: (sentence: string) => Quote | null }>()

const articleFor = async ({ title }: { title: string }): Promise<{ quote: (sentence: string) => Quote | null }> => {
  const known = texts.get(title)
  if (known !== undefined) return known
  const read = await readArticle({ title: title, revision: pinned.get(title) }).catch(() => null)
  const reader = {
    quote: (sentence: string): Quote | null => (read !== null && sentence.length >= 30 && read.text.includes(sentence) ? { source: { article: read.title, revision: read.revision, date: read.date }, text: sentence } : null),
  }
  texts.set(title, reader)
  return reader
}

const countries: StrugglesFile['countries'] = []
for (const country of proposed.countries) {
  if (!asked.has(country.iso3)) {
    dropped.push(`${country.iso3}: not a country asked about`)
    continue
  }
  const struggles: Struggle[] = []
  for (const struggle of country.struggles) {
    const where = `${country.iso3} ${struggle.id}`
    const id = struggle.id.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
    if (id === '' || struggles.some((entry) => entry.id === id)) {
      dropped.push(`${where}: no id, or one used twice`)
      continue
    }
    const change = changeOf({ iso3: country.iso3, id: struggle.id })
    if (change?.drop !== undefined) {
      dropped.push(`${where}: dropped on review: ${change.drop}`)
      continue
    }
    const tone = change?.tone ?? struggle.tone
    const title = change?.title ?? struggle.title
    if (tone !== 'good' && tone !== 'bad' && tone !== 'neutral') {
      dropped.push(`${where}: tone "${tone}"`)
      continue
    }
    if (!struggle.yes.includes('{by}') || !struggle.no.includes('{before}')) {
      dropped.push(`${where}: a statement lacks its date ({by} in yes, {before} in no)`)
      continue
    }
    const quotes: Quote[] = []
    for (const entry of struggle.quotes) {
      const found = (await articleFor({ title: entry.article })).quote(entry.sentence.trim())
      if (found === null) dropped.push(`${where}: quote not found in "${entry.article}": ${entry.sentence.slice(0, 100)}`)
      else if (!quotes.some((quote) => quote.text === found.text)) quotes.push(found)
    }
    if (quotes.length === 0) {
      dropped.push(`${where}: no quote found word for word, dropped`)
      continue
    }
    struggles.push({ id: id, tone: tone, title: title.trim(), yes: struggle.yes.trim(), no: struggle.no.trim(), breaks: struggle.breaks, quotes: quotes })
  }
  if (struggles.length > 0) countries.push({ iso3: country.iso3, struggles: struggles })
}

const file: StrugglesFile = { proposedBy: proposed.model, reviewedBy: review?.model ?? null, date: new Date().toISOString().slice(0, 10), countries: countries, dropped: dropped }
writeFileSync(out, `${JSON.stringify(file, null, 1)}\n`)
const kept = countries.reduce((sum, country) => sum + country.struggles.length, 0)
console.log(`${kept} struggles kept in ${countries.length} countries; ${dropped.length} lines dropped (see "dropped" in src/data/deep/struggles.json)`)
const missing = askedCountries.filter((country) => !countries.some((entry) => entry.iso3 === country.iso3)).map((country) => country.name)
if (missing.length > 0) console.log(`no struggle for: ${missing.join(', ')}`)
