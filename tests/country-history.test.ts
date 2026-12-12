import assert from 'node:assert/strict'
import test from 'node:test'
import { countryHistory, countryPlot, defaultComparison, highlights, historyURL } from '../src/atlas/country-history.ts'
import { countries, indicators, places } from '../src/atlas/data.ts'
import { GET, getStaticPaths } from '../src/pages/world/history/[id].json.ts'
import type { Point } from '../src/atlas/format.ts'

test('The year cursor opens on the latest shared observation, never filling a gap', () => {
  const home: Point[] = [[1990, -1], [1991, 0], [1993, 1]]
  const plot = countryPlot({ home, peer: [[1991, 2], [1992, 4], [1994, 6]] })!
  assert.equal(plot.latest, 1991)
  assert.equal(plot.common, 1)
  assert.equal(plot.x(1992), 50)
  assert.equal(plot.line({ points: home }).replace(/[^ML]/g, ''), 'MLM')
  assert.ok(plot.y(6) < plot.y(0))
  assert.equal(countryPlot({ home, peer: [[1992, 0]] })?.latest, 1993)
  assert.equal(countryPlot({ home: [], peer: [] }), undefined)
  const single = countryPlot({ home: [[2001, 0]], peer: [] })!
  assert.deepEqual(single.labels, [2001])
  assert.equal(single.x(2001), 50)
  assert.equal(single.y(0), 50)
})

test('Out-of-range water shares remain in the source but never appear in the plotted series', () => {
  const original: Point[] = [[1990, -1], [1991, 0], [1992, 100], [1993, 101]]
  const fixture = { name: 'Place', region: '', series: { water_agriculture: original } }
  assert.deepEqual(countryHistory({ id: 'water_agriculture', countries: { XYZ: fixture } }), { XYZ: [[1991, 0], [1992, 100]] })
  assert.equal(original.length, 4)
})

test('The history route includes each indicator and exactly preserves the selected release', async () => {
  assert.deepEqual(getStaticPaths().map(({ params }) => params.id), indicators.map((i) => i.id))
  assert.equal(historyURL({ id: 'life_expectancy' }), '/world/history/life_expectancy.json')
  const result = await GET({ params: { id: 'life_expectancy' } }).json()
  for (const { iso } of places) {
    const home = countries[iso].series
    assert.deepEqual(result[iso], home.life_expectancy)
    assert.ok(highlights.filter((id) => home[id]?.length).length >= 5)
    assert.ok(countryPlot({ home: result[iso], peer: result.WLD })!.common > 0)
  }
  assert.equal(defaultComparison({ id: 'population', unit: 'people' }), '')
  assert.equal(defaultComparison({ id: 'life_expectancy', unit: 'years' }), 'WLD')
})

test('Every historical chart has finite axes and unique readable ticks', () => {
  for (const { id } of indicators) {
    const data = countryHistory({ id, countries })
    for (const home of Object.values(data)) {
      const plot = countryPlot({ home, peer: [] })!
      assert.ok(plot.ticks.length > 0 && plot.ticks.length <= 7, id)
      assert.ok(plot.ticks.every(Number.isFinite), id)
      assert.ok(!/NaN|Infinity/.test(plot.line({ points: home })), id)
      assert.equal(new Set(plot.labels).size, plot.labels.length)
    }
  }
})
