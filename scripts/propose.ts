import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { askLuna, lunaModel, type JsonSchema } from '../judge/luna.ts'
import { askedCountries } from '../src/data/place-questions.ts'
import { countryCode } from '../src/data/places.ts'
import { countriesInProse } from '../src/model/countries.ts'
import type { CatalogueFile, Proposals, Quote } from '../src/model/catalogue.ts'
import { readArticle, type Article } from './wiki.ts'

/**
 * Asks GPT-6 Luna for what the lists of Wikipedia miss, and keeps only what Wikipedia itself says
 * (src/data/deep/proposals.json, read by `npm run catalogue`):
 *   - wars between two states that no list holds: Luna names the pair and an article, then copies sentences from that
 *     article; a pair enters only with a sentence found there character for character;
 *   - for each technology, the countries that lead it: sentences of its own article, copied by Luna, that name the
 *     country; firstOptions then offers that country to Jev.
 * Luna gives no chance and none of its words reach the site. Run after `npm run catalogue`, then run it again.
 *   npm run propose              (asks only what it has not asked yet)
 *   npm run propose -- --fresh   (asks everything again)
 *   npm run propose -- --fresh-leaders   (asks again which countries lead each technology)
 */
const root = resolve(import.meta.dirname, '..')
const cataloguePath = join(root, 'src', 'data', 'deep', 'catalogue.json')
const out = join(root, 'src', 'data', 'deep', 'proposals.json')
const fresh = process.argv.includes('--fresh')
const freshLeaders = fresh || process.argv.includes('--fresh-leaders')
const workerCount = 8
const key = process.env.OPENROUTER_API_KEY ?? ''
if (key === '') {
  console.error('OPENROUTER_API_KEY is not set')
  process.exit(1)
}
if (!existsSync(cataloguePath)) {
  console.error('run npm run catalogue first')
  process.exit(1)
}
const catalogue = JSON.parse(readFileSync(cataloguePath, 'utf8')) as CatalogueFile
const previous = !fresh && existsSync(out) ? (JSON.parse(readFileSync(out, 'utf8')) as Proposals) : null
const nameOf = new Map(askedCountries.map((country) => [country.iso3, country.name]))
const pairKey = (places: string[]): string => [...places].sort().join('-')
const dropped: string[] = []

const system = 'You help build a catalogue of what can happen to the world by 2100, from English Wikipedia. You name things and copy sentences; you never estimate a chance. Answer in JSON only.'
const sentencesSchema: JsonSchema = {
  name: 'sentences',
  schema: { type: 'object', additionalProperties: false, required: ['sentences'], properties: { sentences: { type: 'array', items: { type: 'string' } } } },
}

/** Sentences copied from an article that are found in it character for character, at least 40 characters long. */
const found = ({ sentences, article }: { sentences: string[]; article: Article }): Quote[] =>
  [...new Set(sentences.map((sentence) => sentence.trim()))]
    .filter((sentence) => sentence.length >= 40 && article.text.includes(sentence))
    .map((sentence) => ({ source: { article: article.title, revision: article.revision, date: article.date }, text: sentence }))

/** Runs the jobs, `workerCount` at a time, in their order. */
async function eachOf<T>({ jobs, run }: { jobs: T[]; run: (job: T) => Promise<void> }): Promise<void> {
  let next = 0
  const worker = async (): Promise<void> => {
    while (next < jobs.length) await run(jobs[next++])
  }
  await Promise.all(Array.from({ length: workerCount }, () => worker()))
}

// Wars: the pairs the lists hold, then the pairs Luna adds, each checked against the article it points to.
const listed = catalogue.items.filter((item) => item.kind === 'war' && item.proposedBy === undefined).map((item) => pairKey(item.places))
let named = previous?.named ?? []
if (named.length === 0) {
  const pairsSchema: JsonSchema = {
    name: 'pairs',
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['pairs'],
      properties: { pairs: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['a', 'b', 'article'], properties: { a: { type: 'string' }, b: { type: 'string' }, article: { type: 'string' } } } } },
    },
  }
  const answer = (await askLuna({
    key: key,
    system: system,
    schema: pairsSchema,
    prompt: [
      'Below are the countries of at least a million people (ISO 3166-1 alpha-3 code: name), then the pairs of them already listed as possible wars between two states: the claimants of territorial disputes, nuclear powers in no common alliance, and the flashpoints of great-power war.',
      '',
      'Name up to 40 further pairs of these countries that could fight a war against each other, with at least 1,000 battle deaths in a year, before 2100: the likeliest first. Leave out the pairs already listed, civil wars, and wars where one side only helps the other side of a civil war. For each pair, give the exact title of the English Wikipedia article that best describes the tension, threats or past fighting between the two: an "X–Y relations" article, a war, a conflict or a dispute.',
      '',
      'Countries:',
      ...askedCountries.map((country) => `${country.iso3}: ${country.name}`),
      '',
      'Already listed:',
      listed.join(', '),
    ].join('\n'),
  })) as { pairs: { a: string; b: string; article: string }[] }
  named = answer.pairs.map((pair) => ({ places: [pair.a.toUpperCase(), pair.b.toUpperCase()], article: pair.article }))
}
console.log(`Luna named ${named.length} pairs`)

