import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { century, healthiest } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import type { Century } from '../src/model/century/setup.ts'
import { typedNumber } from '../scripts/century/typed.ts'

const setup = loadSetup({ from: 2025 }), iso = setup.start.countries.map((country) => country.iso3), count = iso.length
const sum = (values: ArrayLike<number>): number => Array.from(values).reduce((all, value) => all + value, 0)
const sorted = (values: readonly number[]): number[] => [...values].sort((a, b) => a - b)
const at = (values: readonly number[], share: number): number => sorted(values)[Math.round(share * (values.length - 1))]

type Seen = { run: Century; /** What came or left in each year, people. */ moves: Float64Array; /** The share of those aged 15 to 24 who are gone ten years later, where there was no war and nobody died in great numbers. */ gone: number[] }
/** Futures to 2100, as every test of this file reads them. */
const futures: Seen[] = Array.from({ length: 48 }, (_, seed) => {
  const moves = new Float64Array(76 * count), before = new Float64Array(count), gone: number[] = [], young: { people: number; troubled: boolean }[][] = []
  const run = century({ setup: setup, seed: 500 + seed, to: 2100, quiet: true, watch: ({ year, when, countries }) => {
    if (when === 'before moves') countries.forEach((c) => { before[c.at] = sum(c.ages) })
    if (when === 'after moves') countries.forEach((c) => { moves[(year - 2025) * count + c.at] = sum(c.ages) - before[c.at] })
    if (when !== 'end') return
    young.push(countries.map((c) => ({ people: sum(c.ages.subarray(15, 25)), troubled: c.civil === 2 || c.interstate === 2 || c.killed > 0.002 * c.pop })))
    const then = young.length - 11
    if (then >= 0) countries.forEach((c) => { if (!young.slice(then).some((list) => list[c.at].troubled)) gone.push(1 - sum(c.ages.subarray(25, 35)) / young[then][c.at].people) })
  } })
  return { run: run, moves: moves, gone: gone }
}), whole = futures.filter(({ run }) => run.stopped === null)
const incomes = (run: Century): number[] => run.world.slice(1).map((now, k) => 100 * (now.gdp / now.pop / (run.world[k].gdp / run.world[k].pop) - 1))
const row = ({ run, name, year }: { run: Century; name: 'gdp' | 'life' | 'child' | 'pop'; year: number }): Float32Array | Float64Array => run.series[name].subarray((year - 2025) * count, (year - 2024) * count)

test('Years as good and as bad as the record’s come where nothing unusual happens', () => {
  // Since 1951 the best year of the world gave 5.6% a person, in 2021, and the worst took 3.8, in 2020. With long tails and epidemics made good in one year, two thirds of all futures had a year above 7%.
  // AI comes by 2027 in every future of the site, so these draw its year, and keep those where it stalls or is steady.
  const asked = Array.from({ length: 60 }, (_, seed) => 500 + seed).filter((seed) => ['stall', 'steady'].includes(century({ setup: setup, seed: seed, to: 2026, quiet: true, work: 'drawn' }).path)).slice(0, 24)
  const calm = asked.map((seed) => century({ setup: setup, seed: seed, to: 2100, quiet: true, work: 'drawn' })).filter((run) => run.stopped === null).map(incomes), [best, worst] = [Math.max, Math.min].map((end) => at(calm.map((years) => end(...years)), 0.5))
  assert.ok(calm.length > 10 && best > 4 && best < 7, `the best year of a century is ${best.toFixed(1)}%`)
  assert.ok(worst < -3 && worst > -8, `the worst is ${worst.toFixed(1)}%`)
  // No year gets back more than the record's best did after an epidemic: the years after one, against the same future without it.
  for (const { run } of futures) for (const { year } of run.events.filter((event) => event.type === 'pandemic' && event.year < (run.stopped ?? 2101) - 1)) {
    const without = century({ setup: setup, seed: run.seed, to: year + 1, removed: new Set(run.events.filter((event) => event.type === 'pandemic' && event.year === year).map((event) => event.key)), quiet: true })
    const more = incomes(run)[year - 2025] - incomes(without)[year - 2025]
    assert.ok(more < 100 * typedNumber({ id: 'plagueBack' }) + 4, `future ${run.seed}: ${year + 1} grows by ${more.toFixed(1)} points more than without the epidemic of ${year}`)
  }
})

