import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { assetRows, loadBook } from '../src/model/earth/archive.ts'
import { cellAt, reading, missing } from '../src/model/earth/field.ts'
import { countryScale, longitudinal } from '../src/model/earth/national.ts'
import { forestDisplay, forestHistory, inventory, annualInterval } from '../src/model/earth/forests.ts'
import {
  cropCodes,
  cropValue,
  cropField,
  cropHref,
  harvestCrop,
  cropRaster,
  originalRaster,
  measuredGap,
  recoverData,
  landIndicators,
  caseCrops,
  type Harvested,
  type Cases,
  type Rates,
  type CaseCrop,
} from '../src/model/earth/land.ts'
import type { Edition, Snapshot } from '../src/model/earth/observations.ts'
import { changePlace } from '../src/model/atlas-sections.ts'

test('yield response uses dry mass and changes in gross receipts at a single grower price', () => {
  assert.deepEqual(cropValue({ dryKg: 870, moisture: 13, price: 200 }), { tonnes: 1, value: 200 })
  assert.deepEqual(cropValue({ dryKg: -860, moisture: 14, price: 200 }), { tonnes: -1, value: -200 })
  assert.equal(cropValue({ dryKg: 1, moisture: 100, price: 200 }), undefined)
  assert.equal(cropValue({ dryKg: 1, moisture: 10, price: -200 }), undefined)
  const plate = { production: 100, harvest: 6, matched: 3, base: 30, gap: 10, irrigated: null, rain: null }
  assert.deepEqual(measuredGap({ plate }), { perHa: 10 / 3, ratio: 75, coverage: 50 })
  assert.equal(measuredGap({ plate: { ...plate, gap: null } }), undefined)
  assert.equal(measuredGap({ plate: { ...plate, matched: 0 } }), undefined)
  assert.equal(measuredGap({ plate: { ...plate, base: 0, gap: 0 } }), undefined)
  assert.equal(measuredGap({ plate: { ...plate, gap: 0 } })?.ratio, 100)
  assert.equal(cropHref({ id: 'EGY', product: '1001' }), '/planet/land/?country=EGY&crop=WHE')
  const url = new URL(
    'https://example.org/planet/land/?country=FRA&crop=MZE&inputs=L&field=difference&lon=2&lat=42#plot',
  )
  const next = changePlace({ url, id: 'ARG' })
  assert.equal(next.href, 'https://example.org/planet/land/?country=ARG&crop=MZE&inputs=L&field=difference#plot')
})
test('country land and forest records match every public annual file, source flag and coverage count', () => {
  for (const [file, size, metrics] of [
    ['forest', 217, 27],
    ['wood', 213, 12],
    ['land', 220, 21],
  ] as const) {
    const meta = JSON.parse(readFileSync('src/data/atlas/earth/' + file + '.json', 'utf8')) as Edition
    const book = loadBook(file)
    const snaps = Object.fromEntries(
      assetRows(file)
        .filter((row) => /^\d+$/.test(row.params.row))
        .map((row) => [row.params.row, row.props.content as Snapshot]),
    )
    assert.equal(Object.keys(book).length, size)
    assert.equal(Object.keys(meta.variables).length, metrics)
    const counts: Record<string, number> = {}
    for (const [id, variables] of Object.entries(book)) {
      assert.ok(meta.original[id])
      for (const [code, years] of Object.entries(variables)) {
        const dates = Object.entries(years)
        counts[code] = (counts[code] ?? 0) + dates.length
        for (const [year, v] of dates) {
          assert.ok(Number.isFinite(v[0]) && meta.flags[v[1]])
          assert.deepEqual(snaps[year][id][code], v)
          if (code === 'net') {
            const test = forestHistory({ records: variables, year: Number(year) })!
            assert.ok(Math.abs(test.annual - v[0]) <= 0.00000501)
            assert.equal(v[1], 'D')
          }
        }
      }
    }
    for (const [code, n] of Object.entries(counts)) assert.equal(n, meta.variables[code][5])
    if (file === 'forest') {
      assert.equal(counts.net, 1085)
      assert.ok(book.BRA['1a_forestArea'][1990][0] > book.BRA['1a_forestArea'][2025][0])
    }
    if (file === 'land') {
      const data = book.EGY
      assert.equal(
        longitudinal({ data, key: 'cropShare', year: 2024, metric: landIndicators.cropShare }),
        (data['6620'][2024][0] / data['6601'][2024][0]) * 100,
      )
    }
  }
})
test('gross conversion, net change and annual removals keep different definitions, units and dates', () => {
  assert.equal(
    forestHistory({ year: 2000, records: { '1a_forestArea': { 1990: [1, 'A'], 2000: [2, 'A'] } } })?.annual,
    0.1,
  )
  assert.equal(forestHistory({ year: 2020, records: { '1a_forestArea': { 2020: [2, 'A'] } } }), undefined)
  assert.equal(annualInterval(2000), '1990–2000')
  assert.equal(annualInterval(2015), '2010–2015')
  assert.equal(inventory('public').dates.includes(2025), false)
  assert.equal(inventory('fire').dates[0], 2023)
  assert.equal(inventory('net').dates.at(-1), 2000)
  assert.equal(inventory('round').dates.at(-1), 1961)
  assert.equal(inventory('pellets').dates.at(-1), 2012)
  assert.equal(
    longitudinal({ data: { net: { 2025: [-3256, 'D'] } }, key: 'net', metric: forestDisplay.net, year: 2025 }),
    -3256000,
  )
  const scale = countryScale(forestDisplay.net)
  assert.equal(scale.position(0), 0.5)
  assert.notEqual(scale.shade(-50000), scale.shade(50000))
  assert.notEqual(scale.shade(0), scale.shade(undefined))
})
const path = 'public/atlas/earth/land/'
const areaBook = JSON.parse(readFileSync(path + 'harvested.json', 'utf8')) as Harvested
const read = (url: string) => {
  const raw = gunzipSync(readFileSync('public' + url))
  assert.equal(raw.length, 4320 * 2160 * 2)
  return new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2)
}
test('five harvest grids reconcile with world totals and crop areas, including cells outside national boundaries', () => {
  for (const crop of cropCodes) {
    const rows = areaBook[crop]
    const world = rows.WLD
    for (const [id, r] of Object.entries(rows)) {
      assert.ok(r.harvest > 0 && (r.production ?? 0) > 0)
      assert.ok((r.matched ?? 0) <= r.harvest && (r.base ?? 0) <= r.production!)
      assert.ok(Math.abs(r.harvest - (r.irrigated ?? 0) - (r.rain ?? 0)) < 0.02 + r.harvest * 1e-6)
      if (id !== 'WLD') assert.ok(r.point)
    }
    for (const key of ['area', 'gap', 'production', 'actual'] as const) {
      const layer = cropField({ key, crop, inputs: 'H' })
      const grid = read(layer.url)
      if (key === 'actual') continue
      let total = 0
      for (let i = 0; i < grid.length; i++) if (grid[i] !== missing) total += recoverData(grid[i])
      const original = world[key === 'area' ? 'harvest' : key]!
      assert.ok(Math.abs(total / original - 1) < 0.00012)
      if (key === 'area')
        for (const [id, row] of Object.entries(rows)) {
          if (id !== 'WLD') assert.ok(reading({ layer, point: row.point!, data: grid })! > 0)
        }
    }
  }
})
test('input cases keep existing cropland fixed and pair cropland water with cropland yields', () => {
  const models = JSON.parse(readFileSync(path + 'scenarios.json', 'utf8')) as Cases
  const prices = JSON.parse(readFileSync(path + 'prices.json', 'utf8')) as Rates
  for (const crop of Object.keys(caseCrops) as CaseCrop[]) {
    const cases = models[crop]
    assert.equal(Object.keys(cases).length, 206)
    for (const [id, r] of Object.entries(cases)) {
      assert.equal(r[0], models.WHE[id][0])
      assert.ok(r[1] <= r[0] && r[1] > r[0] * 0.999)
      assert.equal(r[1], models.WHE[id][1])
      assert.ok(r.every((v) => Number.isFinite(v) && v >= 0))
    }
    for (const inputs of ['H', 'L'] as const) {
      const water = cropRaster({ key: 'water', crop, inputs })
      assert.match(originalRaster({ key: 'water', crop, inputs }), /RES05-WDC/)
      const wet = read(water)
      for (const key of ['rain', 'irrigation'] as const) {
        const layer = read(cropRaster({ key, crop, inputs }))
        for (let i = 0; i < layer.length; i += 263) {
          if ((wet[i] === missing) !== (layer[i] === missing)) assert.fail('Mask mismatch in ' + crop)
        }
      }
      if (inputs === 'H' && (crop === 'MZE' || crop === 'WHE')) {
        const point = areaBook[crop][crop === 'MZE' ? 'FRA' : 'EGY'].point!
        const { index } = cellAt({ point, width: 4320 })
        assert.equal(wet[index], crop === 'MZE' ? 5 : 210)
      }
    }
  }
  assert.deepEqual(prices.WHE.EGY[2023], [326.5, 'A'])
  for (const crop of cropCodes)
    for (const series of Object.values(prices[crop])) {
      for (const [year, entry] of Object.entries(series)) {
        assert.ok(Number(year) >= 2015 && Number(year) <= 2024 && entry[0] > 0 && /^[ABEXI]$/.test(entry[1]))
      }
    }
})

test('Egyptian rice uses two distinct crop-cycle grids but one combined harvest and paddy price', () => {
  const { index } = cellAt({ point: areaBook.RCW.EGY.point!, width: 4320 })
  assert.deepEqual(areaBook.RCW.EGY.point, [31.625, 31.29167])
  for (const [crop, yieldKg, mm] of [
    ['RCD', 0, 0],
    ['RCW', 8572, 686],
  ] as const) {
    assert.equal(harvestCrop(crop), 'RCW')
    for (const key of ['area', 'gap', 'production', 'actual'] as const) {
      assert.equal(cropRaster({ key, crop }), cropRaster({ key, crop: 'RCW' }))
      assert.equal(originalRaster({ key, crop }), originalRaster({ key, crop: 'RCW' }))
    }
    const change = cropField({ key: 'difference', crop, inputs: 'H' })
    assert.ok(change.url.includes(crop))
    assert.ok(change.minus!.url.includes(crop))
    assert.equal(read(change.url)[index], yieldKg)
    assert.equal(read(cropRaster({ key: 'water', crop }))[index], mm)
    assert.ok(originalRaster({ key: 'water', crop }).includes('.' + crop + '.'))
  }
})
