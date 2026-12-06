import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { askDecisions } from '../judge/decisions.ts'
import { deepId, deepLinks, deepYears, expandLocal, firstOptions, hasToday, isOngoing, spreadOptions, deepCaseId, deepCountryId, type Access, type DeepHit } from '../src/data/deep/questions.ts'
import { apartPairs, struggles } from '../src/data/deep/local.ts'
import { reachQuestions, tiedCountries, type Told } from '../src/data/deep/reach.ts'
import { livingOrder } from '../src/data/living.ts'
import { askedCountries, countryRows, sceneId, sceneOptions, worldCases } from '../src/data/place-questions.ts'
import { combine, forms, type Question, type Stored } from '../src/model/ask.ts'
import type { CatalogueFile, CatalogueItem } from '../src/model/catalogue.ts'
import { wikiUrl, type CountryNews, type CountryNewsFile } from '../src/data/deep/display.ts'
import type { Chain } from '../src/model/chain.ts'
import { accessOf, chronicle, compactLocal, fatesOf, hitsOf, type ChronicleEvent, type DeepFutureFile, type SceneChoice } from '../src/model/chronicle.ts'
import { deepModel, flatHazards, outgoingLinks, reproduceDeep, runDeep, scaleDeep, type DeepModel } from '../src/model/deep.ts'
import { causeIds, type EventId, type ModelFile } from '../src/model/futures.ts'
import type { RootCause } from '../src/model/types.ts'

/**
 * Deals the deep futures.
 *   npm run futures                      (the model, 500 futures, Jev's judgement of how far each event reaches)
 *   npm run futures -- --dry             (the model and the futures, and how many requests Jev would get; calls nothing)
 *   npm run futures -- --futures 50      (fewer futures, to try)
 * Needs OPENROUTER_API_KEY unless every request is already in src/data/answers/reach.json.
 * Writes src/data/deep/model.json (the scaled model and how closely it gives back Jev's chances),
 * public/deep/futures/<number>.json (one per future) and public/deep/catalogue.json (what the pages show of each thing).
 */
const root = resolve(import.meta.dirname, '..')
const flag = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : undefined
}
const futureCount = Number(flag('futures') ?? '500')
const scaleCount = Number(flag('scale') ?? '20000')
const rounds = Number(flag('rounds') ?? '4')
const workerCount = Number(flag('workers') ?? '8')
const dry = process.argv.includes('--dry')
const model = 'typesafe/jev-1.14'

const read = <T>(path: string): T => JSON.parse(readFileSync(join(root, path), 'utf8')) as T
const skeleton = read<ModelFile>('src/data/model.json')
if (skeleton.model === null || skeleton.mock) {
  console.error('src/data/model.json has no model from Jev: run npm run simulate first')
  process.exit(1)
}
const catalogue = read<CatalogueFile>('src/data/deep/catalogue.json')
const judged = read<{ answers: Record<string, Stored> }>('src/data/answers/deep.json').answers
const places = read<{ answers: Record<string, Stored> }>('src/data/answers/places.json').answers
const chainDir = join(root, 'src', 'data', 'chains')
const chains = readdirSync(chainDir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)

// The model, scaled until it gives back Jev's chances. A local event's answers are read out of its family's request.
const ongoing = new Set(catalogue.items.filter((item) => hasToday(item) && isOngoing({ stored: judged, item: item.id })).map((item) => item.id))
const links = deepLinks({ catalogue: catalogue, ongoing: ongoing })
const stored = expandLocal({ stored: judged, catalogue: catalogue, links: links })
const byId = new Map(catalogue.items.map((item) => [item.id, item]))
const unscaled = deepModel({
  inputs: {
    catalogue: catalogue,
    stored: stored,
    population: new Map(askedCountries.map((country) => [country.iso3, country.population])),
    ids: deepId,
    years: deepYears,
    firstOptions: (id) => {
      const item = byId.get(id)
      return item === undefined ? [] : [...firstOptions({ item: item, ties: catalogue.countries }), null]
    },
    links: links,
    apart: apartPairs({ ids: catalogue.items.map((item) => item.id) }),
  },
})
console.log(`${unscaled.items.length} things (${unscaled.items.filter((item) => item.ongoing).length} already so in 2025), ${unscaled.links.length} cross effects`)
let started = Date.now()
const deep: DeepModel = scaleDeep({ skeleton: skeleton.model, deep: unscaled, futures: scaleCount, rounds: rounds })
const reproduced = reproduceDeep({ skeleton: skeleton.model, deep: deep, futures: scaleCount })
const gaps = reproduced.map((row) => Math.abs(row.simulated - row.answer))
console.log(`scaled over ${scaleCount} futures in ${Math.round((Date.now() - started) / 1000)} s; widest gap ${Math.max(...gaps).toFixed(3)}, mean ${(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(4)}`)
writeFileSync(join(root, 'src/data/deep/model.json'), `${JSON.stringify({ date: new Date().toISOString().slice(0, 10), judge: model, futures: scaleCount, model: deep, reproduced: reproduced }, null, 1)}\n`)

