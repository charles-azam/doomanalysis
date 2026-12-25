import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eu, periods, entries, references } from '../src/data/atlas/relations/lebanon-history.ts'
import { GET } from '../src/pages/atlas/relations/lebanon.json.ts'
import { GET as getIndex } from '../src/pages/atlas/relations/lebanon-index.json.ts'
import {
  governments,
  lebanonParticipant,
  lebanonEntry,
  type LebanonIndex,
} from '../src/model/relations/lebanon-links.ts'
import { records } from '../src/model/relations/files.ts'
import { spans, type History, type Events } from '../src/model/relations/conflict.ts'
import {
  activeYears,
  allocationGroups,
  ballotForYear,
  districtKeys,
  districtMark,
  districtMeasures,
  districtReading,
  districtScale,
  forActor,
  haririPositions,
  includesYear,
  linkedActor,
  namedParticipant,
  nearestObservation,
  nextActive,
  opponentSupport,
  partyCodes,
  periodOf,
  reportedYears,
  sessions,
  sharedLists,
  sum,
  timelineRows,
  totals,
  yearFor,
  years,
  type District,
  type LebanonBook,
} from '../src/model/relations/lebanon.ts'

const response = GET()
const data: LebanonBook = await response.json()
const { districts, ties } = data
const all = Object.values(ties).flat()

test('Only identified foreign governments link to the country pair in either direction, on a documented date', async () => {
  const index: LebanonIndex = await getIndex().json()
  assert.equal(Object.keys(index).length, 19)
  assert.equal(Object.values(index).flatMap((r) => Object.keys(r.dates)).length, 100)
  assert.deepEqual(index.FRA.dates[1984], ['Support'])
  assert.deepEqual(index.FRA.dates[2020], ['Aid conference'])
  assert.deepEqual(
    ties.election.filter((r) => r.from === 'france').map((r) => [r.date, r.to]),
    [
      ['9 Aug 2020', 'un'],
      ['2 Dec 2020', 'un'],
    ],
  )
  assert.deepEqual(index.FRA.dates[2024], ['Mediation'])
  assert.deepEqual(index.QAT.dates, { 2008: ['Mediation'] })
  assert.equal(index.IRN.dates[2005], undefined)
  assert.equal(governments.hezbollah, undefined)
  assert.equal(governments['ucdp-505'], undefined)
  assert.equal(governments.plo, undefined)
  assert.equal(lebanonParticipant({ id: 'ISR', partner: 'IRN' }), '')
  assert.equal(lebanonParticipant({ id: 'SOM', partner: 'LBN' }), '')
  for (const [id, record] of Object.entries(index)) {
    const actor = record.actor
    assert.equal(lebanonParticipant({ id, partner: 'LBN' }), id)
    assert.equal(lebanonParticipant({ id: 'LBN', partner: id }), id)
    for (const year of Array.from({ length: 81 }, (_, i) => 1946 + i)) {
      const { date, exact, labels, href } = lebanonEntry({ record, year })
      const found = forActor({ actor, rows: all }).filter((r) => activeYears(r).includes(date))
      assert.ok(found.length)
      assert.deepEqual([...new Set(found.map((r) => r.kind))], labels)
      assert.equal(exact, Boolean(record.dates[year]))
      assert.equal(date, nearestObservation({ actor, rows: all, year }))
      const target = new URL(href, 'https://doomanalysis.com')
      assert.equal(target.searchParams.get('actor'), actor)
      assert.equal(target.hash, '#history')
      assert.equal(yearFor({ requested: Number(target.searchParams.get('year')), actor, ties }), date)
    }
  }
})

