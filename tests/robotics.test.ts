import assert from 'node:assert/strict'
import test from 'node:test'
import { deployments, firstHalf, profiles, productExamples, market, sources, target, vendors } from '../src/data/robotics.ts'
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
  assert.deepEqual(rows.map(row => row.growth), ['≈44.0%'])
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

test('market exports keep application estimates and vendor shares in their own periods', async () => {
  const { GET } = await import('../src/pages/technologies/robotics/data.json.ts')
  const { GET: markdown } = await import('../src/pages/technologies/robotics/notes.md.ts')
  const data = await GET().json()
  const notes = await markdown().text()
  const { shipmentComparison } = await import('../src/model/robotics-research.ts')
  assert.deepEqual(shipmentComparison.map(row => row.change), ['<−14.2', '−4.9', '+15.4', '—', '≈0', '—'])
  assert.deepEqual(shipmentComparison.map(row => row.start), [43, 31, 4.4, null, 5, null])
  for (const row of shipmentComparison) {
    if (row.start !== null) assert.ok(notes.includes(row.name + ' ' + row.prior))
  }
  assert.deepEqual(data.globalHumanoidMarketH1_2026, firstHalf)
  assert.deepEqual(data.vendorNotesQ3_2026, profiles)
  assert.deepEqual(data.productExamples, productExamples)
  const estimates = data.globalHumanoidShipmentSharesQ3_2026.estimates
  assert.deepEqual(estimates.byMaker.map((row: {approxUnits:number}) => row.approxUnits), [4600, 4200, 3200, 850, 800, 2400])
  assert.ok(notes.includes(estimates.method))
  for (const { name, approxUnits } of shipmentComparison) {
    assert.ok(notes.includes('≈' + approxUnits.toLocaleString('en-US') + ' units'))
    if (name === 'Others') continue
    const model = productExamples[name]
    assert.ok(notes.includes(model.capability) && notes.includes(model.heightMm + ' mm'))
    for (const link of [model.url, model.heightSource, model.taskSource]) {
      assert.equal(new URL(link).protocol, 'https:')
      assert.ok(notes.includes(link))
    }
  }
  assert.ok(notes.includes(firstHalf.source))
  assert.deepEqual(firstHalf.demand.map(d => d.qualifier + d.share), ['>60', '≈19', '13', '5'])
  for (const { name } of market) assert.ok(profiles[name] && notes.includes(profiles[name]))
  for (const d of firstHalf.demand) assert.ok(notes.includes(d.sector + ' ' + d.qualifier + d.share + '%'))
})

test('factory reports preserve cumulative production, dated line results and their sources in both downloads', async () => {
  const { GET } = await import('../src/pages/technologies/robotics/data.json.ts')
  const { GET: markdown } = await import('../src/pages/technologies/robotics/notes.md.ts')
  const { factoryReports } = await import('../src/data/robot-research.ts')
  const { agibot, figure } = factoryReports
  const data = await GET().json()
  const notes = await markdown().text()
  assert.deepEqual(data.factoryReports, factoryReports)
  assert.deepEqual(agibot.milestones.map(m => m.robots), [1000, 5000, 10000, 15000, 20000])
  for (const { month, robots, source } of agibot.milestones) {
    assert.ok(notes.includes(month + ' · ' + robots.toLocaleString('en-US') + '](' + data.references[source] + ')'))
  }
  assert.ok(notes.includes(figure.scope + '](' + data.references[figure.source] + ')'))
  for (const [label, result] of figure.results) assert.ok(notes.includes(label + ' · ' + result))
  assert.ok(notes.includes(figure.reading))
  assert.equal(data.illustrativeFleetScenarios.projections.length, 1)
})

test('manufacturing inputs count new robots only', async () => {
  const { requirements, projections } = await import('../src/model/robotics-research.ts')
  const annual = projections[0].shipped2050
  assert.equal(requirements[0].motors, annual * 23)
  assert.equal(Math.round(requirements[1].magnetTonnes), Math.round(annual * 43 * 10 / 1e6))
})

test('ChatGPT exports include cited components, and measured results', async () => {
  const { GET } = await import('../src/pages/technologies/robotics/data.json.ts')
  const { GET: markdown } = await import('../src/pages/technologies/robotics/notes.md.ts')
  const { references, components, evidence } = await import('../src/data/robotics.ts')
  const notes = await markdown().text()
  const data = await GET().json()
  for (const url of Object.values(references)) assert.ok(notes.includes(url), url)
  assert.deepEqual(data.engineering.components, components)
  assert.deepEqual(data.engineering.evidence, evidence)
})
