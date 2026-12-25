import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { loadSetup } from '../../src/model/century/load.ts'
import { crps, guessesOf, outsideOf, quantities, valueOf, type History, type Quantity } from '../../src/model/century/replay.ts'
import type { Century, Setup } from '../../src/model/century/setup.ts'
import { chosenBlind, type Nested } from '../../src/model/century/nested.ts'

/**
 * Which version of the engine would have been chosen by what was known at each start, and how it did on the years after. Each version runs once from every start to 2025, and its misses are kept
 * in every later year of a start: a start chooses by the misses of the earlier starts, all stopped in its own first year.
 *
 * In the folder of a version of the engine, this one or an older copy (its fits and starts are read from there, the record from here):
 *   nice node --experimental-strip-types <here>/scripts/century/nested.ts --version "12" --name "what it changed" [--runs 200]
 * In this folder: --rules reads the simple forecasts of every start again (seconds). --show prints the choice.
 * Writes src/data/century/nested.json here. A version run again takes the place of its older runs.
 */
const { values: options } = parseArgs({ options: { version: { type: 'string' }, name: { type: 'string', default: '' }, runs: { type: 'string', default: '200' }, rules: { type: 'boolean', default: false }, show: { type: 'boolean', default: false } } })
const file = fileURLToPath(new URL('../../src/data/century/nested.json', import.meta.url)), history = JSON.parse(readFileSync(fileURLToPath(new URL('../../src/data/century/history.json', import.meta.url)), 'utf8')) as History
const froms = [1980, 1985, 1990, 1995, 2000, 2005, 2010], end = 2025
const read = (): Nested => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Nested) : { starts: froms, end: end, rules: {}, versions: [] })
const write = (nested: Nested): void => writeFileSync(file, `${JSON.stringify(nested)}\n`)
const short = (value: number): number => Number(value.toPrecision(4)), mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
/** The years at which a start is stopped: every later start, and the end. */
const stopsOf = (from: number): number[] => [...froms.filter((year) => year > from), end]
const scale = ({ id, value }: { id: Quantity; value: number }): number => (quantities.find((entry) => entry.id === id)!.log ? Math.log(Math.max(1e-6, value)) : value)
/** The countries whose record holds a quantity at the start and in the year of the stop, or the last one or two before it, as in replay.ts. */
function seen({ ids, id, from, stop }: { ids: readonly string[]; id: Quantity; from: number; stop: number }): { at: number; iso3: string; until: number; truth: number }[] {
  const { last } = quantities.find((entry) => entry.id === id)!
  return ids.flatMap((iso3, at) => {
    const of = (year: number): number | null => valueOf({ history: history, iso3: iso3, name: id, year: year })
    let until = Math.min(stop, last)
    while (until > last - 3 && until > from && of(until) === null) until--
    const truth = of(until)
    return truth === null || of(from) === null ? [] : [{ at: at, iso3: iso3, until: until, truth: scale({ id: id, value: truth }) }]
  })
}

if (options.version !== undefined) {
  const root = process.cwd()
  const { century } = (await import(`${root}/src/model/century/engine.ts`)) as { century: (of: { setup: Setup; seed: number; to: number; quiet: boolean }) => Century }
  const { loadSetup: theirs } = (await import(`${root}/src/model/century/load.ts`)) as { loadSetup: typeof loadSetup }
  const misses: Nested['versions'][number]['misses'] = {}, count = Number(options.runs)
  for (const from of froms) {
    const setup = theirs({ from: from }), runs = Array.from({ length: count }, (_, seed) => century({ setup: setup, seed: seed, to: end, quiet: true })), { ids } = runs[0]
    misses[from] = Object.fromEntries(stopsOf(from).map((stop) => {
      const each = quantities.map(({ id }) => {
        const rows = seen({ ids: ids, id: id, from: from, stop: stop }).map(({ at, until, truth }) => {
          const sorted = runs.map((run) => scale({ id: id, value: run.series[id][(until - from) * ids.length + at] })).sort((a, b) => a - b)
          return [Math.abs(sorted[Math.floor(0.5 * count)] - truth), crps({ sorted: sorted, truth: truth })]
        })
        return [id, [short(mean(rows.map(([middle]) => middle))), short(mean(rows.map(([, cloud]) => cloud)))]] as const
      })
      const fought = (iso3: string, year: number): boolean => (valueOf({ history: history, iso3: iso3, name: 'civil', year: year }) ?? 0) > 0, years = Array.from({ length: stop - from }, (_, k) => k + 1)
      const calm = setup.start.countries.flatMap(({ iso3, since }, at) => (since === undefined && !fought(iso3, from) ? [{ at: at, came: years.some((k) => fought(iso3, from + k)) }] : []))
      const brier = mean(calm.map(({ at, came }) => (mean(runs.map((run) => Number(years.some((k) => run.series.civil[k * ids.length + at] > 0)))) - Number(came)) ** 2))
      return [stop, { ...Object.fromEntries(each), conflict: short(brier) }]
    })) as Nested['versions'][number]['misses'][string]
    console.log(options.version, from, quantities.map(({ id }) => `${id} ${misses[from][end][id][0]}`).join(' '), 'conflict', misses[from][end].conflict)
  }
  const nested = read()
  write({ ...nested, versions: [...nested.versions.filter((entry) => entry.id !== options.version), { id: options.version, name: options.name, runs: count, misses: misses }].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })) })
}
if (options.rules) {
  const rules: Nested['rules'] = {}
  for (const from of froms) {
    const setup = loadSetup({ from: from }), { start } = setup, ids = start.countries.map((entry) => entry.iso3), { guessed, agesOn } = guessesOf({ start: start, history: history }), outside = outsideOf({ setup: setup })
    rules[from] = Object.fromEntries(stopsOf(from).map((stop) => [stop, Object.fromEntries(quantities.map(({ id }) => {
      const rows = seen({ ids: ids, id: id, from: from, stop: stop }), told: Record<string, number[]> = {}
      for (const { at, iso3, until, truth } of rows) {
        const all: Record<string, number | null> = { ...guessed[id].rules(iso3, until - from)!, ...(id === 'pop' ? { ages: agesOn(start.countries[at], until - from) } : {}), ...(id === 'gdp' ? { since: scale({ id: id, value: valueOf({ history: history, iso3: iso3, name: id, year: from })! }) + outside.since * (until - from) } : {}) }
        for (const [rule, value] of Object.entries(all)) if (value !== null) (told[rule] ??= []).push(Math.abs(value - truth))
      }
      return [id, Object.fromEntries(Object.entries(told).filter(([, list]) => list.length === rows.length).map(([rule, list]) => [rule, short(mean(list))]))]
    }))])) as Nested['rules'][string]
  }
  write({ ...read(), rules: rules })
}
if (options.show) console.log(JSON.stringify(chosenBlind({ nested: read() }), null, 1))
