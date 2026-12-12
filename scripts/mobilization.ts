import { readFileSync } from 'node:fs'
import { issue, register, settle } from '../src/atlas/mobilization.ts'
import assert from 'node:assert/strict'

const [command, version, path] = process.argv.slice(2)
if (command === 'check') {
  const expected = register()
  const actual = issue()
  for (const [i, row] of actual.forecasts.entries()) {
    // The historical comparison fit can differ by a few floating-point bits across platforms.
    const history = expected.forecasts[i].p.history
    assert.ok(Math.abs(row.p.history - history) < 1e-12)
    row.p.history = history
  }
  assert.deepEqual(actual, expected)
  console.log('Verified', expected.forecasts.length, 'frozen forecasts')
} else if (command === 'score' && path) {
  console.log(JSON.stringify(settle({ text: readFileSync(path, 'utf8'), version: Number(version) }), null, 2))
} else throw Error('Use check or score 18 outcomes.csv')
