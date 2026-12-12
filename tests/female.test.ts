import { test } from 'node:test'
import assert from 'node:assert/strict'
import { female, paired, pairedWindows } from '../src/chronicle/female.ts'
import { countries, places } from '../src/atlas/data.ts'
import { comparison } from '../src/chronicle/national.ts'

test('each population uses its own baseline, removes incomplete windows and treats gaps as missing', () => {
  const path = (n: number, drop: number) => Object.fromEntries(Array.from({ length: 31 }, (_, i) => [1960 + i, i < 7 ? n : n - drop]))
  const short = path(80, 10)
  delete short[1990]
  const { tally } = pairedWindows({
    all: { A: path(80, 9), B: path(80, 10), C: path(80, 10), D: short },
    women: { A: path(92, 10), B: path(90, 10), C: short, D: path(80, 10) },
  })
  assert.deepEqual(tally, { total: 2, both: 1, femaleOnly: 1, combinedOnly: 0, neither: 0 })
})
test('paired histories match the World Bank atlas and recover every national hit', () => {
  assert.equal(Object.keys(female).length, 217)
  for (const { iso } of places) {
    const series = countries[iso].series.female_life_expectancy
    for (const [year, v] of series ?? []) assert.equal(female[iso][year], v)
    const row = paired.byPlace[iso]
    assert.equal(row.total, comparison.byPlace[iso].total)
    assert.equal(row.both + row.combinedOnly, comparison.byPlace[iso].count)
  }
  assert.deepEqual(paired.tally, { total: 7559, both: 61, femaleOnly: 11, combinedOnly: 3, neither: 7484 })
  assert.equal(paired.byPlace.NAM.femaleOnly, 3)
  assert.equal(paired.byPlace.TLS.combinedOnly, 3)
})
