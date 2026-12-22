import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GET } from '../src/pages/atlas/europe.json.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import type { Area } from '../src/model/europe-shapes.ts'
import {
  readTimber,
  compareTimber,
  discrepancies,
  formula,
  timberChanges,
  timberLink,
  timberScale,
  timberFile,
  flags,
  timberYears,
  type TimberMetric,
  type Scope,
  type TimberData,
} from '../src/model/earth/timber.ts'
import { changePlace } from '../src/model/atlas-sections.ts'

const book: TimberData = JSON.parse(readFileSync('public' + timberFile, 'utf-8'))
const { rows } = book
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.000001, a + ' vs ' + b)
test('European accounts use one selectable outline per reporter including microstates', async () => {
  const outlines: Area[] = await GET().json()
  assert.equal(Object.keys(book.codes).length, 33)
  assert.equal(book.codes.GRC, 'EL')
  assert.deepEqual(Object.keys(book.codes).sort(), Object.keys(rows).sort())
  for (const id of Object.keys(rows)) {
    const place = observations.rows.find((p) => p.id === id)!
    const features = outlines.filter((shape) => shape.numeric === place.numeric)
    assert.equal(features.length, 1, id)
    const [shape] = features
    assert.ok(
      shape.area > 0 && shape.center[0] > 0 && shape.center[0] < 640 && shape.center[1] > 0 && shape.center[1] < 490,
    )
    assert.doesNotMatch(shape.d, /NaN|Infinity/)
  }
})
test('Each complete timber balance reconciles to 20 m³ or closer and all exceptions in the area totals stay visible', () => {
  let pairs = 0,
    all = 0,
    complete = 0
  const mismatches: string[] = []
  const bounds: Partial<Record<TimberMetric, number[]>> = {}
  for (const [id, dates] of Object.entries(rows))
    for (const [year, inventory] of Object.entries(dates)) {
      all++
      assert.ok(timberYears.includes(+year))
      if (discrepancies(inventory) != null) mismatches.push(id + year)
      for (const scope of Object.keys(inventory) as Scope[]) {
        const row = inventory[scope]!
        if (row.NAI && row.RMOV) pairs++
        const { sum, delta, bars } = timberChanges(row)
        for (const [v, flag] of Object.values(row)) {
          assert.ok(Number.isFinite(v))
          assert.ok(!flag || Object.hasOwn(flags, flag))
        }
        if (delta != null && sum != null) {
          assert.ok(Math.abs(delta - sum) < 0.020001)
          assert.ok(bars.every((b) => b.change != null))
          complete++
        }
        for (const key of Object.keys(compareTimber) as TimberMetric[]) {
          const value = formula({ inventory, scope, key })?.value
          if (value != null) (bounds[key] ??= []).push(value)
        }
      }
    }
  assert.deepEqual({ all, pairs, complete }, { all: 800, pairs: 1190, complete: 585 })
  assert.deepEqual(mismatches.sort(), ['IRL2017', 'MLT2024', 'SVK2015'])
  for (const key of Object.keys(compareTimber) as TimberMetric[]) {
    const values = bounds[key]!
    const scale = timberScale(key)
    assert.ok(scale.ticks[0].value <= Math.min(...values), key)
    assert.ok(scale.ticks.at(-1)!.value >= Math.max(...values), key)
    assert.ok(scale.position(Math.max(...values)) <= 1)
  }
})
test('Volume removed, growth and closing stocks have different signs and a common source basis in Germany', () => {
  const inventory = rows.DEU[2024],
    scope = 'FAWS'
  const ratio = formula({ inventory, scope, key: 'ratio' })!
  close(ratio.value, (100 * 82646.76) / 113857.3)
  assert.equal(ratio.detail, '82,646.76 ÷ 113,857.3 × 100')
  close(formula({ inventory, scope, key: 'change' })!.value, -3.29675)
  close(formula({ inventory, scope: 'FOR', key: 'change' })!.value, 3.29309)
  close(formula({ inventory, scope, key: 'share' })!.value, (100 * 10703.41) / 11569.26)
  const { bars } = timberChanges(inventory.FAWS)
  assert.deepEqual(
    bars.map((r) => r.change),
    [113857.3, -82646.76, -34362.06, -145.23, 0],
  )
  close(bars[2].end!, -3151.52)
  const url = new URL(timberLink({ table: 'vol', term: 'NAI', year: 2024, scope, country: 'DE' }))
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    lang: 'EN',
    unit: 'THS_M3',
    time: '2024',
    indic_fo: 'FAWS',
    geo: 'DE',
    stk_flow: 'NAI',
  })
})
test('A zero base, missing item and negative stock change remain distinct from true zero timber flow', () => {
  const inventory = rows.MLT[2024]
  assert.equal(formula({ inventory, scope: 'FAWS', key: 'ratio' }), undefined)
  assert.equal(formula({ inventory, scope: 'FNAWS', key: 'share' }), undefined)
  assert.equal(formula({ inventory, scope: 'FAWS', key: 'share' })!.value, 0)
  assert.equal(formula({ inventory, scope: 'FAWS', key: 'NAI' })!.value, 0)
  const incomplete = timberChanges(rows.IRL[2017].FAWS)
  assert.equal(incomplete.sum, undefined)
  close(incomplete.delta!, 3964.73)
  assert.ok(formula({ inventory: rows.CHE[2000], scope: 'FAWS', key: 'ratio' })!.value > 200)
  assert.equal(
    formula({ inventory: { FOR: { NAI: [6, 'e'], RMOV: [3, 'p'] } }, scope: 'FOR', key: 'ratio' })?.flags.join(''),
    'pe',
  )
})
test('Forest account links keep class and year when crossing a border and default to the latest broadly comparable year', () => {
  const url = new URL(
    'https://doomanalysis.com/planet/forests/?country=DEU&timber=change&stand=FOR&timberYear=2017#timber',
  )
  const change = changePlace({ url, id: 'IRL' })
  assert.equal(change.hash, '#timber')
  assert.deepEqual(readTimber(change.searchParams), { year: 2017, key: 'change', scope: 'FOR' })
  assert.deepEqual(readTimber(new URLSearchParams('stand=toString&timberYear=2010.34&timber=__proto__')), {
    year: 2024,
    key: 'ratio',
    scope: 'FAWS',
  })
})
