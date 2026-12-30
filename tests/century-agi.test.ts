import assert from 'node:assert/strict'
import { test } from 'node:test'
import { agiOf, dangerIn, growthBy, spreadBy } from '../src/model/century/agi.ts'
import { drawsOf } from '../src/model/century/draws.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { stamp, stamps } from '../scripts/century/stamp.ts'

/** The rules and the limits: research/century/agi.md. Tests 33, 34, 35 and 38 need hundreds of futures: scripts/century/agi-runs.ts plays them and the guide gives the results. */
const setup = loadSetup({ from: 2025 })
const quantile = ({ values, part }: { values: number[]; part: number }): number => [...values].sort((a, b) => a - b)[Math.floor(part * values.length)]

test('the rules on numbers made up for the test', () => {
  for (const spread of [1, 3, 7, 20, 60]) {
    assert.equal(spreadBy({ since: -1, spread: spread }), 0, 'nothing a year before the arrival')
    assert.ok(Math.abs(spreadBy({ since: spread, spread: spread }) - 0.5) < 1e-3, `half after ${spread} years`)
    assert.ok(spreadBy({ since: 2 * spread, spread: spread }) > 0.9)
  }
  assert.deepEqual(growthBy({ spread: 7, yearsToPeak: 12 }), { share: 1, yearsToPeak: 12 })
  const [fast, slow] = [3, 28].map((spread) => growthBy({ spread: spread, yearsToPeak: 12 }))
  assert.ok(fast.share > 1 && fast.yearsToPeak === 8, 'power stations and plants have to be built')
  assert.ok(Math.abs(slow.share - 0.5) < 1e-9 && Math.abs(slow.yearsToPeak - 24) < 1e-9)
  // The chances of all years give back the chance of the century, and more than half of the danger comes before 2050.
  const left = ({ to }: { to: number }): number => Array.from({ length: to - 2025 }, (_, k) => dangerIn({ year: 2026 + k, from: 2026, century: 0.12 })).reduce((rest, chance) => rest * (1 - chance), 1)
  assert.ok(Math.abs(1 - left({ to: 2100 }) - 0.12) < 1e-9)
  assert.ok(Math.log(left({ to: 2049 })) / Math.log(left({ to: 2100 })) > 0.5, '36. half of the danger before 2050')
})

test('30: the futures with a drawn date and the past starts are what they were', () => {
  assert.equal(stamp(), stamps()['levels.json'])
})

test('37: the pace of the spread, as written', () => {
  const drawn = Array.from({ length: 4000 }, (_, k) => { const draws = drawsOf({ seed: k + 1 }); return agiOf({ uniform: (name) => draws.uniform(name, 0, 0) }).spread })
  for (const [part, years] of [[0.1, 3], [0.5, 7], [0.9, 20]] as const) assert.ok(Math.abs(quantile({ values: drawn, part: part }) - years) < 0.5, `${part}: ${quantile({ values: drawn, part: part })}`)
})

test('31, 32 and the rules of robots and unrest, on futures of the engine', () => {
  const gone: number[] = [], adds: number[] = [], robots: number[] = []
  for (let seed = 1; seed <= 24; seed++) {
    const draws = drawsOf({ seed: seed }), voice = setup.readings![Math.floor(draws.uniform('reading', 0, 0) * setup.readings!.length)], { spread } = agiOf({ uniform: (name) => draws.uniform(name, 0, 0) })
    const { share, yearsToPeak } = growthBy({ spread: spread, yearsToPeak: voice.growthBoost.yearsToPeak })
    adds.push(voice.growthBoost.explosive * Math.exp(0.35 * draws.normal('ai boost', 0, 0)) * share * (2 / yearsToPeak))
    const run = century({ setup: setup, seed: seed, to: 2060, quiet: true, work: 'agi', watch: ({ year, when, countries }) => {
      if (when !== 'end') return
      const { taken } = countries.find((c) => c.iso3 === 'USA')!
      if (year === 2026) assert.equal(taken.desks, 0, '32. no office job is gone at the end of 2026')
      if (year === 2027) gone.push(taken.desks)
    } })
    assert.equal(run.path, 'explosive')
    robots.push(run.events.find((event) => event.key === 'ai:robots')?.year ?? 2061)
  }
  assert.ok(quantile({ values: gone, part: 0.5 }) < 0.1, `32. ${quantile({ values: gone, part: 0.5 })} at the end of 2027`)
  assert.ok(quantile({ values: adds, part: 0.5 }) >= 0.3 && quantile({ values: adds, part: 0.5 }) <= 1, `31. ${quantile({ values: adds, part: 0.5 })} points in 2026`)
  assert.ok(quantile({ values: robots, part: 0.5 }) >= 2037 && quantile({ values: robots, part: 0.5 }) <= 2043, `robots in ${quantile({ values: robots, part: 0.5 })}`)
  // With every job kept nobody is out of work, and the AI is the same.
  let idle = 0
  const kept = century({ setup: setup, seed: 1, to: 2050, quiet: true, work: 'agi-kept', watch: ({ countries }) => { idle += countries.reduce((sum, c) => sum + c.idle.desks + c.idle.hands + c.untaxed + c.surplus, 0) } })
  assert.equal(idle, 0)
  assert.deepEqual(kept.world.map(({ ai }) => ai), century({ setup: setup, seed: 1, to: 2050, quiet: true, work: 'agi' }).world.map(({ ai }) => ai))
})
