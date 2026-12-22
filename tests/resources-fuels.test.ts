import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { geoArea, geoContains } from 'd3-geo'
import { cellAt, missing, reading, type Coordinate } from '../src/model/earth/field.ts'
import {
  atLocation,
  coalNames,
  countryFuel,
  fieldBook,
  fuelSources,
  geology,
  normalizeFuel,
  provinceLayer,
  recovery,
  reserveTotals,
  showFuel,
  type AssessmentBook,
  type BasinMetric,
  type Coal,
  type FieldAccount,
  type Hydrocarbons,
  type ReserveFile,
} from '../src/model/resources/fuels.ts'
import { reportedPrices } from '../src/model/resources/wells.ts'
import { offer, type OffshoreBook } from '../src/model/resources/offshore.ts'
import { getStaticPaths, GET } from '../src/pages/atlas/resources/fuels/[data].json.ts'

const load = <T>(name: string): T =>
  JSON.parse(readFileSync('src/data/atlas/resources/' + name + '.json', 'utf-8')) as T
function close(x: number, y: number, tolerance = 1e-6) {
  assert.ok(Math.abs(x - y) < tolerance, x + ' ≠ ' + y)
}
const atlas = load<Hydrocarbons>('hydrocarbons')
const stock: ReserveFile = JSON.parse(readFileSync('public' + fuelSources.reserves, 'utf-8'))
const book = load<AssessmentBook>('basins')
const norwegian = load<FieldAccount[]>('norway')
const offshore = load<OffshoreBook>('boem')

test('country selection rejects unavailable classes and keeps an absent source separate from zero', () => {
  assert.deepEqual(normalizeFuel({ fuel: 'coal', measure: 'shale', year: 1994 }), {
    fuel: 'coal',
    measure: 'production',
    year: 1994,
  })
  assert.deepEqual(normalizeFuel({ fuel: 'gas', measure: 'anthracite', year: 2040 }), {
    fuel: 'gas',
    measure: 'production',
    year: 2025,
  })
  assert.equal(normalizeFuel({ fuel: 'oil', measure: 'toString' as 'production', year: 2025 }).measure, 'production')
  const empty = { fuel: 'gas', measure: 'reserves', year: 2025, id: 'NOR', data: atlas } as const
  assert.equal(countryFuel(empty), undefined)
  assert.equal(countryFuel({ ...empty, stocks: stock }), 1645.54)
  assert.equal(countryFuel({ ...empty, measure: 'shale' }), 0)
  assert.equal(countryFuel({ ...empty, id: 'LTU', measure: 'shale' }), undefined)
  assert.equal(showFuel(0), '0')
  assert.equal(showFuel(undefined), '—')
  assert.equal(showFuel(0.000022), '<0.001')
})

test('the 2025 mapped flows reconcile to EIA world totals with production years kept separate', () => {
  const flows = { oil: [205, 84.675461191], gas: [208, 4269.756721836], coal: [209, 8789.794836504] }
  for (const kind of ['oil', 'gas', 'coal'] as const) {
    const data = atlas.eia[kind]
    let sum = 0,
      count = 0
    for (const [code, row] of Object.entries(data)) {
      assert.equal(row.length, 46)
      assert.ok(row.every((n) => n == null || (n >= 0 && Number.isFinite(n))))
      if (code === 'WLD' || row.at(-1) == null) continue
      sum += row.at(-1)!
      count++
    }
    assert.equal(count, flows[kind][0])
    close(data.WLD.at(-1)!, flows[kind][1])
    close(sum, data.WLD.at(-1)!)
  }
  const observations = { id: 'NOR', data: atlas, measure: 'production', year: 2025 } as const
  close(countryFuel({ ...observations, fuel: 'oil' })!, 1858.464235 / 1000)
  close(countryFuel({ ...observations, fuel: 'gas' })!, 4476.40472 * 0.028316846592, 1e-5)
  close(countryFuel({ ...observations, fuel: 'coal' })!, 0.092721)
  close(countryFuel({ ...observations, fuel: 'oil', id: 'GUY' })!, 0.747432142)
  for (const [id, row] of Object.entries(atlas.eia.coal)) {
    if (row.at(-1) == null) continue
    const types = (Object.keys(coalNames) as Coal[]).map((measure) =>
      countryFuel({ ...observations, fuel: 'coal', id, measure })!,
    )
    close(
      types.reduce((n, x) => n + x, 0),
      row.at(-1)!,
    )
  }
  close(atlas.eia.coalRes.WLD, 1285176.61514 * 0.90718474)
})

