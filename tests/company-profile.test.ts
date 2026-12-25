import assert from 'node:assert/strict'
import { test } from 'node:test'
import companies from '../src/data/atlas/company-profile.json' with { type: 'json' }
import { activities, companyRows, companySource, ranking } from '../src/model/company-profile.ts'

test('figure links use the edition and point to the named company or corresponding industry', () => {
  const title = 'A-B & C'
  const source = companySource({ name: title })
  assert.equal(source, ranking + '#:~:text=A%2DB%20%26%20C')
  assert.match(companySource({ name: title, industry: 475439 }), /content_475439\.htm#:~:text=A%2DB%20%26%20C$/)
  assert.deepEqual(companyRows({ id: 'XXX' }), [])
  assert.deepEqual(companyRows({ id: 'constructor' }), [])
})

test('the 2026 Global 500 reconciles ranks, activities, revenue and profit across all profiles', () => {
  const ids = Object.keys(companies)
  assert.equal(ids.length, 36)
  const rows = ids.flatMap((id) => companyRows({ id })).sort((a, b) => a[0] - b[0])
  assert.equal(rows.length, 500)
  assert.equal(new Set(rows.map((r) => r[2])).size, 57)
  for (const [index, [rank, name, sector, revenue, profit]] of rows.entries()) {
    assert.equal(rank, index + 1)
    assert.ok(name && activities[sector])
    assert.ok(revenue > 0 && (!index || revenue <= rows[index - 1][3]))
    assert.ok(Number.isFinite(profit))
  }
  assert.equal((rows.reduce((sum, r) => sum + r[3], 0) / 1e6).toFixed(1), '43.1')
  assert.equal((rows.reduce((sum, r) => sum + (r[4] ?? 0), 0) / 1e6).toFixed(1), '3.4')
})

test('country totals match the publisher and Taiwanese headquarters are counted once', () => {
  for (const [id, size, leader] of [
    ['USA', 141, 'Amazon.com'],
    ['CHN', 116, 'State Grid'],
    ['TWN', 6, 'Hon Hai Precision Industry'],
    ['DEU', 28, 'Volkswagen'],
    ['FRA', 24, 'TotalEnergies'],
    ['JPN', 40, 'Toyota Motor'],
    ['KOR', 13, 'Samsung Electronics'],
  ] as const) {
    const rows = companyRows({ id })
    assert.equal(rows.length, size)
    assert.equal(rows[0][1], leader)
    assert.ok(rows.every((r, i) => !i || r[0] > rows[i - 1][0]))
  }
  assert.deepEqual(
    companyRows({ id: 'FRA' })
      .slice(0, 10)
      .map(([rank, name]) => [rank, name]),
    [
      [40, 'TotalEnergies'],
      [58, 'BNP Paribas'],
      [74, 'Electricité de France'],
      [94, 'AXA'],
      [103, 'Société Générale'],
      [106, 'Carrefour'],
      [126, 'Christian Dior'],
      [149, 'Vinci'],
      [150, 'Crédit Agricole'],
      [160, 'Engie'],
    ],
  )
  assert.deepEqual(companyRows({ id: 'DEU' })[0], [13, 'Volkswagen', 475420, 363090.5, 8259.7])
  assert.deepEqual(companyRows({ id: 'JPN' })[1], [55, 'Honda Motor', 475420, 144625.1, -2812.9])
})
