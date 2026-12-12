import assert from 'node:assert/strict'
import test from 'node:test'
import { power, powerBase, powerBases, powerReplay, powerScore, usableFleet, type PowerReading } from '../src/atlas/power.ts'
import {
  buildThresholds,
  electricityYears,
  powerDefaults,
  powerLink,
  powerPath,
  readPowerSettings,
} from '../src/simulation/power.ts'
import { GET as observedCSV } from '../src/pages/power.csv.ts'
import { GET as testCSV } from '../src/pages/power-test.csv.ts'

const base = { year: 2025, capacity: 100, generation: 400, netImports: -20, demand: 380, pipeline: 4 }
test('construction cohorts stay queued across a delay and inherited projects cannot be created by changing lead times', () => {
  const delayed = powerPath({ base, settings: { ...powerDefaults, delay: 5 } })
  const fast = powerPath({ base, settings: { ...powerDefaults, delay: 1 } })
  assert.deepEqual(
    delayed.slice(0, 7).map((r) => r.commissioned),
    [4, 4, 4, 0, 0, 5, 5],
  )
  assert.deepEqual(
    fast.slice(0, 5).map((r) => r.commissioned),
    [4, 9, 9, 5, 5],
  )
  assert.equal(delayed[0].capacity, 102)
  assert.equal(delayed[0].retired, 2)
  assert.equal(delayed[0].generation, 408)
  assert.equal(delayed[0].available, 388)
  assert.equal(delayed[4].compute, 38)
  assert.equal(delayed[23].compute, 38)
  for (const rows of [delayed, fast]) {
    let backlog = base.pipeline * 3
    for (const r of rows) {
      backlog += r.started - r.commissioned
      assert.equal(r.queued, backlog)
      assert.ok(Math.abs(r.opening + r.commissioned - r.retired - r.capacity) < 1e-8)
      assert.ok(Math.abs(r.available + r.gap - r.demand - r.surplus) < 1e-8)
      assert.ok(r.gap * r.surplus === 0 && r.available >= 0)
    }
  }
})

test('fixed net exports cannot exceed production and only new cohorts change utilisation', () => {
  const path = powerPath({ base, settings: { ...powerDefaults, build: 0, retire: 100, utilization: 50 } })
  assert.equal(path[0].original, 0)
  assert.equal(path[0].generation, 4 * 8.76 * 0.5)
  assert.equal(path[0].available, 0)
  assert.equal(path[3].unshipped, 20)
  assert.equal(path[3].gap, path[3].demand)
  assert.throws(() => powerPath({ base, settings: { ...powerDefaults, delay: 2.5 } }))
  assert.throws(() => powerPath({ base, settings: { ...powerDefaults, utilization: 110 } }))
  assert.throws(() => powerPath({ base: { ...base, demand: 200 } }))
  const immediate = powerPath({ base, settings: { ...powerDefaults, delay: 0, utilization: 0 } })
  assert.equal(immediate[0].commissioned, 9)
  assert.equal(immediate[0].generation, 392)
})

test('minimum construction solves the requested boundary and detects an unreachable earlier gap', () => {
  const settings = { ...powerDefaults, delay: 5 }
  const answer = buildThresholds({ base, settings })
  assert.equal(answer.blocked, 2027)
  assert.equal(answer.annual, null)
  assert.ok(answer.double && answer.final)
  const run = (build: number) => powerPath({ base, settings: { ...settings, build } }).at(-1)!
  assert.ok(Math.abs(run(answer.final).available - run(answer.final).demand) < 1e-7)
  assert.ok(run(answer.final - 0.01).gap > 0)
  assert.ok(Math.abs(run(answer.double).available - run(answer.double).compute - 2 * base.demand) < 1e-7)
  const impossible = buildThresholds({ base, settings: { ...settings, utilization: 0 } })
  assert.equal(impossible.final, null)
})

test('shareable settings survive a round trip and invalid controls fall back to bounded values', () => {
  const settings = { ...powerDefaults, load: 20, build: 0, delay: 0, utilization: 30, growth: -1 }
  const url = new URL(powerLink({ iso: 'IND', settings }), 'https://doomanalysis.com')
  assert.equal(url.searchParams.get('country'), 'IND')
  assert.deepEqual(readPowerSettings({ query: url.searchParams }), settings)
  assert.deepEqual(
    readPowerSettings({ query: new URLSearchParams('delay=0.5&build=NaN&load=-10&utilization=101') }),
    powerDefaults,
  )
})

