import assert from 'node:assert/strict'
import test from 'node:test'
import { countries, places, world } from '../src/atlas/data.ts'
import { lifeComparison, lifeWindow, lifeYears } from '../src/atlas/life.ts'
import type { Country, Point } from '../src/atlas/format.ts'

test('2019 weights include gains, omit incomplete places and keep the sample constant', () => {
  const place = (iso: string) => ({ iso, name: iso, url: '/' })
  const country = (people: number, change: number): Country => ({
    name: 'Test',
    region: 'Test',
    series: {
      population: [[2019, people], [2021, 200]],
      life_expectancy: lifeYears.map((year) => [year, year === 2021 ? 70 + change : 70]),
    },
  })
  const sample = { A: country(75, -3), B: country(25, 1), C: country(120, -5), D: country(0, -6) }
  sample.C.series.life_expectancy.splice(1, 1)
  const input = { countries: sample, places: Object.keys(sample).map(place) }
  const result = lifeComparison(input)
  assert.equal(result.total, 100)
  assert.equal(result.weightedChange, -2)
  assert.equal(result.byWeight[0].weighted, -2.25)
  assert.equal(result.byWeight.length, 1)
  assert.throws(() => lifeComparison({ ...input, places: [place('WLD')] }))
  assert.throws(() => lifeComparison({ ...input, places: [place('C')] }))
})

test('a later reversal counts below baseline again, even after an exact return to 2019', () => {
  const points: Point[] = [[2019, 70], [2020, 68], [2021, 69.999], [2022, 70], [2023, 69], [2024, 69]]
  const area = { name: 'A', region: '', series: { life_expectancy: points, population: [[2019, 42] as Point] } }
  const result = lifeComparison({ countries: { A: area }, places: [{ name: 'A', iso: 'A', url: '/' }] })
  assert.equal(result.rows[0].rebound, 2022)
  assert.deepEqual(result.below.map((row) => row.places.length), [1, 0, 1, 1])
  assert.equal(lifeWindow({ points: points.slice(1) }), undefined)
})

test('published world series and fixed population comparison remain distinct', () => {
  const global = lifeWindow({ points: world.series.life_expectancy })
  assert.ok(global)
  assert.deepEqual(global.values.map((n) => n.toFixed(2)), ['72.87', '72.18', '71.22', '72.97', '73.33', '73.48'])
  assert.equal(global.rebound, 2022)
  assert.equal(global.change.toFixed(2), '-1.65')
  const comparison = lifeComparison({ countries, places })
  assert.equal(comparison.rows.length, 217)
  assert.equal(comparison.total, 7753571445)
  assert.equal(comparison.weightedChange.toFixed(2), '-1.56')
  assert.deepEqual(comparison.below.map((row) => row.places.length), [182, 86, 26, 15])
  assert.equal(comparison.rows[0].iso, 'BOL')
  assert.equal(comparison.byWeight[0].iso, 'IND')
  assert.equal(comparison.byWeight[0].weighted.toFixed(2), '-0.62')
  assert.equal(comparison.rows.find((row) => row.iso === 'PSE')?.rebound, 2022)
  assert.ok(comparison.below[3].places.some((row) => row.iso === 'PSE'))
})