test('Registry adaptation is separate from EIA flows and OPEC world totals, with country coverage verified', () => {
  assert.equal(stock.year, 2025)
  assert.equal(stock.source, fuelSources.registry)
  assert.equal(stock.license, 'https://creativecommons.org/licenses/by-sa/4.0/')
  for (const key of ['oil', 'gas'] as const) {
    assert.equal(Object.keys(stock[key]).length, key === 'oil' ? 39 : 55)
    const sum = Object.values(stock[key]).reduce((a, b) => a + b, 0)
    close(sum, key === 'oil' ? 1538.12372 : 200831.23)
    assert.equal(((sum * 100) / reserveTotals[key]).toFixed(1), key === 'oil' ? '97.8' : '91.4')
    assert.equal(stock[key].WLD, undefined)
  }
  assert.equal(stock.oil.NOR, 5.9187)
  assert.equal(stock.oil.CAN, 5.08047)
  assert.equal(stock.oil.VEN, 303.701)
})

test('unproved shale vintages and Q1 drilling survey means retain their units and missing rows', () => {
  assert.equal(Object.keys(atlas.shale).length, 44)
  assert.equal(atlas.shale.USA.date, '2015-04-14')
  assert.equal(atlas.shale.TCD.date, '2014-12-29')
  assert.equal(atlas.shale.FRA.date, '2013-05-17')
  close(countryFuel({ data: atlas, id: 'CHN', fuel: 'gas', measure: 'shale', year: 2025 })!, 1115.2 * 28.316846592)
  assert.equal(atlas.dallas.length, 10)
  assert.deepEqual(atlas.dallas[0].operate.slice(-2), [41, 43])
  assert.deepEqual(atlas.dallas[0].drill.slice(-2), [65, 66])
  assert.ok(atlas.dallas[4].operate.includes(null))
  for (const row of atlas.dallas) {
    assert.equal(row.drill.length, 11)
    assert.equal(row.operate.length, 11)
    row.drill.forEach((value, i) => {
      if (value != null) assert.ok(value >= 0 && value <= 80)
      if (value != null && row.operate[i] != null) assert.ok(value >= row.operate[i]!)
    })
  }
})

