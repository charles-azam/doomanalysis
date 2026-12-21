import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import {
  affiliation,
  citizens,
  languagesByAge,
  parents,
  regularUse,
  residents,
} from '../src/data/atlas/society/community-studies.ts'
import {
  availableTopics,
  catalogue,
  contactScale,
  countLabel,
  latestScale,
  reportFor,
  reportLabel,
  surveyFile,
  tableFacts,
  topics,
  type CensusBook,
  type CensusGroup,
  type CommunitiesIndex,
  type Eurobarometer,
} from '../src/model/society/communities.ts'
import { GET as national, getStaticPaths } from '../src/pages/atlas/society/census/[id].json.ts'
import { GET as overview } from '../src/pages/atlas/society/communities.json.ts'

const returns = book<CensusBook>({ name: 'census' })
const surveys = book<Eurobarometer>({ name: 'eurobarometer' })
const index = catalogue({ book: returns })

test('a count survives a missing or zero denominator, without invented shares', () => {
  const group: CensusGroup = { basis: null, rows: [['Example', 7, 2021, []]], notes: [] }
  const inspect = (group: CensusGroup) => tableFacts({ group, id: 'AAA', topic: 'religion', year: 2021 })
  assert.equal(inspect(group).sum, 7)
  assert.equal(inspect(group).coverage, undefined)
  assert.equal(inspect({ ...group, basis: ['Total', 0, 2021, []] }).coverage, undefined)
  assert.equal(inspect({ ...group, basis: ['Total', 10, 2021, []] }).coverage, 70)
  assert.match(inspect({ ...group, basis: ['Total', 5, 2021, []] }).note, /overlap/)
  assert.equal(countLabel(0), '0')
  assert.equal(countLabel(null), '—')
  assert.equal(countLabel(7187715.00000001), '7,187,715')
  assert.equal(countLabel(292.77), '≈293')
})

test('atlas navigation never fills a missing census with a neighbour or another source', async () => {
  const result = (await overview().json()) as CommunitiesIndex
  assert.equal(getStaticPaths().length, profiles().length)
  assert.equal(Object.keys(result.index).length, 149)
  assert.deepEqual(
    topics.map((t) => Object.values(index).filter((record) => record[t]).length),
    [111, 88, 108],
  )
  assert.deepEqual(await national({ params: { id: 'LBN' } }).json(), {})
  assert.equal(result.index.FRA, undefined)
  assert.equal(result.surveys.FRA.samples[535], 1006)
  assert.equal(result.index.CHE.language?.dates[0], 2020)
  assert.equal(result.index.CHE.language?.labels.includes('German'), true)
  assert.equal(result.index.CHE.ethnicity, undefined)
  assert.equal(latestScale().ticks[0].label, '1995')
  assert.equal(latestScale().ticks.at(-1)?.label, '2024')
})

test('all national records preserve source years, totals, separate subgroup slices and footnotes', () => {
  let records = 0,
    groups = 0,
    missing = 0,
    zeros = 0,
    cells = 0
  for (const [id, place] of Object.entries(returns)) {
    assert.ok(profiles().some((row) => row.params.id === id))
    for (const topic of topics) {
      const reports = place[topic] ?? []
      assert.equal(new Set(reports.map((r) => r.code)).size, reports.length)
      for (const report of reports) {
        records++
        assert.ok(report.year >= 1995 && report.year <= 2024)
        assert.ok(report.groups['00'])
        for (const [key, group] of Object.entries(report.groups)) {
          groups++
          assert.match(key, /^[0-2]{2}$/)
          if (!group.basis) missing++
          if (group.basis?.[1] === 0) zeros++
          for (const n of group.notes) assert.ok(report.notes[n])
          for (const row of [group.basis, ...group.rows]) {
            if (!row) continue
            cells++
            assert.ok(row[0] && Number.isFinite(row[1]) && row[1] >= 0)
            if (group.basis) assert.ok(row[1] <= group.basis[1])
            assert.ok(report.editions.includes(row[2]))
            for (const n of row[3]) assert.ok(report.notes[n])
          }
        }
      }
    }
  }
  assert.deepEqual(
    { records, groups, missing, zeros, cells },
    { records: 663, groups: 4352, missing: 143, zeros: 15, cells: 132805 },
  )
})

test('the same year can describe different populations and editions', () => {
  for (const reports of [returns.FJI.ethnicity!, returns.MYS.religion!]) {
    const same = reports.filter((r) => r.year === (reports === returns.FJI.ethnicity ? 2007 : 2010))
    assert.equal(same.length, 2)
    assert.notEqual(reportLabel({ report: same[0], reports }), reportLabel({ report: same[1], reports }))
    const query = new URLSearchParams({ year: String(same[1].year), edition: same[1].code })
    assert.equal(reportFor({ reports, query })?.report.code, same[1].code)
  }
  assert.equal(returns.MYS.religion![1].groups['00'].basis?.[1], 28334135)
  assert.equal(returns.MYS.religion![2].groups['00'].basis?.[1], 27484596)
})

