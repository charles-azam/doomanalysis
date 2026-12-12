import test from 'node:test'
import assert from 'node:assert/strict'
import { pressureSample, replayPressure, severeCases, known, brier, improvement } from '../src/atlas/pressure.ts'
const sample = pressureSample()
const predictions = replayPressure({ sample })
test('The pressure panel is measured before target, including delayed food and elite inputs', () => {
  assert.ok(sample.every((r) => r.supply.year === r.target - 3 && r.target >= 2014))
  const early = predictions.filter((r) => r.target === 2020)
  const changed = replayPressure({ sample: sample.map((r) => (r.target <= 2018 ? r : { ...r, event: r.event === 1 ? 0 : 1 })) })
  assert.deepEqual(
    early.map((r) => r.p),
    changed.filter((r) => r.target === 2020).map((r) => r.p),
  )
  const cutoff = sample.filter((r) => r.target <= 2018 && r.event !== undefined).length
  assert.ok(early.length > 0 && early.every((r) => r.train === cutoff))
})
test('Severe declines include missing cases, not only complete observations', () => {
  const severe = severeCases({ attempts: predictions })
  assert.equal(severe.length, 12)
  assert.equal(severe.filter((r) => r.reason === 'Scored').length, 6)
  assert.equal(severe.find((r) => r.iso === 'YEM')?.reason, 'Incomplete inputs')
  assert.equal(severe.find((r) => r.iso === 'HTI')?.reason, 'No outcome')
  const held = predictions.filter(known)
  assert.equal(held.length, 750)
  assert.equal(predictions.length - held.length, 44)
  assert.equal(held.filter((r) => r.event).length, 68)
  assert.equal(brier(held, 'economic').toFixed(6), '0.047790')
  assert.equal(brier(held, 'interaction').toFixed(6), '0.047864')
  const ci = improvement({ rows: held })
  assert.ok(ci.low < 0 && ci.high > 0)
  assert.equal(improvement({ rows: held, period: true }).n, 3)
})
