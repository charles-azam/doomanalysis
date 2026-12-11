import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  calibration,
  cohortFor,
  forecastPanel,
  issue,
  protocol,
  replay,
  scores,
  type Ledger,
  type Panel,
  type Result,
} from '../src/atlas/forecast.ts'
import type { Country, Point } from '../src/atlas/format.ts'

function history({ declines }: { declines: number }): Point[] {
  return Array.from({ length: 15 }, (_, i) => [2011 + i, i < declines ? -1 : 0])
}

test('complete local and pooled histories are averaged, ignoring aggregates, missing histories and unfinished years', () => {
  const mock = (values: Point[]): Country => ({ name: 'Test', region: 'Test', series: { [protocol.indicator]: values } })
  const panel = forecastPanel({
    countries: {
      AAA: mock(history({ declines: 3 })),
      BBB: mock(history({ declines: 9 })),
      CCC: mock(history({ declines: 0 }).slice(1)),
      WLD: mock(history({ declines: 15 })),
    },
  })
  const cohort = cohortFor({ panel, target: 2027 })
  assert.equal(cohort.predictions.length, 2)
  assert.equal(cohort.observations, 30)
  assert.equal(cohort.totalDeclines, 12)
  assert.equal(cohort.pooled, 0.4)
  assert.equal(cohort.predictions[0].local, 0.2)
  assert.equal(cohort.predictions[1].probability, 0.5)
  panel.AAA.set(2026, 9).set(2027, -6).set(2028, -8)
  panel.BBB.set(2026, -8)
  assert.deepEqual(cohortFor({ panel, target: 2027 }), cohort)
})

test('the replay counts a missing target only after fitting and treats zero growth as no decline', () => {
  const panel: Panel = { AAA: new Map(), BBB: new Map() }
  for (let year = 1990; year <= 2025; year++) {
    panel.AAA.set(year, 0)
    if (year !== 2025) panel.BBB.set(year, -1)
  }
  const { results, issued } = replay({ panel })
  assert.equal(issued, 40)
  assert.equal(results.length, 39)
  const row = results.at(-1)!
  assert.equal(row.target, 2025)
  assert.equal(row.outcome, 0)
  assert.equal(row.probability, 0.25)
  assert.equal(row.pooled, 0.5)
  assert.equal(row.persistence, 0)
})

test('Brier score is an average squared error and calibration retains probabilities on bin edges', () => {
  const row: Result = { target: 2021, iso: 'AAA', outcome: 0, pooled: 0.5, local: 0, declines: 0, probability: 0, persistence: 0 }
  const results: Result[] = [row, { ...row, probability: 0.5, outcome: 1 }, { ...row, probability: 1, outcome: 1 }]
  assert.equal(scores({ results }).blended, 0.25 / 3)
  assert.deepEqual(
    calibration({ results }).map((bin) => bin.lower),
    [0, 50, 90],
  )
})

test('the frozen forecast and historical replay reproduce exactly from the published WDI vintage', () => {
  const dataset = JSON.parse(readFileSync('src/data/atlas/series.json', 'utf8')) as {
    release: Record<string, string>
    countries: Record<string, Country>
  }
  const ledger = JSON.parse(readFileSync('src/data/atlas/forecast-2027.json', 'utf8')) as Ledger
  assert.deepEqual(issue(dataset), ledger)
  const { results, issued } = replay({ panel: forecastPanel(dataset) })
  assert.equal(ledger.cohort.predictions.length, 185)
  assert.equal(issued, 3929)
  assert.equal(results.length, 3894)
  assert.equal(scores({ results }).declines, 999)
  assert.equal(
    calibration({ results }).reduce((n, bin) => n + bin.n, 0),
    results.length,
  )
  assert.equal(new Set(results.map((row) => row.iso + row.target)).size, results.length)
})
