import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { forms, type Question, type RawAnswer, type Stored } from '../src/model/ask.ts'
import type { Chain } from '../src/model/chain.ts'
import { countryLines, firstSentences, readCountryTable, type CountryTableSpec } from '../src/model/countries.ts'
import { dressFuture, likeliest, todayScore, type CountryOdds, type Dressing } from '../src/model/dress.ts'
import type { Future } from '../src/model/futures.ts'
import { livingOrder } from '../src/data/living.ts'
import { askedCountries, countryCases, countryId, placeQuestions, sceneId, sceneOptions } from '../src/data/place-questions.ts'
import { countryCode } from '../src/data/places.ts'
import { causeIds } from '../src/model/futures.ts'

const iso3Of = (name: string): string | null => countryCode({ name: name })

/** A mock country list with a two-line header and signed figures, and a mock article with one section per country. */
const listArticle = [
  'Growth by country.',
  '== List ==',
  'Country | Growth | Density',
  '% a year | /km2',
  'Atlantis | 3.1 | 12',
  'Norway | -0.144 | 15',
  'Bangladesh | 6.06 | 1,362',
  '== See also ==',
  'Egypt | 9 | 9',
].join('\n')
const sectionArticle = [
  'Prevalence by country.',
  '== Africa ==',
  '=== General ===',
  'Most women in the Horn of Africa are cut. This is a general sentence that names no country at all here.',
  '=== Egypt ===',
  'Road sign, 2005',
  'As of 2018, 87% of women and girls aged 15 to 49 in Egypt had been cut. This is down from 91% in 2008. A third sentence follows.',
  '=== Norway ===',
  'Cutting is punishable as a criminal offense under Norwegian law, even abroad.',
].join('\n')
/** A mock infobox line, a list under headings, a table repeated under each letter, and a ranked table whose tied rows drop their rank. */
const lawArticle = [
  'Prevalence | ',
  'Ages 15–49 Egypt (87%)Atlantis (50%)United Republic of Tanzania (10%)Bangladesh (0.5%, 2019)',
  '== Countries that recognize it ==',
  '=== Africa ===',
  '- Egypt',
  '- Atlantis: an island',
  '=== Asia ===',
  '- Bangladesh (only in some districts)',
  '== Countries that do not recognize it ==',
  '- Norway: Banned since 1902. Punished by a fine.',
  '== A ==',
  'Country | Criminalised | Notes',
  'Atlantis | Yes | Long ago.',
  '== B ==',
  'Country | Criminalised | Notes',
  'Bangladesh | No[1] | The law excludes wives.',
  '== Water ==',
  'Rank | Country | Share | Year',
  '1 | Norway | 98.82% | 2022',
  'Egypt | 98.82% | 2022',
].join('\n')
const lawSource = { article: 'Laws', revision: 3, date: '2026-01-03' }
const cut: CountryTableSpec = { id: 'cut', source: lawSource, header: 'Ages 15–49', form: 'inline', context: 'Prevalence, Ages 15–49', label: 'Women cut', unit: '%' }
const recognised: CountryTableSpec = { id: 'recognised', source: lawSource, header: '', after: '== Countries that recognize it ==', form: 'list', context: 'Countries that recognize it', listed: 'recognised', label: 'It' }
const rape: CountryTableSpec = { id: 'rape', source: lawSource, header: 'Country | Criminalised | Notes', every: true, show: 1, label: 'Rape in marriage a crime' }
const water: CountryTableSpec = { id: 'water', source: lawSource, header: 'Rank | Country | Share | Year', value: 1, fromCountry: true, label: 'Water', unit: '%' }
const growth: CountryTableSpec = { id: 'growth', source: { article: 'Growth', revision: 1, date: '2026-01-01' }, header: 'Country | Growth | Density', subheader: '% a year | /km2', value: 1, label: 'Growth', unit: '%' }
const cutting: CountryTableSpec = { id: 'cutting', source: { article: 'Cutting', revision: 2, date: '2026-01-02' }, header: '', form: 'sections', label: 'Cutting' }

const odds = (shares: number[]): Record<string, number[]> =>
  Object.fromEntries(['abundance', 'better', 'stagnation', 'decline', 'collapse'].flatMap((world) => ['struck', 'spared'].map((hit) => [`${world}_${hit}`, shares])))
const country = ({ numeric, name, shares }: { numeric: string; name: string; shares: number[] }): CountryOdds => ({
  numeric: numeric,
  name: name,
  point: [0, 0],
  population: 1_000_000,
  happiness: null,
  happinessRank: null,
  figures: [],
  today: shares,
  odds: odds(shares),
})