test('No income leaves the ceiling of its country, and the world’s output never outgrows energy and investment', () => {
  const lid = typedNumber({ id: 'lid' }), [asked, saved, most] = ['energy', 'saved', 'output'].map((id) => typedNumber({ id: id }))
  for (const { run } of futures) for (let year = 2027; year < (run.stopped ?? 2101); year++) {
    const [then, now] = [year - 1, year].map((when) => row({ run: run, name: 'gdp', year: when })), middle = sorted([...then])[count - 13]
    // What a catastrophe took from a country comes back to it, whatever became of the others.
    const own = iso.map((_, i) => Math.max(...Array.from({ length: year - 2025 }, (__, k) => run.series.gdp[k * count + i])))
    now.forEach((income, i) => assert.ok(income <= then[i] * 1.00001 || income <= 1.00001 * lid * middle || income < own[i], `future ${run.seed}, ${iso[i]} ${year}: $${Math.round(income)} where the 13th richest has $${Math.round(middle)}`))
    const [before, after] = [run.world[year - 2026], run.world[year - 2025]], [output, energy] = [after.gdp / before.gdp, after.asked / before.asked].map(Math.log)
    assert.ok(energy <= asked + 1e-6 && output <= most + 1e-6 && output - energy <= saved + 1e-6, `future ${run.seed}, ${year}: output ${(100 * output).toFixed(1)}%, energy ${(100 * energy).toFixed(1)}%`)
  }
})

test('Where people stay poor, few countries live longer than the healthiest on record would, and many children still die', () => {
  const ends = whole.flatMap(({ run }) => { const [gdp, life, child] = (['gdp', 'life', 'child'] as const).map((name) => row({ run: run, name: name, year: 2100 })); return iso.map((_, i) => ({ gdp: gdp[i], life: life[i], child: child[i] })) }), poor = ends.filter(({ gdp }) => gdp < 3000)
  const over = poor.map(({ gdp, life }) => life - healthiest({ gdp: gdp, year: 2100, edges: setup.edges }).life)
  // A country made poor by a crisis keeps part of the health it had: about one poor country in eight stands over a year above the line (research/century/next.md).
  assert.ok(poor.length > 50 && over.filter((years) => years > 1).length < 0.16 * poor.length && over.filter((years) => years > 3).length < 0.02 * poor.length, `${over.filter((years) => years > 1).length} of ${poor.length} live over a year longer than the line`)
  // No country under $2,000 on record has lived longer than 70 years. With a line that rose for all alike the middle one of 2100 lived 78.
  const poorest = ends.filter(({ gdp }) => gdp < 2000)
  assert.ok(at(poorest.map(({ life }) => life), 0.5) < 74 && at(poorest.map(({ child }) => child), 0.5) > 12, `${at(poorest.map(({ life }) => life), 0.5).toFixed(1)} years and ${at(poorest.map(({ child }) => child), 0.5).toFixed(1)} child deaths under $2,000`)
})

test('No country at peace loses more of its young than any on record, and the United States goes on taking people in', () => {
  // Of those aged 15 to 24 no country at peace has lost more than 43% in ten years since 1950, the dead included, and one window in a hundred lost over 29%.
  const lost = futures.flatMap(({ gone }) => gone)
  assert.ok(at(lost, 0.999) < 0.45 && at(lost, 0.99) < 0.36, `one window in a thousand loses ${(100 * at(lost, 0.999)).toFixed(0)}%, one in a hundred ${(100 * at(lost, 0.99)).toFixed(0)}%`)
  const arrive = (from: number, to: number): number => sum(whole.map(({ moves }) => sum(Array.from({ length: to - from + 1 }, (_, k) => moves[(from + k - 2025) * count + iso.indexOf('USA')])) / (to - from + 1))) / whole.length / 1e6
  const [soon, late] = [arrive(2026, 2050), arrive(2076, 2100)]
  assert.ok(soon > 0.9 && soon < 1.6 && late > 0.6, `${soon.toFixed(2)} million a year to 2050, ${late.toFixed(2)} million after 2075`)
})

test('The middle of the draw of energy saving is the pace of rich countries, and its range is theirs', () => {
  const { record } = JSON.parse(readFileSync('src/data/century/energy.json', 'utf8')) as { record: { rich: { fall: number }[] } }, falls = record.rich.map(({ fall }) => fall), { low, value, high } = setup.numbers['energy-saving-yearly']
  const middle = sum(falls) / falls.length
  assert.ok(Math.abs(low! - value - (Math.min(...falls) - middle)) < 0.03 && Math.abs(high! - value - (Math.max(...falls) - middle)) < 0.03, `${low} to ${high} around ${value}, the rich ${Math.min(...falls)} to ${Math.max(...falls)} around ${middle.toFixed(2)}`)
})
