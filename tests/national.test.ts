import { test } from 'node:test'
import assert from 'node:assert/strict'
import { baseline, windowResult, type History } from '../src/chronicle/threshold.ts'
import { comparison, middle, national, nations, parseRun, record, runs } from '../src/chronicle/national.ts'
import { loadEdition } from '../src/chronicle/edition.ts'

const history = (): History => Object.fromEntries(Array.from({ length: 34 }, (_, i) => [2020 + i, 80]))
const check = (series: History) => windowResult({ series, end: 2024 })
test('country threshold includes equality and a final five-year run but excludes the two-year gap', () => {
  const s = history()
  for (let t = 2025; t <= 2030; t++) s[t] = 65
  for (let t = 2047; t <= 2053; t++) s[t] = 68
  assert.equal(check(s)?.firstYear, null)
  s[2046] = 70
  assert.equal(check(s)?.firstYear, 2046)
  s[2031] = 70.0001
  assert.equal(check(s)?.firstYear, 2046)
  s[2031] = 70
  assert.equal(check(s)?.firstYear, 2027)
  delete s[2025]
  assert.equal(check(s)?.firstYear, 2027)
  delete s[2042]
  assert.equal(check(s), null)
})
test('missing baseline or missing target is unresolved, even after an apparent hit', () => {
  const s = history()
  s[2022] = 60
  assert.deepEqual(baseline({ series: s, end: 2024 }), { mean: 76, threshold: 66 })
  delete s[2021]
  assert.equal(check(s), null)
  const t = history()
  for (let y = 2027; y <= 2037; y++) t[y] = 44
  delete t[2050]
  assert.equal(check(t), null)
})
test('middle percentage requires all three answers, including a real zero', () => {
  assert.equal(middle([6, 0.2, 0]), 0.2)
  assert.equal(middle([1, 0, 0]), 0)
  assert.equal(middle([1, null, 9]), null)
  assert.equal(middle([1, 9]), null)
  const original = runs[0].raw
  assert.throws(() => parseRun({ id: 'invalid', raw: original.replace('AFG|6|', 'AFG|105|') }))
  assert.throws(() => parseRun({ id: 'invalid', raw: original.replace('AFG|6|', 'ALB|6|') }))
  assert.throws(() => parseRun({ id: 'invalid', raw: original.replace('AFG|6|displaced|', 'AFG|6|imaginary|') }))
  assert.equal(parseRun({ id: 'skip', raw: original.replace('AFG|6|', 'AFG|NA|') }).answers[0].percent, null)
})
test('the frozen study covers each film location once and publishes cited inputs', () => {
  assert.equal(nations.length, 217)
  assert.deepEqual(Object.keys(national).sort(), Object.keys(loadEdition().locations).sort())
  assert.equal(runs.length, 3)
  assert.ok(record.assignment.includes(record.packetSHA256))
  for (const p of nations) {
    assert.equal(p.life.length, 5)
    assert.equal(p.mean, p.life.reduce((a, b) => a + b) / 5)
    assert.equal(p.threshold, p.mean - 10)
    assert.equal(p.answers.length, 3)
    for (const answer of p.answers) {
      assert.equal(answer.iso, p.iso)
      assert.match(record.packet.measures[answer.field].url, /^https:\/\/data.worldbank.org\/indicator\//)
      assert.ok(answer.percent !== null && answer.percent >= 0 && answer.percent <= 100)
      assert.ok(answer.field === 'life_expectancy' || p[answer.field])
    }
  }
  assert.equal(national.FRA, '0.85%')
  assert.equal(nations.find((p) => p.iso === 'CAF')?.life[2], 18.818)
})
test('historical comparison counts complete overlapping windows, not crises', () => {
  assert.equal(comparison.count, 64)
  assert.equal(comparison.total, 7559)
  assert.equal(comparison.places, 217)
  assert.deepEqual(comparison.matches.map((r) => r.iso).sort(), ['BWA', 'LSO', 'SWZ', 'TLS', 'ZMB', 'ZWE'])
  assert.deepEqual(
    comparison.matches.map((r) => [r.iso, r.count]),
    record.packet.comparison.affected,
  )
})
