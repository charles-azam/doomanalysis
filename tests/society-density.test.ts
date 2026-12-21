import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { missing, populationLayer, reading } from '../src/model/earth/field.ts'
import {
  closestGrid,
  gridChoice,
  gridDates,
  settlementLayer,
  type GridChoice,
} from '../src/model/society/settlement.ts'

function grid(date: GridChoice) {
  const layer = settlementLayer(date)
  const raw = gunzipSync(readFileSync('public' + layer.url))
  assert.equal(raw.length, 4320 * 2160 * 2)
  const data = new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2)
  return { data, layer }
}

test('Density dates are explicit and a city links to the nearest earlier grid', () => {
  assert.equal(gridChoice(null), 2020)
  assert.equal(gridChoice('2030'), 2020)
  assert.equal(gridChoice('change'), 'change')
  assert.equal(settlementLayer(2020), populationLayer)
  assert.equal(closestGrid(1985), 1975)
  assert.equal(closestGrid(2000), 2000)
  assert.equal(closestGrid(2025), 2020)
})

test('Every historical density grid has the same degree alignment and no-data convention', () => {
  const cairo = [14937, 23972, 32337, 42446, 54957]
  for (const [i, date] of gridDates.entries()) {
    const snapshot = grid(date)
    assert.equal(snapshot.layer.width, populationLayer.width)
    const value = Math.round(reading({ ...snapshot, point: [31.24, 30.05] })!)
    assert.equal(value, cairo[i])
    assert.equal(reading({ ...snapshot, point: [-32, 0] }), 0)
    assert.equal(reading({ ...snapshot, point: [-32, 89.99] }), undefined)
    assert.deepEqual(snapshot.layer.credit, populationLayer.credit)
  }
})

test('Change subtracts people per square kilometre before logarithmic encoding', () => {
  const early = grid(1975),
    late = grid(2020),
    change = grid('change')
  assert.equal(Math.round(reading({ ...change, point: [31.24, 30.05] })!), 40022)
  assert.equal(Math.round(reading({ ...change, point: [35.5, 33.9] })!), -1969)
  assert.equal(reading({ ...change, point: [-32, 0] }), 0)
  for (let i = 0; i < change.data.length; i += 89) {
    if (early.data[i] === missing || late.data[i] === missing) {
      assert.equal(change.data[i], missing)
      continue
    }
    const a = early.layer.decode!(early.data[i])
    const b = late.layer.decode!(late.data[i])
    const d = change.layer.decode!(change.data[i])
    // At most half a step on each of the three ln(1+x) scales.
    const bound = (a + b + 2) * Math.expm1(0.5 / 3000) + (Math.abs(d) + 1) * Math.expm1(0.5 / 2500)
    assert.ok(Math.abs(b - a - d) <= bound)
  }
})
