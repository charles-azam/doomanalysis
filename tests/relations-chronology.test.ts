import { test } from 'node:test'
import assert from 'node:assert/strict'
import { archiveNote, boundaries } from '../src/data/atlas/relations/chronology.ts'
import { agreements } from '../src/data/atlas/relations/agreements.ts'
import { diplomacy, NATO } from '../src/data/atlas/relations/diplomacy.ts'
import { archiveText } from '../src/model/relations/files.ts'
import { annualObligations, compactDuty, securityRecord, type Alliances } from '../src/model/relations/alliances.ts'
import { tradePacts, type Treaties, type Resolution, type Votes } from '../src/model/relations/pairs.ts'

const archives: Alliances = JSON.parse(archiveText('alliances'))
const deals: Treaties = JSON.parse(archiveText('treaties'))
const votes: Votes = JSON.parse(archiveText('votes'))
const register: Record<number, Resolution[]> = JSON.parse(archiveText('vote-register'))

test('Every historical defence arrow survives a change of viewing direction and names its source', () => {
  const oneWay = new Set<string>()
  let years = 0
  for (const key of Object.keys(archives.pairs)) {
    const id = key.slice(0, 3),
      partner = key.slice(3)
    const forward = securityRecord({ book: archives, id, partner })
    const backward = securityRecord({ book: archives, id: partner, partner: id })
    for (const entry of forward.records) {
      const other = annualObligations({ security: backward, year: entry.first })!
      assert.deepEqual([entry.sent, entry.received], [other.received, other.sent])
      assert.deepEqual([entry.first, entry.last, entry.documents], [other.first, other.last, other.documents])
      if (entry.sent.includes('D') === entry.received.includes('D')) continue
      oneWay.add(key)
      years += entry.last - entry.first + 1
      assert.equal(compactDuty({ ...entry, id, partner }), compactDuty({ ...other, id: partner, partner: id }))
      for (const n of entry.documents) assert.ok(agreements[n], String(n))
    }
  }
  assert.equal(oneWay.size, 16)
  assert.equal(years, 223)
  const cases: [string, number, string, string][] = [
    ['JPNUSA', 1951, 'C', 'DC'],
    ['JPNUSA', 1960, 'AC', 'DAC'],
    ['DJIFRA', 1977, '', 'D'],
    ['BHRCAN', 1991, '', 'D'],
    ['ITAMLT', 1981, 'DAC', 'NAC'],
    ['MLTLBY', 1985, 'N', 'D'],
    ['GBRCYP', 1963, 'DC', 'C'],
    ['ISRUSA', 1985, 'C', 'DC'],
    ['USAPAK', 1973, 'DC', 'C'],
  ]
  for (const [pair, year, a, b] of cases) {
    const security = securityRecord({ book: archives, id: pair.slice(0, 3), partner: pair.slice(3) })
    const entry = annualObligations({ security, year })!
    assert.deepEqual([entry.sent, entry.received], [a, b])
  }
})

