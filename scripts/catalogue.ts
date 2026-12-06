import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { nodeFigures, type Chain, type WikiSource } from '../src/model/chain.ts'
import {
  leadOf,
  readAlliances,
  readBorders,
  readDeathCauses,
  readDisputes,
  readEradications,
  readTechnologies,
  readTippingElements,
  readTradePartners,
  rowsUnder,
  slug,
  titleCandidates,
  titleOf,
  topicSentences,
  type CatalogueFile,
  type CatalogueItem,
  type CountryTies,
  type LocalFacts,
  type Proposals,
  type Quote,
} from '../src/model/catalogue.ts'
import { appliesTo, localContext, localFamilies, localItemId, needsSentences, ownFamily, strugglesOf, topicTitles } from '../src/data/deep/local.ts'
import { signedNumber } from '../src/model/countries.ts'
import { countryCode } from '../src/data/places.ts'
import { askedCountries, conflicts, countryRows } from '../src/data/place-questions.ts'
import { countryTables } from '../src/data/world/country-tables.ts'
import { cutShare, deepHeaders, deepSources, notDiseases, smallestDeathRate } from '../src/data/deep/sources.ts'
import { cached, latestRevisions, readArticle } from './wiki.ts'

/**
 * Reads the Wikipedia lists of src/data/deep/sources.ts at their pinned revisions and writes
 * src/data/deep/catalogue.json: every thing that can happen in a deep future (technologies, diseases, wars between
 * two states, a state breaking down, climate tipping elements, a country that stops selling what it holds), each
 * with the opening of its own article, and what ties every country asked about to the others.
 *   npm run catalogue            (an item's article stays at the revision the last run pinned)
 *   npm run catalogue -- --fresh (reads each item's article at its latest revision)
 */
const root = resolve(import.meta.dirname, '..')
const out = join(root, 'src', 'data', 'deep', 'catalogue.json')
const fresh = process.argv.includes('--fresh')
const iso3Of = (name: string): string | null => countryCode({ name: name })
const chainDir = join(root, 'src', 'data', 'chains')
const chains = readdirSync(chainDir)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)

const previous = existsSync(out) ? (JSON.parse(readFileSync(out, 'utf8')) as CatalogueFile) : null
const pinned = new Map<string, number>([
  ...(previous?.items ?? []).flatMap((item) => (item.article === null ? [] : [[item.article.article, item.article.revision] as [string, number]])),
  ...(previous?.locals ?? []).flatMap((entry) => entry.facts.map((quote) => [quote.source.article, quote.source.revision] as [string, number])),
])
const problems: string[] = []
// What GPT-6 Luna proposed (`npm run propose`): wars no list holds, and the sentences naming the countries that lead a
// technology. Each comes with sentences found word for word in Wikipedia.
const proposalsPath = join(root, 'src', 'data', 'deep', 'proposals.json')
const proposals = existsSync(proposalsPath) ? (JSON.parse(readFileSync(proposalsPath, 'utf8')) as Proposals) : null
const leadersOf = new Map((proposals?.leaders ?? []).map((entry) => [entry.item, entry.quotes]))

const list = async ({ source }: { source: WikiSource }): Promise<{ text: string; source: WikiSource }> => ({ text: (await readArticle({ title: source.article, revision: source.revision })).text, source: source })

/** An item's own article and its opening, at the pinned revision; null when there is no such article or no opening. */
async function leadFor({ title }: { title: string }): Promise<{ article: WikiSource; lead: string } | null> {
  const revision = fresh ? undefined : pinned.get(title)
  const read = await readArticle({ title: title, revision: revision }).catch(() => null)
  if (read === null) return null
  const lead = leadOf({ text: read.text, title: read.title, length: 160 })
  return lead === null ? null : { article: { article: read.title, revision: read.revision, date: read.date }, lead: lead }
}

