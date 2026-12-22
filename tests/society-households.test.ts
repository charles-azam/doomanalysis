import { test } from 'node:test'
import assert from 'node:assert/strict'
import { book } from '../src/data/atlas/society/books.ts'
import {
  homeValue,
  householdsLink,
  originLink,
  partnerMeasures,
  homeLabel,
  type Households,
} from '../src/model/society/households.ts'
import { frSettings, type FranceBook } from '../src/model/society/france.ts'
import { GET } from '../src/pages/atlas/society/households.json.ts'

const raw = book<Households>({ name: 'households' })
const population = book<FranceBook>({ name: 'france' })
const read = (parameters = '') => homeValue({ book: raw, query: new URLSearchParams(parameters) })
const parameters = (href: string) => new URL(href, 'https://doomanalysis.com').searchParams

test('Unmatched partner origins and invalid age, language or metric requests retain the visible aggregate', () => {
  const view = read('partner=CHN&homeMatch=children&homeLanguage=unknown&homeAge=80&homeBand=missing')
  assert.equal(view.unmatched, true)
  assert.equal(view.origin, 'all')
  assert.equal(view.measure, 'same')
  assert.equal(view.language, 'all')
  assert.equal(view.age, '0-17')
  assert.equal(view.band, 'all')
  assert.equal(read('homeOrigin=constructor').origin, 'all')
  assert.equal(read('homeOrigin=__proto__').origin, 'all')
  assert.equal(read('partner=MAR').origin, 'ma-tn')
  assert.equal(read('partner=TUN').origin, 'ma-tn')
  assert.equal(read('partner=ITA').origin, 'es-it')
  assert.equal(read('partner=DZA&frGroup=PRT').origin, 'PRT')
  assert.equal(read('partner=DZA&frGroup=PRT&homeOrigin=TUR').origin, 'TUR')
})

test('Each same-country partner share overlaps the two eligible partner statuses, never the unrelated population', () => {
  const base = read()
  assert.deepEqual(
    base.profile.map((r) => r.selected),
    [65, 61, 35, 8],
  )
  assert.deepEqual(
    base.profile.map((r) => r.row.slice(0, 3)),
    [
      [25, 12, 64],
      [29, 9, 62],
      [50, 26, 24],
      [80, 13, 8],
    ],
  )
  assert.equal(base.pairs.length, 20)
  for (const name of base.origins) {
    assert.ok(Object.hasOwn(population.origins, name))
    assert.ok(homeLabel(name))
    for (const [key, m] of Object.entries(partnerMeasures)) {
      const row = read('homeOrigin=' + name + '&homeMatch=' + key)
      assert.equal(row.profile.length, 4)
      assert.equal(row.measure, key)
      assert.deepEqual(
        row.pairs.find((p) => p.code === name)?.values,
        row.profile.map((p) => p.selected),
      )
      for (const p of row.profile) {
        assert.equal(p.selected, p.row[m.index])
        const [neither, child, immigrant, same] = p.row
        assert.ok(Math.abs(neither + child + immigrant - 100) <= 1)
        assert.ok(same <= child + immigrant + 1)
      }
    }
  }
  assert.deepEqual(
    read('partner=DZA').profile.map((r) => r.selected),
    [73, 78, 55, 22],
  )
  assert.deepEqual(
    read('partner=PRT&homeMatch=neither').profile.map((r) => r.selected),
    [25, 19, 61, 81],
  )
})