test('Changes in membership, annual cutoffs and treaty terminations have distinct sources', () => {
  const nz = securityRecord({ book: archives, id: 'AUS', partner: 'NZL' })
  assert.equal(annualObligations({ security: nz, year: 1987 }), undefined)
  assert.ok(
    diplomacy({ id: 'NZL', partner: 'AUS' }).some((entry) => entry.year === 2024 && entry.text.includes('ANZUS')),
  )
  assert.equal(
    diplomacy({ id: 'USA', partner: 'NZL' }).some((entry) => entry.year === 2024),
    false,
  )
  assert.match(archiveNote({ id: 'AUS', partner: 'NZL' })!.text, /1986.*2024/)
  for (const [id, partner] of [
    ['USA', 'JPN'],
    ['NZL', 'AUS'],
    ['NZL', 'USA'],
    ['ITA', 'MLT'],
    ['CAN', 'BHR'],
    ['CZE', 'SVK'],
    ['UKR', 'RUS'],
  ]) {
    const note = archiveNote({ id, partner })!
    assert.equal(new URL(note.source).protocol, 'https:')
    assert.deepEqual(note, archiveNote({ id: partner, partner: id }))
  }
  const records = diplomacy({ id: 'RUS', partner: 'UKR' })
  assert.deepEqual(
    records.map((r) => r.year),
    [2022, 2019, 2014, 1997, 1994],
  )
  for (const [year, symbol] of [
    [2014, 'A/RES/68/262'],
    [2022, 'A/RES/ES-11/1'],
  ] as const) {
    const index = register[year].findIndex((row) => row[2] === symbol)
    const entry = records.find((r) => r.year === year)!
    assert.ok(entry.extra?.[1].endsWith(String(register[year][index][0])))
    assert.equal(votes.years[year][index][votes.members.indexOf('RUS')], 'N')
    assert.equal(votes.years[year][index][votes.members.indexOf('UKR')], 'Y')
  }
  assert.equal(
    diplomacy({ id: 'RUS', partner: 'USA' }).some((r) => r.label.includes('Budapest')),
    false,
  )
  assert.equal(
    diplomacy({ id: 'PAK', partner: 'IRN' }).some((r) => r.label.includes('Ankara')),
    false,
  )
})
test('Czechoslovak federal documents and Yugoslav signatories are separate from post-union records', () => {
  for (const id of ['AUT', 'HUN', 'FRA']) {
    assert.match(archiveNote({ id, partner: 'CZE' })!.text, /Czechoslovak/)
    const security = securityRecord({ book: archives, id, partner: 'CZE' })
    assert.ok(security.cooperation.every((r) => r.signed >= '1993'))
  }
  const bilateral = securityRecord({ book: archives, id: 'CZE', partner: 'SVK' })
  assert.equal(bilateral.documents.find((r) => r.n === 4370)?.start, '1992-11-23')
  assert.ok(diplomacy({ id: 'CZE', partner: 'SVK' }).some((e) => e.year === 1993 && e.text.includes('1 July')))
  const serbia = Object.keys(deals.pairs).filter((pair) => pair.slice(0, 3) === 'SRB' || pair.slice(3) === 'SRB')
  const records = serbia.flatMap((pair) => tradePacts({ book: deals, id: pair.slice(0, 3), partner: pair.slice(3) }))
  assert.equal(records.filter((r) => r.predecessor).length, 15)
  assert.ok(records.filter((r) => r.key === 317).every((r) => r.first === 2007 && r.predecessor))
  assert.equal(records.find((r) => r.key === 224)?.first, 2006)
  assert.equal(tradePacts({ book: deals, id: 'KOR', partner: 'EGY' }).find((r) => r.key === 317)?.first, 1973)
})
test('UN voting windows keep distinct predecessor codes and identify sources where a seat persisted', () => {
  const observed = (id: string, year: number) =>
    votes.years[year]?.filter((s) => s[votes.members.indexOf(id)] !== '-').length ?? 0
  for (const [id, year] of [
    ['DEU', 1990],
    ['RUS', 1992],
    ['CZE', 1993],
    ['SVK', 1993],
    ['SRB', 2006],
    ['MNE', 2006],
    ['TZA', 1965],
  ] as const) {
    assert.ok(observed(id, year))
    assert.equal(observed(id, year - 1), 0)
    assert.ok(boundaries({ id, partner: 'USA', year: year - 1 }).some((n) => n.voting))
  }
  for (const id of ['BLR', 'UKR', 'CHN', 'IND']) assert.ok(observed(id, 1946))
  for (const year of [1958, 1959, 1960]) {
    assert.equal(observed('SYR', year), 0)
    assert.ok(observed('EGY', year))
    assert.equal(boundaries({ id: 'SYR', partner: 'EGY', year }).length, 1)
  }
  assert.ok(observed('SYR', 1961))
  assert.equal(boundaries({ id: 'SYR', partner: 'USA', year: 1962 }).length, 0)
  assert.equal(boundaries({ id: 'TWN', partner: 'CHN', year: 1971 }).length, 1)
  assert.equal(boundaries({ id: 'TWN', partner: 'CHN', year: 1972 }).length, 0)
  assert.equal(boundaries({ id: 'DZA', partner: 'DEU', year: 1960 }).length, 2)
  assert.equal(boundaries({ id: 'DZA', partner: 'DEU', year: 1991 }).length, 0)
})

test('Every NATO pair distinguishes the ATOP signature year from formal membership', () => {
  const cohorts: Record<number, number> = {}
  const checks: Record<number, [string, string]> = {
    1951: ['1951-10-22', '1952-02-18'],
    1954: ['1954-10-23', '1955-05-06'],
    1981: ['1981-12-10', '1982-05-30'],
    1997: ['1997-12-16', '1999-03-12'],
    2003: ['2003-03-26', '2004-03-29'],
  }
  for (const [pair, records] of Object.entries(archives.pairs)) {
    const id = pair.slice(0, 3),
      partner = pair.slice(3)
    const { accession } = securityRecord({ book: archives, id, partner })
    const first = records.find((r) => r[4].includes(3180))?.[0]
    if (first == null) {
      assert.equal(accession, undefined)
      continue
    }
    cohorts[first] = (cohorts[first] ?? 0) + 1
    const legal = Math.max(NATO.get(id)!, NATO.get(partner)!)
    assert.equal(diplomacy({ id, partner }).find((n) => n.label === 'Both in NATO')?.year, legal)
    if (first === 1949) {
      assert.equal(legal, first)
      assert.equal(accession, undefined)
      continue
    }
    assert.ok(accession)
    assert.deepEqual([accession.signed, accession.joined], checks[first])
    assert.equal(Number(accession.joined.slice(0, 4)), legal)
    assert.equal(new URL(accession.source).hostname, 'www.nato.int')
    assert.deepEqual(securityRecord({ book: archives, id: partner, partner: id }).accession, accession)
  }
  assert.deepEqual(cohorts, { 1949: 66, 1951: 25, 1954: 14, 1981: 15, 1997: 51, 2003: 154 })
})