const asked = new Set(askedCountries.map((country) => country.iso3))
const nameOf = new Map(askedCountries.map((country) => [country.iso3, country.name]))
const items: CatalogueItem[] = []
const add = async ({ item, title }: { item: Omit<CatalogueItem, 'article' | 'lead'>; title: string | null }): Promise<void> => {
  let found: { article: WikiSource; lead: string } | null = null
  for (const candidate of title === null ? [] : titleCandidates({ title: title })) {
    found = await leadFor({ title: candidate })
    if (found !== null) break
  }
  if (title !== null && found === null) problems.push(`${item.id}: no article opening for "${title}"`)
  items.push({ ...item, article: found?.article ?? null, lead: found?.lead ?? null })
}

// Technologies.
for (const technology of readTechnologies(await list({ source: deepSources.technologies }))) {
  const id = `technology:${slug({ name: technology.name })}`
  await add({ item: { id: id, kind: 'technology', name: technology.name, group: technology.field, facts: [technology.quote, ...(leadersOf.get(id) ?? [])], places: [], figure: null }, title: titleOf({ name: technology.name }) })
}

// Diseases: every cause of death above the smallest rate, then the diseases being eradicated.
const deaths = readDeathCauses({ ...(await list({ source: deepSources.deaths })), skip: notDiseases })
problems.push(...deaths.problems)
for (const cause of deaths.causes.filter((entry) => entry.rate >= smallestDeathRate)) {
  await add({ item: { id: `disease:${slug({ name: cause.name })}`, kind: 'disease', name: cause.name, group: null, facts: [cause.quote], places: [], figure: cause.rate }, title: titleOf({ name: cause.name }) })
}
for (const disease of readEradications(await list({ source: deepSources.eradication }))) {
  await add({ item: { id: `eradication:${slug({ name: disease.name })}`, kind: 'eradication', name: disease.name, group: disease.stage, facts: [disease.quote], places: [], figure: null }, title: titleOf({ name: disease.name }) })
}

// What ties countries.
const union = rowsUnder({ text: (await list({ source: deepSources.union })).text, header: deepHeaders.union }).flatMap((row) => iso3Of(row.cells[0]) ?? [])
const borders = readBorders({ ...(await list({ source: deepSources.borders })), header: deepHeaders.borders, iso3Of: iso3Of })
const trade = readTradePartners({ ...(await list({ source: deepSources.trade })), iso3Of: iso3Of, union: union })
const alliances = readAlliances({ ...(await list({ source: deepSources.alliances })), iso3Of: iso3Of })
const tableRows = async ({ source, header }: { source: WikiSource; header: string }): Promise<{ iso3: string; value: number | null; quote: Quote }[]> =>
  rowsUnder({ text: (await list({ source: source })).text, header: header }).flatMap((row) => {
    const iso3 = iso3Of(row.cells[0])
    return iso3 === null ? [] : [{ iso3: iso3, value: signedNumber({ cell: row.cells[1] ?? '' }), quote: { source: source, text: row.line, header: header } }]
  })
const research = await tableRows({ source: deepSources.research, header: deepHeaders.research })
const nuclear = await tableRows({ source: deepSources.nuclear, header: deepHeaders.nuclear })
const countries: CountryTies[] = askedCountries.map(({ iso3 }) => {
  const border = borders.find((entry) => entry.iso3 === iso3)
  const partners = trade.find((entry) => entry.iso3 === iso3)
  const memberOf = alliances.filter((alliance) => alliance.members.includes(iso3))
  const spends = research.find((entry) => entry.iso3 === iso3)
  const warheads = nuclear.find((entry) => entry.iso3 === iso3)
  return {
    iso3: iso3,
    neighbours: (border?.neighbours ?? []).filter((neighbour) => asked.has(neighbour.iso3)),
    exportTo: (partners?.exportTo ?? []).filter((code) => asked.has(code)),
    importFrom: (partners?.importFrom ?? []).filter((code) => asked.has(code)),
    alliances: memberOf.map((alliance) => alliance.name),
    research: spends?.value ?? null,
    warheads: warheads?.value ?? null,
    facts: [border?.quote, partners?.quote, spends?.quote, warheads?.quote].filter((quote): quote is Quote => quote !== undefined),
  }
})
const tiesOf = new Map(countries.map((ties) => [ties.iso3, ties]))
const allied = (a: string, b: string): boolean => alliances.some((alliance) => alliance.members.includes(a) && alliance.members.includes(b))

