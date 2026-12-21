import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { cellAt, missing, reading, type Coordinate } from '../src/model/earth/field.ts'
import {
  dataPeriod,
  deltaYears,
  exposed,
  exposureBase,
  exposureFromQuery,
  exposureLayer,
  exposureTile,
  fireReading,
  floodReading,
  isDrought,
  isFire,
  localHistory,
  monthsAtPin,
  normalizeExposure,
  occurrencePair,
  riskKeys,
  pinTable,
  viewFootprint,
  type Burns,
  type Floods,
  type Footprint,
  type Hazard,
} from '../src/model/earth/exposure.ts'
const view = exposureFromQuery(new URLSearchParams('year=2022&weight=land&cut=3'))
function json<T>(path: string): T {
  return JSON.parse(readFileSync('public' + exposureBase + path + '.json', 'utf-8'))
}
function raw(url: string) {
  const buf = gunzipSync(readFileSync('public' + url))
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
}

test('Missing, uncovered and zero counts yield different exposure readings', () => {
  const book: Footprint = {
    start: 2022,
    end: 2022,
    bases: { AAA: [100, 100] },
    thresholds: [1, 3, 6, 9],
    series: {
      AAA: [
        [
          [85, 16, 10, 3, 0],
          [90, 30, 0, 0, 0],
        ],
      ],
    },
  }
  const land = exposed({ book, id: 'AAA', view })
  assert.deepEqual(land, { base: 100, matched: 90, value: 0, share: 0, coverage: 90, ranked: true })
  assert.equal(viewFootprint(land)?.share, 0)
  const pop = exposed({ book, id: 'AAA', view: { ...view, metric: 'people' } })
  assert.equal(pop?.value, 10)
  assert.equal(pop?.share, 1000 / 85)
  assert.equal(viewFootprint(pop), undefined)
  assert.equal(exposed({ book, id: 'AAA', view: { ...view, cut: 77 } }), undefined)
  assert.equal(exposed({ book, id: 'AAA', view: { ...view, year: 2021 } }), undefined)
  assert.equal(exposed({ book, id: 'BBB', view }), undefined)
  book.series.AAA[0][1] = [0, 0, 0, 0, 0]
  assert.equal(exposed({ book, id: 'AAA', view }), undefined)
})

test('Query dates and thresholds respect the selected archive', () => {
  assert.equal(view.risk, 'spei03')
  assert.equal(view.cut, 3)
  assert.equal(view.metric, 'land')
  assert.equal(exposureFromQuery(new URLSearchParams('year=1981&risk=burn')).year, 2001)
  assert.equal(normalizeExposure({ ...view, risk: 'burn', change: true }).change, false)
  assert.equal(exposureFromQuery(new URLSearchParams('year=2100&risk=forestFire')).year, 2020)
  assert.equal(exposureFromQuery(new URLSearchParams('year=1901&risk=spei12&cut=5')).cut, 3)
  assert.equal(exposureFromQuery(new URLSearchParams('year=abc&risk=spei12&cut=5')).year, 2024)
  assert.equal(exposureFromQuery(new URLSearchParams('risk=unknown')).risk, 'spei03')
  assert.equal(deltaYears(256 * 19 + 5), -14)
  const points: (number | undefined)[] = Array(123).fill(3)
  points[59] = 2
  assert.deepEqual(occurrencePair({ risk: 'spei12', points, cut: 3 }), { a: 29, b: 30, delta: 1 })
  points[63] = undefined
  assert.equal(occurrencePair({ risk: 'spei12', points, cut: 3 }), undefined)
})

const testPins: Coordinate[] = [
  [-3.57, 40.37],
  [12.35, -20.3],
  [-56.14, -3.96],
  [116.41, 39.9],
  [0, -50],
  [180, 90],
]
function histories(risk: Hazard) {
  return testPins.map((point) => {
    const tile = exposureTile({ point, risk }),
      buffer = raw(tile.url)
    assert.equal(buffer.byteLength, tile.bytes)
    const points = localHistory({ tile, risk, buffer })!
    assert.equal(points.length, tile.length)
    return { tile, point, points }
  })
}

