import assert from 'node:assert/strict'
import test from 'node:test'
import { occupations, workSample } from '../src/data/robot-work.ts'

test('US job counts come from distinct 2025 line items in BLS table 1.2', () => {
  assert.equal(workSample.year, 2025)
  assert.equal(new Set(occupations.map(({ soc }) => soc)).size, occupations.length)
  assert.deepEqual(Object.fromEntries(occupations.map(({ soc, jobs }) => [soc, jobs / 1000])), {
    '53-7064': 555.5, '53-7065': 2804.3, '51-2028': 246.3,
    '37-2011': 2432.6, '47-2061': 1489.3, '47-2111': 821.0,
  })
  for (const { source } of occupations) assert.ok(source.startsWith('https://www.bls.gov/ooh/'))
  assert.equal(workSample.jobs, 8_349_000)
})

test('exposure weights assumed task hours by jobs and keeps work years separate from job counts', () => {
  assert.equal(workSample.shiftHours, 8)
  for (const role of occupations) {
    assert.ok(role.hours >= 0 && role.hours <= workSample.shiftHours)
    assert.equal(role.share, role.hours / workSample.shiftHours)
  }
  const exposed = occupations.reduce((sum, role) => sum + role.hours * role.jobs * 250, 0)
  assert.equal(exposed, 7_266_350_000)
  assert.equal(workSample.exposedHours, exposed)
  assert.equal(workSample.annualHours, 8_349_000 * 2000)
  assert.equal(workSample.share, exposed / workSample.annualHours)
  assert.equal(workSample.equivalents, exposed / 2000)
  const largest = occupations.reduce((a, b) => a.jobs * a.hours > b.jobs * b.hours ? a : b)
  assert.equal(largest.soc, '53-7065')
  assert.ok(occupations.find(({ soc }) => soc === '53-7064')!.hours > largest.hours)
})