// Wars between two states: the claimants of a territorial dispute, the states a box of the war chain names
// together, and every two nuclear-armed states that share no alliance.
const disputes = readDisputes({ ...(await list({ source: deepSources.disputes })), iso3Of: iso3Of })
const pairs = new Map<string, Quote[]>()
const pair = (a: string, b: string, quotes: Quote[]): void => {
  if (a === b || !asked.has(a) || !asked.has(b)) return
  const id = [a, b].sort().join('-')
  pairs.set(id, [...(pairs.get(id) ?? []), ...quotes])
}
for (const dispute of disputes) for (const a of dispute.claimants) for (const b of dispute.claimants) if (a < b) pair(a, b, [dispute.quote])
const war = chains.find((chain) => chain.id === 'war')
for (const node of war?.nodes ?? []) {
  if (!['nuclear_great', 'nuclear_regional', 'ukraine', 'taiwan', 'korea', 'kashmir', 'middle_east'].includes(node.id)) continue
  const places = [...new Set(node.holders.map((holder) => holder.place))]
  for (const a of places) for (const b of places) if (a < b && !allied(a, b)) pair(a, b, [])
}
const armed = countries.filter((ties) => (ties.warheads ?? 0) > 0).map((ties) => ties.iso3)
for (const a of armed) for (const b of armed) if (a < b && !allied(a, b)) pair(a, b, [])
const proposed = new Set<string>()
for (const war of proposals?.wars ?? []) {
  const [a, b] = war.places
  if (war.quotes.length === 0 || a === undefined || b === undefined) continue
  const id = [a, b].sort().join('-')
  if (!pairs.has(id)) proposed.add(id)
  pair(a, b, war.quotes)
}
for (const [id, quotes] of [...pairs].sort()) {
  const [a, b] = id.split('-')
  const sides = [tiesOf.get(a), tiesOf.get(b)]
  const facts = [...new Map([...quotes, ...sides.flatMap((ties) => ties?.facts ?? [])].map((quote) => [quote.text, quote])).values()]
  const shared = alliances.filter((alliance) => alliance.members.includes(a) || alliance.members.includes(b)).map((alliance) => alliance.quote)
  const fought = conflicts.filter((conflict) => conflict.places.includes(a) && conflict.places.includes(b))
  const fightQuotes: Quote[] = fought.map((conflict) => {
    const spec = countryTables.find((entry) => entry.id === conflict.table)
    return { source: spec?.source ?? deepSources.disputes, text: conflict.quote, header: spec?.header }
  })
  const title = `${nameOf.get(a)}–${nameOf.get(b)} relations`
  const found = (await leadFor({ title: title })) ?? (await leadFor({ title: `${nameOf.get(b)}–${nameOf.get(a)} relations` }))
  items.push({ id: `war:${id}`, kind: 'war', name: `${nameOf.get(a)} and ${nameOf.get(b)}`, group: null, article: found?.article ?? null, lead: found?.lead ?? null, facts: [...facts, ...shared, ...fightQuotes], places: [a, b], figure: null, ...(proposed.has(id) && proposals !== null ? { proposedBy: proposals.model } : {}) })
}

// A state breaking down, for every country asked about: its fragility, freedom, growth and conflicts.
const breakdownTables = ['fragility', 'freedom', 'growth', 'homicide', 'poverty']
for (const { iso3, name } of askedCountries) {
  const rows = countryRows.filter((row) => row.iso3 === iso3 && breakdownTables.includes(row.table))
  const quotes: Quote[] = rows.flatMap((row) => {
    const spec = countryTables.find((entry) => entry.id === row.table)
    return spec === undefined ? [] : [{ source: spec.source, text: row.quote, header: spec.subheader === undefined ? spec.header : `${spec.header} / ${spec.subheader}` }]
  })
  const fought: Quote[] = conflicts
    .filter((conflict) => conflict.places.includes(iso3))
    .flatMap((conflict) => {
      const spec = countryTables.find((entry) => entry.id === conflict.table)
      return spec === undefined ? [] : [{ source: spec.source, text: conflict.quote, header: spec.header }]
    })
  items.push({ id: `collapse:${iso3}`, kind: 'collapse', name: name, group: null, article: null, lead: null, facts: [...quotes, ...fought], places: [iso3], figure: null })
}

