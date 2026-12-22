import test from 'node:test'
import assert from 'node:assert/strict'
import {
  catchEquivalent,
  equivalents,
  farm,
  history,
  ingredientWeight,
  leadingPlant,
  marine,
  meal,
  oil,
  other,
  plant,
  regions,
  salmon,
  source,
  unassigned,
} from '../src/model/resources/feed-inputs.ts'
import { seaAreas } from '../src/model/resources/oceans.ts'

test('forage fish equivalents require one physical yield and a positive salmon denominator', () => {
  assert.equal(catchEquivalent({ tonnes: 100, yieldRate: 0.1, harvest: 500 }), 2)
  assert.equal(catchEquivalent({ tonnes: 0, yieldRate: 1, harvest: 1 }), 0)
  for (const yieldRate of [0, -0.5, 2, NaN])
    assert.equal(catchEquivalent({ tonnes: 1, yieldRate, harvest: 1 }), undefined)
  assert.equal(catchEquivalent({ tonnes: 1, yieldRate: 1, harvest: 0 }), undefined)
})
test('input weights agree across the study’s category and product accounts', () => {
  assert.equal(ingredientWeight, 1976709)
  assert.equal(salmon, 1467655)
  assert.equal(ingredientWeight, plant + marine + other)
  assert.equal(plant, 1445098)
  assert.equal(marine, meal.trim + oil.trim + meal.whole + oil.whole)
  assert.equal(marine, 443308)
  assert.equal((ingredientWeight / salmon).toFixed(2), '1.35')
  assert.deepEqual(
    leadingPlant.map((r) => r.tonnes),
    [413611, 356499, 193904],
  )
  assert.equal(Number(((100 * marine) / ingredientWeight).toFixed(1)), 22.4)
  assert.ok(source.project.includes('901604'))
})
test('ten recorded fishing areas return to the correct 2020 FAO map and retain farmed and unassigned inputs separately', () => {
  assert.equal(regions.length, 10)
  for (const region of regions) {
    assert.ok(seaAreas.includes(region.id))
    assert.ok(region.name)
    const url = new URL(region.url, 'https://doomanalysis.com')
    assert.equal(url.searchParams.get('area'), region.id)
    assert.equal(url.searchParams.get('country'), 'NOR')
    assert.equal(url.searchParams.get('year'), '2020')
    assert.equal(url.hash, '#grounds')
  }
  assert.equal(
    regions.reduce((acc, r) => acc + r.value, 0),
    437005,
  )
  assert.equal(unassigned, 1772)
  assert.equal(farm, 4531)
  // Independent origin split from Aas et al. 2022 table 2.
  assert.equal(regions.find((r) => r.id === '87')?.value, 10556 + 24553 + 633)
  assert.equal(regions.find((r) => r.id === '27')?.value, 155418 + 65539 + 42707 + 30886)
})
test('oil and meal standards reproduce both rounded FFDR estimates without adding joint products', () => {
  assert.deepEqual(
    equivalents.map((r) => r.value.toFixed(1)),
    ['0.5', '1.2'],
  )
  assert.equal(catchEquivalent({ tonnes: oil.whole, yieldRate: 0.05, harvest: salmon })?.toFixed(2), '2.24')
  assert.deepEqual(
    history.map((r) => r[0]),
    [1990, 2000, 2010, 2012, 2013, 2016, 2020],
  )
  assert.deepEqual(
    history.map(([, meal, oil]) => (meal + oil).toFixed(1)),
    ['89.4', '64.6', '41.4', '30.7', '29.2', '24.9', '22.4'],
  )
})

test('reported meal, oil and trimmings reconcile by fishing ground and ingredient', () => {
  const area = regions.find((r) => r.id === '87')!
  assert.deepEqual([area.wholeMeal, area.mealTrim, area.wholeOil, area.oilTrim], [10556, undefined, 24553, 633])
  assert.equal(area.oil, 25186)
  assert.equal(((100 * area.value) / ingredientWeight).toFixed(2), '1.81')
  const sum = (key: 'wholeMeal' | 'mealTrim' | 'wholeOil' | 'oilTrim') => regions.reduce((s, r) => s + (r[key] ?? 0), 0)
  assert.equal(sum('wholeMeal'), meal.whole)
  assert.equal(sum('mealTrim'), meal.trim)
  assert.equal(sum('wholeOil') + unassigned, oil.whole)
  assert.equal(sum('oilTrim') + farm, oil.trim)
  for (const r of regions) assert.equal((r.meal ?? 0) + (r.oil ?? 0), r.value)
  assert.equal(regions.find((r) => r.id === '48')?.oil, undefined)
})
