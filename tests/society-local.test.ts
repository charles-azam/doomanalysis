import test from 'node:test'
import assert from 'node:assert/strict'
import { book } from '../src/data/atlas/society/books.ts'
import { divisions, localCountries } from '../src/data/atlas/society/local.ts'
import { localGeography, localAgeLink } from '../src/data/atlas/society/us-local.ts'
import {
  localLabel,
  divisionQuery,
  localScale,
  localScope,
  localValue,
  localView,
  type LocalBook,
  type LocalBoundaries,
  type LocalSheet,
} from '../src/model/society/local.ts'
import type { RegionalBook } from '../src/model/society/regions.ts'
import { GET, getStaticPaths } from '../src/pages/atlas/society/local/[division].json.ts'
import {
  GET as getBoundaries,
  getStaticPaths as historicalPaths,
} from '../src/pages/atlas/society/historic/[division].json.ts'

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
const acs = book<Record<string, LocalBook>>({ name: 'communities-acs' })
const india = book<Record<string, LocalBook>>({ name: 'communities-india' })
const historic = book<Record<string, LocalBoundaries>>({ name: 'historic-india' })
const sheets = Object.fromEntries(
  getStaticPaths().map(({ params }) => [
    params.division,
    acs[params.division] ?? india[params.division] ?? book<LocalBook>({ name: 'communities-' + params.division }),
  ]),
)
const view = (id: string, search: string) => {
  const query = new URLSearchParams(search)
  const { scope, district } = localScope({ id, query })
  return localView({
    scope,
    district,
    query,
    book: sheets[scope],
    regions: historic[scope] ?? regions[localGeography({ id, scope })],
  })
}

