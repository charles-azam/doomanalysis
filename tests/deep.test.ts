import test from 'node:test'
import assert from 'node:assert/strict'
import { forms, risingChances, type Stored } from '../src/model/ask.ts'
import type { CatalogueFile, CatalogueItem, CountryTies } from '../src/model/catalogue.ts'
import { accessOf, chronicle, fatesOf, hitsOf, type ChronicleEvent } from '../src/model/chronicle.ts'
import { canBeOccasion, deepModel, outgoingLinks, reproduceDeep, runDeep, scaleDeep } from '../src/model/deep.ts'
import { buildModel, causeIds, type Answers } from '../src/model/futures.ts'
import type { RootCause } from '../src/model/types.ts'
import { accessLevels, deepCaseId, deepCountryId, deepId, deepLinks, deepQuestions, deepYears, firstOptions, hitLevels, spreadOptions } from '../src/data/deep/questions.ts'
import { reachQuestions, tiedCountries } from '../src/data/deep/reach.ts'
import { livingOrder } from '../src/data/living.ts'
import { worldCases } from '../src/data/place-questions.ts'

/** A mock catalogue: a few countries and their ties, and one thing of each kind. */
const source = { article: 'Mock', revision: 1, date: '2026-12-01' }
const quote = (text: string) => ({ source: source, text: text })
const ties = (iso3: string, neighbours: string[], warheads: number | null, research: number | null): CountryTies => ({ iso3: iso3, neighbours: neighbours.map((other, index) => ({ iso3: other, km: 1000 - index })), exportTo: [], importFrom: iso3 === 'DEU' || iso3 === 'FRA' ? ['CHN'] : [], alliances: [], research: research, warheads: warheads, facts: [quote(`${iso3} | ties`)] })
const item = (id: string, kind: CatalogueItem['kind'], name: string, places: string[]): CatalogueItem => ({ id: id, kind: kind, name: name, group: null, article: source, lead: `${name} is a mock thing for the test, written as one sentence.`, facts: [quote(`${name} | a row`)], places: places, figure: null })
const catalogue: CatalogueFile = {
  date: '2026-12-01',
  items: [
    item('technology:fusion', 'technology', 'Fusion power', []),
    item('technology:wheel', 'technology', 'Wheel', []),
    item('disease:malaria', 'disease', 'Malaria', []),
    item('war:chn-rus', 'war', 'China and Russia', ['CHN', 'RUS']),
    item('war:ind-pak', 'war', 'India and Pakistan', ['IND', 'PAK']),
    item('war:rus-ukr', 'war', 'Russia and Ukraine', ['RUS', 'UKR']),
    item('collapse:PAK', 'collapse', 'Pakistan', ['PAK']),
    item('collapse:UKR', 'collapse', 'Ukraine', ['UKR']),
    item('cut:CHN:gallium', 'cut', 'Gallium', ['CHN']),
    item('tipping:amazon', 'tipping', 'Amazon rainforest (dieback)', []),
  ],
  countries: [
    ties('CHN', ['RUS', 'IND', 'PAK', 'MNG', 'KAZ'], 600, 800),
    ties('RUS', ['CHN', 'UKR', 'KAZ', 'MNG'], 5500, 50),
    ties('UKR', ['RUS'], null, null),
    ties('IND', ['PAK', 'CHN'], 180, 60),
    ties('PAK', ['IND', 'CHN'], 170, null),
    ties('DEU', ['FRA'], null, 150),
    ties('FRA', ['DEU'], 290, 80),
    ties('KAZ', ['RUS', 'CHN'], null, null),
    ties('MNG', ['RUS', 'CHN'], null, null),
  ],
  alliances: [{ name: 'Mock pact', members: ['DEU', 'FRA'] }],
  problems: [],
}
const population = new Map([
  ['CHN', 1.41e9],
  ['RUS', 1.44e8],
  ['UKR', 3.8e7],
  ['IND', 1.43e9],
  ['PAK', 2.4e8],
  ['DEU', 8.4e7],
  ['FRA', 6.8e7],
  ['KAZ', 2e7],
  ['MNG', 3.4e6],
])

