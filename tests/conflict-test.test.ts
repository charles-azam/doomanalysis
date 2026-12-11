import assert from 'node:assert/strict'
import test from 'node:test'
import { calibration, compare, design, eligible, evidence, interval, replay, score } from '../src/atlas/conflict-test.ts'
import type { Country } from '../src/atlas/format.ts'

function example() {
  const country = (growth: number): Country => ({
    name: 'Example',
    region: '',
    series: {
      [design.growth]: [
        [2004, growth],
        [2005, growth],
      ],
    },
  })
  const history = (power: number) =>
    Array.from({ length: 7 }, (_, i) => ({
      year: 2000 + i,
      power,
      intra: 0,
      nonstate: 0,
    }))
  const countries = { AAA: country(-1), BBB: country(0), CCC: country(1), DDD: country(-1), WLD: country(2) }
  const histories = { AAA: history(0), BBB: history(1), CCC: history(1), DDD: history(2), WLD: history(-100) }
  histories.AAA[5].power = 999
  histories.AAA[6].intra = 25
  histories.BBB[6].intra = 24
  histories.CCC[5].intra = 25
  histories.CCC[6].intra = 30
  histories.DDD[5].intra = 1
  return { countries, histories }
}

test('power predates growth, only negative growth counts, and crossing is distinct from persistence', () => {
  const cases = eligible({ ...example(), measure: 'intra' })
  const { scored, ongoing } = replay({ cases })
  assert.equal(cases.length, 8)
  assert.deepEqual(
    scored.map((r) => [r.iso, r.event, r.decline, r.unequal, r.recent]),
    [
      ['AAA', 1, true, true, false],
      ['BBB', 0, false, false, false],
      ['DDD', 0, true, false, true],
    ],
  )
  assert.equal(ongoing.length, 1)
  assert.equal(ongoing[0].event, 1)
  assert.equal(ongoing[0].iso, 'CCC')
  assert.equal(scored[0].median, 1)
  assert.equal(scored[0].power, 0)
  assert.equal(scored[0].repeat, 0)
  assert.equal(scored[0].combined, 0)
  assert.equal(scored[2].history, 0.25)
  assert.equal(scored[2].combined, 0.25)
  assert.equal(score({ rows: scored, rule: 'repeat' }).brier, 1 / 3)
  assert.equal(score({ rows: scored, rule: 'pooled' }).brier, (0.75 ** 2 + 2 * 0.25 ** 2) / 3)
  assert.equal(replay({ cases, cutoff: 100 }).scored.length, 4)
})

test('the entire target year is held out and missing inputs leave gaps', () => {
  const input = example()
  const run = () => replay({ cases: eligible({ ...input, measure: 'intra' }) })
  const before = run()
  input.histories.AAA.pop()
  input.histories.BBB[6].power = -500
  const after = run()
  assert.equal(after.missing, 1)
  assert.deepEqual(after.scored, before.scored.slice(1))
  assert.equal(after.scored[0].pooled, 0.25)
  input.histories.BBB.splice(3, 1)
  input.countries.DDD.series[design.growth].pop()
  assert.equal(run().scored.length, 0)
  input.histories.AAA.push(input.histories.AAA[0])
  assert.throws(run, /Duplicate/)
})

test('the contrast subtracts the more equal gap and gives no estimate on empty cells', () => {
  const { scored } = replay({ cases: eligible({ ...example(), measure: 'intra' }) })
  const base = scored[0]
  assert.equal(compare({ rows: scored }).difference, undefined)
  const rows = ['AAA', 'BBB', 'CCC'].flatMap((iso) => [
    { ...base, iso, event: Number(iso === 'AAA') },
    { ...base, iso, event: 0, decline: false },
    { ...base, iso, event: 0, unequal: false },
    { ...base, iso, event: 1, decline: false, unequal: false },
  ])
  assert.equal(compare({ rows }).difference, 4 / 3)
  assert.equal(interval({ rows, by: 'target' }), undefined)
  assert.ok(Math.abs(interval({ rows, by: 'iso' })!.high - (4 + 1.96) / 3) < 1e-10)
  const bins = calibration({ rows: [0, 0.01, 0.02, 0.05, 0.1, 0.2, 1].map((combined) => ({ ...base, combined })) })
  assert.deepEqual(
    bins.map((b) => b.n),
    [1, 1, 1, 1, 1, 2],
  )
})

test('the download separates measures, retains prior years and leaves unresolved targets blank', () => {
  const input = example()
  input.histories.BBB.pop()
  const [header, ...rows] = evidence(input)
    .trim()
    .split('\r\n')
    .map((line) => line.split(','))
  assert.equal(rows.length, 16)
  assert.ok(rows.every((row) => row.length === header.length))
  const value = (measure: string, iso: string, target: string, column: string) =>
    rows.find((row) => row[0] === measure && row[1] === iso && row[2] === target)![header.indexOf(column)]
  assert.equal(value('intra', 'AAA', '2005', 'rate_pooled'), '')
  assert.equal(value('intra', 'AAA', '2006', 'crossing_25'), '1')
  assert.equal(value('nonstate', 'AAA', '2006', 'crossing_25'), '0')
  assert.equal(value('intra', 'BBB', '2006', 'crossing_25'), '')
  assert.equal(value('intra', 'CCC', '2006', 'rate_history'), '')
})

test('the published data reproduce matched crossings, persistence and predictor errors', async () => {
  const { histories } = await import('../src/atlas/conflict.ts')
  const { countries } = await import('../src/atlas/data.ts')
  const cases = eligible({ histories, countries, measure: 'intra' })
  const { scored, ongoing, missing, missingOngoing } = replay({ cases })
  const result = compare({ rows: scored })
  assert.equal(new Set(scored.map((r) => r.iso + r.target)).size, 2732)
  assert.equal(new Set(scored.map((r) => r.iso)).size, 160)
  assert.equal(missing + missingOngoing, 0)
  assert.equal(scored.length, 2732)
  assert.equal(ongoing.length, 517)
  assert.equal(ongoing.filter((r) => r.event).length, 457)
  assert.equal(result.events, 66)
  assert.equal(scored.filter((r) => r.event && r.recent).length, 55)
  assert.deepEqual(
    result.groups.map((g) => [g.decline.events, g.decline.n, g.other.events, g.other.n]),
    [
      [16, 310, 26, 892],
      [4, 321, 20, 1209],
    ],
  )
  assert.equal(result.difference, 16 / 310 - 26 / 892 - (4 / 321 - 20 / 1209))
  assert.equal(score({ rows: scored, rule: 'history' }).brier.toFixed(6), '0.021778')
  assert.equal(score({ rows: scored, rule: 'combined' }).brier.toFixed(6), '0.021789')
  assert.equal(
    calibration({ rows: scored }).reduce((n, bin) => n + bin.n, 0),
    scored.length,
  )
  const alternative = replay({ cases: eligible({ histories, countries, measure: 'nonstate' }) })
  assert.equal(alternative.scored.length, 2957)
  assert.equal(alternative.scored.filter((r) => r.event).length, 84)
  const largest = scored.filter((r) => r.event).sort((a, b) => b.deaths - a.deaths)[0]
  assert.deepEqual([largest.iso, largest.target, largest.past[4], largest.deaths], ['AZE', 2020, 9, 7528])
})