test('Regional downloads match their source geography once per country, with all columns present', async () => {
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
            if (total == null) {
              assert.ok(sheet.precision)
              assert(row.every((n) => n == null))
              continue
            }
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
    const profiles = [...new Set(scopes.map((scope) => (historic[scope] ? scope : localGeography({ scope, id }))))]
    assert.deepEqual(
      [...areas].sort(),
      profiles.flatMap((profile) => (historic[profile] ?? regions[profile]).areas.map((a) => a.id)).sort(),
    )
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

test('Swiss surveys retain dates, reported relative count intervals and the FSO caution and disclosure marks', () => {
  const search = 'district=CH013'
  const result = view('CHE', search)
  assert.equal(result.place.area.name, 'Genève')
  assert.equal(result.year, 2024)
  assert.equal(result.place.total, 405611)
  assert.equal(result.place.n, 197932)
  assert.equal(result.place.margin, 1.4)
  assert.equal(result.national.total, 7507509)
  const earlier = view('CHE', search + '&localYear=2010')
  assert.equal(earlier.year, 2010)
  assert.equal(earlier.place.n, 126462)
  assert.deepEqual(result.scale.ticks, earlier.scale.ticks)
  const romansh = view('CHE', search + '&localTopic=language&localGroup=4')
  assert.equal(romansh.place.n, 231)
  assert.equal(romansh.place.margin, 55.9)
  assert.equal(romansh.place.caution, true)
  const grouped = view('CHE', search + '&localTopic=main&localBase=3&localGroup=4')
  assert.equal(grouped.place.total, 54008)
  assert.equal(grouped.place.n, undefined)
  assert.equal(grouped.place.margin, undefined)
  for (const sheet of Object.values(sheets.che)) {
    assert(sheet.precision?.relative)
    for (const [code, series] of Object.entries(sheet.rows)) {
      for (const [i, row] of series.entries()) {
        const margins: (number | null)[] = sheet.precision.margins[code][i]
        const flags = sheet.precision.caution[code][i]
        assert.equal(margins.length, row.length)
        for (const [k, n] of row.entries()) {
          if (n == null || (sheet.annual && k === 0)) assert.equal(margins[k], null)
          else assert(margins[k] != null && margins[k] >= 0)
          if (flags.includes(k)) assert(n != null)
        }
      }
    }
  }
})

test('Swiss population, employment and education bases use their own national and cantonal estimates', () => {
  const work = view('CHE', 'district=CH013&localTopic=work')
  assert.equal(work.selected.label, 'English')
  assert.equal(work.place.n, 69568)
  assert.equal(work.place.total, 216159)
  assert.equal(work.national.total, 4583666)
  assert.equal(work.national.n, 1083887)
  const study = view('CHE', 'district=CH013&localTopic=study')
  assert.equal(study.place.n, 14313)
  assert.equal(study.place.total, 52996)
  assert.equal(study.national.total, 787029)
  assert.equal(study.national.n, 203013)
  assert.equal(view('CHE', 'district=CH013&localTopic=home').place.total, 405611)
  assert.equal(view('CHE', 'district=CH013&localTopic=multiple').place.n, 77864)
  for (const [area, rows] of Object.entries(sheets.che.religion.rows)) {
    assert.equal(rows.length, 15)
    assert.deepEqual(
      rows.map((row) => row[0]),
      sheets.che.language.rows[area].map((row) => row[0]),
    )
    assert.deepEqual(rows[0].slice(4), sheets.che.affiliation.rows[area][0].slice(5))
    assert.deepEqual(sheets.che.language.rows[area][0].slice(0, 6), sheets.che.main.rows[area][0].slice(0, 6))
  }
})

test('IBGE full census, sample religion and the two Indigenous identification questions retain distinct bases', () => {
  const sheetsBR = sheets.bra
  assert.deepEqual(sheetsBR.colour.rows.total[0], [203080756, 88252121, 20656458, 850130, 92083286, 1227642, 11119])
  assert.deepEqual(sheetsBR.indigenous.rows.total[0], [203080756, 1694836, 1227642, 467194])
  for (const [area, series] of Object.entries(sheetsBR.colour.rows)) {
    for (const row of series)
      assert.equal(
        row[0],
        row.slice(1).reduce<number>((a, n) => a + (n ?? 0), 0),
      )
    const [pop, all, direct, extra] = sheetsBR.indigenous.rows[area][0]
    assert.equal(pop, series[0][0])
    assert.equal(direct, series[0][5])
    assert.equal(all, direct! + extra!)
    assert.equal(all, sheetsBR.declarations.rows[area][0][0])
  }
  const sample = view('BRA', 'district=BRA_03')
  assert.equal(sample.place.area.name, 'Amazonas')
  assert.equal(sample.place.total, 3220961)
  assert.equal(sample.place.n, 1267989)
  assert.equal(sample.national.total, 176600150)
  assert.equal(sample.measure.estimate, true)
  const indigenous = view('BRA', 'district=BRA_03&localTopic=indigFaith')
  assert.equal(indigenous.national.total, 1369917)
  assert.equal(indigenous.place.total, 379008)
  assert.equal(indigenous.place.n, 157776)
  assert.equal(view('BRA', 'district=BRA_03&localTopic=indigenous').place.n, 490935)
  assert.equal(view('BRA', 'localBase=3').national.total, 13667117)
})

test('All numbered IBGE subgroups reconcile to declared mentions, with up to two groups and three languages', () => {
  const table = sheets.bra
  for (const topic of ['peoples', 'languages']) {
    const sheet = table[topic]
    const corresponding = topic === 'languages' ? table.spoken : table.declarations
    const keys = sheet.labels.map((l) => l.split(' ')[0])
    const leaves = keys.map((k, i) => i > 0 && !keys.some((other) => other !== k && other.startsWith(k)))
    assert.equal(leaves.filter(Boolean).length, topic === 'languages' ? 310 : 396)
    for (const [area, series] of Object.entries(sheet.rows)) {
      for (const [j, row] of series.entries()) {
        const base = corresponding.rows[area][j] as number[]
        assert.equal(row[0], base[0])
        const mentions =
          topic === 'languages' ? base[1] + base[2] * 2 + base[3] * 3 + base[4] + base[5] + base[6] : base[0] + base[2]
        assert.equal(
          row.reduce<number>((s, n, i) => s + (leaves[i] ? n! : 0), 0),
          mentions,
        )
      }
    }
  }
  const people = view('BRA', 'district=BRA_03&localTopic=peoples')
  const languages = view('BRA', 'district=BRA_03&localTopic=languages')
  assert.equal(people.selected.label, '277. Tikúna')
  assert.equal(languages.selected.label, '4.1.9. Tikúna')
  assert.equal(people.national.n, 74061)
  assert.equal(people.national.total, 1694836)
  assert.equal(languages.national.n, 51978)
  assert.equal(languages.national.total, 1626851)
  assert.equal(languages.place.n, 51830)
  assert.equal(view('BRA', 'district=BRA_03&localTopic=languages&localBase=1').place.n, 45559)
})

test('US maps switch from state to county geography with the corresponding higher-level ACS estimate', () => {
  const state = view('USA', 'district=06')
  assert.equal(state.scope, 'usa')
  assert.equal(state.national.total, 316142548)
  assert.equal(state.national.n, 42869908)
  assert.equal(state.place.total, 37121454)
  assert.equal(state.place.n, 10513931)
  assert.equal(state.place.margin, 38294)
  const county = view('USA', 'district=06037')
  assert.equal(county.scope, 'us06')
  assert.equal(county.place.area.name, 'Los Angeles County')
  assert.equal(county.place.total, 9307645)
  assert.equal(county.place.n, 3498863)
  assert.equal(county.place.margin, 12878)
  assert.equal(county.national.n, state.place.n)
  assert.equal(county.config.reference, 'California')
  assert.equal(divisionQuery({ division: 'usa', view: county, book: acs.us06 }).district, '06')
  const index = acs.usa.detail.labels.findIndex((v) => v.startsWith('Chinese'))
  const detailed = view('USA', 'district=06&localTopic=detail&localGroup=' + index)
  const transfer = divisionQuery({ division: 'us06', view: detailed, book: acs.usa })
  assert.equal(transfer.localTopic, 'language')
  assert.equal(acs.us06.language.labels[transfer.localGroup!], detailed.selected.label)
  const hindi = acs.usa.detail.labels.indexOf('Hindi')
  const unique = view('USA', 'district=06&localTopic=detail&localGroup=' + hindi)
  assert.equal(divisionQuery({ division: 'us06', view: unique, book: acs.usa }).localGroup, null)
  assert.equal(
    localAgeLink({ scope: 'us06', id: 'USA', district: '06037' }),
    '/societies/?country=USA&state=06&area=US06.06037#regions',
  )
  assert.equal(localAgeLink({ scope: 'usa', id: 'USA', district: '06' }), '/societies/?country=USA&area=USA.06#regions')
  const ability = view('USA', 'district=06037&localTopic=english')
  assert.equal(ability.place.total, county.place.n)
  assert.equal(ability.place.n, 1458491)
  assert.equal(ability.value('06037', 1).n, 2040372)
  assert.equal(view('USA', 'district=06&localTopic=detail').groups.length, 43)
  const race = view('USA', 'district=06037&localTopic=origin')
  assert.equal(race.place.total, 9808667)
  assert.equal(race.place.n, 4752274)
  assert.equal(race.place.margin, undefined)
  const puerto = view('PRI', 'district=72001')
  assert.equal(puerto.rows.length, 78)
  assert.equal(puerto.national.n, 2986236)
  assert.equal(puerto.national.total, 3132790)
})

test('All county and state ACS bases and published margins keep controlled and imprecise estimates separate', () => {
  assert.equal(Object.keys(acs).length, 52)
  let counties = 0,
    controlled = 0,
    wide = 0
  for (const [scope, data] of Object.entries(acs)) {
    if (scope.startsWith('us') && scope !== 'usa') {
      const state = scope.slice(2)
      counties += Object.keys(data.language.rows).length - 1
      for (const [key, sheet] of Object.entries(data)) {
        assert.deepEqual(sheet.rows.total, acs.usa[key].rows[state])
        assert.deepEqual(sheet.precision?.margins.total, acs.usa[key].precision?.margins[state])
      }
    }
    for (const [area, series] of Object.entries(data.language.rows)) {
      const [total, english, ...others] = series[0] as number[]
      assert.equal(
        total,
        others.reduce((sum, n) => sum + n, english),
      )
      for (const [i, row] of data.english.rows[area].entries()) {
        assert.equal(row[0], others[i])
        assert.equal(row[0], row[1]! + row[2]!)
      }
      const race = data.origin.rows[area][0] as number[]
      assert.equal(race[0], race[1] + race[9])
      assert.equal(
        race[1],
        race.slice(2, 9).reduce((a, b) => a + b, 0),
      )
      assert.equal(
        race[9],
        race.slice(10).reduce((a, b) => a + b, 0),
      )
    }
    for (const sheet of Object.values(data)) {
      const precision = sheet.precision
      assert(precision && !precision.relative)
      for (const [area, series] of Object.entries(sheet.rows)) {
        for (const [i, row] of series.entries()) {
          const margins: (number | null)[] = precision.margins[area][i]
          const flags = precision.caution[area][i]
          assert.equal(margins.length, row.length)
          row.forEach((v, k) => {
            assert(v != null && v >= 0)
            const m = margins[k]
            if (m == null) controlled++
            else if (m >= v) wide++
            assert.equal(flags.includes(k), m != null && m >= v)
          })
        }
      }
    }
  }
  assert.equal(counties, 3143)
  assert(controlled > 1000 && wide > 1000)
})

test('India keeps its 2011 district boundaries and state reference when selecting a district', async () => {
  const language = view('IND', 'localTopic=language&district=001&localGroup=8')
  assert.equal(language.year, 2011)
  assert.equal(language.scope, 'in01')
  assert.equal(language.config.heading, 'Jammu and Kashmir')
  assert.equal(language.national.total, 12541302)
  assert.equal(language.place.area.name, 'Kupwara')
  assert.equal(language.place.total, 870354)
  assert.equal(language.selected.label, 'Kashmiri')
  assert.equal(language.place.n, 619592)
  assert.equal(language.groups.length, 122)
  assert.deepEqual(divisionQuery({ division: 'ind', view: language, book: india.in01 }), {
    division: 'ind',
    district: '01',
    localTopic: 'language',
    localGroup: 8,
    localBase: 0,
  })
  assert.equal(view('IND', 'district=640').scope, 'in35')
  assert.equal(view('IND', 'district=641').scope, 'ind')
  assert.equal(view('IND', 'area=IND.001').scope, 'ind')
  assert.equal(view('IND', 'localTopic=language&district=01').national.n, 528347193)
  const religion = view('IND', 'localTopic=religion&district=001&localGroup=2&localBase=8')
  assert.equal(religion.sheet.strata[religion.base], 'Urban · Females')
  assert.equal(religion.place.n, 42095)
  assert.equal(religion.place.total, 42577)
  const empty = view('IND', 'district=025&localBase=6')
  assert.equal(empty.place.total, 0)
  assert.equal(empty.place.n, 0)
  assert.equal(empty.place.value, undefined)
  assert.equal(getBoundaries({ params: { division: 'constructor' } }).status, 404)
  assert.equal(getBoundaries({ params: { division: 'IND' } }).status, 404)
  assert.equal(historicalPaths().length, 36)
  const seen = new Set<string>()
  for (const { params } of historicalPaths()) {
    const file = getBoundaries({ params })
    const boundaries = historic[params.division]
    assert.equal(file.status, 200)
    assert.deepEqual(await file.json(), boundaries)
    for (const area of boundaries.areas) {
      assert.ok(area.name && area.d && area.point)
      assert(!seen.has(area.id))
      seen.add(area.id)
      assert.equal(localScope({ id: 'IND', query: new URLSearchParams({ district: area.id }) }).scope, params.division)
    }
  }
  assert.equal(seen.size, 675)
})

test('All 640 Indian districts reconcile to the 35 state and territory tables across sex and rural/urban bases', () => {
  assert.deepEqual(
    india.ind.religion.rows.total[0],
    [1210854977, 966257353, 172245158, 27819588, 20833116, 8442972, 4451753, 7937734, 2867303],
  )
  for (const [scope, data] of Object.entries(india)) {
    const areas = Object.keys(data.language.rows).filter((k) => k !== 'total')
    for (const [topic, sheet] of Object.entries(data)) {
      if (scope !== 'ind') assert.deepEqual(sheet.rows.total, india.ind[topic].rows[scope.slice(2)])
      for (const [base, totals] of sheet.rows.total.entries()) {
        const sums: number[] = Array(totals.length).fill(0)
        for (const area of areas) {
          const values = sheet.rows[area][base] as number[]
          assert.equal(values[0], data.religion.rows[area][base][0])
          assert.equal(
            values[0],
            values.slice(1).reduce((a, b) => a + b, 0),
          )
          for (const [group, count] of values.entries()) sums[group] += count
        }
        assert.deepEqual(sums, totals)
      }
    }
  }
})
