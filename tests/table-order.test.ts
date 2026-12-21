import test from 'node:test'
import assert from 'node:assert/strict'
import { orderRows } from '../src/model/table-order.ts'
import { sortRows } from '../src/model/rank-order.ts'
import { tradeTotals } from '../src/model/product-routes.ts'

test('native comparisons sort display units and keep missing values last in both directions', () => {
  const values = ['—', '≈2,400', '−3.4%', '>43%', '5.1M', 'Not asked yet', '$0.105', '9.0 min', '0.25×', '0.25', '']
  assert.deepEqual(orderRows({ values, kind: 'number', descending: true }), [4, 1, 3, 7, 8, 9, 6, 2, 0, 5, 10])
  assert.deepEqual(orderRows({ values, kind: 'number', descending: false }), [2, 6, 8, 9, 7, 3, 1, 4, 0, 5, 10])
})
test('model names use natural alphabetical order and retain the original tie order', () => {
  const values = ['Boeing 737', 'A220', '—', 'A20', 'A220']
  assert.deepEqual(orderRows({ values, kind: 'text', descending: false }), [3, 1, 4, 0, 2])
  assert.deepEqual(orderRows({ values, kind: 'text', descending: true }), [0, 1, 4, 3, 2])
})

test('Balance sorts the full selection by signed unrounded values, with incomplete IMF records last', () => {
  const trade = { exports: { A: 1001, B: 1000, C: 1000, D: 60, E: 500 }, imports: { A: 1, B: 1, C: 1, D: 120 } }
  const rows = Object.keys(trade.exports)
  const value = (partner: string) => tradeTotals({ trade, partner, product: '' }).balance
  assert.deepEqual(sortRows({ rows, value, ascending: false }), ['A', 'B', 'C', 'D', 'E'])
  assert.deepEqual(sortRows({ rows, value, ascending: true }), ['D', 'B', 'C', 'A', 'E'])
  assert.deepEqual(rows, ['A', 'B', 'C', 'D', 'E'])
  assert.deepEqual(
    sortRows({ rows, value: (partner) => tradeTotals({ trade, partner, product: '8703' }).balance, ascending: true }),
    ['D', 'E', 'B', 'C', 'A'],
  )
})