// Where each cause of the skeleton starts, by Jev's pick (countries as ISO alpha-3).
const scenes = Object.fromEntries(
  causeIds.flatMap((cause: RootCause) => {
    const answer = places[sceneId(cause)]
    const options = sceneOptions({ chains: chains, cause: cause })
    if (answer === undefined || answer.value.length !== options.length) return []
    return [[cause, { options: options.map((option): SceneChoice => ({ name: option.name, places: option.places })), weights: answer.value }]]
  }),
) as Partial<Record<RootCause, { options: SceneChoice[]; weights: number[] }>>

// The futures, then the requests that judge how far their events reach.
const outgoing = outgoingLinks({ deep: deep })
const flat = flatHazards({ deep: deep })
const asked = askedCountries.map((country) => country.iso3)
const told = ({ event }: { event: ChronicleEvent }): Told | null => {
  const item = byId.get(event.id)
  if (item !== undefined) return { type: 'item', item: item, year: event.year, ends: event.ends, first: event.first, spread: event.spread }
  if (event.id === 'si' || event.id === 'robots' || event.id === 'energy' || event.id === 'chips') return { type: 'step', step: event.id as EventId | 'si', year: event.year }
  if (event.level < 1) return null
  return { type: 'catastrophe', cause: event.id as RootCause, level: event.level, year: event.year, places: event.places, scene: event.scene, occasion: event.occasion === null ? null : (byId.get(event.occasion) ?? null) }
}
/** What a request about one event takes as given: the steps and catastrophes before it, and the wars, breakdowns and cuts. */
const historyOf = ({ events, before }: { events: ChronicleEvent[]; before: number }): Told[] => {
  const background: Told[] = [...ongoing].flatMap((id) => {
    const item = byId.get(id)
    return item === undefined || item.kind === 'technology' ? [] : [{ type: 'item' as const, item: item, year: 2025, ends: false, first: null, spread: null }]
  })
  const earlier = events.slice(0, before).flatMap((event) => {
    const entry = told({ event: event })
    return entry === null || (entry.type === 'item' && (entry.item.kind === 'technology' || entry.item.kind === 'disease' || entry.item.kind === 'eradication' || entry.item.kind === 'local')) ? [] : [entry]
  })
  const ended = new Set(events.slice(0, before).filter((event) => event.ends).map((event) => event.id))
  return [...background.filter((entry) => entry.type !== 'item' || !ended.has(entry.item.id)), ...earlier].slice(-24)
}

type Dealt = { number: number; run: ReturnType<typeof runDeep>; events: ChronicleEvent[]; questions: { event: number; question: Question }[] }
started = Date.now()
const dealt: Dealt[] = []
for (let number = 1; number <= futureCount; number++) {
  const run = runDeep({ skeleton: skeleton.model, deep: deep, outgoing: outgoing, seed: number, flat: flat })
  const events = chronicle({ run: run, deep: deep, scenes: scenes, spreadKeys: spreadOptions.map((option) => option.id) })
  // A war that grows into a catastrophe is judged as the catastrophe.
  const grown = new Set(events.filter((event) => event.level >= 2).flatMap((event) => event.after))
  const questions = events.flatMap((event, index) => {
    if (event.ends || grown.has(index) || event.level >= 5) return []
    const kind = byId.get(event.id)?.kind
    const judged = event.level >= 2 || kind === 'war' || kind === 'collapse' || kind === 'cut'
    if (!judged) return []
    const entry = told({ event: event })
    if (entry === null) return []
    const countries = event.level >= 3 ? asked.filter((iso3) => !event.places.includes(iso3)) : tiedCountries({ catalogue: catalogue, places: event.places, limit: 40 })
    if (countries.length === 0) return []
    return reachQuestions({ id: `reach_${number}_${index}`, told: entry, history: historyOf({ events: events, before: index }), countries: countries, catalogue: catalogue }).map((question) => ({ event: index, question: question }))
  })
  dealt.push({ number: number, run: run, events: events, questions: questions })
}
console.log(`${futureCount} futures dealt in ${Math.round((Date.now() - started) / 1000)} s`)

