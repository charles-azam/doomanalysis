import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { cellAt, type Coordinate, formatValue, reading } from '../src/model/earth/field.ts'
import {
  pressureLayer,
  pressureMonthsCount,
  localRatio,
  pressureText,
  pressureCSV,
  lowDemand,
  scarce,
  noRatio,
  stride,
  subBasinCount,
  pressureSources,
} from '../src/model/earth/pressure.ts'

test('A seasonal count distinguishes an arid basin, missing value, scarcity flag and low demand', () => {
  const table = new Float32Array(stride)
  table[1] = 0.9
  const at = () => pressureMonthsCount({ table, row: 0 })
  assert.equal(at(), 0)
  table[2] = 0.4
  table[3] = 0.39999
  table[4] = scarce
  table[5] = 0.99
  assert.equal(at(), 3)
  assert.equal(pressureText({ indicator: 'stress', raw: table[3] }), '<40%')
  assert.equal(pressureText({ indicator: 'stress', raw: scarce }), 'Severe scarcity')
  assert.equal(pressureText({ indicator: 'stress', raw: 2.55 }), '>100%')
  assert.equal(pressureText({ indicator: 'variability', raw: 2.55 }), '255%')
  table[2] = lowDemand
  assert.equal(at(), lowDemand)
  table[2] = noRatio
  assert.equal(at(), noRatio)
  assert.equal(localRatio({ table, row: 0, indicator: 'stress', month: 13 }), noRatio)
  assert.equal(localRatio({ table, row: 65535, indicator: 'stress', month: 0 }), noRatio)
})
const read = (source: string) => Uint8Array.from(gunzipSync(readFileSync('public' + source))).buffer
const data = new Uint16Array(read(pressureSources.grid))
const table = new Float32Array(read(pressureSources.profiles))
function at(point: Coordinate) {
  return data[cellAt({ point, width: 4320 }).index]
}
test('Each Aqueduct map key joins exactly one annual record and twelve baseline months', () => {
  assert.equal(data.length, 4320 * 2160)
  assert.equal(table.length, stride * subBasinCount)
  const seen = new Set(data)
  assert.equal(seen.delete(65535), true)
  assert.equal(seen.size, 15828)
  const ids = new Set<number>(),
    omitted: number[] = []
  let marked = 0,
    all = 0,
    affected = 0,
    scarcity = 0,
    above = 0,
    depleted = 0,
    lacking = 0
  for (let row = 0; row < subBasinCount; row++) {
    const id = table[row * stride]
    assert.ok(Number.isInteger(id) && id >= 100000 && id < 1000000 && !ids.has(id))
    ids.add(id)
    if (!seen.has(row)) omitted.push(id)
    const count = pressureMonthsCount({ table, row })
    if (count === lowDemand) marked++
    else if (count === 12) all++
    if (count > 0) affected++
    for (let month = 1; month <= 12; month++) {
      const stress = localRatio({ row, month, indicator: 'stress', table })
      const use = localRatio({ row, month, indicator: 'depletion', table })
      const spread = localRatio({ row, month, indicator: 'variability', table })
      if (stress === scarce) scarcity++
      else if (stress > 1) above++
      if (use !== scarce && use > 1) depleted++
      if (spread === noRatio) lacking++
      assert.equal(stress === lowDemand, count === lowDemand)
      assert.equal(stress === lowDemand, use === lowDemand)
      assert.equal(stress === scarce, use === scarce)
      assert.ok(spread === noRatio || spread >= 0)
    }
  }
  assert.deepEqual(omitted, [132681, 232140, 283661, 353020, 422981])
  assert.deepEqual(
    { marked, all, affected, scarcity, above, depleted, lacking },
    { marked: 2868, all: 385, affected: 2614, scarcity: 5144, above: 4630, depleted: 1889, lacking: 3874 },
  )
})
test('The Nile delta, Paris and Delhi retain distinct local stress seasons and units', () => {
  const delta: Coordinate = [31.01, 30.71],
    paris: Coordinate = [2.35, 48.86],
    delhi: Coordinate = [77.21, 28.61]
  assert.equal(table[at(delta) * stride], 173000)
  const display = (point: Coordinate, layer: ReturnType<typeof pressureLayer>) =>
    formatValue({ layer, value: reading({ layer, data, point }) })
  const months = pressureLayer({ indicator: 'dryMonths', month: 0, table })
  assert.equal(display(delta, months), '5 months')
  assert.equal(display(delhi, months), '3 months')
  assert.equal(display(paris, months), '0 months')
  assert.equal(display([0, 0], months), 'No data')
  assert.equal(display(delta, pressureLayer({ indicator: 'stress', month: 5, table })), 'Severe scarcity')
  assert.equal(display(delta, pressureLayer({ indicator: 'depletion', month: 4, table })), '76.4%')
  assert.equal(display(delta, pressureLayer({ indicator: 'variability', month: 5, table })), '265%')
  assert.equal(display(paris, pressureLayer({ indicator: 'stress', month: 0, table })), '13.3%')
})

test('Per-pin export preserves raw ratios, months and separate source flags', () => {
  const text = pressureCSV({ table, row: at([31.01, 30.71]) })!
    .trim()
    .split('\r\n')
  assert.equal(text.length, 14)
  assert.match(text[1], /^173000,Year,1\.90787/)
  assert.match(text[6], /^173000,May,9999,9999,2\.6505.*severe scarcity,severe scarcity,ratio$/)
  const arid = table.findIndex((v, i) => i % stride === 1 && v === lowDemand)
  assert.match(pressureCSV({ row: (arid - 1) / stride, table })!, /Year,1,1,.*arid and low water use/)
  assert.equal(pressureCSV({ row: 65535, table }), undefined)
})
