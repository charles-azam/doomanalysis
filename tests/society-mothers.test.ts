import assert from 'node:assert/strict'
import test from 'node:test'
import { book } from '../src/data/atlas/society/books.ts'
import {
  birthLabel,
  birthNote,
  birthOptions,
  birthScale,
  birthValue,
  coverageFile,
  frenchGroups,
  rateLink,
  type BirthBook,
  type BirthYear,
} from '../src/model/society/mothers.ts'
import { GET } from '../src/pages/atlas/society/mothers.json.ts'

test('Birth shares include all ages and missing birthplaces. Calculations require seven valid exposure bands.', () => {
  const mock: BirthYear = {
    counts: { all: 1000, here: 598, abroad: 400, unknown: 2 },
    bands: { abroad: Array.from({ length: 7 }, () => [50, 800, 1200] as [number, number, number]) },
    official: [],
    status: 'e',
    bandStatus: 'ep',
    check: '',
  }
  const value = () => birthValue({ record: mock, group: 'abroad' })
  assert.equal(value().share, 40)
  assert.equal(value().births, 400)
  assert.equal(value().ageBirths, 350)
  assert.equal(value().ages[0].average, 1000)
  assert.equal(value().rate?.toFixed(2), '1.75')
  assert.equal(birthLabel({ datum: value(), metric: 'rate' }), '1.75 ep')
  assert.equal(birthLabel({ datum: value(), metric: 'share' }), '40% e')
  assert.equal(birthValue({ record: mock, group: 'unknown' }).rate, undefined)
  mock.check = 'coverage'
  assert.equal(value().rate, undefined)
  mock.check = ''
  mock.bands.abroad![2] = [0, 25, 30]
  assert.equal(value().ages[2].rate, 0)
  assert.equal(value().small, true)
  mock.bands.abroad![2] = [0, 0, 30]
  assert.equal(value().rate, undefined)
  mock.bands.abroad!.splice(2, 1)
  assert.equal(value().rate, undefined)
  assert.equal(birthValue({ record: null, group: 'here' }).share, undefined)
})

const data = book<BirthBook>({ name: 'mothers' })
const get = (id: string, year = 2024) => data.places[id].records[data.years.indexOf(year)]

test('The annual snapshot contains 505 reported splits and 218 complete, independently checked age series', async () => {
  assert.deepEqual(await GET().json(), data)
  assert.deepEqual([data.years[0], data.years.at(-1)], [2008, 2024])
  assert.equal(Object.keys(data.places).length, 37)
  let reported = 0,
    matched = 0,
    subgroups = 0,
    benchmark = 0
  for (const [id, place] of Object.entries(data.places)) {
    assert.match(
      coverageFile(place),
      /^https:\/\/ec\.europa\.eu\/eurostat\/cache\/metadata\/Annexes\/demo_pop_esms_[a-z]{2}_an_.+\.xlsx$/,
    )
    assert.equal(place.records.length, data.years.length)
    assert.ok(place.records.at(-1), id)
    if (place.benchmark) {
      benchmark++
      assert.equal(place.benchmark.year, id === 'DEU' ? 2018 : 2019)
      assert(place.benchmark.here > 0 && place.benchmark.abroad > 0)
    }
    for (const [index, record] of place.records.entries()) {
      if (!record) continue
      reported++
      const year = data.years[index]
      const { all, here, abroad, unknown, eu, outside } = record.counts
      assert.equal(all, here + abroad + (unknown ?? 0))
      if (eu != null || outside != null) {
        assert(year >= 2020 && eu != null && outside != null)
        assert.equal(eu + outside, abroad)
      }
      if (place.meta.birthBreaks.includes(year)) assert(record.status.includes('b'))
      if (record.check) {
        assert.deepEqual(record.bands, {})
        assert.equal(birthValue({ record, group: 'abroad' }).rate, undefined)
        continue
      }
      matched++
      assert.equal(place.meta.births, place.meta.population)
      assert.ok(!place.meta.populationBreaks.some((y) => year === y || year + 1 === y))
      assert.ok(!place.meta.birthBreaks.includes(year))
      assert.equal(record.official.length, 7)
      const national = birthValue({ record, group: 'all' })
      assert.equal(national.ages.length, 7)
      assert.ok(national.ageBirths! <= all)
      for (const [i, band] of national.ages.entries()) {
        assert.equal(band.age, 15 + i * 5)
        assert(Math.abs(band.rate - record.official[i]) <= 0.000005000001, id + ' ' + year + ' ' + band.name)
      }
      for (const group of ['here', 'abroad', 'eu', 'outside'] as const) {
        const result = birthValue({ record, group })
        if (result.births == null) continue
        assert.equal(result.ages.length, 7)
        assert(result.ageBirths! <= result.births)
        assert(result.rate != null && result.rate >= 0)
      }
      if (record.bands.eu) {
        subgroups++
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 3; j++)
            assert.equal(record.bands.eu[i][j] + record.bands.outside![i][j], record.bands.abroad![i][j])
      }
    }
  }
  assert.deepEqual([reported, matched, subgroups, benchmark], [505, 218, 78, 31])
  assert.equal(Object.values(data.places).filter((p) => p.records.at(-1)?.bands.abroad).length, 20)
})

