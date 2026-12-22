import test from 'node:test'
import assert from 'node:assert/strict'
import { book } from '../src/data/atlas/society/books.ts'
import { divisions, localCountries } from '../src/data/atlas/society/local.ts'
import {
  localLabel,
  localScale,
  localScope,
  localValue,
  localView,
  type LocalBook,
  type LocalSheet,
} from '../src/model/society/local.ts'
import type { RegionalBook } from '../src/model/society/regions.ts'
import { GET, getStaticPaths } from '../src/pages/atlas/society/local/[division].json.ts'

test('A protected small area, an observed zero and a missing denominator all retain their meanings', () => {
  const sheet: LocalSheet = {
    labels: ['People', 'Response'],
    strata: ['All', 'Age 3+'],
    rows: {
      total: [
        [10, 4],
        [8, 4],
      ],
      A: [
        [8, null],
        [8, 4],
      ],
      B: [
        [2, 0],
        [0, 0],
      ],
    },
  }
  const value = (area: string, base: number) => localValue({ sheet, area, base, group: 1, count: false }).value
  assert.equal(value('A', 0), undefined)
  assert.equal(value('A', 1), 50)
  assert.equal(value('B', 0), 0)
  assert.equal(value('B', 1), undefined)
  assert.equal(value('missing', 0), undefined)
  assert.equal(localValue({ sheet, area: 'A', base: 1, group: 1, count: true }).value, 4)
  const scale = localScale({ sheet, group: 1, households: false, count: false })
  assert(scale.position(50) > scale.position(0))
  assert.equal(localLabel({ label: 'Multi-person household: A and B (household may include other people)' }), 'A and B')
})

const regions = book<RegionalBook>({ name: 'regions' })
const sheets = Object.fromEntries(
  getStaticPaths().map(({ params }) => [params.division, book<LocalBook>({ name: 'communities-' + params.division })]),
)
const view = (id: string, search: string) => {
  const query = new URLSearchParams(search)
  const { scope, district } = localScope({ id, query })
  return localView({ scope, district, query, book: sheets[scope], regions: regions[id] })
}

