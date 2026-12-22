import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import { GET } from '../src/pages/atlas/society/communities.json.ts'
import {
  availableTopics,
  catalogue,
  censusScope,
  tableFacts,
  topics,
  type CensusBook,
  type CensusSources,
  type CommunitiesIndex,
  type Topic,
} from '../src/model/society/communities.ts'
import { censusMatch, censusScale, censusHistory, censusUnit, censusValue } from '../src/model/society/censusRows.ts'

const returns = book<CensusBook>({ name: 'census' })
const index = catalogue({ book: returns })
const at = (id: string, topic: Topic, label: string) => censusMatch({ panel: index[id]?.[topic], label })

test('Map selection needs an exact label. A reported zero remains distinct from an absent category', () => {
  const panel = { dates: [2024], labels: ['Example', 'Other'], latest: { scope: 'Census', counts: [0, 20], base: 20 } }
  assert.equal(censusMatch({ panel, label: 'Example' }).count, 0)
  assert.equal(censusMatch({ panel, label: 'Example' }).share, 0)
  assert.equal(censusMatch({ panel, label: 'example' }).match, false)
  assert.equal(censusMatch({ panel, label: 'Example ' }).count, undefined)
  assert.equal(censusMatch({ panel, label: '' }).year, 2024)
  assert.equal(censusMatch({ label: 'Example' }).year, undefined)
  const query = new URLSearchParams('censusUnit=share')
  assert.equal(censusUnit({ query, label: '' }), 'year')
  assert.equal(censusUnit({ query, label: 'Example' }), 'share')
  query.set('censusUnit', 'invalid')
  assert.equal(censusUnit({ query, label: 'Example' }), 'count')
  for (const unit of ['count', 'share', 'year'] as const) {
    const scale = censusScale({ unit })
    assert.ok(scale.ticks.length >= 5)
    assert.ok(scale.ticks.every((t, i) => !i || scale.position(t.value) > scale.position(scale.ticks[i - 1].value)))
    assert.ok(scale.ticks.every((t) => t.label))
    assert.equal(censusValue({ unit }), '—')
  }
})

test('All mapped counts and share denominators reproduce the corresponding latest all-area, both-sex table', async () => {
  const { index: result } = (await GET().json()) as CommunitiesIndex
  let matches = 0,
    counts = 0,
    shares = 0,
    zeros = 0
  for (const topic of topics) {
    const { labels } = availableTopics({ id: 'FRA', query: new URLSearchParams({ topic }), index: result })
    matches += [...labels.values()].filter((n) => n > 1).length
    for (const [id, place] of Object.entries(result)) {
      const panel = place[topic]
      if (!panel) continue
      const reports = returns[id][topic]!
      const report = reports[0]
      const complete = report.groups['00']
      if (!panel.latest) {
        assert.ok(reports.length > 1 && reports[0].year === reports[1].year)
        continue
      }
      assert.equal(panel.latest.counts.length, panel.labels.length)
      assert.deepEqual(
        panel.labels,
        complete.rows.map((row) => row[0]),
      )
      assert.equal(panel.latest.scope, censusScope({ report, topic }))
      const total = complete.basis?.[1]
      const sum = complete.rows.reduce((s, row) => s + row[1], 0)
      for (const [label, count] of complete.rows) {
        const row = censusMatch({ panel, label })
        assert.equal(row.year, report.year)
        if (row.count != null) {
          counts++
          assert.equal(row.count, count)
          if (!row.count) zeros++
        } else assert.equal(row.caution, 'Households')
        if (row.share != null) {
          shares++
          assert.ok(total && total > 0 && Math.abs((100 * sum) / total - 100) <= 0.5)
          assert.equal(row.share, (100 * count) / total)
          assert.equal(row.base, total)
          assert.equal(row.caution, undefined)
        } else assert.ok(row.caution)
      }
    }
  }
  assert.deepEqual({ matches, counts, shares, zeros }, { matches: 713, counts: 7127, shares: 4989, zeros: 44 })
})