test('Independent annual and adjusted figures for France stay distinct even when the aggregate age rates agree', () => {
  const row = get('FRA')!
  assert.equal(row.counts.all, 661236)
  assert.equal(row.counts.abroad, 172289)
  assert.equal(row.counts.eu, 16813)
  assert.equal(row.counts.outside, 155476)
  assert.equal(row.check, 'coverage')
  assert.equal(data.places.FRA.meta.births, 'occurrence')
  assert.equal(data.places.FRA.meta.population, 'usual')
  assert.match(birthNote({ id: 'FRA', record: row })!, /non-resident/)
  assert.equal(birthValue({ record: row, group: 'abroad' }).rate, undefined)
  assert.equal(data.france.here.length, 16)
  assert.equal(data.france.here.at(-1), 1.7)
  assert.equal(data.france.abroad.at(-1), 2.3)
  assert.equal(data.france.regions[frenchGroups.indexOf('Maghreb')], 2.5)
  assert.equal(data.places.FRA.benchmark?.abroad.toFixed(3), '3.033')
  assert.equal(get('FRA', 2014)?.status, 'b')
  assert.equal(get('BEL')?.check, 'coverage')
  assert.equal(get('CZE')?.check, 'coverage')
  assert.equal(get('DEU')?.check, 'single')
  assert.equal(get('BGR')?.check, 'validation')
  assert.equal(get('LIE')?.check, 'break')
  assert.equal(get('SVK')?.check, 'scope')
  assert.equal(get('PRT', 2013), null)
  assert.equal(get('ITA', 2011), null)
})

test('The Danish and Swedish registers preserve contrasting results, age groups, and publication dates', () => {
  const dk = birthValue({ record: get('DNK'), group: 'abroad' })
  assert.equal(dk.births, 11511)
  assert.equal(dk.ageBirths, 11502)
  assert.equal(dk.rate?.toFixed(3), '1.273')
  assert.equal(birthValue({ record: get('DNK'), group: 'here' }).rate?.toFixed(3), '1.532')
  const se = birthValue({ record: get('SWE'), group: 'abroad' })
  assert.equal(se.births, 29338)
  assert.equal(se.total, 98451)
  assert.equal(se.ageBirths, 29301)
  assert.equal(se.rate?.toFixed(3), '1.551')
  assert.equal(birthValue({ record: get('SWE'), group: 'here' }).rate?.toFixed(3), '1.402')
  assert.deepEqual(get('SWE')?.bands.abroad?.[0], [160, 47780, 48326])
  assert.equal(get('SWE', 2019)?.counts.eu, undefined)
  assert.equal(get('SWE', 2020)?.counts.eu != null, true)
  assert.equal(data.places.DNK.benchmark?.abroad.toFixed(3), '1.562')
  assert.equal(birthValue({ record: get('DNK', 2019), group: 'abroad' }).rate?.toFixed(2), '1.58')
  assert.equal(birthValue({ record: get('LIE', 2019), group: 'here' }).small, true)
  assert.equal(get('POL')?.bandStatus, 'ep')
})

test('Fixed scales, independent year controls and links reopen the selected group and date', () => {
  const options = (search: string) => birthOptions({ book: data, query: new URLSearchParams(search) })
  assert.equal(options('year=2010&birthYear=2019&birthMetric=rate&birthGroup=here').year, 2019)
  assert.equal(options('birthGroup=eu&birthYear=2019').year, 2024)
  assert.equal(options('birthGroup=unknown').origin, 'abroad')
  assert.equal(options('birthGroup=outside').years[0], 2020)
  for (const group of ['all', 'here', 'abroad', 'outside', 'eu'] as const) {
    const link = new URL(rateLink({ group, year: 2022, id: 'DNK' }), 'https://doomanalysis.com')
    const view = options(link.search)
    assert.equal(link.hash, '#birth-method')
    assert.equal(link.searchParams.get('country'), 'DNK')
    assert.equal(view.ageGroup, group)
    assert.equal(view.year, 2022)
    assert.equal(view.metric, 'rate')
    const scale = birthScale(view)
    assert(scale.position(1.6) > scale.position(1.2))
    assert(scale.position(3.42) < 1)
  }
})
