import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { Worker } from 'node:worker_threads'
import { drawsOf, inverseNormal } from '../../src/model/century/draws.ts'
import { bears, broughtBy, century as played, flashpoints, outside, unfought, type Options } from '../../src/model/century/engine.ts'
import { loadSetup, untuned } from '../../src/model/century/load.ts'
import { lastMeasured, valueOf, type History } from '../../src/model/century/replay.ts'
import type { Century, Outlook, Tuned } from '../../src/model/century/setup.ts'
import { afterwards } from './panels.ts'
import { share } from './pool.ts'
import type { Brief, Errand } from './tune-run.ts'

/**
 * Learns from starting earlier and stopping at each start. The set for 2000 comes from runs started in 1980 and 1990 and scored up to 2000
 * only, so 2000–2025 stays unseen. A start learns from the last two of 1980, 1990 and 2000 that lie at least ten years before it, and from nothing when there is none.
 * Ranges that held fewer than 80 in 100 of the outcomes are stretched until they would have. Each wave that all countries share is stretched by the misses of its own world average, in every year on the way. No stretch is over 2.5; `asks` keeps what each start asked for.
 * Violence has four such waves, each with a stretch of its own: new conflicts by the countries in conflict each year, wars by the countries at war, coups by their number, fights between states by theirs and by that of the wars among them.
 * The middle is not shifted. Half of the steady error of growth, carbon, child deaths, births, life expectancy, new conflicts and conflicts that grow into wars is measured and
 * written down (`shifts`), but the engine does not use it: replay.ts runs every start with these shifts and without, and none brings later years closer without the one start it helps most.
 * How far countries grow apart is not learned from earlier starts but read off the record: the slow part of growth is stretched until the spread between countries after ten years is that of the middle window that ends by the start, and each country gets a lasting pace of its own, as wide as the spreads after 25 and 45 years ask for. From 2025 the spans begin in 2031, because the Fund's forecasts hold countries together until then.
 * One level looks ahead: from 2025 the growth of all countries is moved until the futures where AI does not explode grow, in the middle, as the published source that each century takes (projections.json: `aim`, `weight`).
 * To 2031 each country's own luck is scaled until the ranges are as wide as the misses of the Fund's forecasts (`near`).
 * Four levels are set on the years before the start.
 * New fights between states: the first ten years hold as many a year as the 25 years before the start. A coalition counts once, as in the record. The chances of all pairs are added, so that no luck is left but that of the world around them.
 * `fights` keeps the aim beside the level that runs with other seeds then hold.
 * Coups: the level of the first ten years is set halfway between the fitted rule and the ten years before the start. On starts in 1980, 1990, 2000, 2005 and 2010 the rule alone and the last ten years alone both missed by more.
 * The yearly luck that all economies share is set so that the world's income jumps from year to year as much as in the 40 years before the start.
 * Each country's own yearly luck is set so that the median country's income jumps as much within 20 years as it did in the 40 years before the start.
 * node --experimental-strip-types scripts/century/tune.ts [--starts 1990,2000] [--runs 60]: all seven starts in the past and 2025. With --starts, the other sets of the file stay as they are. The level of growth stays as it is in the file too: it was set before crises left scars, warming cost what it does and the slow dangers came, which no source counts, and setting it again would hand all of that back. --growth sets it again, and nothing else.
 * --last sets again what comes after the other levels of 2025: growth to 2031, the war over Taiwan and nuclear use. --workers 6 shares out the runs of these last steps.
 */