// Local events: for every country asked about and every family (debt, malaria…), its rows and the sentences of its
// own article on the subject; an item for each event of the family that applies to the country.
const locals: LocalFacts[] = []
const rowQuote = (row: { table: string; quote: string }): Quote[] => {
  const spec = countryTables.find((entry) => entry.id === row.table)
  return spec === undefined ? [] : [{ source: spec.source, text: row.quote, header: spec.subheader === undefined ? spec.header : `${spec.header} / ${spec.subheader}` }]
}
// Most countries have no "Organised crime in …" or "Climate change in …": ask Wikipedia which titles exist, fifty at
// a time, and read only those (and those pinned or cached already).
const knownLocally = (title: string): boolean => !fresh && (pinned.has(title) || cached({ title: title }) !== undefined)
const topicCandidates = [...new Set(askedCountries.flatMap(({ name }) => localFamilies.flatMap((family) => (family.topic === null ? [] : topicTitles({ articles: family.topic.articles, country: name })))))]
const topicExisting = await latestRevisions({ titles: topicCandidates.filter((title) => !knownLocally(title)) })
// The articles the loop below reads, fetched first three at a time (Wikipedia's limit), so the loop finds them cached.
const topicQueue = [
  ...new Set(
    askedCountries.flatMap(({ name }) =>
      localFamilies.flatMap((family) => {
        const first = family.topic === null ? undefined : topicTitles({ articles: family.topic.articles, country: name }).find((title) => topicExisting.has(title) || knownLocally(title))
        return first === undefined || knownLocally(first) ? [] : [first]
      }),
    ),
  ),
]
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let title = topicQueue.shift(); title !== undefined; title = topicQueue.shift()) await readArticle({ title: title, known: topicExisting.get(title) }).catch(() => null)
  }),
)
const topicOf = async ({ articles, country }: { articles: string[]; country: string }): Promise<{ source: WikiSource; text: string } | null> => {
  for (const title of topicTitles({ articles: articles, country: country })) {
    const known = topicExisting.get(title)
    if (known === undefined && !knownLocally(title)) continue
    const read = await readArticle({ title: title, revision: fresh ? undefined : pinned.get(title), known: known }).catch(() => null)
    if (read !== null) return { source: { article: read.title, revision: read.revision, date: read.date }, text: read.text }
  }
  return null
}
/** The sentence that keeps a family from a country: in the country's own article, or one naming it in `unless.article`. */
const unlessSentence = async ({ unless, name, text }: { unless: { pattern: string; article: string }; name: string; text: string }): Promise<string | undefined> => {
  const pattern = new RegExp(unless.pattern, 'i')
  const own = topicSentences({ text: text, pattern: pattern, limit: 1, length: 600 })[0]
  if (own !== undefined) return own
  const article = await readArticle({ title: unless.article, revision: fresh ? undefined : pinned.get(unless.article) })
  const naming = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
  return topicSentences({ text: article.text, pattern: pattern, limit: 50, length: 30_000 }).find((sentence) => naming.test(sentence))
}

