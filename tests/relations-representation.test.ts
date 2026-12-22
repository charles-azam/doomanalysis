import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET as world } from '../src/pages/atlas/relations/representation.json.ts'
import { GET as members, getStaticPaths } from '../src/pages/atlas/relations/members/[id].json.ts'
import { GET as ballots } from '../src/pages/atlas/relations/parline.json.ts'
import { indicators, type Elections } from '../src/model/relations/politics.ts'
import { valueKeys } from '../src/model/relations/values.ts'
import { opinionKeys } from '../src/model/relations/opinion.ts'
import { europeKeys } from '../src/model/relations/europe.ts'
import {
  ageURL,
  ages,
  ballotProfile,
  compareVintage,
  hasDecember,
  isMemberMeasure,
  memberKeys,
  memberScale,
  memberValue,
  memberYears,
  officeLabel,
  portfolios,
  profileAt,
  profileCounts,
  profileHref,
  reportURL,
  sdgURL,
  type House,
  type Profile,
  type RepresentationData,
  type Members,
} from '../src/model/relations/representation.ts'

const data: RepresentationData = await world().json()
const elections: Elections = await ballots().json()
const paths = getStaticPaths()
const perCountry: Record<string, Members> = Object.fromEntries(
  paths.map(({ params, props }) => [params.id, props.members]),
)
const allProfiles = Object.values(perCountry).flatMap((d) => d.profiles)
const allRoles = Object.values(perCountry).flatMap((d) => d.roles)
const allRows = Object.entries(data).flatMap(([id, series]) =>
  Object.entries(series).flatMap(([house, monthly]) =>
    Object.entries(monthly).map(([month, record]) => ({
      id,
      house: house as House,
      month,
      record,
      profile: profileAt({ profiles: perCountry[id].profiles, report: record, month }),
    })),
  ),
)

test('Age and sex totals include a reported third category. Two central age bands remain separate', () => {
  const fixture: Profile = { code: 'XX-LC02', from: '2020-11-02', bins: ages.map(() => [0, 0, 0]) }
  fixture.bins[0] = [1, 0, 0]
  fixture.bins[3] = [0, 2, 0]
  fixture.bins[6] = [0, 0, 1]
  fixture.bins[9] = [1, 1, 0]
  const counted = profileCounts(fixture)
  assert.deepEqual(counted.sex, [2, 3, 1])
  assert.equal(counted.median, '41–45 / 61–70')
  assert.equal(counted.young, 3)
  assert.equal(counted.early, 1)
  assert.equal(counted.members, 6)
  const base = { name: 'Chamber', code: fixture.code, youngCount: 3, youngShare: 50 }
  assert.equal(profileAt({ profiles: [fixture], report: base, month: '2020-11' }), undefined)
  assert.equal(profileAt({ profiles: [fixture], report: base, month: '2020-12' }), fixture)
  assert.equal(profileAt({ profiles: [fixture], report: { ...base, code: 'XX-LC01' }, month: '2020-12' }), undefined)
  assert.equal(compareVintage({ profile: fixture, report: base }), 'consistent')
  assert.equal(compareVintage({ profile: fixture, report: { ...base, youngCount: 4 } }), 'different')
  assert.equal(compareVintage({ profile: fixture, report: { ...base, youngShare: 49.9 } }), 'different')
  assert.equal(compareVintage({ profile: fixture, report: { ...base, youngCount: undefined } }), 'unmatched')
})

test('All chamber routes have typed empty states, ten exact age bands and unique effective dates', async () => {
  assert.equal(paths.length, 221)
  assert.equal(Object.keys(data).length, 193)
  assert.equal(Object.values(perCountry).filter((p) => p.profiles.length).length, 182)
  assert.equal(allProfiles.length, 768)
  assert.equal(allProfiles.filter((p) => p.missing != null).length, 184)
  assert.equal(allProfiles.filter((p) => (p.missing ?? 0) > 0).length, 78)
  for (const path of paths) {
    const archive: Members = await members(path).json()
    assert.deepEqual(archive, path.props.members)
    assert.equal(new Set(archive.profiles.map((p) => p.code.slice(3, 5) + p.from)).size, archive.profiles.length)
    for (const p of archive.profiles) {
      assert.match(p.code, /^[A-Z]{2}-(?:LC|UC)\d\d$/)
      assert.ok(p.from <= '2026-12-01' && (!p.to || p.to >= p.from))
      assert.equal(p.bins.length, 10)
      assert.ok(p.bins.every((r) => r.length === 3 && r.every((n) => Number.isSafeInteger(n) && n >= 0)))
      const c = profileCounts(p)
      assert.ok(
        c.median.length > 0 && c.members > 0 && c.youngest <= c.early && c.early <= c.young && c.young <= c.members,
      )
      assert.equal(
        c.sex.reduce((a, b) => a + b),
        c.members,
      )
      assert.equal('mean' in p, false)
    }
  }
  assert.equal(allProfiles.filter((p) => profileCounts(p).sex[2] > 0).length, 4)
  assert.deepEqual(perCountry.XKX, { profiles: [], roles: [] })
})

