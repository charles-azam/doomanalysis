import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { archiveText } from '../src/model/relations/files.ts'
import {
  agreement,
  cantons,
  cantonsByRegion,
  decision,
  groups,
  party,
  partyRows,
  positions,
  proposalTitle,
  referendumScale,
  result,
  selection,
  swissSources,
  swissvotesLink,
  voteSource,
  type Proposal,
  type SwissBook,
} from '../src/model/relations/switzerland.ts'
import type { RegionalBook } from '../src/model/society/regions.ts'
import { GET } from '../src/pages/atlas/relations/switzerland.json.ts'
import { asReturn, type Elections } from '../src/model/relations/politics.ts'

test('A proposal can obtain a popular majority but lack the cantonal majority. A tied cantonal tally falls short.', () => {
  const vote: Proposal = {
    number: 1,
    date: '2020-03-01',
    title: 'Example',
    kind: 1,
    cantonRule: true,
    positions: '',
    chambers: [null, null, null, null],
    returns: { CH: [77, 43, 122, 175], ZH: [69, 31, 102, 140], BS: [4, 6, 10, 17], BL: [4, 6, 10, 18] },
  }
  const d = decision(vote)
  assert.equal(d.home.share, (100 * 77) / 120)
  assert.equal(d.home.turnout, (100 * 122) / 175)
  assert.equal(d.type, 'popular')
  assert.equal(d.yes, 1)
  assert.equal(d.weight, 2)
  assert.equal(d.passed, false)
  assert.equal(decision({ ...vote, cantonRule: false, kind: 2 }).passed, true)
  assert.equal(result({ vote, code: 'FR' }), undefined)
  const historical = decision({ ...vote, valid: { CH: 158, ZH: 140, BS: 10, BL: 10 } })
  assert.equal(historical.type, 'neither')
  assert.equal(historical.home.base, 158)
})
const book: SwissBook = JSON.parse(archiveText('switzerland'))
const selected = (n: number) => book.votes.find((v) => v.number === n)!
const ballots = book.votes.map(decision)
test('The published Swiss route carries every displayed vote and the 26 map codes join unambiguously', async () => {
  const source = await GET().json()
  assert.deepEqual(source, book)
  const regions: RegionalBook = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/society/regions.json.gz')).toString('utf8'),
  )
  assert.equal(regions.CHE.areas.length, 26)
  assert.deepEqual(regions.CHE.areas.map((area) => area.id).sort(), Object.values(cantons).sort())
  for (const area of regions.CHE.areas) assert.equal(cantons[cantonsByRegion[area.id]], area.id)
  const key = referendumScale()
  assert.deepEqual(
    key.ticks.map((t) => t.label),
    ['0%', '25%', '50%', '75%', '100%'],
  )
  assert.equal(key.position(50), 0.5)
  assert.notEqual(key.shade(0), key.shade(undefined))
  assert.notEqual(key.shade(49), key.shade(51))
  for (const url of Object.values(swissSources)) assert.equal(new URL(url).protocol, 'https:')
  const query = (params: string) => selection({ book, query: new URLSearchParams(params) })
  assert.deepEqual(query('proposal=5960&canton=ge&align=p-sps&council=2011'), {
    number: 5960,
    canton: 'GE',
    group: 'p-sps',
    year: 2011,
  })
  assert.deepEqual(query('proposal=6823&canton=__proto__&align=constructor&council=2012'), {
    number: 6360,
    canton: 'ZH',
    group: 'p-svp',
    year: 2023,
  })
})
test('All 709 federal proposals sum to their exact national results, even in the 103 Swissvotes discrepancies', () => {
  assert.equal(book.votes.length, 709)
  assert.equal(new Set(book.votes.map((v) => v.number)).size, 709)
  assert.equal(book.votes[0].date, '1866-01-14')
  assert.equal(book.votes.at(-1)?.date, '2026-11-29')
  assert.equal(book.votes.filter((v) => v.original).length, 103)
  assert.equal(book.votes.filter((v) => v.valid).length, 24)
  assert.equal(book.votes.filter((v) => v.provisional).length, 6)
  assert.equal(book.votes.filter((v) => v.returns.CH[2] != null).length, 641)
  let total = 0
  for (const { vote, yes, weight, home, regional, passed } of ballots) {
    const before = vote.date < '1979'
    assert.equal(Boolean(vote.returns.JU), !before)
    assert.equal(weight, before ? 22 : 23)
    assert.ok(home.share > 0 && home.share < 100)
    assert.equal(passed, home.accepted && (!vote.cantonRule || regional))
    assert.ok(yes >= 0 && yes <= weight)
    assert.ok(proposalTitle(vote).trim())
    assert.match(swissvotesLink(vote), /^https:\/\/swissvotes\.ch\/vote\/\d+\.\d{2}$/)
    assert.equal(vote.provisional ?? false, voteSource(vote) !== swissSources.votes)
    const codes = Object.keys(vote.returns).filter((z) => z !== 'CH')
    assert.equal(codes.length, before ? 25 : 26)
    total += codes.length
    for (const [i, n] of vote.returns.CH.entries()) {
      if (n != null)
        assert.equal(
          codes.reduce((sum, z) => sum + vote.returns[z][i]!, 0),
          n,
        )
      else assert.ok(vote.date < '1910')
    }
    if (vote.original) assert.notDeepEqual(vote.original, [home.yes, home.no])
    if (vote.valid)
      assert.equal(
        codes.reduce((s, z) => s + vote.valid![z], 0),
        vote.valid.CH,
      )
  }
  assert.equal(total, 18132)
})
test('Dated changes retain the double-majority rule, the 2019 annulment and the provisional count', () => {
  assert.equal(ballots.filter((d) => d.vote.cantonRule).length, 485)
  assert.deepEqual(
    ballots.filter((d) => d.type === 'popular').map((d) => d.vote.number),
    [20, 1741, 2230, 2340, 2460, 3130, 4100, 4110, 5670, 6360],
  )
  assert.deepEqual(
    ballots.filter((d) => d.type === 'regional').map((d) => d.vote.number),
    [700, 1800, 4910, 5960],
  )
  assert.deepEqual(
    ballots.filter((d) => d.annulled).map((d) => d.vote.number),
    [5960],
  )
  assert.equal(decision(selected(1910)).passed, false)
  assert.equal(decision(selected(2240)).passed, true)
  assert.equal(decision(selected(2240)).yes, 15.5)
  assert.equal(decision(selected(2460)).yes, 11)
  assert.equal(decision(selected(2460)).regional, false)
  const migration = decision(selected(5800))
  assert.equal(migration.fullYes + migration.halfYes, 17)
  assert.equal(migration.halfYes, 5)
  assert.equal(migration.yes, 14.5)
  const business = decision(selected(6360))
  assert.equal(business.yes, 8.5)
  assert.deepEqual(business.vote.returns.CH, [1299129, 1261680, 2584840, 5495345])
  assert.equal(business.home.share.toFixed(2), '50.73')
  assert.equal(business.home.turnout!.toFixed(2), '47.04')
  assert.deepEqual(
    book.votes.filter((v) => v.exceptions).map((v) => [v.number, v.exceptions]),
    [
      [1262, ['NE']],
      [3111, ['GR']],
    ],
  )
  for (const v of book.votes.filter((v) => v.exceptions)) {
    assert.equal(decision(v).passed, decision({ ...v, exceptions: undefined }).passed)
  }
  assert.equal(decision(selected(1741)).home.share.toFixed(2), '50.24')
  assert.equal(selected(6930).published, 54.29)
  assert.equal(decision(selected(6930)).home.share.toFixed(2), '54.30')
  assert.equal(decision(selected(6930)).type, 'single')
})
test('Group agreement counts paired recommendations since 1971 and omits blanks, free votes and out-of-period groups', () => {
  const vote = selected(6360)
  assert.deepEqual(Object.keys(groups), book.groups)
  for (const v of book.votes) {
    assert.equal(v.positions.length, book.groups.length)
    for (const c of v.positions) assert.ok(positions[c])
  }
  const rows = agreement({ book, vote, group: 'p-svp' })
  const other = rows.find((r) => r.code === 'p-sps')!
  assert.equal(other.same, 138)
  assert.equal(other.compared, 444)
  assert.equal(other.label, 'Yes')
  assert.equal(rows.find((r) => r.code === 'p-svp')!.label, 'No')
  assert.equal(rows.find((r) => r.code === 'nr-pos')!.roll, '88–108')
  assert.equal(rows.find((r) => r.code === 'sr-pos')!.roll, '13–30')
  for (const [i, group] of book.groups.entries()) {
    const comparison = agreement({ book, vote, group })
    for (const [j, row] of comparison.entries()) {
      const overlap = book.votes.filter(
        (v) => v.date >= '1971' && i !== j && /^[12]{2}$/.test(v.positions[i] + v.positions[j]),
      )
      assert.equal(row.compared, overlap.length)
      assert.equal(row.same, overlap.filter((v) => v.positions[i] === v.positions[j]).length)
      if (i === j || overlap.length === 0) assert.equal(row.share, undefined)
      else assert.ok(row.share != null && row.share <= 100)
    }
  }
})
test('Fourteen elections reconcile seats, mergers and cabinet party changes without inventing missing votes', () => {
  assert.equal(Object.keys(book.parliament).length, 14)
  let regions = 0
  for (const [label, poll] of Object.entries(book.parliament)) {
    const year = Number(label)
    assert.equal(Object.values(poll.cabinet).flat().length, 7)
    const byParty = new Map<string, number>()
    for (const [code, rows] of Object.entries(poll.regions)) {
      if (code === 'CH') continue
      regions++
      for (const [key, [share, seats, women]] of Object.entries(rows)) {
        assert.ok(party[key] && women <= seats)
        if (share != null) assert.ok(share >= 0 && share <= 100)
        const group = year >= 2011 && key === '5' ? '1' : key
        byParty.set(group, (byParty.get(group) ?? 0) + seats)
      }
    }
    assert.equal(
      [...byParty.values()].reduce((s, n) => s + n, 0),
      200,
    )
    for (const [k, r] of Object.entries(poll.regions.CH)) assert.equal(byParty.get(k), r[1])
  }
  assert.equal(regions, 362)
  assert.equal(book.parliament[2007].cabinet['4'].length, 2)
  assert.equal(book.parliament[2011].cabinet['32'][0], 'Eveline Widmer-Schlumpf')
  assert.equal(book.parliament[2019].cabinet['2'][0], 'Viola Amherd')
  assert.equal(book.parliament[2023].cabinet['34'][0], 'Viola Amherd')
  const current = partyRows({ book, year: 2023, canton: 'BS' })
  assert.equal(current.rows.find((r) => r.code === '5')?.elected, 1)
  assert.equal(current.rows.find((r) => r.code === '5')?.members, undefined)
  assert.equal(current.rows.find((r) => r.code === '1')?.members, 28)
  assert.equal(current.rows.find((r) => r.code === '4')?.share, 27.93)
  const missing = partyRows({ book, year: 1999, canton: 'BE' }).rows.find((r) => r.code === '12')
  assert.equal(missing?.local, null)
  assert.equal(missing?.elected, 1)
  const parline: Elections = JSON.parse(archiveText('parline'))
  const summary = asReturn(parline.CHE.find((e) => e.key === 'CH-LC01-E20231022')!)
  const top = summary.breakdown.flatMap((r) => (r.vote != null ? [r.vote] : [])).sort((a, b) => b - a)
  assert.deepEqual(
    current.rows
      .map((r) => Math.round((r.share ?? 0) * 10) / 10)
      .sort((a, b) => b - a)
      .slice(0, 5),
    top,
  )
})