test('households, disputed totals and multiple responses are explicit', () => {
  const lang = (id: string) =>
    tableFacts({ group: returns[id].language![0].groups['00'], id, year: 2020, topic: 'language' })
  assert.equal(lang('PHL').household, true)
  assert.equal(lang('PHL').total, 26388654)
  assert.equal(lang('SGP').denominator, undefined)
  assert.equal(lang('SGP').total, 1874914)
  assert.match(lang('CHE').note, /overlap/)
  assert.equal(Math.round(lang('CHE').coverage!), 130)
  assert.match(returns.CHE.language![0].notes[118], /three main languages/)
  assert.equal(returns.AUS.religion![0].groups['00'].basis, null)
  assert.equal(returns.USA.ethnicity![0].groups['00'].basis?.[1], 331449281)
})

test('national filters restore the exact slice or a documented available fallback', () => {
  const query = new URLSearchParams('topic=language&label=German&area=urban&sex=female&year=2020')
  const state = availableTopics({ index, id: 'CHE', query })
  assert.equal(state.topic, 'language')
  assert.equal(state.label, 'German')
  assert.equal(reportFor({ reports: returns.CHE.language!, query })?.slice, '12')
  assert.equal(reportFor({ reports: returns.USA.language!, query })?.slice, '00')
  assert.equal(reportFor({ reports: [], query }), undefined)
  const bad = availableTopics({ index, id: 'CHN', query: new URLSearchParams('topic=invalid&label=nonsense') })
  assert.equal(bad.topic, 'ethnicity')
  assert.equal(bad.label, '')
  assert.equal(
    state.labels.get('German'),
    Object.values(index).filter((p) => p.language?.labels.includes('German')).length,
  )
})

test('EU response tables preserve the published weighted EU result and distinct spring and autumn samples', () => {
  const all = Object.entries(surveys).filter(([id]) => id !== 'EU')
  assert.equal(all.length, 27)
  for (const survey of [535, 540] as const)
    assert.equal(
      all.reduce((n, [, row]) => n + row.samples[survey], 0),
      surveys.EU.samples[survey],
    )
  assert.deepEqual(surveys.EU.samples, { 535: 26404, 540: 26523 })
  assert.equal(surveys.EU.answers.belief[0].percent, 70)
  assert.equal(surveys.FRA.answers.origin[0].percent, 80)
  assert.equal(surveys.FRA.answers.origin[0].change, 6)
  assert.equal(surveys.FRA.answers.belief[0].percent, 84)
  assert.equal(surveys.FRA.answers.belief[0].change, -1)
  assert.equal(surveys.FRA.answers.language.find((row) => row.label === 'French')?.percent, 89)
  assert.equal(surveys.FRA.answers.religion.find((row) => row.label === 'Catholic')?.percent, 40)
  assert.match(surveyFile(surveys.FRA.answers.religion[0]), /88635#page=173/)
  assert.match(surveyFile(surveys.FRA.answers.language[0]), /92141#page=26/)
  for (const [, row] of all) {
    for (const theme of ['belief', 'origin'] as const) {
      assert.equal(row.answers[theme].length, 3)
      const yes = row.answers[theme][0]
      assert.ok(Math.abs(yes.change!) <= 25)
      assert.ok(Math.abs(row.answers[theme].reduce((n, r) => n + r.percent, 0) - 100) <= 1)
    }
    assert.equal(row.answers.language.length, 48)
    assert.equal(row.answers.religion.length, 16)
    assert.equal(row.answers.ethnicity.length, 6)
  }
  assert.equal(contactScale({ change: true }).position(0), 0.5)
  assert.notEqual(contactScale({ change: false }).shade(), contactScale({ change: false }).shade(0))
})

test('case studies preserve the source tables, rounding and missing cells', () => {
  assert.equal(affiliation[0][2], null)
  assert.equal(affiliation[3][2], 20)
  assert.deepEqual(parents.at(-1), ['Mixed', 57, 28, 12, 3, 0, 0, 0])
  assert.deepEqual(regularUse[4], ['English', 43.5, 45.1, 40.9, 33.6])
  for (const [, ...cells] of [...languagesByAge, ...parents])
    assert.ok(Math.abs(cells.reduce<number>((n, v) => n + (v ?? 0), 0) - 100) < 1.1)
  assert.deepEqual(residents[0], ['Muslim', 67.8])
  assert.deepEqual(citizens[0], ['Muslim, including Druze', 69.3])
})