test('All annual weather and burn maps agree with independent history tiles, including empty cells and map edges', () => {
  for (const risk of riskKeys) {
    const pins = histories(risk)
    const { start, end, width } = dataPeriod(risk)
    for (let year = start; year <= end; year++) {
      const layer = exposureLayer({ ...view, risk, year, change: false })
      const grid = new Uint16Array(raw(layer.url))
      assert.equal(grid.length, (width * width) / 2)
      for (const { point, points } of pins) {
        const value = reading({ layer, data: grid, point })
        assert.equal(value, points[year - start], risk + ' ' + year + ' ' + point)
        if (isDrought(risk) && value != null) assert.ok(value <= 12)
      }
    }
  }
})
test('Monthly severe drought flags and the two 30-year counts reproduce annual histories', () => {
  for (const risk of ['spei03', 'spei12'] as const) {
    const pins = histories(risk)
    for (const { points, tile } of pins) {
      const calendar = raw(tile.url.replace('/pin', '/months'))
      for (const [index, n] of points.entries()) {
        const months = monthsAtPin({ tile, buffer: calendar, index })
        assert.equal(months?.filter(Boolean).length, n)
        if (risk === 'spei03' && index === 120 && tile === pins[0].tile)
          assert.deepEqual(months, [true, true, false, false, false, true, true, true, false, false, false, false])
      }
    }
    for (const cut of [1, 3, 6, 9]) {
      const layer = exposureLayer({ ...view, risk, cut, change: true })
      const data = new Uint16Array(raw(layer.url))
      for (const { points, point } of pins) {
        const pair = occurrencePair({ points, cut, risk })
        const value = reading({ layer, data, point })
        assert.equal(value, pair?.delta)
        const combined = data[cellAt({ point, width: 720 }).index]
        if (!pair) assert.equal(combined, missing)
        else assert.equal(combined, pair.a * 256 + pair.b)
      }
    }
  }
})

test('Drought areas use a constant 2020 footprint and only matched cells in each denominator', () => {
  for (const risk of ['spei03', 'spei12'] as const) {
    const book = json<Footprint>(risk + '/counts')
    assert.deepEqual([book.start, book.end], [1902, 2024])
    assert.deepEqual(book.bases.WLD, [7840952928, 1558366611])
    assert.equal(Object.keys(book.bases).length, 221)
    assert.equal(book.series.WLD.length, 123)
    for (const [id, rows] of Object.entries(book.series)) {
      for (const entry of rows) {
        for (const [i, counts] of entry.entries()) {
          assert.ok(counts[0] <= book.bases[id][i])
          assert.ok(counts.every((v, n) => Number.isInteger(v) && v >= 0 && (!n || v <= counts[n - 1])))
        }
      }
    }
    if (risk === 'spei03') {
      const spain = exposed({ book, id: 'ESP', view })!
      assert.equal(spain.value, 16425757)
      assert.equal(spain.matched, 16689583)
      assert.equal(spain.share.toFixed(2), '98.42')
      assert.equal(exposed({ book, id: 'WLD', view })!.value, 362369554)
    }
  }
})
test('GFED5 area uses the gridded sum and preserves the small difference from the paper', () => {
  const book = json<Burns>('burn')
  assert.equal(Object.keys(book.bases).length, 194)
  const global = book.series.WLD
  assert.equal(global.length, 20)
  const mean = global.reduce((sum, r) => sum + r[0], 0) / 20 / 1e4
  assert.equal(mean.toFixed(2), '775.47')
  assert.equal((mean - 774).toFixed(2), '1.47')
  for (const rows of Object.values(book.series)) {
    for (const [area, ...parts] of rows) {
      assert.equal(parts.length, 5)
      assert.ok(Math.abs(area - parts.reduce((a, b) => a + b, 0)) < 0.00031)
    }
  }
  for (const risk of riskKeys.filter(isFire)) {
    const entry = fireReading({ book, id: 'WLD', view: { ...view, risk, year: 2019 } })
    assert.ok(entry)
    assert.equal(entry.share!.toFixed(3), '100.000')
  }
  assert.equal(fireReading({ book, id: 'BRA', view: { ...view, risk: 'forestFire', year: 2019 } })?.value, 25593.8247)
  assert.equal(fireReading({ book, id: 'BRA', view }), undefined)
})

