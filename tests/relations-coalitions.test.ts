import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET, getStaticPaths } from '../src/pages/atlas/relations/coalitions/[id].json.ts'
import { GET as votes } from '../src/pages/atlas/relations/parline.json.ts'
import type { Elections } from '../src/model/relations/politics.ts'
import {
  affiliation,
  asParty,
  ballotMatches,
  cabinetEnds,
  cabinetHistory,
  cabinetKinds,
  cabinetPosition,
  coalitionHref,
  officeSeats,
  partyCatalog,
  partyFamilies,
  ppeg,
  roleLabel,
  seatNotes,
  supportSeats,
  timelineSeat,
  traceable,
  type CoalitionBook,
  type CoalitionParty,
} from '../src/model/relations/coalitions.ts'

const paths = getStaticPaths()
const archive = Object.fromEntries(paths.map(({ params, props }) => [params.id, props.book])) as Record<
  string,
  CoalitionBook
>
const pollAt = ({ id, date }: { id: string; date: string }) => {
  const row = archive[id].polls.find((p) => p.date === date)
  assert.ok(row)
  return row
}
const at = ({ id, date }: { id: string; date: string }) => {
  const book = archive[id]
  const entries = cabinetHistory(book)
  const entry = entries[cabinetPosition({ entries, cabinet: date, poll: '' })]
  assert.equal(entry.cabinet?.date, date)
  const get = (code: string) => affiliation({ entry, code, labels: book.labels })
  return { book, entries, entry, get, cabinet: entry.cabinet! }
}

test('A later parliamentary election with no cabinet keeps its own result', () => {
  const example: CoalitionBook = {
    labels: [['AA10', 'Example', null, null]],
    polls: [
      { date: '2005-04-04', seats: 8, parties: [{ key: 0, row: 1, seats: 6 }], cabinets: [] },
      {
        date: '2000-04-04',
        seats: 8,
        parties: [{ key: 0, row: 2, seats: 4 }],
        cabinets: [
          { leader: 'B', date: '2001-02-01', parties: [], kind: 'EC', ended: 'ElecParl' },
          { leader: 'A', date: '2000-04-10', seats: 4, parties: [], kind: 'SPMi', ended: 'ResPM' },
        ],
      },
    ],
  }
  const entries = cabinetHistory(example)
  assert.deepEqual(
    entries.map((row) => row.cabinet?.leader),
    ['A', 'B', undefined],
  )
  assert.equal(cabinetPosition({ entries, poll: '2000-04-04', cabinet: '' }), 1)
  assert.equal(cabinetPosition({ entries, poll: '2005-04-04', cabinet: '2000-04-10' }), 0)
  assert.equal(cabinetPosition({ entries, poll: 'bad', cabinet: 'missing' }), 2)
  assert.equal(timelineSeat({ entry: entries[2], book: example, mode: 'government', code: '' }), undefined)
  assert.equal(timelineSeat({ entry: entries[2], book: example, mode: 'largest', code: '' }), 6)
  assert.equal(timelineSeat({ entry: entries[1], book: example, mode: 'caucus', code: 'AA10' }), undefined)
  assert.equal(timelineSeat({ entry: entries[2], book: example, mode: 'caucus', code: 'AA10' }), 6)
})

test('All countries have a clean endpoint. Coverage never creates an empty result in another country', async () => {
  assert.equal(paths.length, 221)
  assert.equal(Object.keys(archive).length, paths.length)
  assert.equal(paths.filter((x) => x.props.book.polls.length).length, 73)
  for (const id of ['FRA', 'LBN', 'SWE', 'IND']) {
    const row = paths.find((p) => p.params.id === id)!
    assert.deepEqual(await GET(row).json(), archive[id])
  }
  assert.deepEqual(archive.LBN, { labels: [], polls: [] })
  const noCabinets = Object.values(archive).flatMap((book) => book.polls.filter((p) => !p.cabinets.length))
  assert.equal(noCabinets.length, 5)
  assert.equal(archive.NLD.polls[0].date, '2025-10-29')
  assert.equal(archive.NLD.polls[0].cabinets.length, 0)
  for (const url of Object.values(ppeg)) assert.ok(url.startsWith('https://'))
})

