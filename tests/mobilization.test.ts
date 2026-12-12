import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  backtest, calibration, difference, digest, forecast, inputs, issue, known, missingBounds, qualifies, register,
  reliability, resolve, rules, score, settle, versions, type Panel, type Scored,
} from '../src/atlas/mobilization.ts'
import { GET as csv } from '../src/pages/mobilization.csv.ts'
import { GET as json } from '../src/pages/mobilization.json.ts'

const artificial = (categories: number[]) => categories.map((category, i) => ({ year: 1989 + i, category, level: category - 2 }))
const mock: Panel = {
  AAA: artificial([0, 0, 1, 3, 3, 4, 4]),
  BBB: artificial([2, 1, 1, 3, 3, 0, 0]),
  CCC: artificial([0, 1, 0, 1, 1, 3, 3]),
}
const close = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-12)

test('Only two-year transitions completed by cutoff enter training. Eligibility precedes outcome discovery', () => {
  const pending = forecast({ panel: mock, version: 16, year: 1995 })
  assert.equal(pending.length, 3)
  const c = pending[2]
  assert.equal(c.train, 3)
  assert.equal(c.prior, 2)
  assert.equal(c.priorHigh, 2)
  assert.equal(c.p.transition, 1)
  assert.equal(c.p.pooled, 2 / 3)
  assert.equal(c.p.repeat, 0)
  assert.equal(pending[0].p.transition, 2 / 3) // Unseen category falls back to pool.
  const changed = structuredClone(mock)
  changed.AAA[5].level = 100
  changed.AAA[6].category = 0
  changed.BBB.length = 5
  assert.deepEqual(forecast({ panel: changed, version: 16, year: 1995 }), pending)
  const rows = resolve({ pending, panel: changed, label: 18 })
  assert.deepEqual(rows.map(r => r.event), [0, undefined, 1])
  close(score({ rows: rows.filter(known), rule: 'transition' }), 2 / 9)
  assert.deepEqual(rows.filter(known).map(r => r.iso), ['AAA', 'CCC'])
  const missing = structuredClone(mock)
  missing.CCC.splice(3, 1)
  assert.equal(forecast({ panel: missing, version: 16, year: 1995 }).length, 2)
})

test('Paired bounds include every binary assignment. Empty calibration bands stay missing', () => {
  const pending = forecast({ panel: mock, version: 16, year: 1995 })
  const rows = resolve({ pending, panel: { CCC: mock.CCC }, label: 18 })
  const { low, high } = missingBounds({ rows, rule: 'repeat' })
  const values = [0, 1, 2, 3].map(mask => {
    const all = rows.map((r,i) => ({ ...r, event: r.event ?? ((mask >> i) & 1) }))
    return score({ rows: all, rule: 'repeat' }) - score({ rows: all, rule: 'transition' })
  })
  close(low, Math.min(...values))
  close(high, Math.max(...values))
  const bands = calibration({ rows: rows.filter(known), rule: 'transition' })
  assert.equal(bands[0].actual, undefined)
  assert.equal(bands.at(-1)?.actual, 1)
  assert.equal(bands.at(-1)?.expected, 1)
  assert.throws(() => score({ rows: [], rule: 'repeat' }))
})

test('Resolution uses frozen values, only five-coder outcomes, and no new places', () => {
  const text = 'country_text_id,year,v2csantimv_ord,v2csantimv_nr\nALB,2027,3,5\nARG,2027,1,6\nZWE,2027,4,4\nXXX,2027,4,8\n'
  const result = settle({ text, version: 18 })
  assert.equal(result.scored, 2)
  assert.equal(result.high, 1)
  assert.equal(result.missing.length, 118)
  assert.ok(result.missing.includes('ZWE'))
  assert.ok(!result.outcomes.find(r => r.iso === 'XXX'))
  close(result.brier.transition, ((1 - 19 / 1914) ** 2 + (19 / 1914) ** 2) / 2)
  assert.throws(() => settle({ text, version: 17 }))
  for (const other of [text.replace('ALB', 'ARG'), text.replace('2027', '2028'), text.replace(',3,5', ',5,5'),
    text.replace(',3,5', ',NA,5').replace(',1,6', ',0,NA')])
    assert.throws(() => settle({ text: other, version: 18 }))
})

