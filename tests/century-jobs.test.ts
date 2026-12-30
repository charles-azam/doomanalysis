import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drawsOf } from '../src/model/century/draws.ts'
import { century } from '../src/model/century/engine.ts'
import { goneBy, lossOf, surplusOf, taxOnWork, type Jobs, type Work } from '../src/model/century/jobs.ts'
import { loadSetup } from '../src/model/century/load.ts'

const setup = loadSetup({ from: 2025 }), jobs = setup.jobs!
type Seen = Record<string, { gone: number; idle: number; tax: number; gdp: number; office: number; pop: number }>
/** One future to `to`, with every country at the end of each year. */
function lived({ seed, to, work, own = setup }: { seed: number; to: number; work: Work; own?: typeof setup }): { run: ReturnType<typeof century>; years: Map<number, Seen> } {
  const years = new Map<number, Seen>()
  const run = century({ setup: own, seed: seed, to: to, quiet: true, work: work, watch: ({ year, when, countries }) => {
    if (when === 'end') years.set(year, Object.fromEntries(countries.map((c) => { const { office } = own.jobs!.places[c.iso3]; return [c.iso3, { gone: c.taken.desks, idle: office * c.idle.desks + (1 - office) * c.idle.hands, tax: c.untaxed, gdp: c.gdp, office: office, pop: c.pop }] })))
  } })
  return { run: run, years: years }
}

test('jobs, pay and taxes on numbers made up for the test', () => {
  const pace = { most: 0.8, delay: 1, width: 1, back: 0.1, slump: 0.3 }
  assert.equal(goneBy({ since: 1, pace: pace }), 0.4, 'half of what AI takes in the end, once the delay is over')
  // Half the workers are in offices and earn 60% of all pay. Half of them lose it, and nobody helps a country this poor.
  const poor = lossOf({ office: 0.5, desks: 0.5, hands: 0, gdp: 1500, response: 'mild' })
  assert.ok(Math.abs(poor.household - 0.65 * 0.6 * 0.5) < 1e-9)
  assert.ok(Math.abs(poor.tax - 0.02 * 0.3 * 0.7) < 1e-9)
  const rich = (response: 'mild' | 'extreme'): number => lossOf({ office: 0.5, desks: 0.5, hands: 0, gdp: 60_000, response: response }).household
  assert.ok(rich('mild') < rich('extreme') && rich('extreme') < poor.household, 'a rich state gives more back, most of all where societies adapt')
  const made: Jobs = { ...jobs, graduates: { ...jobs.graduates, spread: 0.05, middle: 0.05, most: 0.25 }, places: { AAA: { office: 0.5, year: 2024, how: 'survey', idle: 0.05, workers: 0.4 } } }
  assert.ok(Math.abs(surplusOf({ jobs: made, iso3: 'AAA', desks: 0.1 }) - 1.9) < 1e-9)
  assert.ok(Math.abs(surplusOf({ jobs: made, iso3: 'AAA', desks: 0.9 }) - 4) < 1e-9, 'it stops at the most on record')
})

test('23: a future in which AI never takes office work is the same with and without the rules', () => {
  const never = Array.from({ length: 60 }, (_, k) => k + 1).filter((seed) => century({ setup: setup, seed: seed, to: 2027, quiet: true, work: 'drawn' }).path === 'stall').slice(0, 3)
  assert.equal(never.length, 3)
  for (const seed of never) {
    const [here, there] = [setup, { ...setup, jobs: undefined }].map((own) => century({ setup: own, seed: seed, to: 2060, quiet: true, work: 'drawn' }))
    assert.deepEqual(here.events, there.events)
    assert.deepEqual(here.series, there.series)
  }
})

test('27: no state loses more in taxes than it ever raised on work, and with every job kept nothing is lost', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const { years } = lived({ seed: seed, to: 2036, work: 'agi' })
    for (const seen of years.values()) for (const c of Object.values(seen)) assert.ok(c.tax <= taxOnWork({ gdp: c.gdp }) + 0.002, '27. no state loses more than it raised on work')
  }
  const { years } = lived({ seed: 1, to: 2036, work: 'kept' })
  assert.ok([...years.values()].every((seen) => Object.values(seen).every((c) => c.gone === 0 && c.tax === 0)), 'with every job kept, nothing is lost')
})

test('26: in as many futures as the record leaves open, graduates out of work stir up nothing', () => {
  // The share of a bell curve below zero, by its series.
  const below = (x: number): number => { let sum = x, term = x; for (let k = 1; k < 60; k++) { term *= (-x * x) / (2 * k); sum += term / (2 * k + 1) } return 0.5 + sum / Math.sqrt(2 * Math.PI) }
  for (const [name, { odds, error }] of Object.entries(jobs.graduates.odds)) {
    let none = 0
    for (let seed = 1; seed <= 4000; seed++) none += Number(odds + error * drawsOf({ seed: seed }).normal('graduates', name, 0) <= 0)
    assert.ok(Math.abs(none / 4000 - below(-odds / error)) < 0.05, `${name}: ${none / 4000}`)
  }
})
