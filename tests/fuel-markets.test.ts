import test from 'node:test'
import assert from 'node:assert/strict'
import { bypass, liquefaction, operators, passages, refining } from '../src/data/atlas/fuel-markets.ts'

test('oil and gas figures match the EIA tables they cite', () => {
  // Table 1, World Oil Transit Chokepoints: the Cape row reads 7.9, 7.2, 6.1, 6.2, 9.3 for 2020 to 2024.
  assert.deepEqual(passages.years, [2023, 2024])
  assert.deepEqual(passages.cape, [6.2, 9.3])
  assert.deepEqual(
    passages.straits.find(([name]) => name === 'Bab el-Mandeb'),
    ['Bab el-Mandeb', 9.3, 4.1],
  )
  assert.deepEqual(
    bypass.map((b) => [b.date, b.flow]),
    [
      ['June 2025', 2.6],
      ['March 2026', 4.7],
    ],
  )

  // Refinery Capacity Report 2026, Table 5: Phillips 66 falls to 6.7% of the country.
  assert.deepEqual(
    refining.firms.map(([name, capacity]) => [name, ((100 * capacity) / refining.total).toFixed(1)]),
    [
      ['Marathon Petroleum', '16.4'],
      ['Valero', '12.3'],
      ['ExxonMobil', '10.8'],
      ['Phillips 66', '6.7'],
      ['Chevron', '5.8'],
    ],
  )

  // Liquefaction, Q3 2026: operators add up their sites, and the nine sites add up to the total.
  const rows = operators(liquefaction)
  assert.deepEqual(
    rows.map((r) => [r.operator, Number(r.capacity.toFixed(2)), r.share.toFixed(1)]),
    [
      ['Cheniere', 50.56, '41.5'],
      ['Venture Global', 29.8, '24.5'],
      ['Freeport LNG', 15, '12.3'],
      ['Sempra', 13.5, '11.1'],
      ['BHE', 5.25, '4.3'],
      ['Golden Pass LNG', 5.2, '4.3'],
      ['Kinder Morgan', 2.5, '2.1'],
    ],
  )
  assert.equal(rows.flatMap((r) => r.sites).length, 9)
  assert.ok(Math.abs(rows.reduce((sum, r) => sum + r.share, 0) - 100) < 1e-9)
})
