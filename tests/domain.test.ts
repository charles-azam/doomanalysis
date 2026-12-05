import test from 'node:test'
import assert from 'node:assert/strict'
import { domains } from '../src/data/domains.ts'
import { robotDefaults, robotFigures, robots } from '../src/data/domains/robots.ts'
import { domainOrder, links } from '../src/data/links.ts'
import { domainProblems, formatQuantity, formatShare, robotNeeds, wikipediaRevisionUrl, type Domain, type Link, type Need } from '../src/model/domain.ts'

const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9 * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`)

/** A mock domain with one Wikipedia fact, one outside fact, one input, one question and two links. */
const mock: Domain = {
  id: 'robots',
  name: 'Mock robots',
  facts: [
    { id: 'mass', label: 'Mass', value: 50, unit: 'kg', written: '50 kg', text: 'A mock robot weighs 50 kg.', source: { kind: 'wikipedia', article: 'Mock robot', revision: 123, date: '2026-01-01' } },
    { id: 'power', label: 'Power', value: 100, unit: 'W', written: '100 W', text: 'The maker says it draws 100 W.', source: { kind: 'other', name: 'Maker', url: 'https://example.org/robot', date: '2026-01-01' } },
  ],
  inputs: [{ id: 'copperKg', label: 'Copper', unit: 'kg', min: 1, max: 50, step: 1, log: false, initial: 5, basis: 'Assumed', factIds: ['mass'], marks: [{ value: 50, label: 'Its whole mass' }] }],
  questions: [{ id: 'many', statement: 'More than 1 million mock robots are built before 2030.', factIds: ['mass', 'power'], answers: [{ model: 'Mock model', date: '2026-01-02', yes: 0.2 }] }],
}
const mockLinks: Link[] = [
  { id: 'needs_energy', from: 'energy', to: 'robots', kind: 'needs', label: 'Runs on electricity', answers: [] },
  { id: 'lowers_pandemics', from: 'robots', to: 'pandemics', kind: 'lowers', label: 'Robots nurse the sick', ifEvent: 'A billion robots exist by 2050.', thenEvent: 'A pandemic kills 1% of humanity by 2100.', answers: [{ model: 'Mock model', date: '2026-01-02', withEvent: 0.1, withoutEvent: 0.2 }] },
]

test('mock data: the robot arithmetic, the checks and the formats, end to end', () => {
  assert.deepEqual(domainProblems({ domain: mock, links: mockLinks }), [])

  // 100 million robots by 2036, 5 kg of copper, 2 kWh a day and 100 W each, in a world that builds
  // 50 million vehicles, produces 20 Mt of copper, uses 20,000 TWh and whose data centres use 876 TWh (100 GW).
  const needs = robotNeeds({ inputs: { robots: 1e8, byYear: 2036, copperKg: 5, kwhPerDay: 2, computeWatts: 100 }, figures: { vehiclesBuilt: 50e6, copperMinedMt: 20, electricityTwh: 20_000, dataCentreTwh: 876 } })
  const need = (id: string): Need => needs.find((n) => n.id === id) as Need
  assert.deepEqual(needs.map((n) => n.id), ['build', 'copper', 'electricity', 'compute'])
  close(need('build').value, 1e7)
  close(need('build').share, 0.2)
  close(need('copper').value, 0.5)
  close(need('copper').share, 0.025)
  close(need('electricity').value, 73)
  close(need('electricity').share, 73 / 20_000)
  close(need('compute').value, 10)
  close(need('compute').share, 0.1)
  assert.equal(need('copper').domain, 'materials')
  assert.equal(need('electricity').domain, 'energy')
  assert.equal(need('compute').domain, 'compute')
  assert.equal(need('copper').working, '100 million × 5 kg = 0.5 Mt · 20 Mt produced in 2024')

  // Each kind of mistake is named.
  const broken: Domain = {
    ...mock,
    facts: [{ ...mock.facts[0], written: '60 kg' }, { ...mock.facts[1], source: { kind: 'other', name: 'Maker', url: 'robot.html', date: '2026-01-01' } }, mock.facts[0]],
    inputs: [{ ...mock.inputs[0], initial: 80, factIds: ['missing'] }],
    questions: [{ ...mock.questions[0], answers: [{ model: 'Mock model', date: '2026-01-02', yes: 1.2 }] }],
  }
  const brokenLinks: Link[] = [{ ...mockLinks[1], ifEvent: undefined }, { ...mockLinks[0], to: 'energy' }]
  const problems = domainProblems({ domain: broken, links: brokenLinks })
  for (const expected of ['"60 kg" is not in its text', 'fact power has no source link', 'fact mass appears twice', 'input copperKg uses unknown fact missing', 'input copperKg starts outside its range', 'answered outside [0, 1]', 'is judged but has no events', 'points at itself']) {
    assert.ok(problems.some((problem) => problem.includes(expected)), `missing problem: ${expected}`)
  }

  assert.equal(formatQuantity({ value: 4_663_698 }), '4.7 million')
  assert.equal(formatQuantity({ value: 1e9 }), '1 billion')
  assert.equal(formatQuantity({ value: 41_666_667 }), '41.7 million')
  assert.equal(formatQuantity({ value: 24_398 }), '24,398')
  assert.equal(formatQuantity({ value: 839.5 }), '840')
  assert.equal(formatQuantity({ value: 0.0057 }), '0.0057')
  assert.equal(formatShare({ share: 0.263 }), '26% of')
  assert.equal(formatShare({ share: 0.034 }), '3.4% of')
  assert.equal(formatShare({ share: 2.74 }), '2.7 times')
  assert.equal(formatShare({ share: 0.00004 }), 'under 0.01% of')
  assert.equal(wikipediaRevisionUrl({ source: { kind: 'wikipedia', article: 'Optimus (robot)', revision: 7, date: '2026-01-01' } }), 'https://en.wikipedia.org/w/index.php?title=Optimus_(robot)&oldid=7')
})

test('real data: every domain is sound, and every figure is written in its quoted sentence', () => {
  for (const domain of domains) assert.deepEqual(domainProblems({ domain: domain, links: links }), [], domain.id)
  assert.equal(new Set(links.map((link) => link.id)).size, links.length)
  for (const link of links) assert.ok(domainOrder.includes(link.from) && domainOrder.includes(link.to), link.id)
})

test('real data: robots start from their facts and give the expected orders of magnitude', () => {
  for (const input of robots.inputs) assert.equal(robotDefaults[input.id as keyof typeof robotDefaults], input.initial, input.id)
  const needs = robotNeeds({ inputs: robotDefaults, figures: robotFigures })
  for (const need of needs) {
    assert.ok(Number.isFinite(need.share) && need.share > 0, need.id)
    for (const id of need.factIds) assert.ok(robots.facts.some((fact) => fact.id === id), `${need.id} uses ${id}`)
  }
  // One billion robots by 2050, at one 2.3 kWh charge a day: 839.5 TWh a year, 3.4% of the 24,398 TWh used in 2022.
  close((needs.find((need) => need.id === 'electricity') as Need).value, 839.5)
  // Their 130 W computers draw 130 GW; data centres averaged 415 TWh ÷ 8,760 h = 47.4 GW in 2024.
  close((needs.find((need) => need.id === 'compute') as Need).share, 130 / ((415 * 1000) / 8760))
  assert.ok(robots.facts.filter((fact) => fact.source.kind === 'wikipedia').length > robots.facts.length / 2, 'most facts come from Wikipedia')
})
