import { test } from 'node:test'
import assert from 'node:assert/strict'
import { commission, indianElection, partyNames } from '../src/data/atlas/relations/india.ts'
import { asReturn, type Elections } from '../src/model/relations/politics.ts'
import {
  defaultSeat,
  indiaSelection,
  localSeats,
  partyList,
  partyName,
  reportPage,
  stateReturns,
  type India,
} from '../src/model/relations/india.ts'
import { GET } from '../src/pages/atlas/relations/india.json.ts'
import { GET as getParline } from '../src/pages/atlas/relations/parline.json.ts'

const results = GET()
const data: India = await results.json()
const entries = Object.keys(data).flatMap((state) => localSeats({ data, state }))
const source: Elections = await getParline().json()
const ipu = source.IND[0]
const national = asReturn(ipu)
const state = (party: string) => stateReturns({ data, party })
const choice = (s: string) => indiaSelection({ data, query: new URLSearchParams(s) })

test('A state with repeated independents counts each candidate separately, and the federal party total pools them', () => {
  const mock: India = {
    Punjab: [
      [
        1,
        'Sample',
        1,
        100,
        81,
        75,
        5,
        [
          ['BJP', 30],
          ['IND', 24],
          ['IND', 21],
        ],
      ],
    ],
  }
  const [a] = localSeats({ data: mock, state: 'Punjab' })
  assert.equal(a.winner, 'BJP')
  assert.equal(a.second, 'IND')
  assert.equal(a.margin, 6)
  const [ind] = stateReturns({ data: mock, party: 'IND' })
  assert.equal(ind.entered, 1)
  assert.equal(ind.votes, 45)
  assert.equal(ind.wins, 0)
  assert.equal(ind.voteShare, 60)
  assert.equal(ind.seatShare, 0)
  const [absent] = stateReturns({ data: mock, party: 'BSP' })
  assert.equal(absent.voteShare, undefined)
  assert.equal(absent.seatShare, undefined)
  assert.equal(absent.turnout, 81)
})

test('All 542 counts reconcile to the ECI and 543 seats include an unopposed member once', () => {
  assert.equal(results.status, 200)
  assert.equal(Object.keys(data).length, 36)
  assert.equal(entries.length, 543)
  assert.equal(new Set(entries.map((s) => s.state + s.number)).size, 543)
  assert.equal(ipu.key, indianElection)
  assert.equal(national.total, 543)
  assert.equal(national.denominator, 543)
  assert.equal(national.breakdown.length, 42)
  assert.equal(national.outsideVotes, 638990692 - 578259133)
  const polls = entries.flatMap((r) => (r.poll ? [r.poll] : []))
  assert.equal(polls.length, 542)
  let electors = 0,
    cast = 0,
    valid = 0,
    none = 0,
    running = 0
  for (const [number, name, page, registered, voters, base, nota, rows] of polls) {
    assert.ok(name && number > 0 && page >= 1 && page < 622)
    assert.equal(
      rows.reduce((n, r) => n + r[1], 0),
      base,
    )
    assert.ok(rows.every(([, v], i) => v > 0 && (!i || v <= rows[i - 1][1])))
    assert.ok(rows[0][1] > rows[1][1] && base + nota <= voters && voters <= registered)
    electors += registered
    cast += voters
    valid += base
    none += nota
    running += rows.length
  }
  assert.equal(running, 8359)
  assert.equal(electors, 977965560)
  assert.equal(electors + 1786287, 979751847)
  assert.equal(cast, 646420869)
  assert.equal(valid, 638990692)
  assert.equal(none, 6371839)
  assert.equal(national.voters, cast)
  assert.equal(national.registered, electors)
  assert.equal(national.record!.votes!.valid, valid)
  assert.equal(commission.none, none)
  const unopposed = entries.filter((s) => !s.poll)
  assert.deepEqual(unopposed, [
    { state: 'Gujarat', number: 24, name: 'Surat', winner: 'BJP', source: commission.surat },
  ])
  assert.equal(unopposed[0].margin, undefined)
  const gujarat = state('BJP').find((x) => x.state === 'Gujarat')!
  assert.equal(gujarat.seats, 26)
  assert.equal(gujarat.wins, 25)
  assert.equal(gujarat.entered, 26)
  assert.equal(gujarat.base, 28655853)
  assert.equal(gujarat.votes, 17990346)
})

