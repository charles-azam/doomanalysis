import test from 'node:test'
import assert from 'node:assert/strict'
import { book } from '../src/data/atlas/society/books.ts'
import { areaOrigin } from '../src/data/atlas/society/regional.ts'
import {
  mapOrigin,
  outlineCredits,
  separateOutlines,
  sourceCredits,
} from '../src/data/atlas/society/regional-rights.ts'
import { GET as shapeFile, getStaticPaths as shapePaths } from '../src/pages/atlas/society/boundaries/[id].json.ts'
import { GET as regionalFile } from '../src/pages/atlas/society/regions/[id].json.ts'
import {
  ageScale,
  areaAt,
  areaText,
  availableAges,
  availableUnits,
  countyProfile,
  localReading,
  regionChoice,
  usBalance,
  withOutlines,
  type RegionalBook,
  type RegionalSheet,
} from '../src/model/society/regions.ts'

const pair: RegionalSheet = {
  kind: 'count',
  years: [2010, 2012],
  bands: [0, 15, 25, 65],
  labels: [],
  sources: ['table A', 'table B'],
  areas: [
    {
      id: '1',
      name: 'Area',
      values: [
        [100, 10, 5, 20, 15, 10, 5, 20, 15],
        [122, 14, 5, 24, 17, 16, 5, 24, 15],
      ],
    },
  ],
}

test('Area selection distinguishes shares, headcounts, percentage points and annualized growth', () => {
  const data = pair,
    area = data.areas[0]
  const read = (parameters: string) => {
    const settings = regionChoice({ data, query: new URLSearchParams(parameters) })
    return localReading({ data, area, settings })
  }
  assert.equal(read('').value, 25)
  assert.equal(read('regionalUnit=people').value, 30)
  assert.equal(read('regionalUnit=change').value, 5)
  assert.equal(read('regional=all&regionalUnit=people').value, 122)
  assert.equal(read('regional=all&regionalUnit=growth').value, 100 * (Math.sqrt(1.22) - 1))
  assert.equal(read('regional=working').value, (100 * 58) / 120)
  assert.equal(read('regional=female&regionalUnit=people').value, 60)
  assert.equal(read('regional=older&areaYear=2010').difference, undefined)
  assert.equal(read('regional=all&areaYear=2012&areaFrom=2012').earlier?.count, 100)
  assert(!availableAges(data).includes('oldest'))
  assert(!availableAges(data).includes('preschool'))
  assert.equal(areaText({ value: -1.5, unit: 'change' }), '−1.5 pp')
})

test('No counts or population growth from sample sizes. Missing comparisons do not become zero.', () => {
  const data: RegionalSheet = { ...pair, kind: 'survey' }
  const settings = regionChoice({ data, query: new URLSearchParams('regional=all&regionalUnit=people&areaYear=1999') })
  assert.deepEqual(settings, { measure: 'children', unit: 'share', year: 2012, prior: 2010 })
  assert.deepEqual(availableUnits({ data, measure: 'children', prior: 2010 }), ['share', 'change'])
  const reading = localReading({ data, area: { ...data.areas[0], values: [null, data.areas[0].values[1]] }, settings })
  assert.equal(reading.current?.sample, 122)
  assert.equal(reading.current?.count, undefined)
  assert.equal(reading.current?.total, undefined)
  assert.equal(reading.value, 25)
  assert.equal(reading.difference, undefined)
})

const records = book<RegionalBook>({ name: 'regions' })
const lookup = (code: string, id: string) => {
  const result = records[code].areas.find((r) => r.id === id)
  assert.ok(result)
  return result
}