test('oil survey ranges track question-specific area replies and preserve source discrepancies', () => {
  const reports = atlas.dallas
  const first = reportedPrices({ reports, year: 2016 })!
  assert.equal(first.release, undefined)
  assert.equal(first.count, undefined)
  assert.equal(first.prices[0].operate, 34)
  assert.equal(reports[0].operate[0], 29)
  assert.ok(first.prices[0].source.endsWith('.pdf#page=2'))
  assert.equal(first.prices.find((r) => r.name === 'Onshore Gulf Coast')?.drill, 62)
  const next = reportedPrices({ reports, year: 2018 })!
  assert.equal(next.prices.find((r) => r.name === 'Other US nonshale')?.drill, 54.76)
  assert.equal(reports[8].drill[2], 40.13)
  assert.equal(next.release?.rows.find((r) => r.name === 'Bakken')?.drill.n, 4)
  assert.equal(next.release?.rows.find((r) => r.name === 'Other US nonshale')?.drill.n, 34)
  const latest = reportedPrices({ reports, year: 2026 })!
  assert.deepEqual(latest.count, { operate: 118, drill: 120 })
  const midland = latest.release?.rows.find((r) => r.name === 'Permian · Midland')
  assert.deepEqual(midland?.drill, { n: 14, mean: 68.57, min: 50, max: 90 })
  assert.deepEqual(midland?.operate, { n: 13, mean: 41.54, min: 15, max: 65 })
  assert.equal(reportedPrices({ reports, year: 2027 }), undefined)
})
test('all available drilling and operating samples fit their published ranges', () => {
  let entries = 0
  for (let year = 2016; year <= 2026; year++) {
    const { prices, release } = reportedPrices({ reports: atlas.dallas, year })!
    assert.equal(new Set(prices.map((r) => r.name)).size, prices.length)
    for (const r of prices) {
      assert.ok(new URL(r.source).hostname === 'www.dallasfed.org')
      assert.ok(r.drill != null && r.drill <= 80)
      if (r.operate != null) assert.ok(r.operate <= r.drill && r.operate >= 0)
    }
    for (const r of release?.rows ?? [])
      for (const sample of [r.operate, r.drill]) {
        assert.ok(sample.n >= 4 && sample.mean >= sample.min && sample.max >= sample.mean)
        entries++
      }
  }
  assert.equal(entries, 128)
})
test('USGS assessment units reconcile in source units, including associated gas but no imputed forecasts', () => {
  assert.equal(book.areas.length, 313)
  assert.equal(new Set(book.areas.map((a) => a.id.slice(0, 4))).size, 171)
  assert.equal(book.areas.filter((a) => a.gas.length === 0).length, 4)
  let oil = 0,
    gas = 0,
    associated = 0
  for (const unit of book.areas) {
    assert.ok(unit.chance > 0 && unit.chance <= 1)
    assert.ok(unit.minimum > 0)
    assert.match(unit.page, /^https:\/\/pubs\.usgs\.gov\/fs\//)
    for (const measure of ['oil', 'gas', 'associated'] as const) {
      const q = geology({ unit, measure })
      if (!q) {
        assert.equal(measure, 'gas')
        continue
      }
      assert.ok(q.low <= q.median && q.median <= q.high)
      assert.ok(q.mean >= 0)
    }
    oil += geology({ unit, measure: 'oil' })!.mean
    gas += geology({ unit, measure: 'gas' })?.mean ?? 0
    associated += geology({ unit, measure: 'associated' })!.mean
  }
  close(oil, 565.29733)
  close(gas, 4485.77076)
  close(associated, 1119.85408)
  close(gas + associated, 5605.626, 0.003)
  const unit = book.areas.find((a) => a.id === '60210101')!
  const range = geology({ unit, measure: 'oil' })!
  close(range.mean, 12.69307)
  close(range.low, 4.71614)
  close(range.median, 11.63287)
  close(range.high, 24.41574)
})

function layerData(measure: BasinMetric) {
  const layer = provinceLayer({ book, measure })
  const raw = gunzipSync(readFileSync('public' + layer.url))
  assert.equal(raw.length, layer.width ** 2)
  return new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2)
}
test('both grids preserve overlaps and all representative pins, blank gas is distinct from measured zero', () => {
  const oil = layerData('oil')
  const gas = layerData('gas')
  const counts = new Uint32Array(book.cells.length)
  let covered = 0,
    stacked = 0
  const emptyCodes = book.cells.map((indices) => indices.every((idx) => !book.areas[idx].gas.length))
  for (let i = 0; i < oil.length; i++) {
    const code = oil[i]
    if (code !== missing) {
      covered++
      counts[code]++
      if (book.cells[code].length > 1) stacked++
    }
    if (gas[i] !== code && !(emptyCodes[code] && gas[i] === missing)) assert.fail('Incorrect gas mask at cell ' + i)
  }
  assert.equal(covered, 901386)
  assert.equal(stacked, 77937)
  assert.equal(book.cells.length, 353)
  assert.ok(counts.every((n) => n > 0))
  for (const [idx, area] of book.areas.entries()) {
    const pin = cellAt({ point: area.pin as Coordinate, width: 4320 }).index
    assert.ok(book.cells[oil[pin]].includes(idx))
  }
  for (const measure of ['oil', 'gas', 'associated'] as const) {
    const layer = provinceLayer({ book, measure })
    const data = measure === 'gas' ? gas : oil
    for (const [code, indices] of book.cells.entries()) {
      const areas = atLocation({ book, code, measure })
      assert.equal(areas.length, indices.length)
      const raw = indices.map((i) => book.areas[i][measure][3]).filter((v) => v != null)
      if (raw.length) close(layer.decode!(code), Math.max(...raw) / 1000)
    }
    for (const area of book.areas) {
      const point = area.pin as Coordinate
      const candidates = atLocation({ book, code: oil[cellAt({ point, width: 4320 }).index], measure })
      assert.equal(reading({ layer, data, point }), geology({ unit: candidates[0], measure })?.mean)
    }
  }
})

