import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../src/pages/atlas/relations/multilateral.json.ts'
import { countryRecord, tradeMilestones, tradeKeys, wto, type TradeBook } from '../src/model/relations/multilateral.ts'
import { initialPartner } from '../src/model/relations/pairs.ts'
import { changePlace } from '../src/model/atlas-sections.ts'

test('A common date does not imply a common trade instrument', () => {
  const book: TradeBook = {
    credit: { source: 'test', terms: '', register: 'https://example.test/ledger', gatt: '', tunisia: '', check: '' },
    records: {
      XXX: { page: '/x', joined: '1995-01-01', customs: ['2017-02-22', 21, 4] },
      YYY: { page: '/y', joined: '1995-01-01', customs: ['2017-02-22', 22, 5] },
    },
  }
  const { events } = tradeMilestones({ book, id: 'XXX', partner: 'YYY' })
  assert.equal(events[1995].length, 2)
  assert.equal(events[2017].length, 2)
  assert.ok(events[2017][0].source !== events[2017][1].source)
  assert.deepEqual(tradeMilestones({ book, id: 'ZZZ', partner: 'AAA' }), { rows: [], events: {} })
})

test('Choosing another home country keeps a requested trade partner or exchanges sides', () => {
  const url = new URL('https://example.test/societies/relations/?country=FRA&partner=DZA&year=1987&product=1001')
  const available = ['DZA', 'LBN', 'FRA', 'DEU']
  for (const [id, expected] of [
    ['LBN', 'DZA'],
    ['DZA', 'FRA'],
    ['FRA', 'DZA'],
  ]) {
    const { searchParams } = changePlace({ url, id })
    assert.equal(
      initialPartner({ id, available, requested: searchParams.get('partner') ?? '', goods: { flows: {}, mirror: [] } }),
      expected,
    )
    assert.equal(searchParams.get('year'), '1987')
    assert.equal(searchParams.get('product'), '1001')
  }
})

const book: TradeBook = await GET().json()
test('Every member and working party has a dated profile, with historical GATT names separated from successor claims', () => {
  const rows = Object.values(book.records)
  assert.equal(rows.length, 188)
  assert.equal(new Set(rows.map((r) => r.page)).size, 188)
  assert.deepEqual(
    tradeKeys.map((key) => rows.filter((r) => r[key]).length),
    [127, 22, 166, 135, 99],
  )
  for (const row of rows) {
    assert.ok(!!row.talks !== !!row.joined)
    if (row.gatt) assert.ok(row.joined && row.gatt < row.joined)
    for (const [key, threshold] of [
      ['customs', '2017-02-22'],
      ['fisheries', '2025-09-15'],
    ] as const) {
      const effect = row[key]?.[0]
      if (effect) assert.ok(effect >= threshold && row.joined && effect >= row.joined)
    }
  }
  assert.equal(book.records.TUN.gatt, '1990-08-19')
  assert.equal(book.records.COD.gatt, '1971-09-11')
  assert.equal(book.records.TWN.joined, '2002-01-01')
  assert.equal(book.records.LBN.talks, '1999-04-14')
  assert.equal(book.records.DZA.talks, '1987-06-17')
  assert.equal(book.records.DZA.joined, undefined)
  assert.deepEqual(Object.keys(countryRecord({ book, id: 'DZA' })), ['talks'])
  assert.equal(countryRecord({ book, id: 'COD' }).gatt?.note, 'Zaire')
  assert.equal(countryRecord({ book, id: 'TUN' }).gatt?.source, book.credit.tunisia)
  assert.equal(countryRecord({ book, id: 'SRB' }).gatt, undefined)
})
test('EU participation counts once on a pair timeline, UK continuity and later deposits have individual sources', () => {
  const comparison = tradeMilestones({ book, id: 'FRA', partner: 'DEU' })
  assert.equal(comparison.events[1995].length, 2)
  assert.deepEqual(comparison.events[2017], [
    { label: 'EU · Trade facilitation', source: book.credit.register + '#page=120' },
  ])
  assert.equal(comparison.events[2025].length, 1)
  const countries = Object.keys(book.records)
    .filter((id) => id !== 'EEC')
    .map((id) => countryRecord({ book, id }))
  assert.equal(countries.filter((c) => c.customs).length, 161)
  assert.equal(countries.filter((c) => c.fisheries).length, 125)
  assert.equal(countries.filter((c) => c.customs?.note === 'EU instrument').length, 27)
  const talks = tradeMilestones({ book, id: 'FRA', partner: 'DZA' })
  assert.ok(talks.events[1987][0].label.includes('GATT period'))
  assert.equal(talks.rows.find((r) => r.key === 'joined')?.second, undefined)
  assert.ok(talks.events[2017][0].label.includes('EU instrument'))
  assert.equal(countryRecord({ book, id: 'GBR' }).customs?.date, '2021-01-01')
  assert.equal(countryRecord({ book, id: 'GBR' }).customs?.notice, 1501)
  assert.equal(countryRecord({ book, id: 'VUT' }).fisheries?.date, '2026-11-23')
  assert.equal(countryRecord({ book, id: 'AGO' }).fisheries?.date, '2026-12-04')
  assert.equal(countryRecord({ book, id: 'AGO' }).fisheries?.source, wto.accepts)
})