for (const { iso3, name } of askedCountries) {
  for (const family of localFamilies) {
    // An event asked where the article names a word waits for the article; the others are known by the rows.
    const maybe = family.events.filter((event) => needsSentences({ event: event }) || appliesTo({ event: event, iso3: iso3, rows: countryRows, sentences: null }))
    if (maybe.length === 0) continue
    const tables = [...localContext, ...family.tables]
    const rows = countryRows.filter((row) => row.iso3 === iso3 && tables.includes(row.table)).sort((a, b) => tables.indexOf(a.table) - tables.indexOf(b.table))
    const topic = family.topic === null ? null : await topicOf({ articles: family.topic.articles, country: name })
    if (family.topic !== null && topic === null) problems.push(`${family.id} ${iso3}: no article "${family.topic.articles[0].replace('{country}', name)}"`)
    const sentences = topic === null || family.topic === null ? [] : topicSentences({ text: topic.text, pattern: new RegExp(family.topic.pattern, 'i'), limit: 6, length: 1500 })
    const unless = family.unless === undefined ? undefined : await unlessSentence({ unless: family.unless, name: name, text: topic?.text ?? '' })
    if (unless !== undefined) {
      problems.push(`${family.id} ${iso3}: not asked, "${unless}"`)
      continue
    }
    const events = maybe.filter((event) => appliesTo({ event: event, iso3: iso3, rows: countryRows, sentences: sentences }))
    if (events.length === 0) continue
    locals.push({ iso3: iso3, family: family.id, facts: [...rows.flatMap(rowQuote), ...sentences.map((text): Quote => ({ source: (topic as { source: WikiSource }).source, text: text }))] })
    for (const event of events) {
      items.push({ id: localItemId({ family: family.id, event: event.id, iso3: iso3 }), kind: 'local', name: event.title.replaceAll('{country}', name), group: family.id, article: topic?.source ?? null, lead: null, facts: [], places: [iso3], figure: null, tone: event.tone })
    }
  }
  // Its own struggles, each with the sentences that ground it.
  const own = strugglesOf({ iso3: iso3 })
  if (own.length === 0) continue
  locals.push({ iso3: iso3, family: ownFamily.id, facts: countryRows.filter((row) => row.iso3 === iso3 && localContext.includes(row.table)).sort((a, b) => localContext.indexOf(a.table) - localContext.indexOf(b.table)).flatMap(rowQuote) })
  for (const struggle of own) {
    items.push({ id: localItemId({ family: ownFamily.id, event: struggle.id, iso3: iso3 }), kind: 'local', name: struggle.title, group: ownFamily.id, article: struggle.quotes[0]?.source ?? null, lead: null, facts: struggle.quotes, places: [iso3], figure: null, tone: struggle.tone })
  }
}

// Climate tipping elements.
for (const element of readTippingElements(await list({ source: deepSources.tipping }))) {
  await add({ item: { id: `tipping:${slug({ name: element.name })}`, kind: 'tipping', name: element.name, group: null, facts: [element.quote], places: [], figure: element.threshold }, title: titleOf({ name: element.name }) })
}

// A country that holds at least half of a supply stops selling it: the boxes of the chains of what a good future needs.
for (const chain of chains.filter((entry) => entry.kind === 'enabler')) {
  for (const node of chain.nodes) {
    const figures = nodeFigures({ chain: chain, node: node })
    const top = figures.holders.filter((entry) => entry.share !== null && asked.has(entry.holder.place)).sort((x, y) => (y.share ?? 0) - (x.share ?? 0))[0]
    if (top === undefined || (top.share ?? 0) < cutShare) continue
    const fact = chain.facts.find((entry) => entry.id === top.holder.factId)
    if (fact === undefined) continue
    const id = `cut:${top.holder.place}:${slug({ name: node.name })}`
    if (items.some((item) => item.id === id)) continue
    items.push({ id: id, kind: 'cut', name: node.name, group: chain.id, article: null, lead: null, facts: [{ source: fact.source, text: fact.quote, header: fact.header }], places: [top.holder.place], figure: Number((top.share ?? 0).toFixed(3)) })
  }
}

const file: CatalogueFile = { date: new Date().toISOString().slice(0, 10), items: items, countries: countries, alliances: alliances.map((alliance) => ({ name: alliance.name, members: alliance.members })), locals: locals, problems: problems }
writeFileSync(out, `${JSON.stringify(file, null, 1)}\n`)
const count = (kind: string): number => items.filter((item) => item.kind === kind).length
console.log(`${items.length} things: ${['technology', 'disease', 'eradication', 'war', 'collapse', 'tipping', 'cut', 'local'].map((kind) => `${count(kind)} ${kind}`).join(', ')}`)
console.log(`${items.filter((item) => item.lead !== null).length} with the opening of their own article; ${countries.length} countries, ${alliances.length} alliances`)
for (const problem of problems) console.log(`  ${problem}`)
