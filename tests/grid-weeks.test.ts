import test from 'node:test'
import assert from 'node:assert/strict'
import { gridWeeks, type Observations, type Windows } from '../src/model/grid-weeks.ts'
import samples from '../src/data/atlas/grid-weeks.json' with { type: 'json' }

test('hourly means include offshore wind and reject incomplete days', () => {
  const unix_seconds = Array.from({ length: 9 * 96 }, (_, i) => i * 900)
  const data: Observations = {
    unix_seconds,
    production_types: ['Load', 'Wind onshore', 'Wind offshore', 'Solar'].map((name, k) => ({
      name,
      data: unix_seconds.map((_, i) => [100 + (i % 4), Math.floor(i / 96), 2, 3][k]),
    })),
  }
  const weeks = gridWeeks({ data, id: 'DEU' })
  assert.equal(weeks.count, 3)
  assert.equal(weeks.low.start, 0)
  assert.deepEqual(weeks.low.hours[0], [101.5, 2, 3, 0])
  assert.equal(weeks.low.share, 8 / 101.5)
  assert.equal(weeks.high.start, 2 * 86400)
  data.production_types[2].data[0] = null
  assert.equal(gridWeeks({ data, id: 'DEU' }).low.start, 86400)
  data.unix_seconds[4]++
  assert.throws(() => gridWeeks({ data, id: 'DEU' }), /Irregular/)
})
test('real grid weeks preserve the ratio of energy sums, including the German November lull', () => {
  for (const grid of Object.values(samples) as Windows[]) {
    assert.ok(grid.count >= 340 && grid.low.share < grid.high.share)
    for (const w of [grid.low, grid.high]) {
      assert.equal(w.hours.length, 168)
      assert.equal(w.start % 86400, 0)
      assert.equal(w.share, w.hours.reduce((s, r) => s + r[1] + r[2], 0) / w.hours.reduce((s, r) => s + r[0], 0))
    }
  }
  assert.equal(samples.DEU.low.start, Date.parse('2024-11-04T00:00:00Z') / 1000)
  assert.ok(samples.FRA.low.hours.every((r) => r[3] > 0))
})