const checkedWars = new Map((previous?.wars ?? []).map((war) => [pairKey(war.places), war]))
const warJobs = named.filter((pair, index) => {
  const [a, b] = pair.places
  const id = pairKey(pair.places)
  const reason = !nameOf.has(a) || !nameOf.has(b) ? 'not two countries asked about' : a === b ? 'the same country twice' : listed.includes(id) ? 'already listed' : named.findIndex((other) => pairKey(other.places) === id) < index ? 'named twice' : null
  if (reason !== null) dropped.push(`war ${pair.places.join('-')}: ${reason}`)
  return reason === null && !checkedWars.has(id)
})
/** The article Luna pointed to, else the two countries' relations article. */
const articleFor = async ({ places, article }: { places: string[]; article: string }): Promise<Article | null> => {
  const [a, b] = places.map((iso3) => nameOf.get(iso3) ?? iso3)
  for (const title of [article, `${a}–${b} relations`, `${b}–${a} relations`]) {
    const read = await readArticle({ title: title }).catch(() => null)
    if (read !== null) return read
  }
  return null
}
await eachOf({
  jobs: warJobs,
  run: async (pair) => {
    const [a, b] = pair.places.map((iso3) => nameOf.get(iso3) ?? iso3)
    const article = await articleFor({ places: pair.places, article: pair.article })
    if (article === null) {
      checkedWars.set(pairKey(pair.places), { places: pair.places, quotes: [] })
      dropped.push(`war ${pair.places.join('-')}: no article "${pair.article}"`)
      return
    }
    const answer = (await askLuna({
      key: key,
      system: system,
      schema: sentencesSchema,
      prompt: [
        `Below is the English Wikipedia article "${article.title}". Copy, character for character, up to three sentences from it that best show tension, threats or fighting between ${a} and ${b}. Copy each whole sentence exactly as it appears: change no character, add nothing, leave out nothing, never join two sentences. If the article says nothing of the kind, give no sentence.`,
        '',
        article.text,
      ].join('\n'),
    })) as { sentences: string[] }
    const quotes = found({ sentences: answer.sentences, article: article })
    if (quotes.length === 0) dropped.push(`war ${pair.places.join('-')}: no sentence copied exactly from "${article.title}"`)
    checkedWars.set(pairKey(pair.places), { places: pair.places, quotes: quotes })
  },
})
const wars = named.flatMap((pair) => checkedWars.get(pairKey(pair.places)) ?? []).filter((war, index, all) => all.findIndex((other) => pairKey(other.places) === pairKey(war.places)) === index)
console.log(`${wars.filter((war) => war.quotes.length > 0).length} wars kept, each with sentences found in Wikipedia`)

// Leaders: for each technology with an article, the sentences that name a country leading it.
const checkedLeaders = new Map((freshLeaders ? [] : (previous?.leaders ?? [])).map((entry) => [entry.item, entry]))
/** The country Luna named, as a code: "JPN", "Japan" or "JAPAN (JPN)". */
const codeOf = (country: string): string => {
  const trimmed = country.trim()
  const inParentheses = /\(([A-Za-z]{3})\)/.exec(trimmed)?.[1]
  if (inParentheses !== undefined) return inParentheses.toUpperCase()
  if (/^[A-Za-z]{3}$/.test(trimmed)) return trimmed.toUpperCase()
  const byName = askedCountries.find((entry) => entry.name.toLowerCase() === trimmed.toLowerCase())?.iso3 ?? countryCode({ name: trimmed })
  return byName ?? trimmed.toUpperCase()
}
const technologies = catalogue.items.filter((item) => item.kind === 'technology' && item.article !== null)
const leaderSchema: JsonSchema = {
  name: 'leaders',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['leaders'],
    properties: { leaders: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['country', 'sentence'], properties: { country: { type: 'string' }, sentence: { type: 'string' } } } } },
  },
}
await eachOf({
  jobs: technologies.filter((item) => !checkedLeaders.has(item.id)),
  run: async (item) => {
    const source = item.article
    if (source === null) return
    const article = await readArticle({ title: source.article, revision: source.revision })
    const answer = (await askLuna({
      key: key,
      system: system,
      schema: leaderSchema,
      prompt: [
        `Below is the English Wikipedia article "${article.title}", about ${item.name}. Which countries lead its development or deployment, by what the article says? For each, copy character for character one sentence of the article that names that country (by its name, not only a city, company or laboratory) as leading, building, deploying or funding it, and give the country's ISO 3166-1 alpha-3 code. At most four countries. Copy each whole sentence exactly as it appears: change no character, add nothing, leave out nothing. If no sentence names such a country, give none.`,
        '',
        article.text,
      ].join('\n'),
    })) as { leaders: { country: string; sentence: string }[] }
    const quotes = answer.leaders.flatMap((leader) => {
      const iso3 = codeOf(leader.country)
      const [quote] = found({ sentences: [leader.sentence], article: article })
      const names = countriesInProse({ text: leader.sentence, iso3Of: (name) => countryCode({ name: name }) })
      if (quote === undefined || !nameOf.has(iso3) || !names.includes(iso3)) {
        dropped.push(`${item.id} ${iso3}: ${quote === undefined ? 'sentence not found as written' : 'the sentence does not name that country'}`)
        return []
      }
      return [quote]
    })
    checkedLeaders.set(item.id, { item: item.id, quotes: [...new Map(quotes.map((quote) => [quote.text, quote])).values()] })
  },
})
const leaders = technologies.flatMap((item) => checkedLeaders.get(item.id) ?? [])
console.log(`${leaders.filter((entry) => entry.quotes.length > 0).length} of ${technologies.length} technologies with a leading country quoted`)

const kept = (previous?.dropped ?? []).filter((line) => !dropped.includes(line) && !(freshLeaders && line.startsWith('technology:')))
const file: Proposals = { model: lunaModel, date: new Date().toISOString().slice(0, 10), named: named, wars: wars, leaders: leaders, dropped: [...kept, ...dropped] }
writeFileSync(out, `${JSON.stringify(file, null, 1)}\n`)
console.log(`written ${out}; ${dropped.length} dropped this run`)
for (const line of dropped.slice(0, 40)) console.log(`  ${line}`)
