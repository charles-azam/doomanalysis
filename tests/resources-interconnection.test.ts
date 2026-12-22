import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  annualTwh,
  axisFor,
  drawCurve,
  keyboardBlock,
  nearBlock,
  plottedMap,
  priceCurve,
  readBlocks,
  readConnection,
  stateFile,
  stepFor,
  through,
  type Access,
  type Block,
  type Resource,
  type StateFile,
} from '../src/model/resources/interconnection.ts'

const raw = JSON.parse(
  readFileSync('src/data/atlas/resources/interconnection.json', 'utf8'),
) as typeof import('../src/data/atlas/resources/interconnection.json')
const state = (id: string) => JSON.parse(gunzipSync(readFileSync('public' + stateFile(id))).toString()) as StateFile
const tx = state('TX')
const close = (v: number, expected: number, precision = 1e-6) =>
  assert.ok(Math.abs(v - expected) < precision, v + ' vs ' + expected)
function sample({ id, site, grid, twh }: { id: number; site: number; grid: number; twh: number }): Block {
  return {
    id,
    site,
    grid,
    price: site + grid,
    twh,
    county: 'example',
    x: id * 10,
    y: id * 40,
    lon: -100,
    lat: 40,
    mw: 100,
    cf: 0.4,
    spur: 10,
    reinforcement: 50,
    intensity: 8,
    area: 90,
  }
}

test('the two cost bases independently rank the same cells and never count a fraction at the ceiling', () => {
  const blocks = [
    sample({ id: 1, site: 30, grid: 20, twh: 1 }),
    sample({ id: 2, site: 36, grid: 4, twh: 3 }),
    sample({ id: 3, site: 41, grid: 9, twh: 4 }),
  ]
  const plant = priceCurve({ blocks, basis: 'site' }),
    grid = priceCurve({ blocks, basis: 'price' })
  assert.deepEqual(
    plant.rows.map((r) => r.id),
    [1, 2, 3],
  )
  assert.deepEqual(
    grid.rows.map((r) => r.id),
    [2, 1, 3],
  )
  assert.deepEqual(
    grid.rows.map((r) => r.end),
    [3, 4, 8],
  )
  assert.equal(through({ curve: plant, basis: 'site', gate: 40 }).twh, 4)
  assert.equal(through({ curve: grid, basis: 'price', gate: 40 }).twh, 3)
  assert.equal(through({ curve: grid, basis: 'price', gate: 39.99 }).count, 0)
  assert.equal(through({ curve: grid, basis: 'price', gate: 50 }).twh, 8)
  assert.equal(stepFor({ curve: grid, twh: 3 }).id, 2)
  assert.equal(stepFor({ curve: grid, twh: 3.001 }).id, 1)
  assert.equal(stepFor({ curve: grid, twh: 8 }).id, 3)
  assert.equal(stepFor({ curve: grid, twh: 9 }).id, 3)
  const map = plottedMap({ curve: grid, gate: 40, box: [0, 0, 500, 500] })
  assert.deepEqual(map.energy, [3, 1, 4])
  assert.equal(nearBlock({ curve: grid, x: 11, y: 36 }).id, 1)
  assert.equal(
    drawCurve({ curve: grid, basis: 'price', y: (n) => 100 - n }),
    'M0,60.000H37.50000V50.000H50.00000V50.000H100.00000',
  )
})

test('state, source, access, cost and exact selection survive links including zero and hostile parameters', () => {
  const read = (query: string) => readConnection({ query: new URLSearchParams(query), states: raw.states })
  assert.deepEqual(read('state=ny&resource=pv&access=limited&gate=0&block=100'), {
    state: 'NY',
    resource: 'pv',
    access: 'limited',
    gate: 0,
    block: 100,
  })
  assert.deepEqual(read('state=__proto__&resource=constructor&access=prototype&gate=Infinity&block=-2'), read(''))
  assert.deepEqual(read('state=AK&gate=-1&block=2.3'), read(''))
  assert.equal(keyboardBlock({ rank: 2, length: 5, key: 'PageUp' }), 4)
  assert.equal(keyboardBlock({ rank: 4, length: 5, key: 'Home' }), 0)
  assert.equal(keyboardBlock({ rank: 3, length: 5, key: 'ArrowDown' }), 2)
  assert.equal(keyboardBlock({ rank: 0, length: 5, key: 'ArrowLeft' }), 0)
  assert.equal(keyboardBlock({ rank: 0, length: 5, key: 'Enter' }), undefined)
})