/** Jev's mock answers: the wheel and the war between Russia and Ukraine are already so; everything else has a chance. */
const answer = (id: string, value: number[]): Stored => ({ id: id, value: value, forms: [], spread: 0, facts: 1 })
const stored: Record<string, Stored> = {}
const today: Record<string, number> = { 'technology:fusion': 0.02, 'technology:wheel': 0.99, 'war:chn-rus': 0.01, 'war:ind-pak': 0.05, 'war:rus-ukr': 0.97, 'collapse:PAK': 0.1, 'collapse:UKR': 0.2 }
const by2100: Record<string, { with: number[]; without: number[] }> = {
  'technology:fusion': { with: [0.2, 0.7, 0.95], without: [0.05, 0.3, 0.6] },
  'disease:malaria': { with: [0.3, 0.8, 0.98], without: [0.1, 0.4, 0.7] },
  'war:chn-rus': { with: [0.05, 0.15, 0.35], without: [0.06, 0.18, 0.4] },
  'war:ind-pak': { with: [0.25, 0.5, 0.75], without: [0.3, 0.55, 0.8] },
  'war:rus-ukr': { with: [0.6, 0.8, 0.95], without: [0.5, 0.75, 0.9] },
  'collapse:PAK': { with: [0.05, 0.12, 0.3], without: [0.06, 0.15, 0.35] },
  'collapse:UKR': { with: [0.03, 0.06, 0.12], without: [0.03, 0.07, 0.15] },
  'cut:CHN:gallium': { with: [0.1, 0.2, 0.35], without: [0.1, 0.25, 0.4] },
  'tipping:amazon': { with: [0.05, 0.25, 0.6], without: [0.05, 0.3, 0.7] },
}

/** Mock answers of the skeleton, small enough to scale fast. */
const level = (two: number, three: number, four: number, five: number): number[] => [0.3, 0.7 - two - three - four - five, two, three, four, five]
const skeletonAnswers: Answers = {
  si: [
    { year: 2030, chance: 0.3 },
    { year: 2040, chance: 0.6 },
    { year: 2100, chance: 0.8 },
  ],
  levels: Object.fromEntries(causeIds.map((cause): [RootCause, Answers['levels'][RootCause]] => [cause, cause === 'war' ? { with: level(0.1, 0.06, 0.02, 0.01), without: level(0.12, 0.08, 0.03, 0.01) } : { with: level(0.05, 0.02, 0.01, 0.002), without: level(0.06, 0.02, 0.01, 0.002) }])) as Answers['levels'],
  events: {
    robots: { with: [{ year: 2050, chance: 0.3 }, { year: 2100, chance: 0.7 }], without: [{ year: 2050, chance: 0.01 }, { year: 2100, chance: 0.1 }] },
    energy: { with: [{ year: 2100, chance: 0.5 }], without: [{ year: 2100, chance: 0.15 }] },
    chips: { with: [{ year: 2050, chance: 0.2 }], without: [{ year: 2050, chance: 0.2 }] },
  },
  standards: {
    with: { calm: [0.02, 0.08, 0.2, 0.5, 0.2], level2: [0.05, 0.2, 0.3, 0.35, 0.1], level3: [0.3, 0.4, 0.2, 0.08, 0.02] },
    without: { calm: [0.03, 0.17, 0.4, 0.39, 0.01], level2: [0.1, 0.4, 0.3, 0.2, 0], level3: [0.4, 0.4, 0.15, 0.05, 0] },
  },
  links: [],
}