test('the inherited flow reconstructs historical capacity and holdout inputs stop at the origin', () => {
  const series: PowerReading[] = Array.from({ length: 11 }, (_, i) => ({
    year: 2010 + i,
    estimates: [],
    values: { capacity: 100 + 2 * i, generation: 400 + 6 * i, consumption: 390 + 6 * i, losses: 10 },
  }))
  const fitted = powerBase({ series, year: 2015 })!
  const path = electricityYears({
    base: { ...base, pipeline: fitted.pipeline },
    settings: { ...powerDefaults, build: fitted.pipeline },
    start: 2011,
    years: 5,
  })
  assert.ok(Math.abs(path[4].capacity - fitted.capacity) < 1e-8)
  const run = () => powerReplay({ countries: { AAA: series } }).cases.find((c) => c.horizon === 5 && c.year === 2015)!
  const earlier = run()
  series[10].values.capacity = 160
  assert.deepEqual(run().model, earlier.model)
  assert.notEqual(run().knownCapacity, earlier.knownCapacity)
  delete series[10].values.generation
  assert.equal(run(), undefined)
  assert.equal(powerBase({ series, year: 2020 }), undefined)
})

test('2025 EIA observations and WLD values reconcile before creating independently simulated balances', () => {
  assert.equal(power.source.sha256, 'd1830e20b062c8d67dc50c62117c5dc0fc73579ce57593c6bba77829a0b93b26')
  assert.equal(powerBases.WLD.capacity, 10512.010920683)
  assert.equal(powerBases.WLD.generation, 31827.216971378)
  assert.equal(powerBases.WLD.netImports, 0)
  assert.equal(powerBases.USA.capacity, 1283.1806)
  assert.equal(powerBases.NGA.generation, 42.702379969)
  assert.equal(powerBases.IND.capacity, 583.76644)
  assert.equal(power.countries.IND.find((r) => r.year === 2021)?.values.capacity, undefined)
  assert.equal(power.countries.NGA.at(-1)?.values.imports, undefined)
  assert.ok(Math.abs(powerBases.NGA.netImports + 2.31688) < 1e-10)
  assert.equal(usableFleet(power.countries.TON.at(-1)!), false)
  assert.equal(powerBases.TON, undefined)
  assert.equal(Object.keys(powerBases).length, 210)
  for (const baseline of Object.values(powerBases)) {
    assert.ok(baseline.capacity > 0 && baseline.demand > 0 && baseline.generation / baseline.capacity <= 8.76)
    const path = powerPath({ base: baseline })
    assert.equal(path.at(-1)?.year, 2050)
    assert.ok(path.every((r) => Object.values(r).every(Number.isFinite)))
  }
})

test('later observations preserve trend comparisons and the utilisation diagnostic', () => {
  const { cases, eligible } = powerReplay(power)
  assert.deepEqual(eligible, { 1: 2069, 3: 1652, 5: 1243 })
  assert.ok(!cases.some((c) => c.iso === 'WLD'))
  const sample = cases.filter((r) => r.horizon === 5)
  const score = powerScore({ cases: sample, key: 'generation' })!
  assert.equal(score.count, 1236)
  assert.equal(score.model.toFixed(5), '0.07734')
  assert.equal(score.repeat.toFixed(5), '0.15341')
  assert.equal(score.knownCapacity?.toFixed(5), '0.14452')
  const capacity = powerScore({ cases: sample, key: 'capacity' })!
  assert.ok(capacity.model > capacity.trend)
  assert.equal(powerScore({ cases: [], key: 'generation' }), undefined)
})

test('downloads preserve EIA gaps and separate actual values from retrospective tests', async () => {
  const observations = (await observedCSV().text()).trim().split('\r\n')
  assert.equal(observations.length, 5516)
  assert.ok(observations.find((r) => r.startsWith('NGA,2025,'))?.includes(',,2.31688,exports,1,'))
  assert.ok(observations.find((r) => r.startsWith('TON,2025,'))?.endsWith(',0,2026-11-19'))
  const replay = (await testCSV().text()).trim().split('\r\n')
  assert.equal(replay.length, 2 * (2064 + 1644 + 1236) + 1)
  assert.ok(replay.slice(1).every((row) => row.split(',').length === 9 && !row.includes('NaN')))
})