// Jev's answers are kept by the request they answer, so a run again asks only what changed.
type ReachFile = { model: string; date: string | null; answers: Record<string, { key: string; value: number[] }> }
const reachPath = join(root, 'src/data/answers/reach.json')
const cache: ReachFile = existsSync(reachPath) ? (JSON.parse(readFileSync(reachPath, 'utf8')) as ReachFile) : { model: model, date: null, answers: {} }
const reachForms = (question: Question) => forms({ question: question, chains: [], extra: [], model: model }).filter((form) => form.name !== 'facts reversed')
const keyOf = (question: Question): string => createHash('sha256').update(JSON.stringify(reachForms(question).map((form) => form.body))).digest('hex').slice(0, 16)
const all = dealt.flatMap((future) => future.questions.map((entry) => entry.question))
const keys = new Map(all.map((question) => [question.id, keyOf(question)]))
// A request's id counts every event of its future, local news included: when only local news moves, the same
// request comes back under another id. Its answer is found again by what the request says.
const byKey = new Map(Object.values(cache.answers).map((answer) => [answer.key, answer]))
for (const question of all) {
  const key = keys.get(question.id)
  const found = key === undefined ? undefined : byKey.get(key)
  if (found !== undefined && cache.answers[question.id]?.key !== key) cache.answers[question.id] = found
}
const pending = all.filter((question) => cache.answers[question.id]?.key !== keys.get(question.id))
console.log(`${all.length} requests about reach (${all.length * 2} calls); ${pending.length} not yet answered`)
if (dry) {
  // Jev is paid by the token read; about four characters a token.
  const characters = pending.slice(0, 2000).reduce((sum, question) => sum + reachForms(question).reduce((total, form) => total + JSON.stringify(form.body).length, 0), 0)
  const perRequest = pending.length === 0 ? 0 : characters / Math.min(pending.length, 2000)
  console.log(`about ${Math.round((perRequest * pending.length) / 4 / 1e6)} million tokens to send (${Math.round(perRequest)} characters a request, both forms)`)
  const sample = all[0]
  if (sample !== undefined) console.log(reachForms(sample)[0].body.state.slice(0, 3000))
  process.exit(0)
}
if (pending.length > 0) {
  const key = process.env.OPENROUTER_API_KEY
  if (key === undefined || key === '') {
    console.error('OPENROUTER_API_KEY is not set')
    process.exit(1)
  }
  const save = (): void => {
    cache.date = new Date().toISOString().slice(0, 10)
    writeFileSync(reachPath, `${JSON.stringify({ ...cache, answers: Object.fromEntries(Object.entries(cache.answers).sort(([a], [b]) => a.localeCompare(b))) })}\n`)
  }
  let next = 0
  let done = 0
  const worker = async (): Promise<void> => {
    while (next < pending.length) {
      const question = pending[next++]
      const readings = []
      for (const form of reachForms(question)) {
        const value = form.read(await askDecisions({ body: form.body, key: key }))
        if (value !== undefined) readings.push({ name: form.name, value: value })
      }
      if (readings.length > 0) cache.answers[question.id] = { key: keyOf(question), value: combine({ question: question, readings: readings, facts: 0 }).value.map((share) => Number(share.toFixed(3))) }
      done++
      if (done % 50 === 0) {
        save()
        console.log(`${done} of ${pending.length}`)
      }
    }
  }
  await Promise.all(Array.from({ length: workerCount }, () => worker()))
  save()
}
// Answers to requests no future makes any more are dropped.
const live = new Set(all.map((question) => question.id))
for (const id of Object.keys(cache.answers)) if (!live.has(id)) delete cache.answers[id]
writeFileSync(reachPath, `${JSON.stringify({ ...cache, answers: Object.fromEntries(Object.entries(cache.answers).sort(([a], [b]) => a.localeCompare(b))) })}\n`)