test('Childhood language, adult language use, withheld small samples and the inconsistent Insee total stay distinct', () => {
  const base = read()
  assert.deepEqual(
    base.childhood.map((r) => r.values),
    [
      [40, 52, 8],
      [18, 68, 14],
      [64, 35, 1],
    ],
  )
  assert.equal(base.languageOptions.length, 14)
  assert.equal(base.adult.length, 13)
  assert.deepEqual(base.adult.find((r) => r.code === 'all')?.values, [2, 22, 16, 60, 24, null])
  assert.equal(base.adult.find((r) => r.code === 'one')?.values[5], 23)
  assert.equal(base.adult.find((r) => r.code === 'two')?.values[5], 36)
  assert.equal(base.adult.find((r) => r.code === 'guinea')?.values[5], null)
  assert.equal(read('homeOrigin=AM-OC').childhood[1].values[0], null)
  assert.equal(read('homeOrigin=sahel').childhood[2].values[2], 0)
  assert.equal(read('partner=TUR').language, 'middleEastTurkiye')
  assert.equal(read('partner=TUR').band, 'ASIA')
  assert.equal(read('partner=TUR&homeLanguage=DZA').language, 'DZA')
  assert.deepEqual(
    read('partner=DZA').childhood.map((r) => r.values),
    [
      [39, 56, 5],
      [23, 69, 8],
      [64, 35, 1],
    ],
  )
  for (const key of base.origins) {
    const row = read('homeOrigin=' + key)
    assert.ok(row.languageOptions.includes(row.language))
    assert.equal(row.childhood.length, 3)
    for (const r of row.childhood) {
      if (r.values[0] == null) assert.deepEqual(r.values, [null, null, null])
      else assert.ok(Math.abs(r.values.reduce<number>((s, n) => s + (n ?? 0), 0) - 100) <= 1)
    }
  }
})

test('Origin shares of an age band keep assigned origin separate from multiple grandparents’ countries', () => {
  const base = read('partner=DZA')
  assert.equal(base.band, 'maghreb')
  assert.equal(base.ageRows.length, 21)
  assert.equal(base.areaRows.length, 8)
  assert.deepEqual(base.ageRows.find((r) => r.bucket === '0-17')?.values, [0.4, 8.7, 4.2])
  assert.deepEqual(base.ageRows.find((r) => r.bucket === '18-59')?.values, [4.1, 3.8, 0.5])
  assert.deepEqual(base.areaRows.find((r) => r.code === 'all')?.values, [2.5, 19.9, 12.1])
  assert.deepEqual(base.grandparents.find((r) => r.code === 'maghreb')?.children, [36, 27, 44, 9, 19])
  assert.deepEqual(base.grandparents.find((r) => r.code === 'maghreb')?.adults, [5, 38, 36, 6, 20])
  assert.deepEqual(base.grandparents.at(-1)?.children, [null, 48, 38, 5, 9])
  for (const row of base.areaRows)
    for (const group of base.ageRows) {
      const view = read(new URLSearchParams({ homeAge: group.bucket, homeBand: row.code }).toString())
      const values = view.areaRows.find((r) => r.code === row.code)!.values
      assert.deepEqual(values, view.ageRows.find((r) => r.bucket === group.bucket)?.values)
      for (const n of values) assert.ok(n == null || (n >= 0 && n <= 25))
      assert.equal(values[2] == null, ['60-64', '65-69', '70-74', '75-79', '80+', '60+', 'all'].includes(group.bucket))
    }
})

test('Origin detail carries a compatible partner and both surveys’ controls through the French migration profile', async () => {
  for (const [partner, origin] of [
    ['DZA', 'DZA'],
    ['MAR', 'ma-tn'],
    ['ITA', 'es-it'],
    ['TUR', 'TUR'],
    ['PRT', 'PRT'],
  ]) {
    const query = new URLSearchParams({
      partner,
      frYear: '2019',
      frUnit: 'share',
      homeAge: '80+',
      homeBand: 'ASIA',
      homeSkill: 'skills',
    })
    const first = frSettings({ book: population, query })
    const link = householdsLink({ query, group: first.group })
    assert.ok(link.endsWith('#households'))
    const second = homeValue({ book: raw, query: parameters(link) })
    assert.equal(second.origin, origin)
    assert.equal(second.age, '80+')
    const back = originLink({ query: parameters(link), origin: second.origin })
    assert.ok(back.endsWith('#france'))
    const third = frSettings({ book: population, query: parameters(back) })
    assert.equal(third.peer, partner)
    assert.equal(third.group, origin)
    assert.equal(third.year, 2019)
    assert.equal(third.ratio, true)
    assert.equal(parameters(back).get('homeSkill'), 'skills')
  }
  const q = new URLSearchParams({ partner: 'DZA' })
  assert.equal(parameters(originLink({ query: q, origin: 'es-it' })).get('partner'), null)
  assert.equal(parameters(originLink({ query: q, origin: 'PRT' })).get('partner'), 'PRT')
  assert.deepEqual(await GET().json(), raw)
})
