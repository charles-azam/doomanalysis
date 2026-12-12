import test from 'node:test'
import assert from 'node:assert/strict'
import { replayTotals, frame, populationAt, sample, simulate, type Atlas, type Place } from '../src/cinema/model.ts'
import { archive, plots, unfold } from '../src/cinema/reels.ts'
import { cinemaInputs, jointCoverage } from '../src/cinema/inputs.ts'
import { analogues } from '../src/cinema/analogues.ts'
import type { Scene } from '../src/cinema/story.ts'

const event: Scene = {
  iso: 'AAA',
  motif: 'port',
  headline: 'Test',
  story: 'Test',
  measure: '1001',
  change: -25,
  year: 2027,
  thread: 'Sample',
  chapter: 1,
}
function mock(): Atlas {
  const producer: Place = { iso: 'AAA', name: 'A', url: '/a/', pop: [100, 160, 120, 110], diet: [-5], income: [1] }
  return {
    places: { AAA: producer, BBB: { ...producer, iso: 'BBB', income: [-5] }, CCC: { iso: 'CCC', name: 'C', url: '/c/', income: [-10] } },
    markets: {},
    goods: { '1001': 'Wheat' },
    routes: {
      AAA1001: {
        origin: 'AAA',
        code: '1001',
        total: 200,
        buyers: [
          ['BBB', 120, 300],
          ['CCC', 80, 80],
        ],
      },
    },
  }
}
test('An export cut changes bilateral values for one year, keeping other measures independent', () => {
  const atlas = mock()
  const f = frame({ atlas, scene: event, source: 2011 })
  assert.equal(f.rows.BBB.flow, -30)
  assert.equal(f.rows.BBB.share, -10)
  assert.equal(f.rows.CCC.flow, -20)
  assert.equal(f.rows.CCC.share, -25)
  assert.equal(f.rows.AAA.income, 1)
  assert.equal(f.rows.CCC.diet, undefined)
  assert.equal(f.both, 1)
  assert.equal(f.sample, 2)
  assert.equal(f.people, 130)
  const local = frame({ atlas, scene: { ...event, measure: 'income', change: -5, year: 2028 }, source: 2011 })
  assert.equal(local.both, 2)
  assert.equal(local.people, 280)
  assert.equal(local.rows.BBB.flow, undefined)
  assert.equal(atlas.places.AAA.income![0], 1)
  assert.equal(frame({ atlas, scene: { ...event, iso: 'CCC', measure: 'diet' }, source: 2011 }).rows.CCC.diet, undefined)
})
test('Straight lines respect population knots and missing series', () => {
  const { AAA, CCC } = mock().places
  assert.deepEqual(
    [2026, 2030, 2035, 2040, 2050].map((year) => populationAt({ place: AAA, year })),
    [120, 160, 140, 120, 110],
  )
  assert.equal(populationAt({ place: CCC, year: 2030 }), undefined)
})
test('Each numbered film uses a distinct combination, with a reproducible 24-year path', () => {
  const atlas = cinemaInputs({ plots })
  const matches = analogues({ plots })
  const places = Object.values(atlas.places)
  const { reels, counts, histogram } = archive({ places })
  assert.equal(reels.length, 100)
  assert.equal(new Set(reels.map((r) => r.title)).size, 100)
  assert.equal(new Set(reels.map((r) => r.seed)).size, 100)
  assert.equal(new Set(reels.map((r) => [...r.threads].sort().join(','))).size, 100)
  assert.equal(new Set(reels.flatMap((r) => r.threads)).size, plots.length)
  assert.equal(new Set(plots.flatMap((p) => p.scenes.map((s) => s[2]))).size, 426)
  assert.equal(
    histogram.reduce((a, b) => a + b),
    4096,
  )
  assert.equal(
    counts.reduce((a, b) => a + b),
    7,
  )
  const coverage = jointCoverage()
  assert.equal(coverage.n, 2449)
  assert.equal(coverage.joint, 10)
  assert.deepEqual(coverage.omitted.map((r) => r.iso + r.year).sort(), ['SDN2023', 'YEM2015', 'YEM2016'])
  for (const reel of reels) {
    const scenes = unfold({ reel, library: plots })
    const frames = simulate({ atlas, scenes, seed: reel.seed })
    const years = sample({ seed: reel.seed })
    assert.equal(new Set(scenes.map((s) => s.thread)).size, 4)
    assert.equal(frames.length, 25)
    assert.equal(frames[0].source, undefined)
    assert.equal(frames[24].year, 2050)
    for (const [i, s] of scenes.entries()) {
      const f = frames[i + 1]
      assert.ok(atlas.places[s.iso].point)
      assert.equal(f.year, 2027 + i)
      assert.equal(f.source, years[i])
      assert.ok(years[i] >= 2011 && years[i] <= 2024)
      if (i % 2) assert.equal(years[i], years[i - 1] + 1)
      else assert.equal(years[i] % 2, 1)
      assert.equal(f.sample, 167)
      assert.ok(f.people >= 0 && f.people <= f.eligible)
      assert.ok(s.change >= -100 && s.change !== 0)
      const m = matches[s.measure + '@' + s.change]
      assert.ok(m.n > 0 && m.events >= 0 && m.events <= m.n)
      if (s.measure === 'income' || s.measure === 'diet') assert.equal(f.rows[s.iso][s.measure], s.change, s.headline)
      else {
        assert.ok(f.channel && f.channel.total > 0, s.headline)
        let value = 0
        for (const [buyer, amount, total] of f.channel.buyers) {
          assert.ok(amount > 0 && amount <= total)
          value += amount
          if (f.rows[buyer]) assert.ok(Number.isFinite(f.rows[buyer].share))
        }
        assert.equal(value, f.channel.total)
      }
    }
  }
})

test('Exact replay counts agree with an exhaustive small experiment including tied blocks', () => {
  const counts = [0, 1, 1, 0, 2, 1]
  assert.deepEqual(replayTotals({ counts, draws: 2 }), [0, 0, 4, 0, 4, 0, 1])
  assert.deepEqual(replayTotals({ counts, draws: 0 }), [1])
  assert.throws(() => replayTotals({ counts: [1] }))
  const ways = replayTotals({ counts: [0, 1, 1, 0, 2, 1, 0, 0, 0, 1, 0, 1, 2, 1] })
  assert.equal(
    ways.reduce((a, b) => a + b),
    7 ** 12,
  )
})
