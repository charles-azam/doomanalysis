import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countries, indicatorMap } from '../src/atlas/data.ts'
import { localContext, localMeasure } from '../src/chronicle/context.ts'
import { loadEdition } from '../src/chronicle/edition.ts'
import { threads } from '../src/chronicle/story.ts'

const place = { iso: 'TST', name: 'Test', url: '/world/test/' }

test('dispatch context keeps reported zero, censored observations and gaps distinct', () => {
  const series = {
    electricity_per_capita: [
      [2019, 328],
      [2026, 378],
    ] as [number, number][],
  }
  assert.equal(localMeasure({ thread: 'grid', place, series }), undefined)
  const alternative = localMeasure({
    thread: 'grid',
    place,
    series: {
      ...series,
      electricity_access: [
        [2023, 80],
        [2024, 0],
      ],
    },
  })
  assert.equal(alternative?.value, '0%')
  assert.equal(alternative?.url, '/world/test/?indicator=electricity_access&year=2024')
  const floor = localMeasure({ thread: 'harvest', place, series: { undernourishment: [[2022, 2.5]] } })
  assert.equal(floor?.value, '≤2.5%')
})

test('the first choice is the thematic indicator even when an alternative is newer', () => {
  const measure = localMeasure({ thread: 'care', place, series: { physicians: [[2020, 3]], health_coverage: [[2024, 90]] } })
  assert.equal(measure?.value, '3 per 1,000 people')
  assert.equal(measure?.sourceURL, indicatorMap.physicians.url)
  assert.equal(measure?.year, 2020)
})

test('each 2050 dispatch origin has local context that opens the reported country, series and year', () => {
  const edition = loadEdition()
  const context = localContext(edition)
  const full = localContext({ locations: edition.locations })
  for (const thread of threads) {
    for (const line of edition.stories[thread].flat().filter((l) => l.year <= 2050)) {
      assert.ok(context[line.origin][thread], line.id)
      for (const iso of [line.origin, line.other].filter(Boolean)) {
        const measure = context[iso][thread]
        assert.deepEqual(measure, full[iso][thread])
        if (!measure) continue
        const url = new URL(measure.url, 'https://doomanalysis.com')
        const id = url.searchParams.get('indicator')!
        assert.equal(url.pathname, edition.locations[iso].url)
        assert.equal(url.searchParams.get('year'), String(measure.year))
        assert.equal(measure.sourceURL, indicatorMap[id].url)
        assert.equal(measure.source, indicatorMap[id].source)
        assert.equal(measure.label, indicatorMap[id].name)
        assert.ok(measure.value.endsWith(indicatorMap[id].unit))
        const series = countries[iso].series
        assert.equal(measure.year, series[id].findLast(([y]) => y >= 2020 && y <= 2025)?.[0])
        const primary = edition.background[thread].stat.metric
        if (series[primary]?.some(([y]) => y >= 2020 && y <= 2025)) assert.equal(id, primary)
      }
    }
  }
  assert.equal(context.MNP.compute, undefined)
  assert.equal(full.FRA.grid?.url, '/world/france/?indicator=electricity_per_capita&year=2025')
})
