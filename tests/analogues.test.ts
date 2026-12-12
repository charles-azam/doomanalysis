import assert from 'node:assert/strict'
import test from 'node:test'
import { trade } from '../src/atlas/data.ts'
import { analogues, exportHistory, exportPairs, exportsByYear } from '../src/cinema/analogues.ts'
import type { Cue, Plot } from '../src/cinema/story.ts'

test('rank first, keep gaps, break ties by code, and include exact cutoffs', () => {
  const ties = Object.fromEntries(Array.from({ length: 19 }, (_, i) => ['X' + (i + 10), 80]))
  const rows = exportPairs({
    before: { ZZZ: 100, BBB: 200, AAA: 200, ...ties },
    after: { BBB: 190, ZZZ: 105, X28: 2000, X10: 0 },
  })
  assert.equal(rows.length, 20)
  assert.deepEqual(rows.slice(0, 3).map(r => [r.iso, r.rank, r.change]), [
    ['AAA', 1, undefined], ['BBB', 2, -5], ['ZZZ', 3, 5],
  ])
  assert.equal(rows[3].current, undefined)
  assert.equal(rows.at(-1)?.iso, 'X26')
})

test('all headings have three annual snapshots and 2024 matches every atlas total', () => {
  assert.equal(exportsByYear.sha256, (trade as { sha256?: string }).sha256)
  const codes = Object.keys(trade.essentials!.products).sort()
  assert.equal(codes.length, 38)
  const totals = [2022, 2023, 2024].map(year => {
    const panel = exportsByYear.years[year]
    assert.deepEqual(Object.keys(panel).sort(), codes)
    const amounts = Object.values(panel).flatMap(rows => Object.values(rows))
    assert.ok(amounts.every(n => Number.isSafeInteger(n) && n > 0))
    return amounts.reduce((s,n) => s+n,0)
  })
  assert.deepEqual(totals, [8207561434979, 7253281255619, 7125908366841])
  for (const code of codes) {
    const earlier = Object.entries(trade.essentials!.countries).flatMap(([iso, data]) =>
      data.exports.products.filter(([hs]) => hs === code).map(([,value]) => [iso, value]))
    assert.deepEqual(exportsByYear.years[2024][code], Object.fromEntries(earlier))
  }
})

test('the only three unavailable follow-ups leave gaps in the denominator', () => {
  const gaps: string[] = []
  for (const code of Object.keys(trade.essentials!.products)) {
    for (const { year, rows } of exportHistory({ code })) {
      assert.equal(rows.length, 20)
      for (const row of rows) if (row.change === undefined) gaps.push([code, year, row.iso].join('/'))
    }
  }
  assert.deepEqual(gaps.sort(), ['1511/2024/DJI', '2510/2023/HKG', '2606/2023/TTO'])
})

test('a repeated cutoff uses the same pooled data, irrespective of the selected host', () => {
  const cue = (measure: Cue[4], change: number): Cue => ['AAA', 'port', '', '', measure, change]
  const plot: Plot = { name: '', scenes: [
    cue('income', -5), cue('income', 5), cue('diet', -5), cue('diet', 5), cue('8542', 18), cue('1006', -10),
  ] }
  const refs = analogues({ plots: [plot, plot] })
  assert.equal(Object.keys(refs).length, 6)
  assert.deepEqual(Object.values(refs).map(r => [r.events, r.n]), [
    [201,2923], [498,2923], [31,2489], [31,2489], [5,40], [10,40],
  ])
  assert.equal(refs['8542@18'].period, '2022–2024')
  assert.equal(refs['diet@-5'].period, '2011–2024')
})
