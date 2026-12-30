import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join, readArchive, seriesFile } from '../src/data/atlas/history.ts'
import { edges as chosen, pastAndFuture, senses } from '../src/data/atlas/measures.ts'
import { metrics } from '../src/data/atlas/metrics.ts'
import { aheadFileOf, mapPlaces } from '../src/data/atlas/world-map.ts'
import { nations } from '../src/data/century/nations.ts'
import levelsFile from '../src/data/century/levels.json' with { type: 'json' }
import { levels, outcomes, type LevelsFile } from '../src/model/century/levels.ts'
import { colorIn, edgesOf, noFigure, round, stepsOf } from '../src/model/map-steps.ts'
import { linesOf, openingYear, pointIn, rankedIn, sheetOfAhead, sheetOfSeries, type AheadFile } from '../src/model/world-map.ts'

test('mock figures: the map opens on the last full year, ranks a year, keeps gaps and tells the simulated part from the record', () => {
  const file: AheadFile = { code: 'life', from: 2023, past: { AAA: [50, 60, 70], BBB: [80, 81, 82] }, years: [2030, 2035], ahead: { AAA: [[65, 72, 80], [66, 75, 84]], BBB: [[80, 83, 86], [79, 84, 88]] } }
  const sheet = sheetOfAhead({ file: file })
  assert.deepEqual([sheet.years, sheet.until, openingYear({ sheet: sheet })], [[2023, 2024, 2025, 2030, 2035], 2025, 2025])
  assert.deepEqual(pointIn({ sheet: sheet, id: 'AAA', year: 2030 }), { year: 2030, value: 72, low: 65, high: 80 })
  assert.deepEqual(rankedIn({ sheet: sheet, year: 2023 }), [{ id: 'BBB', value: 80 }, { id: 'AAA', value: 50 }])
  const { past, ahead } = linesOf({ points: sheet.values.get('AAA')!, until: sheet.until })
  assert.deepEqual([past.map((line) => line.map(({ year }) => year)), ahead.map(({ year }) => year)], [[[2023, 2024, 2025]], [2025, 2030, 2035]], 'the simulated line starts where the record ends')

  // A release with one country only is not the year a reader is shown first, and a gap of many years breaks the line.
  const measured = sheetOfSeries({ file: { code: 'X', firstYear: 2000, lastYear: 2010, values: { AAA: [1, null, 3, null, null, null, null, null, 9, 9, 10], BBB: [5, null, null, null, null, null, null, null, 6, 7, null] } } })
  assert.deepEqual([measured.years, openingYear({ sheet: measured })], [[2000, 2002, 2008, 2009, 2010], 2009])
  assert.equal(pointIn({ sheet: measured, id: 'BBB', year: 2010 }), undefined)
  assert.deepEqual(linesOf({ points: measured.values.get('AAA')!, until: 2010 }), { past: [[{ year: 2000, value: 1 }, { year: 2002, value: 3 }], [{ year: 2008, value: 9 }, { year: 2009, value: 9 }, { year: 2010, value: 10 }]], ahead: [] })

  assert.deepEqual([0, 0.0123, 34, 740, 8200, -3].map((value) => round({ value: value })), [0, 0.01, 20, 500, 10_000, -2])
  const better = stepsOf({ edges: [60, 70, 75, 80], sense: 'better' }), worse = stepsOf({ edges: [60, 70, 75, 80], sense: 'worse' })
  assert.equal(better.length, 5)
  assert.deepEqual(better.map(({ color }) => color), worse.map(({ color }) => color).reverse())
  assert.deepEqual([59.9, 60, 85, null].map((value) => colorIn({ steps: better, value: value })), [better[0].color, better[1].color, better[4].color, noFigure])
})

test('Every statistic of the map has classes that tell countries apart, in its latest year and over the whole record', () => {
  const archive = readArchive({ path: 'src/data/atlas/history.json.gz' }), joined = join({ archive: archive })
  for (const code of [...Object.keys(senses), ...Object.keys(chosen)]) assert.ok(metrics.some(([key]) => key === code), code)
  for (const [code, name] of metrics) {
    const sheet = sheetOfSeries({ file: seriesFile({ code: code, archive: archive, joined: joined }) }), values = [...sheet.values.values()].flatMap((points) => points.map(({ value }) => value))
    const edges = chosen[code] ?? edgesOf({ values: values }), steps = stepsOf({ edges: edges, sense: senses[code] ?? 'more' }), latest = rankedIn({ sheet: sheet, year: openingYear({ sheet: sheet }) })
    assert.ok(edges.length >= 3 && edges.every((edge, at) => at === 0 || edge > edges[at - 1]), `${name}: ${edges}`)
    assert.equal(new Set(steps.map(({ color }) => color)).size, steps.length, name)
    const counts = steps.map((step) => latest.filter(({ value }) => colorIn({ steps: steps, value: value }) === step.color).length)
    assert.ok(Math.max(...counts) < 0.8 * latest.length, `${name}: ${counts} at ${edges}`)
  }
})

test('The three figures that run to 2100 hold every simulated country, and every place of the map has a name', () => {
  for (const { code, edges } of pastAndFuture) {
    const file = aheadFileOf({ code: code }), sheet = sheetOfAhead({ file: file })
    assert.equal(edges.length, 4)
    assert.deepEqual([sheet.values.size, sheet.years[0], sheet.until, sheet.years.at(-1), openingYear({ sheet: sheet })], [nations.length, 1960, 2025, 2100, 2025])
    for (const [iso3, points] of sheet.values) for (const { year, value, low = value, high = value } of points) assert.ok(value > 0 && low <= value && value <= high, `${iso3} ${code} ${year}`)
  }
  assert.equal(new Set(mapPlaces.map(({ id }) => id)).size, mapPlaces.length)
  assert.equal(mapPlaces.filter(({ path }) => path !== undefined).length, nations.length, 'each simulated country leads to its page')
  for (const { id, name, numeric } of mapPlaces) assert.ok(name.length > 0 && numeric.length > 0, id)
})

test('The front page says the five levels in words, each once and with its colour', () => {
  assert.deepEqual(outcomes.flatMap(({ from, to }) => Array.from({ length: to - from + 1 }, (_, at) => from + at)), levels.map(({ level }) => level))
  for (const { to, color } of outcomes) assert.equal(color, levels[to - 1].color)
  // The first two are told together because hardly a future stays under the first.
  const { rows, futures } = levelsFile as unknown as LevelsFile
  for (const row of Object.values(rows)) assert.ok(row.levels[0] < 0.01 * futures)
})
