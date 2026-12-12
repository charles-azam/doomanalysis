import assert from 'node:assert/strict'
import test from 'node:test'
import {
  byPair, explore, labels, link, locations, matches, pairs, selection, shade, type Annual,
} from '../src/atlas/struggles.ts'
import { histories } from '../src/atlas/conflict.ts'
import { GET } from '../src/pages/struggles.csv.ts'

test('violence types partition fighting without counting attacks on civilians twice', () => {
  const internal: Annual = [2005, 1, 'unspecified', 5, 3, 5, 1, null]
  const communal: Annual = [2005, 2, 'communal', 3, 3, 3, 1, null]
  const civilian: Annual = [2005, 3, 'civilians', 7, 5, 12, 3, null]
  assert.ok(matches({ kind: 'civil', row: internal }))
  assert.ok(!matches({ kind: 'internationalized', row: internal }))
  assert.ok(matches({ kind: 'groups', row: communal }))
  assert.ok(!matches({ kind: 'groups', row: civilian }))
  assert.ok(!matches({ kind: 'civil', row: civilian }))
  assert.notEqual(shade(0), shade(1))
  assert.equal(shade(10000), shade(500000))
})

test('links preserve the exact pair, label and year and validate unknown inputs', () => {
  const view = { country: 'EGY', year: 2022, pair: 14677, kind: 'internal' as const, q: 'Islamic State' }
  assert.deepEqual(selection({ search: link(view).split('?')[1] }), view)
  assert.deepEqual(selection({ search: '?country=XYZ&year=1880&pair=99.5&kind=constructor' }), {
    country: '', year: 2025, pair: 0, q: '', kind: 'all',
  })
  assert.equal(selection({ search: '?country=ISR' }).country, 'GW666')
  assert.equal(selection({ search: '?country=PSE' }).country, 'GW666')
  assert.equal(selection({ search: '?country=GW625' }).year, 2011)
})

test('pair-year histories keep recorded totals, names and gaps across intervention classifications', () => {
  const view = selection({ search: '?country=EGY&year=2022' })
  const { entries, annual } = explore(view)
  assert.deepEqual(entries[0].row, [2022, 14677, 'internal', 231, 213, 232, 65, 1])
  assert.equal(annual.get(2022), 236)
  assert.equal(annual.get(2024), 0)
  assert.equal(pairs[14677].a, 'Government of Egypt')
  assert.equal(pairs[14677].fullB, 'Islamic State')
  const rows = byPair({ ...view, q: 'islamic staTE' })
  assert.equal(rows[0].total, 3652)
  assert.equal(rows[0].values.has(2024), false)
  assert.deepEqual(explore({ ...view, year: 2023 }).entries.at(-1)?.row, [2023, 14677, 'unspecified', 1, 1, 1, 1, null])
  const nigeria = explore({ country: 'NGA', year: 2025, kind: 'communal', q: '' })
  assert.equal(nigeria.entries.length, 19)
  assert.equal(nigeria.annual.get(2025), 1005)
  assert.equal(nigeria.entries[0].row[1], 5583)
  assert.equal(nigeria.entries[0].row[3], 388)
  assert.deepEqual([pairs[5583].a, pairs[5583].b], ['Fulani', 'Tiv'])
})

test('event locations partition cross-border deaths and do not inherit predecessor counts', () => {
  const view = selection({ search: '?country=UKR&year=2025&kind=interstate' })
  const { entries, totals, annual } = explore(view)
  assert.deepEqual(entries[0].row, [2025, 14117, 'interstate', 90323, 83717, 137314, 7496, 3])
  assert.equal(totals.get('RUS'), 4418)
  assert.equal(annual.has(1991), false)
  const old = explore({ ...view, year: 1990 })
  assert.equal(old.totals.has('RUS'), false)
  assert.equal(old.totals.has('GW365'), true)
  assert.equal(old.totals.has('UKR'), false)
  assert.equal(old.totals.has('GW666'), true)
  assert.equal(old.totals.has('PSE'), false)
  assert.equal(old.totals.has('ISR'), false)
})

test('all GED aggregates reconcile to the retained independent country panel', () => {
  const keys = new Set<string>()
  const gaps: string[] = []
  let events = 0, covered = 0, issues = 0
  for (const [code, site] of Object.entries(locations)) {
    const data = site.rows
    covered += site.end - site.start + 1
    for (const [year, pair, kind, best, low, high, n, issue] of data) {
      assert.ok(year >= site.start && year <= site.end)
      assert.ok(pairs[pair] && labels[kind])
      const key = site.gw + '/' + year + '/' + pair
      assert.ok(!keys.has(key))
      keys.add(key)
      assert.ok(n > 0 && best >= 0)
      events += n
      if (issue !== null) {
        issues++
        assert.equal(pairs[pair].type, '1')
        assert.ok([1, 2, 3].includes(issue))
      }
      if (low === null || high === null) {
        assert.equal(low, high)
        gaps.push(key)
      } else assert.ok(low <= best && best <= high)
    }
    for (const r of histories[code] ?? []) {
      if (r.intra === undefined) continue
      const rows = data.filter(row => row[0] === r.year)
      for (const [field, kind] of [['intra', 'civil'], ['nonstate', 'groups'], ['civilians', 'civilians']] as const) {
        const subset = rows.filter(row => matches({ kind, row }))
        assert.equal(subset.reduce((s, row) => s + row[3], 0), r[field], code + ' ' + r.year + ' ' + field)
      }
      assert.equal(rows.filter(row => row[2] === 'communal').length, r.communal)
    }
  }
  assert.deepEqual(gaps.sort(), ['365/2024/14117', '365/2025/14117', '371/2022/833', '530/2000/865', '531/1998/865'])
  assert.deepEqual([covered, events, keys.size, issues, Object.keys(pairs).length], [7132, 417968, 10483, 2536, 1838])
  const sample = explore(selection({ search: '' }))
  assert.deepEqual([sample.totals.size, sample.entries.length, sample.annual.get(2025)], [196, 378, 245464])
})

test('CSV preserves the publisher keys, bounds, counts, attribution and issue, omitting subnational detail', async () => {
  const lines = (await GET().text()).trim().split('\r\n')
  assert.equal(lines.length, 10484)
  assert.ok(lines[0].includes('dyad_new_id,conflict_new_id'))
  assert.ok(!/latitude|longitude|date_start|adm_/.test(lines[0]))
  const row = lines.find(line => line.includes('2022,14677,'))
  assert.ok(row?.includes('"EGY","651"'))
  assert.ok(row?.includes('"internal",231,213,232,65,1,"UCDP 26.1","CC BY 4.0"'))
})
