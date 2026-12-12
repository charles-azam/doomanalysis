import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aiWork, aiWorkFor } from '../src/atlas/ai-work.ts'
import { byISO } from '../src/atlas/data.ts'

test('ILO figure 6 preserves each place’s employment year and both sex-specific denominators', () => {
  assert.equal(Object.keys(aiWork.countries).length, 77)
  for (const [iso, row] of Object.entries(aiWork.countries)) {
    assert.ok(byISO[iso])
    assert.ok(Number.isInteger(row.year) && row.year >= 2009 && row.year <= 2023)
    for (const value of [row.women, row.men]) assert.ok(Number.isInteger(value) && value >= 0 && value <= 100)
    assert.deepEqual(aiWorkFor({ iso }), { ...aiWork.brief, ...row })
  }
  assert.equal(aiWork.brief.published, '2026-03-05')
  assert.match(aiWork.brief.url, /\.pdf#page=7$/)
  assert.deepEqual(aiWork.countries.CPV, { women: 23, men: 15, year: 2009 })
  assert.deepEqual(aiWork.countries.COL, { women: 36, men: 21, year: 2023 })
  assert.deepEqual(aiWork.countries.IRQ, { women: 18, men: 26, year: 2021 })
  assert.deepEqual(aiWork.countries.BGD, { women: 3, men: 29, year: 2022 })
  assert.deepEqual(aiWork.countries.FRA, { women: 37, men: 27, year: 2023 })
})

test('reported zero, equal shares and missing places remain distinct', () => {
  assert.equal(aiWorkFor({ iso: 'TZA' })?.women, 0)
  assert.deepEqual(aiWork.countries.LKA, { women: 22, men: 22, year: 2022 })
  for (const iso of ['USA', 'IND', 'WLD', 'MSR', 'toString', '__proto__']) assert.equal(aiWorkFor({ iso }), null)
})

test('the world uses ILO Working Paper 140 figure 20 directly, across all four exposure gradients', () => {
  const { women, men, year, url } = aiWork.world
  assert.deepEqual({ women, men, year }, { women: 28, men: 21, year: 2025 })
  assert.match(url, /WP140_web\.pdf#page=46$/)
  assert.notEqual(aiWork.world.sha256, aiWork.brief.sha256)
})
