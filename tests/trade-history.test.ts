import test from 'node:test'
import assert from 'node:assert/strict'
import { historyScreen, pairedRoutes, offsets } from '../src/atlas/trade-history.ts'
import type { Markets } from '../src/atlas/scenarios.ts'
import { load } from '../src/atlas/data.ts'

test('matched trade uses both years and caps net gains separately for each buyer', () => {
  const rows = pairedRoutes({
    before: [
      ['A', 'B', 200],
      ['A', 'C', 100],
      ['A', 'D', 100],
      ['A', 'E', 100],
      ['X', 'B', 10],
      ['X', 'C', 5],
      ['X', 'D', 10],
      ['Y', 'B', 20],
    ],
    after: [
      ['A', 'B', 150],
      ['A', 'C', 75],
      ['A', 'D', 75],
      ['A', 'E', null],
      ['X', 'B', 40],
      ['Y', 'B', 10],
      ['X', 'C', 100],
      ['Q', 'D', 90],
    ],
  })
  const r = rows.find((row) => row.origin === 'A')!
  assert.equal(r.total, 500000)
  assert.equal(r.initial, 400000)
  assert.equal(r.episode, true)
  assert.equal(r.losses, 3)
  assert.deepEqual(offsets(r), { n: 2, loss: 75000, covered: 45000, more: 2, full: 1 })
})
test('real trade screen reproduces the matched cases and buyer versus volume comparison', () => {
  const years: Record<number, Markets> = {
    ...load<{ years: Record<number, Markets> }>('shipments-prior').years,
    2024: load<{ markets: Markets }>('shipments').markets,
  }
  for (const markets of Object.values(years))
    for (const m of Object.values(markets))
      for (const [, , q] of m.flows) if (q !== null) assert.ok(Math.abs(q * 1000 - Math.round(q * 1000)) < 0.0001)
  const screen = historyScreen({ years })
  assert.equal(screen.length, 128)
  const events = screen.filter((r) => r.episode)
  assert.equal(events.length, 26)
  const all = offsets({ buyers: events.flatMap((r) => r.buyers) })
  assert.deepEqual([all.n, all.more, all.full], [444, 255, 200])
  const brazil = events.find((r) => r.year === 2024 && r.origin === 'BRA' && r.code === '100590')!
  assert.deepEqual(offsets(brazil), { n: 57, loss: 23891321301, covered: 8390729429, more: 43, full: 35 })
})
