import assert from 'node:assert/strict'
import test from 'node:test'
import { violenceYears, kinds, link } from '../src/atlas/country-violence.ts'
import { demographicSeries, politicalSeries } from '../src/atlas/country-society.ts'
import { localViolence, selection, explore } from '../src/atlas/struggles.ts'
import { countries, places } from '../src/atlas/data.ts'
import { population } from '../src/atlas/population.ts'

test('a zero-death record remains inspectable and an unknown intervention never becomes domestic-only', () => {
  const panel = violenceYears({ start: 2000, end: 2002, rows: [
    [2000, 1, 'unspecified', 0, 0, 2, 1, null],
    [2002, 1, 'internationalized', 1, 0, 3, 1, 2],
    [2002, 2, 'interstate', 2, 2, 6, 2, 1],
    [2002, 3, 'unspecified', 3, 2, 4, 1, null],
  ] })
  assert.equal(panel.get(1999), undefined)
  assert.equal(panel.get(2000)?.rows.length, 1)
  assert.equal(panel.get(2001)?.deaths, 0)
  assert.equal(panel.get(2001)?.rows.length, 0)
  assert.deepEqual(panel.get(2002)?.rows.map(row => row[1]), [3, 2, 1])
  assert.equal(panel.get(2002)?.totals.internal, 0)
  assert.equal(panel.get(2002)?.totals.unspecified, 3)
  assert.equal(panel.get(2002)?.deaths, 6)
})

test('demographic comparisons keep irregular stock dates, net flows, asylum and origin distinct', () => {
  const colombia = demographicSeries({ iso: 'COL' })
  const series = (id: string) => colombia.find(row => row.id === id)!.points
  assert.deepEqual(series('migrants').slice(-2), [[2020, 3.8], [2024, 5.8]])
  assert.deepEqual(series('net_migration').at(-1), [2023, 154521])
  const france = demographicSeries({ iso: 'FRA' })
  assert.deepEqual(france.find(r => r.id === 'refugees_hosted')?.points.at(-1), [2025, 788419])
  assert.deepEqual(france.find(r => r.id === 'refugees_abroad')?.points.at(-1), [2025, 166])
  for (const { iso } of places) {
    for (const { id, points } of demographicSeries({ iso })) {
      const expected = countries[iso].series[id!] ?? []
      assert.deepEqual(points, expected.filter(([y]) => id !== 'net_migration' || y <= population.lastEstimate))
    }
  }
})

test('political histories show V-Dem expert counts and bounds only for retained estimates', () => {
  const france = politicalSeries({ iso: 'FRA' })
  assert.deepEqual(france.find(r => r.title === 'Governing party elites')?.points.at(-1), [2025, 60, 5])
  assert.deepEqual(france.find(r => r.title === 'Business elites')?.points.at(-1), [2025, 0, 5])
  assert.deepEqual(france.find(r => r.title === 'Political polarization')?.points.at(-1), [2025, 1.43, 5, 0.778, 2.093])
  assert.ok(politicalSeries({ iso: 'GIB' }).every(r => !r.points.length))
  for (const place of places) {
    for (const { unit, points } of politicalSeries(place)) {
      for (const [, v, n, low, high] of points) {
        assert.ok(n && n >= 5)
        if (unit === '%') assert.ok(v >= 0 && v <= 100 && low === undefined && high === undefined)
        else assert.ok(low !== undefined && low <= v && high !== undefined && high >= v)
      }
    }
  }
})

test('country panels reconcile with named records, including cross-border events and special locations', () => {
  assert.equal(localViolence({ iso: 'GIB' }), undefined)
  assert.deepEqual(localViolence({ iso: 'SGP' })?.rows, [])
  const combined = localViolence({ iso: 'PSE' })!
  assert.equal(combined.country, 'GW666')
  assert.ok(combined.scope)
  assert.deepEqual(combined, localViolence({ iso: 'ISR' }))
  const ukraine = violenceYears(localViolence({ iso: 'UKR' })!)
  assert.equal(ukraine.get(1991), undefined)
  assert.equal(ukraine.get(2025)?.rows[0][3], 90323)
  for (const iso of ['FRA', 'COL', 'KEN', 'SGP', 'NGA', 'UKR', 'RUS']) {
    const report = localViolence({ iso })!
    const { annual } = explore({ country: iso, year: 2025, q: '', kind: 'all' })
    for (const [year, { deaths, rows, totals }] of violenceYears(report)) {
      assert.equal(deaths, annual.get(year))
      assert.equal(deaths, kinds.reduce((sum, kind) => sum + totals[kind], 0))
      for (const [, pair] of rows) {
        assert.ok(report.actors[pair].every(Boolean))
        const target = selection({ search: link({ country: iso, year, pair }).split('?')[1] })
        assert.deepEqual([target.country, target.year, target.pair], [iso, year, pair])
      }
    }
  }
})