test('IPU June and July rounds link by the actual first sitting and chamber. Age numbers retain their own denominator', () => {
  let matches = 0
  for (const [id, list] of Object.entries(elections))
    for (const election of list) {
      const profile = ballotProfile({ profiles: perCountry[id].profiles, election })
      if (!profile) continue
      assert.ok(election.key.startsWith(profile.code + '-') && election.session === profile.from)
      matches++
    }
  assert.equal(matches, 420)
  const f = ballotProfile({ profiles: perCountry.FRA.profiles, election: elections.FRA[0] })!
  assert.equal(f.from, '2024-07-18')
  assert.equal(profileCounts(f).members, 577)
  assert.equal(profileCounts(f).young, 225)
  assert.equal(profileCounts(f).youngest, 31)
  assert.equal(data.FRA.LC!['2026-01'].serving, 575)
  const uk = profileCounts(perCountry.GBR.profiles.find((r) => r.from === '2024-07-09' && r.code === 'GB-LC01')!)
  assert.equal(uk.members, 523)
  assert.equal(uk.young, 223)
  assert.equal(perCountry.GBR.profiles.find((r) => r.from === '2024-07-09' && r.code === 'GB-LC01')!.missing, 127)
  assert.equal(data.GBR.LC!['2026-01'].youngShare, 42.6)
  assert.equal(data.GBR.LC!['2026-01'].serving, 650)
})

test('January snapshots preserve disagreements, source cutoffs, non-functioning chambers and unknown ratios', () => {
  assert.equal(allRows.length, 1929)
  const jan = allRows.filter((r) => r.month.endsWith('-01') && r.record.youngCount != null)
  const matching = Object.groupBy(jan, (r) => compareVintage({ profile: r.profile, report: r.record }))
  assert.equal(matching.consistent?.length, 1087)
  assert.equal(matching.different?.length, 62)
  assert.equal(matching.unmatched?.length, 20)
  assert.equal(data.LBN.UC, undefined)
  const lb = data.LBN.LC!['2026-01']
  assert.equal(lb.youngRatio, 0.3642)
  assert.equal(lb.earlyRatio, 0.2563)
  assert.equal(lb.womenRatio, 0.11621)
  assert.equal(lb.youngCount, 22)
  assert.equal(lb.youngShare, 17.2)
  assert.equal(lb.voteAge, 21)
  assert.equal(lb.standAge, 25)
  assert.equal(lb.womenServingCount, 8)
  assert.equal(memberValue({ record: lb, measure: 'womenShare' }), 6.25)
  assert.equal(data.TKM.LC!['2023-01'].youngRatio, undefined)
  assert.equal(data.TUN.LC!['2023-01'].suspended, true)
  assert.equal(data.GIN.LC!['2022-01'].suspended, true)
  assert.equal(data.COG.UC!['2021-01'].youngCount, undefined)
  assert.equal(data.COG.UC!['2021-01'].youngShare, 0)
  assert.equal(data.COG.UC!['2022-01'].youngRatio, 0)
  assert.equal(data.QAT.LC!['2022-01'].youngCount, 3)
  assert.equal(data.QAT.LC!['2022-01'].youngShare, undefined)
  assert.equal(data.DNK.LC!['2026-01'].youngShare, 47.5)
  assert.equal(data.DNK.LC!['2026-12'].youngShare, 55.87)
  for (const { month, record } of allRows) {
    if (record.suspended) assert.ok(memberKeys.every((measure) => memberValue({ record, measure }) == null))
    if (month < '2026-01') assert.equal(record.earlyRatio, undefined)
    if (month.endsWith('-12'))
      assert.ok(memberKeys.every((measure) => hasDecember(measure) || memberValue({ measure, record }) == null))
    if (record.womenServingCount != null)
      assert.ok(record.womenServingCount >= 0 && record.serving! >= record.womenServingCount)
    if (record.earlyCount != null) assert.ok(record.youngCount! >= record.earlyCount)
    if (record.earlyShare != null) assert.ok(record.youngShare! >= record.earlyShare)
  }
})

test('A common proportional benchmark, bounded shares, absolute totals and separate legal age indicators', () => {
  assert.ok(
    memberKeys.every(
      (k) =>
        isMemberMeasure(k) &&
        ![...indicators, ...opinionKeys, ...europeKeys, ...valueKeys].some((v) => String(v) === k),
    ),
  )
  assert.equal(isMemberMeasure('__proto__'), false)
  assert.deepEqual(memberYears('earlyCount'), [2026])
  assert.deepEqual(memberYears('youngRatio'), [2021, 2022, 2023, 2024, 2025, 2026])
  const scale = memberScale({ measure: 'youngRatio', data })
  assert.deepEqual(
    scale.ticks.map((t) => t.value),
    [0, 0.5, 1, 1.5, 2],
  )
  assert.equal(scale.position(1), 0.5)
  assert.notEqual(scale.shade(0), scale.shade(undefined))
  assert.notEqual(scale.shade(0.5), scale.shade(1.5))
  for (const measure of memberKeys) {
    const s = memberScale({ measure, data })
    const values = allRows.flatMap((r) => memberValue({ measure, record: r.record }) ?? [])
    assert.ok(values.every((v) => Number.isFinite(v) && v >= s.ticks[0].value && v <= s.ticks.at(-1)!.value))
  }
})

