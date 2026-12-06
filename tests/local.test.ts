import test from 'node:test'
import assert from 'node:assert/strict'
import { forms, type Question, type Stored } from '../src/model/ask.ts'
import { topicSentences, type CatalogueFile, type CatalogueItem } from '../src/model/catalogue.ts'
import { chronicle, compactLocal } from '../src/model/chronicle.ts'
import { apartYears, deepModel, outgoingLinks, reproduceDeep, runDeep, scaleDeep } from '../src/model/deep.ts'
import { buildModel, causeIds, type Answers } from '../src/model/futures.ts'
import type { RootCause } from '../src/model/types.ts'
import { deepId, deepLinks, deepYears, expandLocal, localGroups, localLinkId, localSeriesId, spreadOptions } from '../src/data/deep/questions.ts'
import { apartPairs, appliesTo, fillLocal, localFamilies, needsSentences } from '../src/data/deep/local.ts'

/** Mock local news in two countries: two families in Nigeria, one in Cameroon, a war between them and Nigeria's state. */
const source = { article: 'Mock', revision: 1, date: '2026-12-01' }
const item = (id: string, kind: CatalogueItem['kind'], name: string, places: string[], group: string | null, tone?: 'good' | 'bad'): CatalogueItem => ({
  id: id,
  kind: kind,
  name: name,
  group: group,
  article: null,
  lead: null,
  facts: [],
  places: places,
  figure: null,
  ...(tone === undefined ? {} : { tone: tone }),
})
const catalogue: CatalogueFile = {
  date: '2026-12-01',
  items: [
    item('war:CMR-NGA', 'war', 'Cameroon and Nigeria', ['CMR', 'NGA'], null),
    item('collapse:NGA', 'collapse', 'Nigeria', ['NGA'], null),
    item('local:malaria:fall:NGA', 'local', 'Malaria deaths fall tenfold in Nigeria', ['NGA'], 'malaria', 'good'),
    item('local:malaria:rise:NGA', 'local', 'Malaria comes back in Nigeria', ['NGA'], 'malaria', 'bad'),
    item('local:debt:crisis:NGA', 'local', 'Debt crisis in Nigeria', ['NGA'], 'debt', 'bad'),
    item('local:malaria:fall:CMR', 'local', 'Malaria deaths fall tenfold in Cameroon', ['CMR'], 'malaria', 'good'),
  ],
  countries: [
    { iso3: 'NGA', neighbours: [{ iso3: 'CMR', km: 1975 }], exportTo: [], importFrom: [], alliances: [], research: null, warheads: null, facts: [] },
    { iso3: 'CMR', neighbours: [{ iso3: 'NGA', km: 1975 }], exportTo: [], importFrom: [], alliances: [], research: null, warheads: null, facts: [] },
  ],
  alliances: [],
  locals: [
    { iso3: 'NGA', family: 'malaria', facts: [{ source: source, text: 'Nigeria | 1,000 | 2023', header: 'Country | Deaths | Year' }] },
    { iso3: 'NGA', family: 'debt', facts: [{ source: source, text: 'Nigeria | 40% | 2024', header: 'Country | Debt | Year' }] },
    { iso3: 'CMR', family: 'malaria', facts: [{ source: source, text: 'Cameroon | 300 | 2023', header: 'Country | Deaths | Year' }] },
  ],
  problems: [],
}
const answer = (id: string, value: number[]): Stored => ({ id: id, value: value, forms: [{ name: 'plain', value: value }], spread: 0, facts: 1 })
const level = (two: number): number[] => [0.3, 0.7 - two - 0.01, two, 0.005, 0.003, 0.002]
const skeletonAnswers: Answers = {
  si: [
    { year: 2030, chance: 0.3 },
    { year: 2100, chance: 0.8 },
  ],
  levels: Object.fromEntries(causeIds.map((cause): [RootCause, Answers['levels'][RootCause]] => [cause, { with: level(0.03), without: level(0.04) }])) as Answers['levels'],
  events: { robots: { with: [{ year: 2100, chance: 0.5 }], without: [{ year: 2100, chance: 0.1 }] }, energy: { with: [{ year: 2100, chance: 0.4 }], without: [{ year: 2100, chance: 0.1 }] }, chips: { with: [{ year: 2050, chance: 0.1 }], without: [{ year: 2050, chance: 0.1 }] } },
  standards: {
    with: { calm: [0.05, 0.15, 0.3, 0.4, 0.1], level2: [0.1, 0.3, 0.3, 0.25, 0.05], level3: [0.3, 0.4, 0.2, 0.08, 0.02] },
    without: { calm: [0.05, 0.2, 0.4, 0.34, 0.01], level2: [0.1, 0.4, 0.3, 0.2, 0], level3: [0.4, 0.4, 0.15, 0.05, 0] },
  },
  links: [],
}

