import { readFileSync, writeFileSync } from 'node:fs'
import { drawsOf } from '../../src/model/century/draws.ts'
import { century as played, healthiest, type Options } from '../../src/model/century/engine.ts'
import { dilution, groups, hostingOf, type Hosting } from '../../src/model/century/hosts.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import type { EnergyRecord, History } from '../../src/model/century/replay.ts'
import type { Century } from '../../src/model/century/setup.ts'
import { stamped } from './stamp.ts'
import { typedNumber } from './typed.ts'

/**
 * Whether countries part and catch up as they have on the record: how far they end apart, how many end poorer, how growth goes with income at the start, how the poorest and the richest quarter fare,
 * and how the middle country does beside the world, with China and without it. From every start in the past to 2025, beside what came. From 2025 over 25 and 45 years, beside all windows of the record of that length.
 * With it the pace at which the world needs less energy for its output, beside the quickest 25 years on record, the growth of the world by quarter of the century, and that of the fastest country of each quarter, beside all windows of the record. Last, what the ageing of the world takes from its growth, and the carbon and the warming of the century.
 * And what people who arrive change in five countries by 2050: the same futures with the effect and without it.
 * It asks whether the fitted rules grow as the record did, so the year of AI is drawn, as it was when growth was set: what AGI adds has no record.
 * nice node --experimental-strip-types scripts/century/apart.ts [futures, 200]: writes src/data/century/apart.json
 */
