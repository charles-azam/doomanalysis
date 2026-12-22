import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  landingFile,
  landingView,
  splitLandings,
  purpose,
  routing,
  groupLabels,
  routeLabels,
  type Landing,
  type LandingBook,
  type Group,
  type Route,
} from '../src/model/resources/landings.ts'
import type { OceanData, SeaProfile } from '../src/model/resources/oceans.ts'

const raw = (file: string) => readFileSync('src/data/atlas/resources/' + file)
const book = JSON.parse(readFileSync('public' + landingFile, 'utf-8')) as LandingBook
const ocean = JSON.parse(raw('oceans.json').toString()) as OceanData
const params = (search: string) => landingView({ book, query: new URLSearchParams(search) })
const section = (search: string) => splitLandings({ book, view: params(search) })
const years = [2024, 2025] as const

test('the register covers domestic landings and its own fleet abroad, without a foreign-foreign cell', () => {
  const sample: Landing[] = [
    ['NOR', 'NO-42', '27', 'COD', 0, 35, 0, 0],
    ['SWE', 'NO-11', '27', 'COD', 0, 12, 22, 1],
    ['NOR', 'ISL', '27', 'HER', 1, 5, 0, 0],
    ['SWE', 'ISL', '27', 'COD', 0, 100, 0, 0],
  ]
  assert.deepEqual(sample.map(routing), ['local', 'visitors', 'abroad', undefined])
  const toy = { ...book, counts: { 2024: [], 2025: sample } }
  const result = splitLandings({ book: toy, view: params('') })
  assert.deepEqual(result.matrix, { local: 35, visitors: 35, abroad: 6, ports: 70, fleet: 41 })
  assert.equal(result.total.all, 70)
  assert.equal(purpose(sample).all, 176)
})

test('links filter one dimension and reject invalid, unrelated or empty combinations', () => {
  assert.deepEqual(params('by=toString&landing=__proto__&catchyear=2027&focus=area.BAD'), params(''))
  const q = 'landing=abroad&by=place&focus=species.KRI'
  assert.deepEqual(params(q), {
    route: 'abroad',
    group: 'place',
    year: 2025,
    plants: false,
    focus: { field: 'species', key: 'KRI' },
  })
  assert.equal(params('landing=visitors&focus=flag.NOR').focus, undefined)
  assert.equal(params('landing=visitors&catchtype=seaweed').route, 'ports')
  const krill = section(q)
  assert.deepEqual(krill.rows, [
    { key: 'URY', unknown: 0, food: 310500000, meal: 348504585000, other: 0, all: 348815085000 },
  ])
  assert.equal(krill.mismatch, 0)
  assert.equal(section('landing=ports&focus=species.KRI').mismatch, 10404190)
})

test('no household, financial, buyer or vessel identifiers enter aggregate rows', () => {
  assert.deepEqual(Object.keys(book).sort(), ['counties', 'counts', 'krill', 'seaweed', 'sources'])
  assert.equal(book.seaweed.length, 8)
  for (const year of years) {
    const rows = book.counts[year]
    assert.equal(new Set(rows.map((r) => r.slice(0, 4).join(','))).size, rows.length)
    for (const r of rows) {
      assert.equal(r.length, 8)
      assert.ok(
        ocean.names[r[0]] && (ocean.names[r[1]] || book.counties[r[1]]) && ocean.areas[r[2]] && ocean.species[r[3]],
      )
      assert.ok(routing(r))
      for (const g of r.slice(4)) assert.ok(Number.isSafeInteger(g) && Number(g) >= 0)
    }
    assert.equal(purpose(rows).all, year === 2024 ? 2706620235470 : 2417713175030)
  }
})

test('all flag and port comparisons are exact in grams including the unassigned county', () => {
  const stats = section('by=place')
  assert.deepEqual(stats.matrix, {
    local: 1411111089290,
    visitors: 341165427980,
    abroad: 502529374740,
    ports: 1752276517270,
    fleet: 1913640464030,
  })
  assert.equal(stats.rows.find((r) => r.key === 'NO-unknown')?.all, 22434072000)
  assert.equal(stats.total.meal, 496347191520)
  assert.equal(stats.total.unknown, 13825920)
  assert.equal(section('catchtype=seaweed').total.all, 162907283020)
  for (const year of years) {
    for (const route of Object.keys(routeLabels) as Route[]) {
      for (const group of Object.keys(groupLabels) as Group[]) {
        const { matrix, total, rows } = splitLandings({ book, view: { route, group, year, plants: false } })
        assert.equal(matrix.fleet, matrix.local + matrix.abroad)
        assert.equal(matrix.ports, matrix.local + matrix.visitors)
        assert.equal(total.all, matrix[route])
        assert.equal(
          rows.reduce((s, r) => s + r.all, 0),
          total.all,
        )
        assert.equal(total.all, total.food + total.meal + total.other + total.unknown)
      }
    }
  }
})

test('2024 krill differences stay visible across FAO and the Norwegian register', () => {
  const profile = (JSON.parse(gunzipSync(raw('ocean-details.json.gz')).toString()) as Record<string, SeaProfile>).NOR
  const registry = section('landing=fleet&catchyear=2024')
  const krill = registry.rows.find((r) => r.key === 'KRI')!
  assert.equal(krill.all, 319292116000)
  assert.equal(book.krill, profile.modes.catch?.sKRI.at(-1))
  const diff = registry.total.all / 1e6 - ocean.countries.NOR.catch!
  assert.ok(Math.abs(diff - 34634.44338) < 1e-6)
  assert.ok(Math.abs(krill.all / 1e6 - book.krill - 34228.192) < 1e-6)
})

test('seawater feed uses two independent species series, with the workbook discrepancy recorded', () => {
  const data = JSON.parse(raw('feed.json').toString()) as typeof import('../src/data/atlas/resources/feed.json')
  assert.equal(data.areas.length, 14)
  assert.equal(data.series.salmon[0], 729885596)
  assert.equal(data.series.trout[0], 81094826)
  assert.equal(data.series.salmon.at(-1), 2139498826)
  assert.equal(data.series.trout.at(-1), 148805838)
  for (const name of ['salmon', 'trout'] as const) {
    assert.equal(data.series[name].length, 21)
    assert.equal(
      data.areas.reduce((s, row) => s + row[name], 0),
      data.series[name].at(-1),
    )
  }
  assert.equal(data.gap, 35257)
  assert.equal(2139499 + 148806 - data.combined, data.gap)
})

test('the grower survey reports its own feed ratio and costs independently', () => {
  const data = JSON.parse(
    raw('salmon-costs.json').toString(),
  ) as typeof import('../src/data/atlas/resources/salmon-costs.json')
  assert.deepEqual(data.survey.factor, [1.32, 1.3, 1.31])
  assert.deepEqual(data.survey.unit, [19.56, 19.73, 19.33])
  assert.equal(data.annual.Feed[2], 25.23)
  assert.notEqual(data.annual.Feed[2], data.survey.factor[2] * data.survey.unit[2])
})
