import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { compareMortality, mortalitySource } from '../src/chronicle/sources.ts'
import packet from '../research/astra/national/packet.json' with { type: 'json' }

test('a missing year stays missing and the UN projection period is excluded', () => {
  const life = [73, null, 74, 75, 76]
  const rows = compareMortality({ iso: 'FRA', life })
  assert.deepEqual(
    rows.map(({ year, wdi }) => [year, wdi]),
    [
      [2020, 73],
      [2022, 74],
      [2023, 75],
    ],
  )
  assert.equal(rows[1].wpp, mortalitySource.countries.FRA.life[2])
  assert.equal(rows[1].difference, 74 - rows[1].wpp)
  assert.deepEqual(compareMortality({ iso: 'CHI', life }), [])
  assert.deepEqual(compareMortality({ iso: 'constructor', life }), [])
})

test('the 2024 WPP release covers four overlapping estimates per matched study area', () => {
  const raw = readFileSync('research/astra/national/sources.json')
  assert.equal(createHash('sha256').update(raw).digest('hex'), '44bb0ae675358542b6b49e58f6f3e40df1d3a9754030c9a38a0c760e32c623a5')
  assert.equal(mortalitySource.sha256, '286ac36bb1415e2e1ade03acfef0a29f0e4c087e2f78e38c48f50c5df89082bc')
  assert.deepEqual(mortalitySource.unmatched, ['CHI'])
  assert.deepEqual(mortalitySource.years, [2020, 2021, 2022, 2023])
  assert.deepEqual(
    Object.keys(mortalitySource.countries),
    packet.places
      .map((p) => p.iso)
      .filter((iso) => iso !== 'CHI')
      .sort(),
  )
  for (const { iso, life } of packet.places) {
    const rows = compareMortality({ iso, life })
    if (iso === 'CHI') {
      assert.deepEqual(rows, [])
      continue
    }
    assert.deepEqual(
      rows.map((r) => r.year),
      mortalitySource.years,
    )
    for (const row of rows) {
      assert.equal(row.wdi, life[row.year - 2020])
      assert.ok(row.wpp > 0)
      assert.equal(row.difference, row.wdi - row.wpp)
    }
  }
})

test('both releases report the steep 2022 dip for the Central African Republic', () => {
  const place = packet.places.find((p) => p.iso === 'CAF')!
  const rows = compareMortality({ iso: place.iso, life: place.life })
  assert.deepEqual(
    rows.map((r) => r.wpp),
    [50.5959, 40.2791, 18.8177, 57.4077],
  )
  assert.deepEqual(
    rows.map((r) => r.wdi),
    [50.596, 40.279, 18.818, 57.408],
  )
  assert.ok(rows.every((r) => Math.abs(r.difference) < 0.001))
})

test('differences can point either way and the largest gap is in the US Virgin Islands', () => {
  const annual = packet.places.flatMap(({ iso, life }) => compareMortality({ iso, life }).map((row) => ({ iso, ...row })))
  assert.equal(annual.length, 864)
  const gaps = annual.filter((r) => Math.abs(r.difference) >= 1)
  assert.equal(gaps.length, 31)
  assert.equal(new Set(gaps.map((r) => r.iso)).size, 14)
  const ordered = annual.sort((a, b) => a.difference - b.difference)
  assert.equal(ordered[0].iso, 'MKD')
  assert.ok(ordered[0].difference < 0)
  const biggest = ordered.at(-1)!
  assert.ok(biggest.difference > Math.abs(ordered[0].difference))
  assert.deepEqual([biggest.iso, biggest.year, biggest.wdi, biggest.wpp], ['VIR', 2021, 80.06829268292682, 74.6132])
})
