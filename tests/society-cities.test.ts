import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import {
  cityChanges,
  cityColor,
  cityRows,
  citySettings,
  findCity,
  getSample,
  type City,
  type CityBook,
} from '../src/model/society/cities.ts'
import { cityBase, citySize, cityThreshold, height, width } from '../src/model/society/city-map.ts'
import {
  annual,
  areaIds,
  cityYears,
  isUrban,
  measure,
  urbanAreas,
  urbanCalculation,
  urbanFrame,
  urbanScale,
  urbanSettings,
  urbanText,
  urbanYears,
  type UrbanBook,
} from '../src/model/society/urban.ts'

const demo: City = {
  name: 'A',
  owner: 'AAA',
  id: 10,
  first: 2015,
  samples: [
    [50000, 20, 1, -10123, 70010, 0],
    [70000, 25, 2.1, -11001, 70020, 1],
    [85000, null, null, -12000, 70021, 2],
  ],
}

test('Growth needs a reported baseline. A new centre does not start from zero.', () => {
  const rows = cityRows({ cities: [demo], year: 2020, from: 2015, unit: 'people' })
  assert.equal(rows[0].delta, 20000)
  assert.equal(rows[0].change?.toFixed(2), '40.00')
  assert.deepEqual(rows[0].point, [-1.1001, 7.002])
  assert.equal(cityRows({ cities: [demo], year: 2020, from: 2010, unit: 'people' })[0].change, undefined)
  assert.equal(cityRows({ cities: [demo], year: 2010, unit: 'people' }).length, 0)
  assert.equal(cityRows({ cities: [demo], year: 2025, unit: 'built' }).length, 0)
  assert.equal(cityRows({ cities: [demo], year: 2020, unit: 'density' })[0].value, 2800)
  assert.equal(cityRows({ cities: [demo], year: 2020, unit: 'footprint' })[0].value, 30)
  assert.equal(getSample({ city: demo, year: 2017 }), undefined)
  assert.equal(findCity({ text: '  BAYRŪT (Beirut) ' }), 'bayrut beirut')
})

test('Map and chart restrict years to each population and surface series', () => {
  const query = new URLSearchParams('cityYear=2025&cityMeasure=built&cityFrom=2025&urbanUnit=footprint&urbanYear=2050')
  assert.equal(citySettings({ query }).year, 2020)
  assert.equal(citySettings({ query }).from, 1975)
  assert.equal(citySettings({ query: new URLSearchParams('cityYear=1975') }).from, undefined)
  assert.equal(urbanSettings({ query, area: 'towns' }).year, 2020)
  assert.equal(urbanSettings({ query, area: 'nationalUrban' }).unit, 'share')
  assert.equal(urbanSettings({ query, area: 'nationalUrban' }).year, 2025)
  assert.equal(isUrban('toString'), false)
  assert.equal(measure({ reading: [0, 0, 0], unit: 'share', total: 100 }), 0)
  assert.equal(measure({ reading: [0, 0, 0], unit: 'density' }), undefined)
  assert.equal(measure({ reading: [0, 1, 1], unit: 'footprint' }), undefined)
  assert.equal(
    urbanCalculation({ reading: [32, 35, 1.879], unit: 'footprint' }),
    '1.879 built km² × 1,000,000 ÷ 32 people',
  )
  assert.equal(urbanScale({ unit: 'footprint' }).ticks.at(-1)?.value, 60000)
})

const records = book<UrbanBook>({ name: 'urban' })
const named = book<CityBook>({ name: 'cities' })
const all = Object.values(named).flat()

test('city map colours compare the selected measure and separate ties from missing baselines', () => {
  const cities = named.USA.filter((city) => city.id === 1)
  const row = cityRows({ cities, year: 1985, from: 1980, unit: 'area' })[0]
  assert.equal(row.city.name, 'Honolulu')
  assert.equal(row.value, 118)
  assert.equal(row.delta, 0)
  assert.equal(cityColor({ row, compare: true }), cityChanges.Unchanged)
  const population = cityRows({ cities, year: 1985, from: 1980, unit: 'people' })[0]
  assert.equal(cityColor({ row: population, compare: true }), cityChanges.Higher)
  const noBase = cityRows({ cities: [demo], year: 2015, from: 2010, unit: 'people' })[0]
  assert.equal(cityColor({ row: noBase, compare: true }), cityChanges['Earlier figure unavailable'])
  assert.equal(cityColor({ row: { ...row, delta: -1 }, compare: true }), cityChanges.Lower)
  assert.equal(new Set(Object.values(cityChanges)).size, 4)
})