test('Every poll and combined cabinet accounts for all seats. Published office totals and counts reconcile', () => {
  let polls = 0,
    forms = 0,
    valid = 0,
    posts = 0,
    seatTotals = 0,
    raw = 0,
    merged = 0,
    roster = 0,
    support = 0,
    adjusted = 0
  for (const book of Object.values(archive)) {
    const { labels } = book
    const history = cabinetHistory(book)
    const dates = history.map((row) => row.cabinet?.date ?? row.poll.date)
    assert.deepEqual(dates, [...new Set(dates)].sort())
    const catalog = partyCatalog(book)
    const check = (parties: CoalitionParty[], seats: number) => {
      assert.equal(new Set(parties.map((p) => p.row)).size, parties.length)
      assert.equal(
        parties.reduce((n, r) => n + (r.seats ?? 0), 0),
        seats,
      )
      const sum = parties.reduce((n, r) => n + (r.vote ?? 0), 0)
      assert.ok(sum === 0 || Math.abs(100 - sum) < 0.101)
      const codes = new Set<string>()
      for (const row of parties) {
        const label = labels[row.key]
        assert.ok(label[1] && row.row >= 2)
        assert.ok(row.family == null || partyFamilies[row.family])
        if (row.estimate) assert.equal(row.votes, undefined)
        if (row.vote != null) assert.ok(row.vote >= 0 && row.vote <= 100)
        if (traceable(label[0])) {
          assert.ok(!codes.has(label[0]))
          codes.add(label[0])
        }
      }
    }
    for (const poll of book.polls) {
      polls++
      raw += poll.parties.length
      check(poll.parties, poll.seats)
      if (poll.valid != null) {
        valid++
        assert.ok(!poll.tiers)
        assert.equal(
          poll.parties.reduce((n, p) => n + p.votes!, 0),
          poll.valid,
        )
      } else assert.ok(poll.parties.every((r) => r.votes == null))
      for (const cabinet of poll.cabinets) {
        forms++
        merged += cabinet.parties.length
        check(cabinet.parties, poll.seats)
        assert.ok(
          cabinet.date >= poll.date && cabinet.leader && cabinetKinds[cabinet.kind] && cabinetEnds[cabinet.ended],
        )
        if (cabinet.register) {
          roster++
          assert.equal(cabinet.register.filter((r) => r.role === 'head').length, 1)
        } else assert.equal(cabinet.parties.filter((r) => r.role === 'head').length, 1)
        if (cabinet.posts != null) {
          posts++
          assert.equal(
            cabinet.parties.reduce((n, r) => n + r.posts!, 0),
            cabinet.posts,
          )
          if (cabinet.register)
            assert.equal(
              cabinet.register.reduce((n, r) => n + (r.posts ?? 0), 0),
              cabinet.posts,
            )
        } else assert.ok(cabinet.parties.every((r) => r.posts == null))
        if (cabinet.adjusted) {
          adjusted++
          assert.ok(seatNotes[cabinet.adjusted])
        }
        if (cabinet.seats != null) {
          seatTotals++
          if (!cabinet.adjusted) assert.equal(officeSeats(cabinet), cabinet.seats)
          assert.ok(cabinet.seats + (supportSeats(cabinet) ?? 0) <= poll.seats)
        }
        for (const row of cabinet.parties) {
          if (row.role === 'support') support++
          if (row.votes != null) assert.ok(Math.abs((100 * row.votes) / poll.valid! - row.vote!) < 0.000011)
          const [code] = labels[row.key]
          assert.equal(catalog.has(code), traceable(code))
        }
      }
    }
  }
  assert.deepEqual(
    { polls, forms, raw, merged, roster, valid, posts, seatTotals, support, adjusted },
    {
      polls: 1100,
      forms: 2044,
      raw: 12577,
      merged: 25089,
      roster: 185,
      valid: 755,
      posts: 1565,
      seatTotals: 1581,
      support: 176,
      adjusted: 19,
    },
  )
})

