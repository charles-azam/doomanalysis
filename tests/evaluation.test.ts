import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate, evaluation, repeatability } from '../src/chronicle/evaluation.ts'
import { episodes } from '../src/chronicle/episodes.ts'
import { nations } from '../src/chronicle/national.ts'
import { precedent, windowResult, type History } from '../src/chronicle/threshold.ts'
import historical from '../research/astra/national/history.json' with { type: 'json' }

const flat = ({ first = 1994, last = 2024 }: { first?: number; last?: number } = {}): History =>
  Object.fromEntries(Array.from({ length: last - first + 1 }, (_, i) => [first + i, 80]))
const event = ({ first, n }: { first: number; n: number }): History =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [first + i, 70]))

test('one complete 24-year outcome per place, with equality at the boundary, recovery and no extra years', () => {
  const exact = { ...flat(), ...event({ first: 2020, n: 5 }) }
  const four = { ...flat(), ...event({ first: 2021, n: 5 }) }
  const gap = { ...flat(), ...event({ first: 1999, n: 6 }) }
  const missing: History = { ...exact }
  delete missing[2018]
  const noBaseline = flat()
  delete noBaseline[1997]
  const { firstHits, misses, sensitivity, validation } = evaluate({ history: { exact, four, gap, missing, noBaseline } })
  assert.deepEqual(Object.keys(firstHits), ['exact'])
  assert.equal(firstHits.exact.firstYear, 2020)
  assert.equal(firstHits.exact.threshold, 70)
  assert.equal(misses.four.longest, 4)
  assert.equal(misses.gap.longest, 4)
  assert.ok(sensitivity.every((r) => r.total === 3))
  assert.equal(validation.hits, 1)
  assert.equal(validation.total, 3)
  assert.equal(validation.trainingTotal, 0)
  assert.equal(validation.trainingRate, null)
  assert.equal(validation.pooledBrier, null)
  assert.equal(validation.zeroBrier, 1 / 3)
})

test('the retrospective pooled rate ignores every year after 1998, including subsequent baseline changes', () => {
  const earlier = flat({ first: 1960 })
  const withFuture = { ...earlier, ...event({ first: 2001, n: 5 }) }
  const before = evaluate({ history: { country: earlier } }).validation
  const after = evaluate({ history: { country: withFuture } }).validation
  assert.equal(before.trainingTotal, 9)
  assert.equal(before.trainingRate, 0)
  assert.equal(after.trainingRate, before.trainingRate)
  assert.equal(after.trainingTotal, before.trainingTotal)
  assert.equal(before.pooledBrier, 0)
  assert.equal(after.pooledBrier, 1)
  assert.equal(after.zeroBrier, 1)
  const gaps: History = { ...withFuture }
  delete gaps[2024]
  const none = evaluate({ history: { country: gaps } })
  assert.equal(none.validation.total, 0)
  assert.equal(none.validation.zeroBrier, null)
  assert.equal(none.validation.pooledBrier, null)
  assert.equal(none.baselines.total, 0)
})

test('an overlapping run can meet multiple baselines but contributes just one place and one earliest example', () => {
  const earlier = { ...flat({ first: 1960 }), ...event({ first: 1975, n: 5 }) }
  const result = evaluate({ history: { country: earlier } })
  assert.equal(result.firstHits.country.firstYear, 1975)
  assert.equal(result.firstHits.country.baselineEnd, 1964)
  assert.equal(result.validation.trainingHits, 9)
  assert.equal(result.validation.trainingPlaces, 1)
  assert.equal(result.validation.pooledBrier, 1)
  assert.equal(result.validation.zeroBrier, 0)
  assert.equal(result.misses.country, undefined)
  const paired = evaluate({ history: { a: { ...flat(), ...event({ first: 2020, n: 5 }) } } }).baselines
  assert.deepEqual(paired.byPlace.a, { priorThreshold: 70, currentThreshold: 60, change: -10 })
})

test('the exploratory split uses complete baseline means, includes 65 and preserves one observation per current place', () => {
  const exact: History = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [1994 + i, 65]))
  Object.assign(exact, { 1994: 69, 1995: 61, 2001: 55, 2002: 55, 2003: 55, 2004: 55, 2005: 55 })
  const lower = { ...exact, 1994: 68.99, 2020: 64.99 }
  const missing: History = { ...exact }
  delete missing[2023]
  const currentOnly = flat({ first: 2020 })
  const { exploratory } = evaluate({ history: { exact, lower, missing, currentOnly } })
  assert.deepEqual(exploratory, { minimumMean: 65, historicalWindows: 1, historicalHits: 1, currentPlaces: 2, currentTotal: 3 })
})

