import assert from 'node:assert/strict'
import test from 'node:test'
import { deployments, market, sources, target, vendors } from '../src/data/robotics.ts'
import { fleetAt, requiredGrowth } from '../src/model/robotics.ts'

test('retire machines after their last year of service and solve for growth', () => {
  const scenario = { base: { year: 2000, units: 10 }, end: 2002, life: 2 }
  assert.deepEqual(fleetAt({ ...scenario, growth: 1 }), { fleet: 60, shipped: 40 })
  assert.deepEqual(fleetAt({ ...scenario, growth: 0, life: 10 }), { fleet: 30, shipped: 10 })
  assert.equal(requiredGrowth({ ...scenario, target: 20 }), 0)
  assert.ok(Math.abs(requiredGrowth({ ...scenario, target: 120 }) - 2) < 1e-10)
  assert.throws(() => requiredGrowth({ ...scenario, end: 2000, target: 20 }), RangeError)
  assert.throws(() => fleetAt({ ...scenario, life: 0, growth: 1 }), RangeError)
})

test('growth needed for a fixed fleet depends on lifetimes and start year', () => {
  const scale = { base: { year: 2025, units: 15_000 }, end: 2050, life: 10 }
  const growth = requiredGrowth({ ...scale, target })
  const { fleet, shipped } = fleetAt({ ...scale, growth })
  assert.equal(Math.round(growth * 1000), 493)
  assert.equal(Math.round(shipped), 336_267_757)
  assert.equal(Math.round(fleet), target)
  assert.ok(fleetAt({ ...scale, growth: growth - 0.00001 }).fleet < target)
  assert.ok(requiredGrowth({ ...scale, life: 5, target }) > growth)
  for (const year of [2025, 2030, 2035]) {
    const rate = requiredGrowth({ ...scale, base: { ...scale.base, year }, target })
    const lastYear = 15_000 * (1 + rate) ** (2050 - year)
    const sum = lastYear * (1 - (1 + rate) ** -10) / (1 - 1 / (1 + rate))
    assert.equal(Math.round(sum), target)
    if (year === 2035) {
      assert.equal(Math.round(rate * 1000), 1003)
      assert.equal(fleetAt({ ...scale, base: { ...scale.base, year }, growth: 1 }).fleet, 15_000 * (2 ** 16 - 2 ** 6))
    }
  }
})

test('research notes and page share the rounded 2026 scenario and the unrounded threshold', async () => {
  const { currentScale, rows, threshold } = await import('../src/model/robotics-research.ts')
  const { GET } = await import('../src/pages/technologies/robotics/notes.md.ts')
  assert.deepEqual(currentScale.base, { year: 2026, units: 50_000 })
  assert.equal(Math.round(threshold * 1000), 440)
  const cohortSum = Array.from({ length: 10 }, (_, i) => 50_000 * (1 + threshold) ** (15 + i))
    .reduce((sum, units) => sum + units, 0)
  assert.equal(Math.round(cohortSum), target)
  assert.deepEqual(rows[1], { growth: '30%', early: '2.13M', late: '109M', annual: '27.1M' })
  const notes = await GET().text()
  for (const { growth, early, late, annual } of rows) assert.ok(notes.includes(`| ${growth} | ${early} | ${late} | ${annual} |`))
  for (const source of Object.values(sources)) assert.ok(notes.includes(source))
  for (const { name, share } of market) assert.ok(notes.includes(name + ' ' + share.toFixed(1) + '%'))
})

test('global shipment shares include the balance outside the five leaders', () => {
  assert.deepEqual(vendors.map(({ share }) => share), [28.8, 26.1, 19.8, 5.3, 5])
  assert.equal(market.at(-1)?.share, 15)
  assert.equal(market.reduce((sum, { share }) => sum + share, 0), 100)
})

test('the download carries the same sources, results and full-precision scenarios', async () => {
  const { GET } = await import('../src/pages/technologies/robotics/data.json.ts')
  const { currentScale, projections } = await import('../src/model/robotics-research.ts')
  const data = await GET().json()
  assert.deepEqual(data.illustrativeFleetScenarios.assumptions, currentScale)
  assert.deepEqual(data.illustrativeFleetScenarios.projections, projections)
  assert.deepEqual(data.deployments, deployments)
  assert.deepEqual(data.globalHumanoidShipmentSharesQ3_2026.vendors, market)
  for (const { source } of deployments) assert.equal(new URL(data.references[source]).protocol, 'https:')
  assert.equal(data.references[data.globalHumanoidShipmentSharesQ3_2026.source], sources.tracker)
})

