import assert from 'node:assert/strict'
import test from 'node:test'
import { cases, docket, members, parseDisputes, records, topics, years, type Dispute } from '../src/atlas/disputes.ts'
import { byISO } from '../src/atlas/data.ts'
import { GET } from '../src/pages/disputes.csv.ts'

const filtered = (query: string, rows = cases) => records({ rows, filters: parseDisputes({ query }) })

test('joint complaints count once and co-complainants do not become opposing parties', () => {
  const mock: Dispute[] = [
    { id: 1, date: '2000-01-02', respondent: 'EGY', complainants: ['IND', 'BRA'], topic: 2, chapters: [] },
    { id: 2, date: '2001-02-01', respondent: 'IND', complainants: ['BRA'], topic: 1, chapters: ['05'] },
  ]
  assert.deepEqual(filtered('country=IND&other=BRA', mock), [mock[1]])
  assert.deepEqual(filtered('country=IND&role=filed', mock), [mock[0]])
  assert.deepEqual(filtered('country=IND&role=faced&year=2000', mock), [])
  assert.deepEqual(filtered('country=EGY&topic=2', mock), [mock[0]])
  assert.equal(filtered('country=unknown&topic=100&year=2060', mock).length, 2)
})

test('DS1 to DS427 preserve dates and all named parties in the World Bank workbook', () => {
  assert.deepEqual(cases.map(c => c.id).sort((a, b) => a - b), Array.from({ length: 427 }, (_, i) => i + 1))
  assert.equal(cases[0].date, '2011-09-20')
  assert.equal(cases.at(-1)?.date, '1995-01-10')
  assert.equal(cases.filter(c => c.complainants.length > 1).length, 7)
  assert.equal(cases.flatMap(c => c.complainants).length, 455)
  assert.equal(cases.filter(c => c.chapters.length > 0).length, 324)
  assert.equal(members.length, 61)
  assert.deepEqual(members.filter(code => !byISO[code]), ['EUN', 'TWN'])
  assert.deepEqual(years.map(year => filtered('year=' + year).length), [25, 39, 50, 41, 30, 34, 23, 37, 26, 19, 12, 20, 14, 19, 13, 17, 8])
  for (const c of cases) {
    assert.ok(topics[c.topic] && c.complainants.length && !c.complainants.includes(c.respondent))
    assert.ok(c.chapters.every(h => /^\d{2}$/.test(h)))
    assert.equal(new Set(c.chapters).size, c.chapters.length)
    assert.equal(new Set(c.complainants).size, c.complainants.length)
  }
})

test('historical party filters and product groups match known consultation requests', () => {
  assert.deepEqual(filtered('country=EGY').map(c => c.id), [327, 305, 211, 205])
  assert.deepEqual(filtered('country=EGY&other=TUR'), [
    { id: 211, date: '2000-11-06', respondent: 'EGY', complainants: ['TUR'], topic: 2, chapters: ['72'] },
  ])
  assert.equal(filtered('country=USA&role=faced').length, 113)
  assert.equal(filtered('country=USA&role=filed').length, 98)
  assert.equal(filtered('country=USA&other=EUN').length, 51)
  assert.deepEqual(filtered('country=EUN&other=ECU')[0].complainants, ['ECU', 'GTM', 'HND', 'MEX', 'USA'])
  assert.ok(!filtered('country=GTM&other=MEX').some(c => c.id === 27))
  assert.deepEqual(cases[0].chapters, ['02', '05'])
  assert.deepEqual(cases.find(c => c.id === 217)?.chapters, [])
})

test('CSV preserves one row per docket, co-complainants, official record and credit', async () => {
  const lines = (await GET().text()).trim().split('\r\n')
  assert.equal(lines.length, 428)
  const joint = lines.find(line => line.startsWith('"27",'))
  assert.ok(joint?.includes('"ECU|GTM|HND|MEX|USA","EUN"'))
  assert.ok(joint?.includes(docket(27)))
  assert.ok(joint?.includes('Bown and Reynolds') && joint.includes('CC BY 4.0'))
})
