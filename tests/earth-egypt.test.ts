import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  application,
  bulletin,
  capacityConflict,
  egyptFile,
  egyptBoundaries,
  irrigationName,
  knownFlow,
  irrigationFlow,
  outerSeason,
  plant,
  seasons,
  sources,
  waterMap,
  type EgyptData,
  type EgyptShapes,
} from '../src/model/earth/egypt.ts'

test('Irrigation accounting never assigns a field saving to an upstream diversion', () => {
  assert.deepEqual(knownFlow([100, 90, 80]), { reach: 80, spread: 20, first: 10, last: 10 })
  assert.equal(knownFlow([0, 0, 0]), undefined)
  assert.equal(knownFlow([10, 12, 8]), undefined)
  assert.equal(knownFlow([15, 10, 12]), undefined)
  const book: EgyptData['irrigation']['2020'] = {
    page: 1,
    fields: {},
    flows: { all: [300, 250, 200], 'winter-wheat': [150, 140, 100] },
  }
  const sample: EgyptData = {
    areas: {},
    editions: {},
    irrigation: { '2020': book },
    systems: { 'winter-wheat': [100, 90, 70] },
    output: { 'winter-wheat': 0.1 },
    drain: { areas: {}, monthly: [], total: 0 },
    municipal: { totals: {}, holding: {}, capacity: [], urban: {} },
  }
  const subset = application({ data: sample, year: '2020', key: 'all' })!
  assert.equal(subset.coverage, 50)
  assert.equal(subset.rows[2].reduction, 30)
  assert.equal(subset.rows[2].percent, 30)
  assert.equal(subset.rows[2].kg, undefined)
  assert.equal(application({ data: sample, year: '2020', key: 'winter-wheat' })!.rows[0].kg, 1)
  assert.equal(application({ data: sample, year: '2019', key: 'winter-wheat' }), undefined)
  assert.equal(application({ data: sample, year: '2020', key: 'nile' }), undefined)
})

const data: EgyptData = JSON.parse(readFileSync('public' + egyptFile, 'utf8'))
const geo: EgyptShapes = JSON.parse(readFileSync('public' + egyptBoundaries, 'utf8'))

test('Four official crop accounts reconcile at Aswan, at canal entrances and at the field', () => {
  assert.deepEqual(Object.keys(data.irrigation), ['2017', '2018', '2019', '2020'])
  const inconsistent: string[] = []
  let count = 0
  for (const [year, edition] of Object.entries(data.irrigation)) {
    const flows = Object.entries(edition.flows).filter(([key]) => key.includes('-'))
    count += flows.length
    const { all } = edition.flows
    for (const [key, v] of flows) {
      assert.ok(irrigationName(key).includes(' · '))
      if (!knownFlow(v)) inconsistent.push(year + ' ' + key)
    }
    for (const stage of [0, 1, 2]) {
      assert.equal(
        flows.reduce((n, [, v]) => n + v[stage], 0),
        all[stage],
      )
      for (const season of seasons.slice(1)) {
        assert.equal(
          flows.filter(([key]) => outerSeason(key) === season).reduce((n, [, row]) => n + row[stage], 0),
          edition.flows[season][stage],
        )
      }
    }
    assert.ok(bulletin({ data, edition: year, page: edition.page }).endsWith('#page=' + edition.page))
  }
  assert.equal(count, 165)
  assert.deepEqual(inconsistent, ['2019 summer-soybean', '2020 winter-chickpeas'])
  assert.deepEqual(data.irrigation[2020].flows.all, [46353185, 41997242, 38420306])
  assert.deepEqual(data.irrigation[2019].flows['winter-wheat'], [6562101, 6001767, 5611016])
  assert.equal(data.irrigation[2019].flows['nile-soybean'], undefined)
})

test('All 33 three-method entries use the corresponding field volumes and only six have named fixed outputs', () => {
  assert.equal(Object.keys(data.systems).length, 33)
  assert.equal(Object.keys(data.output).length, 6)
  const book = data.irrigation[2020]
  for (const [crop, water] of Object.entries(data.systems)) {
    assert.equal(water[0], book.flows[crop][2])
    assert.ok(water[0] > water[1] && water[1] > water[2])
  }
  const scenarios = application({ data, year: '2020', key: 'all' })!
  assert.deepEqual(scenarios.water, [34248263, 28700016, 25556332])
  assert.equal(scenarios.count, 33)
  assert.ok(scenarios.coverage < 90)
  const wheat = application({ data, year: '2020', key: 'winter-wheat' })!
  assert.deepEqual(wheat.water, [5689595, 5020524, 4183770])
  assert.equal(wheat.rows[2].reduction, 1505825)
  assert.equal(wheat.rows[2].kg?.toFixed(2), '1.80')
  assert.equal(wheat.rows[0].kg?.toFixed(2), '1.33')
  assert.equal(wheat.output, 7548)
  assert.equal(application({ data, year: '2020', key: 'winter-flax' }), undefined)
})

