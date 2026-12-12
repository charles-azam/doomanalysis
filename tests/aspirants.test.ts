import test from 'node:test'
import assert from 'node:assert/strict'
import {
  comparisons,
  calibration,
  contests,
  defeated,
  dropped,
  evidence,
  replay,
  rules,
  score,
  summarize,
  timeline,
  uncertainty,
  type Entry,
} from '../src/atlas/aspirants.ts'

test('test elections are predicted together and unseen field cells use the support baseline', () => {
  const base: Entry = {
    id: 'a',
    index: 1,
    target: 1988,
    state: 'A',
    size: 2,
    votes: 30,
    total: 100,
    returned: 1,
    relaxed: 1,
  }
  const prior = [base, { ...base, id: 'b', votes: 20, returned: 0 }]
  const test = [
    { ...base, id: 'c', target: 1990, size: 3, returned: 0 },
    { ...base, id: 'd', target: 1990, size: 3, returned: 0 },
  ]
  const scored = replay({ rows: [...test, ...prior] })
  for (const row of scored) assert.deepEqual(row.p, { absent: 0, pooled: 0.5, field: 0.5, support: 1, both: 1 })
  assert.deepEqual(
    scored.map((s) => s.p),
    replay({ rows: [...prior, ...test.map((r) => ({ ...r, returned: 1 }))] }).map((s) => s.p),
  )
  assert.equal(replay({ rows: [...prior, ...test, { ...base, target: 1992, size: 3 }] }).at(-1)?.p.both, 0)
  assert.equal(summarize({ races: [] }).average, undefined)
})

test('verified public returns and first-round records match the retained nominations', () => {
  assert.equal(contests.length, 21328)
  assert.equal(Object.values(dropped).reduce((s, n) => s + n, 0) + contests.length, 25251)
  assert.equal(summarize({ races: contests }).entries, 37760)
  assert.equal(new Set(contests.map((r) => r.id.slice(0, 9))).size, contests.length)
  for (const r of contests) {
    assert.ok(!r.id.includes('_r'))
    assert.ok(!['California', 'Louisiana', 'Washington'].includes(r.state))
    if (r.links) {
      assert.equal(r.links.length, r.size)
      assert.equal(r.votes?.length, r.size)
      assert.equal(r.links.filter((v) => v === -1).length, 1)
      assert.ok(!r.id.endsWith('_p'))
    }
  }
  for (const [id, n, total, leader] of [
    ['199620071', 27, 61790, 23156],
    ['201843210_p', 18, 71789, 19428],
  ] as const) {
    const row = contests.find((r) => r.id === id)!
    assert.equal(row.size, n)
    assert.equal(
      row.votes!.reduce((s, v) => s + v, 0),
      total,
    )
    assert.equal(Math.max(...row.votes!), leader)
  }
  const years = timeline({ races: contests })
  assert.equal(years.length, 32)
  assert.ok(years.every((r) => r.fixedN === 34))
  assert.equal(years[0].average, 1139 / 674)
  assert.equal(years.at(-1)?.average, 1675 / 693)
})

test('entry and primary denominators differ, and every forecast uses resolved earlier pairs', () => {
  const rows = defeated({ races: contests })
  assert.deepEqual(comparisons({ rows }), [
    { size: 2, entrants: 3136, returned: 449, races: 3136, any: 449 },
    { size: 3, entrants: 2374, returned: 301, races: 1187, any: 270 },
    { size: 4, entrants: 4596, returned: 360, races: 1100, any: 308 },
  ])
  const scored = replay({ rows })
  assert.equal(scored.length, 5138)
  const priorCounts = new Map(
    [...new Set(scored.map((r) => r.target))].map((y) => [y, rows.filter((r) => r.target < y).length]),
  )
  for (const row of scored) {
    assert.equal(row.train, priorCounts.get(row.target))
    for (const k of rules) assert.ok(row.p[k] >= 0 && row.p[k] <= 1)
  }
  assert.equal(score({ rows: scored, rule: 'both' }).events, 581)
  assert.ok(Math.abs(score({ rows: scored, rule: 'both' }).loss - 0.09942475730403703) < 1e-12)
  assert.equal(
    calibration({ rows: scored }).reduce((s, r) => s + (r.stats?.n ?? 0), 0),
    scored.length,
  )
  for (const cluster of ['target', 'state'] as const) {
    const { low, high } = uncertainty({ rows: scored, cluster })
    assert.ok(low < 0 && high > 0)
  }
  assert.equal(replay({ rows, relaxed: true }).filter((r) => r.event).length, 633)
  assert.equal(replay({ rows, omitSeam: true }).length, 5123)
})

test('one CSV line per recorded entry, with missing outcomes kept distinct', () => {
  const [header, ...data] = evidence().trim().split('\n')
  assert.equal(data.length, 37760)
  const fields = header.split(',')
  let scored = 0
  for (const row of data) {
    const values = row.split(',')
    assert.equal(values.length, fields.length)
    if (values[fields.indexOf('exact_both')] !== '') scored++
    if (values[fields.indexOf('pair_status')] !== 'paired') assert.equal(values[fields.indexOf('exact_match')], '')
  }
  assert.equal(scored, 5138)
})
