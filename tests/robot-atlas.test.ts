import assert from 'node:assert/strict'
import test from 'node:test'
import { atlasSources, milestones, parts } from '../src/data/robot-atlas.ts'
import { carInputs, comparisons, jointSetYield, skillPaths, torque } from '../src/model/robot-atlas.ts'
import { GET as data } from '../src/pages/technologies/robotics/data.json.ts'
import { GET as notes } from '../src/pages/technologies/robotics/notes.md.ts'

test('the invented ladder meets the hypothetical shift model and forks only after 2035', () => {
  assert.deepEqual(milestones.map(({ year }) => year), [1996, 2005, 2011, 2021, 2024, 2025, 2026])
  for (const { points } of skillPaths) {
    assert.equal(points[0].score, milestones.at(-1)?.score)
    assert.deepEqual(points.slice(0, 10), skillPaths[0].points.slice(0, 10))
    for (const { hours, score } of points) assert.ok(Math.abs((score - 36) / 8 - hours) < 1e-8)
  }
  assert.deepEqual(skillPaths.map(({ points }) => points.at(-1)?.score), [52, 68, 92])
})

test('car labour sensitivity is independent of mass and elapsed time between completions', () => {
  assert.deepEqual(comparisons.rates.map(({ annual }) => annual), [39_350_000, 78_700_000, 157_400_000, 314_800_000])
  for (const { annual, effort } of comparisons.rates) assert.equal(annual * effort, carInputs.cars)
  assert.equal(Math.round(comparisons.massRatio), 29)
  assert.equal(Math.round(comparisons.annualRatio), 4)
  assert.equal(comparisons.cadenceRatio, 1 / 60)
  assert.deepEqual(torque.map((t) => t.toFixed(1)), ['9.8', '29.4'])
  assert.equal(Math.round(jointSetYield * 100), 74)
})

test('component shares have denominators and both exports include the interactive evidence', async () => {
  const json = await data().json()
  const md = await notes().text()
  assert.equal(new Set(parts.map(({ id }) => id)).size, 12)
  assert.deepEqual(json.engineering.parts, parts)
  assert.deepEqual(json.inventedCapabilityIndex.skillPaths, skillPaths)
  assert.equal(json.usOccupationStressTest.occupations.length, 6)
  assert.match(md, /Invented capability index/)
  for (const { market, constraint } of parts) {
    assert.ok(md.includes(constraint))
    if (market) assert.ok(market.scope && md.includes(market.scope) && md.includes(atlasSources[market.source]))
  }
  for (const { source } of milestones) assert.ok(md.includes(atlasSources[source]))
  for (const url of Object.values(atlasSources)) assert.ok(md.includes(url), url)
})