test('Flood totals preserve published rounding and withhold the zero denominator', () => {
  const rows = json<Floods>('flood')
  assert.equal(Object.keys(rows).length, 188)
  assert.equal(Object.values(rows).filter((r) => floodReading(r)).length, 187)
  assert.equal(floodReading(rows.MCO), undefined)
  assert.equal(floodReading(rows.NLD)?.value, 10100000)
  assert.equal(floodReading(rows.NLD)?.share, 58.7)
  assert.equal(floodReading(rows.BGD)?.share, 57.5)
  assert.equal(
    Object.values(rows).reduce((sum, r) => sum + r[4], 0),
    1809144,
  )
  assert.equal(
    Object.values(rows).reduce((sum, r) => sum + r[3], 0),
    7868180,
  )
  assert.equal(new Set(Object.values(rows).map((r) => r[1])).size, 188)
})

test('The Celsius threshold is counted on full years and gaps never appear as cool years', () => {
  const risk = 'tmin25'
  const book = json<Footprint>(risk + '/counts')
  const point: Coordinate = [77.21, 28.61]
  const tile = exposureTile({ point, risk })
  const points = localHistory({ tile, risk, buffer: raw(tile.url) })!
  assert.deepEqual(book.thresholds, [1, 7, 30, 90])
  assert.equal(points.at(-1), 105)
  assert.deepEqual(
    points.flatMap((v, i) => (v == null ? [1979 + i] : [])),
    [1981, 1983, 1984, 1985, 1986, 1992],
  )
  for (const year of [1981, 1983, 1984, 1985, 1986, 1992]) {
    const selected = normalizeExposure({ ...view, risk, year })
    assert.equal(exposed({ book, id: 'WLD', view: selected }), undefined)
    assert.equal(exposed({ book, id: 'IND', view: selected }), undefined)
    assert.ok(new Uint16Array(raw(exposureLayer(selected).url)).every((n) => n === missing))
  }
  for (const cut of book.thresholds) {
    const pair = occurrencePair({ risk, points, cut })!
    const layer = exposureLayer({ ...view, risk, change: true, cut })
    assert.equal(reading({ layer, point, data: new Uint16Array(raw(layer.url)) }), pair.delta)
  }
  const current = normalizeExposure({ ...view, year: 2025, risk, metric: 'people', cut: 30 })
  assert.equal(exposed({ book, id: 'IND', view: current })?.value, 1165264354)
  assert.equal(exposed({ book, id: 'ESP', view: current })?.ranked, false)
})

test('Cell export records January and February as separate observations and leaves missing years blank', () => {
  const risk = 'spei03'
  const { points, tile } = histories(risk)[0]
  const calendar = raw(tile.url.replace('/pin', '/months'))
  const lines = pinTable({ risk, points, tile, calendar }).trim().split('\r\n')
  assert.equal(lines.length, 124)
  assert.equal(lines[121].split(',').slice(0, 18).join(','), '2022,-3.75,40.25,spei03,months,5,1,1,0,0,0,1,1,1,0,0,0,0')
  const empty = pinTable({ risk, points: [undefined], tile })
  assert.equal(empty.split('\r\n')[1].split(',')[5], '')
})
