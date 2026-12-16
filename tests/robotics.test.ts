import assert from 'node:assert/strict'
import test from 'node:test'
import { scale, shift, target } from '../src/data/robotics.ts'
import { assistance, fleetAt, requiredGrowth } from '../src/model/robotics.ts'

test('retire machines after their last year of service and solve for growth', () => {
  const scenario = { base: { year: 2000, units: 10 }, end: 2002, life: 2 }
  assert.deepEqual(fleetAt({ ...scenario, growth: 1 }), { fleet: 60, shipped: 40 })
  assert.deepEqual(fleetAt({ ...scenario, growth: 0, life: 10 }), { fleet: 30, shipped: 10 })
  assert.equal(requiredGrowth({ ...scenario, target: 20 }), 0)
  assert.ok(Math.abs(requiredGrowth({ ...scenario, target: 120 }) - 2) < 1e-10)
  assert.throws(() => requiredGrowth({ ...scenario, end: 2000, target: 20 }), RangeError)
  assert.throws(() => fleetAt({ ...scenario, life: 0, growth: 1 }), RangeError)
})

test('help per failure counts only the attempts that require a person', () => {
  assert.deepEqual(assistance({ attempts: 20, minutesPerCall: 3, success: 0.75 }), { calls: 5, minutes: 15 })
  assert.equal(assistance({ ...shift, success: 1 }).minutes, 0)
  assert.throws(() => assistance({ ...shift, success: 1.1 }), RangeError)
  assert.deepEqual([0.96, 0.99, 0.999].map((success) => Math.round(assistance({ ...shift, success }).minutes)), [200, 50, 5])
})

test('robotics page uses ten surviving cohorts and one billion in service', () => {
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
  const { reading, sources } = await import('../src/data/robotics.ts')
  assert.deepEqual(currentScale.base, { year: 2026, units: 50_000 })
  assert.equal(Math.round(threshold * 1000), 440)
  const cohortSum = Array.from({ length: 10 }, (_, i) => 50_000 * (1 + threshold) ** (15 + i))
    .reduce((sum, units) => sum + units, 0)
  assert.equal(Math.round(cohortSum), target)
  assert.deepEqual(rows[1], { growth: '30%', early: '2.13M', late: '109M', annual: '27.1M' })
  const notes = await GET().text()
  for (const { growth, early, late, annual } of rows) assert.ok(notes.includes(`| ${growth} | ${early} | ${late} | ${annual} |`))
  for (const { question } of reading) assert.ok(notes.includes(question))
  for (const source of Object.values(sources)) assert.ok(notes.includes(source))
})

test('the robotics reference library keeps working links from company to technology and back', async () => {
  const { companies, commitments, machines, deployments, constraints, references, topics, milestones } = await import('../src/data/robotics/library.ts')
  const { reading, vendors } = await import('../src/data/robotics.ts')
  for (const list of [companies, commitments, machines, deployments, constraints, topics, milestones]) {
    const ids = list.map((item) => 'id' in item ? item.id : item.topic)
    assert.equal(new Set(ids).size, ids.length)
  }
  for (const item of [...machines, ...deployments, ...commitments]) {
    assert.ok(companies.some((company) => company.id === item.maker))
  }
  for (const item of [...companies, ...machines, ...deployments, ...commitments, ...milestones]) {
    assert.equal(new URL(references[item.source]).protocol, 'https:')
  }
  for (const vendor of vendors) assert.ok(companies.some((entry) => entry.name === vendor.name))
  assert.deepEqual(topics.map((entry) => entry.subject), reading)
  for (const entry of topics) {
    assert.ok(companies.some((company) => company.topics.some((key) => key === entry.id)))
    assert.ok(constraints.some((constraint) => constraint.topic === entry.id))
    for (const key of entry.related) assert.ok(topics.some((other) => other.id === key))
  }
})

test('the JSON export separates claims, evidence and illustrative scenarios', async () => {
  const { GET } = await import('../src/pages/technologies/robotics/data.json.ts')
  const data = await GET().json()
  assert.equal(data.illustrativeFleetScenarios.assumptions.base.units, 50_000)
  assert.ok(data.commitments.every((entry: { resolve: string }) => entry.resolve.length))
  assert.ok(data.deployments.every((entry: { unknown: string }) => entry.unknown.length))
  assert.ok(data.milestones.every((entry: { date: string }) => entry.date))
})
