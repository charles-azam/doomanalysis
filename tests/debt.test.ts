import assert from 'node:assert/strict'
import test from 'node:test'
import { debt, debtCase, trace, yearsAhead, rateShock, type DebtPoint } from '../src/atlas/debt.ts'

test('debt growth, primary surplus sign and stabilising balance', () => {
  const prior: DebtPoint = { year: 2000, stock: 100, gdp: 100, ratio: 100 }
  const last: DebtPoint = { year: 2001, stock: 100, gdp: 100, ratio: 100, interest: 3, balance: 0 }
  const c = debtCase({ rows: [prior, last] })!
  assert.equal(c.rate, 0.03)
  assert.equal(c.primary, 0.03)
  assert.equal(c.stable, 0.03)
  assert.equal(c.base[yearsAhead], 1)
  assert.equal(c.shock[1], 1.01)
  assert.equal(trace({ start: 1, rate: 0.04, growth: 0.04, primary: 0, years: 10 })[10], 1)
  assert.equal(trace({ start: 1, rate: 0, growth: 0, primary: -0.02, years: 1 })[1], 1.02)
  assert.deepEqual(trace({ start: 0.1, rate: 0, growth: 0, primary: 0.2, years: 2 }), [0.1])
  assert.throws(() => trace({ start: 1, rate: 0, growth: -1, primary: 0, years: 2 }))
  assert.equal(debtCase({ rows: [prior, { ...last, year: 2002 }] }), undefined)
  assert.equal(debtCase({ rows: [prior, { ...last, break: true }] }), undefined)
  assert.equal(debtCase({ rows: [prior, { ...last, interest: undefined }] }), undefined)
})

test('Eurostat debt series reproduce the published ratios and French accounting example', () => {
  assert.equal(Object.keys(debt).length, 27)
  assert.equal(Object.values(debt).flat().length, 832)
  for (const [iso, rows] of Object.entries(debt)) {
    assert.equal(rows.at(-1)?.year, 2025)
    assert.equal(rows.length, iso === 'DNK' ? 26 : 31)
    for (const row of rows) {
      // The national amounts and published GDP ratios are independently rounded.
      assert.ok(Math.abs(row.ratio - (row.stock / row.gdp) * 100) < 0.051)
    }
    const c = debtCase({ rows })!
    assert.equal(c.shock[0], c.start)
    assert.ok(c.shock.length >= c.base.length)
    for (const [i, amount] of c.base.entries()) {
      assert.ok(c.shock[i] >= amount && amount >= 0)
    }
    const kept = trace({ start: c.start, rate: c.rate, growth: c.growth, primary: c.stable, years: yearsAhead })
    assert.ok(Math.abs(kept[yearsAhead] - c.start) < 1e-12)
  }
  const france = debtCase({ rows: debt.FRA })!
  assert.equal(france.last.ratio, 115.7)
  assert.equal(france.primary, (-151592 + 65721) / 2991056)
  assert.equal(france.rate, 65721 / 3306096.7)
  assert.equal(rateShock, 0.01)
  assert.equal((france.base[yearsAhead] * 100).toFixed(1), '145.5')
  assert.equal((france.shock[yearsAhead] * 100).toFixed(1), '158.8')
  assert.equal(debtCase({ rows: debt.DNK })!.base[yearsAhead], undefined)
})