test('UN WUP coverage, geography, time windows and totals hold for every country and year', () => {
  assert.equal(Object.keys(records).length, 238)
  assert.equal(profiles().filter(({ params }) => records[params.id]).length, 221)
  assert.throws(() => urbanFrame({ book: records, year: 2030 }))
  let criteria = 0
  for (const [id, profile] of Object.entries(records)) {
    if (id !== 'WLD') assert.ok(profile.gridInput && profile.urbanInput, id)
    if (profile.criteria) criteria++
    for (const key of areaIds) {
      const code = urbanAreas[key][1]
      const series = profile.series[code]
      assert.equal(series.p.length, 76)
      assert.equal(series.a.length, code === 90 ? 0 : 46)
      assert.equal(series.b.length, series.a.length)
      for (const [i, a] of series.a.entries()) assert.ok(a >= series.b[i] && series.b[i] >= 0)
    }
    for (const yr of urbanYears) {
      const people = (key: number) => annual({ profile, code: key, year: yr })[0]
      assert.ok(Math.abs(people(3) + people(2) + people(1) - people(5)) <= 1)
      assert.ok(Math.abs([11, 12, 13, 21, 22, 23, 30].reduce((n, k) => n + people(k), 0) - people(50)) <= 2)
      assert.equal(people(5), people(50))
      assert.ok(people(90) <= people(5))
    }
  }
  assert.equal(criteria, 228)
  assert.equal(records.WLD.series[5].p.at(-1), 8231613076)
  assert.deepEqual(records.LBN.urbanInput, [2000.5, 'WUP', 86, 'Provisional', 'Estimate'])
  assert.deepEqual(records.FRA.gridInput, [2009, 'Census', 36604])
})

test('National urban estimates, dense centres and combined town shares stay distinct', () => {
  const d = urbanFrame({ book: records, year: 2025 }).FRA
  const fraction = (code: number) =>
    urbanText({ unit: 'share', value: measure({ reading: d[code], unit: 'share', total: d[5][0] }), full: true })
  assert.equal(d[1][0], 25023266)
  assert.equal(d[2][0], 18720398)
  assert.equal(d[3][0], 22907140)
  assert.equal(d[5][0], 66650804)
  assert.equal(d[90][0], 52550803)
  assert.equal(fraction(3), '34.369%')
  assert.equal(fraction(4), '62.456%')
  assert.equal(fraction(90), '78.845%')
  assert.equal(d[3].length, 1)
  assert.equal(annual({ profile: records.FRA, year: 2020, code: 5 }).length, 3)
})

test('No duplicated centres or out-of-range observations across 98,495 city dates', () => {
  assert.equal(Object.keys(named).length, 192)
  assert.equal(all.length, 13191)
  assert.equal(new Set(all.map((c) => c.id)).size, all.length)
  let seen = 0
  for (const [code, cities] of Object.entries(named)) {
    for (const city of cities) {
      assert.equal(city.owner, code)
      for (const [index, sample] of city.samples.entries()) {
        const [pop, area, built, lon, lat, q] = sample
        const year = city.first + index * 5
        assert.ok(cityYears.includes(year))
        assert.equal(getSample({ city, year }), sample)
        assert.ok(pop >= 50000 && Math.abs(lon) <= 1800000 && Math.abs(lat) <= 900000)
        assert.ok([0, 1, 2].includes(q))
        if (year === 2025) assert.ok(area === null && built === null)
        else assert.ok(area && built != null && built >= 0 && area >= built)
        seen++
      }
    }
  }
  assert.equal(seen, 98495)
})

test('Published named centres do not override the national category, including border exceptions', () => {
  const present = cityRows({ cities: all, year: 2025, from: 1975, unit: 'people' })
  assert.equal(present.length, 12138)
  assert.equal(present.filter((r) => r.value >= 1e6).length, 511)
  assert.equal(present[0].city.id, 5590)
  assert.equal(present[0].value, 41913860)
  assert.equal(
    present.reduce((n, r) => n + r.value, 0),
    3685888174,
  )
  assert.equal(records.WLD.series[3].p.at(-1), 3685989045)
  assert.equal(present.find((r) => r.city.id === 11460)?.value, 2203065)
  assert.equal(records.MAC.series[3].p.at(-1), 716067)
  const paris = present.find((r) => r.city.id === 2994)!
  assert.equal(paris.before, 7423859)
  assert.equal(paris.value, 9381921)
  assert.deepEqual(getSample({ city: paris.city, year: 2020 }), [9346461, 1380, 349.615, 23563, 488487, 2])
})

test('Country point bounds stay fixed across dates and circle area scales with population', () => {
  const map = cityBase({ cities: named.FRA, numeric: '250' })
  assert.ok(map.home.length > 100)
  for (const c of named.FRA)
    for (const row of c.samples) {
      const [x, y] = map.projection([row[3] / 1e4, row[4] / 1e4])!
      assert.ok(x > 0 && x < width && y > 0 && y < height)
    }
  const radius = (n: number) => citySize({ n, scale: map.scale, zoom: 2 })
  assert.equal(radius(4e6), 2 * radius(1e6))
  assert.equal(cityThreshold({ global: false, zoom: 1 }), 50000)
  assert.equal(cityThreshold({ global: true, zoom: 1 }), 1000000)
  assert.equal(cityThreshold({ global: true, zoom: 4 }), 50000)
})
