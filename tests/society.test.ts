import test from 'node:test'
import assert from 'node:assert/strict'
import { places } from '../src/atlas/data.ts'
import {
  calibration,
  campaigns,
  evaluate,
  interval,
  logistic,
  origins,
  panels,
  rules,
  score,
  society,
  testYear,
  type Society,
  type SocietyYear,
} from '../src/atlas/society.ts'
import { GET } from '../src/pages/society.csv.ts'

test('ridge includes an unpenalized intercept and is invariant to positive changes of scale', () => {
  const events = [1, 0, 0, 0]
  const x = [0, 1, 1, 2]
  const flat = logistic({ features: x.map(() => [4]), events })
  assert.ok(Math.abs(flat.predict([4]) - 0.25) < 1e-12)
  const left = logistic({ features: x.map((n) => [n]), events })
  const right = logistic({ features: x.map((n) => [n * 10 + 12]), events })
  assert.ok(Math.abs(left.predict([0]) - right.predict([12])) < 1e-12)
  assert.ok(left.predict([0]) > left.predict([2]))
  assert.throws(() => logistic({ features: [[0], [1]], events: [0, 0] }))
})

test('intervening events and revised labels do not reach earlier features, scalers or fits', () => {
  const make = (high: boolean): SocietyYear[] =>
    Array.from({ length: 18 }, (_, i) => ({
      year: 1989 + i,
      activity: high ? 3 : 1,
      level: high ? 1.5 : -1,
      party: 0.3,
      business: i / 20,
      power: 1,
      mobilization: 2,
      polarization: 0,
    }))
  const panel: Society = { A: make(false), B: make(true) }
  const run = () =>
    testYear({
      panel,
      resolution: panel,
      candidates: origins({ panel, version: 16, study: 'revised' }),
      year: 2006,
      gap: false,
    })
  const initial = run().scored
  assert.deepEqual(initial[0].elite, [0.3, 0.7])
  assert.equal(initial[0].train, 24)
  assert.equal(initial[0].p.transition, 0)
  assert.equal(initial[1].p.transition, 1)
  panel.A[17].activity = 4
  panel.A[16].level = -30
  panel.A[16].activity = 4
  panel.A[15].business = 1
  const changed = run().scored
  assert.equal(changed[0].event, 1)
  assert.equal(changed[0].quietBefore, false)
  assert.deepEqual(
    changed.map((r) => r.p),
    initial.map((r) => r.p),
  )
  delete panel.B[17].activity
  assert.equal(run().missing.length, 1)
  delete panel.A[14].business
  assert.equal(run().scored.length, 0)
})

test('published country rows preserve five-expert minimum, ordinal uncertainty, missing and dates', () => {
  assert.equal(Object.keys(society).length, places.length)
  assert.equal(society.PSE.length, 0)
  assert.equal(society.SDN[0].year, 2012)
  assert.equal(society.ALB.find((r) => r.year === 1990)?.activity, 4)
  const row = society.NGA.at(-1)!
  assert.deepEqual(
    [row.year, row.activity, row.low, row.high, row.party, row.business, row.opponents],
    [2025, 2, 1, 2, 0.333, 0.167, 12],
  )
  assert.ok(campaigns.EGY.some(([year, id]) => year === 2007 && id === 89))
  assert.equal(Object.values(campaigns).flat().length, 217)
  for (const rows of Object.values(society))
    for (const r of rows) {
      if (r.activity !== undefined) {
        assert.ok(r.n! >= 5 && r.low! <= r.activity && r.activity <= r.high!)
        assert.ok(Number.isInteger(r.activity) && r.activity >= 0 && r.activity <= 4)
      }
      for (const x of [r.party, r.business]) if (x !== undefined) assert.ok(x >= 0 && x <= 1 && r.opponents! >= 5)
    }
  for (const [v, series] of Object.entries(panels)) {
    const last = 2009 + Number(v)
    const all = Object.values(series).flat()
    assert.equal(Math.max(...all.map((row) => row[0]!)), last)
    if (v === '12' || v === '15') assert.ok(all.filter((row) => row[0] === last).every((row) => row[3] === null))
  }
})

test('held-out years reproduce independently fitted errors and calibration exhausts the sample', () => {
  const { scored: rows, missing } = evaluate({ study: 'revised' })
  assert.equal(rows.length, 2750)
  assert.equal(missing.length, 51)
  for (const r of rows) {
    assert.ok(r.target >= 2006 && r.target <= 2025)
    assert.equal(r.cutoff, r.target - 2)
    for (const k of rules) if (k !== 'economic') assert.ok(r.p[k] >= 0 && r.p[k] <= 1)
  }
  const independentlyFitted = { history: 0.04521336535133052, social: 0.046651509917372554, full: 0.046767400915558976 }
  for (const rule of ['history', 'social', 'full'] as const)
    assert.ok(Math.abs(score({ rows, rule }).brier - independentlyFitted[rule]) < 1e-12)
  const bins = calibration({ rows, rule: 'full' })
  assert.equal(
    bins.reduce((s, b) => s + (b.values?.n ?? 0), 0),
    rows.length,
  )
  assert.equal(
    bins.reduce((s, b) => s + (b.values?.events ?? 0), 0),
    252,
  )
  for (const group of ['country', 'period'] as const) {
    const bounds = interval({ rows, base: 'social', candidate: 'full', group })
    assert.ok(bounds.low < 0 && bounds.high > 0 && bounds.delta < 0)
  }
})

test('archived forecasts, episode checks, and campaign starts keep their own labels and cutoffs', async () => {
  const lines = (await GET().text()).trim().split('\n')
  const header = lines.shift()!.split(',')
  const n: Record<string, number> = {}
  for (const line of lines) {
    const cells = line.split(',')
    assert.equal(cells.length, header.length)
    const [study, , year, input, label] = cells
    const read = (key: string) => cells[header.indexOf(key)]
    if (study === 'history') continue
    assert.ok(!line.includes('NaN'))
    if (read('event') !== '') n[study] = (n[study] ?? 0) + 1
    assert.equal(Number(read('train_end')), Number(year) - (study === 'gap' ? 5 : 2))
    if (study === 'gap') assert.ok(Number(read('latest_category')) < 3)
    if (study === 'campaign') assert.ok(Number(year) <= 2018 && label === 'MEC3')
    if (study === 'archive') assert.ok(Number(input) + 2011 === Number(year) && Number(label) === Number(input) + 2)
    assert.equal(Boolean(read('p_economic')), study === 'economy')
  }
  assert.deepEqual(n, { revised: 2750, archive: 334, gap: 2441, campaign: 1762, economy: 2603 })
})
