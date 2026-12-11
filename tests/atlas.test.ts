import assert from 'node:assert/strict'
import test from 'node:test'
import geography from 'world-atlas/countries-110m.json' with { type: 'json' }
import {
  balances,
  byISO,
  commonYear,
  comparisons,
  countries,
  directions,
  families,
  indicators,
  load,
  places,
  quotes,
  trade,
} from '../src/atlas/data.ts'
import { indicatorURL, isWaterShare, legend, pathData, reported, short } from '../src/atlas/format.ts'

test('Missing years break lines and a single observation remains visible', () => {
  const size = { width: 100, height: 24 }
  assert.equal(
    pathData({
      points: [
        [2001, 0],
        [2002, 1],
        [2004, 0],
      ],
      ...size,
    }).d,
    'M2,21L34,3M98,21',
  )
  assert.equal(pathData({ points: [[2012, 0]], ...size }).d, 'M2,12')
  assert.equal(reported({ id: 'undernourishment', value: 2.5 }), '≤2.5')
  assert.equal(reported({ id: 'water_households', value: 164 }), 'Flagged')
  assert.equal(reported({ id: 'population', value: 164 }), '164')
  assert.deepEqual(legend({ values: [] }).cuts, [])
  assert.deepEqual(legend({ values: [0, 0, 0, 0, 0, 0, 70] }).cuts, [0, 70])
})

test('Every historical series has a unique route, source, unit and ordered years', () => {
  assert.equal(new Set(places.map((p) => p.url)).size, places.length)
  assert.equal(new Set(indicators.map((i) => indicatorURL(i.id))).size, indicators.length)
  assert.equal(families.flatMap((f) => f.items).length, indicators.length)
  const ids = new Set(indicators.map((i) => i.id))
  for (const i of indicators) assert.ok(i.code && i.url && i.source && i.unit && i.definition, i.id)
  for (const [iso, country] of Object.entries(countries)) {
    for (const [id, series] of Object.entries(country.series)) {
      assert.ok(ids.has(id) && series.length)
      let last = 1989
      for (const [year, value] of series) {
        assert.ok(Number.isInteger(year) && year > last && Number.isFinite(value))
        last = year
      }
    }
    for (const q of quotes[iso] ?? []) assert.ok(q.source.article && q.source.revision && q.source.date && q.text)
  }
})

test('Every map distinguishes rounded bounds after excluding places without polygons', () => {
  const ids = new Set(geography.objects.countries.geometries.map((g) => ('id' in g ? String(g.id) : '')))
  for (const { id } of indicators) {
    const year = commonYear({ id })
    const values = comparisons({ id, year })
      .filter((r) => r.numeric && ids.has(r.numeric) && (!isWaterShare(id) || (r.value >= 0 && r.value <= 100)))
      .map((r) => r.value)
    const { cuts } = legend({ values })
    assert.equal(new Set(cuts.map(short)).size, cuts.length, id)
    if (values.length) assert.equal(cuts[0], Math.min(...values))
  }
})

test('Bilateral product details reconcile with every displayed value and leading partner', () => {
  type Detail = Record<'imports' | 'exports', Record<string, [string, number][]>>
  for (const [iso, country] of Object.entries(trade.countries)) {
    const detail = load<Detail>('trade/' + iso)
    for (const d of directions) {
      const flow = country[d]
      assert.equal(
        flow.products.reduce((s, row) => s + row[1], 0),
        flow.total,
      )
      assert.equal(
        flow.partners.reduce((s, row) => s + row[1], 0),
        flow.total,
      )
      for (const [id, total, partner, value] of [...flow.products, ...(trade.essentials?.countries[iso]?.[d].products ?? [])]) {
        const rows = detail[d][id]
        assert.equal(
          rows.reduce((s, row) => s + row[1], 0),
          total,
        )
        assert.deepEqual(rows[0], [partner, value])
      }
    }
  }
  assert.equal(byISO.EGY.url, '/world/egypt/')
  const { values: wheat } = balances.countries.EGY.wheat
  assert.equal(wheat.production + wheat.imports - wheat.exports - wheat.stocks, wheat.supply)
  assert.ok(Math.abs(((wheat.imports - wheat.exports) / wheat.supply) * 100 - wheat.netShare) < 1e-8)
  const gas = balances.countries.FRA.gas.values
  assert.ok(Math.abs(gas.netImports - gas.imports + gas.exports) < 1e-8)
})
