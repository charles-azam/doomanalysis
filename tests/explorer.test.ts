import test from 'node:test'
import assert from 'node:assert/strict'
import { places, indicators, countries, commonYear } from '../src/atlas/data.ts'
import { countryHistory } from '../src/atlas/country-history.ts'
import { scaleFor, rowsByYear, csvForYear } from '../src/atlas/explorer.ts'
import { release, replicate } from '../src/atlas/astra.ts'

test('fixed colour boundaries extend to values outside the reference year', () => {
  const scale = scaleFor({ values: [1, 2, 3, 4, 5, 6] })
  assert.equal(scale.shade(-100), scale.shade(1))
  assert.equal(scale.shade(7), scale.shade(6))
  assert.notEqual(scale.shade(1), scale.shade(2))
})
test('CSV preserves absent values, zero and reporting floors', () => {
  const rows = csvForYear({
    id: 'undernourishment',
    year: 2024,
    unit: '%',
    source: 'X',
    places: places.slice(0, 3),
    series: { [places[0].iso]: [[2023, 1]], [places[1].iso]: [[2024, 2.5]], [places[2].iso]: [[2024, 0]] },
  }).split('\r\n')
  assert.match(rows[1], /2024,,,/)
  assert.match(rows[2], /2024,2.5,at or below,/)
  assert.match(rows[3], /2024,0,,/)
})
test('each atlas layer has a usable scale, sorted comparable data and no double counted countries', () => {
  for (const { id } of indicators) {
    const series = countryHistory({ id, countries })
    const years = rowsByYear({ series, places })
    const baseline = years.get(commonYear({ id }))
    assert.ok(baseline?.length, id)
    const scale = scaleFor({ values: baseline.map((p) => p.value) })
    for (const entries of years.values()) {
      assert.equal(new Set(entries.map((r) => r.iso)).size, entries.length)
      assert.ok(
        entries.every((r, i) => Number.isFinite(r.value) && scale.shade(r.value) && (!i || r.value <= entries[i - 1].value)),
        id,
      )
    }
  }
})
test('released subjective estimate follows the frozen median protocol and fails closed', () => {
  const { runs, median, packet } = release
  assert.deepEqual(
    runs.map((r) => r.id),
    ['A', 'B', 'C'],
  )
  assert.equal(median, 0.02)
  assert.throws(() => replicate({ answers: runs.slice(0, 2) }))
  assert.throws(() => replicate({ answers: runs.map((r) => ({ ...r, probability: NaN })) }))
  assert.equal(replicate({ answers: [0.7, 0.1, 0.8].map((probability) => ({ probability, date: packet.asOf })) }), 0.7)
  for (const r of runs) {
    const ids = [...r.rationale.matchAll(/\[([a-z-]+)\]/g)].map((m) => m[1])
    assert.ok(ids.length && ids.every((id) => packet.evidence.some((e) => e.id === id)))
  }
})
