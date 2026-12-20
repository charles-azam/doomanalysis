import assert from 'node:assert/strict'
import test from 'node:test'
import { atlasSources, milestones, parts, abilityAxes, ability, checks, handEvidence } from '../src/data/robot-atlas.ts'
import { armPose, upperArm, forearmAndGrip } from '../src/model/robot-arm.ts'
import { fleetSeries, projections } from '../src/model/robotics-research.ts'
import { carInputs, mechanics, comparisons, jointSetYield, torque, fingerLoad, finger, pace, recoveryTest } from '../src/model/robot-atlas.ts'
import { GET as data } from '../src/pages/technologies/robotics/data.json.ts'
import { GET as notes } from '../src/pages/technologies/robotics/notes.md.ts'

test('ability uses the same five axes across calendar years', () => {
  assert.equal(abilityAxes.length, 5)
  assert.deepEqual(pace.map(({ from, to, gain }) => [from,to,gain]), [[1996,2011,10],[2011,2026,45]])
  for (const [i, point] of milestones.entries()) {
    assert.equal(point.score, ability(point))
    if (i) assert.ok(point.year > milestones[i-1].year)
    point.grades.forEach((v,j) => {
      assert.ok(Number.isInteger(v) && v >= 0 && v <= 4)
      if (i) assert.ok(v >= milestones[i-1].grades[j])
    })
  }
  assert.equal(milestones.at(-1)?.year, 2026)
})

test('model trials, engineering tests and part histories are reproducible', async () => {
  const json = await data().json()
  const md = await notes().text()
  for (const { id } of parts) {
    const history = json.engineering.partHistory[id]
    assert.equal(history.length, 2)
    for (const [,detail,key] of history) assert.ok(md.includes(detail) && md.includes(json.references[key]))
  }
  for (const [,model,,detail,key] of json.modelHistory) {
    assert.ok(md.includes(model) && md.includes(detail) && md.includes(json.references[key]))
  }
  assert.equal(json.illustrativeWorkScenarios.siMechanisms.length, 4)
  assert.deepEqual(json.inventedCapabilityIndex.milestones, milestones)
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
  assert.deepEqual(json.engineering.illustration.fingerLoad, fingerLoad)
  for (const { text } of handEvidence) assert.ok(md.includes(text))
  for (const check of Object.values(checks)) assert.ok(md.includes(check))
  assert.match(md, /Invented capability index/)
  for (const { market, constraint } of parts) {
    assert.ok(md.includes(constraint))
    if (market) assert.ok(market.scope && md.includes(market.scope) && md.includes(atlasSources[market.source]))
  }
  for (const { source } of milestones) assert.ok(md.includes(atlasSources[source]))
  for (const url of Object.values(atlasSources)) assert.ok(md.includes(url), url)
})

test('the arm preserves both link lengths and the readout uses horizontal reach at every pose', () => {
  for (let frame=0; frame<=100; frame++) {
    const { dx, dy, ex, ey, upper, lower, torque: load } = armPose({ progress: frame/100, ...mechanics })
    const radians = Math.PI/180
    assert.ok(Math.abs(upperArm * Math.cos(upper*radians) - ex) < 1e-8)
    assert.ok(Math.abs(upperArm * Math.sin(upper*radians) - ey) < 1e-8)
    assert.ok(Math.abs(forearmAndGrip * Math.cos(lower*radians) + ex - dx) < 1e-8)
    assert.ok(Math.abs(forearmAndGrip * Math.sin(lower*radians) + ey - dy) < 1e-8)
    assert.ok(Math.abs(load - 5*9.81*(.2+.004*frame)) < 1e-8)
  }
})

test('the hypothetical target download preserves every year and both fleet milestones', async () => {
  const json = await data().json()
  assert.deepEqual(json.illustrativeFleetScenarios.fleetSeries, fleetSeries)
  for (const [i, series] of fleetSeries.entries()) {
    assert.equal(series.years.length,25)
    assert.equal(series.years[0].fleet,50_000)
    assert.equal(series.years[9].fleet,projections[i].fleet2035)
    assert.equal(series.years.at(-1)?.fleet,projections[i].fleet2050)
  }
})
