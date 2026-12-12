import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from '../src/atlas/data.ts'
import { phaseout, fuelKeys, type OilData } from '../src/simulation/oil.ts'
import { expand, packed, readSetup } from '../src/simulation/editions.ts'
import { worldInputs } from '../src/simulation/world.ts'
import { isGrain } from '../src/simulation/types.ts'
import {
  another,
  cast,
  episodes,
  opening,
  playback,
  readVisit,
  report,
  storyPlan,
  total,
  visitURL,
  years,
} from '../src/simulation/stories.ts'

test('numbered URLs preserve all choices, the chapter and a pinned area', () => {
  const visit = { id: 1000, step: 4, choices: 29, follow: 'EU27' }
  assert.deepEqual(readVisit(new URL(visitURL(visit), 'https://example.org').search), visit)
  assert.deepEqual(readVisit('?future=-1&chapter=5.5&choices=32&follow=__proto__'), opening)
})
test('all plans are distinct, valid and reversible, including the global oil embargo', () => {
  const world = worldInputs()
  const seen = new Set<string>()
  for (let id = 1; id <= total; id++) {
    const visit = { ...opening, id }
    const list = cast(id)
    assert.equal(new Set(list.map((e) => e.to)).size, years.length)
    assert.equal(new Set(list.map((e) => e.key)).size, years.length)
    assert.ok(isGrain(list[4].key))
    const plan = storyPlan(visit)
    seen.add(packed(plan))
    expand({ world, plan })
    const removed = storyPlan({ ...visit, choices: 31 })
    expand({ world, plan: removed })
    assert.equal(plan.shocks.length - removed.shocks.length, 5)
    for (const random of [0, 0.5, 0.999999]) {
      const next = another({ id, step: 2, random })
      assert.ok(next > 0 && next <= total && next !== id)
      assert.notEqual(cast(next)[0].key, list[2].key)
    }
  }
  assert.equal(seen.size, total)
})
test('each opening and every chapter has a real route and reopens the same model', () => {
  const world = worldInputs()
  for (let id = 1; id <= episodes.length; id++) {
    const play = playback({ world, visit: { ...opening, id } })
    for (const [step, year] of years.entries()) {
      const d = report({ world, play, visit: { ...opening, id, step, follow: 'FRA' } })
      assert.equal(d.local.iso, 'FRA')
      assert.equal(d.year, year)
      assert.ok(d.share > 0 && d.share <= 1.000001)
      assert.ok(d.others.length >= 3)
      const parsed = readSetup({ world, query: d.main.split('?')[1] })
      assert.equal(parsed.warning, undefined)
      assert.equal(parsed.focus, d.e.to)
      assert.equal(parsed.market, d.key)
      assert.equal(parsed.year, year)
      assert.equal(packed(parsed.plan), packed(play.plan))
      assert.deepEqual(parsed.plan.rules, play.plan.rules)
      assert.equal(parsed.plan.seed, play.plan.seed)
    }
  }
})
test('Kenyan harvest and use gap rise together, the single change has a reproducible effect', () => {
  const world = worldInputs()
  const read = (choices: number) => {
    const visit = { ...opening, choices }
    return report({ world, visit, play: playback({ world, visit }) })
  }
  const d = read(0)
  assert.ok(d.row.production > d.last.production)
  assert.equal(Math.round(d.row.shortfall), 220496)
  assert.equal(Math.round(d.last.shortfall), 60343)
  assert.equal(Math.round(read(1).row.shortfall), 50922)
  assert.deepEqual(d.row, read(16).row)
})
test('removing all oil trade cuts all crude imports but does not touch unmodelled fuel uses', () => {
  const world = worldInputs()
  for (const choices of [0, 1]) {
    const visit = { ...opening, id: 14, choices }
    const play = playback({ world, visit })
    const d = report({ world, visit, play })
    assert.equal(d.key, 'oil')
    assert.equal(d.row.shortfall, choices ? 0 : d.base.imports)
    assert.equal(d.row.imports, choices ? d.base.imports : 0)
  }
})
test('EIA fuel components reconcile independently and removal never double counts', () => {
  const { series } = load<OilData>('oil')
  assert.equal(Object.keys(series).length, 26)
  for (let year = 2000; year <= 2025; year++) {
    const row = series[year]
    assert.ok(fuelKeys.every((k) => row[k] > 0))
    const all = phaseout({ row, removed: fuelKeys })
    assert.ok(Math.abs(all.residual) < 0.5)
    assert.equal(all.remaining, 0)
    assert.equal(all.share, 1)
    assert.equal(phaseout({ row, removed: [] }).lost, 0)
    assert.equal(phaseout({ row, removed: ['gasoline', 'gasoline'] }).lost, row.gasoline)
  }
})