/** Every level is set on the futures in which the year of AI is drawn: what AGI adds comes on top and is not tuned away. */
const century = (asked: Options): Century => played({ ...asked, work: 'drawn' })
const { values: options } = parseArgs({ options: { starts: { type: 'string' }, runs: { type: 'string', default: '60' }, growth: { type: 'boolean', default: false }, last: { type: 'boolean', default: false }, workers: { type: 'string', default: '6' } } })
const file = 'src/data/century/tuned.json'
const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as History
const at = (iso3: string, name: string, year: number): number | null => valueOf({ history: history, iso3: iso3, name: name, year: year })
const runs = Number(options.runs), began = Date.now(), pool: Worker[] = []
/** Runs from 2025 shared out among several workers, in the order they are asked for. */
function briefs({ errands }: { errands: Errand[] }): Promise<(Brief | null)[]> {
  while (pool.length < Number(options.workers)) pool.push(new Worker(new URL('./tune-run.ts', import.meta.url)))
  return share<Errand, Brief | null>({ pool: pool, tasks: errands, name: 'runs', began: began })
}
const middle = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const stored = JSON.parse(readFileSync(file, 'utf8')) as Record<string, Tuned>
const tuned: Record<string, Tuned> = options.starts || options.growth || options.last ? stored : {}
const spreadOf = (values: number[]): number => { const mean = values.reduce((sum, value) => sum + value, 0) / values.length; return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1)) }
/** The growth of the world's income per person in each year of the record. */
function worldGrowth({ first, last }: { first: number; last: number }): number[] {
  const ids = Object.keys(history.countries)
  return Array.from({ length: last - first + 1 }, (_, k) => first + k).map((year) => {
    const kept = ids.filter((iso3) => [year - 1, year].every((when) => at(iso3, 'gdp', when) !== null && at(iso3, 'pop', when) !== null))
    const income = (when: number): number => kept.reduce((sum, iso3) => sum + at(iso3, 'gdp', when)! * at(iso3, 'pop', when)!, 0) / kept.reduce((sum, iso3) => sum + at(iso3, 'pop', when)!, 0)
    return Math.log(income(year) / income(year - 1))
  })
}
const swings = new Map<number, number>()
/** How much each country's own yearly luck in growth is scaled. The fitted jumps already hold wars, prices and slumps, which the engine adds again. */
function swingOf({ start }: { start: number }): number {
  const kept = swings.get(start)
  if (kept !== undefined) return kept
  const plain = loadSetup({ from: start }), ids = Object.keys(history.countries)
  /** The spread of a country's yearly growth within twenty years, for each stretch of twenty years. */
  const wanted = middle([Math.max(1961, start - 39), start - 19].flatMap((first) => ids.flatMap((iso3) => {
    const years = Array.from({ length: 20 }, (_, k) => first + k).filter((year) => at(iso3, 'gdp', year) !== null && at(iso3, 'gdp', year - 1) !== null)
    return years.length < 15 ? [] : [spreadOf(years.map((year) => Math.log(at(iso3, 'gdp', year)! / at(iso3, 'gdp', year - 1)!)))]
  })))
  let swing = 1
  for (let round = 0; round < 4; round++) {
    const setup = { ...plain, tuned: { ...untuned, swing: swing } }
    const made = middle(Array.from({ length: 30 }, (_, seed) => century({ setup: setup, seed: 4000 + 100 * round + seed, to: start + 21, quiet: true })).filter((run) => run.path !== 'explosive' && run.stopped === null).flatMap((run) => run.ids.map((_, i) =>
      spreadOf(Array.from({ length: 20 }, (_, k) => Math.log(run.series.gdp[(k + 2) * run.ids.length + i] / run.series.gdp[(k + 1) * run.ids.length + i]))))))
    console.log(start, 'a country\u2019s growth jumps by', (100 * made).toFixed(2), 'wanted', (100 * wanted).toFixed(2))
    swing = Math.min(1.5, Math.max(0.3, swing * (wanted / made)))
  }
  swings.set(start, Number(swing.toFixed(4)))
  return swings.get(start)!
}
/** The runs that a record without unusual AI can be set beside. */
const calm = (run: Century): boolean => run.stopped === null && ['none', 'stall', 'steady'].includes(run.path)
/**
 * How far countries part, as in the middle window of the record: `widen.growth`, the stretch of the slow part, places the spread over ten years, and `ownPace`, a pace that is a country's own for good, the spreads over 25 and 45.
 * On the record ten years of good growth say little of the next ten, and yet countries go on parting. A stretch alone would have to make decades too good and too bad to end as far apart.
 * From 2025 the spans begin in 2031: until then the misses of the Fund's forecasts set the spread.
 */
function apartOf({ set, start }: { set: Tuned; start: number }): { growth: number; ownPace: number } {
  const plain = loadSetup({ from: start }), spans = Object.entries(plain.rates.growth.apart).map(([span, { spread }]) => ({ span: Number(span), wanted: spread })), last = Math.max(...spans.map(({ span }) => span)), first = start === 2025 ? 6 : 0
  const seeds = Array.from({ length: 6 * runs }, (_, seed) => 6000 + seed).filter((seed) => calm(century({ setup: plain, seed: seed, to: start + 1, quiet: true }))).slice(0, runs)
  let wide = 1.2, own = 0.006
  for (let round = 0; round < 7; round++) {
    const all = seeds.map((seed) => century({ setup: { ...plain, tuned: { ...set, ownPace: own, widen: { ...set.widen, growth: wide } } }, seed: seed, to: start + first + last, quiet: true })).filter(calm)
    const made = spans.map(({ span }) => middle(all.map((run) => spreadOf(run.ids.map((_, i) => Math.log(run.series.gdp[(first + span) * run.ids.length + i] / run.series.gdp[first * run.ids.length + i]))))))
    console.log(start, 'countries end apart by', spans.map(({ span, wanted }, k) => `${made[k].toFixed(3)} after ${span} years, wanted ${wanted.toFixed(3)}`).join('; '), 'with the slow part of growth times', wide.toFixed(3), 'and paces of their own of', (100 * own).toFixed(3), 'points')
    const [ten, ...long] = spans.map(({ span, wanted }, k) => ({ span: span, wanted: wanted, made: made[k] })), short = long.reduce((sum, { span, wanted, made }) => sum + (wanted ** 2 - made ** 2) / span ** 2, 0) / long.length
    if (round === 6 || (Math.abs(Math.log(ten.wanted / ten.made)) < 0.01 && Math.abs(short) < 2e-6)) break
    wide = Math.min(3, Math.max(0.3, wide * (ten.wanted / ten.made) ** 1.8))
    own = Math.sqrt(Math.min(4e-4, Math.max(0, own ** 2 + 1.2 * short)))
  }
  return { growth: Number(wide.toFixed(4)), ownPace: Number(own.toFixed(5)) }
}
/**
 * What is added to a country's growth to 2031 so that the middle country grows by what forecasts of the Fund were worth. The wars, epidemics and broken trade of those years are in the record of the forecasts,
 * and the engine draws its own. The slow dangers are off, as for the level of growth.
 */
