import test from 'node:test'
import assert from 'node:assert/strict'
import { book } from '../src/data/atlas/society/books.ts'
import {
  areaSettings,
  frHistory,
  frMapScale,
  frObservation,
  frParts,
  frSettings,
  type FranceArea,
  type FranceAreas,
  type FranceBook,
} from '../src/model/society/france.ts'
import { GET as french } from '../src/pages/atlas/society/france.json.ts'
import { GET as departments } from '../src/pages/atlas/society/france-areas.json.ts'

test('French local rates require both observations in the same resident group', () => {
  const area: FranceArea = {
    residents: [10000, 5000],
    birth: { all: [3000, null] },
    employment: { immigrants: [2000, 1100, 900, null] },
    activity: {},
    previous: { all: [700, 510], total: [8500, 4300] },
  }
  const archive: FranceAreas = { broad: ['all'], extra: [], previous: [], places: { X: area } }
  const value = (q: string) =>
    frObservation({ area, choice: areaSettings({ query: new URLSearchParams(q), archive }) }).value
  assert.equal(value(''), 30)
  assert.equal(value('frAge=1'), undefined)
  assert.equal(value('frMeasure=employment'), 55)
  assert.equal(value('frMeasure=employment&frSex=1'), undefined)
  assert.equal(value('frMeasure=previous&frSex=1'), 51000 / 4300)
  assert.equal(value('frMeasure=previous&frMapUnit=people'), 700)
})

const release = book<FranceBook>({ name: 'france' })
const archive = book<FranceAreas>({ name: 'france-areas' })
const choice = (s: string) => areaSettings({ archive, query: new URLSearchParams(s) })

test('2025 immigrant, foreign-born and citizenship definitions agree within Insee’s publication precision', async () => {
  const { composition: c, history: h, origins } = (await french().json()) as FranceBook
  assert.deepEqual(c[3], [9629000, 14])
  assert.deepEqual(c[7], [7970000, 11.6])
  assert.deepEqual(c[8], [6297000, 9.1])
  assert.equal(c[5][0], 2625000)
  assert.equal(c[2][0], 953000)
  for (const [a, b, t] of [
    [0, 3, 9],
    [4, 7, 3],
    [5, 6, 7],
    [2, 6, 8],
  ])
    assert.ok(Math.abs(c[a][0] + c[b][0] - c[t][0]) <= 1000)
  assert.deepEqual(h[0], [1921, 1429000, 1532000, 3.7, 3.9])
  assert.equal(h.length, 32)
  for (const [i, row] of h.slice(-20).entries()) {
    assert.equal(row[0], 2006 + i)
    for (const field of ['immigrants', 'foreigners'] as const) {
      const total = origins.all[field]![i]
      assert.ok(Math.abs(total - row[field === 'immigrants' ? 1 : 2]) <= 500)
      const parts = frParts.reduce((sum, k) => sum + origins[k][field]![i], 0)
      assert.ok(Math.abs(total - parts) <= 1000)
    }
  }
})

test('France and Algeria use separate counts for birthplace, nationality, parent origin and entries', () => {
  const { origins, arrivals } = release
  assert.deepEqual(origins.all.parents, [8030000, 55])
  assert.deepEqual(origins.DZA.parents, [1250000, 50])
  assert.equal(origins.DZA.immigrants?.at(-1), 1008100)
  assert.equal(origins.DZA.foreigners?.at(-1), 681100)
  assert.deepEqual(arrivals.DZA, { birth: [24700, 7.9], nationality: [22100, 7.5], residentShare: 12.6 })
  assert.deepEqual(arrivals.all, { birth: [313200, 100], nationality: [294100, 100] })
  assert.equal(arrivals.JPN.birth, undefined)
  assert.equal(arrivals.IRN.nationality, undefined)
  const a = frHistory({ book: release, group: 'DZA', field: 'immigrants', ratio: true })
  assert.equal(a.at(-1), 100810000 / 7969600)
  const b = frHistory({ book: release, group: 'all', field: 'foreigners', ratio: true })
  assert.equal(b.at(-1), 9.1)
})

test('years, matching origin groups and detailed birthplace have independent fallbacks', () => {
  const national = (q: string) => frSettings({ book: release, query: new URLSearchParams(q) })
  assert.equal(national('partner=MAR').group, 'ma-tn')
  assert.equal(choice('partner=MAR').group, 'MAR')
  assert.equal(national('frYear=1926').year, 1926)
  assert.equal(national('partner=MAR&frYear=1926').year, 2025)
  assert.equal(national('partner=DEU').group, 'all')
  assert.equal(choice('partner=DEU').group, 'DEU')
  assert.equal(choice('partner=DEU&frMeasure=previous').group, 'all')
  assert.equal(choice('partner=DEU&frMeasure=employment').group, 'immigrants')
  assert.equal(national('timing=-35').timing, -35)
  assert.equal(national('timing=41').timing, 1)
  assert.equal(national('frGroup=constructor').group, 'all')
  assert.equal(choice('frSex=54&frAge=-1').age, 0)
})

