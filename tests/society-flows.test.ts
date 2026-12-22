import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import {
  annualSettings,
  flowBreaks,
  flowFile,
  flowPair,
  movementScale,
  pairCamera,
  splitCoverage,
  totals,
  valueOf,
  type FlowBook,
  type FlowPublication,
} from '../src/model/society/flows.ts'
import { GET } from '../src/pages/atlas/society/flows.json.ts'

test('European pairs mount within view and can return to the global map', () => {
  const project = ([lon, lat]: [number, number]): [number, number] => [416 + 2 * lon, 190 - 2 * lat]
  const denmark: [number, number] = [9.35, 56.23],
    sweden: [number, number] = [16.25, 62.43]
  const from = pairCamera({ from: denmark, to: sweden, project })
  assert.equal(from.k, 8)
  assert.deepEqual(pairCamera({ from: sweden, to: denmark, project }), from)
  for (const p of [denmark, sweden]) {
    const [x, y] = project(p)
    assert.ok(x * from.k + from.x > 0 && x * from.k + from.x < 832)
    assert.ok(y * from.k + from.y > 0 && y * from.k + from.y < 380)
  }
  assert.equal(pairCamera({ from: denmark, project }).k, 1)
  assert.equal(pairCamera({ from: denmark, to: [-123, 40], project }).k, 1)
})

test('direction is fixed while the reporting side changes, including shares and explicit zeros', () => {
  const data: FlowPublication = {
    years: [2021, 2022],
    places: {
      A: { arrivals: { total: [[100], [150]], B: [[0], null] }, departures: {} },
      B: { arrivals: { total: [[0], [40]], A: [[0], [10]] }, departures: { total: [[20], [50]], A: [[1], [7]] } },
    },
  }
  const row = flowPair({ data, id: 'A', partner: 'B', name: 'B' })
  assert.equal(valueOf({ side: row.arrivals, index: 0 }), 0)
  assert.equal(valueOf({ side: row.arrivals, index: 1 }), undefined)
  assert.equal(valueOf({ side: row.outward, index: 0, unit: 'share' }), undefined)
  assert.equal(valueOf({ side: row.outward, index: 1, unit: 'share' }), 25)
  assert.equal(valueOf({ side: row.inward, index: 1, unit: 'share' }), 14)
  assert.equal(splitCoverage({ report: data.places.A.arrivals, index: 0 }).partners, 1)
  assert.equal(splitCoverage({ report: data.places.A.arrivals, index: 1 }).count, undefined)
})

const archive = book<FlowBook>({ name: 'flows' })
const names = new Map(Object.entries(archive.names))
const view = (id: string, q = '') => annualSettings({ book: archive, query: new URLSearchParams(q), names, id })

test('a change in one reporter’s series leaves the counterpart’s history intact', () => {
  const years = [2021, 2022, 2023]
  assert.deepEqual(flowBreaks({ years, values: [[23], [32, 'bp'], [39, 'e']] }), [2022])
  assert.deepEqual(flowBreaks({ years, values: [null, [27], [38, 'p']] }), [])
  const data = archive.eurostat
  const series = Object.values(data.places).flatMap((report) => [
    ...Object.values(report.arrivals),
    ...Object.values(report.departures),
  ])
  assert.equal(series.flatMap((values) => flowBreaks({ years: data.years, values })).length, 5007)
  assert.deepEqual(flowBreaks({ years: data.years, values: data.places.BEL.arrivals.total }).slice(0, 2), [2010, 2011])
})

test('France and Germany report different movements, the missing reverse report stays blank', async () => {
  const publicFile = (await GET().json()) as FlowBook
  assert.deepEqual(publicFile.eurostat.places.FRA.arrivals.total.at(-1), [438626, 'p'])
  assert.deepEqual(publicFile.eurostat.places.FRA.departures.total.at(-1), [263233, 'p'])
  const { selected: row, year, index } = view('FRA', 'partner=DEU')
  assert.ok(row)
  assert.equal(year, 2024)
  assert.deepEqual(row.arrivals.values?.[index], [18007, 'p'])
  assert.deepEqual(row.inward.values?.[index], [11175, 'e'])
  assert.deepEqual(row.outward.values?.[index], [12458, 'e'])
  assert.equal(valueOf({ side: row.departures, index }), undefined)
  assert.match(flowFile({ source: 'eurostat', side: row.inward, year }), /migr_emi3nxt/)
  assert.equal(valueOf({ side: row.inward, index, unit: 'share' }), (11175 * 100) / 584230)
  assert.equal(valueOf({ side: row.arrivals, index, unit: 'share' }), (18007 * 100) / 438626)
  assert.equal(view('FRA', 'partner=DZA').selected?.arrivals.values?.at(-1), undefined)
})