const century = (asked: Options): Century => played({ ...asked, work: 'drawn' })
export type Told = Record<'apart' | 'poorer' | 'slope' | 'poorest' | 'richest' | 'middle' | 'world' | 'gain', number>
type Range = [number, number, number]
type Beside = { made: Record<keyof Told, Range>; came: Told }
export type Apart = {
  futures: number; calm: number
  /** By start: to 2025, beside what came. */
  past: Record<string, Beside>
  /** By span from 2025: all futures, those without unusual AI, and the lowest, middle and highest window of the record. `ahead`: the windows in which the middle country outgrew the world, with China and without it. */
  ahead: Record<string, { all: Record<keyof Told, Range>; calm: Record<keyof Told, Range>; record: Record<keyof Told, Range>; windows: number; ahead: number; aheadWithoutChina: number; gainWithoutChina: Range }>
  /** The world's income per person, % a year, over the parts of the century, and the share of futures that grow faster after 2050 than before. `near`: how far eight in ten futures of a country lie apart to 2031, points a year. */
  pace: { futures: number; plain: number; parts: [number, number][]; all: Range[]; calm: Range[]; faster: number; fasterCalm: number; near: number; /** The middle growth of all futures in each year from 2026 to 2045. */ yearly: number[] }
  /** The yearly fall of the world's energy per output, in per cent: over the parts of the century in all futures and in those without unusual AI, the quickest and the last 25 years on record, and the share of futures quicker than the quickest to 2050. */
  thrift: { all: Range[]; calm: Range[]; /** The same from 2025 to 2100 inside countries, each weighed by the energy it uses. */ inside: { all: Range; calm: Range }; /** What the world asks for in 2100 against 2025, all power counted as made from fuel. */ asked: Range; quickest: number; /** The quickest 50 years. */ half: number; until: number; last: number; beyond: number; beyondCalm: number; past: { from: number; known: number; came: number }[] }
  /** The same futures twice: as they are, and with the yearly saving of every country lowered by `by` points, so that in the middle the world saves no faster over the 75 years than in its quickest 25 years. In 2100: energy against 2025, supplied and with all power counted as made from fuel, carbon dioxide in billion tonnes, land included, and warming. */
  held?: { futures: number; by: number; pace: number; own: Held; slower: Held }
  /** The best and the worst year of the world's income per person, in per cent: all futures, those without unusual AI, and the record from the year `since` on, with its years. `beyond`: the share of futures without unusual AI with a year better than the record's best, and with one worse than its worst. */
  years: { since: number; best: { all: Range; calm: Range; record: number; in: number }; worst: { all: Range; calm: Range; record: number; in: number }; beyond: [number, number] }
  /** Length of life and child deaths by income in dollars of 2021: the countries that stood in each band in 2023, and those that stand there in 2100, over all futures. `over`: of the countries under $3,000 in 2100, the share that live longer than the line of the healthiest, and the share that do so by over a year. */
  health: { bands: { from: number; to: number | null; now: { countries: number; life: number | null; child: number | null }; then: { cases: number; life: Range; child: Range } }[]; over: [number, number]; poor: number; /** The share of futures in which the average person of 2100 lives no longer than the United Nations' medium projection says, and in which as many children die. */ un: { life: number; child: number } }
  /** The share of futures in which, in some year, the world saves as much energy for its output as the engine allows, asks for as much more as it allows, and a country that began below it stands at the most income allowed. `output`: the share with a year in which the world's output grows as fast as the engine allows. `richest`: the highest income of a country in 2100, in dollars. */
  ceilings: { saved: number; asked: number; income: number; output: number; richest: Range; most: number }
  /** The average democracy score of all countries, each counted once, in these years. */
  democracy: { years: number[]; all: Range[] }
  /** The growth of the fastest country of over a million people in each quarter of the century, % a year, and the lowest, middle and highest over the windows of 25 years on record that begin in 1960 or later. */
  fastest: { parts: [number, number][]; all: Range[]; calm: Range[]; /** The share of futures without unusual AI whose fastest country began over $25,000 a person. */ rich: number[]; record: Range; windows: number }
  /** What the share of people at the ages of work adds to the growth of each quarter, points a year, in the middle of the same futures. With births `push` a year lower and higher: people in 2100, billion, the share of them at the ages of work, and the income of the world against the same futures. */
  ageing: { futures: number; push: number; cost: number[]; fewer: Aged; more: Aged }
  /** Carbon dioxide from 2026 to 2100 and in 2100, billion tonnes, land included, and the warming in 2100 in the 5th, 50th and 95th future of a hundred. */
  climate: { carbon: Range; last: Range; warming: Range }
  /** From 2026 to 2050, by country: people who arrived, in per cent of those there; income a person against the same futures without the effect, in per cent; how far all who arrived hold it below what it is without them, before their ages; and the change in the share who feel safe, in points. `world`: its income. */
  arrivals: { futures: number; to: number; places: Record<string, { came: Range; income: Range; whole: Range; safe: Range }>; world: Range; /** Germany beside its twin that takes in `share` of its people from Syria in one year, `after` years later: income a person, in per cent, the same by the ages of those who came alone, and the share who feel safe, in points. */ twin: { futures: number; share: number; after: number[]; income: number[]; ages: number[]; safe: number[] } }
}
type Aged = { people: number; work: number; income: number }
type Held = { pace: Range; energy: Range; asked: Range; carbon: Range; warming: Range }
const names = ['apart', 'poorer', 'slope', 'poorest', 'richest', 'middle', 'world', 'gain'] as const
const sorted = (values: number[]): number[] => [...values].sort((a, b) => a - b)
const middle = (values: number[]): number => sorted(values)[Math.floor(values.length / 2)]
const range = (values: number[]): Range => { const all = sorted(values); return [0.1, 0.5, 0.9].map((part) => Number(all[Math.round(part * (all.length - 1))].toFixed(3))) as Range }
/** All in points a year but `apart`, the spread of the change of log income, and `poorer`, the share of countries. */
function told({ before, after, people, later, years }: { before: number[]; after: number[]; people: number[]; later: number[]; years: number }): Told {
  const moved = before.map((income, k) => Math.log(after[k] / income)), logs = before.map(Math.log), mean = (list: number[]): number => list.reduce((sum, value) => sum + value, 0) / list.length
  const [m, l] = [mean(moved), mean(logs)], order = sorted(before), quarter = Math.floor(before.length / 4)
  const pace = (keep: (income: number) => boolean): number => (100 * middle(moved.filter((_, k) => keep(before[k])))) / years
  const income = (list: number[], heads: number[]): number => list.reduce((sum, value, k) => sum + value * heads[k], 0) / heads.reduce((sum, value) => sum + value, 0)
  const world = (100 * Math.log(income(after, later) / income(before, people))) / years, typical = pace(() => true)
  return {
    apart: Math.sqrt(mean(moved.map((value) => (value - m) ** 2))), poorer: moved.filter((value) => value < 0).length / moved.length,
    slope: (100 / years) * (logs.reduce((sum, value, k) => sum + (value - l) * (moved[k] - m), 0) / logs.reduce((sum, value) => sum + (value - l) ** 2, 0)),
    poorest: pace((value) => value <= order[quarter]), richest: pace((value) => value >= order[order.length - 1 - quarter]), middle: typical, world: world, gain: typical - world,
  }
}
const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as History, ids = Object.keys(history.countries)
/** The record between two years, over the countries it has in both. */
function came({ from, to, without = [] }: { from: number; to: number; without?: string[] }): Told {
  const at = (iso3: string, name: 'gdp' | 'pop', year: number): number | null => history.countries[iso3][name][year - history.from] ?? null
  const kept = ids.filter((iso3) => !without.includes(iso3) && [from, to].every((year) => at(iso3, 'gdp', year) !== null && at(iso3, 'pop', year) !== null)), list = (name: 'gdp' | 'pop', year: number): number[] => kept.map((iso3) => at(iso3, name, year)!)
  return told({ before: list('gdp', from), after: list('gdp', to), people: list('pop', from), later: list('pop', to), years: to - from })
}
/** What each run says of the years up to `to`. */
const said = ({ run, years }: { run: ReturnType<typeof century>; years: number }): Told => {
  const n = run.ids.length, row = (name: 'gdp' | 'pop', year: number): number[] => [...run.series[name].subarray(year * n, (year + 1) * n)]
  return told({ before: row('gdp', 0), after: row('gdp', years), people: row('pop', 0), later: row('pop', years), years: years })
}
/** The growth of the fastest country of over a million people, % a year, and its income at the start. */
const fastestOf = ({ before, after, people, years }: { before: (number | null)[]; after: (number | null)[]; people: (number | null)[]; years: number }): [number, number] =>
  before.reduce((best: [number, number], income, k) => { const grown = income === null || after[k] === null || (people[k] ?? 0) < 1e6 ? -Infinity : (100 * Math.log(after[k] / income)) / years; return grown > best[0] ? [grown, income!] : best }, [-Infinity, 0])
