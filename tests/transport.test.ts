import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { dependency, type Shipping } from '../src/model/shipping.ts'
import { history, trade } from '../src/data/atlas/sectors.ts'
import { industryFor } from '../src/model/trade-products.ts'
import {
  linkedProduct,
  measureYear,
  sectors,
  series,
  transportSectors,
  worldTotals,
  type Metric,
} from '../src/model/sector.ts'
import { atlasSources } from '../src/data/robot-atlas.ts'
import { supplySources } from '../src/data/robot-supply.ts'
import { evidence } from '../src/data/production/evidence.ts'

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
      if (series[metric][3] !== 'BACI') continue
      const side = metric.endsWith('In') ? 'imports' : 'exports'
      assert.equal(
        trade.WLD[product]![side].reduce((s, [, v]) => s + v, 0),
        world[metric],
        metric,
      )
    }
})

test('World rail totals keep one coverage and the compared year holds every large network', () => {
  // Global rows of the UIC table, in km, billion tonne-km and billion passenger-km.
  const published: [Metric, number, number, number][] = [
    ['railKm', 1139411, 1150339, 1168354],
    ['railFreight', 11344.477, 11533.517, 11805.258],
    ['railPassengers', 4176.972, 2228.534, 4195.012],
  ]
  const countries = Object.entries(history).filter(([id]) => id !== 'WLD')
  const reported = ({ metric, year }: { metric: Metric; year: number }) =>
    countries.filter(([, h]) => h[year]?.[metric] != null).map(([id, h]) => ({ id, value: h[year][metric] }))
  const sum = (rows: { value: number }[]) => rows.reduce((total, row) => total + row.value, 0)
  for (const [metric, ...totals] of published) {
    assert.deepEqual([2019, 2021, 2024].map((y) => history.WLD[y][metric]), totals)
    assert.equal(measureYear({ metric, id: 'WLD' }), 2024)
    const year = measureYear({ metric, id: 'FRA' })
    const present = new Set(reported({ metric, year }).map((row) => row.id))
    for (let y = 2015; y <= 2021; y++) {
      const rows = reported({ metric, year: y })
      for (const row of rows)
        if (row.value > 0.05 * sum(rows)) assert.ok(present.has(row.id), [metric, y, row.id].join(' '))
    }
    // No sum of countries may pass for the world.
    assert.ok(sum(reported({ metric, year })) < history.WLD[year][metric])
    if (metric !== 'railKm') assert.ok(sum(reported({ metric, year })) > 0.95 * history.WLD[year][metric])
  }
  const last = ({ id, metric }: { id: string; metric: Metric }) =>
    Math.max(...Object.keys(history[id]).map(Number).filter((y) => history[id][y][metric] != null))
  assert.match(worldTotals.railFreight!.gap, /China/)
  assert.equal(last({ id: 'CHN', metric: 'railFreight' }), 2019)
  assert.match(worldTotals.railPassengers!.gap, /South Korea, then Japan and Germany/)
  assert.deepEqual(['KOR', 'JPN', 'DEU'].map((id) => last({ id, metric: 'railPassengers' })), [2019, 2020, 2020])
  assert.match(worldTotals.railKm!.gap, /Japan, Brazil and Australia/)
  for (const id of ['JPN', 'BRA', 'AUS']) assert.equal(history[id][2021]?.railKm, undefined)
  // Later country reports stay in the history.
  assert.equal(history.FRA[2021].railFreight, 35.7513)
})
test('Withdrawn supplier pages stay out of the sources', () => {
  const links = [...Object.values(evidence).map(([, url]) => url), ...Object.values(atlasSources), ...Object.values(supplySources)]
  for (const gone of ['shipping-with-maersk-go', 'miniature-gear-units/csf-2up', 'legacy.harmonicdrive.net'])
    assert.ok(!links.some((url) => url.includes(gone)), gone)
})
