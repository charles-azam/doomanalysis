import test from 'node:test'
import assert from 'node:assert/strict'
import { yearTicks, lineReading, spokenYear } from '../src/model/earth/axis.ts'
test('The time axis always leaves room for both dates and preserves isolated reports', () => {
  assert.deepEqual(yearTicks({ start: 2024, end: 2024 }), [2024])
  assert.deepEqual(yearTicks({ start: 2024, end: 2025 }), [2024, 2025])
  assert.deepEqual(
    yearTicks({ start: 1981, end: 2021, dates: [2021, 2020, 2010, 2000, 1990, 1981] }),
    [1981, 1990, 2000, 2010, 2021],
  )
  for (let start = 1750; start <= 2024; start++) {
    const end = 2025
    const a = yearTicks({ start, end })
    assert.equal(a[0], start)
    assert.equal(a.at(-1), end)
    assert.ok(a.every((v, i) => !i || (v - a[i - 1]) / (end - start) >= 0.1))
  }
})
test('Chart readings distinguish small nonzero values, zero and absence visually and in spoken labels', () => {
  assert.equal(lineReading({ value: 0.00000261, digits: 2 }), '0.00000261')
  assert.equal(lineReading({ value: -0.002, digits: 1 }), '-0.002')
  assert.equal(lineReading({ value: 0 }), '0')
  assert.equal(lineReading({ value: null }), '—')
  assert.equal(lineReading({ value: 1935.7 }), '1,935.7')
  assert.equal(
    spokenYear({
      year: 2006,
      unit: 'Mt CO₂',
      values: [
        { label: 'Territory', value: '2.3' },
        { label: 'Consumption', value: '—' },
      ],
    }),
    '2006 · Territory 2.3 Mt CO₂ · Consumption no observation',
  )
})
