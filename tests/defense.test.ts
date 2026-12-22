import test from 'node:test'
import assert from 'node:assert/strict'
import { places } from '../src/data/atlas/energy.ts'
import {
  spending,
  flags,
  worldDefense,
  suppliers,
  recipients,
  contractors,
  topHundredSales,
} from '../src/model/defense.ts'

const ids = new Set(places.map((p) => p.id))
test('SIPRI observations retain units, missing years and estimate markers', () => {
  assert.equal(Object.keys(spending).length, 151)
  assert.equal(Object.values(spending).filter((r) => r.growth != null).length, 146)
  assert.equal(spending.USA.spend, 954387000000)
  assert.equal(Math.round(worldDefense.spend! / 1e9), 2887)
  assert.equal(Math.round(worldDefense.growth), 41)
  assert.equal(flags.CHN.spend, 'estimate')
  assert.equal(spending.PRK?.spend, undefined)
  for (const [id, row] of Object.entries(spending)) {
    assert.ok(ids.has(id), id)
    for (const [measure, value] of Object.entries(row))
      assert.ok(Number.isFinite(value) && value >= (measure === 'growth' ? -100 : 0))
    for (const [key, flag] of Object.entries(flags[id] ?? {})) {
      assert.ok(Object.hasOwn(row, key))
      assert.ok(['estimate', 'uncertain'].includes(flag))
    }
  }
})
test('Company examples and the two directions of transfer have distinct bases', () => {
  assert.equal(contractors.length, 10)
  assert.ok(contractors.reduce((sum, c) => sum + c.revenue, 0) < topHundredSales)
  for (const c of contractors) {
    assert.ok(ids.has(c.id) && c.defense > 0 && c.defense <= 100 && c.role)
    assert.equal(new URL(c.url).protocol, 'https:')
  }
  for (const rows of [suppliers, recipients]) {
    assert.equal(new Set(rows.map((r) => r[0])).size, 10)
    assert.ok(rows.reduce((sum, row) => sum + row[1], 0) < 100)
    for (const [code, share, a, x, b, y, c, z] of rows) {
      assert.ok([code, a, b, c].every((id) => ids.has(id)))
      assert.equal(new Set([code, a, b, c]).size, 4)
      assert.ok(share > 0 && x >= y && y >= z && z > 0 && x + y + z <= 100)
    }
  }
  assert.equal(suppliers.find((row) => row[0] === 'FRA')![2], 'IND')
  assert.equal(recipients.find((row) => row[0] === 'IND')![4], 'FRA')
})
