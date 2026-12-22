import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { cellAt, reading } from '../src/model/earth/field.ts'
import { coverLayer } from '../src/model/earth/cover.ts'
import { assetRows, loadBook } from '../src/model/earth/archive.ts'
import { measure, annual, countryScale } from '../src/model/earth/national.ts'
import {
  dependenceInputs,
  waterExpression,
  annualEnergy,
  plantDefaults,
  productionRate,
  supply,
  waterIndicators,
  waterStress,
  withdrawalRows,
  type Basins,
} from '../src/model/earth/water.ts'
import type { Snapshot, Edition } from '../src/model/earth/observations.ts'

test('delivery separates plant electricity from the extra pump charge, volume and utilization', () => {
  const x = supply(plantDefaults)!
  assert.ok(Math.abs(x.lift - 1.70254) < 1e-5)
  assert.ok(Math.abs(x.plant * 0.9 * 365 - 1000) < 1e-9)
  assert.equal(x.high * plantDefaults.power, 200)
  assert.equal(x.low * plantDefaults.power, 175)
  assert.equal(x.priceAtGate[0], 0.8 + x.lift * 0.05)
  assert.ok(Math.abs(x.liftCost * 1000 - 85.127) < 0.001)
  assert.deepEqual(supply({ ...plantDefaults, head: 0 })!.priceAtGate, [0.8, 1.2])
  assert.deepEqual(supply({ ...plantDefaults, power: 0 })!.priceAtGate, [0.8, 1.2])
  const y = supply({ ...plantDefaults, volume: 2, uptime: 45 })!
  assert.equal(y.plant, 4 * x.plant)
  assert.equal(y.low, 2 * x.low)
  assert.equal(y.totalCost[0], 2 * x.priceAtGate[0])
  for (const bad of [{ volume: 0 }, { head: NaN }, { power: -1 }, { efficiency: 0 }, { uptime: 105 }])
    assert.equal(supply({ ...plantDefaults, ...bad }), undefined)
})
test('national observations preserve measured zero, missing and out-of-scale values', () => {
  const metric = { ...waterIndicators['4550'], denominator: 'total', factor: 100 }
  assert.equal(measure({ metric }), undefined)
  assert.equal(measure({ metric, value: [1, 'A'] }), undefined)
  assert.equal(measure({ metric, value: [4, 'A'], baseline: [0, 'E'] }), undefined)
  assert.equal(measure({ metric, value: [0, 'E'], baseline: [1, 'E'] }), 0)
  assert.equal(annual({ metric, id: 'AAA', key: 'part', data: { AAA: { part: [1, 'I'], total: [4, 'I'] } } }), 25)
  const scale = countryScale(metric)
  assert.notEqual(scale.shade(0), scale.shade(undefined))
  assert.equal(scale.shade(9999), scale.shade(4000))
  assert.equal(scale.shade(0), scale.shade(-100))
  assert.equal(waterStress({ records: {}, year: 2023 }), undefined)
  assert.equal(
    waterStress({
      records: { '4263': { 2023: [2, 'A'] }, '4549': { 2023: [2, 'A'] }, '4188': { 2023: [1, 'I'] } },
      year: 2023,
    }),
    undefined,
  )
})
const binary = (name: string) =>
  new Uint16Array(new Uint8Array(gunzipSync(readFileSync('public/atlas/earth/' + name + '.bin'))).buffer)
