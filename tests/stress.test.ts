import test from 'node:test'
import assert from 'node:assert/strict'
import { gasShock, foodShock, asShare } from '../src/atlas/stress.ts'
import { balances } from '../src/atlas/data.ts'

test('stock reductions cannot be spent twice, unavailable stock data suppress both offsets', () => {
  const values = { imports: 100, supply: 150 }
  const sheet = { year: 2024, values }
  const r = foodShock({ sheet })!
  assert.equal(r.lost, 30)
  assert.equal(r.buffered, undefined)
  assert.equal(r.combined, undefined)
  assert.equal(r.harvest, undefined)
  assert.equal(foodShock({ sheet: { ...sheet, values: { ...values, stocks: -60 } } })!.combined, 15)
  assert.equal(foodShock({ sheet: { ...sheet, values: { ...values, stocks: 60 } } })!.buffered, 0)
  assert.equal(foodShock({ sheet: { ...sheet, year: 2023 } }), undefined)
  assert.equal(foodShock({ sheet: { ...sheet, values: { ...values, supply: 0 } } }), undefined)
})
test('gas rationing uses same-year demand, retaining only feasible power calculations', () => {
  const gas = { year: 2025, values: { imports: 50, consumption: 100 } }
  const electricity = { year: 2025, values: { demand: 200, gas: 80 } }
  assert.deepEqual(gasShock({ gas, electricity })!.power, { generation: 80, demand: 200, twh: 12, share: 0.06 })
  assert.equal(gasShock({ gas, electricity: { ...electricity, year: 2024 } })!.power, undefined)
  assert.equal(gasShock({ gas: { ...gas, values: { imports: 500, consumption: 100 } }, electricity })!.power, undefined)
  assert.equal(gasShock({ electricity }), undefined)
})
test('Egyptian wheat components are in thousands of tonnes and Nigerian gas imports are recorded zero', () => {
  const r = foodShock({ sheet: balances.countries.EGY.wheat })!
  assert.equal(r.supply, 18571)
  assert.equal(r.lost, 4029)
  assert.equal(r.flexible, 2547)
  assert.equal(r.buffered, 1482)
  assert.equal(r.combined, 0)
  assert.equal(asShare({ amount: r.buffered, base: r.supply }), '8%')
  assert.equal(gasShock({ gas: balances.countries.NGA.gas })!.lost, 0)
})