test('Maps, ages, reference years, numeric breaks and source links are well formed across the release', () => {
  const countries = Object.keys(records).filter((key) => key.length === 3)
  assert.equal(countries.length, 173)
  assert.equal(countries.filter((key) => records[key].kind === 'survey').length, 92)
  assert.equal(countries.filter((key) => records[key].years.length > 1).length, 57)
  let observed = 0
  for (const [id, data] of Object.entries(records)) {
    assert.ok(data.areas.length >= 2, id)
    assert.equal(new Set(data.areas.map((a) => a.id)).size, data.areas.length, id)
    assert.equal(data.sources.length, data.years.length, id)
    for (const [i, y] of data.years.entries()) {
      assert.ok(y <= 2026 && (!i || y > data.years[i - 1]), id)
      const source = areaOrigin({ id: id.length === 4 ? 'USA' : id, source: data.sources[i] })
      assert.match(source.download, /^https:\/\//)
      assert.doesNotMatch(source.download, /undefined/)
    }
    assert.equal(data.bands[0], 0, id)
    assert.ok(data.bands.includes(15), id)
    for (const a of data.areas) {
      assert.ok(a.d || a.tiny, id)
      assert.ok(a.point && a.point[0] >= 0 && a.point[0] <= 1800 && a.point[1] >= 0 && a.point[1] <= 1200, id)
      if (a.d) assert.match(a.d, /^[Mlz\d -]+$/)
      assert.equal(a.values.length, data.years.length, id)
      for (const row of a.values) {
        if (!row) continue
        observed++
        assert.equal(row.length, 1 + 2 * data.bands.length, id)
        assert.ok(
          row.every((x) => Number.isFinite(x) && x >= 0),
          id,
        )
        const sum = row.slice(1).reduce((a, b) => a + b, 0)
        if (data.kind === 'count') {
          assert.ok(row.every(Number.isInteger))
          assert.ok(sum > 0 && sum <= row[0], id)
        } else {
          assert.ok(row[0] > 0 && Number.isInteger(row[0]), id)
          assert.ok(Math.abs(sum - 100) < 0.00002, id)
        }
      }
    }
  }
  assert(observed > 40000)
  for (const measure of availableAges(records.FRA)) {
    for (const unit of availableUnits({ data: records.FRA, measure, prior: 2023 })) {
      const range = ageScale({ measure, unit, year: 2026, prior: 2023 })
      assert.ok(range.unit)
      assert.equal(range.position(-1e10), 0)
      assert.equal(range.position(1e10), 1)
      assert.equal(range.ticks.length, unit === 'change' ? 9 : 7)
      if (unit === 'change' || unit === 'growth') assert.equal(range.position(0), 0.5)
    }
  }
})

test('Insee departmental totals, overseas coverage, observed ages and published growth contributions', () => {
  const data = records.FRA
  assert.equal(data.areas.length, 101)
  assert.equal(data.years.length, 52)
  assert.equal(
    data.areas.reduce((n, a) => n + a.values.at(-1)![0], 0),
    69_081_996,
  )
  const paris = lookup('FRA', '75')
  assert.equal(paris.name, 'Paris')
  const final = paris.values.at(-1)
  assert.equal(final?.[0], 2_047_602)
  assert.equal(areaAt({ data, values: final, measure: 'children' })?.count, 231_514)
  assert.equal(areaAt({ data, values: final, measure: 'older' })?.count, 391_472)
  assert.deepEqual(paris.balance?.[2026], [2023, -0.9, 0.4, -1.3])
  assert.equal(lookup('FRA', '976').values.findIndex(Boolean), 2014 - 1975)
  assert.equal(lookup('FRA', '971').values.findIndex(Boolean), 1990 - 1975)
})

test('Each county series sums to its state and reported changes reconcile, including the statistical residual', () => {
  const data = records.USA
  const states = Object.keys(records).filter((c) => /^US\d{2}$/.test(c))
  assert.equal(states.length, 50)
  assert.equal(data.areas.length, 51)
  assert.equal(
    data.areas.reduce((n, a) => n + a.values.at(-1)![0], 0),
    341_784_857,
  )
  assert.equal(records.PRI.areas.length, 78)
  assert.equal(
    records.PRI.areas.reduce((n, a) => n + a.values.at(-1)![0], 0),
    3_184_835,
  )
  assert.equal(countyProfile({ data, id: 'USA', state: '06' })?.name, 'California')
  assert.equal(countyProfile({ data, id: 'USA', state: '11' }), undefined)
  assert.equal(countyProfile({ data, id: 'USA', state: '../' }), undefined)
  assert.equal(countyProfile({ data, id: 'FRA', state: '06' }), undefined)
  const counties = states.flatMap((id) => records[id].areas)
  assert.equal(counties.length, 3143)
  for (const id of states) {
    const state = lookup('USA', id.slice(2))
    for (const [i, row] of state.values.entries()) {
      for (const [j, total] of row!.entries()) {
        assert.equal(
          total,
          records[id].areas.reduce((n, a) => n + a.values[i]![j], 0),
        )
      }
    }
  }
  for (const area of [...counties, ...data.areas]) {
    const v = usBalance({ area, year: 2025, prior: 2020 })!
    assert.equal(
      v.births - v.deaths + v.domestic + v.international + v.residual,
      area.values[5]![0] - area.values[0]![0],
    )
  }
  assert.deepEqual(usBalance({ area: lookup('US06', '06037'), prior: 2024, year: 2025 }), {
    births: 91048,
    deaths: 68467,
    domestic: -105471,
    international: 29325,
    residual: -369,
  })
})

test('JRC release cross-checks include Eurostat counts, Asian provinces, and survey-only shares', () => {
  assert.equal(lookup('SWE', 'SE110').values.at(-1)?.[0], 2_473_307)
  assert.equal(lookup('CHE', 'CH011').values.at(-1)?.[0], 855_106)
  assert.equal(lookup('DNK', 'DK011').values.at(-1)?.[0], 831_423)
  assert.deepEqual(records.CHN.years, [2010, 2020])
  assert.equal(lookup('CHN', '110').values.at(-1)?.[0], 21_893_095)
  const profile = areaAt({ data: records.AFG, values: lookup('AFG', '01').values[0], measure: 'children' })
  assert.equal(profile?.sample, 6253)
  assert.equal(profile?.count, undefined)
  assert.equal(areaText({ value: profile?.percent, unit: 'share' }), '40.52%')
  assert.deepEqual(records.DZA.years, [2012, 2018])
  assert.equal(records.IND.years.length, 1)
})

test('Regional source credits stay with the population tables and distinguish third-party geometry', async () => {
  const nuts = Object.entries(records).filter(([, data]) => data.sources.at(-1)?.includes('_EUROSTAT_'))
  assert.equal(nuts.length, 30)
  let jrc = 0
  for (const [id, data] of Object.entries(records)) {
    const source = data.sources.at(-1)!
    const origin = mapOrigin({ id, source })
    if (!source.endsWith('.gpkg')) {
      assert.equal(origin, undefined, id)
      continue
    }
    jrc++
    assert.ok(origin)
    if (source.includes('_EUROSTAT_')) {
      assert.equal(origin, 'nuts', id)
      assert.match(outlineCredits(origin)[0].label, /© EuroGeographics for the administrative boundaries/)
    }
    const credits = sourceCredits({ id, source })
    assert.ok(credits.length, id)
    for (const item of [...credits, ...outlineCredits(origin)]) {
      assert.ok(item.label, id)
      if (item.href) assert.match(item.href, /^(https:\/\/|\/atlas\/society\/boundaries\/)/, id)
    }
  }
  assert.equal(jrc, 170)
  const get = async (id: string) => (await regionalFile({ params: { id } }).json()).credit
  assert.match(JSON.stringify(await get('AND')), /Departament d’Estadistica/)
  assert.match(JSON.stringify(await get('BRN')), /Nadi\.BN/)
  assert.match(JSON.stringify(await get('CAN')), /does not constitute an endorsement by Statistics Canada/)
  assert.match(JSON.stringify(await get('GBR')), /Contains OS data © Crown copyright/)
  assert.match(JSON.stringify(await get('PYF')), /INSEE, ISPF/)
  assert.match(JSON.stringify(await get('CHE')), /EuroGeographics/)
  // redatam.org/en/home returned 404 on 23 Dec 2026.
  const redatam = Object.entries(records).filter(([, data]) => /^[^_]+_[^_]+_RED/.test(data.sources.at(-1)!))
  assert.ok(redatam.length)
  for (const [id, data] of redatam)
    assert.equal(sourceCredits({ id, source: data.sources.at(-1)! })[0].href, 'https://redatam.org/en', id)
})

test('OpenStreetMap outlines have independent downloadable terms and rejoin demographics by area identifier', async () => {
  assert.deepEqual(
    shapePaths().map(({ params }) => params.id),
    separateOutlines,
  )
  assert.equal(shapeFile({ params: { id: 'CHE' } }).status, 404)
  for (const id of separateOutlines) {
    const params = { id }
    const data = await regionalFile({ params }).json()
    const outlines = await shapeFile({ params }).json()
    assert.match(outlines.credit.license, /Open Database License 1.0/)
    assert.match(JSON.stringify(outlines.credit), /© OpenStreetMap contributors/)
    assert.equal(data.credit.outlines, '/atlas/society/boundaries/' + id + '.json')
    assert.ok(data.areas.length > 0)
    for (const area of data.areas) {
      assert.equal(area.d, undefined)
      assert.equal(area.point, undefined)
      assert.ok(area.values)
    }
    for (const area of outlines.areas) {
      assert.ok(area.point)
      assert.equal(area.values, undefined)
    }
    outlines.areas.reverse()
    const joined = withOutlines({ data, outlines })
    assert.deepEqual(joined.areas, records[id].areas)
    assert.deepEqual(joined.labels, records[id].labels)
  }
})