test('Independent regional downloads match the age map geography once per country, with all columns present', async () => {
  assert.equal(GET({ params: { division: 'constructor' } }).status, 404)
  assert.deepEqual(Object.keys(sheets).sort(), Object.keys(divisions).sort())
  for (const [id, scopes] of Object.entries(localCountries)) {
    const areas = new Set<string>()
    for (const scope of scopes) {
      const config = divisions[scope]
      const data = sheets[scope]
      const file = GET({ params: { division: scope } })
      assert.equal(file.status, 200)
      assert.deepEqual(await file.json(), data)
      assert.deepEqual(Object.keys(data).sort(), Object.keys(config.topics).sort())
      const keys = Object.keys(Object.values(data)[0].rows).filter((k) => k !== 'total')
      assert.equal(keys.length, config.count)
      for (const k of keys) {
        assert(!areas.has(k), k)
        areas.add(k)
      }
      for (const [topic, sheet] of Object.entries(data)) {
        const measure = config.topics[topic]
        assert.match(measure.url, /^https:\/\//)
        assert.ok(sheet.labels[measure.main] && measure.main > 0, scope + topic)
        assert.deepEqual(Object.keys(sheet.rows).sort(), [...keys, 'total'].sort())
        if (sheet.quality) assert.deepEqual(Object.keys(sheet.quality).sort(), Object.keys(sheet.rows).sort())
        for (const series of Object.values(sheet.rows)) {
          assert.equal(series.length, sheet.strata.length)
          for (const row of series) {
            assert.equal(row.length, sheet.labels.length)
            const total = row[0]
            assert.ok(total != null && total >= 0)
            assert(row.every((n) => n == null || (Number.isInteger(n) && n >= 0 && n <= total)))
          }
        }
        const dataView = view(id, 'division=' + scope + '&localTopic=' + topic)
        assert.equal(dataView.rows.length, config.count)
        assert.equal(dataView.selected.i, measure.main)
        assert.equal(dataView.topic, topic)
        assert.ok(dataView.scale.ticks.every(({ at }) => at <= 1 && at >= 0))
      }
    }
    assert.deepEqual([...areas].sort(), regions[id].areas.map((a) => a.id).sort())
  }
})

test('ONS household shares can use all households or households of two or more at the same geography', () => {
  const selected = 'district=E09000030&localTopic=faithHouse'
  const all = view('GBR', selected)
  const multi = view('GBR', selected + '&localBase=1&localGroup=1')
  assert.equal(all.scope, 'ew')
  assert.equal(all.national.total, 24783199)
  assert.equal(all.place.total, 120539)
  assert.equal(all.place.n, 2789)
  assert.equal(multi.place.total, 120539 - 38531)
  assert.equal(multi.national.total, 24783199 - 7481788)
  assert.equal(multi.place.value, (2789 * 100) / 82008)
  assert.equal(multi.national.n, 284984)
  assert(!multi.groups.some(({ i }) => i === 1))
  assert.deepEqual(multi.scale.ticks, all.scale.ticks)
  assert.equal(view('GBR', selected + '&localUnit=count').place.value, 2789)
  assert.equal(sheets.ew.religion.rows.total[0][0], 59597540)
  assert.equal(sheets.ew.ethnicity.rows.total[0][0], 59597542)
  assert.equal(sheets.ew.language.labels.length, 106)
  assert.equal(view('GBR', 'division=ew&localTopic=unknown&localBase=zzz&district=no&localGroup=-1').topic, 'religion')
})

test('Belfast retains two distinct official questions about current religion and religious background', () => {
  const now = view('GBR', 'district=N09000003')
  const background = view('GBR', 'area=GBR.N09000003&localTopic=upbringing')
  assert.equal(now.scope, 'ni')
  assert.equal(now.place.area.name, 'Belfast')
  assert.equal(now.place.total, 345418)
  assert.equal(now.place.n, 150129)
  assert.equal(background.place.n, 168271)
  assert.equal(background.national.total, 1903172)
  assert.equal(now.national.total, 1903178)
})

test('National Records of Scotland counts are approximate sums with small cell suppression', () => {
  const result = view('GBR', 'district=S12000049')
  assert.equal(result.scope, 'sc')
  assert.equal(result.config.date, 2022)
  assert.equal(result.national.total, 5439600)
  assert.equal(result.place.total, 620700)
  assert.equal(result.place.n, 268300)
  let hidden = 0
  for (const sheet of Object.values(sheets.sc)) {
    for (const series of Object.values(sheet.rows)) {
      for (const n of series.flat()) {
        if (n === null) hidden++
        else assert(n >= 500 && n % 100 === 0)
      }
    }
  }
  assert(hidden > 0)
})

test('Canadian age cuts, sample coverage, home language and multiple-response ancestry have distinct bases', () => {
  const toronto = 'district=3520&division=ni'
  const data = view('CAN', toronto + '&localBase=3&localGroup=20')
  assert.equal(data.scope, 'can')
  assert.equal(data.selected.label, 'Muslim')
  assert.equal(data.place.total, 1243415)
  assert.equal(data.place.n, 120050)
  assert.deepEqual(data.sheet.quality?.['3520'], [4.7, false])
  assert.equal(data.value('3520', 24).n, 438430)
  assert.equal(view('CAN', toronto).national.total, 36328475)
  const home = view('CAN', toronto + '&localTopic=language')
  assert.equal(home.national.total, 36620955)
  assert.equal(home.place.total, 2772625)
  const origin = view('CAN', toronto + '&localTopic=origin&localBase=1')
  assert.equal(origin.groups.length, 529)
  assert.equal(origin.place.total, 1934120)
  assert.equal(Object.values(origin.sheet.quality ?? {}).filter(([, flag]) => flag).length, 34)
})
