import assert from 'node:assert/strict'
import test from 'node:test'
import { GET } from '../src/pages/atlas/earth/coverage.json.ts'
import { datasets, loadBook } from '../src/model/earth/archive.ts'

test('the public dictionary covers all recorded years, including isolated and joint observations', async () => {
  const response = GET()
  assert.equal(response.headers.get('Content-Type'), 'application/json')
  const { books } = await response.json()
  assert.deepEqual(Object.keys(books), datasets)
  let fields = 0
  let values = 0
  for (const key of datasets) {
    const { areas, flags, series, areaFile, yearFile } = books[key]
    const archive = loadBook(key)
    assert.equal(areaFile, 'https://doomanalysis.com/atlas/earth/' + key + '/{area}.json')
    assert.equal(yearFile, 'https://doomanalysis.com/atlas/earth/' + key + '/{year}.json')
    assert.deepEqual(Object.keys(areas).sort(), Object.keys(archive).sort())
    const usage = new Map<string, Set<string>>()
    for (const [area, country] of Object.entries(archive)) {
      for (const [code, years] of Object.entries(country)) {
        const used = usage.get(code) ?? new Set<string>()
        for (const [year, [, flag]] of Object.entries(years)) {
          if (!flags[flag] || !series[code]?.byYear[year]) assert.fail([key, area, code, year, flag].join(' '))
          used.add(area)
          values++
        }
        usage.set(code, used)
      }
    }
    for (const code of Object.keys(series)) {
      const row = series[code]
      const years = Object.keys(row.byYear).map(Number)
      assert.equal(row.firstYear, Math.min(...years))
      assert.equal(row.lastYear, Math.max(...years))
      assert.equal(row.reportingAreas, usage.get(code)?.size)
      assert.equal(
        row.observations,
        years.reduce((sum, year) => sum + row.byYear[year], 0),
      )
      assert.match(row.sources[0], /^https:\/\//)
      fields++
    }
  }
  assert.equal(fields, 167)
  assert.equal(values, 1292451)
  assert.equal(books.water.series['4192'].byYear[2023], 190)
  assert.equal(books.water.series['4192'].unit, '%')
  assert.equal(books.forest.series['1a_forestArea'].byYear[1991], undefined)
  assert.equal(books.forest.series['1a_forestArea'].byYear[1990], 217)
  assert.equal(books.emissions.flags['JRC FRA+MCO'], 'France & Monaco')
  assert.equal(books.emissions.series.gap.sources.length, 2)
})
