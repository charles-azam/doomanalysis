import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { abundance, goal } from '../src/atlas/abundance.ts'
import type { Point } from '../src/atlas/format.ts'

const inputs = {
  highIncome: [
    [2000, 20],
    [2024, 40],
    [2025, 50],
  ] as Point[],
  consumption: [
    [2000, 10],
    [2024, 20],
  ] as Point[],
  population: [
    [2000, 10],
    [2024, 15],
  ] as Point[],
  energyTJ: { 2000: 20, 2024: 60 },
  population2100: 30,
}

test('the minimum mean is weighted by people, and the historical energy ratio uses the total', () => {
  const a = abundance(inputs)
  assert.equal(a.base.year, 2024)
  assert.equal(a.target, 200)
  assert.equal(a.floor, 180)
  assert.equal(a.ratio, 9)
  assert.equal(a.totalRatio, 18)
  assert.equal(a.historicalIntensity, 0)
  assert.equal(a.scenarios[0].energyRatio, 18)
  assert.equal(a.scenarios[1].energyRatio, 18)
  assert.ok(Math.abs(a.scenarios[2].energyRatio - 1) < 1e-10)
  assert.ok(Math.abs((1 + a.annualGrowth) ** a.remaining - 9) < 1e-10)
})

test('incomplete data cannot silently produce a growth rate', () => {
  assert.throws(() => abundance({ ...inputs, highIncome: [[2024, 40]] }))
  assert.throws(() => abundance({ ...inputs, population2100: 0 }))
  assert.throws(() => abundance({ ...inputs, consumption: [[2024, 0]] }))
})

test('WDI consumption, population and EIA energy share a real 2024 baseline', () => {
  const { countries, richWorldConsumption } = JSON.parse(readFileSync('src/data/atlas/series.json', 'utf8'))
  const { worldPrimaryTJ } = JSON.parse(readFileSync('src/data/atlas/balances.json', 'utf8'))
  const {
    countries: { WLD },
  } = JSON.parse(readFileSync('src/data/atlas/population.json', 'utf8'))
  const a = abundance({
    highIncome: richWorldConsumption,
    ...countries.WLD.series,
    energyTJ: worldPrimaryTJ,
    population2100: WLD.series.find((p: { year: number }) => p.year === goal.year).population,
  })
  assert.equal(a.base.year, 2024)
  assert.equal(a.remaining, goal.year - 2024)
  assert.equal(a.first.year, 1990)
  assert.equal(a.years.length, 35)
  assert.equal(Math.round(a.base.rich), 31532)
  assert.equal(a.population2100, 10180160751)
  assert.equal(a.ratio.toFixed(2), '12.56')
  assert.equal(a.scenarios[1].energyRatio.toFixed(2), '4.96')
  assert.ok(Math.abs(a.scenarios[2].energyEJ - 639.4028977801784) < 1e-9)
})
