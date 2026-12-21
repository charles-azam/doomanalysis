import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import { GET } from '../src/pages/atlas/society/access.json.ts'
import {
  accessFor,
  atYear,
  matchElsewhere,
  regional,
  roles,
  timeWindow,
  type ExecutiveBook,
  type Group,
} from '../src/model/society/executive.ts'

const source = book<ExecutiveBook>({ name: 'executive' })
const lookup = (id: string, q = '') => accessFor({ book: source, id, query: new URLSearchParams(q) })

test('a gap between two dated political records is not a recorded absence of influence', () => {
  const record: Group = {
    name: 'Example',
    matches: [],
    periods: [
      { start: 1992, end: 2000, status: 'POWERLESS', regional: true, umbrella: null },
      { start: 2003, end: 2010, status: 'DOMINANT', regional: null, umbrella: null },
    ],
  }
  assert.equal(atYear({ record, year: 2000 })?.regional, true)
  assert.equal(atYear({ record, year: 2001 }), undefined)
  assert.equal(atYear({ record, year: 2003 })?.regional, null)
  assert.equal(regional(null), '—')
  assert.equal(regional(false), 'No')
  assert.equal(regional(true), 'Yes')
})

test('the isolated EPR adaptation carries its own terms, provenance and only the political records', async () => {
  const response = GET()
  const result = (await response.json()) as ExecutiveBook
  assert.match(result.credit.license, /by-nc-sa\/4.0/)
  assert.match(result.credit.authors, /Rüegger/)
  assert.match(response.headers.get('Link') ?? '', /by-nc-sa/)
  assert.match(result.credit.csv, /EPR-2021.csv/)
  assert.match(result.credit.matches, /TEK-2021.csv/)
  assert.doesNotMatch(JSON.stringify(result), /"(?:size|population|shares?)":/)
  assert.equal(Object.keys(result.states).length, 181)
  const atlas = new Set(profiles().map((p) => p.params.id))
  const places = Object.values(result.states)
    .map((state) => state.place)
    .filter((s): s is string => s !== null)
  assert.equal(places.length, 174)
  assert.equal(new Set(places).size, 174)
  assert.ok(places.every((id) => atlas.has(id)))
})

test('all periods are inclusive, within source years and unambiguous per source group', () => {
  const groupIds = new Set()
  const codes = new Set()
  let periods = 0,
    years = 0,
    matches = 0
  for (const state of Object.values(source.states)) {
    const span = timeWindow({ state })
    assert.equal(span.end === 2021, !!state.place)
    for (const [id, group] of Object.entries(state.groups)) {
      assert.equal(groupIds.has(id), false)
      groupIds.add(id)
      let earlier = 1945
      matches += group.matches.length
      for (const tek of group.matches) codes.add(tek)
      for (const period of group.periods) {
        periods++
        assert.ok(period.start > earlier && period.start <= period.end && period.end <= 2021)
        assert.ok(period.status in roles)
        earlier = period.end
        years += period.end - period.start + 1
      }
    }
  }
  assert.deepEqual([groupIds.size, periods, years, matches, codes.size], [893, 4339, 47545, 643, 167])
  assert.equal(Object.keys(source.labels).length, 144)
  assert.ok(Object.keys(source.labels).every((code) => codes.has(code)))
})

test('Lebanon’s interruption separates two different executive assessments', () => {
  const prior = lookup('LBN', 'accessYear=1975')!
  const middle = lookup('LBN', 'accessYear=1989')!
  const after = lookup('LBN', 'accessYear=1992&accessGroup=66002000')!
  assert.equal(prior.active.filter((r) => r.period?.status === 'SENIOR PARTNER').length, 2)
  assert.ok(middle.unassessed)
  assert.equal(middle.active.length, 11)
  assert.ok(middle.active.every((r) => r.period?.start === 1976 && r.period.end === 1991))
  assert.equal(after.active.filter((r) => r.period?.status === 'SENIOR PARTNER').length, 3)
  assert.equal(after.visible.length, 1)
  assert.equal(after.focus?.name, 'Druze')
  assert.equal(after.focus?.period?.status, 'JUNIOR PARTNER')
  assert.equal(lookup('SLE', 'accessYear=1995')?.unassessed, true)
  assert.equal(lookup('SLE', 'accessYear=2000')?.unassessed, true)
  assert.equal(lookup('SLE', 'accessYear=1997')?.unassessed, false)
})

test('an original state appears under its own name with no reassignment of predecessor observations', () => {
  assert.equal(lookup('CZE', 'accessYear=1970')?.span.start, 1993)
  assert.equal(lookup('CZE', 'accessState=315&accessYear=1970')?.state.name, 'Czechoslovakia')
  assert.equal(lookup('CZE', 'accessState=315&accessYear=1970')?.state.place, null)
  assert.equal(lookup('SRB', 'accessState=345&accessYear=2000')?.state.name, 'Yugoslavia')
  assert.equal(lookup('CHE', 'accessState=345&accessYear=2050')?.year, 2021)
  assert.equal(lookup('CHE', 'accessState=345&accessYear=2050')?.selected, '225')
  assert.equal(lookup('MAF'), undefined)
  assert.equal(lookup('DNK')?.inactive, true)
  assert.equal(lookup('SWE')?.inactive, true)
  assert.ok(lookup('CHE')?.active.every((r) => r.period?.regional))
})

test('TEK cross-references require an exact source ID and a dated EPR entry in each place', () => {
  const basques = lookup('FRA', 'accessGroup=22002000&accessYear=2021')!
  const list = matchElsewhere({ book: source, selected: basques.selected, group: basques.focus!, year: 2021 })
  assert.equal(list[0].label, 'Basques')
  assert.equal(list[0].peers.length, 1)
  assert.equal(list[0].peers[0].place, 'ESP')
  assert.equal(list[0].peers[0].period.end, 2021)
  assert.deepEqual(matchElsewhere({ book: source, selected: basques.selected, group: basques.focus!, year: 2023 }), [])
  const druze = lookup('LBN', 'accessGroup=66002000')!
  const peers = matchElsewhere({ book: source, selected: druze.selected, group: druze.focus!, year: 2021 })[0]
  assert.equal(peers.label, 'Druze')
  assert.equal(peers.code, '307')
  assert.deepEqual(peers.peers.map((p) => p.place).sort(), ['ISR', 'SYR'])
})
