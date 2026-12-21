import test from 'node:test'
import { magnitudeScale, missingColor } from '../src/model/map-scale.ts'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { market, ranking, crops, firstHarvest, farmInputs } from '../src/model/agriculture.ts'
import { productYear, flows } from '../src/model/trade-products.ts'
import { goods, countries, markets } from '../src/data/atlas/agriculture.ts'
import { farmLabels, related } from '../src/data/atlas/farm-labels.ts'

test('market shares count each flow once and use the published world harvest', () => {
  const h = (v: number) => ({ tonnes: [...Array(productYear - firstHarvest).fill(null), v], ha: [], yield: [], flags: [] })
  const data = market({
    code: '0001',
    routes: [
      ['A', 'B', 5],
      ['C', 'B', 70],
      ['A', 'C', 25],
    ],
    harvest: { WLD: h(150), B: h(60), D: h(30) },
  })
  assert.deepEqual(ranking({ data, lens: 'tonnes' }), [
    { id: 'B', value: 60, share: 40 },
    { id: 'D', value: 30, share: 20 },
  ])
  assert.equal(data.trade, 100)
  assert.deepEqual(ranking({ data, lens: 'exports' })[0], { id: 'C', value: 70, share: 70 })
  assert.deepEqual(ranking({ data, lens: 'imports' })[0], { id: 'B', value: 75, share: 75 })
  assert.deepEqual(data.routes[0], ['C', 'B', 70])
})
test('every heading is labelled, trade balances, and all related products open', () => {
  assert.equal(goods.length, 209)
  assert.equal(goods.filter((g) => g.producer).length, 17)
  for (const g of goods) {
    const m = markets[g.code]
    assert.match(g.code, /^\d{4}$/)
    assert.ok(g.full && g.name && (crops[g.code] || farmInputs[g.code] || farmLabels[g.code]), g.code)
    assert.ok(m.countries.every((r) => countries[r.id]?.name))
    for (const lens of ['exports', 'imports'] as const)
      assert.equal(
        m.countries.reduce((sum, r) => sum + (r[lens] ?? 0), 0),
        g.trade,
      )
    if (m.world) for (const k of ['tonnes', 'ha', 'yield'] as const) assert.equal(m.world[k].length, 25)
  }
  for (const code of [...related.flat(), ...Object.keys(crops), '0901', '3104', '8432']) assert.ok(markets[code], code)
  assert.equal(markets['3104'].world, undefined)
  assert.deepEqual(
    ['1801', '1804', '1806'].map((c) => ranking({ data: markets[c], lens: 'exports' })[0].id),
    ['CIV', 'NLD', 'DEU'],
  )
})
test('2024 wheat totals and Egypt supplier values match the atlas', () => {
  const wheat = markets['1001']
  assert.equal(wheat.world?.tonnes.at(-1), 798481711.07)
  assert.equal(wheat.trade, 57515148922)
  assert.deepEqual(wheat.routes[0], ['RUS', 'EGY', 3057344485])
  const purchases = JSON.parse(gunzipSync(readFileSync('src/data/atlas/products/EGY.json.gz')).toString())
  const route = flows({ purchases, seller: 'RUS' }).find((f) => f.code === '1001')!
  assert.equal(route.value, wheat.routes[0][2])
  assert.equal(route.total, wheat.countries.find((c) => c.id === 'EGY')?.imports)
  assert.equal(route.share.toFixed(2), '58.76')
  assert.deepEqual([goods[0].producer?.id, goods[0].seller.id, goods[0].buyer.id], ['CHN', 'RUS', 'EGY'])
})

test('wheat colours distinguish quantities within the former top fifth', () => {
  const rows = ranking({ data: markets['1001'], lens: 'tonnes' })
  const china = rows.find((r) => r.id === 'CHN')!,
    france = rows.find((r) => r.id === 'FRA')!
  const scale = magnitudeScale({ peak: rows[0].value, unit: 't' })
  assert.equal(scale.position(china.value), 1)
  assert.ok(scale.position(france.value) < 0.5)
  assert.equal(scale.position(china.value / 4), 0.5)
  assert.notEqual(scale.shade(china.value), scale.shade(france.value))
  assert.equal(scale.shade(undefined), missingColor)
  assert.notEqual(scale.shade(0), missingColor)
})
test('numeric keys cover every market and position labels at the indicated value', () => {
  for (const g of goods)
    for (const peak of [g.producer?.value, g.seller.value, g.buyer.value]) {
      if (!peak) continue
      const scale = magnitudeScale({ peak, unit: 't' })
      assert.equal(scale.ticks[0].value, 0)
      assert.equal(scale.ticks.at(-1)?.value, peak)
      for (const [i, tick] of scale.ticks.entries()) {
        assert.equal(tick.at, scale.position(tick.value))
        if (i) assert.ok(tick.at - scale.ticks[i - 1].at > 0.17, g.code)
      }
    }
})
