import { test } from 'node:test'
import assert from 'node:assert/strict'
import { returns } from '../src/data/atlas/relations/national.ts'
import {
  asReturn,
  eligible,
  electionYear,
  expertKeys,
  indexScale,
  indicators,
  percent,
  periods,
  politicalScale,
  returnsKeys,
  series,
  surveyKeys,
  target,
  yearFor,
  type Election,
  type Elections,
  type Survey,
  type ExpertKey,
} from '../src/model/relations/politics.ts'
import { GET as getReturns } from '../src/pages/atlas/relations/parline.json.ts'
import { GET as getTrust } from '../src/pages/atlas/relations/trust.json.ts'
import { GET as getExpert, getStaticPaths as metrics } from '../src/pages/atlas/relations/expert/[id].json.ts'
import { GET as getProfile, getStaticPaths as profiles } from '../src/pages/atlas/relations/governments/[id].json.ts'

const archived: Elections = await getReturns().json()
const trust: Survey = await getTrust().json()
const partitions = metrics()
const institutions = profiles()

test('Latest completed renewal retains missing fields, real zeroes and multi-year final rounds', () => {
  const first: Election = { key: 'XX-LC01-E20190120', start: '2019-01-20', parties: [], registered: 100, voters: 80 }
  const last: Election = {
    key: 'XX-LC01-E20221205',
    start: '2022-12-05',
    end: '2023-02-20',
    parties: [],
    women: 0,
    members: 10,
  }
  const list = [first, last]
  assert.equal(eligible({ list, year: 2022 }), first)
  assert.equal(eligible({ list, year: 2023 }), last)
  assert.equal(eligible({ list, year: 2027 }), last)
  assert.equal(eligible({ list, year: 2028 }), undefined)
  assert.equal(electionYear(last), 2023)
  assert.equal(asReturn(last).values.turnout, undefined)
  assert.equal(asReturn(last).values.women, 0)
  assert.equal(asReturn(last).values.largest, undefined)
  assert.equal(percent(0, 0), undefined)
  assert.equal(percent(0, 100), 0)
  const incomplete = asReturn({ ...last, parties: [['xx-test', 'Test', 6]], atStake: 12 })
  assert.equal(incomplete.breakdown[0].seats, 6)
  assert.equal(incomplete.breakdown[0].share, undefined)
  assert.equal(incomplete.values.largest, undefined)
})
test('Every IPU record retains its country, actual dates, distinct party codes and matching denominators', () => {
  assert.equal(Object.keys(archived).length, 192)
  const list = Object.values(archived).flat()
  assert.equal(list.length, 586)
  assert.equal(new Set(list.map((r) => r.key)).size, 586)
  let complete = 0
  for (const r of list) {
    const result = asReturn(r)
    assert.ok(result.url.endsWith('/' + r.key + '/'))
    assert.match(r.key, /^[A-Z]{2}-LC\d+-E\d+$/)
    assert.ok((r.end ?? r.start) >= r.start && (r.end ?? r.start) <= '2026-12-21')
    assert.equal(new Set(r.parties.map((p) => p[0])).size, r.parties.length)
    for (const [code, name, seats] of r.parties) assert.ok(code && name && Number.isInteger(seats) && seats >= 0)
    for (const key of ['turnout', 'women', 'largest'] as const) {
      const value = result.values[key]
      assert.ok(value == null || (value >= 0 && value <= 100))
    }
    if (result.denominator) {
      complete++
      assert.ok(Math.abs(100 - result.breakdown.reduce((sum, p) => sum + p.share!, 0)) < 1e-8)
    }
  }
  assert.equal(complete, 459)
  assert.equal(archived.NLD[0].members, 150)
  assert.equal(archived.UGA[0].start, '2026-01-15')
  assert.equal(archived.FRA[0].change, undefined)
  assert.equal(archived.DEU[0].change, true)
  assert.equal(archived.CAN[0].change, false)
})
test('Official returns take priority and show the differing Parline numbers without substituting valid votes for turnout', () => {
  const france = asReturn(archived.FRA[0])
  assert.equal(france.voters, 32908657)
  assert.equal(archived.FRA[0].voters, 32910888)
  assert.equal(france.registered, 49332709)
  const first = france.breakdown.find((r) => r.key === 'fr-new-popular-front-(nfp)-ug')!
  const rn = france.breakdown.find((r) => r.key === 'fr-national_rally_rn_')!
  assert.equal(first.vote, (100 * 8971581) / 32057946)
  assert.equal(first.share, (100 * 178) / 577)
  assert.ok(first.vote! < rn.vote! && first.share! > rn.share!)
  const lebanon = asReturn(archived.LBN[0])
  assert.equal(lebanon.voters, 1951683)
  assert.equal(lebanon.voters! - archived.LBN[0].voters!, 57700)
  assert.equal(lebanon.turnout!.toFixed(2), '49.19')
  assert.equal(lebanon.total, 128)
  assert.equal(asReturn(archived.LBN[1]).turnout!.toFixed(2), '49.68')
  assert.equal(lebanon.breakdown[0].vote, undefined)
  assert.equal(asReturn(archived.ZAF[0]).turnout!.toFixed(2), '58.64')
  assert.equal(asReturn(archived.ZAF[0]).total, 400)
  assert.equal(asReturn(archived.NAM[0]).voters, 1108583)
  assert.equal(asReturn(archived.GBR[0]).voters, 28809340 + 116253)
  assert.equal(asReturn(archived.DEU[0]).registered, 60510631)
  assert.equal(asReturn(archived.IND[0]).registered, 977965560)
  assert.equal(asReturn(archived.IND[0]).turnout!.toFixed(2), '66.10')
  assert.equal(asReturn(archived.DNK[0]).denominator, 175)
  assert.equal(asReturn(archived.DNK[0]).atStake, 179)
})
test('Every national party entry matches an election, and unrepresented votes retain their published denominator', () => {
  const entries = Object.values(archived).flat()
  for (const [key, record] of Object.entries(returns)) {
    const row = entries.find((r) => r.key === key)
    assert.ok(row)
    if (!record.votes) continue
    const { values, valid } = record.votes
    const parts = asReturn(row).breakdown
    for (const id of Object.keys(values)) {
      const share = parts.find((p) => p.key === id)?.vote
      assert.ok(share != null && share >= 0 && share <= 100)
    }
    assert.ok(Object.values(values).reduce((a, b) => a + b, 0) <= (valid ?? 100))
    if (valid) {
      const { outsideVotes, voters } = asReturn(row)
      assert.ok(voters && valid <= voters)
      assert.ok(outsideVotes != null && Number.isInteger(outsideVotes) && outsideVotes >= 0)
      assert.equal(parts.reduce((sum, party) => sum + (party.raw ?? 0), 0) + outsideVotes, valid)
    } else assert.equal(asReturn(row).outsideVotes, undefined)
  }
  const sweden = asReturn(archived.SWE[0])
  const listed = sweden.breakdown.reduce((a, b) => a + b.raw!, 0)
  assert.equal(listed + 107199 + 66984, 6834413)
  assert.equal(archived.CHE[0].parties.length, 10)
  assert.equal(asReturn(archived.CHE[0]).breakdown.filter((p) => p.vote != null).length, 5)
})
test('Election authorities distinguish parties, chambers, voting rounds, residents and votes cast abroad', () => {
  const result = (id: string) => asReturn(archived[id][0])
  const singapore = result('SGP')
  assert.equal(singapore.voters! - archived.SGP[0].voters!, 5966 + 3363)
  assert.equal(singapore.record!.votes!.valid, singapore.voters! - 42945)
  assert.equal(singapore.turnout!.toFixed(2), '92.83')
  assert.equal(singapore.breakdown.find((r) => r.seats === 87)?.raw, 1570803)
  assert.equal(singapore.outsideVotes, 465701)
  const nz = result('NZL')
  assert.equal(nz.voters, archived.NZL[0].voters! + 16263 + 26451)
  assert.equal(nz.record!.votes!.valid, archived.NZL[0].voters! + 20)
  assert.match(target({ measure: 'registered', election: nz }), /preliminary-results/)
  assert.match(target({ measure: 'turnout', election: nz }), /official-results/)
  assert.match(target({ measure: 'voters', election: result('IND') }), /page89/)
  assert.ok(nz.breakdown[0].raw! < nz.breakdown[1].raw! && nz.breakdown[0].seats > nz.breakdown[1].seats)
  const id = result('IDN')
  assert.equal(id.voters, 151793293 + 15883845)
  assert.equal(id.record!.votes!.valid, 151793293)
  assert.equal(id.breakdown.find((r) => r.seats === 110)?.raw, 25384673)
  assert.match(target({ measure: 'registered', election: id }), /page=2/)
  assert.equal(archived.IDN[0].voters, 164227475)
  const mx = result('MEX')
  assert.equal(mx.outsideVotes, 0)
  assert.equal(mx.record!.votes!.valid, mx.voters! - 48789 - 2158902)
  assert.ok(mx.record!.votes!.valid! > archived.MEX[0].voters!)
  assert.equal(mx.turnout, undefined)
  assert.equal(mx.registered, undefined)
  assert.equal(result('SEN').breakdown[0].raw, 1991770)
  assert.equal(result('ISR').record!.votes!.valid, 5717397 - 25971)
  assert.equal(result('ZAF').breakdown.length, 18)
  assert.equal(result('ZAF').breakdown[0].raw, 6459284)
  assert.equal(result('AUS').breakdown[1].raw, 4929402)
})
test('District votes and competing lists use each commission’s original count and a single denominator', () => {
  const result = (id: string) => asReturn(archived[id][0])
  const nl = result('NLD')
  assert.equal(nl.record!.votes!.valid, 10640324 - 40128 - 28206)
  assert.equal(nl.breakdown.find((p) => p.key === 'nl-denk')?.raw, 250368)
  assert.equal(nl.breakdown.find((p) => p.key === 'nl-christian_union_cu')?.raw, 201361)
  assert.equal(nl.breakdown.find((p) => p.key === 'nl-party_animals_pvdd')?.raw, 219371)
  const pt = result('PRT')
  assert.equal(pt.record!.votes!.valid, pt.voters! - 87654 - 172994)
  assert.equal(pt.breakdown.find((r) => r.seats === 88)?.raw, 1971602)
  assert.equal(pt.breakdown.find((r) => r.key.endsWith('_ppm_'))?.raw, 36886)
  assert.equal(pt.turnout!.toFixed(2), '58.25')
  assert.equal(result('FIN').voters, 3095604 + 14434)
  assert.equal(result('FIN').registered, 4540437)
  assert.equal(result('FIN').breakdown.at(-1)?.vote, undefined)
  assert.equal(result('NOR').record!.votes!.valid, 3251828 - 26430 - 5510)
  assert.equal(result('AUT').record!.votes!.valid, 4929745 - 46857)
  assert.equal(result('POL').record!.votes!.valid, 21966891 - 370217)
})
test('Election, survey and expert maps retain their own years, source scales and missing geometry', () => {
  assert.equal(indicators.length, 30)
  assert.equal(new Set(indicators).size, indicators.length)
  assert.deepEqual(periods('government'), [2021, 2023])
  assert.equal(yearFor({ measure: 'turnout', requested: 1949 }), 2026)
  assert.equal(yearFor({ measure: 'polarization', requested: 2026 }), 2025)
  assert.equal(yearFor({ measure: 'voice', requested: 2022 }), 2023)
  assert.deepEqual(
    indexScale('polarization').ticks.map((t) => t.value),
    [0, 1, 2, 3, 4],
  )
  assert.deepEqual(
    indexScale('elections').ticks.map((t) => t.value),
    [0, 0.25, 0.5, 0.75, 1],
  )
  for (const key of Object.keys(returnsKeys) as (keyof typeof returnsKeys)[]) {
    const scale = politicalScale({ measure: key, elections: archived })
    assert.notEqual(scale.shade(0), scale.shade(undefined))
    assert.equal(scale.position(scale.ticks.at(-1)!.value), 1)
  }
})
test('Each OECD response is a fielded question and a reported percentage in its own wave', () => {
  assert.equal(Object.keys(trust).length, 32)
  assert.equal(trust.FRA[2023].government, 34.3)
  assert.equal(trust.CHE[2023].government, 61.9)
  assert.equal(trust.MEX[2021]?.government, undefined)
  assert.equal(trust.LBN, undefined)
  for (const key of Object.keys(surveyKeys) as (keyof typeof surveyKeys)[]) {
    assert.equal(Object.values(trust).filter((w) => w[2023]?.[key] != null).length, 30)
  }
  for (const place of Object.values(trust))
    for (const series of Object.values(place)) {
      if (series.government == null) continue
      assert.ok(Math.abs(series.government + series.low! + series.neutral! + series.unsure! - 100) < 0.21)
    }
})
test('V-Dem model bounds bracket every point; no West Bank to national, USSR to Russia, or West Germany joins', async () => {
  assert.deepEqual(partitions.map((f) => f.params.id).sort(), Object.keys(expertKeys).sort())
  for (const file of partitions) {
    const key = file.params.id as ExpertKey
    const book = (await getExpert(file).json()) as typeof file.props.entry
    assert.equal(book.RUS?.[1990], undefined)
    assert.equal(book.DEU?.[1989], undefined)
    assert.equal(book.CZE?.[1991], undefined)
    assert.equal(book.SRB?.[1999], undefined)
    const range = indexScale(key)
    for (const series of Object.values(book))
      for (const [year, [value, lo, hi]] of Object.entries(series)) {
        assert.ok(+year >= 1946 && +year <= 2025)
        assert.ok(lo >= 0 && lo <= value && value <= hi && hi <= range.ticks.at(-1)!.value)
      }
    if (key === 'polarization') {
      assert.deepEqual(book.FRA[2025], [3.417, 3.133, 3.875])
      assert.equal(book.PSE[2025][0], 2.338)
      assert.equal(book.PSG[2025][0], 2.416)
      assert.equal(series({ expert: book, id: 'LBN', measure: key }).at(-1)?.value, 3.51)
      assert.equal(series({ expert: book, id: 'CHE', measure: key }).at(-1)?.value, 1.023)
    }
  }
})
test('Cabinet starts and party support after the election retain independent archive identities', async () => {
  assert.equal(institutions.length, 221)
  const counts = { parlgov: 0, vparty: 0, cabinets: 0 }
  for (const f of institutions) {
    const book = (await getProfile(f).json()) as typeof f.props.entry
    for (const key of ['parlgov', 'vparty', 'cabinets'] as const) {
      counts[key] += book[key].length
      for (const entry of book[key]) {
        assert.equal(entry.rows.length, new Set(entry.rows.map((r) => r.key)).size)
        assert.ok(entry.date >= '1946-01-01')
      }
    }
    if (f.params.id === 'DEU') {
      assert.equal(book.cabinets[0].date, '2021-12-08')
      assert.equal(book.cabinets[0].rows.length, 3)
      assert.equal(book.cabinets[0].rows.filter((r) => r.pm).length, 1)
    }
    if (f.params.id === 'LBN') {
      assert.equal(book.vparty[0].date, '2018-05-06')
      assert.equal(book.vparty[0].rows.find((r) => r.short === 'Hizb')?.support, 1)
      assert.equal(book.vparty[0].rows.find((r) => r.short === 'AM')?.support, 2)
    }
  }
  assert.deepEqual(counts, { parlgov: 637, vparty: 2442, cabinets: 1198 })
})
