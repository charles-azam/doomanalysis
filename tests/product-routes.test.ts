import test from 'node:test'
import assert from 'node:assert/strict'
import { routeFiles } from '../src/data/atlas/product-routes.ts'
import { tradeTotals, exchange, routeTrade, routeShare, type ProductRoutes } from '../src/model/product-routes.ts'
import { productMatches, productPriority, headings } from '../src/model/product-labels.ts'

test('trade reverses with the reporting country and includes partners outside the atlas', () => {
  const routes: ProductRoutes = {
    FRA: [
      ['USA', 60],
      ['S19', 40],
    ],
    USA: [['FRA', 20]],
    DEU: [['FRA', 80]],
  }
  const trade = routeTrade({ routes, id: 'FRA' })
  const [main, reverse] = exchange({ routes, home: 'FRA', peer: 'USA' })
  assert.deepEqual([main.seller, main.buyer, main.value, main.exportShare, main.importShare], ['USA', 'FRA', 60, 100, 60])
  assert.deepEqual(
    [reverse.seller, reverse.buyer, reverse.value, reverse.exportShare, reverse.importShare],
    ['FRA', 'USA', 20, 20, 100],
  )
  assert.equal(trade.imports.USA, routeTrade({ routes, id: 'USA' }).exports.FRA)
  assert.equal(trade.imports.G001, 100)
  assert.equal(trade.exports.G001, 100)
  assert.equal(routeShare({ trade, partner: 'USA', sort: 'imports' }), 60)
  assert.equal(routeShare({ trade, partner: 'USA', sort: 'exports' }), 20)
  assert.equal(routeShare({ trade, partner: 'USA', sort: 'total' }), 40)
  assert.equal(routeShare({ trade: routeTrade({ routes, id: 'DEU' }), partner: 'FRA', sort: 'exports' }), undefined)
})

test('direct product names and aliases rank above mentions in other headings', () => {
  for (const [query, expected] of [
    ['crude oil', '2709'],
    ['chips', '8542'],
    ['wheat', '1001'],
    ['0101', '0101'],
  ]) {
    const results = headings
      .filter((code) => productMatches({ code, query }))
      .sort((a, b) => productPriority({ code: a, query }) - productPriority({ code: b, query }))
    assert.equal(results[0], expected, query)
  }
})

test('every selectable product has a route file and French oil flows use the 2024 BACI account', () => {
  const all = routeFiles()
  assert.deepEqual(new Set(all.keys()), new Set(headings))
  const routes: ProductRoutes = JSON.parse('{' + all.get('2709')!.join(',') + '}')
  const trade = routeTrade({ routes, id: 'FRA' })
  assert.equal(trade.imports.G001, 28_301_062_197)
  assert.equal(trade.exports.G001, 261_924_074)
  assert.equal(trade.imports.USA, 6_338_944_123)
  assert.equal(routeShare({ trade, partner: 'USA', sort: 'imports' })?.toFixed(1), '22.4')
})

test('selecting a trade partner only shows bilateral values, even when one side is missing', () => {
  const trade = { exports: { G001: 300, CHN: 40, DEU: 260 }, imports: { G001: 75, CHN: 53, ITA: 22 } }
  const totals = (partner: string, product = '') => tradeTotals({ trade, partner, product })
  assert.deepEqual(totals('CHN'), { sold: 40, bought: 53, balance: -13, recorded: true })
  assert.equal(totals('ITA').balance, undefined)
  assert.equal(totals('ITA', '2709').balance, -22)
  assert.equal(totals('USA', '2709').recorded, false)
  assert.equal(totals('USA', '2709').balance, undefined)
  assert.equal(totals('').balance, 225)
})