test('TeO family sizes are survey cohort means and timing shares keep the original rounding', () => {
  const { family } = release
  assert.deepEqual(
    family.parents.map((r) => r[0]),
    [2.35, 2.17, 2.39, 1.9, 1.95, 1.83, 1.86, 1.93],
  )
  assert.deepEqual(family.arrivalAge.at(-1), [2.35, 0.57, 29.8, 27])
  assert.deepEqual(family.distribution[3], [9, 13, 22, 23, 20, 13])
  assert.equal(family.origin[2][0], 2.82)
  assert.equal(family.timing.length, 76)
  assert.deepEqual(family.timing[35], [1.8, 0.8])
  assert.deepEqual(family.timing[36], [5.1, 0.3])
  assert.ok(family.timing.every(([home, away]) => home + away <= 6))
  assert.equal(Math.round(family.timing.flat().reduce((s, n) => s + n, 0) * 10), 998)
})

test('Department cells cover the 2023 census universe and observe the local display cutoff', async () => {
  const { places, broad, extra } = (await departments().json()) as FranceAreas
  assert.equal(Object.keys(places).length, 101)
  assert.equal(places['976'], undefined)
  assert.equal(places.F.residents[0], 68094280)
  assert.equal(places.F.birth.all[0], 7257155)
  assert.equal(broad.length, 12)
  assert.equal(extra.length, 34)
  assert.equal(Object.values(places).filter((r) => r.birth.LBN).length, 53)
  for (const { birth, residents, activity, employment, previous } of Object.values(places)) {
    assert.equal(residents.length, 15)
    assert.equal(Object.keys(birth).length, residents[0]! >= 500000 ? 46 : 12)
    for (const group of broad) {
      assert.equal(birth[group].length, 15)
      assert.equal(activity[group].length, 21)
    }
    for (const count of [
      ...Object.values(birth),
      ...Object.values(activity),
      ...Object.values(employment),
      ...Object.values(previous),
    ].flat())
      assert.ok(count == null || count >= 500)
    for (const [i, n] of birth.all.entries()) if (n != null) assert.ok(n <= residents[i]!)
  }
})

test('Seine-Saint-Denis local age and sex counts keep their own denominator', () => {
  const area = archive.places['93']
  const value = (q: string) => frObservation({ area, choice: choice(q) })
  assert.equal(value('partner=DZA').value, 9608400 / 1704316)
  assert.equal(value('partner=DZA&frAge=3&frSex=1').value, 2741900 / 359720)
  assert.equal(value('frMeasure=employment').value, 20614500 / 313306)
  assert.equal(value('frMeasure=employment&frSex=1').value, 8474000 / 152996)
  assert.equal(value('frMeasure=employment&frSex=2').value, 12140500 / 160309)
  assert.equal(frObservation({ area: archive.places['15'], choice: choice('partner=LBN') }).value, undefined)
  assert.equal(archive.places['75'].birth.LBN[0], 9132)
  assert.equal(archive.places.F.activity.DZA[1], 393834)
  assert.equal(frMapScale({ choice: choice('frMapUnit=people') }).position(1000000), 1)
})

test('weighted previous addresses preserve the census eligibility base and age group of each outcome', () => {
  const { places } = archive
  const prior = places.F.previous
  assert.deepEqual(
    prior.all,
    [
      291400, 153100, 138300, 102300, 51600, 50700, 213000, 113600, 99400, 140800, 74500, 66300, 76100, 33100, 43000,
      92500, 50600, 41900,
    ],
  )
  assert.equal(prior.total[0], 67414600)
  assert.equal(prior.France[0], 67123200)
  assert.deepEqual(prior.DZA.slice(0, 6), [14000, 7700, 6300, 2200, 1100, 1100])
  assert.equal(
    frObservation({ area: places.F, choice: choice('partner=DZA&frMeasure=previous') }).value,
    1400000 / 67414600,
  )
  assert.equal(Object.values(places).filter((p) => p.previous.DZA[0] != null).length, 11)
  for (const [name, series] of Object.entries(prior)) {
    assert.equal(series.length, name === 'total' ? 3 : 18)
    for (let j = 0; j < series.length; j += 3) {
      const [t, f, m] = series.slice(j, j + 3)
      if (t != null && f != null && m != null) assert.ok(Math.abs(t - f - m) <= 100)
    }
  }
})
