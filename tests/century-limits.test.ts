import assert from 'node:assert/strict'
import { test } from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'

const setup = loadSetup({ from: 2025 })
const runs = Array.from({ length: 80 }, (_, k) => century({ setup: setup, seed: 1 + k, to: 2100, quiet: true })).filter((run) => !run.stopped)
const middle = (values: number[]): number => [...values].sort((a, b) => a - b)[values.length >> 1]
const value = ({ run, series, place, year }: { run: Century; series: 'gdp' | 'pop' | 'life' | 'killed' | 'civil' | 'interstate'; place: string; year: number }): number => run.series[series][(year - run.from) * run.ids.length + run.ids.indexOf(place)]
/** Growth of income per person in one country in one year, in per cent. */
const growth = ({ run, place, year }: { run: Century; place: string; year: number }): number => 100 * Math.log(value({ run: run, series: 'gdp', place: place, year: year }) / value({ run: run, series: 'gdp', place: place, year: year - 1 }))
const each = (wanted: (event: Happening) => boolean): { run: Century; event: Happening }[] => runs.flatMap((run) => run.events.filter(wanted).map((event) => ({ run: run, event: event })))

test('What no country has lived through does not happen', () => {
  // A war between China and the United States or over Taiwan breaks the trade of everybody.
  const great = each((event) => event.type === 'interstate-war' && event.places.includes('CHN') && (event.places.includes('USA') || event.places.includes('TWN')) && event.year > 2027)
  assert.ok(great.length >= 8, `${great.length} such wars`)
  assert.ok(middle(great.map(({ run, event }) => growth({ run: run, place: 'TWN', year: event.year }))) < -8, 'Taiwan loses more than a year of growth')
  assert.ok(middle(great.map(({ run, event }) => growth({ run: run, place: 'KOR', year: event.year }))) < -2, 'South Korea grows poorer')

  // Smoke cools the world, and the warming comes back.
  const burned = each((event) => event.type === 'nuclear-use' && event.detail !== 'few' && event.year <= 2080)
  for (const { run, event } of burned) {
    const at = (years: number): { warming: number; chill: number } => run.world[event.year + years - run.from]
    assert.ok(at(1).warming < at(-1).warming - 0.5, `future ${run.seed}: ${at(-1).warming.toFixed(1)} °C before, ${at(1).warming.toFixed(1)} after`)
    assert.ok(at(20).chill < at(1).chill, `future ${run.seed}: the smoke falls`)
  }

  // After a catastrophe the world invents less, and what happens names nothing that made it less likely.
  const struck = each((event) => ['nuclear-use', 'pandemic', 'ai'].includes(event.type) && (event.size ?? 0) > 4e8 && event.year < 2088)
  const found = (event: Happening, run: Century): number => run.events.filter((next) => next.type === 'technology' && next.year > event.year && next.year <= event.year + 10).length
  const usual = runs.map((run) => run.events.filter((event) => event.type === 'technology' && event.year > 2050 && event.year <= 2060).length)
  if (struck.length >= 4) assert.ok(middle(struck.map(({ run, event }) => found(event, run))) < middle(usual), 'fewer technologies arrive')
  for (const { run, event } of each((entry) => entry.type === 'conflict-start' || entry.type === 'war-start')) assert.ok(!event.because.some((n) => ['settle', 'bargain', 'agreement', 'ceasefire', 'government victory'].includes(run.events[n].detail ?? '')), `${event.key} in future ${run.seed} names a peace as its cause`)

  // A coup is not followed by a vote the next year.
  const coups = each((event) => event.type === 'coup' && event.year < 2098)
  assert.ok(coups.length > 500)
  for (const { run, event } of coups) assert.ok(!run.events.some((next) => next.n > event.n && next.places[0] === event.places[0] && next.type === 'election' && next.year <= event.year + 1), `${event.key} in future ${run.seed}: people vote within the year`)

  // No country empties while nobody is killed there. Few births and steady leaving take four people in five from very few.
  let spans = 0, hollow = 0, emptied = 0
  for (const run of runs) for (const place of run.ids) {
    const left = value({ run: run, series: 'pop', place: place, year: 2100 }) / value({ run: run, series: 'pop', place: place, year: 2025 })
    if (run.world.at(-1)!.dead < 3e8) { spans++; hollow += Number(left < 0.2) }
    assert.ok(left > 0.02 || run.world.at(-1)!.dead > 3e8, `${place} keeps ${Math.round(100 * left)}% of its people in future ${run.seed}`)
    if (run.world.at(-1)!.dead < 3e8) emptied += Number(left < 0.05)
  }
  // Decades of war with little peace between them can take nineteen people in twenty from a very small country.
  assert.ok(emptied <= 1, `${emptied} of ${spans} keep fewer than one person in twenty`)
  assert.ok(spans > 4000 && hollow < 0.005 * spans, `${hollow} of ${spans} keep fewer than one person in five`)

  // In rich countries at peace nobody's lives grow shorter over twenty years.
  let calm = 0, shorter = 0
  for (const run of runs) if (run.world.at(-1)!.dead < 1e8) for (const place of run.ids) for (let year = 2025; year + 20 <= 2100; year += 20) {
    if (value({ run: run, series: 'gdp', place: place, year: year }) < 25_000 || Array.from({ length: 21 }, (_, k) => value({ run: run, series: 'civil', place: place, year: year + k }) + value({ run: run, series: 'interstate', place: place, year: year + k })).some((fight) => fight > 0)) continue
    calm++; shorter += Number(value({ run: run, series: 'life', place: place, year: year + 20 }) < value({ run: run, series: 'life', place: place, year: year }))
  }
  assert.ok(calm > 5_000 && shorter / calm < 0.02, `${shorter} of ${calm} spans of twenty years`)
})