test('partner records are independently selectable for a non-reporting country', () => {
  const into = view('DZA', 'partner=DEU')
  assert.equal(into.by, 'partner')
  assert.equal(into.key, 'inward')
  assert.equal(into.selected?.[into.key].values?.at(-1)?.[0], 1602)
  const from = view('DZA', 'partner=DEU&moves=departures')
  assert.equal(from.selected?.[from.key].values?.at(-1)?.[0], 3504)
  assert.equal(view('DZA', 'partner=DEU&reportBy=local').key, 'arrivals')
  assert.equal(view('DEU', 'partner=UKR&movesYear=2022').selected?.arrivals.values?.[14]?.[0], 970571)
  assert.equal(view('DEU', 'partner=DEU&movesYear=2026').year, 2024)
  assert.equal(view('FRA', 'partner=XX').selected, undefined)
  assert.equal(view('FRA', 'partner=FRA').selected, undefined)
})

test('all European country totals bound individual pairs with estimates, breaks and provisional values retained', () => {
  const { places, years } = archive.eurostat
  assert.equal(Object.keys(places).length, 37)
  assert.equal(years.length, 17)
  const ids = new Set(profiles().map((p) => p.params.id))
  for (const direction of ['arrivals', 'departures'] as const) {
    let pairs = 0,
      current = 0,
      viaTotals = 0
    for (const [reporter, record] of Object.entries(places)) {
      assert.ok(ids.has(reporter))
      const report = record[direction]
      for (const [code, series] of Object.entries(report)) {
        assert.ok(totals.includes(code) || names.has(code))
        assert.notEqual(code, reporter)
        assert.equal(series.length, years.length)
        for (const cell of series)
          if (cell) {
            assert.ok(Number.isInteger(cell[0]) && cell[0] >= 0)
            assert.match(cell[1] ?? '', /^[bept]*$/)
            if (cell[1]?.includes('t')) {
              assert.equal(code, 'total')
              viaTotals++
            }
          }
      }
      for (const [index, year] of years.entries()) {
        const { count, total, partners } = splitCoverage({ report, index })
        if (count != null) assert.ok(total != null && count <= total)
        pairs += partners
        if (year === 2024) current += partners
      }
    }
    assert.deepEqual([pairs, current, viaTotals], direction === 'arrivals' ? [68449, 3820, 17] : [65272, 3551, 6])
  }
  assert.deepEqual(places.CHE.arrivals.total[0], [184297, 't'])
})

test('national register rows reconcile with a documented disclosure adjustment only in Sweden in 2025', () => {
  const { places, years } = archive.register
  assert.deepEqual(places.SWE.arrivals.total.at(-1), [89434, 'r'])
  assert.deepEqual(places.DNK.departures.total.at(-1), [70340])
  const pair = view('DNK', 'partner=SWE').selected
  assert.ok(pair)
  assert.deepEqual(
    [pair.arrivals, pair.inward, pair.departures, pair.outward].map((s) => s.values?.at(-1)),
    [[4341], [4253, 'r'], [3513], [3533, 'r']],
  )
  for (const [key, record] of Object.entries(places)) {
    for (const direction of ['arrivals', 'departures'] as const) {
      for (const [i, y] of years.entries()) {
        const aggregate = Object.entries(record[direction]).reduce((s, [k, v]) => (k === 'total' ? s : s + v[i]![0]), 0)
        const adjustment = key === 'SWE' && y === 2025 ? (direction === 'arrivals' ? -10 : -11) : 0
        assert.equal(aggregate - record[direction].total[i]![0], adjustment)
      }
    }
  }
  assert.equal(view('SWE', 'movesSource=eurostat').year, 2024)
  const all = view('SWE', 'movesScope=totals&partner=DNK&movesUnit=share')
  assert.equal(all.world, true)
  assert.equal(all.selected, undefined)
  assert.equal(all.unit, 'people')
  assert.equal(all.source, 'eurostat')
  assert.equal(movementScale(all).ticks.at(-1)?.value, 3_000_000)
})
