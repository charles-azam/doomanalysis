import test from 'node:test'
import assert from 'node:assert/strict'
import { history, trade, directory, snapshot } from '../src/data/atlas/sectors.ts'
import { products, sectors, series, sectorPath, marketMetric, type Product } from '../src/model/sector.ts'
import { data } from '../src/data/atlas/energy.ts'
import { buyers } from '../src/data/atlas/product-routes.ts'
import { industryFor } from '../src/model/trade-products.ts'

test('industry maps and market links preserve the chosen country and product', () => {
  assert.equal(directory.length, 6)
  for (const { slug, metrics, goods, share } of directory) {
    assert.ok(share > 0 && share <= 100)
    const places = snapshot(slug)
    for (const key of metrics) {
      assert.ok(
        places.some((p) => p.current[key] > 0),
        key,
      )
      for (const p of places) assert.equal(p.current[key], history[p.id]?.[2024]?.[key])
      assert.ok(series[key][2])
    }
    for (const product of goods) {
      const m = marketMetric({ slug, product })
      if (slug === 'semiconductors' || slug === 'critical-minerals') assert.ok(m && metrics.some((k) => k === m))
      assert.ok(trade.WLD[product]?.exports.length)
    }
    assert.ok(sectorPath(slug, 'FRA').endsWith('?country=FRA'))
  }
  assert.equal(marketMetric({ slug: 'critical-minerals', product: '7403' }), 'refCopper')
  assert.equal(industryFor('2711'), 'natural-gas')
  assert.equal(industryFor('2701'), 'coal')
  assert.equal(industryFor('8401'), 'nuclear')
  assert.equal(industryFor('8486'), 'semiconductors')
})
test('UN annual output, plant inputs and energy balances retain their units and coverage', () => {
  for (const [id, h] of Object.entries(history))
    for (const [year, r] of Object.entries(h)) {
      const energy = data[id]?.[+year]
      if (r.power != null) assert.ok(Math.abs(r.power - energy!.power! / 1000) < 1e-6)
      if (r.reactors != null) assert.ok(Math.abs(r.reactors - energy!.reactors! / 1000) < 1e-6)
      if (r.gasRatio != null) assert.ok(Math.abs(r.gasRatio * r.gas - 100 * ((r.gasIn ?? 0) - (r.gasOut ?? 0))) < 1e-8)
    }
  assert.equal(history.WLD[2024].gasRatio, undefined)
  assert.equal(history.CHN[2024].coking, undefined)
  assert.equal(history.CHN[2024].coalGrid, 61784810.08902001 / 1e6)
  assert.equal(history.FRA[2024].gasGrid, 165556.1655 / 1e6)
  assert.ok(history.USA[2024].gasRatio < 0)
  assert.equal(history.FRA[2024].nuclearShare, (100 * history.FRA[2024].reactors) / history.FRA[2024].power)
})
test('USGS series keep reported totals, separate stages and withheld production', () => {
  for (let y = 2020; y <= 2024; y++)
    for (const key of [...sectors['critical-minerals'].metrics, 'uranium']) assert.ok(history.WLD[y][key] > 0, key)
  assert.equal(history.COD[2024].cobalt, 226)
  assert.equal(history.COG?.[2024]?.cobalt, undefined)
  assert.equal(history.CHN[2024].refCobalt, 183.2)
  assert.equal(history.USA[2024].lithium, undefined)
  assert.equal(history.AUS[2024].lithium, 82.7)
  assert.equal(history.KAZ[2024].uranium, 23.27)
  assert.equal(history.CHN[2024].refCopper, 12400)
  assert.equal(history.WLD[2024].copper, 23000)
})
test('all bilateral flows balance and each product fits its parent Economy heading', () => {
  const codes = Object.keys(products) as Product[]
  for (const code of codes) {
    const market = trade.WLD[code]!
    const sum = (rows: [string, number][]) => rows.reduce((s, [, v]) => s + v, 0)
    assert.equal(sum(market.exports), sum(market.imports))
    for (const [seller, v] of market.exports) {
      const flows = trade[seller][code]!.exports
      assert.equal(sum(flows), v)
      for (const [buyer, val] of flows) assert.equal(trade[buyer][code]!.imports.find(([s]) => s === seller)?.[1], val)
    }
  }
  for (const [id, purchases] of buyers())
    for (const code of codes) {
      const full = new Map(purchases[code.slice(0, 4)] ?? [])
      for (const [seller, v] of trade[id]?.[code]?.imports ?? []) {
        if (code.length === 4) assert.equal(v, full.get(seller))
        else assert.ok(v <= full.get(seller)!, code + ' ' + seller + ' to ' + id)
      }
    }
  assert.equal(trade.FRA['271121']!.imports[0][0], 'NOR')
  assert.equal(trade.FRA['271111']!.imports[0][0], 'RUS')
  assert.ok(history.WLD[2024]['854231'] + history.WLD[2024]['854232'] < history.WLD[2024]['8542'])
})
