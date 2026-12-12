import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareCounts, benchmark } from '../src/chronicle/benchmark.ts'

test('compare counts on identical geography across all dates and runs, omitting incomplete rows', () => {
  const path = Object.fromEntries(Array.from({ length: 32 }, (_, i) => [1960 + i, i < 7 ? 80 : 70]))
  const incomplete = { ...path }
  delete incomplete[1991]
  const places = ['E', 'F', 'G'].map((iso) => ({
    iso,
    median: 20,
    answers: [
      { id: 'C', percent: 30 },
      { id: 'A', percent: 20 },
      { id: 'B', percent: 10 },
    ],
  }))
  places[2].answers.pop()
  const result = compareCounts({ history: { E: path, F: incomplete, G: path }, ends: [1964, 1965], places })
  assert.deepEqual(result.included, ['E'])
  assert.deepEqual(result.excluded, ['F', 'G'])
  assert.deepEqual(result.expected, { median: 0.2, A: 0.2, B: 0.1, C: 0.3 })
  assert.equal(result.mean, 1)
})
test('the frozen common sample retains all 64 hits and compares model totals separately', () => {
  assert.equal(benchmark.included.length, 215)
  assert.deepEqual(benchmark.excluded.toSorted(), ['ISR', 'PSE'])
  assert.equal(benchmark.maximum, 4)
  assert.equal(benchmark.mean, 64 / 35)
  assert.deepEqual(
    Object.values(benchmark.expected).map((x) => x.toFixed(2)),
    ['4.75', '4.86', '3.06', '4.93'],
  )
})