test('December counts reconcile to all 198 published profile shares, including chambers starting on 1 December', () => {
  const dec = allRows.filter((r) => r.month === '2026-12' && r.record.youngShare != null)
  assert.equal(dec.length, 198)
  assert.ok(
    dec.every(
      ({ record, profile }) =>
        compareVintage({ report: record, profile }) === 'consistent' && record.earlyCount != null,
    ),
  )
  const e = elections.BIH[0]
  const p = ballotProfile({ election: e, profiles: perCountry.BIH.profiles })!
  assert.equal(p.from, '2026-12-01')
  assert.equal(p.missing, 4)
  assert.equal(profileCounts(p).members, 38)
  assert.equal(data.BIH.LC!['2026-12'].youngCount, 13)
  assert.equal(data.DNK.LC!['2026-12'].youngCount, 100)
  const href = new URL(profileHref({ id: 'BIH', profile: p, ballot: e.key }), 'https://doomanalysis.com/')
  assert.equal(href.searchParams.get('month'), '12')
  assert.equal(href.searchParams.get('year'), '2026')
  assert.equal(href.searchParams.get('cohort'), 'BA-LC01.2026-12-01')
  assert.equal(href.hash, '#composition')
})
test('Overlapping 2026 definitions are never summed. A vacancy, unknown, joint and multi-theme committee stay distinct', () => {
  assert.equal(allRoles.length, 8305)
  assert.equal(allRoles.filter((r) => r[1] === 'JC').length, 134)
  assert.equal(allRoles.filter((r) => r[3] === '?').length, 590)
  for (const [year, house, topic, sex, age, n] of allRoles) {
    assert.ok(year >= 2021 && year <= 2026 && ['LC', 'UC', 'JC'].includes(house) && Object.hasOwn(portfolios, topic))
    assert.ok(['<=45Y', '46+', '_U', '_X'].includes(age))
    assert.ok(Number.isInteger(n) && n >= 0)
    assert.equal(sex === '-', age === '_X')
    if (n === 0) assert.equal(sex, '-')
  }
  const current = perCountry.LBN.roles.filter((r) => r[0] === 2026 && r[1] === 'LC')
  assert.equal(current.length, 7)
  assert.equal(officeLabel(current.find((r) => r[2] === 'YOUTH')!), 'Man 46+')
  assert.equal(officeLabel(current.find((r) => r[2] === 'DEFENCE')!), 'Unknown')
  assert.equal(officeLabel(perCountry.AUT.roles.find((r) => r[5] > 0 && r[3] === '-')!), 'Vacant')
  assert.equal(officeLabel(allRoles.find((r) => !r[5] && r[2] !== 'SPEAKER')!), 'No committee')
  assert.ok(
    perCountry.IRL.roles.some(
      (r) => r[0] === 2026 && r[1] === 'JC' && r[2] === 'FINANCE' && officeLabel(r) === 'Woman ≤45',
    ),
  )
  assert.ok(perCountry.CHE.roles.some((r) => r[0] === 2026 && r[2] === 'HR_GEQU_YTH'))
})

test('Direct primary-source links address the specific chamber, series, year, geography and profile effective date', () => {
  const url = new URL(ageURL(perCountry.LBN.profiles[0]))
  assert.equal(url.pathname, '/v1/chambers/LB-LC01')
  assert.equal(url.searchParams.get('date_range[from]'), '2022-05-31')
  assert.equal(url.searchParams.get('date_range[to]'), '2022-06-01')
  const source = new URL(reportURL({ numeric: '422', month: '2026-01', house: 'LC', measure: 'youngRatio' }))
  assert.equal(source.searchParams.get('areaCode'), '422')
  assert.equal(source.searchParams.get('timePeriod'), '2026')
  assert.equal(source.searchParams.get('seriesCode'), 'SG_DMK_PARLYTHR_LC')
  const joint = new URL(sdgURL({ numeric: '372', house: 'JC', year: 2026, code: 'CC' }))
  assert.equal(joint.searchParams.get('seriesCode'), 'SG_DMK_PARLCC_JC')
  assert.equal(
    reportURL({ numeric: '250', house: 'LC', measure: 'womenServingCount', month: '2026-12' }),
    'https://data.ipu.org/women-ranking/?date_month=12&date_year=2026',
  )
})