test('Sweden separates cabinet parties from formal support and preserves measured zeros', () => {
  const { entry, cabinet, get } = at({ id: 'SWE', date: '2022-10-18' })
  assert.equal(entry.poll.date, '2022-09-11')
  assert.equal(cabinet.seats, 103)
  assert.equal(cabinet.posts, 24)
  assert.equal(supportSeats(cabinet), 73)
  assert.equal(entry.poll.seats, 349)
  assert.equal(get('SE25')!.role, 'support')
  assert.equal(get('SE25')!.posts, 0)
  assert.equal(get('SE5')!.seats, 107)
  assert.equal(roleLabel(get('SE5')!), 'No recorded role')
  assert.equal(get('SE6')!.role, 'head')
  assert.equal(get('SE6')!.posts, 13)
  assert.deepEqual([get('SE6')!.seats, get('SE20')!.seats, get('SE18')!.seats], [68, 19, 16])
  assert.equal(
    coalitionHref({ id: 'SWE', cabinet: cabinet.date, caucus: 'SE25' }),
    '/societies/politics/?country=SWE&cabinet=2022-10-18&caucus=SE25#coalitions',
  )
  assert.equal(traceable('SE999'), false)
  assert.equal(traceable('SE998.5'), false)
  assert.equal(traceable('SE600'), true)
})

test('France’s four cabinet starts map to the same vote while ministries and roles stay separate', () => {
  const poll = pollAt({ id: 'FRA', date: '2024-06-30' })
  assert.equal(poll.seats, 577)
  assert.deepEqual(
    poll.cabinets.map((c) => [c.date, c.leader, c.seats, c.posts]),
    [
      ['2025-10-10', 'Lecornu', 186, 20],
      ['2025-09-09', 'Lecornu', 198, 17],
      ['2024-12-13', 'Bayrou', 198, 15],
      ['2024-09-05', 'Barnier', 198, 18],
    ],
  )
  const { cabinet, book, get } = at({ id: 'FRA', date: '2025-10-10' })
  assert.equal(get('FR602')!.seats, 159)
  assert.equal(get('FR602')!.posts, 11)
  assert.equal(get('FR604')!.seats, 180)
  assert.equal(get('FR604')!.posts, 0)
  assert.equal(cabinet.register?.find((r) => book.labels[r.key][0] === 'FR70')?.posts, 7)
  assert.equal(get('FR998.5')!.seats, undefined)
  assert.equal(get('FR998.5')!.posts, 5)
})

test('Do not silently substitute party, alliance or registry totals when the units differ', () => {
  const de = at({ id: 'DEU', date: '2025-05-06' })
  assert.equal(asParty({ label: de.book.labels[de.get('DE36')!.key], poll: de.entry.poll }), 'CDU/CSU')
  assert.equal(de.get('DE36')!.seats, 164 + 44)
  const india = at({ id: 'IND', date: '2024-06-09' })
  assert.equal(india.get('IN600')!.seats, 293)
  assert.equal(india.entry.poll.valid, 638990692)
  assert.ok(india.entry.poll.parties.some((r) => r.seats === 240 && r.alliance === 'National Democratic Alliance'))
  const jpn = at({ id: 'JPN', date: '2000-04-05' })
  assert.equal(jpn.cabinet.seats, 260)
  assert.equal(jpn.cabinet.alternateSeats, 281)
  const geo = at({ id: 'GEO', date: '2024-11-28' })
  assert.equal(geo.cabinet.seats, undefined)
  assert.equal(geo.cabinet.posts, undefined)
  assert.equal(geo.get('GE612')?.role, 'support')
  assert.equal(geo.cabinet.register?.find((r) => geo.book.labels[r.key][0] === 'GE612')?.role, 'head')
  const ind = at({ id: 'IND', date: '2022-07-06' })
  assert.equal(ind.cabinet.adjusted, 'withdrawal')
  assert.notEqual(officeSeats(ind.cabinet), ind.cabinet.seats)
})

test('Cross-links require an exact first or last polling day, including multi-stage voting in India', async () => {
  const ballot = (await votes().json()) as Elections
  let linked = 0
  for (const [id, book] of Object.entries(archive)) {
    for (const poll of book.polls) {
      const matches = ballot[id]?.filter((election) => ballotMatches({ election, poll })) ?? []
      assert.ok(matches.length <= 1)
      if (matches.length) linked++
    }
  }
  assert.equal(linked, 221)
  assert.equal(ballotMatches({ election: ballot.IND[0], poll: archive.IND.polls[0] }), true)
  assert.equal(ballotMatches({ election: ballot.SWE[0], poll: archive.SWE.polls[0] }), false)
  assert.equal(
    coalitionHref({ id: 'IND', poll: '2024-06-01' }),
    '/societies/politics/?country=IND&poll=2024-06-01#coalitions',
  )
})
