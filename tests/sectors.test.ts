import {
  transportRoutes,
  powerRoutes,
  routes,
  traceSupply,
  supplyPath,
  inputExample,
} from '../src/model/industry-network.ts'
import { isFarm } from '../src/model/agriculture.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { history, trade, directory, imputed, snapshot } from '../src/data/atlas/sectors.ts'
import {
  amountBehind,
  sectorSelection,
  mineralPath,
  metricYear,
  equipment,
  powerSectors,
  processes,
  products,
  sectors,
  series,
  sectorPath,
  marketMetric,
  linkedProduct,
  type Product,
} from '../src/model/sector.ts'
import { data } from '../src/data/atlas/energy.ts'
import { buyers } from '../src/data/atlas/product-routes.ts'
import { industryFor } from '../src/model/trade-products.ts'

test('industry maps and market links preserve the chosen country and product', () => {
  assert.equal(directory.length, 20)
  for (const { slug, metrics, goods, share } of directory) {
    assert.ok(share > 0 && share <= 100)
    const places = snapshot(slug)
    for (const key of metrics) {
      assert.ok(
        places.some((p) => p.current[key] > 0),
        key,
      )
      for (const p of places) assert.equal(p.current[key], history[p.id]?.[metricYear(key)]?.[key])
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
test('a share of the electricity or of the gas comes with its terawatt-hours or its energy', () => {
  const shares = [['solar', 'solarShare', 'power'], ['wind', 'windShare', 'power'], ['nuclear', 'nuclearShare', 'power'], ['natural-gas', 'gasRatio', 'gas']] as const
  for (const [slug, metric, whole] of shares) {
    let seen = 0
    for (const { id, current } of snapshot(slug)) {
      if (current[metric] == null) continue
      const amount = amountBehind({ row: current, metric }), total = history[id][metricYear(metric)][whole]
      assert.ok(amount !== undefined || metric === 'gasRatio', slug + ' ' + id)
      if (amount === undefined) continue
      seen++
      assert.ok(Math.abs(amount.value - (current[metric] * total) / 100) < 1e-6 * Math.max(1, total), slug + ' ' + id)
    }
    assert.ok(seen >= 20, slug + ' ' + seen)
  }
  assert.equal(amountBehind({ row: { evShare: 20, vehicles: 3 }, metric: 'evShare' }), undefined, 'the sales are not in the data')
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

test('steel distinguishes crude output, mill power, imported raw materials and finished demand', () => {
  const germany = history.DEU[2024]
  assert.equal(germany.crudeSteel, 37.2)
  assert.equal(germany.steelPower, 22.107)
  assert.equal(germany.steelUse, 26)
  assert.equal(germany.oreIn, 34.9)
  assert.equal(germany.scrapIn, 4.3)
  assert.equal(germany.routeElectric, 29.1)
  assert.equal(history.IND[2024].steelPower, undefined)
  // USGS lists the countries that World Steel groups. China counts usable ore, not the crude ore beside it.
  assert.equal(history.CHN[2024].ironOre, 292.783)
  assert.equal(history.RUS[2024].ironOre, 90.4)
  assert.equal(history.IRN[2024].ironOre, 95.440943)
  assert.equal(history.KAZ[2024].ironOre, 36.96)
  assert.equal(history.UKR[2024].ironOre, 54.7)
  assert.equal(history.UKR[2023].ironOre, 28.8)
  assert.equal(history.USA[2024].ironOre, 45.1)
  assert.equal(history.BHR[2024]?.ironOre, undefined)
  assert.equal(history.WLD[2024].crudeSteel, 1884.6)
  assert.equal(Math.round(history.WLD[2024].ironOre), 2601)
  assert.equal(history.WLD[2022].crudeSteel, 1890.2)
  assert.equal(history.FRA[2020].steelUse, 12.2)
  assert.equal(trade.DEU['2601']!.imports[0][0], 'SWE')
  for (const rows of Object.values(history)) {
    const row = rows[2024]
    if (row?.routeElectric != null)
      assert.ok(Math.abs(row.routeElectric + row.routeOxygen + row.routeOther - 100) < 0.2)
  }
})
test('fertilizer accounts retain FAO world totals and distinguish mass, area and trade', () => {
  const world = history.WLD[2024]
  assert.equal(Math.round(world.nUse + world.pUse + world.kUse), 197)
  assert.equal(history.BRA[2024].kHa, 132.53)
  assert.equal(history.BRA[2024].kIn, 8.718811)
  assert.equal(history.CHN[2024].nProd, 30.161179)
  assert.equal(history.FRA[2024].kProd, 0)
  const flag = (id: string, year: number) => imputed({ id, key: 'kProd', year })
  assert.deepEqual(
    [2018, 2019, 2024].map((year) => flag('CHN', year)),
    [false, true, true],
  )
  assert.equal(flag('RUS', 2024), false)
  assert.ok(
    snapshot('fertilizers')
      .find((p) => p.id === 'CHN')!
      .imputed.includes('kProd'),
  )
  for (const k of sectors.fertilizers.metrics) for (let y = 2000; y <= 2024; y++) assert.ok(history.WLD[y][k] > 0)
})
test('trade links follow the selected input and retain fertilizer maps in Agriculture', () => {
  for (const slug of ['steel', 'fertilizers'] as const) {
    for (const code of sectors[slug].goods) assert.equal(industryFor(code), slug)
    for (const metric of sectors[slug].metrics) {
      const code = linkedProduct({ slug, metric })
      assert.ok(sectors[slug].goods.some((k) => k === code))
    }
  }
  assert.equal(marketMetric({ slug: 'steel', product: '2601' }), 'ironOre')
  assert.equal(linkedProduct({ slug: 'fertilizers', metric: 'kUse' }), '3104')
  assert.equal(marketMetric({ slug: 'fertilizers', product: '3105' }), undefined)
  assert.ok(isFarm('3104'))
  assert.ok(!isFarm('2814'))
})

test('industrial routes work from an input, a material or its end use', () => {
  assert.deepEqual(
    traceSupply('electricity').selected.map((s) => s.slug),
    ['steel', 'cement', 'aluminium', 'copper'],
  )
  assert.deepEqual(
    traceSupply('Packaging').selected.map((s) => s.slug),
    ['aluminium', 'plastics'],
  )
  assert.ok(traceSupply('Power grids').selected.some((s) => s.slug === 'plastics'))
  for (const route of [...routes, ...powerRoutes, ...transportRoutes]) {
    assert.equal(traceSupply(route.slug).material, route)
    assert.ok(sectors[route.slug].metrics.some((m) => m === route.metric))
    for (const item of [...route.feed, ...route.uses]) assert.ok(traceSupply(item).selected.includes(route))
    assert.equal(
      supplyPath({ id: 'CHN', slug: route.slug, metric: route.metric }),
      '/industries/' + route.slug + '/?country=CHN&measure=' + route.metric,
    )
  }
  for (const slug of processes) {
    for (const product of sectors[slug].goods) assert.equal(industryFor(product.slice(0, 4)), slug)
    for (const metric of sectors[slug].metrics) {
      const code = linkedProduct({ slug, metric })
      assert.ok(sectors[slug].goods.some((k) => k === code))
    }
  }
})
test('industrial production retains separate grades and avoids counting wet and dry ore twice', () => {
  assert.equal(history.GIN[2024].bauxite, 141.708931)
  assert.equal(history.IDN[2024].bauxite, 9.9)
  assert.equal(Math.round(history.WLD[2024].bauxite), 427)
  assert.equal(history.USA[2024].bauxite, undefined)
  assert.equal(history.SAU[2024].bauxite, 6.1)
  assert.equal(history.CHN[2024].aluminium, 44.005)
  assert.equal(history.USA[2024].aluminium, 0.676)
  assert.equal(history.USA[2024].cement, 85)
  assert.equal(history.IND[2024].cement, 440)
  assert.equal(Math.round(history.FRA[2024].cementPerson), 218)
  assert.equal(trade.CHN['2606']!.imports[0][0], 'GIN')
  for (const field of ['cement', 'aluminium', 'bauxite', 'alumina', 'ironOre']) {
    for (let y = 2021; y <= 2024; y++) {
      const sum = Object.entries(history).reduce((s, [id, h]) => s + (id !== 'WLD' ? (h[y]?.[field] ?? 0) : 0), 0)
      assert.ok(Math.abs(history.WLD[y][field] - sum) < 1e-6 && sum > 0)
    }
  }
  assert.equal(inputExample({ slug: 'aluminium', row: { aluminium: 1 } })?.quantity, 13.448)
  assert.equal(inputExample({ slug: 'cement', row: { cement: 1 } })?.quantity, 0.71 * 3.6)
  assert.equal(inputExample({ slug: 'cement', row: {} }), undefined)
})
test('polymer totals reconcile with all fourteen headings, excluding downstream goods and scrap', () => {
  for (const [id, h] of Object.entries(history)) {
    const row = h[2024]
    if (!row) continue
    for (const flow of ['imports', 'exports'] as const) {
      const sum = Array.from({ length: 14 }, (_, i) => trade[id]?.[String(3901 + i) as Product]?.[flow] ?? [])
        .flat()
        .reduce((s, [, v]) => s + v, 0)
      assert.equal(row[flow === 'imports' ? 'resinIn' : 'resinOut'] ?? 0, sum, id)
    }
    assert.equal(row.cuOreIn ?? 0, trade[id]?.['2603']?.imports.reduce((s, [, v]) => s + v, 0) ?? 0)
  }
  for (const key of ['clinker', 'cement', 'pe'])
    for (let year = 2022; year <= 2024; year++) {
      const r = history.WLD[year]
      assert.ok(r[key + 'In'] > 0 && Math.abs(r[key + 'In'] - r[key + 'Out']) < 1e-6)
    }
  assert.equal(Math.round(history.WLD[2024].cementOut), 123)
  assert.equal(Math.round(history.WLD[2024].clinkerOut), 75)
  assert.equal(history.USA[2024].resinOut, 44039137796)
  assert.equal(history.CHN[2024].cuOreIn, 66203440366)
})

test('generation, capacity and equipment trade use separate physical and financial series', () => {
  assert.equal(history.CHN[2024].solarCapacity, 887.0998)
  assert.equal(history.CHN[2024].windCapacity, 521.26575)
  assert.equal(history.WLD[2024].batteryOut, 117241841058)
  for (const k of ['solar', 'wind']) {
    for (const h of Object.values(history)) {
      const r = h[2024]
      if (!r) continue
      if (r[k] != null && r.power > 0) assert.equal(r[k + 'Share'], (100 * r[k]) / r.power)
      else assert.equal(r[k + 'Share'], undefined)
      if (r[k + 'Capacity'] != null && h[2023]?.[k + 'Capacity'] != null)
        assert.ok(Math.abs(r[k + 'Change'] - (r[k + 'Capacity'] - h[2023][k + 'Capacity'])) < 1e-8)
      else assert.equal(r[k + 'Change'], undefined)
    }
  }
  for (const slug of powerSectors) {
    const [code, key] = equipment[slug]
    for (const y of [2022, 2023, 2024]) {
      assert.ok(history.WLD[y][key + 'Out'] > 0)
      assert.equal(history.WLD[y][key + 'In'], history.WLD[y][key + 'Out'])
    }
    for (const [id, h] of Object.entries(history)) {
      for (const side of ['imports', 'exports'] as const) {
        const v = trade[id]?.[code]?.[side].reduce((s, [, v]) => s + v, 0) ?? 0
        assert.equal(h[2024]?.[key + (side === 'imports' ? 'In' : 'Out')] ?? 0, v, id + ' ' + code + ' ' + side)
      }
    }
    for (const metric of sectors[slug].metrics) {
      const good = linkedProduct({ slug, metric })
      assert.ok(sectors[slug].goods.some((k) => k === good))
      if (series[metric][3] === 'BACI') assert.equal(good, code)
    }
  }
  assert.equal(industryFor('850231'), 'wind')
  assert.equal(industryFor('854143'), 'solar')
  assert.equal(industryFor('850760'), 'batteries')
  assert.equal(industryFor('8541'), 'semiconductors')
  assert.equal(traceSupply('Grid electricity').selected.length, 4)
  assert.deepEqual(
    traceSupply('graphite').selected.map((r) => r.slug),
    ['batteries'],
  )
})

test('a saved industry view restores the country and commodity before linking to resources', () => {
  const places = snapshot('nuclear')
  for (const id of ['FRA', 'KAZ', 'AUS', 'CAN']) {
    const query = new URLSearchParams({ country: id, measure: 'uranium', product: '284410' })
    const view = sectorSelection({ slug: 'nuclear', places, query })
    assert.deepEqual(view, { id, metric: 'uranium', product: '284410' })
    assert.equal(
      mineralPath({ id: view.id, mineral: 'uranium' }),
      '/planet/minerals/?mineral=uranium&country=' + id + '&cost=130#mineral-map',
    )
  }
  const fallback = sectorSelection({ slug: 'nuclear', places, query: new URLSearchParams('country=ZZZ&measure=fake') })
  assert.equal(fallback.id, 'WLD')
  assert.equal(
    mineralPath({ id: fallback.id, mineral: 'uranium' }),
    '/planet/minerals/?mineral=uranium&country=AUS&cost=130#mineral-map',
  )
  assert.equal(mineralPath({ id: 'CHL', mineral: 'copper' }), '/planet/minerals/?mineral=copper&country=CHL')
})