// Each future with how far its events reached, and every country's fate.
const income = new Map(countryRows.filter((row) => row.table === 'income' && row.value !== null).map((row) => [row.iso3, row.value as number]))
const incomes = asked.map((iso3) => income.get(iso3)).filter((value): value is number => value !== undefined).sort((a, b) => a - b)
const median = incomes[Math.floor(incomes.length / 2)] ?? 0
const payers = new Set(asked.filter((iso3) => (income.get(iso3) ?? 0) >= median))
const allies = new Map(asked.map((iso3) => [iso3, new Set(catalogue.alliances.filter((alliance) => alliance.members.includes(iso3)).flatMap((alliance) => alliance.members))]))
const width = livingOrder.length
const odds = (iso3: string, access: Access, hit: DeepHit, outcome: string): number[] | null => {
  const answer = stored[deepCountryId(iso3, access)]
  const at = worldCases.findIndex((world) => world === outcome)
  const cases = worldCases.flatMap((world) => (['ruined', 'war', 'touched', 'spared'] as DeepHit[]).map((entry) => deepCaseId(world, entry)))
  const index = cases.indexOf(deepCaseId(worldCases[at], hit))
  if (answer === undefined || at < 0 || index < 0 || answer.value.length !== cases.length * width) return null
  return answer.value.slice(index * width, (index + 1) * width).map((share) => Number(share.toFixed(3)))
}
const ongoingPlaces = [...ongoing].flatMap((id) => {
  const item = byId.get(id)
  return item === undefined || (item.kind !== 'war' && item.kind !== 'collapse') ? [] : [{ id: id, places: item.places }]
})
// The things the pages show, in the order of /deep/catalogue.json: every thing modelled, and the technologies already in use.
const modelledIds = new Set(deep.items.map((entry) => entry.id))
const shownItems = catalogue.items.filter((item) => modelledIds.has(item.id) || (item.kind === 'technology' && (stored[deepId.today(item.id)]?.value[0] ?? 0) >= 0.5))
const shownIndex = new Map(shownItems.map((item, index) => [item.id, index]))
const outDir = join(root, 'public', 'deep', 'futures')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
const happenedIn = new Map<string, number>()
// Over all futures, for each country: how it was hit, its grade in 2100, and where the events that reached it started.
const overview = new Map(asked.map((iso3) => [iso3, { hits: { ruined: 0, war: 0, touched: 0, spared: 0 }, grades: livingOrder.map(() => 0), from: new Map<string, number>() }]))
for (const future of dealt) {
  for (const { event, question } of future.questions) {
    const answer = cache.answers[question.id]
    if (answer === undefined) continue
    const target = future.events[event]
    const options = question.options ?? []
    ;(question.cases ?? []).forEach((entry, at) => {
      const shares = answer.value.slice(at * options.length, (at + 1) * options.length)
      const best = shares.reduce((top, share, index) => (share > shares[top] ? index : top), 0)
      const hit = options[best]?.id
      if (hit === undefined || hit === 'spared') return
      target.reach.push({ iso3: entry.id, hit: hit as 'ruined' | 'war' | 'touched', share: Number(shares[best].toFixed(2)) })
    })
  }
  const { run, events } = future
  // A war or breakdown under way in 2025 is fought until the year it ends in this future.
  const under = ongoingPlaces.map((entry) => ({ places: entry.places, ends: events.find((event) => event.ends && event.id === entry.id)?.year ?? null }))
  const hits = hitsOf({ events: events, countries: asked, ongoing: under })
  const access = accessOf({ events: events, countries: asked, allies: allies, payers: payers })
  const countries = fatesOf({ outcome: run.future.outcome, hits: hits, access: access, odds: (iso3, reach, hit) => odds(iso3, reach, hit, run.future.outcome), grades: [...livingOrder] })
  for (const event of events) if (byId.has(event.id) && !event.ends) happenedIn.set(event.id, (happenedIn.get(event.id) ?? 0) + 1)
  for (const fate of countries) {
    const entry = overview.get(fate.iso3)
    if (entry === undefined) continue
    entry.hits[fate.hit]++
    entry.grades[livingOrder.indexOf(fate.grade)]++
  }
  // Each pair once per future: a country reached three times from China in one future counts one future.
  const pairs = new Set(events.flatMap((event) => event.reach.flatMap((reached) => event.places.filter((place) => place !== reached.iso3).map((place) => `${reached.iso3}>${place}`))))
  for (const pair of pairs) {
    const [reached, place] = pair.split('>')
    const entry = overview.get(reached)
    if (entry !== undefined) entry.from.set(place, (entry.from.get(place) ?? 0) + 1)
  }
  // Local news kept apart, one short row per event.
  const split = compactLocal({ events: events, isLocal: (id) => byId.get(id)?.kind === 'local', indexOf: (id) => shownIndex.get(id) ?? -1 })
  const file: DeepFutureFile = {
    number: future.number,
    siYear: run.future.siYear,
    outcome: run.future.outcome,
    worst: run.future.worst,
    root: run.future.root,
    events: split.events,
    local: split.local,
    countries: countries.map((fate) => ({ ...fate, by: fate.by.flatMap((index) => (split.renumber.has(index) ? [split.renumber.get(index) as number] : [])) })),
  }
  writeFileSync(join(outDir, `${future.number}.json`), JSON.stringify(file))
}

