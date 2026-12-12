import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places } from '../src/atlas/data.ts'
import { rights } from '../src/atlas/rights.ts'
import { lawMapData } from '../src/atlas/law-map-data.ts'
import {
  allGroups,
  groupChoices,
  lawAnswer,
  lawMapLink,
  lawView,
  majorityGroup,
  missingGroup,
  plurality,
  readLawMap,
} from '../src/atlas/law-map.ts'

test('legal gaps stay separate from a negative answer', () => {
  assert.equal(lawAnswer({ results: [false], index: 0 }), 'No')
  assert.equal(lawAnswer({ results: [true], index: 0 }), 'Yes')
  assert.equal(lawAnswer({ results: [null], index: 0 }), 'No data')
  assert.equal(lawAnswer({ results: null, index: 0 }), 'No data')
})

test('religious majorities use the strict published threshold and keep pluralities separate from missing data', () => {
  const label = 'Religiously unaffiliated'
  assert.equal(majorityGroup({ affiliation: null }), missingGroup)
  assert.equal(majorityGroup({ affiliation: { label, percent: 50, page: 190 } }), plurality)
  assert.equal(majorityGroup({ affiliation: { label, percent: 50.1, page: 190 } }), label)
})

const data = lawMapData()

test('links preserve the selected place, question and group, including no affiliation and missing places', () => {
  const demo = readLawMap({ data, search: '?country=irn&test=inheritance&majority=Muslim' })
  assert.equal(lawMapLink(demo), '/women/?country=IRN&test=inheritance&majority=Muslim#map')
  const invalid = readLawMap({ data, search: '?country=HXX&test=unknown&majority=never' })
  assert.equal(lawMapLink(invalid), '/women/?country=EGY&test=inheritance#map')
  for (const { group } of groupChoices(data)) {
    const view = lawView({ data, group, iso: 'GIB', test: 'marital_rape' })
    const { search } = new URL(lawMapLink(view), 'https://doomanalysis.com')
    const copy = readLawMap({ data, search })
    assert.equal(copy.selected.iso, view.selected.iso)
    assert.equal(copy.question.id, view.question.id)
    assert.equal(copy.filter, group)
  }
})

test('map shows all atlas places and matches every original legal test without shipping all legal references', () => {
  assert.deepEqual(
    data.places.map((p) => p.iso),
    places.map((p) => p.iso),
  )
  assert.equal(data.places.length, 217)
  assert.equal(data.questions.length, 15)
  assert.deepEqual(data.initial.laws, rights.countries.EGY.answers)
  for (const p of data.places) {
    assert.ok(p.point?.every(Number.isFinite))
    if (!rights.countries[p.iso]) assert.equal(p.results, null)
    else
      data.questions.forEach(({ id }, index) => {
        assert.equal(p.results?.[index], rights.countries[p.iso].answers[id].value, p.iso + ' ' + id)
      })
  }
  assert.ok(JSON.stringify(data).length < 90000)
})

test('majority filter partitions all places and preserves legal coverage for each question', () => {
  const choices = groupChoices(data)
  assert.equal(choices[0].group, allGroups)
  assert.deepEqual(choices.slice(-2), [
    { group: plurality, count: 7 },
    { group: missingGroup, count: 23 },
  ])
  for (const { id: test } of data.questions) {
    const unfiltered = lawView({ data, iso: 'EGY', test, group: allGroups })
    const union = new Set<string>()
    const totals = { Yes: 0, No: 0, 'No data': 0 }
    for (const { group, count } of choices.slice(1)) {
      const { included, selected, counts } = lawView({ data, iso: 'EGY', test, group })
      assert.equal(included.length, count)
      assert.ok(included.includes(selected))
      assert.equal(
        Object.values(counts).reduce((a, b) => a + b),
        count,
      )
      totals.Yes += counts.Yes
      totals.No += counts.No
      totals['No data'] += counts['No data']
      for (const p of included) {
        assert.equal(majorityGroup(p), group)
        assert.ok(!union.has(p.iso))
        union.add(p.iso)
      }
    }
    assert.equal(union.size, 217)
    assert.equal(totals['No data'], 28)
    assert.deepEqual(totals, unfiltered.counts)
  }
})

test('inheritance counts keep every jurisdiction equally weighted and distinguish missing records', () => {
  const all = lawView({ data, iso: 'EGY', test: '', group: '' })
  assert.equal(all.question.id, 'inheritance')
  assert.equal(all.selected.iso, 'EGY')
  assert.deepEqual(all.counts, { Yes: 148, No: 41, 'No data': 28 })
  const selection = lawView({ data, iso: 'IRN', test: 'inheritance', group: 'Muslim' })
  assert.equal(selection.selected.iso, 'IRN')
  assert.equal(selection.included.length, 51)
  assert.deepEqual(selection.counts, { Yes: 17, No: 33, 'No data': 1 })
  assert.equal(
    selection.included.some((p) => p.iso === 'CIV'),
    false,
  )
  const missing = lawView({ data, iso: 'GIB', test: 'job', group: allGroups })
  assert.equal(missing.selected.iso, 'GIB')
  assert.equal(missing.selected.results, null)
})