test('Every represented group uses the party code in its own candidate rows', () => {
  for (const row of national.breakdown) {
    assert.ok(Object.hasOwn(partyNames, row.key))
    const states = state(row.key)
    assert.equal(
      states.reduce((n, s) => n + s.wins, 0),
      row.seats,
    )
    assert.equal(
      states.reduce((n, s) => n + (s.votes ?? 0), 0),
      row.raw,
    )
    assert.equal(row.vote, (100 * row.raw!) / 638990692)
    assert.equal(row.share, (100 * row.seats) / 543)
  }
  const bjp = national.breakdown.find((r) => r.key === 'BJP')!
  assert.equal(bjp.raw, 235974144)
  assert.equal(bjp.seats, 240)
  assert.equal(national.breakdown.find((r) => r.key === 'INC')!.raw, 136758952)
  assert.equal(national.breakdown.find((r) => r.key === 'IND')!.raw, 17850062)
  assert.equal(national.breakdown.find((r) => r.key === 'KEC')!.raw, 364631)
  assert.equal(
    national.breakdown.find((r) => r.key === 'KEC(M)'),
    undefined,
  )
  assert.ok(ipu.parties.some(([, name]) => name.includes('Kerala Congress (M)')))
  assert.equal(
    state('BSP').reduce((n, r) => n + (r.votes ?? 0), 0),
    13153830,
  )
  assert.equal(
    state('BSP').reduce((n, r) => n + r.wins, 0),
    0,
  )
  assert.equal(new Set(partyList).size, partyList.length)
  assert.equal(partyName('SHS'), 'Shiv Sena')
  assert.match(partyName('SHSUBT'), /Thackeray/)
  assert.equal(partyName('constructor'), 'constructor')
})

test('Direct links select a seat inside its state and source page, with no imported property names', () => {
  assert.deepEqual(choice(''), { state: 'Maharashtra', party: 'BJP', number: 27 })
  assert.deepEqual(choice('indiaState=__proto__&indiaParty=constructor&indiaSeat=0'), choice(''))
  assert.deepEqual(choice('indiaState=Kerala&indiaParty=KEC%28M%29&indiaSeat=14'), {
    state: 'Kerala',
    party: 'KEC(M)',
    number: 14,
  })
  assert.deepEqual(choice('indiaState=Gujarat&indiaSeat=24'), { state: 'Gujarat', party: 'BJP', number: 24 })
  assert.deepEqual(localSeats({ data, state: 'toString' }), [])
  const m = defaultSeat({ data, state: 'Maharashtra' })
  assert.equal(m.name, 'Mumbai North West')
  assert.equal(m.winner, 'SHS')
  assert.equal(m.second, 'SHSUBT')
  assert.equal(m.margin, 452644 - 452596)
  assert.equal(m.source, reportPage(252))
  assert.equal(Math.min(...entries.filter((s) => s.margin != null).map((s) => s.margin!)), m.margin)
  const kerala = localSeats({ data, state: 'Kerala' })[13]
  assert.equal(kerala.winner, 'KEC')
  assert.equal(kerala.second, 'KEC(M)')
  assert.equal(kerala.source, reportPage(175))
  assert.equal(kerala.margin, 364631 - 277365)
  const indore = entries.find((s) => s.name === 'INDORE')!
  assert.ok(indore.poll![6] > indore.poll![7][1][1])
  assert.equal(indore.second, 'BSP')
})