function earlyOf({ set }: { set: Tuned }): number {
  const setup = loadSetup({ from: 2025 }), { fund, start } = setup, { ids, series } = century({ setup: setup, seed: 0, to: 2026, quiet: true })
  const giants = new Set(ids.map((iso3, i) => ({ iso3: iso3, output: series.pop[i] * series.gdp[i] })).sort((a, b) => b.output - a.output).slice(0, fund.largest.count).map(({ iso3 }) => iso3))
  let early = 0
  for (let round = 0; round < 3; round++) {
    const all = Array.from({ length: 4 * runs }, (_, seed) => century({ setup: { ...setup, tuned: { ...set, early: early } }, seed: 3000 + seed, to: 2031, quiet: true, spared: true })).filter(calm)
    const missed = middle(start.countries.flatMap((c, i) => { const { base, slope } = giants.has(c.iso3) ? fund.largest : fund; return c.outlook == null || c.interstate === 2 ? [] : [middle(all.map((run) => Math.log(run.series.gdp[6 * run.ids.length + i] / run.series.gdp[i]) / 6)) - (base / 100 + slope * c.outlook)] }))
    console.log(2025, 'growth to 2031 less what the forecasts were worth, middle country, points a year', (100 * missed).toFixed(3), 'with', (100 * early).toFixed(3), `added (${all.length} futures)`)
    early -= missed
  }
  return Number(early.toFixed(5))
}
/** Moves three levels until the runs match the years before the start: new fights between states, coups, and how much the world's growth jumps. */
function level({ set: learned, start }: { set: Tuned; start: number }): Tuned {
  const swung = { ...learned, swing: swingOf({ start: start }) }, jumping = start === 2025 ? { ...swung, near: nearOf({ set: swung }) } : swung, parting = apartOf({ set: jumping, start: start }), set = { ...jumping, ownPace: parting.ownPace, widen: { ...jumping.widen, growth: parting.growth } }
  const plain = loadSetup({ from: start }), claimed = plain.pairs.claims.filter(([, since, until]) => since <= start && (until === null || until > start)).map(([id]) => id), besides = new Set([...plain.pairs.land, ...claimed])
  // Neighbours and distant pairs each have a record of their own. One without a single distant fight would forbid them, so it counts as one.
  const lately25 = history.began.filter(([year]) => year > start - 25 && year <= start), nigh = lately25.filter(([, id]) => besides.has(id)).length
  const wanted = nigh / 25, wantedFar = Math.max(1, lately25.length - nigh) / 25
  const jumped = spreadOf(worldGrowth({ first: Math.max(1961, start - 39), last: start }))
  const lately = Object.keys(history.countries).reduce((sum, iso3) => sum + Array.from({ length: 10 }, (_, k) => Number((at(iso3, 'coups', start - k) ?? 0) > 0)).reduce((a, b) => a + b, 0), 0) / 10
  let between = 0, afar = 0, coup = 0, jumps = 1, halfway = 0
  for (let round = 0; round < 5; round++) {
    const setup = { ...plain, tuned: { ...set, jumps: jumps, lean: { ...set.lean, between: between, afar: afar, coup: coup } } }
    const all = Array.from({ length: 2 * runs }, (_, seed) => century({ setup: setup, seed: 7000 + 1000 * round + seed, to: start + 26, quiet: true }))
    const inTen = all.map((run) => run.events.filter((event) => event.year >= start + 2 && event.year <= start + 11 && event.detail !== 'known'))
    const plots = inTen.reduce((sum, list) => sum + list.filter((event) => event.type === 'coup' || event.type === 'coup-failed').length, 0) / all.length / 10
    if (round === 0) halfway = Math.sqrt(plots * lately)
    // Paths where AI explodes jump for reasons the record does not hold.
    const swings = all.filter((run) => run.path !== 'explosive' && run.stopped === null).map((run) => spreadOf(run.world.slice(2).map((now, k) => Math.log(now.gdp / now.pop / (run.world[k + 1].gdp / run.world[k + 1].pop)))) ** 2)
    const swing = middle(swings)
    console.log(start, 'coups a year: ten years before', lately.toFixed(2), 'wanted', halfway.toFixed(2), 'made', plots.toFixed(2), '· growth of the world jumps by', (100 * Math.sqrt(swing)).toFixed(2), 'wanted', (100 * jumped).toFixed(2))
    coup += Math.log(halfway / plots)
    // The shared luck is one part of the jump: only that part is scaled, to fill what the countries' own luck leaves.
    const shared = (plain.rates.growth.world.spread * jumps) ** 2
    jumps = Math.sqrt(Math.max(0.1, 1 + (jumped ** 2 - swing) / shared)) * jumps
    between += Math.log(wanted / fightsIn({ all: all, start: start, which: 'newFights' }))
    afar += Math.log(wantedFar / fightsIn({ all: all, start: start, which: 'newAfar' }))
  }
  const placed = (): Tuned => ({ ...set, jumps: Number(jumps.toFixed(4)), lean: { ...set.lean, between: Number(between.toFixed(4)), afar: Number(afar.toFixed(4)), coup: Number(coup.toFixed(4)) } })
  // The same seeds twice, so that the second step only takes back what the first one missed. The check has seeds of its own.
  const level = (first: number): [number, number] => {
    const all = Array.from({ length: 10 * runs }, (_, seed) => century({ setup: { ...plain, tuned: placed() }, seed: first + seed, to: start + 11, quiet: true }))
    return [fightsIn({ all: all, start: start, which: 'newFights' }), fightsIn({ all: all, start: start, which: 'newAfar' })]
  }
  for (let round = 0; round < 2; round++) { const [nearby, distant] = level(20_000); between += Math.log(wanted / nearby); afar += Math.log(wantedFar / distant) }
  const [made, madeFar] = level(30_000)
  console.log(start, 'fights a year between neighbours: wanted', wanted.toFixed(3), 'made', made.toFixed(3), `(${(100 * (made / wanted - 1)).toFixed(1)}%)`, '· distant: wanted', wantedFar.toFixed(3), 'made', madeFar.toFixed(3), `(${(100 * (madeFar / wantedFar - 1)).toFixed(1)}%)`)
  return { ...placed(), fights: { aim: Number(wanted.toFixed(4)), made: Number(made.toFixed(4)) }, far: { aim: Number(wantedFar.toFixed(4)), made: Number(madeFar.toFixed(4)) } }
}
/** New fights between states a year in the ten years that begin two years after the start. */
function fightsIn({ all, start, which }: { all: Century[]; start: number; which: 'newFights' | 'newAfar' }): number {
  return all.reduce((sum, run) => sum + run[which].slice(2, 12).reduce((years, value) => years + value, 0), 0) / all.length / 10
}
const shifts = ['growth', 'carbon', 'child', 'births', 'life', 'onset', 'rise'] as const
type Source = { id: string; aim: [number, number]; weight: number }
/** The published figures that set the level of growth: a yearly pace to 2050 and one after it, and the share of the centuries that take it. */
const sources = (JSON.parse(readFileSync('src/data/century/projections.json', 'utf8')) as (Partial<Source> & { id: string })[]).flatMap(({ id, aim, weight }): Source[] => (aim && weight ? [{ id: id, aim: aim, weight: weight }] : []))
/**
 * The level of growth from 2025 on. Each century takes one published source, and what is added to the growth of every country is set so that the middle of its futures where AI does not explode keeps to that source:
 * its pace to 2050, and its pace from 2050 to 2100. None of the sources foresees AI that explodes, so what that adds comes on top. They leave out what the five slow dangers take, so these are off here. To 2031 the Fund's forecasts set the pace; what is added comes in evenly over ten years.
 * The first level holds to 2040 and becomes the second by 2070. Every source has futures of its own, and they are read together: how far the sources lie apart in the runs, and by how much all of them miss.
 * What the long-run draw adds is known, so its part is taken out of every future and put back as a whole bell curve: few futures then place the middle closely.
 */
