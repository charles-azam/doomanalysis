import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { lastMeasured, lineOf, lined, valueOf, type History } from '../../src/model/century/replay.ts'
import type { Simple } from '../../src/model/century/setup.ts'

/**
 * Would half of a simple rule help? From each past start the engine runs without any, and its middle for each country is set beside the simple rule that had come closest before that start (`simple` in rates.json),
 * and beside the average of the two. The rule is chosen on the years before the start, so the table shows what the choice was worth afterwards. It writes nothing: the guide holds the table of the day it was run.
 * nice node --experimental-strip-types scripts/century/halves.ts [--runs 120] [--starts 1980,2000]
 */
const { values: options } = parseArgs({ options: { runs: { type: 'string', default: '120' }, starts: { type: 'string', default: '1980,1985,1990,1995,2000,2005,2010' } } })
const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as History
const middle = (values: readonly number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)], mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
const told = [{ rule: 'life', id: 'life', log: false }, { rule: 'births', id: 'fertility', log: false }, { rule: 'child', id: 'child', log: true }, { rule: 'carbon', id: 'co2', log: true }, { rule: 'democracy', id: 'libdem', log: false }] as const

for (const from of options.starts!.split(',').map(Number)) {
  const setup = loadSetup({ from: from }), none = (rule: Simple): Simple => ({ ...rule, weight: 0 }), simple = setup.rates.simple
  const alone = { ...setup, rates: { ...setup.rates, simple: { ...simple, life: none(simple.life), births: none(simple.births) } } }
  const runs = Array.from({ length: Number(options.runs) }, (_, seed) => century({ setup: alone, seed: seed, to: 2025, quiet: true })), ids = runs[0].ids
  for (const { rule, id, log } of told) {
    const f = (value: number): number => (log ? Math.log(Math.max(1e-6, value)) : value), last = lastMeasured({ id: id })
    const at = (iso3: string, year: number): number | null => { const value = valueOf({ history: history, iso3: iso3, name: id, year: year }); return value === null ? null : f(value) }
    const trailOf = (iso3: string): { before: number; change: number; years: number } | null => { const now = at(iso3, from), years = at(iso3, from - 20) !== null ? 20 : 10, before = at(iso3, from - years); return now === null || before === null ? null : { before: before, change: now - before, years: years } }
    const trails = ids.map((iso3) => trailOf(iso3)).filter((trail) => trail !== null), typical = middle(trails.map((trail) => trail.change / trail.years)), best = simple[rule].rule
    const bounded = (value: number): number => (id === 'libdem' ? Math.min(1, Math.max(0, value)) : id === 'fertility' ? Math.max(0.8, value) : value)
    const cases = ids.flatMap((iso3, i) => {
      const now = at(iso3, from), truth = at(iso3, last), trail = trailOf(iso3)
      if (now === null || truth === null) return []
      const line = best === 'peers' ? lineOf({ trails: trails }) : { base: best === 'pace' ? typical : best === 'trend' && trail !== null ? trail.change / trail.years : 0, slope: 0, strays: [] }
      const guess = lined({ line: line, now: now, years: last - from, bounded: bounded }).middle, engine = middle(runs.map((run) => f(run.series[id][(last - from) * ids.length + i])))
      return [{ engine: Math.abs(engine - truth), rule: Math.abs(guess - truth), half: Math.abs((engine + guess) / 2 - truth) }]
    })
    console.log(from, id.padEnd(9), best.padEnd(5), (['engine', 'rule', 'half'] as const).map((name) => `${name} ${mean(cases.map((entry) => entry[name])).toFixed(3)}`).join('  '))
  }
}
