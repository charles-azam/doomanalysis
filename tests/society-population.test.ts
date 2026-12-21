import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { profiles } from '../src/data/atlas/society/books.ts'
import { population } from '../src/data/atlas/society/population.ts'
import { reading, populationLayer } from '../src/model/earth/field.ts'
import { missingColor } from '../src/model/map-scale.ts'
import { figure, keyedScale, share } from '../src/model/society/figures.ts'
import {
  ageRows,
  firstYear,
  isMetric,
  metricIds,
  populationAccount,
  populationScale,
  yearIn,
  years,
  type PopulationSeries,
  type PopulationProfile,
} from '../src/model/society/population.ts'
import { GET as age } from '../src/pages/atlas/society/age/[id].json.ts'
import { GET as layer } from '../src/pages/atlas/society/population/[metric].json.ts'

test('a measured zero, missing data and a very small share stay distinct', () => {
  assert.equal(figure({ value: 0 }), '0')
  assert.equal(figure({ value: 0.0007, decimals: 2, suffix: '%' }), '<0.01%')
  assert.equal(figure({ value: null }), '—')
  assert.equal(share({ total: 0, count: 10 }), undefined)
  assert.equal(share({ total: 100, count: 0 }), 0)
  assert.equal(share({ total: 100, count: null }), undefined)
  const scale = keyedScale({ breaks: [-200, -2, 0, 2, 200], unit: 'people' })
  assert.equal(scale.position(-2), 0.25)
  assert.equal(scale.position(0), 0.5)
  assert.equal(scale.position(2), 0.75)
  assert.notEqual(scale.shade(-2), scale.shade(2))
  assert.notEqual(scale.shade(0), missingColor)
  assert.equal(scale.shade(), missingColor)
  assert.throws(() => keyedScale({ breaks: [0, 1, 1], unit: 'people' }))
})

test('population routes expose annual estimates only and keep atlas countries distinct from UN regions', async () => {
  assert.equal(yearIn({ requested: '2100', available: years }), 2023)
  assert.equal(yearIn({ requested: '2021', available: years }), 2021)
  assert.equal(yearIn({ requested: null, available: years }), 2023)
  assert.equal(isMetric('__proto__'), false)
  assert.equal(isMetric('density'), true)
  const map = (await layer({ params: { metric: 'population' } }).json()) as PopulationSeries
  assert.equal(Object.keys(map).length, profiles().length + 1)
  assert.equal(map.WLD.at(-1), 8_091_734_930)
  assert.equal(map.FRA.at(-1), 66_438_822)
  assert.equal(map.XKX.at(-1), 1_700_031)
  assert.equal(map.LBN.at(-1), 5_773_492)
  assert.equal(map.EGY.at(-1), 114_535_772)
  const { local, region } = (await age({ params: { id: 'FRA' } }).json()) as PopulationProfile
  assert.equal(local.name, 'France')
  assert.equal(local.code, 250)
  assert.match(local.boundary, /French Guiana/)
  assert.equal(region.name, 'Western Europe')
  assert.equal(map[local.region], undefined)
  assert.equal(region.stats.population.at(-1), 199_537_113)
  assert.equal(population[population.CAN.region].name, 'Northern America')
  assert.match(population.XKX.boundary, /1244/)
})

test('each map covers 221 economies and every published value fits its fixed numeric scale', () => {
  const paths = profiles()
  assert.equal(paths.length, 221)
  for (const metric of metricIds) {
    const scale = populationScale({ metric })
    const lo = scale.ticks[0].value
    const hi = scale.ticks[scale.ticks.length - 1].value
    for (const {
      params: { id },
    } of paths) {
      const row = population[id].stats[metric]
      assert.equal(row.length, years.length)
      assert.ok(
        row.every((n) => Number.isFinite(n) && n >= lo && n <= hi),
        id + ' · ' + metric,
      )
    }
  }
})

test('each five-year age pyramid reconciles to the independent July total within rounding', () => {
  for (const table of Object.values(population)) {
    for (const [i, row] of table.ages.entries()) {
      assert.equal(row.length, 42)
      assert.ok(row.every((n) => Number.isInteger(n) && n >= 0))
      const total = table.stats.population[i]
      assert.ok(Math.abs(row.reduce((n, count) => n + count, 0) - total) <= 42)
      const groups = table.stats.children[i] + table.stats.working[i] + table.stats.older[i]
      assert.ok(Math.abs(groups - total) <= 21)
      assert.ok(Math.abs((100 * table.stats.older[i]) / total - table.stats.olderShare[i]) < 0.000001)
    }
  }
  const figures = ageRows({ table: population.FRA, year: firstYear + 73 })
  assert.equal(figures[0].label, '100+')
  assert.equal(figures[20].label, '0–4')
  assert.equal(figures[20].male, 1_737_800)
  assert.equal(figures[20].female, 1_659_103)
})

test('the flow decomposition keeps the published difference separate from net migration', () => {
  const changes = populationAccount({ local: population.FRA, year: 2023 })
  assert.equal(changes.births, 638_891)
  assert.equal(changes.deaths, 616_095)
  assert.equal(changes.migration, 91_862)
  assert.equal(changes.natural, 22_796)
  assert.equal(changes.change, 114_674)
  assert.equal(changes.residual, 16)
  assert.equal(populationAccount({ local: population.LBN, year: 2023 }).migration, -34_193)
})

test('the GHSL raster resolves the Nile valley and retains zero and missing cells', () => {
  const raw = gunzipSync(readFileSync('public' + populationLayer.url))
  assert.equal(raw.length, 4320 * 2160 * 2)
  const grid = new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2)
  const at = (lon: number, lat: number) => reading({ layer: populationLayer, data: grid, point: [lon, lat] })
  assert.ok(Math.abs(at(31.24, 30.05)! - 54957) < 1)
  assert.ok(Math.abs(at(2.35, 48.86)! - 24702) < 1)
  assert.ok(at(28, 27)! < 10)
  assert.equal(at(-32, 0), 0)
  assert.equal(at(-32, 89.99), undefined)
})