test('from mock Wikipedia text and mock answers to a dressed future', () => {
  // Reading: the row under the two-line header, signed; nothing after the section ends; one paragraph per country section.
  const read = readCountryTable({ text: listArticle, spec: growth, iso3Of: iso3Of })
  assert.deepEqual(
    read.rows.map((row) => [row.iso3, row.value]),
    [
      ['NOR', -0.144],
      ['BGD', 6.06],
    ],
  )
  const sections = readCountryTable({ text: sectionArticle, spec: cutting, iso3Of: iso3Of })
  assert.deepEqual(
    sections.rows.map((row) => row.iso3),
    ['EGY', 'NOR'],
  )
  assert.ok(sections.rows[0].quote.startsWith('As of 2018, 87% of women'), 'the caption under the heading is skipped')
  assert.ok(sectionArticle.includes(sections.rows[0].quote), 'a section quote is word for word')
  assert.equal(firstSentences({ text: 'One short sentence. Two short sentences. Three.', length: 25 }), 'One short sentence. Two short sentences.')
  // A decimal point is not the end of a sentence: nothing between the start and the cut is ever dropped.
  const mali = 'It is prevalent in Mali. The WHO gives a prevalence of 85.2% for women aged 15–49 in 2006. In a 2007 report, 92% had been cut.'
  assert.equal(firstSentences({ text: mali, length: 30 }), 'It is prevalent in Mali. The WHO gives a prevalence of 85.2% for women aged 15–49 in 2006.')
  assert.equal(firstSentences({ text: 'No end here', length: 3 }), 'No end here')
  // An infobox line: each entry with its share, the names Wikipedia uses mapped to codes.
  const cutRows = readCountryTable({ text: lawArticle, spec: cut, iso3Of: iso3Of }).rows
  assert.deepEqual(
    cutRows.map((row) => [row.iso3, row.quote, row.value]),
    [
      ['EGY', 'Egypt (87%)', 87],
      ['TZA', 'United Republic of Tanzania (10%)', 10],
      ['BGD', 'Bangladesh (0.5%, 2019)', 0.5],
    ],
  )
  // A list runs to the next heading of its level, through its subheadings; the item is quoted, the card shows what the list means.
  const listRows = readCountryTable({ text: lawArticle, spec: recognised, iso3Of: iso3Of }).rows
  assert.deepEqual(
    listRows.map((row) => [row.iso3, row.quote, row.text]),
    [
      ['EGY', 'Egypt', 'recognised'],
      ['BGD', 'Bangladesh (only in some districts)', 'recognised'],
    ],
  )
  // A header repeated under each letter is read every time; a law cell's words are kept without the footnote mark.
  const rapeRows = readCountryTable({ text: lawArticle, spec: rape, iso3Of: iso3Of }).rows
  assert.deepEqual(
    rapeRows.map((row) => [row.iso3, row.text]),
    [['BGD', 'No']],
  )
  // Counted from the country's cell, a tied row without its rank gives the same figure.
  const waterRows = readCountryTable({ text: lawArticle, spec: water, iso3Of: iso3Of }).rows
  assert.deepEqual(
    waterRows.map((row) => [row.iso3, row.value]),
    [
      ['NOR', 98.82],
      ['EGY', 98.82],
    ],
  )
  for (const row of [...cutRows, ...listRows, ...rapeRows, ...waterRows]) assert.ok(lawArticle.includes(row.quote), 'every quote is word for word')
  const egypt = countryLines({ iso3: 'EGY', name: 'Egypt', rows: [...cutRows, ...listRows], specs: [cut, recognised], tables: [], chains: [], conflicts: [] })
  assert.deepEqual(egypt.facts, ['Wikipedia, "Laws" (2026-01-03), listed under [Prevalence, Ages 15–49]: Egypt (87%)', 'Wikipedia, "Laws" (2026-01-03), listed under [Countries that recognize it]: Egypt'])

  // Quoting: both header lines for a list, no header for a section.
  const lines = countryLines({ iso3: 'NOR', name: 'Norway', rows: [...read.rows, ...sections.rows], specs: [growth, cutting], tables: [], chains: [], conflicts: [] })
  assert.deepEqual(lines.facts, ['Wikipedia, "Growth" (2026-01-01), table row under [Country | Growth | Density / % a year | /km2]: Norway | -0.144 | 15', 'Wikipedia, "Cutting" (2026-01-02): Cutting is punishable as a criminal offense under Norwegian law, even abroad.'])

  // Asking: a grid is one request per form, a pick per case; every form reads back today first, in the options' order.
  const cases = countryCases({ name: 'Norway' })
  const question: Question = { id: 'country_NOR', kind: 'grid', chains: [], quotes: lines.facts, assume: [], ask: 'How does she live?', options: livingOrder.map((key) => ({ id: key, text: key })), cases: cases }
  const list = forms({ question: question, chains: [], extra: [], model: 'mock' })
  assert.deepEqual(
    list.map((form) => form.name),
    ['plain', 'facts reversed', 'options reversed'],
  )
  assert.equal(Object.keys(list[0].body.questions).length, 11)
  assert.ok(list[0].body.state.includes('Norway | -0.144 | 15'))
  const today: Record<string, number> = { great: 2, good: 2 }
  const later: Record<string, number> = { hard: 1 }
  const picks = cases.map((_, index) => (index === 0 ? today : later))
  const answers: Record<string, RawAnswer> = Object.fromEntries(cases.map((entry, index) => [entry.id, { type: 'choice', probabilities: picks[index] }]))
  for (const form of list) {
    const value = form.read(answers) ?? []
    assert.equal(value.length, 11 * 5)
    assert.deepEqual(value.slice(0, 5), [0.5, 0.5, 0, 0, 0])
    assert.deepEqual(value.slice(5, 10), [0, 0, 1, 0, 0])
  }

  // Dressing: places only for catastrophes, struck countries from level 2, Jev's floor never drawn, doom everywhere.
  const dressing: Dressing = {
    scenes: { war: { options: [{ name: 'A war in the north', places: ['578'] }], weights: [1] } },
    countries: [country({ numeric: '578', name: 'Norway', shares: [0.5, 0.5, 0, 0, 0] }), country({ numeric: '050', name: 'Bangladesh', shares: [0, 0.2, 0.3, 0.5, 0] })],
    grades: [...livingOrder],
    happinessCount: 0,
  }
  const future: Future = {
    seed: 42,
    events: [
      { year: 2030, kind: 'robots', level: 0 },
      { year: 2040, kind: 'war', level: 1 },
      { year: 2050, kind: 'war', level: 3 },
    ],
    siYear: null,
    worst: 3,
    worstCause: 'war',
    root: 'war',
    outcome: 'decline',
  }
  const dressed = dressFuture({ future: future, dressing: dressing })
  assert.deepEqual(dressFuture({ future: future, dressing: dressing }), dressed, 'the same number gives the same places')
  assert.equal(dressed.events[0].scene, null)
  assert.equal(dressed.events[2].scene?.name, 'A war in the north')
  const norway = dressed.fates.find((fate) => fate.numeric === '578')
  const bangladesh = dressed.fates.find((fate) => fate.numeric === '050')
  assert.equal(norway?.struck?.year, 2050)
  assert.equal(bangladesh?.struck, null)
  // A grade Jev gave under 3% is never drawn; the others are, about as often as Jev said.
  const tails: Dressing = { ...dressing, countries: [country({ numeric: '578', name: 'Norway', shares: [0.02, 0.5, 0.48, 0, 0] })] }
  const drawn = Array.from({ length: 2000 }, (_, index) => dressFuture({ future: { ...future, events: [], seed: index + 1 }, dressing: tails }).fates[0].grade)
  assert.ok(!drawn.includes('great'))
  assert.ok(Math.abs(drawn.filter((grade) => grade === 'good').length / drawn.length - 0.5 / 0.98) < 0.05)
  const doomed = dressFuture({ future: { ...future, outcome: 'doom' }, dressing: dressing })
  assert.ok(doomed.fates.every((fate) => fate.grade === 'unlivable'))
  assert.equal(todayScore({ today: [0, 0.2, 0.3, 0.5, 0] }), 2.3)
  assert.deepEqual(likeliest({ shares: [0, 0.2, 0.3, 0.5, 0], grades: [...livingOrder] }), { grade: 'harsh', share: 0.5 })
})

test('the real answers about places cover every question, in order', () => {
  const chainDir = join(import.meta.dirname, '..', 'src', 'data', 'chains')
  const chains = readdirSync(chainDir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)
  const file = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'src', 'data', 'answers', 'places.json'), 'utf8')) as { answers: Record<string, Stored>; failed: string[] }
  assert.deepEqual(file.failed, [])
  assert.equal(Object.keys(file.answers).length, placeQuestions({ chains: chains }).length)
  for (const cause of causeIds) {
    const answer = file.answers[sceneId(cause)]
    assert.equal(answer?.value.length, sceneOptions({ chains: chains, cause: cause }).length, cause)
  }
  const cases = countryCases({ name: 'X' }).length
  for (const { iso3 } of askedCountries) {
    const answer = file.answers[countryId(iso3)]
    assert.equal(answer?.value.length, cases * livingOrder.length, iso3)
    for (let index = 0; index < cases; index++) {
      const total = answer.value.slice(index * 5, index * 5 + 5).reduce((sum, share) => sum + share, 0)
      assert.ok(Math.abs(total - 1) < 0.01, `${iso3} case ${index}`)
    }
  }
})