test('Each archive uses its own predictors and earliest outcomes, preserving missing and rare cases', () => {
  const archives = backtest({ archive: true })
  const revised = backtest({ archive: false })
  for (const [all, n, events, missing, brier] of [
    [archives, 470, 39, 79, 0.0531875369790461], [revised, 3198, 313, 78, 0.04031901408973416],
  ] as const) {
    const rows = all.filter(known)
    assert.equal(rows.length, n)
    assert.equal(rows.filter(r => r.event).length, events)
    assert.equal(all.length - rows.length, missing)
    assert.ok(qualifies({ rows }))
    close(score({ rows, rule: 'transition' }), brier)
    for (const r of all) {
      assert.equal(r.version, all === archives ? r.year - 2011 : 16)
      assert.equal(r.label, all === archives ? r.version + 2 : 16)
      assert.deepEqual(r.history, [2, 3, 4].map(lag => inputs[r.version][r.iso].find(x => x.year === r.year - lag)?.level))
      const target = inputs[r.label][r.iso].find(x => x.year === r.year)?.category
      assert.equal(r.event, target === undefined ? undefined : Number(target >= 3))
      for (const p of Object.values(r.p)) assert.ok(p >= 0 && p <= 1)
    }
    for (const rule of rules) {
      const bands = calibration({ rows, rule })
      assert.equal(bands.reduce((a,b) => a + b.n, 0), n)
      assert.equal(bands.reduce((a,b) => a + b.events, 0), events)
      const delta = difference({ rows, rule, period: false })
      close(delta.gain, score({ rows, rule }) - brier)
      assert.ok(delta.se >= 0)
    }
  }
  const current = new Map(revised.filter(known).map(r => [r.year + r.iso, r]))
  const matches = archives.filter(known).map(r => ({ a: r, b: current.get(r.year + r.iso)! }))
  assert.equal(matches.filter(({ a, b }) => a.category !== b.category).length, 69)
  assert.equal(matches.filter(({ a, b }) => a.event !== b.event).length, 3)
  for (const year of [2022, 2023, 2024, 2025]) {
    const rows = archives.filter(known).filter(r => r.year === year)
    assert.ok(score({ rows, rule: 'history' }) < score({ rows, rule: 'transition' }))
  }
  assert.ok(missingBounds({ rows: archives, rule: 'pooled' }).low < 0)
  assert.ok(missingBounds({ rows: archives, rule: 'history' }).high < 0)
  assert.equal(reliability({ rows: archives.filter(known) })[3].events, 17)
  const broken: Scored[] = archives.filter(known).map(r => ({ ...r, p: { ...r.p, transition: r.p.repeat } }))
  assert.equal(qualifies({ rows: broken }), false)
})

test('The locked register reproduces from 2025 inputs, with an independent check of the counts', async () => {
  const frozen = register()
  assert.equal(createHash('sha256').update(await json().text()).digest('hex'), digest)
  assert.equal(frozen.forecasts.length, 120)
  const current = issue()
  assert.equal(current.sha256, frozen.sha256)
  const counts = Array.from({ length: 5 }, () => ({ n: 0, events: 0 }))
  for (const values of Object.values(inputs[16])) {
    for (const y of values) {
      if (y.category === undefined) continue
      const past = [2, 3, 4].map(lag => values.find(v => v.year === y.year - lag))
      if (past.some(v => v?.level === undefined || v.category === undefined)) continue
      const cell = counts[past[0]!.category!]
      cell.n++
      cell.events += Number(y.category >= 3)
    }
  }
  for (const [i, row] of frozen.forecasts.entries()) {
    const rebuilt = current.forecasts[i]
    close(rebuilt.p.history, row.p.history)
    assert.deepEqual({ ...rebuilt, p: { ...rebuilt.p, history: row.p.history } }, row)
    assert.equal(row.prior, counts[row.category].n)
    assert.equal(row.priorHigh, counts[row.category].events)
    assert.equal(row.p.transition, row.priorHigh / row.prior)
    assert.equal(row.train, 4900)
  }
})

test('CSV retains every qualifying history and prediction, with no future outcomes or hidden missing labels', async () => {
  const [header, ...data] = (await csv().text()).trimEnd().split('\n').map(line => line.split(','))
  assert.ok(data.every(row => row.length === header.length))
  const issued = data.filter(row => row[0] === 'issued')
  assert.equal(issued.length, 120)
  assert.equal(data.filter(row => row[0] === 'archive' && !row[header.indexOf('event')]).length, 79)
  assert.ok(issued.every(row => !row[header.indexOf('event')] && row[header.indexOf('issue_date')] === '2026-12-12'))
  for (const version of versions)
    assert.equal(data.filter(row => row[0] === 'input' && Number(row[3]) === version).length, Object.values(inputs[version]).flat().length)
})