test('Physical geography keeps a missing governorate distinct from a measured zero and retains one fixed irrigation key', () => {
  assert.deepEqual(Object.keys(data.areas).sort(), Object.keys(geo.paths).sort())
  assert.equal(Object.keys(geo.paths).length, 27)
  for (const shape of Object.values(geo.paths)) assert.match(shape, /^M[\d, MZ]+Z$/)
  const map = waterMap({ data, year: '2020', season: 'all', source: 'field' })
  for (const year of Object.keys(data.irrigation))
    for (const season of seasons) {
      const sheet = waterMap({ data, year, season, source: 'field' })
      assert.equal(sheet.rows.filter((r) => r.amount != null).length, 22)
      assert.equal(sheet.rows.find((r) => r.id === 'SIN')?.amount, undefined)
      assert.deepEqual(sheet.scale.ticks, map.scale.ticks)
      const sum = sheet.rows.reduce((s, r) => s + Math.round(1000 * (r.amount ?? 0)), 0)
      const diff = year === '2020' && (season === 'all' || season === 'summer') ? 3 : 0
      assert.equal(sum - Math.round(1000 * sheet.total), diff)
    }
  assert.equal(
    waterMap({ data, year: '2020', season: 'nile', source: 'field' }).rows.find((r) => r.id === 'C')?.amount,
    0,
  )
  assert.equal(data.irrigation[2017].fields.LX[0], 892170)
  assert.equal(data.irrigation[2017].fields.ASN[0], 966869)
  assert.equal(data.irrigation[2020].fields.LX[0], 1016642)
  assert.equal(data.irrigation[2020].fields.ASN[0], 976744)
  const reuse = waterMap({ data, year: '2017', season: 'winter', source: 'drain' })
  assert.equal(reuse.period, 'Aug 2019 – Jul 2020')
  assert.equal(reuse.rows.filter((r) => r.amount != null).length, 7)
  assert.equal(
    reuse.rows.reduce((s, r) => s + (r.amount ?? 0), 0),
    6921,
  )
  assert.equal(
    data.drain.monthly.reduce((a, b) => a + b),
    6921,
  )
})

test('City and HCWW desalination together reconcile by technology, volume, plant and governorate', () => {
  assert.deepEqual(plant({ data, source: 'sea' }), {
    amount: 81,
    rate: 222,
    capacity: 483,
    stations: 49,
    extra: 129.2,
    otherCount: 8,
    value: 210.2,
    count: 57,
  })
  assert.deepEqual(plant({ data, source: 'sea', area: 'MT' }), {
    amount: 23.2,
    rate: 63,
    capacity: 121,
    stations: 22,
    extra: 59.1,
    otherCount: 4,
    value: 82.3,
    count: 26,
  })
  for (const source of sources) {
    const map = waterMap({ data, year: '2020', season: 'all', source })
    const national = plant({ data, source })!
    assert.equal(map.rows.length, 27)
    assert.equal(map.period, '2023/24')
    assert.ok(Math.abs(map.rows.reduce((s, r) => s + r.amount!, 0) - map.total) < 1e-8)
    for (const k of ['count', 'stations', 'otherCount', 'rate', 'capacity'] as const)
      assert.equal(
        map.rows.reduce((s, r) => s + r.plants![k], 0),
        national[k],
      )
    const idx = 2 + 2 * sources.indexOf(source)
    const aggregate = data.municipal.totals['2023/24'][source === 'surface' ? 1 : 0]
    assert.equal(map.total, aggregate[idx])
    assert.equal(national.count, aggregate[idx + 1])
  }
  const [before] = data.municipal.totals['2022/23']
  assert.equal((before[0] - before[2] - before[4] - before[6] - before[8]).toFixed(1), '0.4')
  assert.equal(data.municipal.totals['2023/24'][0][0], 11571.6)
})

test('CAPMAS daily capacity retains the three inconsistent location and technology pairs', () => {
  const flags = Object.entries(data.municipal.holding).flatMap(([area]) =>
    sources.flatMap((source) => {
      const station = plant({ data, area, source })!
      const rate = capacityConflict(station)
      return rate == null ? [] : [area + ' ' + source + ' ' + rate]
    }),
  )
  assert.deepEqual(flags.sort(), ['DK surface 1603005', 'FYM surface 927869', 'SIN artesian 10929'])
  const north = plant({ data, area: 'SIN', source: 'artesian' })!
  assert.deepEqual([north.amount, north.rate, north.capacity], [4, 0, 5])
  const total = data.municipal.totals['2023/24'][0]
  assert.equal((total[2] + total[4]) / 1000, 0.2506)
})

test('conflicting CAPMAS assignments prevent 2018 soybean and sesame and 2020 chickpea and lupine ratios', () => {
  const excluded: string[] = []
  for (const [year, book] of Object.entries(data.irrigation)) {
    for (const crop of Object.keys(book.flows)) {
      const { ratio, disputed } = irrigationFlow({ data, year, crop })
      if (!ratio) excluded.push(year + ' ' + crop)
      assert.equal(
        disputed,
        (year === '2020' && ['winter-lupine', 'winter-chickpeas'].includes(crop)) ||
          (year === '2018' && ['nile-soybean', 'nile-sesame'].includes(crop)),
      )
    }
  }
  assert.deepEqual(data.irrigation['2018'].flows['nile-soybean'], [400, 366, 321])
  assert.deepEqual(data.irrigation['2018'].flows['nile-sesame'], [6552, 6086, 5361])
  assert.deepEqual(excluded.sort(), [
    '2018 nile-sesame',
    '2018 nile-soybean',
    '2019 summer-soybean',
    '2020 winter-chickpeas',
    '2020 winter-lupine',
  ])
  assert.deepEqual(data.irrigation['2020'].flows['winter-lupine'], [3838, 3489, 197])
  assert.deepEqual(data.irrigation['2020'].flows['winter-chickpeas'], [227, 207, 2980])
})