test('every mapped territory pin restores its FAO basin, independent of the national water balance', () => {
  const ids = binary('basins')
  assert.equal(ids.length, 4320 * 2160)
  const table = JSON.parse(readFileSync('public/atlas/earth/basins.json', 'utf8')) as Basins
  assert.equal(Object.keys(table).length, 230)
  let selectable = 0
  for (const [code, series] of Object.entries(table)) {
    if (Object.keys(series.anchors).length) selectable++
    assert.deepEqual(Object.keys(series.anchors).sort(), Object.keys(series.land).sort())
    for (const [id, point] of Object.entries(series.anchors)) {
      assert.equal(ids[cellAt({ point, width: 4320 }).index], Number(code), id + ' in ' + code)
      assert.ok(series.land[id] > 0)
    }
  }
  assert.equal(selectable, 227)
  const nile = table[ids[cellAt({ point: [31.22, 30.05], width: 4320 }).index]]
  assert.equal(nile.name, 'Nile')
  assert.ok(nile.land.EGY > 0 && nile.land.ETH > 0 && nile.land.SDN > 0)
  for (const code of ['LC02', 'LC04'] as const) {
    const data = binary('land/' + code)
    assert.equal(data.length, ids.length)
    const atDelta = reading({ layer: coverLayer(code), data, point: [31.2, 30.8] })
    assert.ok(atDelta != null && atDelta >= 0 && atDelta <= 100)
  }
})
test('AQUASTAT country and yearly extracts reconcile with metadata and SDG 6.4.2', () => {
  const book = loadBook('water')
  const meta = JSON.parse(readFileSync('src/data/atlas/earth/water.json', 'utf8')) as Edition
  assert.equal(Object.keys(book).length, 196)
  const snapshots = Object.fromEntries(
    assetRows('water')
      .filter((row) => /^\d+$/.test(row.params.row))
      .map((row) => [row.params.row, row.props.content as Snapshot]),
  )
  assert.equal(Object.keys(snapshots).length, 63)
  const counts: Record<string, number> = {}
  let matches = 0,
    dependencyChecks = 0,
    otherBasis = 0
  for (const [id, records] of Object.entries(book)) {
    assert.ok(meta.original[id])
    for (const [code, years] of Object.entries(records)) {
      for (const [date, value] of Object.entries(years)) {
        assert.ok(Number.isFinite(value[0]) && meta.flags[value[1]])
        assert.deepEqual(snapshots[date][id][code], value)
        counts[code] = (counts[code] ?? 0) + 1
        if (code === '4192' || code === '4550') {
          const at = (k: string) => snapshots[date][id][k]
          const expression = waterExpression({ key: code, at })
          if (code === '4192') {
            const q = dependenceInputs({ at })
            if (q) {
              assert.ok(expression)
              assert.ok(Math.abs(value[0] - q.ratio) < 0.005)
              dependencyChecks++
              if (Math.abs(q.inflow - at('4182')[0]) > 0.00001) otherBasis++
            } else assert.equal(expression, undefined)
          } else assert.equal(!!expression, !!waterStress({ records, year: Number(date) }))
        }
        if (code === '4550') {
          const ratio = waterStress({ records, year: Number(date) })
          if (ratio) {
            assert.ok(Math.abs(value[0] - ratio.stress) < 0.005)
            matches++
          }
        }
      }
    }
  }
  assert.equal(Object.keys(counts).length, 41)
  for (const [code, n] of Object.entries(counts)) assert.equal(n, meta.variables[code][5])
  assert.equal(matches, 5539)
  assert.equal(dependencyChecks, 10572)
  assert.equal(otherBasis, 718)
  assert.equal(waterExpression({ at: (k) => snapshots[2023].IND[k], key: '4192' }), '635.2 ÷ (635.2 + 1,446)')
  assert.equal(waterExpression({ at: (k) => snapshots[2023].LBN[k], key: '4192' }), '0.038 ÷ (0.038 + 4.8)')
  assert.equal(waterExpression({ at: (k) => snapshots[2023].EGY[k], key: '4550' }), '62 ÷ (57.5 − 2.6)')
  assert.equal(
    waterExpression({ at: (k) => (k === '4192' ? [10, 'A'] : snapshots[2023].IND[k]), key: '4192' }),
    undefined,
  )
  assert.equal(
    waterExpression({ at: (k) => (k === '4452' ? undefined : snapshots[2023].IND[k]), key: '4192' }),
    undefined,
  )
  assert.deepEqual(snapshots[2023].EGY['4159'], [84, 'I'])
  assert.deepEqual(snapshots[2023].EGY['4164'], [55.5, 'I'])
  assert.equal(snapshots[2023].EGY['4263'][0], 62)
  assert.ok(Math.abs(waterStress({ records: book.EGY, year: 2023 })!.stress - 112.9326) < 0.0001)
})

test('a small desalination plant still needs measurable energy and daily capacity', () => {
  const value = supply({ ...plantDefaults, volume: 0.001 })!
  assert.equal(annualEnergy(value.low, value.high), '3.5–4 GWh')
  assert.equal(annualEnergy(value.annualPump), '1.703 GWh')
  assert.equal(annualEnergy(0), '0 TWh')
  assert.equal(annualEnergy(3.5, 4), '3.5–4 TWh')
  assert.equal(productionRate(value.plant), '3,044 m³/day')
  assert.deepEqual(supply({ ...plantDefaults, power: 400 })!.electricityPerM3, [1.4, 1.6])
  assert.deepEqual(supply({ ...plantDefaults, power: 0 })!.electricityPerM3, [0, 0])
})
test('the five source amounts are distinct from the AQUASTAT withdrawal total', () => {
  const records = loadBook('water').EGY
  const rows = withdrawalRows({ records, year: 2023 })!
  assert.deepEqual(rows.amounts, [55.5, 6.5, 11.9, 1.2, 0.1])
  assert.ok(Math.abs(rows.sum - 75.2) < 1e-8)
  assert.equal(rows.total, 77.5)
  assert.deepEqual(records['4264'][2023], [0.1, 'I'])
  assert.deepEqual(records['4264'][2015], [0.1, 'X'])
  assert.equal(withdrawalRows({ records: { ...records, '4451': {} }, year: 2023 }), undefined)
  assert.equal(withdrawalRows({ records: { ...records, '4253': {} }, year: 2023 }), undefined)
  assert.ok(withdrawalRows({ records: { ...records, '4264': { 2023: [0, 'A'] } }, year: 2023 }))
})

test('unattainable 2016 plant costs switch to a labelled power-only comparison', () => {
  for (const power of [0, 50, 228, 229, 300, 400, 1000]) {
    const x = supply({ ...plantDefaults, volume: 0.001, power })!
    assert.equal(x.powerOnly, power > 228)
    for (const i of [0, 1]) {
      const cost = x.priceAtGate[i]
      assert.ok(cost >= x.electricityPerM3[i] + x.liftCost)
      if (x.powerOnly) assert.equal(cost, x.electricityPerM3[i] + x.liftCost)
      assert.equal(x.totalCost[i], cost * 0.001)
    }
  }
})