test('Synthetic ballot accounts distinguish ballots, named list votes and a coalition’s seats', () => {
  const sample = {
    page: 1,
    registered: 40,
    ballots: 25,
    invalid: 2,
    blank: 3,
    lists: [
      { name: 'One', arabic: 'أ', page: 1, sponsors: ['Amal', 'Hezbollah'], votes: 15, abroad: 4, seats: 2 },
      { name: 'Two', arabic: 'ب', page: 1, sponsors: ['ABC'], votes: 5, abroad: 0, seats: 0 },
    ],
  }
  const district: District = {
    id: 'test',
    label: 'Example',
    components: 'Example',
    quota: [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
    returns: { 2018: sample, 2022: sample },
  }
  const districts = [district]
  const result = totals({ districts, session: 2018 })
  assert.equal(result.weight, 20)
  assert.equal(result.votes, 20)
  assert.equal(result.noSeatsShare, 25)
  assert.equal(result.abroadShare, 20)
  assert.equal(result.turnout, 62.5)
  assert.equal(result.winners, 1)
  const joint = sharedLists({ districts, party: 'Amal' })
  assert.equal(joint.length, 1)
  assert.equal(joint[0].other, 'Hezbollah')
  assert.equal(joint[0].total, 2)
})
test('Lebanon endpoint partitions 1975–2026 into unbroken periods and validates restored years', () => {
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /json/)
  assert.equal(years.length, 52)
  assert.equal(periods.length, 8)
  for (const y of years) assert.equal(periods.filter((p) => includesYear(p, y)).length, 1)
  for (const p of periods) {
    assert.equal(periodOf(p.snapshot), p)
    assert.ok(p.headline && p.source.href.startsWith('https://'))
    for (const tie of ties[p.id]) {
      assert.ok(includesYear(p, tie.year))
      assert.ok(tie.date && tie.note && tie.kind)
      assert.ok(data.names[tie.from] && data.names[tie.to])
      assert.notEqual(tie.from, tie.to)
      assert.match(tie.source.href, /^https:\/\//)
      for (const obs of tie.details ?? []) assert.ok(includesYear(p, obs.year))
    }
  }
  assert.equal(periodOf(1974), undefined)
  assert.equal(periodOf(2027), undefined)
  assert.equal(yearFor({ requested: 0, actor: '', ties }), 1975)
  assert.equal(yearFor({ requested: 1988, actor: '', ties }), 1988)
  assert.equal(yearFor({ requested: 1988.5, actor: '', ties }), 1989)
  assert.equal(yearFor({ requested: 2024, period: 'taif', actor: '', ties }), 1989)
  assert.equal(yearFor({ requested: NaN, period: 'border', actor: '', ties }), 2025)
  assert.equal(yearFor({ requested: 0, actor: 'hezbollah', ties }), 1989)
  assert.equal(nextActive({ period: periods[0], actor: 'hezbollah', ties }).id, 'taif')
  assert.equal(nextActive({ period: periods[5], actor: '', ties }), periods[5])
})
test('Only named counterparties and participants appear, with dates, provenance and disputed accounts preserved', () => {
  const names = Object.keys(data.names)
  assert.equal(names.length, 80)
  assert.equal(new Set(all.flatMap((r) => [r.from, r.to])).size, names.length)
  assert.ok(
    !Object.values(data.names).some((v) =>
      /civilians|sunni|alawite|christians|muslims|druze|syrian insurgents/i.test(v),
    ),
  )
  for (const actor of names) {
    const filtered = forActor({ actor, rows: all })
    assert.ok(filtered.length)
    assert.ok(filtered.every((r) => r.from === actor || r.to === actor || namedParticipant({ actor, row: r })))
  }
  assert.ok(
    entries.every((e) => all.some((t) => t.year === e.year && t.note === e.note && t.from === e.from && t.to === e.to)),
  )
  assert.equal(all.filter((r) => r.views).length, 4)
  for (const r of all.filter((r) => r.views)) {
    assert.equal(r.views!.length, 2)
    assert.notEqual(r.views![0].name, r.views![1].name)
    for (const view of r.views!) assert.ok(view.text && view.source.href.startsWith('https://'))
  }
  assert.ok(ties.postwar.find((r) => r.year === 1996 && r.views)?.source.href.endsWith('S_1996_337-EN.pdf#page=1'))
  assert.ok(ties.border.some((r) => r.year === 2026 && r.views))
  assert.equal(ties.election.filter((r) => r.kind === 'Cabinet' && r.to === 'hariri').length, 6)
  assert.equal(ties.election.filter((r) => r.kind === 'Confidence vote').length, 3)
  for (const href of Object.values(references)) assert.equal(new URL(href).protocol, 'https:')
})
test('UN reports open on the page that holds the statement', () => {
  const ceasefire = ties.postwar.find((r) => r.year === 1996 && r.kind === 'Mediation')!
  assert.match(ceasefire.note, /27 April/)
  assert.equal(ceasefire.source.label, 'S/1996/575 · p. 5')
  assert.ok(ceasefire.source.href.endsWith('/218489/files/S_1996_575-EN.pdf#page=5'))
  const withdrawal = all.find((r) => r.year === 2005 && r.kind === 'Withdrawal')!
  assert.match(withdrawal.note, /intelligence operative/)
  assert.deepEqual([withdrawal.source.label, withdrawal.also?.label], ['S/2005/331 · p. 5', 'S/2005/331 · p. 6'])
})
test('Named memorandum signers and UN delegates remain separate from PA-X agreement parties and cabinet posts', () => {
  const rows = ties.doha
  const memo = rows.find((r) => r.kind === 'Memorandum')!
  assert.deepEqual([memo.date, memo.from, memo.to], ['6 Feb 2006', 'fpm', 'hezbollah'])
  assert.equal(memo.source.href, 'https://www.peaceagreements.org/agreements/1262/')
  assert.equal(memo.also?.href.endsWith('#page=5'), true)
  assert.deepEqual(memo.participants, [
    { person: 'michel', role: 'Free Patriotic Movement' },
    { name: 'Hassan Nasrallah', role: 'Hezbollah' },
  ])
  assert.equal(yearFor({ requested: 0, actor: 'fpm', ties }), 2008)
  assert.equal(nearestObservation({ actor: 'fpm', rows, year: 2006 }), 2006)
  const allRoles = rows.filter((r) => r.roster === 'doha')
  assert.deepEqual(
    rows.filter((r) => r.roster === 'mediators').map((r) => r.from),
    ['qatar', 'league'],
  )
  assert.deepEqual(
    allRoles.map((r) => r.from),
    ['hezbollah', 'amal', 'ssnp', 'ldp', 'psp', 'future', 'lebanon'],
  )
  for (const r of allRoles) {
    assert.equal(r.source.href, 'https://www.peaceagreements.org/agreements/729/')
    assert.deepEqual([r.date, r.to, r.kind], ['21 May 2008', 'dialogue', 'Agreement parties'])
  }
  const delegates = rows.find((r) => r.kind === 'National dialogue')!
  assert.equal(delegates.date, '16 Sep 2008')
  assert.deepEqual([delegates.source.label, delegates.also?.label], ['S/2008/654 · p. 7', 'S/2008/654 · p. 8'])
  assert.equal(delegates.participants?.length, 14)
  assert.deepEqual(namedParticipant({ actor: 'fpm', row: delegates }), {
    person: 'michel',
    role: 'Leader',
    party: 'fpm',
  })
  assert.ok(forActor({ actor: 'michel', rows }).includes(memo))
  assert.ok(!forActor({ actor: 'loyalists', rows }).includes(memo))
  assert.ok(!forActor({ actor: 'lf', rows }).includes(delegates))
  assert.ok(forActor({ actor: 'modernLF', rows }).includes(delegates))
  assert.ok(!forActor({ actor: 'amal', rows }).includes(delegates))
  assert.ok(forActor({ actor: 'parliamentChair', rows }).includes(delegates))
  assert.deepEqual(
    rows.filter((r) => r.to === 'unity').map((r) => r.date),
    ['11 Jul 2008', '12 Aug 2008'],
  )
  assert.equal(
    rows.some((r) => r.kind === 'Cabinet'),
    false,
  )
  for (const row of all)
    for (const who of row.participants ?? []) {
      if ('person' in who) assert.ok(data.names[who.person])
      if (who.party) assert.ok(data.names[who.party])
    }
})
test('A governing coalition can split over the next nominee. Each role stays attached to its own decision.', () => {
  const rows = ties.election
  const hariri = timelineRows(forActor({ actor: 'hariri', rows }))
  assert.deepEqual(
    hariri.map((r) => [r.entry.date, r.entry.kind]),
    [
      ['31 Jan 2019', 'Formation'],
      ['31 Jan 2019', 'Cabinet'],
      ['15 Feb 2019', 'Confidence vote'],
      ['29 Oct 2019', 'Resignation'],
    ],
  )
  const parties = hariri[1].actors
  const positions = haririPositions(rows)
  assert.deepEqual(positions.backing, ['amal', 'fpm', 'hezbollah'])
  assert.deepEqual(positions.opposition, ['future', 'modernLF', 'psp'])
  assert.deepEqual(new Set([...positions.backing, ...positions.opposition]), new Set(parties))
  assert.equal(positions.source?.label, 'S/2020/329 · p. 2')
  assert.equal(hariri[0].entry.from, 'saad')
  assert.deepEqual(parties, ['future', 'modernLF', 'psp', 'hezbollah', 'amal', 'fpm'])
  assert.equal(hariri[1].entry.source.href, eu(2022, 10).href)
  assert.deepEqual(
    hariri.slice(0, 2).map((r) => r.entry.also?.label ?? r.entry.source.label),
    ['S/2019/237 · p. 9', 'S/2019/237 · p. 9'],
  )
  for (const [roster, expected] of [
    ['diab-pro', ['hezbollah', 'amal', 'fpm']],
    ['diab-opposition', ['future', 'modernLF', 'psp']],
  ] as const) {
    const subset = rows.filter((r) => r.roster === roster)
    assert.ok(subset.every((r) => r.to === 'hassan' && r.year === 2019 && r.source.label === 'S/2020/329 · p. 2'))
    assert.deepEqual(
      parties.filter((party) => subset.some((r) => r.from === party)),
      expected,
    )
  }
  const nominated = forActor({ actor: 'hassan', rows }).filter((r) => r.year === 2019)
  assert.equal(timelineRows(nominated).length, 3)
  assert.equal(timelineRows(nominated.toReversed()).length, 3)
  assert.ok(rows.every((r) => r.kind !== 'Cabinet' || r.to === 'hariri'))
  assert.deepEqual(
    timelineRows(forActor({ actor: 'amal', rows }))
      .filter((r) => r.entry.roster)
      .map((r) => r.actors),
    [['amal'], ['amal'], ['amal']],
  )
  assert.equal(linkedActor.marada, 'Marada')
  assert.equal(linkedActor.ssnp, 'SSNP')
  assert.equal(linkedActor.ldp, undefined)
  assert.ok(entries.every((entry, i) => !i || entry.year >= entries[i - 1].year))
  for (const entry of entries.filter((entry) => entry.roster)) {
    const other = entries.filter((r) => r.roster === entry.roster)
    assert.equal(new Set(other.map((r) => r.from)).size, other.length)
    assert.equal(new Set(other.map((r) => JSON.stringify({ ...r, from: null }))).size, 1)
  }
})
test('Parliamentary decisions show the local tally and preserve two distinct conflicts with the UN reports', () => {
  const decisions = all.filter((r) => r.kind === 'Confidence vote')
  assert.deepEqual(
    decisions.map((r) => [r.date, r.to, new URL(r.source.href).searchParams.get('Id')]),
    [
      ['12 Aug 2008', 'unity', null],
      ['28 Dec 2016', 'previous', '24599'],
      ['15 Feb 2019', 'hariri', '29128'],
      ['11 Feb 2020', 'diab', '29979'],
      ['20 Sep 2021', 'mikati', '30993'],
      ['26 Feb 2025', 'cabinet', '34041'],
      ['16 Sep 2026', 'cabinet', '36998'],
    ],
  )
  const disputed = decisions.filter((r) => r.caution)
  assert.deepEqual(
    disputed.map((r) => r.also?.label),
    ['S/2019/237 · p. 10', 'S/2021/953 · p. 8'],
  )
  assert.match(disputed[0].note, /110.*111/)
  assert.match(disputed[1].note, /80.*85.*15/)
  assert.match(decisions[5].note, /95.*12.*four/)
  assert.match(decisions[6].note, /68.*12.*two/)
  assert.ok(
    decisions.every((r) => all.some((t) => t.to === r.to && t.kind === 'Formation' && all.indexOf(t) < all.indexOf(r))),
  )
  assert.deepEqual(
    ties.election.filter((r) => r.to === 'mikati').map((r) => r.kind),
    ['Formation', 'Confidence vote', 'Cabinet boycott', 'Cabinet boycott', 'Caretaker government'],
  )
  for (const year of [2018, 2019, 2020, 2021]) assert.equal(ballotForYear({ year, fallback: 2022 }), 2018)
  for (const year of [2022, 2023, 2024, 2025, 2026]) assert.equal(ballotForYear({ year, fallback: 2018 }), 2022)
  for (const fallback of sessions) assert.equal(ballotForYear({ year: 1989, fallback }), fallback)
})
test('Armed contacts and joint lists are separate records even for the same organizations', () => {
  const clashes = ties.taif.find((r) => r.from === 'amal' && r.to === 'hezbollah' && r.details)!
  assert.deepEqual(
    clashes.details!.map((r) => [r.year, r.best]),
    [
      [1989, 213],
      [1990, 271],
    ],
  )
  assert.equal(clashes.via, 'events')
  assert.equal(clashes.directed, undefined)
  assert.ok(ties.coalitions.some((r) => r.from === 'amal' && r.to === 'hezbollah' && r.kind === 'Electoral alliance'))
  assert.deepEqual(
    ties.election.filter((r) => r.kind === 'Cabinet boycott').map((r) => [r.from, r.to]),
    [
      ['amal', 'mikati'],
      ['hezbollah', 'mikati'],
    ],
  )
  const rows = all.filter((r) => r.via === 'support')
  assert.ok(rows.every((r) => r.directed && r.against && data.names[r.against]))
  assert.ok(rows.some((r) => r.from === 'iran' && r.to === 'hezbollah' && r.note.includes('Funding')))
  assert.ok(
    rows.some((r) => r.from === 'usa' && r.to === 'lebanon' && r.note.includes('Troops') && r.note.includes('Funding')),
  )
  assert.ok(!rows.some((r) => r.to === 'ETA' || r.note.includes('Spain')))
  const ids = rows.flatMap((r) => r.source.label.match(/\d+/g) ?? [])
  assert.equal(ids.length, 78)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(all.flatMap((r) => r.details ?? []).length, 97)
})
test('Every district, list total and seat count reconciles in both elections', () => {
  assert.equal(districts.length, 15)
  assert.equal(new Set(districts.map((r) => r.id)).size, 15)
  for (const session of sessions) {
    const result = totals({ districts, session })
    assert.equal(result.seats, 128)
    assert.deepEqual(result.quota, [27, 27, 8, 34, 8, 14, 1, 1, 5, 1, 2])
    assert.deepEqual(
      allocationGroups.map((g) => sum(g.columns.map((i) => result.quota[i]))),
      [64, 64],
    )
    assert.deepEqual(
      [
        result.registered,
        result.ballots,
        result.invalid,
        result.blank,
        result.votes,
        result.abroad,
        result.noSeats,
        result.lists,
        result.winners,
      ],
      session === 2018
        ? [3746675, 1861203, 38909, 15029, 1807265, 45463, 198586, 77, 37]
        : [3967507, 1951683, 57700, 19308, 1874675, 138832, 230891, 103, 49],
    )
    assert.equal(result.turnout.toFixed(2), session === 2018 ? '49.68' : '49.19')
    for (const district of districts) {
      const row = district.returns[session]
      const lists = row.lists
      assert.equal(sum(district.quota), sum(lists.map((l) => l.seats)))
      assert.equal(row.ballots - row.blank - row.invalid, sum(lists.map((l) => l.votes)))
      assert.equal(new Set(lists.map((l) => l.votes)).size, lists.length)
      for (const l of lists) {
        assert.ok(l.name && l.arabic)
        assert.ok(l.abroad >= 0 && l.abroad <= l.votes)
        assert.ok(l.page >= row.page && l.page <= row.page + 1)
        if (!l.sponsors.length) {
          assert.equal(session, 2022)
          assert.equal(district.id, 's1')
          assert.equal(l.seats, 0)
        }
      }
    }
  }
  const bek = districts.find((d) => d.id === 'e3')!.returns[2022]
  assert.equal(bek.lists[0].votes, 154358)
  assert.equal(bek.lists[0].seats, 9)
  assert.deepEqual(bek.lists[0].sponsors, ['Hezbollah', 'Amal', 'FPM'])
})
test('Joint district lists rely on co-listing and are symmetric. Standalone list labels stay outside the matrix.', () => {
  const joint = sharedLists({ districts, party: 'Hezbollah' }).find((r) => r.other === 'Amal')!
  assert.deepEqual(
    joint.previous.map((d) => d.id),
    ['b2', 'm3', 's2', 's3', 'e3'],
  )
  assert.deepEqual(
    joint.current.map((d) => d.id),
    ['b2', 'm3', 's2', 's3', 'e1', 'e3'],
  )
  for (const party of partyCodes) {
    const groups = sharedLists({ districts, party })
    assert.ok(groups.length)
    for (const g of groups) {
      const mirror = sharedLists({ districts, party: g.other }).find((r) => r.other === party)
      assert.deepEqual(g.previous, mirror?.previous)
      assert.deepEqual(g.current, mirror?.current)
      for (const d of g.previous)
        assert.ok(d.returns[2018].lists.some((l) => l.sponsors.includes(party) && l.sponsors.includes(g.other)))
      for (const d of g.current)
        assert.ok(d.returns[2022].lists.some((l) => l.sponsors.includes(party) && l.sponsors.includes(g.other)))
    }
  }
})
test('Lebanon election bars and vote fractions keep their units across both district maps', () => {
  const district = districts.find((d) => d.id === 'm3')!
  const [first, next] = sessions.map((session) => districtMark({ district, session, key: 'noSeatsShare' }))
  assert.equal(first.basis, '10,760 ÷ 77,929')
  assert.equal(next.basis, '20,346 ÷ 84,109')
  assert.equal(first.display, '13.8%')
  assert.equal(next.display, '24.2%')
  assert.equal(first.bar.toFixed(1), '27.6')
  assert.equal(next.bar.toFixed(1), '48.4')
  for (const session of sessions) {
    const result = totals({ districts, session })
    for (const key of ['votes', 'abroad', 'abroadShare', 'noSeats', 'noSeatsShare'] as const) {
      assert.equal(districtReading({ result, key, session }).href, references.polling)
      assert.ok(districts.every((district) => districtMark({ district, session, key }).href === references.polling))
    }
    const turnout = districtMark({ district, session, key: 'turnout' })
    assert.equal(turnout.href, eu(session, district.returns[session].page).href)
  }
  const national = { result: totals({ districts, session: 2022 }), session: 2022 } as const
  assert.equal(districtReading({ ...national, key: 'turnout' }).href, eu(2022, 46).href)
  assert.equal(districtReading({ ...national, key: 'ballots' }).href, eu(2022, 75).href)
  assert.equal(districtReading({ ...national, key: 'abroadShare' }).basis, '138,832 ÷ 1,874,675')
  assert.equal(districtReading({ ...national, key: 'noSeatsShare' }).basis, '230,891 ÷ 1,874,675')
})
test('Approximate polygons cover exactly 15 known districts plus unmatched cadastral areas', () => {
  const { map } = data
  assert.equal(map.view, '0 0 410 526')
  assert.ok(map.beirut)
  assert.equal(Object.keys(map.paths).length, 16)
  assert.ok(map.paths.gap)
  for (const d of districts) {
    assert.match(map.paths[d.id], /^M[\d., MZ]+Z$/)
    const [x, y, radius] = map.labels[d.id]
    assert.ok(x > 0 && x < 410 && y > 0 && y < 526 && radius > 0)
  }
  for (const key of districtKeys) {
    const scale = districtScale(key)
    const ticks = scale.ticks.map((t) => t.value)
    assert.deepEqual(ticks, districtMeasures[key][2])
    for (const session of sessions) {
      for (const district of districts) {
        const mark = districtMark({ key, session, district })
        assert.ok(mark.value >= ticks[0] && mark.value <= ticks.at(-1)!)
        assert.equal(mark.bar, (100 * mark.value) / ticks.at(-1)!)
        assert.ok(scale.position(mark.value) >= 0 && scale.position(mark.value) <= 1)
        assert.ok(mark.display && mark.display !== '—')
      }
    }
  }
})
test('Resident and displacement series retain their own windows and allow real zero violence observations', () => {
  const credit = data.displacementSource
  assert.equal(credit.source, 'UNHCR Refugee Population Statistics Database')
  assert.equal(
    credit.terms,
    'https://www.unhcr.org/what-we-do/data-and-publications/data-and-statistics/terms-use-datasets',
  )
  assert.equal(credit.license, 'https://creativecommons.org/licenses/by/4.0/')
  assert.equal(credit.refugees, references.syrian)
  assert.equal(credit.internal, references.displacement)
  assert.equal(data.population[1975], 2693191)
  assert.equal(data.population[2022], 5744489)
  assert.equal(data.population[2023], 5773492)
  assert.equal(data.population[2024], undefined)
  assert.equal(data.refugees[2014], 1147494)
  assert.equal(data.refugees[2025], 532357)
  assert.equal(data.refugees[2026], undefined)
  assert.equal(data.internal[2006], 200000)
  assert.equal(data.internal[2023], undefined)
  assert.deepEqual(data.internalZeroFields, [2005, 2019, 2020, 2021, 2022, 2023])
  assert.equal(data.internal[2024], 123774)
  assert.equal(data.deaths.LBN[1988], undefined)
  assert.equal(data.deaths.LBN[2022][0], 0)
  assert.deepEqual(reportedYears({ deaths: data.deaths.CHE }), { observed: 37, positive: 0, best: 0 })
  assert.deepEqual(reportedYears({ deaths: data.deaths.LBN }), { observed: 37, positive: 29, best: 11268 })
})
test('Lebanon preserves each UCDP actor ID, all three support roles and every active year without filling gaps', () => {
  const actors = data.actorIds
  const source = records<History>('history')
  const events = records<Events>('events').LBN
  const help = new Map([...source.LBN.support, ...source.ISR.support].map((r) => [r.id, r]))
  assert.equal(Object.keys(actors).length, 43)
  assert.equal(new Set(Object.values(actors)).size, Object.keys(actors).length)
  assert.equal(actors.loyalists, 242)
  assert.equal(actors.lf, 243)
  assert.equal(actors['ucdp-241'], 241)
  assert.equal(actors['ucdp-237'], 237)
  for (const name of ['michel', 'president', 'modernLF', 'lnm']) assert.equal(actors[name], undefined)
  for (const p of periods) {
    const rows = ties[p.id]
    for (const tie of rows) {
      if (!tie.via) continue
      const dates = activeYears(tie)
      assert.equal(tie.date, spans(dates))
      assert.deepEqual(
        dates,
        [...new Set(dates)].sort((a, b) => a - b),
      )
      assert.equal(dates[0], tie.year)
      assert.ok(dates.every((y) => includesYear(p, y)))
      const numbers = (tie.source.label.match(/\d+/g) ?? []).map(Number)
      if (tie.via === 'support') {
        assert.ok(tie.against)
        const entries = numbers.map((id) => help.get(id)!)
        assert.deepEqual(
          tie.support?.map((r) => r.id),
          numbers,
        )
        for (const entry of tie.support!) {
          const record = source[entry.country].support.find((r) => r.id === entry.id)!
          assert.equal(record.year, entry.year)
          assert.equal(record.fromId, actors[tie.from])
        }
        assert.deepEqual(
          entries.map((r) => r.year),
          dates,
        )
        assert.equal(new Set(entries.map((r) => r.kinds)).size, 1)
        for (const entry of entries) {
          assert.deepEqual(
            [actors[tie.from], actors[tie.to], actors[tie.against]],
            [entry.fromId, entry.toId, entry.againstId],
          )
        }
        assert.ok(!forActor({ actor: tie.against, rows }).includes(tie))
        assert.ok(opponentSupport({ actor: tie.against, rows }).includes(tie))
      } else if (tie.via === 'events') {
        assert.deepEqual(
          tie.details?.map((d) => d.year),
          dates,
        )
        for (const d of tie.details!) {
          const [row] = events[d.year].actors.filter((r) => r[1] === numbers[0])
          assert.deepEqual(
            [actors[tie.from], actors[tie.to], d.best, d.low, d.high],
            [row[2], row[3], row[6], row[7], row[8]],
          )
        }
      } else {
        for (const year of dates) {
          const row = source.LBN.campaigns.find((r) => r.id === numbers[0] && r.year === year)!
          assert.deepEqual([[actors[tie.from]], [actors[tie.to]]], [row.aIds, row.bIds])
        }
      }
    }
  }
  const relation = ties.postwar.find((r) => r.source.label.endsWith('pair 891'))!
  assert.ok(!activeYears(relation).includes(2002))
  assert.ok(activeYears(relation).includes(2003))
  assert.equal(nearestObservation({ actor: 'hezbollah', rows: [relation], year: 2002 }), 2001)
  assert.equal(nearestObservation({ actor: 'hezbollah', rows: [relation], year: 2003 }), 2003)
})
test('Retrospective actor codes and disputed deployments attach to their exact records', () => {
  const support = all.filter((r) => r.via === 'support')
  const disputed = support.find((r) => r.views)!
  assert.equal(disputed.year, 2006)
  assert.equal(disputed.source.label, 'UCDP · ID 8638')
  assert.equal(disputed.from, 'ucdp-505')
  assert.equal(disputed.to, 'hezbollah')
  assert.equal(disputed.against, 'israel')
  assert.equal(disputed.caution, 'Disputed deployment')
  assert.match(disputed.views![0].source.href, /2006_913-EN.pdf#page=23$/)
  assert.match(disputed.views![1].source.href, /soma213.pdf#page=7$/)
  assert.equal(support.filter((r) => r.views).length, 1)
  const late = support.find((r) => r.source.label === 'UCDP · ID 10249')!
  assert.equal(late.year, 2014)
  assert.equal(late.from, 'ucdp-6815')
  assert.ok(late.caution?.includes('2017'))
  assert.equal(late.also?.href, references.groupNames)
  assert.equal(yearFor({ requested: 0, actor: 'ucdp-505', ties }), 2006)
  assert.equal(yearFor({ requested: 2008, actor: 'ucdp-505', ties }), 2008)
  assert.equal(yearFor({ requested: 0, actor: 'ucdp-505', period: 'taif', ties }), 1989)
  assert.equal(ties.border.find((r) => r.views)?.date, '21–22 Jun 2026')
  assert.equal(ties.coalitions.find((r) => r.views)?.date, '11–14 Feb 2017')
})
