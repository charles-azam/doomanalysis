import assert from 'node:assert/strict'
import test from 'node:test'
import { atlasSources, milestones, parts, abilityAxes, ability, checks, futureTests, handEvidence } from '../src/data/robot-atlas.ts'
import { carInputs, comparisons, jointSetYield, skillPaths, torque, fingerLoad, finger, pace, recoveryTest } from '../src/model/robot-atlas.ts'
import { GET as data } from '../src/pages/technologies/robotics/data.json.ts'
import { GET as notes } from '../src/pages/technologies/robotics/notes.md.ts'

test('ability uses the same five axes across calendar years and branches after 2035', () => {
  assert.equal(abilityAxes.length, 5)
  assert.deepEqual(pace.map(({ from, to, gain }) => [from,to,gain]), [[1996,2011,10],[2011,2026,45]])
  for (const { points } of skillPaths) {
    assert.equal(points[0].score, milestones.at(-1)?.score)
    assert.deepEqual(points.slice(0, 2), skillPaths[0].points.slice(0, 2))
    const path = [...milestones, ...points.slice(1)]
    for (const [i, point] of path.entries()) {
      assert.equal(point.score, ability(point))
      if (i) assert.ok(point.year > path[i-1].year)
      point.grades.forEach((v,j) => {
        assert.ok(Number.isInteger(v) && v >= 0 && v <= 4)
        if (i) assert.ok(v >= path[i-1].grades[j])
      })
    }
  }
  assert.deepEqual(skillPaths.map(({ points }) => points.at(-1)?.score), [65,75,100])
})

test('illustrated job thresholds, model trials, hourly costs and part histories are reproducible', async () => {
  const json = await data().json()
  const md = await notes().text()
  assert.deepEqual(skillPaths[2].points.map(({score}) => score), [60,65,75,90,100])
  assert.equal(json.usOccupationStressTest.workSample.scenarioYear, 2050)
  assert.equal(json.usOccupationStressTest.workSample.year, 2025)
  for (const { id } of parts) {
    const history = json.engineering.partHistory[id]
    assert.equal(history.length, 2)
    for (const [,detail,key] of history) assert.ok(md.includes(detail) && md.includes(json.references[key]))
  }
  for (const [,model,,detail,key] of json.modelHistory) {
    assert.ok(md.includes(model) && md.includes(detail) && md.includes(json.references[key]))
  }
  assert.equal(json.illustrativeWorkScenarios.siMechanisms.length, 4)
  for (const {annualCost,hours2050,perHour} of json.costPerUsefulHour.usefulCost) {
    assert.equal(annualCost, 15150)
    assert.equal(perHour, 15150 / (250 * hours2050))
    assert.ok(md.includes('$' + perHour.toFixed(2)))
  }
  const results = new Map(json.engineering.engineeringTests.map((t: { id:string; result:string }) => [t.id,t.result]))
  assert.equal(results.get('power'), '3.68 kWh')
  assert.equal(results.get('compute'), '0.72 kWh')
  assert.equal(results.get('model'), '36%')
  assert.equal(results.get('gears'), '1.05 mm')
})

test('recovery is conditional on a miss, with no assumption that retries are independent', () => {
  assert.equal(recoveryTest.recoveryPercent, 97.5)
  assert.equal(recoveryTest.recoveries + recoveryTest.allowedResets, recoveryTest.misses)
})

test('the finger balances moments against continuous motor torque and tendon tension', () => {
  assert.equal(fingerLoad.requiredMilliNm, 500)
  assert.equal(fingerLoad.netTensionN, 100)
  assert.equal(Math.round(fingerLoad.idealReduction), 273)
  assert.ok(Math.abs(fingerLoad.idealReduction * finger.continuousMilliNm - fingerLoad.requiredMilliNm) < 1e-10)
  assert.ok(finger.stallMilliNm > finger.continuousMilliNm)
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
  assert.deepEqual(json.inventedCapabilityIndex.futureTests, futureTests)
  assert.deepEqual(json.engineering.illustration.fingerLoad, fingerLoad)
  for (const { text } of handEvidence) assert.ok(md.includes(text))
  for (const { test } of futureTests) assert.ok(md.includes(test))
  for (const check of Object.values(checks)) assert.ok(md.includes(check))
  assert.equal(json.usOccupationStressTest.occupations.length, 6)
  assert.match(md, /Invented capability index/)
  for (const { market, constraint } of parts) {
    assert.ok(md.includes(constraint))
    if (market) assert.ok(market.scope && md.includes(market.scope) && md.includes(atlasSources[market.source]))
  }
  for (const { source } of milestones) assert.ok(md.includes(atlasSources[source]))
  for (const url of Object.values(atlasSources)) assert.ok(md.includes(url), url)
})
