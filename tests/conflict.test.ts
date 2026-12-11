import assert from 'node:assert/strict'
import test from 'node:test'
import {
  annualCounts, fatalities, first, histories, political, printValue, trend, years, type ConflictYear,
} from '../src/atlas/conflict.ts'
import { places } from '../src/atlas/data.ts'
import { GET } from '../src/pages/conflict.csv.ts'

test('fixed sample counts each place once per category and excludes partial histories', () => {
  const full = years.map(year => ({ year, intra: year === 2025 ? 2 : 0, civilians: 1, nonstate: 0 }))
  const sparse: ConflictYear[] = full.map(row => ({ ...row }))
  delete sparse[4].nonstate
  const { n, charts } = annualCounts({ panel: { full, sparse, absent: [] } })
  assert.equal(n, 1)
  assert.deepEqual(charts.map(c => c.counts.at(-1)), [1, 0, 1])
  assert.deepEqual(charts.map(c => c.counts[0]), [0, 0, 1])
  assert.equal(printValue({ value: 0 }), '0')
  assert.equal(printValue({}), '—')
  const rows = [{ year: 1990, power: -1 }, { year: 1991 }, { year: 1992, power: 0 }]
  assert.equal(trend({ rows, field: 'power' }).d, 'M6,46h0M18,4h0')
})

test('one sorted panel per atlas place, with explicit territorial cuts and published ranges', () => {
  assert.deepEqual(Object.keys(histories).sort(), places.map(p => p.iso).sort())
  assert.equal(Object.values(histories).filter(r => r.length === 0).length, 22)
  assert.equal(annualCounts({ panel: histories }).n, 158)
  const all = Object.values(histories).flat()
  assert.equal(all.filter(r => r.intra !== undefined).length, 6920)
  assert.deepEqual(political.map(k => all.filter(r => r[k] !== undefined).length), [5585, 5760, 5693])
  for (const [iso, rows] of Object.entries(histories)) {
    let last = (first[iso] ?? 1989) - 1
    for (const r of rows) {
      assert.ok(r.year > last && r.year <= 2025)
      last = r.year
      for (const k of [...fatalities, ...political]) {
        const value = r[k]
        const limits = r[`${k}Range`]
        if (value === undefined) {
          assert.equal(limits, undefined)
          continue
        }
        if (iso === 'ARM' && r.year === 2022 && k === 'intra') {
          assert.equal(value, 154)
          assert.equal(limits, undefined)
          continue
        }
        assert.ok(limits && limits[0] <= value && limits[1] >= value)
      }
      for (const k of political) if (r[k] !== undefined) assert.ok((r[`${k}N`] ?? 0) >= 5)
      for (const k of [...fatalities, 'pairs', 'communal'] as const) {
        if (r.intra === undefined) assert.equal(r[k], undefined)
        else assert.ok(Number.isInteger(r[k]) && r[k]! >= 0)
      }
    }
  }
  assert.equal(histories.SDN[0].year, 2012)
  assert.equal(histories.RUS[0].year, 1992)
  assert.equal(histories.SRB[0].year, 2009)
  assert.equal(histories.PSE.length, 0)
  assert.ok(histories.ISR.every(r => r.intra === undefined))
  assert.ok(histories.SOM.every(r => r.power === undefined))
})

test('published example rows, communal pairs, low-coder exclusions and rounded estimates', () => {
  const egypt = histories.EGY.at(-1)!
  assert.deepEqual([egypt.intra, egypt.nonstate, egypt.civilians], [3, 0, 0])
  assert.deepEqual([egypt.power, egypt.freedom, egypt.polarization], [0.387, -1.029, -0.22])
  assert.deepEqual(egypt.powerRange, [-0.206, 0.983])
  assert.equal(egypt.powerN, 6)
  const nigeria = histories.NGA.at(-1)!
  assert.deepEqual([nigeria.pairs, nigeria.communal, nigeria.nonstate], [3, 19, 1531])
  assert.equal(histories.RWA.find(r => r.year === 1994)?.civilians, 770581)
  assert.equal(histories.FRA.at(-1)?.freedom, undefined)
  assert.equal(histories.FRA.at(-1)?.polarization, 1.43)
})

test('annual extract distinguishes missing records from zeros and retains the license', async () => {
  const [header, ...data] = (await GET().text()).trim().split('\n')
  assert.equal(data.length, places.length * years.length)
  assert.ok(data.every(line => line.split(',').length === header.split(',').length))
  assert.ok(data.includes('ABW,2025,' + ','.repeat(23) + 'CC BY-SA 4.0,https://doomanalysis.com/conflict/#sources'))
  assert.ok(data.some(line => line.startsWith('EGY,2025,3,3,3,0,0,0,0,0,0,1,0,0.387,-0.206,0.983,6,')))
})
