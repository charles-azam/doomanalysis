import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from '../src/atlas/data.ts'
import { eu27, grains, type GrainBalance, type ReserveData } from '../src/atlas/reserves.ts'
import { population } from '../src/atlas/population.ts'
import { analogues, areasFor, assess, experiment, grainPlan, grainRun, policies, replayLink } from '../src/simulation/doom.ts'
import { expand, readSetup } from '../src/simulation/editions.ts'
import { simulate } from '../src/simulation/solve.ts'
import { adaptive } from '../src/simulation/types.ts'
import { worldInputs } from '../src/simulation/world.ts'

test('one small crop or one recovered year fails the nine conditions, an exact fifth qualifies', () => {
  const series = (use: number): GrainBalance[] =>
    Array.from({ length: 6 }, (_, i) => ({
      year: 2000 + i,
      production: 0,
      imports: 0,
      exports: 0,
      opening: 0,
      closing: 0,
      use: i < 3 ? use : use * 0.8,
    }))
  const country = () => ({ maize: series(1000), rice: series(5), wheat: series(100) })
  const sample: ReserveData = {
    countries: { AAA: country(), BBB: country(), CCC: country(), DDD: country() },
    names: {},
    source: { release: '', retrieved: '', url: '', sha256: '', status: '' },
  }
  sample.countries.BBB.wheat![3].use = 81
  sample.countries.CCC.maize![4].use = 1000
  sample.countries.CCC.wheat![4].use = 100
  sample.countries.DDD.rice!.splice(1, 1)
  assert.deepEqual(analogues({ data: sample })[0], { start: 2000, n: 3, all: ['AAA'], byGrain: { rice: 3, wheat: 1, maize: 2 } })
})

const world = worldInputs()
const projected = population.countries.WLD.series.find((r) => r.year === 2030)!.population
const areas = areasFor({ world })
test('UN geography counts the EU once and excludes unused or unavailable grains', () => {
  assert.equal(areas.length, 93)
  assert.equal(areas.find((a) => a.iso === 'EU27')?.residents, 444782383)
  assert.equal(areas.filter((a) => eu27.includes(a.iso)).length, 0)
  assert.ok(!areas.find((a) => a.iso === 'SDN'))
  assert.equal(new Set(areas.map((a) => a.iso)).size, areas.length)
  assert.equal(
    areas.reduce((s, a) => s + a.residents, 0),
    8171108518,
  )
  assert.equal(projected, 8569124911)
})

test('compressed global settings reproduce grain ledgers from the full simulator', () => {
  const plan = grainPlan({ cut: 40, rules: adaptive })
  const url = new URL(replayLink({ plan }), 'https://doomanalysis.com')
  assert.equal(url.pathname, '/simulate/')
  const setup = readSetup({ query: url.search, world })
  assert.equal(setup.warning, undefined)
  assert.equal(setup.focus, 'KEN')
  assert.equal(setup.year, 2029)
  assert.equal(setup.custom, true)
  assert.deepEqual(setup.plan.shocks, plan.shocks)
  const full = simulate({ world, plan: expand({ world, plan: setup.plan }) })
  const short = grainRun({ world, plan })
  for (const key of grains) assert.deepEqual(short[key], full[key].slice(0, 10))
  const result = assess({ areas, run: short })
  assert.equal(result.people, 5875581789)
  assert.equal(result.n, 67)
  assert.equal(result.timeline[5].belowUse, 0)
  assert.equal(result.timeline[9].belowStock, 53)
  for (const key of grains) assert.ok(result.byGrain[key] >= result.people)
  assert.throws(() => grainRun({ world, plan: { ...plan, rules: { ...adaptive, fertilizer: 0.1 } } }))
  short.wheat[2].rows.IND.shortfall = 0
  const corrected = assess({ areas, run: short })
  assert.equal(corrected.n, result.n - 1)
  assert.equal(corrected.people, result.people - areas.find((a) => a.iso === 'IND')!.residents)
})

test('the first grid crossing compares against world population and the historical comparison stays separate', () => {
  const { grid } = experiment({ world })
  const first = policies.map((_, i) => grid.find((row) => row.results[i].people * 2 >= projected)?.cut)
  assert.deepEqual(first, [50, 50, 40, 40])
  const windows = analogues({ data: load<ReserveData>('reserves') })
  assert.equal(
    windows.reduce((n, r) => n + r.n, 0),
    1817,
  )
  assert.equal(windows.flatMap((r) => r.all).length, 0)
  assert.deepEqual(
    grains.map((key) => windows.reduce((n, r) => n + r.byGrain[key], 0)),
    [24, 70, 51],
  )
})