// What the pages show of each thing: its name, its Wikipedia lead, Jev's chances and how often it happened here.
const modelledById = new Map(deep.items.map((entry) => [entry.id, entry]))
const shown = shownItems.flatMap((item) => {
  const modelled = modelledById.get(item.id)
  const today = stored[deepId.today(item.id)]?.value[0] ?? null
  // Local news is kept lean here: its lines of Wikipedia are in its country's file.
  const local = item.kind === 'local'
  return [
    {
      id: item.id,
      kind: item.kind,
      name: item.name,
      group: item.group,
      article: local ? null : item.article,
      lead: local ? null : item.lead,
      places: item.places,
      figure: item.figure,
      today: today,
      ongoing: modelled?.ongoing ?? true,
      by2100: modelled === undefined ? null : { with: modelled.horizons.with.at(-1)?.chance ?? 0, without: modelled.horizons.without.at(-1)?.chance ?? 0 },
      happened: (happenedIn.get(item.id) ?? 0) / futureCount,
      proposedBy: item.proposedBy ?? (item.kind === 'local' && item.group === 'own' ? struggles.proposedBy : null),
      ...(item.tone === undefined ? {} : { tone: item.tone }),
    },
  ]
})
writeFileSync(join(root, 'public', 'deep', 'catalogue.json'), JSON.stringify({ date: catalogue.date, futures: futureCount, items: shown }))

// Each country's local news with the lines of Wikipedia Jev judged it on, fetched when the country is opened.
const countryDir = join(root, 'public', 'deep', 'countries')
rmSync(countryDir, { recursive: true, force: true })
mkdirSync(countryDir, { recursive: true })
for (const iso3 of asked) {
  const news: CountryNews[] = shown
    .filter((thing) => thing.kind === 'local' && thing.places[0] === iso3 && thing.by2100 !== null)
    .map((thing) => {
      const item = byId.get(thing.id) as CatalogueItem
      const family = (catalogue.locals ?? []).find((entry) => entry.iso3 === iso3 && entry.family === item.group)?.facts ?? []
      return {
        id: thing.id,
        name: thing.name,
        tone: item.tone ?? 'bad',
        own: item.group === 'own',
        with: Number((thing.by2100?.with ?? 0).toFixed(3)),
        without: Number((thing.by2100?.without ?? 0).toFixed(3)),
        happened: Number(thing.happened.toFixed(3)),
        quotes: [...item.facts, ...(item.group === 'own' ? [] : family)].map((quote) => ({ text: quote.text, article: quote.source.article, url: wikiUrl({ source: quote.source }), row: quote.header !== undefined })),
      }
    })
    .sort((a, b) => Number(b.own) - Number(a.own) || b.without - a.without)
  const file: CountryNewsFile = { iso3: iso3, proposedBy: struggles.proposedBy, news: news }
  writeFileSync(join(countryDir, `${iso3}.json`), JSON.stringify(file))
}
writeFileSync(
  join(root, 'public', 'deep', 'countries.json'),
  JSON.stringify({
    futures: futureCount,
    countries: [...overview.entries()].map(([iso3, entry]) => ({ iso3: iso3, hits: entry.hits, grades: entry.grades, from: [...entry.from.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([place, count]) => ({ iso3: place, count: count })) })),
  }),
)
console.log(`written ${futureCount} futures to public/deep/futures/ and ${shown.length} things to public/deep/catalogue.json`)