test('Norwegian annual field accounts keep production, other changes and capacity estimates separate', () => {
  assert.equal(norwegian.length, 141)
  assert.equal(norwegian.filter((r) => r.pin).length, 136)
  assert.equal(norwegian.filter((r) => recovery(r) != null).length, 54)
  assert.equal(norwegian.filter((r) => fieldBook({ field: r, fuel: 'oil' }).flow != null).length, 94)
  const field = norwegian.find((r) => r.name === 'Johan Sverdrup')!
  const row = fieldBook({ field, fuel: 'oil' })
  assert.equal(field.oil, 601.7)
  assert.equal(row.recoverable, 402.4)
  close(recovery(field)!, 402.4 / 601.7)
  assert.equal(row.remaining, 192.9)
  assert.equal(row.previous, 223.48)
  assert.equal(row.flow, 40.065)
  close(row.change!, 9.485)
  assert.equal(row.water, 14.081)
  assert.equal(field.capital, 130100)
  assert.equal(field.plan, 45768)
  assert.equal(fieldBook({ field, year: 2013, fuel: 'oil' }).change, undefined)
  assert.equal(recovery(norwegian.find((f) => f.name === 'Troll')!), undefined)
  for (const item of norwegian) {
    const years = item.accounts.map((row) => row[0]!)
    assert.equal(new Set(years).size, years.length)
    assert.deepEqual(
      years,
      [...years].sort((a, b) => a - b),
    )
    assert.equal(years.at(-1), 2025)
    for (const kind of ['oil', 'gas'] as const) {
      const n = fieldBook({ field: item, fuel: kind })
      if (n.change != null) close(n.previous! - n.flow! + n.change, n.remaining!)
    }
  }
})

test('BOEM tables retain published price pairs and distinct provincial and regional estimates', () => {
  assert.equal(Object.keys(offshore.boundaries).length, 22)
  assert.equal(Object.keys(offshore.areas).length, 26)
  const input = { book: offshore, code: 'AK', product: 'oil', barrel: 60 } as const
  const low = offer(input)!
  assert.equal(low.economic, 0.19)
  assert.equal(low.technical, 24.1)
  assert.equal(low.gas, 10.68)
  assert.equal(offer({ ...input, barrel: 160 })!.economic, 14.67)
  assert.equal(offer({ ...input, code: 'GU' })!.gas, 3.2)
  for (const barrel of offshore.oil) {
    // Both have zero economic quantity. Only gas has a zero denominator.
    assert.equal(offer({ ...input, product: 'gas', code: 'FLS', barrel })!.percent, undefined)
    assert.equal(offer({ ...input, product: 'oil', code: 'FLS', barrel })!.percent, 0)
  }
  assert.equal(offer({ ...input, barrel: 61 }), undefined)
  assert.equal(offer({ ...input, code: 'toString' }), undefined)
  assert.equal(offer({ ...input, code: 'CHU', product: 'gas', barrel: 160 })!.economic, 39.3)
  assert.ok(geoContains(offshore.boundaries.CG, [-90.1, 27.9]))
  assert.ok(geoContains(offshore.boundaries.CHU, [-162.5, 71.6]))
  for (const [code, area] of Object.entries(offshore.areas)) {
    if (!area.group) {
      const size = geoArea(offshore.boundaries[code])
      assert.ok(size > 0 && size < 0.03, code + ' polygon orientation')
    }
    for (const product of ['oil', 'gas'] as const) {
      const a = area[product]
      assert.ok(a.low <= a.technical && a.technical <= a.high)
      assert.deepEqual(
        a.economic,
        [...a.economic].sort((x, y) => x - y),
      )
      for (const barrel of offshore.oil) {
        const o = offer({ book: offshore, product, barrel, code })!
        assert.ok(o.economic >= 0 && o.economic <= o.technical)
      }
    }
  }
})

test('downloadable observation dictionaries and grid keys expose the source data and exclude share-alike stocks', async () => {
  assert.deepEqual(
    getStaticPaths().map((r) => r.params.data),
    ['basins', 'boem', 'hydrocarbons', 'norway'],
  )
  for (const data of ['basins', 'boem', 'hydrocarbons', 'norway'] as const) {
    const response = GET({ params: { data } })
    assert.equal(response.status, 200)
    const result = await response.json()
    assert.deepEqual(result.data, load(data))
    assert.ok(result.metadata)
    assert.equal(result.data.reserves, undefined)
  }
  assert.equal(GET({ params: { data: 'not-an-allowed-file' as 'basins' } }).status, 404)
})
