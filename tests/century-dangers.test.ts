import assert from 'node:assert/strict'
import { test } from 'node:test'
import dangers from '../src/data/century/dangers.json' with { type: 'json' }
import { farmLoss, heatDeaths, movedBySea, natureLoss, seaRise, slowPart, slowToll, wellLoss } from '../src/model/century/dangers.ts'
import { century, responses } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'

test('the missing dangers follow their sources, make a future worse and leave the past alone', () => {
  // The published averages of poor and of rich countries at 4 °C, and the fall of 84% at 1.9 °C.
  const { heat, wells, sea } = dangers, rate = (temperature: number, over: number, richer = heat.incomes): number => 1e5 * heatDeaths({ temperature: temperature, richer: richer, over: over })
  assert.ok(Math.abs(rate(heat.lowAt, 4) - heat.low) < 1e-6 && Math.abs(rate(heat.highAt, 4) - heat.high) < 1e-6)
  assert.ok(Math.abs(rate(heat.lowAt, 1.9) / heat.low - 0.16) < 1e-9)
  assert.ok(rate(27, 2) > rate(24, 2) && rate(27, 3) > rate(27, 2) && rate(27, 2, 4) < rate(27, 2, 2), 'worse where it is hot and as it warms, milder as a country grows rich')
  assert.equal(rate(27, 0), 0)

  // A slow epidemic takes all its dead over the decades, most of them around its 23rd year.
  const parts = Array.from({ length: 80 }, (_, age) => slowPart({ age: age }))
  assert.ok(Math.abs(parts.reduce((sum, value) => sum + value, 0) - 1) < 0.01 && parts.indexOf(Math.max(...parts)) === 23)
  assert.ok(slowToll > 0.006 && slowToll < 0.008)

  // Nature, wells and the sea: nothing at the start, nothing where the source names no country, and no better where societies adapt badly.
  for (const response of responses) {
    assert.equal(natureLoss({ gdp: 2000, region: 'Eastern Africa', year: 2030, response: response }), 0)
    assert.equal(wellLoss({ iso3: 'FRA', gdp: 50000, gdpAtStart: 50000, year: 2090, response: response }), 0)
    assert.equal(movedBySea({ iso3: 'CHE', risen: 0.5, response: response }), 0)
    for (const [iso3, range] of Object.entries(sea.countries)) assert.ok(movedBySea({ iso3: iso3, risen: 2, response: response }) <= range[2] * 1e6)
  }
  assert.equal(natureLoss({ gdp: 2000, region: 'Eastern Africa', year: 2090, response: 'severe' }), dangers.nature.africa)
  assert.ok(farmLoss({ iso3: 'IND', year: 2090, response: 'mild' }) < farmLoss({ iso3: 'IND', year: 2090, response: 'severe' }))
  assert.ok(Object.values(wells.countries).every(({ drawn, used, farms }) => drawn < used && farms > 0))
  assert.ok(Math.abs(75 * seaRise({ warming: 2.4, warmingAtStart: 1.4 }) - 0.588) < 0.001, 'metres in 75 years at one degree more')

  // The same draws with and without them. Seed 3 has a slow epidemic or not: either way more people die and none come back.
  const setup = loadSetup({ from: 2025 }), [run, spared] = [false, true].map((without) => century({ setup: setup, seed: 3, to: 2060, spared: without }))
  assert.ok(run.world[35].dead > spared.world[35].dead)
  assert.equal(run.world[1].dead, spared.world[1].dead, '2026 is known and holds them already')
  assert.ok(spared.events.every((event) => event.type !== 'epidemic'))

  // From a past start they do not act: the record holds HIV, the heat and the wells of its time.
  const past = loadSetup({ from: 1990 }), [then, thenSpared] = [false, true].map((without) => century({ setup: past, seed: 3, to: 2010, spared: without }))
  assert.deepEqual([...then.series.pop], [...thenSpared.series.pop])
  assert.deepEqual([...then.series.gdp], [...thenSpared.series.gdp])
})