test('the capability curves interpolate the assumptions, with identical task hours in both SI paths', async () => {
  const { scenarios } = await import('../src/model/robotics-research.ts')
  const [stall, steady, software, factories] = scenarios
  assert.deepEqual(software.knots, factories.knots)
  assert.deepEqual(steady.years.slice(0, 10), software.years.slice(0, 10))
  assert.deepEqual(stall.years.slice(0, 10), factories.years.slice(0, 10))
  assert.equal(software.years.find(({ year }) => year === 2037)?.hours, 3.2)
  assert.equal(factories.years.find(({ year }) => year === 2045)?.hours, 6)
  for (const { knots, years } of scenarios) {
    assert.equal(years.length, 25)
    for (const { year, hours } of knots) assert.equal(years[year - 2026].hours, hours)
    for (const point of years) assert.ok(point.hours >= 0 && point.hours <= 8)
  }
})

test('SI alone changes useful work while accelerated production changes the fleet only from 2041', async () => {
  const { scenarios, currentScale } = await import('../src/model/robotics-research.ts')
  const [stall, steady, software, factories] = scenarios
  assert.deepEqual(steady.years.map((p) => p.fleet), software.years.map((p) => p.fleet))
  assert.deepEqual(software.years.slice(0, 15), factories.years.slice(0, 15))
  assert.ok(factories.years[15].fleet > software.years[15].fleet)
  assert.equal(Math.round(steady.last.fleet), Math.round(fleetAt({ ...currentScale, growth: 0.3 }).fleet))
  assert.equal(Math.round(stall.last.fleet), Math.round(50_000 * 1.3 ** 9 * 10))
  assert.equal(Math.round(factories.last.fleet), Math.round(50_000 * 1.3 ** 14 * 3 * (1.5 ** 10 - 1)))
  assert.equal(software.last.electricityTWh, steady.last.electricityTWh)
  assert.ok(Math.abs(software.last.workYears / steady.last.workYears - 7 / 4) < 1e-10)
  assert.equal(Math.round(factories.last.workYears), 146_416_979)
  assert.equal(Math.round(factories.last.electricityTWh), 167)
})

test('manufacturing inputs count new robots only and the warehouse deducts support once', async () => {
  const { requirements, projections, siteCases } = await import('../src/model/robotics-research.ts')
  const annual = projections[3].shipped2050
  assert.equal(requirements[0].motors, annual * 23)
  assert.equal(Math.round(requirements[1].magnetTonnes), Math.round(annual * 43 * 10 / 1e6))
  assert.deepEqual(siteCases.map((item) => item.weeklyHours), [100, 600])
  assert.deepEqual(siteCases.map((item) => item.positions), [2.5, 15])
  assert.deepEqual(siteCases.map((item) => item.labourBudgetUSD), [5_000, 30_000])
})

test('ChatGPT exports include cited components, chart values and the fixed-output example', async () => {
  const { GET } = await import('../src/pages/technologies/robotics/data.json.ts')
  const { GET: markdown } = await import('../src/pages/technologies/robotics/notes.md.ts')
  const { references, components, evidence } = await import('../src/data/robotics.ts')
  const { scenarios, outcomes, siteCases } = await import('../src/model/robotics-research.ts')
  const notes = await markdown().text()
  const data = await GET().json()
  for (const url of Object.values(references)) assert.ok(notes.includes(url), url)
  for (const { workYears, world, value } of outcomes) {
    for (const metric of [workYears, world, value]) assert.ok(notes.includes(metric))
  }
  assert.deepEqual(data.engineering.components, components)
  assert.deepEqual(data.engineering.evidence, evidence)
  assert.deepEqual(data.illustrativeWorkScenarios.scenarios, scenarios)
  assert.deepEqual(data.illustrativeWorkScenarios.fixedOutputExample.siteCases, siteCases)
})