const ranges = (all: Told[]): Record<keyof Told, Range> => Object.fromEntries(names.map((name) => [name, range(all.map((entry) => entry[name]))])) as Record<keyof Told, Range>
const rounded = (entry: Told): Told => Object.fromEntries(names.map((name) => [name, Number(entry[name].toFixed(3))])) as Told

if (import.meta.main) {
  const futures = Number(process.argv[2] ?? 200), runsFrom = ({ from, to }: { from: number; to: number }): ReturnType<typeof century>[] => { const setup = loadSetup({ from: from }); return Array.from({ length: futures }, (_, seed) => century({ setup: setup, seed: seed, to: to, quiet: true })).filter((run) => run.stopped === null) }
  const past = Object.fromEntries([1980, 1985, 1990, 1995, 2000, 2005, 2010].map((from): [string, Beside] => [String(from), { made: ranges(runsFrom({ from: from, to: 2025 }).map((run) => said({ run: run, years: 2025 - from }))), came: rounded(came({ from: from, to: 2025 })) }]))
  const runs = runsFrom({ from: 2025, to: 2070 }), calm = runs.filter((run) => ['stall', 'steady'].includes(run.path))
  const ahead = Object.fromEntries([25, 45].map((years) => {
    const windowsOf = (without: string[]): Told[] => Array.from({ length: 2025 - history.from - years + 1 }, (_, k) => came({ from: history.from + k, to: history.from + k + years, without: without }))
    const [windows, alone] = [windowsOf([]), windowsOf(['CHN'])], outgrew = (list: Told[]): number => list.filter(({ gain }) => gain > 0).length
    const ends = (list: Told[], name: keyof Told): Range => { const all = sorted(list.map((entry) => entry[name])); return [all[0], middle(all), all[all.length - 1]].map((value) => Number(value.toFixed(3))) as Range }
    const over = Object.fromEntries(names.map((name) => [name, ends(windows, name)])) as Record<keyof Told, Range>
    return [String(years), { all: ranges(runs.map((run) => said({ run: run, years: years }))), calm: ranges(calm.map((run) => said({ run: run, years: years }))), record: over, windows: windows.length, ahead: outgrew(windows), aheadWithoutChina: outgrew(alone), gainWithoutChina: ends(alone, 'gain') }]
  }))
  const { record } = JSON.parse(readFileSync('src/data/century/energy.json', 'utf8')) as { record: EnergyRecord }
  const output = (year: number): number => ids.reduce((sum, iso3) => sum + (history.countries[iso3].gdp[year - history.from] ?? 0) * (history.countries[iso3].pop[year - history.from] ?? 0), 0)
  const need = record.energy.flatMap((energy, k) => (energy === null ? [] : [{ year: record.from + k, need: Math.log(energy / output(record.from + k)) }])), last = need[need.length - 1].year
  const over = (years: number): { until: number; fall: number }[] => need.flatMap(({ year, need: now }) => { const then = need.find((entry) => entry.year === year - years); return then ? [{ until: year, fall: (100 / years) * (then.need - now) }] : [] })
  const falls = over(25), quickest = falls.reduce((best, entry) => (entry.fall > best.fall ? entry : best))
  const parts: [number, number][] = [[2025, 2050], [2050, 2075], [2075, 2100], [2050, 2100], [2025, 2100]], quarters = parts.slice(0, 3), marks = [2025, 2035, 2050, 2075, 2100], today = loadSetup({ from: 2025 })
  // The draw that a century shares moves these middles most, so they rest on five times as many futures as the rest, and only the paces of each are kept.
  const paces = Array.from({ length: 5 * futures }, (_, seed) => { 
    // What each country saves in a year, weighed by its share of the world's energy. The rest of the world's saving is output that moves between countries.
    let inside = 0, risen = false, before: { made: number; used: number }[] = []
    const began = new Set<string>()
    const run = century({ setup: today, seed: seed, to: 2100, quiet: true, watch: ({ year, when, countries }) => {
      if (when !== 'end') return
      const lid = typedNumber({ id: 'lid' }) * sorted(countries.map((c) => c.gdp))[countries.length - 13]
      for (const c of countries) if (year === 2026 ? c.gdp > 0.8 * lid : c.gdp > 0.98 * lid && !began.has(c.iso3)) { if (year === 2026) began.add(c.iso3); else risen = true }
      const now = countries.map((c) => ({ made: c.pop * c.gdp, used: c.pop * c.energy })), [all, whole] = [before, now].map((list) => list.reduce((sum, { used }) => sum + used, 0))
      inside += before.reduce((sum, then, k) => sum + ((then.used / all + now[k].used / whole) / 2) * Math.log(now[k].made / then.made / (now[k].used / then.used)), 0)
      before = now
    } }), at = (year: number): (typeof run.world)[number] => run.world[year - 2025], row = (name: 'gdp' | 'pop', year: number): number[] => [...run.series[name].subarray((year - 2025) * run.ids.length, (year - 2024) * run.ids.length)]
    return run.stopped !== null ? [] : [{
      inside: (100 * inside) / 74, calm: ['stall', 'steady'].includes(run.path), pace: parts.map(([from, to]) => (100 * Math.log(at(to).gdp / at(to).pop / (at(from).gdp / at(from).pop))) / (to - from)), thrift: parts.map(([from, to]) => (100 * Math.log(at(to).gdp / at(from).gdp / (at(to).asked / at(from).asked))) / (to - from)),
      years: run.world.slice(1).map((now, k) => 100 * (now.gdp / now.pop / (run.world[k].gdp / run.world[k].pop) - 1)),
      risen: risen, grown: run.world.slice(1).map((now, k) => ({ output: Math.log(now.gdp / run.world[k].gdp), asked: Math.log(now.asked / run.world[k].asked) })),
      democracy: marks.map((year) => { const scores = run.series.libdem.subarray((year - 2025) * run.ids.length, (year - 2024) * run.ids.length); return scores.reduce((sum, score) => sum + score, 0) / scores.length }),
      ...(['life', 'child'] as const).reduce((told, name) => { const heads = row('pop', 2100), all = heads.reduce((sum, people) => sum + people, 0); return { ...told, [name]: [...run.series[name].subarray(75 * heads.length, 76 * heads.length)].reduce((sum, value, i) => sum + value * heads[i], 0) / all } }, {} as { life: number; child: number }),
      ends: run.ids.map((iso3, i) => { const last = 75 * run.ids.length + i; return { iso3: iso3, gdp: run.series.gdp[last], life: run.series.life[last], child: run.series.child[last] } }),
      yearly: Array.from({ length: 20 }, (_, k) => 100 * Math.log(at(2026 + k).gdp / at(2026 + k).pop / (at(2025 + k).gdp / at(2025 + k).pop))), asked: at(2100).asked / at(2025).asked, carbon: run.world.slice(1).reduce((total, year) => total + year.net, 0), last: at(2100).net, warming: at(2100).warming,
      fastest: quarters.map(([from, to]) => fastestOf({ before: row('gdp', from), after: row('gdp', to), people: row('pop', from), years: to - from })),
    }]
  }).flat(), still = paces.filter((run) => run.calm)
  const faster = (list: typeof paces): number => Number((list.filter(({ pace }) => pace[3] > pace[0]).length / list.length).toFixed(3))
  const people = (year: number): number => ids.reduce((sum, iso3) => sum + (history.countries[iso3].gdp[year - history.from] === null ? 0 : (history.countries[iso3].pop[year - history.from] ?? 0)), 0)
  const since = history.from + 1, known = Array.from({ length: 2025 - since + 1 }, (_, k) => ({ year: since + k, grew: 100 * (output(since + k) / people(since + k) / (output(since + k - 1) / people(since + k - 1)) - 1) })).sort((a, b) => a.grew - b.grew), [low, high] = [known[0], known[known.length - 1]]
  const extreme = (end: (...values: number[]) => number, one: { year: number; grew: number }) => ({ all: range(paces.map(({ years }) => end(...years))), calm: range(still.map(({ years }) => end(...years))), record: Number(one.grew.toFixed(2)), in: one.year })
  const seen = (iso3: string, name: 'gdp' | 'life' | 'child'): number | null => history.countries[iso3][name][2023 - history.from] ?? null
  const ended = paces.flatMap(({ ends }) => ends), poor = ended.filter(({ gdp }) => gdp < 3000), beyond = poor.map(({ gdp, life }) => life - healthiest({ gdp: gdp, year: 2100, edges: today.edges }).life)
  const bands = [[0, 2000], [2000, 3000], [3000, 5000], [5000, 10_000], [10_000, 20_000], [20_000, 50_000], [50_000, Infinity]].map(([from, to]) => {
    const then = ended.filter(({ gdp }) => gdp >= from && gdp < to), now = ids.flatMap((iso3) => { const [gdp, life, child] = (['gdp', 'life', 'child'] as const).map((name) => seen(iso3, name)); return gdp !== null && life !== null && child !== null && gdp >= from && gdp < to ? [{ life: life, child: child }] : [] })
    const typical = (name: 'life' | 'child'): number | null => (now.length === 0 ? null : Number(middle(now.map((entry) => entry[name])).toFixed(1)))
    return { from: from, to: to === Infinity ? null : to, now: { countries: now.length, life: typical('life'), child: typical('child') }, then: { cases: then.length, life: range(then.map(({ life }) => life)), child: range(then.map(({ child }) => child)) } }
  })
  const portion = (holds: (run: (typeof paces)[number]) => boolean): number => Number((paces.filter(holds).length / paces.length).toFixed(3)), projections = JSON.parse(readFileSync('src/data/century/projections.json', 'utf8')) as { id: string; value: number }[], expected = (id: string): number => projections.find((entry) => entry.id === id)!.value
  const share = (list: typeof paces): number => Number((list.filter(({ thrift }) => thrift[0] > quickest.fall).length / list.length).toFixed(3))
  const before = Array.from({ length: 2025 - 25 - 1960 + 1 }, (_, k) => { const list = (name: 'gdp' | 'pop', year: number): (number | null)[] => ids.map((iso3) => history.countries[iso3][name][year - history.from] ?? null); return fastestOf({ before: list('gdp', 1960 + k), after: list('gdp', 1985 + k), people: list('pop', 1960 + k), years: 25 })[0] })
  const strays = sorted(today.start.countries.flatMap((c, i) => { if (c.outlook == null) return []; const grown = runs.map((run) => (100 * Math.log(run.series.gdp[6 * run.ids.length + i] / run.series.gdp[i])) / 6), own = middle(grown); return grown.map((value) => value - own) }))
  // The same futures with every country saving less energy a year, until the middle of the world's saving is that of its quickest 25 years.
  const savers = Math.max(1, futures), saving = (by: number): Held & { middle: number } => {
    const { less, alike, line } = today.energy.income, slower = { ...today, energy: { ...today.energy, income: { less: [less[0] + by, ...less.slice(1)], alike: [alike[0] + by, ...alike.slice(1)], line: line } } }
    const ends = Array.from({ length: savers }, (_, seed) => century({ setup: slower, seed: seed, to: 2100, quiet: true })).filter((run) => run.stopped === null).map(({ world }) => ({ first: world[0], last: world[75] }))
    const saved = ends.map(({ first, last }) => (100 * Math.log(last.gdp / first.gdp / (last.asked / first.asked))) / 75), of = (name: 'energy' | 'asked' | 'net' | 'warming'): Range => range(ends.map(({ last }) => last[name]))
    return { pace: range(saved), middle: middle(saved), energy: of('energy'), asked: of('asked'), carbon: of('net'), warming: of('warming') }
  }
  const asIs = saving(0), first = (asIs.middle - quickest.fall) / 100, tried = saving(first), by = (first * (asIs.middle - quickest.fall)) / (asIs.middle - tried.middle), { middle: _own, ...ownSaving } = asIs, { middle: _slower, ...slowerSaving } = saving(by)
  // The same futures without the term of working age, and with births pushed down and up, one in five of those above.
  const push = 0.008, aged = ({ births = 0, work = today.rates.growth.work }: { births?: number; work?: number }) => Array.from({ length: Math.ceil(futures / 2) }, (_, seed) => {
    let share = 0
    const run = century({
      setup: { ...today, rates: { ...today.rates, growth: { ...today.rates.growth, work: work } }, tuned: { ...today.tuned, lean: { ...today.tuned.lean, births: today.tuned.lean.births + births } } }, seed: seed, to: 2100, quiet: true,
      watch: ({ year, when, countries }) => { if (year === 2100 && when === 'end') { const of = (from: number, to: number): number => countries.reduce((all, c) => all + c.ages.subarray(from, to).reduce((sum, group) => sum + group, 0), 0); share = of(15, 65) / of(0, Infinity) } },
    }), income = (year: number): number => run.world[year - 2025].gdp / run.world[year - 2025].pop
    return run.stopped === null ? { work: share, people: run.world[75].pop / 1e9, income: income(2100), pace: quarters.map(([from, to]) => (100 * Math.log(income(to) / income(from))) / (to - from)) } : null
  })
  const [usual, ageless, fewer, more] = [aged({}), aged({ work: 0 }), aged({ births: -push }), aged({ births: push })], pairs = usual.flatMap((own, k) => (own && ageless[k] && fewer[k] && more[k] ? [{ own: own, ageless: ageless[k], fewer: fewer[k], more: more[k] }] : []))
  const agedBy = (name: 'fewer' | 'more'): Aged => ({ people: Number(middle(pairs.map((pair) => pair[name].people)).toFixed(2)), work: Number(middle(pairs.map((pair) => pair[name].work)).toFixed(4)), income: Number(middle(pairs.map((pair) => pair[name].income / pair.own.income)).toFixed(4)) })
  // What arrivals change by 2050. Without the effect, everything else in a future stays as drawn.
  const nothing = { soon: [0, 0, 0], late: [0, 0, 0] } as const, unmoved = { ...today, hosts: { output: { war: nothing, poor: nothing, rich: nothing }, homicides: { war: [0, 0, 0], poor: [0, 0, 0] } } as typeof today.hosts }, watched = ['SWE', 'DEU', 'FRA', 'TUR', 'POL']
  const hosted = ({ seed, setup }: { seed: number; setup: typeof today }) => {
    const draws = drawsOf({ seed: seed }), hosting: Hosting = hostingOf({ hosts: setup.hosts, work: draws.uniform('number', 'arrivals and output', 0), crime: 0.5 })
    const kept = Object.fromEntries(watched.map((iso3) => [iso3, { came: 0, whole: 0, income: 0, safe: 0, closing: Array.from({ length: 20 }, () => 0), last: groups.map(() => 0) as number[] }]))
    const run = century({ setup: setup, seed: seed, to: 2050, quiet: true, watch: ({ when, countries }) => { for (const c of countries) if (c.iso3 in kept) {
      const own = kept[c.iso3]
      if (when === 'before moves') own.whole += dilution({ came: own.last, closing: own.closing, hosting: hosting })
      if (when === 'after moves') { own.last = [...c.came]; own.came += 100 * c.came.reduce((sum, share) => sum + share, 0) }
      if (when === 'end') { own.income = c.gdp; own.safe = 100 * c.safe }
    } } }), end = run.world[run.world.length - 1]
    return run.stopped === null ? { kept: kept, world: end.gdp / end.pop } : null
  }
  const twins = Array.from({ length: futures }, (_, seed) => ({ own: hosted({ seed: seed, setup: today }), without: hosted({ seed: seed, setup: unmoved }) })).flatMap(({ own, without }) => (own && without ? [{ own: own, without: without }] : []))
  const arrivals: Omit<Apart['arrivals'], 'twin'> = {
    futures: twins.length, to: 2050, world: range(twins.map(({ own, without }) => 100 * (own.world / without.world - 1))),
    places: Object.fromEntries(watched.map((iso3) => [iso3, { came: range(twins.map(({ own }) => own.kept[iso3].came)), income: range(twins.map(({ own, without }) => 100 * (own.kept[iso3].income / without.kept[iso3].income - 1))), whole: range(twins.map(({ own }) => 100 * (Math.exp(own.kept[iso3].whole) - 1))), safe: range(twins.map(({ own, without }) => own.kept[iso3].safe - without.kept[iso3].safe)) }])),
  }
  const part = 0.05, arrived = 2032, after = [5, 20]
  const joined = ({ seed, setup, more }: { seed: number; setup: typeof today; more: boolean }): [number, number][] => {
    const kept: [number, number][] = []
    century({ setup: setup, seed: seed, to: arrived + 20, quiet: true, watch: ({ year, when, countries }) => {
      const host = countries.find((c) => c.iso3 === 'DEU')!, home = countries.find((c) => c.iso3 === 'SYR')!
      if (more && year === arrived && when === 'after moves') {
        const [here, there] = [host, home].map((c) => c.ages.reduce((sum, people) => sum + people, 0))
        for (let age = 0; age <= 100; age++) host.ages[age] += (part * here * home.ages[age]) / there
        for (const list of [host.came, host.beyond]) list[0] += part / (1 + part)
      }
      if (when === 'end' && after.includes(year - arrived)) kept.push([Math.log(host.gdp), 100 * host.safe])
    } })
    return kept
  }
  /** The futures in which civilisation still stands at the end of both twins. */
  const pairsOf = (setup: typeof today): number[][][] => Array.from({ length: Math.ceil(futures / 8) }, (_, seed) => [true, false].map((more) => joined({ seed: seed, setup: setup, more: more }))).filter((both) => both.every((kept) => kept.length === after.length)).map(([own, plain]) => own.map(([income, safe], k) => [100 * (Math.exp(income - plain[k][0]) - 1), safe - plain[k][1]]))
  const [moved, aging] = [pairsOf(today), pairsOf(unmoved)], ofTwins = (list: number[][][], at: number): number[] => after.map((_, k) => Number(middle(list.map((pair) => pair[k][at])).toFixed(2)))
  const out: Apart = {
    futures: runs.length, calm: calm.length, past: past, ahead: ahead,
    pace: { parts: parts, futures: paces.length, plain: still.length, all: parts.map((_, k) => range(paces.map(({ pace }) => pace[k]))), calm: parts.map((_, k) => range(still.map(({ pace }) => pace[k]))), faster: faster(paces), fasterCalm: faster(still), near: Number((strays[Math.floor(0.9 * strays.length)] - strays[Math.floor(0.1 * strays.length)]).toFixed(2)), yearly: Array.from({ length: 20 }, (_, k) => Number(middle(paces.map(({ yearly }) => yearly[k])).toFixed(3))) },
    thrift: {
      all: parts.map((_, k) => range(paces.map(({ thrift }) => thrift[k]))), calm: parts.map((_, k) => range(still.map(({ thrift }) => thrift[k]))), inside: { all: range(paces.map(({ inside }) => inside)), calm: range(still.map(({ inside }) => inside)) }, asked: range(paces.map(({ asked }) => asked)), quickest: Number(quickest.fall.toFixed(2)), half: Number(Math.max(...over(50).map(({ fall }) => fall)).toFixed(2)), until: quickest.until, last: Number(falls[falls.length - 1].fall.toFixed(2)), beyond: share(paces), beyondCalm: share(still),
      // Whether a bound at the record would have held: the quickest 25 years known at a start, and the pace of the years after it.
      past: [1990, 1995, 2000, 2005, 2010].map((from) => { const to = Math.min(last, from + 25), at = (year: number): number => need.find((entry) => entry.year === year)!.need; return { from: from, known: Number(Math.max(...falls.filter(({ until }) => until <= from).map(({ fall }) => fall)).toFixed(2)), came: Number(((100 * (at(from) - at(to))) / (to - from)).toFixed(2)) } }),
    },
    held: { futures: savers, by: Number((100 * by).toFixed(3)), pace: Number(quickest.fall.toFixed(2)), own: ownSaving, slower: slowerSaving },
    years: { since: since, best: extreme(Math.max, high), worst: extreme(Math.min, low), beyond: [still.filter(({ years }) => Math.max(...years) > high.grew).length, still.filter(({ years }) => Math.min(...years) < low.grew).length].map((count) => Number((count / still.length).toFixed(3))) as [number, number] },
    health: { bands: bands, over: [0, 1].map((years) => Number((beyond.filter((value) => value > years).length / beyond.length).toFixed(3))) as [number, number], poor: poor.length, un: { life: portion(({ life }) => life <= expected('life-2100')), child: portion(({ child }) => child >= expected('child-2100')) } },
    ceilings: {
      saved: portion(({ grown }) => grown.some(({ output, asked }) => asked < typedNumber({ id: 'energy' }) - 1e-6 && output - asked > typedNumber({ id: 'saved' }) - 1e-6)), asked: portion(({ grown }) => grown.some(({ asked }) => asked > typedNumber({ id: 'energy' }) - 1e-6)), income: portion((run) => run.risen), output: portion(({ grown }) => grown.some(({ output }) => output > typedNumber({ id: 'output' }) - 1e-6)),
      richest: range(paces.map(({ ends }) => Math.max(...ends.map(({ gdp }) => gdp)))), most: Math.round(ended.reduce((most, { gdp }) => Math.max(most, gdp), 0)),
    },
    democracy: { years: marks, all: marks.map((_, k) => range(paces.map(({ democracy }) => democracy[k]))) },
    fastest: { parts: quarters, all: quarters.map((_, k) => range(paces.map(({ fastest }) => fastest[k][0]))), calm: quarters.map((_, k) => range(still.map(({ fastest }) => fastest[k][0]))), rich: quarters.map((_, k) => Number((still.filter(({ fastest }) => fastest[k][1] > 25_000).length / still.length).toFixed(3))), record: [Math.min(...before), middle(before), Math.max(...before)].map((value) => Number(value.toFixed(2))) as Range, windows: before.length },
    ageing: { futures: pairs.length, push: push, cost: quarters.map((_, k) => Number(middle(pairs.map(({ own, ageless: without }) => own.pace[k] - without.pace[k])).toFixed(3))), fewer: agedBy('fewer'), more: agedBy('more') },
    climate: { carbon: range(paces.map(({ carbon }) => carbon)), last: range(paces.map(({ last: end }) => end)), warming: (() => { const all = sorted(paces.map(({ warming }) => warming)); return [0.05, 0.5, 0.95].map((part) => Number(all[Math.round(part * (all.length - 1))].toFixed(3))) as Range })() },
    arrivals: { ...arrivals, twin: { futures: moved.length, share: part, after: after, income: ofTwins(moved, 0), ages: ofTwins(aging, 0), safe: ofTwins(moved, 1) } },
  }
  writeFileSync('src/data/century/apart.json', `${JSON.stringify(out)}\n`)
  stamped({ results: ['apart.json'], of: 'drawn' })
  for (const [from, { made, came: truth }] of Object.entries(past)) console.log(from, names.map((name) => `${name} ${made[name].join('/')} came ${truth[name]}`).join(' · '))
  for (const [years, { all, calm: still, record: known }] of Object.entries(ahead)) for (const name of names) console.log(`2025 + ${years}`, name.padEnd(8), 'all', all[name].join('/'), '· calm', still[name].join('/'), '· record', known[name].join('/'))
  console.log('thrift', JSON.stringify(out.thrift))
  console.log('pace', JSON.stringify(out.pace))
  for (const name of ['held', 'years', 'health', 'ceilings', 'democracy', 'fastest', 'ageing', 'climate', 'arrivals'] as const) console.log(name, JSON.stringify(out[name]))
}
