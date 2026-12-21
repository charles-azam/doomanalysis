import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { dependency, type Shipping } from '../src/model/shipping.ts'
import { history, trade } from '../src/data/atlas/sectors.ts'
import { industryFor } from '../src/model/trade-products.ts'
import { linkedProduct, metricYear, sectors, transportSectors, series } from '../src/model/sector.ts'

test('Shipping exposure uses the right denominator and rejects missing and impossible flows', () => {
  const exposure = { sea: 40, total: 100, via: { first: 20, second: 41, third: 0 } }
  assert.deepEqual(dependency({ exposure, passage: 'first' }), { share: 50, all: 20, value: 20 })
  assert.equal(dependency({ exposure, passage: 'second' }), undefined)
  assert.equal(dependency({ exposure, passage: 'third' })?.share, 0)
  assert.equal(dependency({ exposure, passage: 'fourth' }), undefined)
  assert.equal(dependency({ passage: 'first' }), undefined)
})
const ocean: Shipping = JSON.parse(gunzipSync(readFileSync('src/data/atlas/shipping.json.gz')).toString())
test('Reported transits and consecutive port calls remain separate from modeled trade values', () => {
  assert.deepEqual(ocean.passages.chokepoint1.annual.slice(-3), [26895, 14497, 14070])
  assert.equal(Object.keys(ocean.passages).length, 28)
  const suez = dependency({ exposure: ocean.imports.FRA, passage: 'chokepoint1' })!
  assert.equal(suez.value, 39907583955)
  assert.equal(suez.share.toFixed(2), '18.10')
  assert.equal(suez.all.toFixed(2), '5.47')
  assert.equal(ocean.exports.VGB.via.chokepoint24, undefined)
  assert.equal(ocean.ports.port985.calls, 3720)
  assert.equal(ocean.ports[ocean.ports.port985.next[0]].name, 'Rotterdam')
  for (const [id, keys] of Object.entries(ocean.countries)) {
    assert.ok(keys.length <= 3)
    for (const key of keys) {
      const port = ocean.ports[key]
      assert.equal(port.id, id)
      for (const peer of [...port.next, ...port.previous]) assert.ok(ocean.ports[peer].point)
    }
  }
  for (const side of [ocean.exports, ocean.imports])
    for (const exposure of Object.values(side)) {
      for (const passage of Object.keys(exposure.via)) {
        assert.ok(ocean.passages[passage])
        assert.ok(dependency({ exposure, passage })!.share <= 100)
      }
    }
})
test('Transport measures preserve coverage, units, product links and equipment trade totals', () => {
  const world = history.WLD[2024]
  assert.equal(world.vehicles, 92.504338)
  assert.equal(world.evShare, 21)
  assert.equal(history.CHN[2024].evShare, 48)
  assert.equal(world.containers, 913.279048)
  assert.equal(history.FRA[2023].airFreight, 4.30169)
  assert.equal(history.CHN[2021]?.railFreight, undefined)
  assert.equal(Math.round(world.jetFuel), 8242)
  assert.equal(industryFor('8609'), 'shipping')
  assert.equal(industryFor('8603'), 'railways')
  assert.equal(industryFor('8802'), 'aviation')
  assert.equal(industryFor('8703'), 'automotive')
  for (const slug of transportSectors)
    for (const metric of sectors[slug].metrics) {
      const product = linkedProduct({ metric, slug })
      assert.ok(sectors[slug].goods.some((k) => k === product))
      const year = metricYear(metric)
      if (year === 2021) {
        const sum = Object.entries(history).reduce((s, [id, h]) => s + (id === 'WLD' ? 0 : (h[year]?.[metric] ?? 0)), 0)
        assert.ok(Math.abs(sum - history.WLD[year][metric]) < 1e-5)
      }
      if (series[metric][3] !== 'BACI') continue
      const side = metric.endsWith('In') ? 'imports' : 'exports'
      assert.equal(
        trade.WLD[product]![side].reduce((s, [, v]) => s + v, 0),
        world[metric],
        metric,
      )
    }
})
