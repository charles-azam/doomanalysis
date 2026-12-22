import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../src/pages/atlas/relations/alliances.json.ts'
import {
  annualObligations,
  compactDuty,
  confidenceLevels,
  cooperationLabels,
  dateLabel,
  dutyText,
  securityRecord,
  type Alliances,
} from '../src/model/relations/alliances.ts'
import { agreements } from '../src/data/atlas/relations/agreements.ts'

const book: Alliances = await GET().json()
test('An asymmetric agreement stays one-way when a visitor reverses the pair', () => {
  const source: Alliances = {
    pairs: {
      AAABBB: [
        [1971, 1972, 'D', '', [1]],
        [1973, 1973, 'D', '', [1, 2]],
        [1975, 1976, 'D', '', [1]],
      ],
    },
    documents: {
      1: { bilateral: true, secondary: false, start: '1971-01-01' },
      2: { bilateral: false, secondary: true, start: '1963-05-01' },
    },
    cooperation: {},
  }
  const security = securityRecord({ book: source, id: 'BBB', partner: 'AAA' })
  assert.equal(security.changes.length, 2)
  assert.deepEqual(security.changes[0], { first: 1971, last: 1973, sent: '', received: 'D' })
  assert.equal(security.documents[0].dates, '1971–1973, 1975–1976')
  assert.equal(annualObligations({ security, year: 1974 }), undefined)
  assert.equal(compactDuty({ ...security.changes[0], id: 'BBB', partner: 'AAA' }), 'AAA → BBB')
  assert.equal(dutyText(''), 'No direct pledge coded')
})

test('All ATOP links have a dated source, both directions, and explicit observation limits', () => {
  assert.equal(Object.keys(book.pairs).length, 2493)
  assert.equal(Object.keys(book.documents).length, 386)
  assert.equal(Object.values(book.documents).filter((d) => d.secondary).length, 28)
  let total = 0,
    defence = 0,
    reciprocal = 0,
    documents = 0,
    linked = 0
  const places = new Set<string>()
  const touched = new Set<number>()
  for (const [pair, records] of Object.entries(book.pairs)) {
    const a = pair.slice(0, 3),
      b = pair.slice(3)
    assert.ok(a < b)
    places.add(a)
    places.add(b)
    let previous = 1945
    for (const [first, last, sent, received, ids] of records) {
      assert.ok(first > previous && last >= first && last <= 2003)
      previous = last
      const years = last - first + 1
      total += years * 2
      for (const flags of [sent, received]) {
        assert.match(flags, /^D?O?N?A?C?$/)
        if (flags.includes('D')) defence += years
      }
      if (sent.includes('D') && received.includes('D')) reciprocal += years
      assert.equal(ids.length, new Set(ids).size)
      for (const id of ids) {
        const row = book.documents[id]
        assert.ok(row && Date.parse(row.start) && Number(row.start.slice(0, 4)) <= first)
        touched.add(id)
        documents += years
        if (agreements[id]) linked += years
      }
    }
  }
  assert.equal(places.size, 177)
  assert.equal(total, 115508)
  assert.equal(defence, 74673)
  assert.equal(reciprocal, 37225)
  assert.equal(touched.size, 386)
  assert.ok(linked / documents > 0.94)
  for (const [id, [title, url]] of Object.entries(agreements)) {
    assert.ok(touched.has(Number(id)) && title)
    if (url) assert.match(url, /^https:\/\//)
  }
})

test('Protocol dates remain separate from legal accession and bilateral coverage', () => {
  const security = securityRecord({ book, id: 'FRA', partner: 'DEU' })
  const nato = security.documents.find((r) => r.n === 3180)!
  assert.equal(dateLabel(nato.start), '4 Apr 1949')
  assert.equal(nato.dates, '1954–2003')
  assert.equal(annualObligations({ security, year: 1953 }), undefined)
  assert.equal(annualObligations({ security, year: 1954 })?.sent, 'DAC')
  assert.equal(annualObligations({ security, year: 2003 })?.documents.length, 5)
  assert.equal(annualObligations({ security, year: 2004 }), undefined)
  assert.equal(annualObligations({ security, year: 2025 }), undefined)
  assert.deepEqual(securityRecord({ book, id: 'DZA', partner: 'FRA' }).documents, [])
  const japan = securityRecord({ book, id: 'JPN', partner: 'USA' })
  assert.equal(annualObligations({ security: japan, year: 1962 })?.received, 'DAC')
  assert.equal(annualObligations({ security: japan, year: 1962 })?.sent, 'AC')
  const lebanon = securityRecord({ book, id: 'LBN', partner: 'SYR' })
  assert.equal(lebanon.documents.find((r) => r.n === 4030)?.start, '1991-05-22')
})

test('Treaty-sourced cooperation keeps ambiguous classifications visible and omits conflicting records', () => {
  const files = Object.values(book.cooperation).flat()
  assert.equal(files.length, 1163)
  assert.equal(new Set(files.map((r) => r.code)).size, 1163)
  assert.equal(Object.keys(book.cooperation).length, 817)
  assert.deepEqual(
    files
      .filter((r) => !r.source)
      .map((r) => r.code)
      .sort(),
    ['DCADv1.0-0066', 'DCADv1.0-0230'],
  )
  for (const r of files) {
    assert.ok(r.code && confidenceLevels[r.confidence] && cooperationLabels[r.category])
    assert.ok(r.signed >= '1980' && r.signed <= '2010-12-31')
    assert.ok(Number.isFinite(Date.parse(r.signed)))
    const precision = Math.min(r.effective.length, r.signed.length)
    assert.ok(r.effective.slice(0, precision) >= r.signed.slice(0, precision))
  }
  assert.ok(
    files.every(
      (r) =>
        !['0108', '0297', '0110', '0292', '0688', '1221', '1632', '0501', '0789', '0803'].includes(r.code.slice(-4)),
    ),
  )
  assert.equal(files.find((r) => r.code.endsWith('1009'))?.effective, '')
  const france = securityRecord({ book, id: 'FRA', partner: 'RUS' })
  assert.deepEqual(
    france.cooperation.map((r) => r.category),
    ['DCA', 'DIC'],
  )
  assert.ok(france.cooperation.every((r) => r.signed === '1994-02-04'))
  assert.equal(dateLabel('1992'), '1992')
  assert.equal(dateLabel(''), '—')
})
