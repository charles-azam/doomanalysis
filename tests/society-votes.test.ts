import { test } from 'node:test'
import assert from 'node:assert/strict'
import { book } from '../src/data/atlas/society/books.ts'
import {
  voteOptions,
  voteView,
  ballotKeys,
  voteYears,
  voteTable,
  voteSexes,
  type VoteBook,
  type VoteSex,
} from '../src/model/society/votes.ts'
import type { RegionalBook } from '../src/model/society/regions.ts'
import { GET, getStaticPaths } from '../src/pages/atlas/society/elections/[ballot].json.ts'

const raw = book<VoteBook>({ name: 'sweden-votes' })
const shapes = book<RegionalBook>({ name: 'regions' }).SWE

function read(params = '') {
  const query = new URLSearchParams(params)
  const options = voteOptions({ query })
  return voteView({ options, query, data: raw[options.ballot], shapes })
}

test('Invalid and ineligible queries cannot create comparisons or borrow a different body’s candidates', () => {
  const value = read(
    'voteGroup=foreign&voteBody=__proto__&voteArea=constructor&voteMeasure=none&voteSex=X&voteYear=2026',
  )
  assert.equal(value.ballot, 'parliament')
  assert.equal(value.group, 'abroad')
  assert.equal(value.active, '00')
  assert.equal(value.sex, 'T')
  assert.equal(value.year, '2022')
  assert.equal(value.groups.length, 6)
  assert.equal(read('voteYear=2018&voteMap=change').measure, 'turnout')
  assert.equal(read('voteBody=region&voteArea=09').active, '00')
  assert.equal(read('voteBody=region&voteArea=0980').active, '00')
  assert.equal(read('voteBody=parliament&voteArea=0180').focus.office, false)
  assert.equal(read('voteBody=municipality&voteArea=01').focus.office, false)
  assert.equal(read('voteBody=region&voteArea=0180').focus.office, false)
})

test('Swedish registered electors, final results and December addresses remain distinct', () => {
  const { country, data, series, supplement, parties } = read()
  assert.equal(country.eligible.count, 1_206_766)
  assert.equal(country.eligible.total, 7_593_353)
  assert.equal(country.turnout, 67)
  assert.equal(country.change, -7)
  assert.equal(country.nominated.count, 729)
  assert.equal(country.nominated.total, 6_157)
  assert.equal(country.elected.count, 28)
  assert.equal(country.elected.total, 349)
  assert.equal(country.elected.pct, 2_800 / 349)
  assert.deepEqual(data.official['2022'], [7_775_390, 84.2])
  assert.deepEqual(data.official['2026'], [8_051_355, 84.9])
  assert.equal(data.periods['2022'].T.areas['00'].turnout[0][1], 85)
  assert.equal(supplement[0].here, 85.7)
  assert.equal(supplement[2].here, 79.6)
  assert.equal(supplement[8].here, 68.3)
  assert.equal(supplement[9].here, 59.7)
  assert.equal(series.length, 9)
  assert.equal(series.at(-1)?.year, '1991')
  assert.equal(series.at(-1)?.elected.count, 7)
  assert.equal(parties.find((r) => r.code === 'M')?.elected.count, null)
  assert.equal(parties.find((r) => r.code === 'M')?.elected.pct, undefined)
  assert.equal(read('voteYear=2018').parties.find((r) => r.code === 'SD')?.elected.pct, 0)
  assert.equal(read('voteSex=F').country.eligible.count, 633_871)
  assert.equal(read('voteSex=F').country.eligible.total, 3_827_414)
})