test('scale covers the full cost range without flattening expensive cells or losing the first tick', () => {
  for (const high of [28, 64, 100, 150, 151, 154, 199, 210, 630, 2999]) {
    const axis = axisFor({ low: 24, high })
    assert.equal(axis.y(axis.top), 0)
    assert.equal(axis.y(axis.floor), 100)
    assert.ok(axis.y(high) >= 0 && axis.y(24) <= 100)
    assert.equal(axis.ticks[0], axis.floor)
    assert.equal(axis.ticks.at(-1), axis.top)
    for (let i = 1; i < axis.ticks.length; i++) assert.ok(axis.y(axis.ticks[i - 1]) > axis.y(axis.ticks[i]))
  }
})

test('all six US releases reproduce published uncurtailed output before separately flagged omissions', () => {
  const cases: Record<Resource, Record<Access, number>> = {
    pv: { open: 429941, reference: 181964, limited: 83966 },
    wind: { open: 37946, reference: 27880, limited: 13062 },
  }
  const states = Object.keys(raw.states).map(state)
  assert.equal(states.length, 49)
  let count = 0
  for (const resource of ['pv', 'wind'] as const) {
    for (const access of ['limited', 'reference', 'open'] as const) {
      const all = raw.summary[resource][access]
      const ids = new Set<number>()
      let generation = 0
      for (const data of states) {
        const n = data.curves[resource][access][0].length
        assert.ok(data.path.startsWith('M') && data.path.endsWith('Z'))
        assert.ok(data.curves[resource][access].every((col) => col.length === n))
        const blocks = readBlocks({ data, resource, access })
        for (const block of blocks) {
          assert.ok(block.id > 0 && !ids.has(block.id))
          ids.add(block.id)
          assert.ok(block.county && block.area > 0 && block.cf > 0 && block.cf < 1 && block.twh > 0)
          assert.ok(block.price >= block.site && block.grid > 0 && block.price < 3000)
          close(block.site + block.grid, block.price, 0.001)
          assert.ok(block.spur >= 0 && block.reinforcement >= 0 && block.intensity > 0)
          assert.ok(block.lat > 23 && block.lat < 51 && block.lon < -65 && block.lon > -126)
          assert.ok(Number.isInteger(block.x) && Number.isInteger(block.y))
          generation += block.twh
        }
      }
      assert.equal(ids.size + all.omitted, all.rows)
      assert.equal(Math.round(generation + all.removed), cases[resource][access])
      assert.equal(all.twh, cases[resource][access])
      count += ids.size
    }
  }
  assert.equal(count, 303487)
})

test('Texas wind at the illustrative $40/MWh ceiling reproduces original rows and independent cost sums', () => {
  const blocks = readBlocks({ data: tx, resource: 'wind', access: 'reference' })
  const curve = priceCurve({ blocks, basis: 'price' })
  const first = curve.rows[0]
  assert.equal(blocks.length, 4964)
  assert.deepEqual(
    [first.id, first.county, first.mw, first.cf, first.price, first.spur, first.reinforcement],
    [79183, 'Pecos', 288, 0.5035571, 28.626047, 14.01, 61.08],
  )
  close(first.twh, (288 * 0.5035571 * 8760) / 1e6)
  close(annualTwh({ mw: 1000, cf: 1 }), 8.76)
  const cutoff = through({ curve, basis: 'price', gate: 40 })
  assert.equal(cutoff.row?.id, 77698)
  close(cutoff.twh, 1212.5899151915041)
  close(through({ curve: priceCurve({ blocks, basis: 'site' }), basis: 'site', gate: 40 }).twh, 3266.069860644077)
  close(
    through({
      curve: priceCurve({ blocks: readBlocks({ data: tx, resource: 'wind', access: 'limited' }), basis: 'price' }),
      basis: 'price',
      gate: 40,
    }).twh,
    562.2228112789657,
  )
})

test('solar and wind are alternatives and no sites remain distinct from zero observed generation', () => {
  const solar = readBlocks({ data: tx, resource: 'pv', access: 'reference' })
  close(
    through({ curve: priceCurve({ blocks: solar, basis: 'price' }), basis: 'price', gate: 40 }).twh,
    7779.031107633918,
  )
  assert.equal(readBlocks({ data: state('DC'), resource: 'wind', access: 'open' }).length, 0)
  assert.equal(readBlocks({ data: state('DC'), resource: 'pv', access: 'limited' }).length, 1)
  assert.equal(state('DC').observed.wind, undefined)
  assert.equal(state('TN').observed.wind, 0)
})

test('EIA 2025 retail sales and net generation retain their own scopes, including imports and generation for export', () => {
  assert.deepEqual(tx.observed, { all: 600981980, pv: 66058270, sales: 533260493, wind: 130135820 })
  const observed = Object.keys(raw.states).map((id) => state(id).observed)
  const sum = (k: keyof StateFile['observed']) => observed.reduce((n, r) => n + (r[k] ?? 0), 0)
  assert.equal(sum('all'), 4408167657)
  assert.equal(sum('wind'), 460873551)
  assert.equal(sum('pv'), 299341900)
  assert.equal(sum('sales'), 4064678606)
})