async function growthLevel({ set }: { set: Tuned }): Promise<Outlook[]> {
  const average = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
  const parts = [{ from: 2025, to: 2050 }, { from: 2050, to: 2100 }], bell = Array.from({ length: 99 }, (_, k) => inverseNormal((k + 1) / 100))
  /** How far each level moves the growth of each part, by the years in which it holds. */
  const [[a, b], [c, d]] = parts.map(({ from, to }) => {
    const under = (growth: number, later: number): number => average(Array.from({ length: to - from }, (_, k) => broughtBy({ outlook: { id: '', weight: 1, growth: growth, later: later }, year: from + 1 + k })))
    return [under(1, 0), under(0, 1)]
  })
  let levels: Outlook[] = sources.map(({ id, weight }) => ({ id: id, weight: weight, growth: 0, later: 0, ...set.outlooks?.find((entry) => entry.id === id) }))
  for (let round = 0; round < 3; round++) {
    const asked = levels.flatMap((level, k) => Array.from({ length: 2 * runs }, (_, at) => ({ k: k, seed: 40_000 + 1000 * k + at, level: level })))
    const ran = await briefs({ errands: asked.map(({ level, seed }) => ({ tuned: { ...set, outlooks: [level] }, seed: seed, to: 2100, calm: true, spared: true })) })
    const all = asked.flatMap(({ k, seed }, at) => { const run = ran[at]; return run === null || run.stopped !== null ? [] : [{ k: k, luck: drawsOf({ seed: seed }).normal('long-run growth', 0, 0), income: run.income }] })
    const missed = parts.map(({ from, to }, part) => {
      const rows = all.map(({ k, luck, income }) => ({ luck: luck, aim: sources[k].aim[part], growth: (100 * Math.log(income[to] / income[from])) / (to - from) }))
      const [luck, aim, growth] = [average(rows.map((row) => row.luck)), average(rows.map((row) => row.aim)), average(rows.map((row) => row.growth))]
      const slope = average(rows.map((row) => (row.luck - luck) * (row.growth - growth))) / average(rows.map((row) => (row.luck - luck) ** 2))
      // How far apart the sources stand in the runs, for each point between them in print.
      const apart = average(rows.map((row) => (row.aim - aim) * (row.growth - slope * row.luck))) / average(rows.map((row) => (row.aim - aim) ** 2))
      const short = middle(rows.flatMap((row) => bell.map((other) => row.growth + slope * (other - row.luck) - apart * (row.aim - aim)))) - aim
      console.log(2025, `growth from ${from} to ${to}, points a year: the middle misses the sources by`, short.toFixed(3), 'and a point between them makes', apart.toFixed(3), `(${rows.length} futures)`)
      return sources.map((source) => (source.aim[part] - (aim + short + apart * (source.aim[part] - aim))) / 100)
    })
    if (round === 2) break
    levels = levels.map((level, k) => { const [first, second] = missed.map((part) => part[k]); return { ...level, growth: level.growth + (d * first - b * second) / (a * d - b * c), later: level.later + (a * second - c * first) / (a * d - b * c) } })
    console.log(levels.map(({ id, growth, later }) => `${id} ${(100 * growth).toFixed(2)} then ${(100 * later).toFixed(2)}`).join(' · '))
  }
  return levels.map((level) => ({ ...level, growth: Number(level.growth.toFixed(4)), later: Number(level.later.toFixed(4)) }))
}
/** How much of each country's own luck in growth is let in to 2031, so that the futures of all countries, each about its own middle, spread as far as the forecasts of the Fund missed. */
function nearOf({ set }: { set: Tuned }): number {
  const setup = loadSetup({ from: 2025 }), [under, over] = setup.fund.missed, wanted = over - under, told = setup.start.countries.flatMap((c, i) => (c.outlook == null ? [] : [i]))
  const width = (near: number): number => {
    const all = Array.from({ length: 2 * runs }, (_, seed) => century({ setup: { ...setup, tuned: { ...set, near: near } }, seed: 2000 + seed, to: 2031, quiet: true })).filter((run) => run.stopped === null)
    const strays = told.flatMap((i) => { const grown = all.map((run) => (100 * Math.log(run.series.gdp[6 * run.ids.length + i] / run.series.gdp[i])) / 6), own = middle(grown); return grown.map((value) => value - own) }).sort((a, b) => a - b)
    const made = strays[Math.floor(0.9 * strays.length)] - strays[Math.floor(0.1 * strays.length)]
    console.log(2025, 'growth to 2031, eight in ten within', made.toFixed(2), 'points a year, wanted', wanted.toFixed(2), 'with own luck times', near.toFixed(3))
    return made
  }
  let [low, high] = [0.6, 1], [less, more] = [width(low), width(high)]
  for (let round = 0; round < 2; round++) {
    const next = Math.min(1.2, Math.max(0.1, low + ((high - low) * (wanted - less)) / (more - less)))
    ;[low, less, high, more] = [high, more, next, width(next)]
    if (Math.abs(more - wanted) < 0.03) break
  }
  return Number(high.toFixed(4))
}
if (options.growth) {
  tuned[2025].outlooks = await growthLevel({ set: tuned[2025] })
  writeFileSync(file, `${JSON.stringify(tuned)}\n`)
  process.exit()
}
if (options.last) {
  tuned[2025] = { ...tuned[2025], outlooks: stored[2025].outlooks }
  tuned[2025].early = earlyOf({ set: tuned[2025] })
} else for (const until of (options.starts ?? '1980,1985,1990,1995,2000,2005,2010,2025').split(',').map(Number)) {
  const earlier = [1980, 1990, 2000].filter((year) => year <= until - 10).slice(-2)
  if (earlier.length === 0) { tuned[until] = level({ set: untuned, start: until }); console.log(until, JSON.stringify(tuned[until])); continue }
  const found = earlier.map((from): Tuned => {
    const setup = { ...loadSetup({ from: from }), tuned: { ...untuned, swing: swingOf({ start: from }) } }
    const ids = setup.start.countries.map((country) => country.iso3)
    const all = Array.from({ length: runs }, (_, seed) => century({ setup: setup, seed: 5000 + seed, to: until, quiet: true }))
    const years = Array.from({ length: until - from }, (_, k) => from + 1 + k)
    const coups = ids.reduce((sum, iso3) => sum + years.filter((year) => (at(iso3, 'coups', year) ?? 0) > 0).length, 0)
    /** How often a conflict started or grew into a war, in the record and in the runs. */
    const steps = (levelOf: (i: number, year: number) => number): { onset: number; rise: number } => {
      let onset = 0, rise = 0
      ids.forEach((_, i) => { for (const year of years) { const before = levelOf(i, year - 1), now = levelOf(i, year); onset += Number(before === 0 && now > 0); rise += Number(before === 1 && now === 2) } })
      return { onset: onset, rise: rise }
    }
    const known = steps((i, year) => at(ids[i], 'civil', year) ?? 0)
    const made = all.map((run) => steps((i, year) => run.series.civil[(year - from) * ids.length + i]))
    const fights = history.began.filter(([year]) => year > from && year <= until).length
    const fought = all.reduce((sum, run) => sum + run.events.filter((event) => (event.type === 'clash' || event.type === 'interstate-war') && event.detail !== 'ally').length, 0) / runs
    const plots = all.map((run) => run.events.filter((event) => event.type === 'coup' || event.type === 'coup-failed').length)
    /** The miss of a total, over the distance from the middle run to the end of the 80% range on its side. */
    const strayed = ({ truth, cloud }: { truth: number; cloud: number[] }): number => {
      const sorted = cloud.map((value) => Math.log(value + 1)).sort((a, b) => a - b), error = Math.log(truth + 1) - middle(sorted)
      return Math.abs(error) / Math.max(0.05, error > 0 ? sorted[Math.ceil(runs * 0.9) - 1] - middle(sorted) : middle(sorted) - sorted[Math.floor(runs * 0.1)])
    }
    /** The four slow walks of violence, each by its own misses. One stretch for all hid that fights between states missed far more than coups. The countries in conflict and at war are read in every year on the way, as the world's totals are. */
    const counted = (types: readonly string[]): number[] => all.map((run) => run.events.filter((event) => types.includes(event.type)).length)
    const yearly = (floor: number): number => {
      const missed = years.map((year) => strayed({ truth: ids.filter((iso3) => (at(iso3, 'civil', year) ?? 0) >= floor).length, cloud: all.map((run) => ids.filter((_, i) => run.series.civil[(year - from) * ids.length + i] >= floor).length) }))
      return missed.sort((a, b) => a - b)[Math.floor(0.8 * missed.length)]
    }
    const violence = {
      fighting: yearly(1), war: yearly(2), coups: strayed({ truth: coups, cloud: plots }),
      between: Math.max(strayed({ truth: fights, cloud: counted(['clash', 'interstate-war']) }), strayed({ truth: history.wars.filter(([year]) => year > from && year <= until).length, cloud: counted(['interstate-war', 'interstate-rise']) })),
    }
    const usual = (name: 'onset' | 'rise'): number => made.reduce((sum, run) => sum + run[name], 0) / runs
    /**
     * The world's totals: the truth less the middle run, each year, and that distance over half the width of the 80% range. The distance is read in every year on the way, and the one that
     * four years in five stay under is kept, as it is for countries: a range can hold the end and miss most of the way there.
     */
    const strays = (['pop', 'gdp', 'child', 'life', 'co2', 'libdem', 'fertility'] as const).map((name) => {
      const last = Math.min(until, lastMeasured({ id: name }))
      const seen = Array.from({ length: last - from }, (_, k) => from + 1 + k).map((year) => {
        const kept = ids.map((iso3, i) => ({ i: i, truth: at(iso3, name, year), people: at(iso3, 'pop', year) ?? 0 })).filter((entry): entry is { i: number; truth: number; people: number } => entry.truth !== null)
        const weigh = (people: number): number => (name === 'pop' || name === 'libdem' ? 1 : people)
        const sum = (value: (entry: { i: number; truth: number }) => number, people: (entry: { i: number; people: number }) => number): number => kept.reduce((all, entry) => all + weigh(people(entry)) * value(entry), 0) / (name === 'pop' ? 1 : kept.reduce((all, entry) => all + weigh(people(entry)), 0))
        const f = (value: number): number => (name === 'life' || name === 'libdem' ? value : Math.log(value))
        const truth = f(sum((entry) => entry.truth, (entry) => entry.people))
        const cloud = all.map((run) => f(sum((entry) => run.series[name][(year - from) * ids.length + entry.i], (entry) => run.series.pop[(year - from) * ids.length + entry.i]))).sort((a, b) => a - b)
        const error = truth - middle(cloud)
        return { yearly: error / (year - from), wide: Math.abs(error) / Math.max(1e-4, error > 0 ? cloud[Math.ceil(runs * 0.9) - 1] - middle(cloud) : middle(cloud) - cloud[Math.floor(runs * 0.1)]) }
      })
      return { yearly: seen[seen.length - 1].yearly, wide: seen.map((entry) => entry.wide).sort((a, b) => a - b)[Math.floor(0.8 * seen.length)] }
    })
    console.log(from, until, 'new conflicts', known.onset, 'expected', usual('onset').toFixed(1), '· grown into wars', known.rise, 'expected', usual('rise').toFixed(1), '· fights between states', fights, 'expected', fought.toFixed(1), '· world misses over half-width', ['people', 'income', 'child deaths', 'life expectancy', 'carbon', 'democracy', 'births'].map((name, k) => `${name} ${strays[k].wide.toFixed(1)}`).join(', '), '· violence', Object.entries(violence).map(([name, wide]) => `${name} ${wide.toFixed(1)}`).join(', '))
    type Name = 'gdp' | 'child' | 'fertility' | 'life' | 'co2' | 'libdem' | 'pop'
    /** For each country: the truth less the middle run, and that distance over half the width of the 80% range. */
    const misses = (name: Name): { error: number; width: number }[] =>
      ids.flatMap((iso3, i) => {
        const year = Math.min(until, lastMeasured({ id: name }))
        const truth = at(iso3, name, year)
        if (truth === null || at(iso3, name, from) === null) return []
        const f = (value: number): number => (name === 'life' || name === 'libdem' ? value : Math.log(Math.max(0.001, value)))
        const cloud = all.map((run) => f(run.series[name][(year - from) * ids.length + i])).sort((a, b) => a - b)
        const error = f(truth) - middle(cloud)
        const half = error > 0 ? cloud[Math.ceil(runs * 0.9) - 1] - middle(cloud) : middle(cloud) - cloud[Math.floor(runs * 0.1)]
        return [{ error: error / (year - from), width: Math.abs(error) / Math.max(1e-4, half) }]
      })
    const lean = (name: Name): number => middle(misses(name).map((miss) => miss.error))
    const widen = (name: Name): number => misses(name).map((miss) => miss.width).sort((a, b) => a - b)[Math.floor(0.8 * misses(name).length)]
    return {
      lean: { coup: 0, growth: lean('gdp'), carbon: lean('co2'), child: strays[2].yearly, births: strays[6].yearly, life: strays[3].yearly, onset: Math.log(known.onset / usual('onset')), rise: Math.log((known.rise + 1) / (usual('rise') + 1)), between: 0 },
      nuclear: {}, jumps: 1, swing: 1,
      widen: { ...violence, growth: widen('gdp'), child: widen('child'), births: widen('fertility'), life: widen('life'), carbon: widen('co2'), democracy: widen('libdem'), migration: widen('pop'), democracyWorld: strays[5].wide, childWorld: strays[2].wide, lifeWorld: strays[3].wide, carbonWorld: strays[4].wide, birthsWorld: strays[6].wide },
    }
  })
  const average = (value: (set: Tuned) => number): number => found.reduce((sum, set) => sum + value(set), 0) / found.length
  const round = (value: number): number => Number(value.toFixed(4))
  const learned: Tuned = {
    ...untuned, widen: Object.fromEntries(Object.keys(untuned.widen).map((key) => [key, round(Math.min(2.5, Math.max(1, average((set) => set.widen[key as keyof Tuned['widen']]))))])) as Tuned['widen'],
  }
  const set = level({ set: learned, start: until })
  if (until === 2025) {
    // What is given back to 2031 hardly moves the growth of a century, and the lean over a century moves nothing before 2031: the forecast sets those years.
    tuned[until] = { ...set, early: earlyOf({ set: set }), outlooks: stored[2025].outlooks }
  } else tuned[until] = set
  // What each of the two starts asks for in the world's common waves, before the average and the bounds of 1 and 2.5.
  tuned[until].asks = Object.fromEntries((['democracyWorld', 'childWorld', 'birthsWorld', 'lifeWorld', 'carbonWorld'] as const).map((name) => [name, found.map((set) => round(set.widen[name]))])) as Tuned['asks']
  tuned[until].shifts = Object.fromEntries(shifts.map((name) => [name, round(0.5 * average((set) => set.lean[name]))])) as Tuned['shifts']
  console.log(until, JSON.stringify(tuned[until]))
}
// The readings of a war over Taiwan hold for 2027 to 2050 as a whole: what the era and the regime of China do to the chance is set to average one.
/** Starts in the past change nothing in the two last steps. */
const present = options.last || (options.starts ?? '2025').split(',').includes('2025')
if (present) {
  const weights = (await briefs({ errands: Array.from({ length: 2 * runs }, (_, seed) => ({ tuned: tuned[2025], seed: 8000 + seed, to: 2050 })) })).map((run) => run!.strait)
  tuned[2025].strait = Number((weights.length / weights.reduce((sum, value) => sum + value, 0)).toFixed(4))
  console.log('strait', tuned[2025].strait)
}
// Over all futures the chance of a nuclear use in a year is the one the voices give, on average from 2027 to 2050, and after 2050 as much less as the panels say.
// The war in Ukraine gives its part while it lasts. The others carry the rest: up to 2050 each quarrel keeps its share of it by a scale of its own, and after that one level moves them all.
if (present) {
  const set = tuned[2025], quarrels = Object.keys(flashpoints), aim: [number, number] = [1, Number(afterwards.toFixed(4))]
  let nuclear: Record<string, number> = { ...Object.fromEntries(quarrels.map((quarrel) => [quarrel, 1])), ...set.nuclear }, soon = 1, late = 1
  const drawn = async ({ count, first, until }: { count: number; first: number; until: number }): Promise<Brief[]> => (await briefs({ errands: Array.from({ length: count * runs }, (_, seed) => ({ tuned: { ...set, nuclear: nuclear, bearing: [soon, late] }, seed: first + seed, to: until })) })).map((run) => run!)
  /** What some quarrels hold of a year, on average over a part of the century and over the futures that reach it, with a weight for each year. */
  const held = ({ all, names, from, to, weight = () => 1 }: { all: Brief[]; names: string[]; from: number; to: number; weight?: (year: number) => number }): number =>
    Array.from({ length: to - from + 1 }, (_, k) => from + k).reduce((sum, year) => {
      const alive = all.filter((run) => run.stopped === null || run.stopped > year)
      return sum + (weight(year) * alive.reduce((total, run) => total + names.reduce((part, name) => part + run.shares[name][year - 2025], 0), 0)) / alive.length
    }, 0) / (to - from + 1)
  /** How far the first level has come in by a year, and how far the second has taken its place. */
  const risen = (year: number): number => Math.min(1, (year - bears[0]) / (bears[1] - bears[0])), over = (year: number): number => Math.min(1, Math.max(0, (year - bears[2]) / (bears[3] - bears[2])))
  const came = Array.from({ length: 24 }, (_, k) => risen(2027 + k)).reduce((sum, value) => sum + value, 0) / 24
  for (let round = 0; round < 5; round++) {
    const all = await drawn({ count: 2, first: 9000, until: 2050 }), left = aim[0] - held({ all: all, names: ['RUS-UKR'], from: 2027, to: 2050 }), made = quarrels.map((name) => held({ all: all, names: [name], from: 2027, to: 2050 }))
    console.log(2025, 'nuclear use to 2050 by quarrel, made and wanted:', quarrels.map((name, k) => `${name} ${made[k].toFixed(3)} ${(left * flashpoints[name]).toFixed(3)}`).join(', '), '· Ukraine', (aim[0] - left).toFixed(3))
    // Uses with no fight before them follow the level alone, so the scale of a quarrel moves the rest. Tenfold at most in one round: a quarrel that fights in most years gives less than its calm part, and the rest would come out of nothing.
    const level = 1 + (soon - 1) * came
    nuclear = Object.fromEntries(quarrels.map((name, k) => { const calm = name === 'other' ? 0 : unfought * flashpoints[name], carried = (1 - outside) * level; return [name, nuclear[name] * Math.min(10, Math.max(0.1, (flashpoints[name] - calm) / Math.max(1e-6, made[k] / carried - calm)))] }))
    soon = 1 + (left / (1 - outside) - 1) / came
  }
  late = soon
  for (let round = 0; round < 3; round++) {
    const all = await drawn({ count: round === 2 ? 4 : 2, first: round === 2 ? 12_000 : 9000, until: 2100 }), made = [held({ all: all, names: [...quarrels, 'RUS-UKR'], from: 2027, to: 2050 }), held({ all: all, names: [...quarrels, 'RUS-UKR'], from: 2051, to: 2100 })]
    console.log(2025, 'nuclear use against the voices, to 2050: wanted', aim[0], 'made', made[0].toFixed(3), '· after: wanted', aim[1], 'made', made[1].toFixed(3), 'with', soon.toFixed(3), late.toFixed(3))
    // The last runs have seeds of their own and only check.
    if (round === 2) { tuned[2025].used = { aim: aim, made: [Number(made[0].toFixed(4)), Number(made[1].toFixed(4))] }; break }
    late += (aim[1] - made[1]) / held({ all: all, names: quarrels, from: 2051, to: 2100, weight: (year) => over(year) / (soon + (late - soon) * over(year)) })
  }
  tuned[2025].nuclear = Object.fromEntries(Object.entries(nuclear).map(([name, scale]) => [name, Number(scale.toFixed(4))]))
  tuned[2025].bearing = [Number(soon.toFixed(4)), Number(late.toFixed(4))]
  console.log('nuclear', tuned[2025].nuclear, tuned[2025].bearing)
}
writeFileSync(file, `${JSON.stringify(tuned)}\n`)
await Promise.all(pool.map((worker) => worker.terminate()))