test('Local citizenship eligibility is separate from birthplace and year-end residence', () => {
  const citizen = read('voteBody=municipality&voteGroup=foreign&voteArea=0180')
  assert.equal(citizen.country.eligible.count, 603_131)
  assert.equal(citizen.country.eligible.total, 8_196_484)
  assert.equal(citizen.country.turnout, 30)
  assert.equal(citizen.hasOffice, false)
  assert.equal(citizen.country.elected.count, undefined)
  assert.equal(citizen.focus.eligible.count, 75_957)
  const local = read('voteBody=municipality&voteArea=0180&voteMap=share')
  assert.equal(local.country.eligible.count, 1_793_595)
  assert.equal(local.country.turnout, 54)
  assert.equal(local.country.nominated.count, 5361)
  assert.equal(local.country.elected.count, 1043)
  assert.equal(local.country.elected.total, 12597)
  assert.equal(local.focus.name, 'Stockholm')
  assert.equal(local.focus.eligible.count, 220_023)
  assert.equal(local.focus.turnout, 55)
  assert.equal(local.focus.nominated.count, 137)
  assert.equal(local.focus.nominated.total, 871)
  assert.equal(local.focus.elected.count, 16)
  assert.equal(local.focus.elected.total, 101)
  assert.equal(local.county, '01')
  assert.equal(local.mapFocus.area.name, 'Stockholms län')
  assert.equal(local.mapFocus.value, local.counties.find((r) => r.code === '01')!.eligible.pct)
  assert.equal(local.officeUrl, voteTable(5598))
  assert.equal(local.decemberUrl, voteTable(5211))
  assert.equal(local.supplement[5].here, 55.5)
  assert.ok(local.municipalities.every((r) => r.code.startsWith('01')))
  const region = read('voteBody=region&voteArea=01')
  assert.equal(region.focus.elected.count, 30)
  assert.equal(region.focus.nominated.count, 323)
  assert.equal(region.country.elected.count, 165)
  assert.equal(region.country.elected.total, 1720)
  assert.equal(region.officeUrl, voteTable(2153))
  assert.equal(region.decemberUrl, voteTable(4268))
  assert.equal(read('voteBody=region&voteYear=2018').country.nominated.count, 1384)
})

test('Every SCB county matches the JRC name and all group changes require a pair of published rates', () => {
  for (const body of ballotKeys) {
    const view = read('voteBody=' + body)
    assert.equal(view.municipalities.length, body === 'region' ? 289 : 290)
    assert.equal(view.rows.length, 21)
    for (const row of view.rows) {
      assert.equal(row.area.name, view.data.names[row.area.id])
      assert.ok(row.area.d)
    }
    assert.equal(view.counties.find((r) => r.code === '09')?.turnout === null, body === 'region')
    assert.ok(view.counties.find((r) => r.code === '20')?.turnout)
    assert.deepEqual(
      view.municipalities
        .filter((r) => r.change == null)
        .map((r) => r.code)
        .sort(),
      ['0481', '0665', '1276'],
    )
    for (const year of voteYears)
      for (const sex of Object.keys(voteSexes) as VoteSex[]) {
        const current = raw[body].periods[year][sex]
        assert.equal(Object.keys(current.areas).length, 312)
        assert.equal(Object.keys(current.parties).length, 9)
        for (const area of Object.values(current.areas)) {
          for (const [count, rate] of area.turnout) {
            assert.ok(count == null || (Number.isSafeInteger(count) && count >= 0))
            assert.ok(rate == null || (rate >= 0 && rate <= 100))
          }
          for (const value of area.december) assert.ok(value == null || (value >= 0 && value <= 100))
        }
        for (const [code, nuts] of Object.entries(view.data.nuts))
          assert.ok(shapes.areas.some((a) => a.id === nuts && a.name === view.data.names[code]))
        for (const choice of view.groups) {
          const sample = read('voteBody=' + body + '&voteYear=' + year + '&voteSex=' + sex + '&voteGroup=' + choice)
          const sum = sample.counties.reduce((sum, r) => sum + (r.eligible.count ?? 0), 0)
          assert.equal(sum, sample.country.eligible.count)
          for (const row of [...sample.counties, ...sample.municipalities]) {
            for (const part of [row.eligible, row.nominated, row.elected]) {
              if (part.pct != null) assert.ok(part.pct >= 0 && part.pct <= 100)
              if (part.count == null || !part.total) assert.equal(part.pct, undefined)
            }
            if (row.previous == null || row.recent == null) assert.equal(row.change, undefined)
            else assert.equal(row.change, row.recent - row.previous)
          }
        }
      }
  }
})

test('Swedish election data ships one electoral level per request', async () => {
  assert.deepEqual(
    getStaticPaths().map((r) => r.params.ballot),
    ballotKeys,
  )
  for (const ballot of ballotKeys) {
    const response = GET({ params: { ballot } })
    assert.equal(response.status, 200)
    const json = await response.text()
    assert.ok(json.length < 650000)
    assert.deepEqual(JSON.parse(json), raw[ballot])
  }
})