test('local news: asked by family and country, read back per event, simulated, and written apart', () => {
  // A topic article gives its sentences that match, word for word, prose only, within the limits.
  const article = [
    '== Economy ==',
    'Country | Debt | Year',
    'Nigeria | 40% | 2024',
    'The economy of Nigeria grew fast in the 2000s. Public debt rose to 40% of GDP by 2024, and the naira fell twice. Oil still pays most of the state.',
    'Short line about debt.',
    'Malaria killed many people in 2023 in the north of the country, and debt relief was discussed again in Abuja.',
  ].join('\n')
  assert.deepEqual(topicSentences({ text: article, pattern: /debt/i, limit: 5, length: 2000 }), ['Public debt rose to 40% of GDP by 2024, and the naira fell twice.', 'Malaria killed many people in 2023 in the north of the country, and debt relief was discussed again in Abuja.'])
  assert.equal(topicSentences({ text: article, pattern: /debt/i, limit: 1, length: 2000 }).length, 1)

  // An event is asked where the country's figure passes its threshold; statements get their country and date.
  const rows = [{ table: 'malaria', iso3: 'NGA', quote: '', value: 1000, text: null }]
  const event = { id: 'fall', tone: 'good' as const, title: 'Malaria deaths fall tenfold in {country}', yes: 'Malaria deaths in {country} fall below a tenth of their 2023 rate, {by}.', no: 'Malaria deaths in {country} never fall below a tenth of their 2023 rate {before}.', applies: [{ table: 'malaria', above: 10 }] }
  assert.equal(appliesTo({ event: event, iso3: 'NGA', rows: rows, sentences: null }), true)
  assert.equal(appliesTo({ event: event, iso3: 'NOR', rows: rows, sentences: null }), false, 'no malaria event where the table has no row')
  assert.equal(fillLocal({ text: event.no, country: 'Nigeria', year: 2050, by: 'by the end of 2050', before: 'before the end of 2050' }), 'Malaria deaths in Nigeria never fall below a tenth of their 2023 rate before the end of 2050.')
  const named = { ...event, applies: [{ table: 'malaria', above: 1000 }, { mentions: 'malaria' }] }
  assert.equal(needsSentences({ event: named }), true)
  assert.equal(appliesTo({ event: named, iso3: 'NOR', rows: rows, sentences: ['Norway has no tropical disease of note.'] }), false)
  assert.equal(appliesTo({ event: named, iso3: 'NOR', rows: rows, sentences: ['Malaria is endemic in the south.'] }), true, 'any rule is enough')
  assert.equal(fillLocal({ text: '{country} defaults between 2026 and the end of {year}.', country: 'Ghana', year: 2049, by: '', before: '' }), 'Ghana defaults between 2026 and the end of 2049.')

  // Cross effects: Nigeria's breakdown and the war change its local news; the war changes Cameroon's too.
  const links = deepLinks({ catalogue: catalogue, ongoing: new Set() })
  assert.ok(links.some((link) => link.from === 'collapse:NGA' && link.to === 'local:debt:crisis:NGA'))
  assert.ok(links.some((link) => link.from === 'war:CMR-NGA' && link.to === 'local:malaria:fall:CMR'))
  assert.ok(!links.some((link) => link.from === 'collapse:NGA' && link.to === 'local:malaria:fall:CMR'), "Nigeria's breakdown is not asked about Cameroon's malaria")
  const groups = localGroups({ catalogue: catalogue, links: links })
  assert.deepEqual(groups.families.map((group) => `${group.iso3} ${group.family} ${group.items.length}`).sort(), ['CMR malaria 1', 'NGA debt 1', 'NGA malaria 2'])
  assert.deepEqual(groups.triggers.map((group) => `${group.from.id} ${group.iso3} ${group.items.length}`).sort(), ['collapse:NGA NGA 3', 'war:CMR-NGA CMR 1', 'war:CMR-NGA NGA 3'])

  // A series is one request of every event by every date; the opposite form is read back as one minus it, per event.
  const series: Question = {
    id: localSeriesId('NGA', 'malaria', 'with'),
    kind: 'series',
    chains: [],
    assume: [],
    ask: '',
    series: ['fall', 'rise'].map((id) => ({ id: id, horizons: deepYears.map((year) => ({ yes: `${id} by ${year}`, no: `no ${id} before ${year}` })) })),
  }
  const asked = forms({ question: series, chains: [], extra: [], model: 'mock' })
  assert.deepEqual(Object.keys(asked[0].body.questions), ['s1_by_1', 's1_by_2', 's1_by_3', 's2_by_1', 's2_by_2', 's2_by_3'])
  const said = { s1_by_1: 0.9, s1_by_2: 0.6, s1_by_3: 0.2, s2_by_1: 0.95, s2_by_2: 0.9, s2_by_3: 0.85 }
  const read = asked[2].read(Object.fromEntries(Object.entries(said).map(([key, value]) => [key, { type: 'noul', noul: value }])))
  assert.deepEqual(
    read?.map((chance) => Number(chance.toFixed(6))),
    [0.1, 0.4, 0.8, 0.05, 0.1, 0.15],
  )

  // Jev's mock answers, by family and by trigger, read back per event.
  const stored: Record<string, Stored> = {
    [deepId.horizons('war:CMR-NGA', 'with')]: answer('', [0.05, 0.1, 0.2]),
    [deepId.horizons('war:CMR-NGA', 'without')]: answer('', [0.05, 0.1, 0.2]),
    [deepId.horizons('collapse:NGA', 'with')]: answer('', [0.05, 0.15, 0.3]),
    [deepId.horizons('collapse:NGA', 'without')]: answer('', [0.05, 0.15, 0.3]),
  }
  const chances: Record<string, number[]> = { 'local:malaria:fall:NGA': [0.1, 0.4, 0.8], 'local:malaria:rise:NGA': [0.05, 0.1, 0.2], 'local:debt:crisis:NGA': [0.15, 0.35, 0.6], 'local:malaria:fall:CMR': [0.2, 0.5, 0.85] }
  for (const group of groups.families)
    for (const regime of ['with', 'without'] as const) stored[localSeriesId(group.iso3, group.family, regime)] = answer('', group.items.flatMap((entry) => chances[entry.id]))
  for (const group of groups.triggers) {
    stored[localLinkId(group.from.id, group.iso3, 'yes')] = answer('', group.items.map((entry) => (entry.tone === 'bad' ? 0.9 : 0.3)))
    stored[localLinkId(group.from.id, group.iso3, 'no')] = answer('', group.items.map((entry) => chances[entry.id][2]))
  }
  const expanded = expandLocal({ stored: stored, catalogue: catalogue, links: links })
  assert.deepEqual(expanded[deepId.horizons('local:malaria:rise:NGA', 'with')]?.value, [0.05, 0.1, 0.2])
  assert.deepEqual(expanded[deepId.link('collapse:NGA', 'local:debt:crisis:NGA', 'yes')]?.value, [0.9])

  // The model: a breakdown makes a debt crisis likelier and malaria's fall less likely; scaled, it gives back Jev's chances.
  const unscaled = deepModel({
    inputs: { catalogue: catalogue, stored: expanded, population: new Map([['NGA', 2.3e8], ['CMR', 2.9e7]]), ids: deepId, years: deepYears, firstOptions: () => [], links: links, apart: [['local:malaria:fall:NGA', 'local:malaria:rise:NGA']] },
  })
  assert.equal(unscaled.items.length, catalogue.items.length)
  const multiplier = (from: string, to: string): number => unscaled.links.find((link) => unscaled.items[link.from].id === from && unscaled.items[link.to].id === to)?.multiplier ?? 1
  assert.ok(multiplier('collapse:NGA', 'local:debt:crisis:NGA') > 1)
  assert.ok(multiplier('collapse:NGA', 'local:malaria:fall:NGA') < 1)
  const skeleton = buildModel({ answers: skeletonAnswers, futures: 2000, rounds: 3 })
  const deep = scaleDeep({ skeleton: skeleton, deep: unscaled, futures: 3000, rounds: 4 })
  for (const row of reproduceDeep({ skeleton: skeleton, deep: deep, futures: 3000 })) assert.ok(Math.abs(row.simulated - row.answer) < 0.05, `${row.id} ${row.regime} ${row.year}: ${row.simulated.toFixed(3)} against ${row.answer}`)

  // Futures: local news is written apart, one short row each; what an event came after keeps pointing at the right event.
  const outgoing = outgoingLinks({ deep: deep })
  const isLocal = (id: string): boolean => id.startsWith('local:')
  const index = new Map(catalogue.items.map((entry, at) => [entry.id, at]))
  let told = 0
  let after = 0
  let both = 0
  for (let seed = 1; seed <= 300; seed++) {
    const events = chronicle({ run: runDeep({ skeleton: skeleton, deep: deep, outgoing: outgoing, seed: seed }), deep: deep, scenes: {}, spreadKeys: spreadOptions.map((option) => option.id) })
    const split = compactLocal({ events: events, isLocal: isLocal, indexOf: (id) => index.get(id) ?? -1 })
    // Malaria falling and coming back in Nigeria are opposite stories: never within five years of each other.
    const fall = events.find((event) => event.id === 'local:malaria:fall:NGA')
    const rise = events.find((event) => event.id === 'local:malaria:rise:NGA')
    if (fall !== undefined && rise !== undefined) {
      assert.ok(Math.abs(fall.year - rise.year) >= apartYears, `seed ${seed}: malaria falls in ${fall.year} and comes back in ${rise.year}`)
      both++
    }
    assert.equal(split.events.length + split.local.length, events.length)
    assert.ok(split.events.every((event) => !isLocal(event.id) || events.some((other) => other.after.some((at) => events[at] === undefined || events[at].id === event.id))))
    for (const [year, thing, ...from] of split.local) {
      assert.ok(year >= 2026 && year <= 2100 && isLocal(catalogue.items[thing].id))
      for (const at of from) {
        assert.ok(!isLocal(split.events[at].id), 'local news comes after a war or a breakdown')
        assert.ok(split.events[at].year <= year)
        after++
      }
      told++
    }
  }
  assert.ok(told > 300, `local news happens: ${told} in 300 futures`)
  assert.ok(after > 0, 'some local news comes after a breakdown or the war')
  assert.ok(both > 0, 'malaria falls and comes back in some futures, years apart')
})

test('opposite local events are events of their family, one good and one bad, and never break a state', () => {
  for (const family of localFamilies)
    for (const pair of family.apart ?? []) {
      const events = pair.map((id) => family.events.find((entry) => entry.id === id))
      for (const [at, event] of events.entries()) {
        assert.ok(event !== undefined, `${family.id}: no event ${pair[at]}`)
        assert.notEqual(event.breaks, true, `${family.id}: ${event.id} breaks a state, so keeping it apart would move the wars and breakdowns`)
      }
      assert.notEqual(events[0]?.tone, events[1]?.tone, `${family.id}: ${pair.join(' and ')} tell the same story`)
    }
  assert.deepEqual(apartPairs({ ids: ['local:malaria:tenfold:NGA', 'local:malaria:resurgence:NGA', 'local:malaria:tenfold:CMR', 'war:CMR-NGA'] }), [['local:malaria:tenfold:NGA', 'local:malaria:resurgence:NGA']])
})
