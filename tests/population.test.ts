import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ageShares, milestones, population, type Demographics } from '../src/atlas/population.ts'

test('age shares use the matching July denominator without redistributing rounding discrepancies', () => {
  const mock: Demographics = {
    year: 2050,
    population: 100,
    medianAge: 44,
    fertility: 1.5,
    births: 0,
    deaths: 1,
    migration: -1,
    children: 12,
    adults: 55,
    older: 32,
  }
  assert.deepEqual(
    ageShares({ row: mock }).map((group) => group.percent),
    [12, 55, 32],
  )
  assert.throws(() => ageShares({ row: { ...mock, population: 0 } }))
  assert.throws(() => milestones({ area: { name: 'Test', series: [mock] } }))
})

test('UN WPP world and country figures match source rows in persons', () => {
  const { WLD, FRA, EGY } = population.countries
  assert.equal(population.lastEstimate, 2023)
  assert.deepEqual(
    milestones({ area: WLD }).map((row) => row.population),
    [8091734930, 9664378587, 10180160751],
  )
  assert.equal(milestones({ area: FRA })[0].population, 66438822)
  assert.equal(milestones({ area: EGY })[1].migration, -17467)
  assert.equal(milestones({ area: EGY })[1].population, 161630192)
  assert.equal(milestones({ area: WLD })[2].older, 2435203192)
})

test('all UN areas have complete dates, age groups and milestones, with Channel Islands handled separately', () => {
  const areas = population.countries
  assert.equal(Object.keys(areas).length, 238)
  for (const area of Object.values(areas)) {
    assert.deepEqual(
      area.series.map((row) => row.year),
      [1950, 1975, 2000, 2010, 2020, 2023, 2024, 2030, 2040, 2050, 2075, 2100],
    )
    for (const row of area.series) {
      assert.ok(Object.values(row).every(Number.isFinite))
      assert.ok([row.population, row.births, row.deaths, row.children, row.adults, row.older].every((n) => Number.isInteger(n) && n >= 0))
      assert.ok(Math.abs(row.children + row.adults + row.older - row.population) <= 11)
    }
  }
  const bank = JSON.parse(readFileSync('src/data/atlas/series.json', 'utf8')) as { countries: Record<string, unknown> }
  assert.deepEqual(
    Object.keys(bank.countries).filter((iso) => !areas[iso]),
    ['CHI'],
  )
  assert.ok(areas.GGY && areas.JEY)
})
