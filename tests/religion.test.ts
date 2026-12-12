import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byISO } from '../src/atlas/data.ts'
import { religion, religionFor } from '../src/atlas/religion.ts'

test('unmatched places and aggregate names have no inferred group', () => {
  for (const iso of ['WLD', 'GRL', 'TUV', 'TWN', 'GUF', 'toString', '__proto__', '']) {
    assert.equal(religionFor({ iso }), null)
  }
})

test('the 2020 estimate keeps its published precision and the actual PDF page', () => {
  assert.equal(religionFor({ iso: 'EGY' })?.label, 'Muslim')
  assert.equal(religionFor({ iso: 'EGY' })?.share, '95.2%')
  assert.equal(religionFor({ iso: 'EGY' })?.majority, true)
  assert.equal(religionFor({ iso: 'EGY' })?.url, religion.report + '#page=186')
  assert.equal(religionFor({ iso: 'IDN' })?.share, '87.0%')
  assert.equal(religionFor({ iso: 'COD' })?.place, 'D.R. Congo')
  assert.equal(religionFor({ iso: 'COG' })?.place, 'Republic of the Congo')
  assert.equal(religionFor({ iso: 'PSE' })?.place, 'Palestinian territories')
})

test('pluralities, majorities and unaffiliated groups remain distinct', () => {
  assert.equal(religionFor({ iso: 'FRA' })?.share, '46.5%')
  assert.equal(religionFor({ iso: 'FRA' })?.majority, false)
  assert.equal(religionFor({ iso: 'CIV' })?.label, 'Muslim')
  assert.equal(religionFor({ iso: 'CIV' })?.majority, false)
  assert.equal(religionFor({ iso: 'KOR' })?.label, 'Religiously unaffiliated')
  assert.equal(religionFor({ iso: 'KOR' })?.majority, false)
  assert.equal(religionFor({ iso: 'PRK' })?.majority, true)
})

test('every estimate joins one atlas place and one source page, with no silent geographic expansion', () => {
  const values = Object.entries(religion.countries)
  assert.equal(values.length, 194)
  assert.equal(new Set(values.map(([, g]) => g.place)).size, values.length)
  assert.equal(religion.year, 2020)
  assert.equal(religion.source, 'Pew Research Center')
  for (const [iso, g] of values) {
    assert.ok(Object.hasOwn(byISO, iso))
    assert.ok(g.page >= 181 && g.page <= 201 && Number.isInteger(g.page))
    assert.ok(g.percent >= 100 / 7 && g.percent <= 100)
    assert.equal(religionFor({ iso })?.majority, g.percent > 50)
  }
})