test('repeatability compares three named runs, excludes missing answers and assigns a boundary to its upper band', () => {
  const answers = (a: number, b: number | null, c: number) => ({
    answers: [{ id: 'B', percent: b }, { id: 'C', percent: c }, { id: 'A', percent: a }],
  })
  const places = [answers(1, 0.99, 1), answers(2, 2, 2.5), answers(0.1, 0, 0.2), answers(1, 1, 2), answers(2, null, 3), { answers: [] }]
  assert.deepEqual(repeatability({ places }), { total: 4, bLower: 2, bandChanges: 2 })
})

test('the frozen comparison separates historical windows, present places and disagreement across sessions', () => {
  assert.deepEqual(evaluation.exploratory, {
    minimumMean: 65,
    historicalWindows: 3584,
    historicalHits: 0,
    currentPlaces: 186,
    currentTotal: 217,
  })
  assert.deepEqual(repeatability({ places: nations }), { total: 217, bLower: 216, bandChanges: 173 })
  assert.deepEqual(
    nations.filter((p) => p.answers.every((r) => r.percent === p.median)).map((p) => p.iso),
    ['PSE'],
  )
})

test('sensitivity uses one common sample, covers all years and agrees with the frozen study', () => {
  const history: Record<string, History> = historical
  const comparison = precedent({ history })
  const { sensitivity, origins, firstHits, misses } = evaluation
  assert.ok(sensitivity.every((r) => r.total === comparison.total))
  assert.deepEqual(
    sensitivity.map((r) => [r.drop, r.consecutive, r.count, r.places]),
    [
      [5, 5, 204, 14],
      [10, 5, 64, 6],
      [15, 5, 11, 2],
      [10, 1, 273, 20],
      [10, 10, 37, 3],
    ],
  )
  assert.equal(origins.length, 35)
  assert.equal(
    origins.reduce((sum, o) => sum + o.count, 0),
    comparison.count,
  )
  assert.equal(
    origins.reduce((sum, o) => sum + o.total, 0),
    comparison.total,
  )
  for (const o of origins) {
    const rows = Object.values(history).flatMap((series) => windowResult({ series, end: o.baselineEnd }) ?? [])
    assert.equal(o.count, rows.filter((r) => r.firstYear !== null).length)
    assert.equal(o.total, rows.length)
  }
  assert.deepEqual(Object.keys(firstHits).sort(), comparison.matches.map((m) => m.iso).sort())
  assert.equal(Object.keys(misses).length, 14)
  assert.ok(Object.keys(misses).every((iso) => !firstHits[iso]))
  assert.equal(misses.RWA.lowYear, 1994)
  assert.equal(misses.RWA.lowValue, 12.158)
  assert.equal(misses.RWA.longest, 1)
  assert.equal(misses.KHM.longest, 4)
  assert.equal(firstHits.TLS.firstYear, 1975)
  assert.equal(firstHits.LSO.firstYear, 2000)
  for (const iso of [...Object.keys(firstHits), 'RWA', 'KHM']) {
    const episode = episodes[iso]
    assert.ok(episode?.title && episode.evidence && episode.locator && episode.source, iso)
    assert.equal(new URL(episode.url).protocol, 'https:')
    assert.ok(episode.year >= (firstHits[iso]?.firstYear ?? misses[iso].lowYear))
  }
})

test('revised historical replay uses the available pooled reference, never the all-years comparator', () => {
  const { validation: v, baselines: b } = evaluation
  assert.deepEqual([v.first, v.last, v.trainingHits, v.trainingTotal, v.trainingPlaces, v.hits, v.total], [2001, 2024, 3, 1938, 1, 1, 217])
  assert.equal(v.trainingRate, 3 / 1938)
  assert.equal(v.zeroBrier, 1 / 217)
  assert.equal(v.pooledBrier, ((1 - 3 / 1938) ** 2 + 216 * (3 / 1938) ** 2) / 217)
  assert.deepEqual([b.total, b.lower, b.lowerByOne], [217, 79, 11])
})
