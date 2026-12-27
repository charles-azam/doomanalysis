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
  const never = Array.from({ length: 60 }, (_, k) => k + 1).filter((seed) => century({ setup: setup, seed: seed, to: 2027, quiet: true }).path === 'stall').slice(0, 3)
  assert.equal(never.length, 3)
  for (const seed of never) {
    const [here, there] = [setup, { ...setup, jobs: undefined }].map((own) => century({ setup: own, seed: seed, to: 2060, quiet: true }))
    assert.deepEqual(here.events, there.events)
    assert.deepEqual(here.series, there.series)
  }
})

test('24, 25 and 27: jobs gone in the richest country, in the world, and taxes no state ever raised', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const { years } = lived({ seed: seed, to: 2036, work: 'assumed' }), then = years.get(2028)!
    assert.ok(then.USA.gone >= 0.5 && then.USA.gone <= 0.7, `24. office jobs gone in the United States: ${then.USA.gone.toFixed(2)}`)
    // 25. By hand: the share of office jobs of each country, times what is gone of them after the years since AI came there.
    const all = Object.values(then), people = all.reduce((sum, c) => sum + c.pop, 0)
    const most = then.USA.gone / (1 / (1 + Math.exp(-(2028 - 2027 - 0.2) / 0.8)))
    const byHand = Object.entries(then).reduce((sum, [iso3, c]) => {
      const income = years.get(2027)![iso3].gdp, late = iso3 === 'USA' ? 0 : iso3 === 'CHN' ? 1 : Math.min(18, Math.max(2, 16 - 6 * (Math.log(income) - 8.5)))
      return sum + (c.pop * jobs.places[iso3].office * most) / (1 + Math.exp(-(2028 - 2027 - Math.max(0, late - 2) / 3 - 0.2) / 0.8))
    }, 0) / people
    const engine = all.reduce((sum, c) => sum + c.pop * c.office * c.gone, 0) / people
    assert.ok(Math.abs(engine - byHand) < 0.01, `25. ${engine.toFixed(3)} against ${byHand.toFixed(3)} by hand`)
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

test('28: a loss of work of the size of 1929 to 1933 brings down some rich democracies, and not most', () => {
  // The offices are made smaller, so that a quarter of the workers of the United States are out of work, as in 1933.
  const small = { ...setup, jobs: { ...jobs, places: Object.fromEntries(Object.entries(jobs.places).map(([iso3, place]) => [iso3, { ...place, office: place.office * 0.65 }])) } }
  const rich = setup.start.countries.filter((c) => c.libdem > 0.5 && c.gdp > 25_000).map((c) => c.iso3)
  const fallen = (work: Work): number => { let sum = 0; for (let seed = 1; seed <= 40; seed++) sum += new Set(century({ setup: small, seed: seed, to: 2037, quiet: true, work: work }).events.filter((event) => event.type === 'democracy-falls' && event.year > 2027 && rich.includes(event.places[0])).map((event) => event.places[0])).size; return sum / 40 / rich.length }
  const share = fallen('assumed'), usual = fallen('kept')
  console.log(`rich democracies that fall by 0.12 or more within ten years: ${(100 * share).toFixed(1)}%, and ${(100 * usual).toFixed(1)}% with every job kept`)
  assert.ok(share > usual && share >= 0.05 && share <= 0.5)
})