test('Multiple answers, disputed denominators, household totals and editions do not leak into share maps', () => {
  assert.equal(at('PHL', 'language', 'English').count, undefined)
  assert.equal(at('PHL', 'language', 'English').caution, 'Households')
  assert.equal(at('FJI', 'ethnicity', 'Chinese').caution, 'Several returns')
  assert.equal(at('FJI', 'ethnicity', 'Chinese').count, undefined)
  assert.equal(at('CAN', 'language', 'English').count, 27434615)
  assert.equal(at('CAN', 'language', 'English').share, undefined)
  assert.equal(at('CHE', 'language', 'German').caution, 'Multiple answers')
  assert.equal(at('CHE', 'language', 'German').scope, 'Main languages · Ages 15+')
  assert.equal(at('SGP', 'language', 'English').caution, 'Conflicting total')
  assert.equal(at('AUS', 'language', 'English').caution, 'No usable base')
  assert.equal(at('BLZ', 'language', 'English').caution, 'Multiple answers')
  for (const [id, topic, year] of [
    ['BLZ', 'language', 2022],
    ['POL', 'language', 2021],
    ['AUS', 'ethnicity', 2011],
    ['CAN', 'ethnicity', 2001],
    ['POL', 'ethnicity', 2021],
  ] as const) {
    const group = returns[id][topic]!.find((r) => r.year === year)!.groups['00']
    const fact = tableFacts({ group, id, topic, year })
    assert.equal(fact.denominator, undefined)
    assert.ok(fact.total)
    assert.match(fact.note, /Multiple responses/)
  }
})

test('A chronology keeps missing labels and parallel editions separate without interpolation', () => {
  const view = (id: string, topic: Topic, label: string) =>
    censusHistory({ id, topic, label, reports: returns[id][topic]! })
  const irish = view('IRL', 'religion', 'Muslim')
  assert.deepEqual(
    irish.map((r) => [r.report.year, r.count]),
    [
      [2022, 83272],
      [2011, 49204],
      [2006, 32539],
      [2002, 19147],
    ],
  )
  assert.equal(irish[0].share, (100 * 83272) / 5149139)
  assert.equal(at('IRL', 'religion', 'Islam').match, false)
  assert.equal(view('NZL', 'language', 'German').at(-1)?.caution, 'No exact row')
  const same = view('MYS', 'religion', 'No Religion').filter((row) => row.report.year === 2010)
  assert.deepEqual(
    same.map((r) => [r.count, r.base]),
    [
      [202763, 28334135],
      [197064, 27484596],
    ],
  )
  const historical = view('CAN', 'ethnicity', 'Chinese').find((r) => r.report.year === 2006)
  assert.equal(historical?.count, undefined)
  assert.equal(historical?.share, undefined)
})

test('Country archive links pin complete language and origin entries. No archive numbers enter census returns', async () => {
  const source = book<CensusSources>({ name: 'census-sources' })
  const { sources, index } = (await GET().json()) as CommunitiesIndex
  assert.deepEqual(sources, source)
  assert.equal(sources.version, book<{ version: string }>({ name: 'affiliation' }).version)
  assert.equal(Object.keys(sources.countries).length, profiles().length)
  const dated = { language: 0, ethnicity: 0 }
  for (const {
    params: { id },
  } of profiles()) {
    const entry = sources.countries[id]
    for (const topic of ['language', 'ethnicity'] as const) {
      assert.equal(entry[topic].length, id === 'PSE' ? 2 : 1)
      for (const link of entry[topic]) {
        assert.match(link.url, /^[a-z-]+\/[a-z0-9]+\.json#L\d+-L\d+$/)
        if (link.date) dated[topic]++
        assert.ok(link.question)
      }
    }
  }
  assert.deepEqual(dated, { language: 99, ethnicity: 168 })
  assert.equal(index.SWE?.ethnicity, undefined)
  assert.equal(sources.countries.SWE.ethnicity[0].question, 'Birthplace')
  assert.equal(sources.countries.DNK.ethnicity[0].question, 'Country of origin')
  assert.equal(sources.countries.DEU.ethnicity[0].question, 'Nationality')
  assert.equal(sources.countries.IRQ.ethnicity[0].date, '1987 est.')
  assert.deepEqual(
    sources.countries.PSE.language.map((entry) => entry.territory),
    ['West Bank', 'Gaza Strip'],
  )
})
