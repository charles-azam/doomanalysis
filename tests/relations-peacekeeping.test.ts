import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../src/pages/atlas/relations/peacekeeping.json.ts'
import {
  dutyLabel,
  filed,
  monthCount,
  monthLabel,
  monthText,
  missionScale,
  observedExamples,
  pairMissions,
  peacekeepingSources,
  rosterRecord,
  rosterYears,
  type Operations,
} from '../src/model/relations/peacekeeping.ts'

const book: Operations = await GET().json()
test('A common mission requires at least one shared month, and each month counts once per mission', () => {
  const mock: Operations = {
    A: { area: 'A', members: { 2001: { ABC: 1, XYZ: 2 }, 2002: { ABC: 13, XYZ: 7 } }, zeros: {} },
    B: { area: 'B', members: { 2002: { ABC: 1, XYZ: 1 } }, zeros: { 2001: { ABC: 1 } } },
  }
  const r = pairMissions({ book: mock, id: 'ABC', partner: 'XYZ' })
  assert.equal(r.byYear[2001], undefined)
  assert.deepEqual(r.byYear[2002], ['A', 'B'])
  assert.equal(r.rows[0].count, 2)
  assert.equal(monthText(r.rows[0].common[2002]), 'Jan, Mar')
  assert.equal(monthLabel(r.rows[0].first), 'Jan 2002')
  assert.equal(monthLabel(r.rows[0].last), 'Mar 2002')
  assert.equal(dutyLabel({ record: r, year: 2021 }), 'Ends Feb 2020')
  assert.equal(monthCount(4095), 12)
})
test('Coverage is limited to positive observations in the eligible UN windows, with explicit zeros separate', () => {
  let cells = 0,
    zeros = 0,
    waves = 0
  const contributors = new Set<string>()
  const pairs = new Set<string>()
  for (const mission of Object.values(book)) {
    for (const [key, record] of Object.entries(mission.members)) {
      const year = Number(key)
      assert.ok(rosterYears.includes(year))
      const names = Object.keys(record).sort()
      const mask = filed({ mission, year })
      if (year === 1990) assert.equal(mask & 1023, 0)
      if (year === 2020) assert.equal(mask & ~3, 0)
      waves += monthCount(mask)
      for (const [i, id] of names.entries()) {
        assert.ok(record[id] > 0 && record[id] <= 4095)
        contributors.add(id)
        cells += monthCount(record[id])
        assert.equal(record[id] & (mission.zeros[year]?.[id] ?? 0), 0)
        if (id === 'RUS') assert.ok(year >= 1992)
        if (id === 'CZE' || id === 'SVK') assert.ok(year >= 1993)
        if (id === 'SRB') assert.ok(year > 2006 || (year === 2006 && (record[id] & 63) === 0))
        for (const other of names.slice(i + 1)) if (record[id] & record[other]) pairs.add(id + other)
      }
    }
    for (const year of Object.values(mission.zeros)) for (const mask of Object.values(year)) zeros += monthCount(mask)
  }
  assert.equal(Object.keys(book).length, 56)
  assert.equal(cells, 152208)
  assert.equal(zeros, 23)
  assert.equal(waves, 5200)
  assert.equal(contributors.size, 156)
  assert.equal(pairs.size, 9005)
  assert.equal(book.MINUGUA.members[2000], undefined)
  assert.equal(book.UNPROFOR.members[1995] && filed({ mission: book.UNPROFOR, year: 1995 }) & ~7, 0)
  assert.equal(book.UNAMA, undefined)
  assert.equal(book.ONUCI, undefined)
  assert.equal(book.MINURSO.area, 'Western Sahara')
  assert.equal(book.UNMIK.area, 'Kosovo')
})
test('Coverage gaps, published zeros and unreported countries remain distinct on the map', () => {
  assert.equal(monthText(filed({ mission: book.UNIFIL, year: 2016 })), 'Jan–Oct, Dec')
  assert.equal(monthText(filed({ mission: book.UNIFIL, year: 2020 })), 'Jan–Feb')
  assert.deepEqual(rosterRecord({ mission: book.MINUSMA, id: 'FJI', year: 2015 }), {
    mask: 0,
    count: 0,
    zero: 512,
    label: 'Zero reported in Oct',
  })
  assert.equal(rosterRecord({ mission: book.UNIFIL, id: 'LBN', year: 2019 }), undefined)
  assert.equal(rosterRecord({ mission: book.UNIFIL, id: 'FRA', year: 2020 })?.count, 2)
  assert.deepEqual(
    missionScale.ticks.map((t) => t.label),
    ['0', '3', '6', '9', '12'],
  )
  assert.notEqual(missionScale.shade(0), missionScale.shade(undefined))
})
test('The two French comparisons line up under reversal, with 2026 facts kept off the historical scale', () => {
  const a = pairMissions({ book, id: 'FRA', partner: 'DEU' })
  const b = pairMissions({ book, id: 'FRA', partner: 'DZA' })
  assert.deepEqual(a, pairMissions({ book, id: 'DEU', partner: 'FRA' }))
  assert.deepEqual(b, pairMissions({ book, id: 'DZA', partner: 'FRA' }))
  assert.equal(a.rows.length, 19)
  assert.equal(a.rows.find((r) => r.code === 'UNIFIL')?.count, 160)
  assert.deepEqual(a.byYear[2019], ['MINURSO', 'MINUSMA', 'UNIFIL'])
  assert.deepEqual(b.byYear[2019], ['MONUSCO'])
  assert.equal(a.byYear[2026], undefined)
  assert.equal(b.byYear[2026], undefined)
  assert.equal(observedExamples({ id: 'FRA', partner: 'DEU' })[0]?.details.DEU.count, 186)
  assert.equal(observedExamples({ id: 'DZA', partner: 'FRA' })[0]?.details.DZA.count, 1)
  assert.equal(observedExamples({ id: 'DEU', partner: 'DZA' }).length, 0)
  assert.match(peacekeepingSources.august, /august_2026.pdf$/)
  assert.equal(pairMissions({ book, id: 'LBN', partner: 'DEU' }).latest, undefined)
})
