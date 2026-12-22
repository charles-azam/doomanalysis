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
  heatAtPin,
  heatDetailUrl,
  heatBands,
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

test('The 40 °C map is nested within 35 °C for every cell and year, with identical gaps', () => {
  const warm = json<Footprint>('tmax35/counts'),
    hot = json<Footprint>('tmax40/counts')
  assert.deepEqual(warm.bases, hot.bases)
  assert.deepEqual(hot.thresholds, [1, 7, 30, 90])
  assert.deepEqual([hot.start, hot.end], [1979, 2025])
  for (let year = 1979; year <= 2025; year++) {
    const buf = (risk: Hazard) => new Uint16Array(raw(exposureLayer({ ...view, risk, year, change: false }).url))
    const lower = buf('tmax35'),
      upper = buf('tmax40')
    let valid = 0
    for (let i = 0; i < lower.length; i++) {
      if (lower[i] === missing && upper[i] === missing) continue
      if (upper[i] > lower[i] || lower[i] > (year % 4 === 0 ? 366 : 365))
        assert.fail('Temperature nesting failure ' + year + ' cell ' + i)
      valid++
    }
    if ([1981, 1983, 1984, 1985, 1986, 1992].includes(year)) assert.equal(valid, 0)
    else assert.ok(valid > 52000)
    const n = year - 1979
    for (const [id, rows] of Object.entries(hot.series)) {
      for (const [m, row] of rows[n].entries()) {
        const match = warm.series[id][n][m]
        assert.equal(row[0], match[0])
        assert.ok(row.every((v, i) => v <= match[i] && v >= 0 && (!i || v <= row[i - 1])))
      }
    }
  }
})
test('Hot days at the Delhi pin and matched Indian exposure reproduce the fixed-weight calculations', () => {
  const point: Coordinate = [77.21, 28.61]
  for (const [risk, days, residents] of [
    ['tmax35', 100, 1230364132],
    ['tmax40', 28, 329806451],
  ] as const) {
    const tile = exposureTile({ point, risk })
    const points = localHistory({ tile, risk, buffer: raw(tile.url) })!
    assert.equal(points.at(-1), days)
    const book = json<Footprint>(risk + '/counts')
    const current = normalizeExposure({ ...view, risk, year: 2025, cut: 30, metric: 'people' })
    assert.equal(exposed({ book, id: 'IND', view: current })?.value, residents)
    for (const cut of book.thresholds) {
      const pair = occurrencePair({ risk, points, cut })!
      const layer = exposureLayer({ ...view, risk, change: true, cut })
      assert.equal(reading({ layer, point, data: new Uint16Array(raw(layer.url)) }), pair.delta)
    }
  }
})

function pinTemperatures({ risk, point, year }: { risk: Hazard; point: Coordinate; year: number }) {
  const tile = exposureTile({ point, risk }),
    buffer = raw(heatDetailUrl(tile))
  assert.equal(buffer.byteLength, tile.bytes * heatBands)
  const points = localHistory({ tile, risk, buffer: raw(tile.url) })!
  const index = year - dataPeriod(risk).start
  return {
    info: heatAtPin({ tile, buffer, index, risk, value: points[index] }),
    value: points[index],
    csv: pinTable({ risk, tile, points, heat: buffer }),
  }
}
test('NOAA Delhi monthly counts match the daily series, including simultaneous highs and lows', () => {
  const point: Coordinate = [77.21, 28.61]
  for (const [risk, months] of [
    ['tmax35', [0, 0, 5, 28, 24, 22, 10, 4, 7, 0, 0, 0]],
    ['tmax40', [0, 0, 0, 11, 9, 8, 0, 0, 0, 0, 0, 0]],
    ['tmin25', [0, 0, 0, 8, 19, 25, 22, 16, 15, 0, 0, 0]],
    ['tm35low25', [0, 0, 0, 8, 18, 20, 10, 4, 6, 0, 0, 0]],
  ] as const) {
    const { info, csv, value } = pinTemperatures({ risk, point, year: 2025 })
    assert.deepEqual(info, { flags: 0, reason: '', months })
    assert.equal(
      value,
      months.reduce<number>((a, b) => a + b, 0),
    )
    const rows = csv.trim().split('\r\n')
    assert.equal(rows.length, 48)
    assert.ok(rows.every((row) => row.split(',').length === 22))
    assert.equal(rows.at(-1)?.split(',').slice(6, 18).join(','), months.join(','))
    assert.equal(rows[3].split(',').slice(5, 18).join(','), ','.repeat(12))
  }
})
test('Longest uninterrupted high temperature runs retain dates over month boundaries and leap years', () => {
  const risk = 'tmrun35',
    point: Coordinate = [77.21, 28.61]
  for (const [year, n, first, last] of [
    [2024, 56, '2024-05-02', '2024-06-26'],
    [2025, 19, '2025-04-13', '2025-05-01'],
  ] as const) {
    const row = pinTemperatures({ point, year, risk })
    assert.equal(row.value, n)
    assert.deepEqual(row.info, { flags: 0, reason: '', first, last })
    assert.ok(row.csv.includes([year, 77.25, 28.75, risk, 'days', n, first, last, 0].join(',')))
  }
  const oslo = pinTemperatures({ risk, point: [10.75, 59.91], year: 2025 })
  assert.equal(oslo.value, 0)
  assert.deepEqual(oslo.info, { flags: 0, reason: '' })
})
test('A range error applies to the relevant series, a high-low inversion invalidates both and a gap is never zero', () => {
  const point: Coordinate = [-157.25, 66.25],
    year = 1998
  for (const risk of ['tmax35', 'tmax40', 'tm35low25', 'tmrun35'] as const) {
    const row = pinTemperatures({ risk, point, year })
    assert.equal(row.value, undefined)
    assert.equal(row.info?.flags, 4)
    assert.match(row.csv, /1998,-157.25,66.25,.*4,High outside/)
  }
  assert.equal(pinTemperatures({ risk: 'tmin25', point, year }).info?.flags, 0)
  for (const risk of ['tmax40', 'tmin25', 'tm35low25'] as const) {
    const row = pinTemperatures({ risk, point: [-14.25, 28.25], year })
    assert.equal(row.value, undefined)
    assert.equal(row.info?.flags, 16)
    assert.ok(row.csv.includes('Daily low above high'))
  }
})
test('Every heat detail field reconstructs the annual map at sample points, including ocean and missing days', () => {
  for (const risk of ['tmax35', 'tmax40', 'tmin25', 'tm35low25', 'tmrun35'] as const) {
    for (const { tile, points } of histories(risk)) {
      const buffer = raw(heatDetailUrl(tile))
      for (const [index, value] of points.entries()) {
        const info = heatAtPin({ tile, buffer, index, risk, value })
        assert.ok(info)
        if (value === undefined) assert.ok(info.reason)
        else if (risk === 'tmrun35') assert.equal(Boolean(info.first && info.last), value > 0)
        else
          assert.equal(
            info.months?.reduce((a, b) => a + b, 0),
            value,
          )
      }
    }
  }
})
