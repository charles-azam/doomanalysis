import test from 'node:test'
import assert from 'node:assert/strict'
import { data, world, oil } from '../src/data/atlas/energy.ts'
import { balanceBands, netOil, value, energyYear, type Reading } from '../src/model/energy.ts'
import { buyers } from '../src/data/atlas/product-routes.ts'
import { industryFor } from '../src/model/trade-products.ts'

test('energy use and dependence keep signs, units and missing observations distinct', () => {
  const r: Reading = {
    production: 2e6,
    imports: 30,
    exports: -50,
    supply: 10,
    primary: 25,
    refined: -5,
    oilIn: 10,
    oilOut: -3,
    fuelOut: -2,
    crude: 1456,
    power: 2000,
  }
  assert.equal(value({ metric: 'production', r }), 2)
  assert.equal(value({ metric: 'power', r }), 2)
  assert.equal(value({ metric: 'crude', r }), 1.456)
  assert.equal(value({ metric: 'refinery', r }), undefined)
  assert.equal(value({ metric: 'dependence', r }), -200)
  assert.equal(value({ metric: 'oilDependence', r }), 25)
  assert.equal(value({ metric: 'oilDependence', r: { primary: 0 } }), undefined)
})

test('the world diagram closes and each reported annual balance reconciles to within 1 TJ', () => {
  const { sources, uses } = balanceBands(world)
  for (const bands of [sources, uses]) {
    assert.ok(bands.every(([, v]) => v > 0))
    assert.ok(Math.abs(bands.reduce((sum, [, v]) => sum + v, 0) - world.supply!) < 1)
  }
  let checked = 0
  for (const [id, h] of Object.entries(data))
    for (const [year, r] of Object.entries(h)) {
      if (r.supply == null) continue
      const final = r.supply - (r.difference ?? 0) + (r.transfers ?? 0) + (r.conversion ?? 0) + (r.own ?? 0) + (r.loss ?? 0)
      assert.ok(Math.abs(final - r.final!) < 1, id + ' ' + year)
      const oilSupply =
        (r.oilProduction ?? 0) +
        netOil(r) +
        (r.oilMarine ?? 0) +
        (r.oilAir ?? 0) +
        (r.fuelMarine ?? 0) +
        (r.fuelAir ?? 0) +
        (r.oilStocks ?? 0) +
        (r.fuelStocks ?? 0)
      assert.ok(Math.abs(oilSupply - (r.primary ?? 0) - (r.refined ?? 0)) < 1, 'Oil ' + id + ' ' + year)
      checked++
    }
  assert.ok(checked > 5000)
  assert.equal(Object.keys(data.WLD).length, 25)
  assert.equal(Object.values(data).filter((h) => h[energyYear]?.supply).length - 1, 218)
  assert.equal(value({ r: data.FRA[2024], metric: 'crudeImports' }), 44.577)
  assert.equal(value({ r: data.FRA[2024], metric: 'refinery' }), 45.281)
})

test('oil routes reconcile to the Economy accounts without imputing missing weights', () => {
  for (const [buyer, goods] of buyers())
    for (const code of ['2709', '2710']) {
      const imports = oil[buyer]?.[code]?.imports ?? []
      assert.equal(imports.length, goods[code]?.length ?? 0)
      for (const [seller, usd] of goods[code] ?? []) {
        const l = imports.find((l) => l.id === seller)!
        assert.equal(l.usd, usd)
        assert.equal(oil[seller][code].exports.find((l) => l.id === buyer)?.tonnes, l.tonnes)
      }
      assert.equal(industryFor(code), 'oil')
    }
  assert.equal(oil.FRA['2709'].imports[0].tonnes, 10839918.393)
  assert.ok(Object.values(oil).some((country) => country['2709']?.imports.some((l) => l.tonnes === null)))
})