test('deep futures: questions in stages, a scaled model, futures with places, and every country’s fate', () => {
  // Stage one: what is already so today, and each country by case. Nothing else until today is answered.
  const first = deepQuestions({ catalogue: catalogue, chains: [], stored: {} })
  assert.deepEqual(first.filter((question) => question.id.startsWith('today_')).map((question) => question.id).sort(), Object.keys(today).map((id) => deepId.today(id)).sort())
  assert.equal(first.filter((question) => question.id.startsWith('by_')).length, 6, 'only the things with no "today" question are asked at once, in both worlds: malaria, gallium and the Amazon')
  const grid = first.find((question) => question.id.startsWith('country_'))
  assert.ok(grid !== undefined && grid.kind === 'grid' && grid.cases?.length === worldCases.length * hitLevels.length)
  for (const [id, value] of Object.entries(today)) stored[deepId.today(id)] = answer(deepId.today(id), [value])

  // Stage two: horizons for each thing (the wheel, already in use, is dropped), where a technology starts and how it spreads.
  const second = deepQuestions({ catalogue: catalogue, chains: [], stored: stored })
  assert.ok(!second.some((question) => question.id.includes('technology:wheel') && !question.id.startsWith('today_')))
  const ukraine = second.find((question) => question.id === deepId.horizons('war:rus-ukr', 'with'))
  assert.match(ukraine?.horizons?.[0].yes ?? '', /^The war between Russia and Ukraine ends by the end of 2035/, 'a war already fought is asked when it ends')
  const options = firstOptions({ item: catalogue.items[0], ties: catalogue.countries })
  assert.equal(options[0], 'CHN', 'the largest research spender first')
  const spreadQuestion = second.find((question) => question.id === deepId.spread('technology:fusion'))
  assert.deepEqual(spreadQuestion?.options?.map((option) => option.id), spreadOptions.map((option) => option.id))

  // Horizons are asked as three statements a form; a form that says the opposite is read back as one minus it.
  const horizonForms = forms({ question: ukraine ?? second[0], chains: [], extra: [], model: 'mock' })
  assert.equal(horizonForms.length, 3)
  assert.deepEqual(horizonForms[2].read({ by_1: { type: 'noul', noul: 0.9 }, by_2: { type: 'noul', noul: 0.95 }, by_3: { type: 'noul', noul: 0.5 } })?.map((chance) => Number(chance.toFixed(6))), [0.075, 0.075, 0.5], 'chances that fall are pooled')
  assert.deepEqual(risingChances({ chances: [0.3, 0.2, 0.6] }), [0.25, 0.25, 0.6])

  for (const [id, chances] of Object.entries(by2100)) for (const regime of ['with', 'without'] as const) stored[deepId.horizons(id, regime)] = answer(deepId.horizons(id, regime), chances[regime])
  stored[deepId.first('technology:fusion')] = answer(deepId.first('technology:fusion'), options.map((_, index) => (index === 0 ? 0.6 : 0.4 / options.length)).concat([0]))
  stored[deepId.spread('technology:fusion')] = answer(deepId.spread('technology:fusion'), [0, 1, 0, 0])

  // Stage three: cross effects, chosen by rule. A war already fought is no trigger; a new war can break either side.
  const ongoing = new Set(['war:rus-ukr'])
  const links = deepLinks({ catalogue: catalogue, ongoing: ongoing })
  assert.ok(links.some((link) => link.from === 'war:ind-pak' && link.to === 'collapse:PAK'))
  assert.ok(links.some((link) => link.from === 'war:chn-rus' && link.to === 'cut:CHN:gallium'), 'a war stops what a side sells')
  assert.ok(links.some((link) => link.from === 'collapse:PAK' && link.to === 'war:ind-pak'))
  assert.ok(!links.some((link) => link.from === 'war:rus-ukr' || link.to === 'war:rus-ukr'))
  const third = deepQuestions({ catalogue: catalogue, chains: [], stored: stored })
  assert.equal(third.filter((question) => question.id.startsWith('link_')).length, links.length * 2)
  for (const link of links) {
    stored[deepId.link(link.from, link.to, 'yes')] = answer('', [link.to === 'collapse:PAK' ? 0.8 : 0.5])
    stored[deepId.link(link.from, link.to, 'no')] = answer('', [link.to === 'collapse:PAK' ? 0.3 : 0.4])
  }
  for (const iso3 of population.keys())
    for (const access of accessLevels)
      stored[deepCountryId(iso3, access)] = answer(
        '',
        worldCases.flatMap((world) => hitLevels.flatMap((hit) => livingOrder.map((_, grade) => (grade === (hit === 'ruined' ? 4 : hit === 'war' ? 3 : world === 'abundance' && access === 'early' ? 0 : 2) ? 0.6 : 0.1)))),
      )

  // The model: the wheel is left out, the war in Ukraine is something that ends, and each cross effect has a multiplier.
  const unscaled = deepModel({
    inputs: { catalogue: catalogue, stored: stored, population: population, ids: deepId, years: deepYears, firstOptions: () => [...options, null], links: links, apart: [] },
  })
  assert.equal(unscaled.items.length, catalogue.items.length - 1)
  assert.equal(unscaled.items.find((entry) => entry.id === 'war:rus-ukr')?.ongoing, true)
  const pakistan = unscaled.links.find((link) => unscaled.items[link.to].id === 'collapse:PAK' && unscaled.items[link.from].id === 'war:ind-pak')
  assert.ok(pakistan !== undefined && Math.abs(pakistan.multiplier - Math.log(0.2) / Math.log(0.7)) < 1e-9)

  // Only a war between two nuclear powers can kill 10% of humanity; a war of 1% needs that many people on its sides.
  const humanity = unscaled.humanity
  const war = (id: string) => unscaled.items.find((entry) => entry.id === id) ?? unscaled.items[0]
  assert.equal(canBeOccasion({ item: war('war:chn-rus'), cause: 'war', level: 3, humanity: humanity }), true)
  assert.equal(canBeOccasion({ item: war('war:rus-ukr'), cause: 'war', level: 3, humanity: humanity }), false)
  assert.equal(canBeOccasion({ item: war('war:rus-ukr'), cause: 'war', level: 2, humanity: humanity }), true)
  assert.equal(canBeOccasion({ item: war('collapse:UKR'), cause: 'civil', level: 3, humanity: humanity }), false, 'a tenth of this mock humanity is 340 million')

  // Scaled, the simulated futures give back Jev's chances.
  const skeleton = buildModel({ answers: skeletonAnswers, futures: 3000, rounds: 4 })
  const deep = scaleDeep({ skeleton: skeleton, deep: unscaled, futures: 4000, rounds: 4 })
  const reproduced = reproduceDeep({ skeleton: skeleton, deep: deep, futures: 4000 })
  for (const row of reproduced) assert.ok(Math.abs(row.simulated - row.answer) < 0.04, `${row.id} ${row.regime} ${row.year}: ${row.simulated.toFixed(3)} against ${row.answer}`)

  // Futures: a catastrophe of war at level 3 or more happens through a war between two nuclear powers; a technology gets its first country.
  const outgoing = outgoingLinks({ deep: deep })
  let catastrophes = 0
  for (let seed = 1; seed <= 300; seed++) {
    const run = runDeep({ skeleton: skeleton, deep: deep, outgoing: outgoing, seed: seed })
    assert.deepEqual(runDeep({ skeleton: skeleton, deep: deep, outgoing: outgoing, seed: seed }).events, run.events, 'a future is the same every time')
    const events = chronicle({ run: run, deep: deep, scenes: {}, spreadKeys: spreadOptions.map((option) => option.id) })
    for (const event of events) {
      if (event.id === 'war' && event.level >= 3) {
        catastrophes++
        assert.ok(event.occasion === 'war:chn-rus' || event.occasion === 'war:ind-pak', `future ${seed}: ${event.occasion}`)
        assert.ok(event.places.length === 2)
        // The war it grows out of is told before it, never after.
        const war = events.findIndex((earlier) => earlier.id === event.occasion && !earlier.ends)
        if (war >= 0) assert.ok(war < events.indexOf(event), `future ${seed}: the war comes after its catastrophe`)
      }
      if (event.id === 'technology:fusion') assert.equal(event.spread, 'sold')
    }
  }
  assert.ok(catastrophes > 0)

  // Fates: a party to a war fights; a country Jev says suffers is touched; a war fought in 2025 counts until it ends.
  const events: ChronicleEvent[] = [
    { year: 2040, id: 'technology:fusion', level: 0, ends: false, places: ['FRA'], first: 'FRA', spread: 'allies', scene: null, occasion: null, after: [], chance: 0.9, reach: [] },
    { year: 2050, id: 'war:ind-pak', level: 0, ends: false, places: ['IND', 'PAK'], first: null, spread: null, scene: null, occasion: null, after: [], chance: 0.6, reach: [{ iso3: 'CHN', hit: 'touched', share: 0.6 }] },
    { year: 2060, id: 'war', level: 3, ends: false, places: ['IND', 'PAK'], first: null, spread: null, scene: null, occasion: 'war:ind-pak', after: [1], chance: null, reach: [{ iso3: 'KAZ', hit: 'touched', share: 0.5 }] },
  ]
  const countries = [...population.keys()]
  const hits = hitsOf({ events: events, countries: countries, ongoing: [{ places: ['RUS', 'UKR'], ends: 2030 }] })
  assert.equal(hits.get('IND')?.hit, 'ruined')
  assert.deepEqual(hits.get('IND')?.by, [2, 1])
  assert.equal(hits.get('RUS')?.hit, 'war')
  assert.equal(hits.get('CHN')?.hit, 'touched')
  assert.equal(hits.get('DEU')?.hit, 'spared')
  const access = accessOf({ events: events, countries: countries, allies: new Map([['FRA', new Set(['FRA', 'DEU'])]]), payers: new Set(['FRA', 'DEU']) })
  assert.equal(access.get('DEU'), 'early', 'kept with its allies: Germany is one')
  assert.equal(access.get('CHN'), 'late')
  const odds = (iso3: string, reach: 'early' | 'late', hit: (typeof hitLevels)[number]): number[] => {
    const value = stored[deepCountryId(iso3, reach)].value
    const at = worldCases.flatMap((world) => hitLevels.map((entry) => deepCaseId(world, entry))).indexOf(deepCaseId('abundance', hit))
    return value.slice(at * livingOrder.length, (at + 1) * livingOrder.length)
  }
  const fates = fatesOf({ outcome: 'abundance', hits: hits, access: access, odds: odds, grades: [...livingOrder] })
  assert.equal(fates.find((fate) => fate.iso3 === 'DEU')?.grade, 'great', 'spared, early, in abundance')
  assert.equal(fates.find((fate) => fate.iso3 === 'IND')?.grade, 'unlivable', 'struck among the hardest')
  assert.equal(fates.find((fate) => fate.iso3 === 'CHN')?.grade, 'hard', 'touched: the likeliest grade, never a draw')
  assert.ok(fatesOf({ outcome: 'doom', hits: hits, access: access, odds: odds, grades: [...livingOrder] }).every((fate) => fate.grade === 'unlivable'))

  // Reach: the countries tied to a war's sides, asked in requests of at most twenty, with the history so far.
  const tied = tiedCountries({ catalogue: catalogue, places: ['CHN', 'RUS'], limit: 40 }).filter((iso3) => population.has(iso3))
  assert.deepEqual(tied.slice(0, 3), ['IND', 'UKR', 'PAK'], 'neighbours of either side first, longest border first')
  assert.ok(tiedCountries({ catalogue: catalogue, places: ['CHN'], limit: 40 }).includes('DEU'), 'a country whose leading import source is China')
  const requests = reachQuestions({
    id: 'reach_1_4',
    told: { type: 'item', item: catalogue.items[3], year: 2045, ends: false, first: null, spread: null },
    history: [{ type: 'step', step: 'si', year: 2033 }],
    countries: Array.from({ length: 25 }, (_, index) => (index % 2 === 0 ? 'DEU' : 'FRA')),
    catalogue: catalogue,
  })
  assert.equal(requests.length, 2)
  assert.equal(requests[0].cases?.length, 20)
  assert.deepEqual(requests[0].options?.map((option) => option.id), ['war', 'touched', 'spared'])
  assert.match(requests[0].assume[0], /^In 2033, superintelligence exists/)
  assert.match(requests[0].assume[1], /^In 2045, China and Russia go to war with each other/)
})
