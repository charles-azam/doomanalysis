import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../src/pages/atlas/relations/values.json.ts'
import {
  answer,
  civicScale,
  groupKeys,
  isValues,
  questionAt,
  sampleFor,
  studyAt,
  values,
  valueGroup,
  valueKeys,
  type ValuesBook,
} from '../src/model/relations/values.ts'
import { indicators } from '../src/model/relations/politics.ts'

const book: ValuesBook = await GET().json()
const all = Object.values(book.places).flat()
const sample = (id: string) => sampleFor({ book, id, study: 'latest' })

test('each civic question uses one range across all survey years and study filters', () => {
  for (const key of valueKeys) {
    const scale = civicScale({ book, key })
    assert.equal(scale.unit, '% of weighted responses')
    assert.equal(scale.ticks[0].value, 0)
    for (const sample of all) {
      const share = answer({ sample, key })?.value
      if (share != null) assert.ok(share <= scale.ticks.at(-1)!.value)
    }
  }
  const parties = civicScale({ book, key: 'parties' })
  const sweden = sampleFor({ book, id: 'SWE', study: 'EVS' })
  assert.equal(sweden, sample('SWE'))
  assert.equal(answer({ sample: sweden, key: 'parties' })?.value, 31.5)
  assert.equal(parties.position(31.5), 0.315)
  assert.equal(civicScale({ book, key: 'members' }).ticks.at(-1)?.value, 60)
})

test('Weighted responses keep nonresponse in the denominator and sum the marked categories with decimal precision', () => {
  const ex = sample('LBN')!
  const measured = answer({ sample: ex, key: 'religion' })
  assert.equal(measured?.value, 46.5)
  assert.deepEqual(
    measured?.rows.filter((x) => x.counts).map((x) => x.value),
    [4.6, 41.9],
  )
  assert.equal(measured?.rows[4].value, 0.8)
  assert.equal(answer({ sample: ex, key: 'people' })?.value, 9.9)
  assert.equal(answer({ sample: ex, key: 'members' })?.value, 9.6)
  assert.equal(answer({ sample: ex, key: 'parties' })?.value, 13)
  assert.equal(answer({ sample: ex, key: 'protest' })?.value, 10.1)
  assert.equal(answer({ sample: ex, key: 'strangers' })?.value, 22.6)
  const missing = answer({ sample: ex, key: 'parties' })?.rows.at(-1)
  assert.equal(missing?.value, null)
  assert.equal(answer({ sample: sample('EGY'), key: 'police' }), undefined)
  assert.equal(answer({ sample: sample('TUR'), key: 'military' }), undefined)
  assert.equal(answer({ sample: sample('CHE'), key: 'people' })?.value, 58.5)
  assert.equal(answer({ sample: sample('FRA'), key: 'people' })?.value, 26.3)
  assert.equal(answer({ sample: sample('DNK'), key: 'people' })?.value, 73.9)
  assert.equal(answer({ sample: sample('NOR'), key: 'people' })?.value, 72.1)
  assert.equal(answer({ sample: sample('FRA'), key: 'religion' })?.value, 62.5)
  assert.equal(answer({ sample: sample('CHE'), key: 'religion' })?.value, 73.1)
})

test('Separate survey teams and geographic coverage are never combined into a country estimate', () => {
  assert.equal(sample('GBR'), undefined)
  assert.equal(sample('GBN')?.total, 2609)
  assert.equal(sample('NIR')?.total, 447)
  assert.equal(sample('LBN')?.total, 1200)
  assert.equal(sample('LBN')?.end, '2018-06-18')
  assert.equal(sample('CHE')?.start, '2017-09-11')
  assert.equal(sample('FRA')?.end, '2018-08-16')
  assert.equal(sample('IND')?.end, '2023-07-02')
  assert.equal(sample('SVK')?.end, '2022-02-22')
  assert.equal(sample('SGP')?.end, '2020-03-15')
  assert.equal(sample('DEU')?.end, '2018-11-28')
  assert.equal(sampleFor({ book, id: 'LBN', study: 'EVS' }), undefined)
  assert.equal(sampleFor({ book, id: 'FRA', study: 'WVS' }), undefined)
  assert.equal(sampleFor({ book, id: 'NLD', study: 'EVS' })?.total, 2409)
  assert.equal(sample('NLD')?.total, 2145)
  assert.equal(answer({ sample: sample('DEU'), key: 'people' })?.value, 39.5)
  assert.equal(answer({ sample: sampleFor({ book, id: 'DEU', study: 'WVS' }), key: 'people' })?.value, 44.6)
})
test('Every reported percentage reconciles to the weighted base and links to the table and wording', () => {
  assert.equal(all.length, 102)
  assert.equal(all.filter((r) => r.source === 'WVS').length, 66)
  assert.equal(Object.keys(book.places).length, 92)
  assert.equal(
    all.reduce((s, r) => s + r.total, 0),
    156941,
  )
  assert.equal(new Set(all.map((r) => r.place + r.source)).size, all.length)
  assert.deepEqual([...valueKeys].sort(), groupKeys.flatMap((k) => valueGroup(k)).sort())
  assert.equal(valueKeys.length, 29)
  assert.ok(indicators.every((k) => !isValues(k)))
  assert.equal(isValues('toString'), false)
  let count = 0
  for (const sample of all) {
    assert.ok(sample.start <= sample.end && sample.page >= 9 && sample.page <= 11)
    assert.ok(book.places[sample.place][0].end >= sample.end)
    for (const key of valueKeys) {
      const row = answer({ sample, key })
      const page = studyAt({ sample, key })
      if (!row) {
        assert.equal(page, undefined)
        continue
      }
      ++count
      assert.ok(row.value >= 0 && row.value <= 100)
      assert.ok(row.rows.every((a) => a.value === null || (a.value >= 0 && a.value <= 100)))
      assert.ok(Math.abs(100 - row.rows.reduce((total, x) => total + (x.value ?? 0), 0)) <= 0.201)
      assert.match(page!, /69549.*#page=[1-3]\d{2}$/)
      assert.match(questionAt({ book, key }), /69548.*#page=[1-2]\d{2}$/)
      assert.equal(row.rows.length, sample.answers[values[key][2]]![1].length)
    }
  }
  assert.equal(count, 2953)
  assert.match(studyAt({ sample: sample('LBN'), key: 'people' })!, /#page=192$/)
  assert.match(studyAt({ sample: sample('CHE'), key: 'people' })!, /#page=193$/)
})
