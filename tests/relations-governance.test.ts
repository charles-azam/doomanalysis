import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../src/pages/atlas/relations/governance.json.ts'
import {
  allocation,
  bankFilter,
  bankState,
  banks,
  joinDate,
  rightsMap,
  rightsScale,
  sameOffice,
  type Allocation,
  type Governance,
} from '../src/model/relations/governance.ts'

const book: Governance = await GET().json()
test('Votes listed for a director do not set the full denominator. Missing representation is distinct from a separate seat', () => {
  const record: Allocation = {
    date: '2020-04-30',
    source: 'https://example.test/a.pdf#page=1',
    total: 100,
    votes: { A: 25, B: 35, C: 30 },
    seats: [
      { name: 'One', members: ['A', 'B'], page: 2 },
      { name: 'Two', members: ['C'], page: 3 },
    ],
  }
  assert.equal(allocation({ record, id: 'A' })?.share, 25)
  assert.equal(allocation({ record, id: 'A' })?.source, 'https://example.test/a.pdf#page=2')
  assert.equal(sameOffice({ record, id: 'A', partner: 'B' }), true)
  assert.equal(sameOffice({ record, id: 'A', partner: 'C' }), false)
  assert.equal(sameOffice({ record, id: 'A', partner: 'D' }), undefined)
  assert.equal(allocation({ record, id: 'D' }), undefined)
})
test('Every IMF member in the dated ledger is assigned to one eligible constituency or a documented nonparticipant group', () => {
  const counts = [5031614, 5031614, 5034311, 4996418, 5001244, 4989920, 4989920, 4991063, 4991063]
  assert.equal(Object.keys(book.joined.IMF).length, 191)
  assert.equal(book.joined.IMF.POL, '1986-06-12')
  assert.equal(book.joined.IMF.IDN, '1967-02-21')
  assert.equal(book.joined.IMF.SRB, '1992-12-14')
  assert.equal(book.joined.IMF.DZA, '1963-09-26')
  assert.equal(book.joined.IMF.DEU, '1952-08-14')
  assert.equal(book.joined.IMF.FRA, '1945-12-27')
  for (const [date, record] of Object.entries(book.annual.IMF)) {
    const year = Number(date)
    assert.equal(record.date, date + '-04-30')
    assert.equal(record.seats?.length, year >= 2025 ? 25 : 24)
    const members = record.seats!.flatMap((s) => s.members)
    assert.equal(members.length, new Set(members).size)
    assert.deepEqual(members.sort(), Object.keys(record.votes).sort())
    assert.equal(
      Object.values(record.votes).reduce((a, b) => a + b),
      counts[year - 2018],
    )
    const excluded = Object.keys(book.joined.IMF).filter(
      (id) => joinDate({ book, id, bank: 'IMF', record })!.prior && record.votes[id] == null,
    )
    assert.deepEqual(excluded.sort(), year >= 2023 ? ['AFG', 'MMR', 'VEN'] : year >= 2021 ? ['VEN'] : [])
    assert.equal(record.total == null, year === 2021)
    assert.equal(allocation({ record, id: 'FRA' })?.share == null, year === 2021)
  }
  const record = book.annual.IMF[2026]
  assert.equal(record.total, 5041052)
  assert.equal(record.votes.USA, 831394)
  assert.equal(record.votes.FRA, 203003)
  assert.equal(allocation({ record, id: 'DZA' })?.seat?.name, 'Bahador Bijani')
  assert.equal(allocation({ record, id: 'MYS' })?.seat?.name, 'Idwan Suhardi Bin Hakim')
  assert.equal(sameOffice({ record, id: 'LBN', partner: 'EGY' }), true)
  assert.equal(sameOffice({ record, id: 'LBY', partner: 'LBN' }), false)
  assert.equal(sameOffice({ record: book.annual.IMF[2018], id: 'LBY', partner: 'LBN' }), true)
  assert.equal(joinDate({ record: book.annual.IMF[2024], book, bank: 'IMF', id: 'LIE' })?.prior, false)
  assert.equal(joinDate({ record: book.annual.IMF[2025], book, bank: 'IMF', id: 'LIE' })?.prior, true)
})
test('Bank and agency totals use each member once. Historical IFC votes and the Cook Islands remain in their denominators', () => {
  const { AIIB, IBRD, IDA, IFC, MIGA } = book.annual
  assert.equal(AIIB[2026].date, '2026-12-03')
  assert.equal(AIIB[2026].total, 1136676)
  assert.equal(AIIB[2026].votes.COK, 1292)
  assert.equal(AIIB[2026].votes.CHN, 299691)
  assert.equal(AIIB[2026].votes.NRU, 1292)
  assert.equal(AIIB[2026].votes.USA, undefined)
  assert.equal(book.joined.AIIB.DZA, '2019-12-27')
  assert.deepEqual(Object.keys(AIIB[2026].votes).sort(), Object.keys(book.joined.AIIB).sort())
  assert.equal(IBRD[2026].total, 2918202)
  assert.equal(MIGA[2026].total, 221453)
  assert.equal(IDA[2026].total, 33296189)
  assert.equal(IDA[2026].date, '2026-09-30')
  assert.equal(IFC[2026].total, 25723866)
  assert.equal(IFC[2019].votes.CHN, 62571)
  assert.equal(IFC[2020].votes.CHN, 477079)
  assert.equal(IFC[2019].total, 2717494)
  assert.equal(IFC[2020].total, 20716492)
  assert.equal(
    Object.values(IFC).reduce((n, r) => n + Object.keys(r.votes).length, 0),
    3137,
  )
  let cells = 0
  for (const bank of banks) {
    const scale = rightsScale({ book, bank, absolute: false })
    const absolute = rightsScale({ book, bank, absolute: true })
    for (const record of Object.values(book.annual[bank])) {
      assert.ok(record.source.startsWith('https://'))
      const votes = Object.values(record.votes)
      cells += votes.length
      assert.ok(votes.every((v) => Number.isSafeInteger(v) && v > 0))
      assert.ok(Math.max(...votes) <= absolute.ticks.at(-1)!.value)
      if (bank !== 'IMF')
        assert.equal(
          votes.reduce((a, b) => a + b),
          record.total,
        )
      if (record.total) assert.ok((100 * Math.max(...votes)) / record.total <= scale.ticks.at(-1)!.value)
    }
  }
  assert.equal(cells, 5484)
})
test('IMF shares keep the same key across the 2021 gap and votes remain separately selectable', () => {
  const read = (year: number, unit = 'share') => rightsMap({ book, state: bankState({ requested: 'IMF', year, unit }) })
  const gap = read(2021)
  assert.equal(gap.scale.unit, '% of votes')
  assert.equal(gap.reading('FRA').row?.value, 203009)
  assert.ok(Object.keys(gap.record.votes).every((id) => gap.reading(id).value === undefined))
  for (const year of [2020, 2022]) {
    const view = read(year)
    assert.deepEqual(view.scale.ticks, gap.scale.ticks)
    assert.equal(view.reading('FRA').value, (100 * view.record.votes.FRA) / view.record.total!)
  }
  const votes = read(2021, 'votes')
  assert.equal(votes.scale.unit, 'Votes')
  assert.equal(votes.reading('FRA').value, 203009)
  assert.equal(votes.reading('VEN').value, undefined)
  assert.deepEqual(votes.scale.ticks, read(2022, 'votes').scale.ticks)
})
test('A reverse pair carries only a valid bank, unit and date, independently of the trade year', () => {
  assert.deepEqual(bankState({ requested: 'constructor', year: 1990, unit: 'none' }), {
    bank: 'IMF',
    year: 2026,
    absolute: false,
  })
  assert.equal(bankFilter({ requested: 'IFC', year: '2011', unit: 'votes' }), '&bank=IFC&bankYear=2011&rights=votes')
  assert.equal(bankFilter({ requested: 'IDA', year: '2023', unit: 'votes' }), '&bank=IDA&rights=votes')
  assert.equal(bankFilter({ requested: 'IFC', year: '2010&product=1001', unit: '' }), '&bank=IFC')
  assert.equal(bankFilter({ requested: 'AIIB&year=2004', year: '2026', unit: 'votes' }), '')
})
