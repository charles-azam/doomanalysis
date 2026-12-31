import type { Jobs } from '../../src/model/century/jobs.ts'
import type { Rights } from '../../src/model/century/score.ts'
import { existsSync, readFileSync } from 'node:fs'
import { energyGrowth } from '../../src/model/century/energy.ts'
import { broughtBy, century, healthiest, unfought } from '../../src/model/century/engine.ts'
import { inverseNormal } from '../../src/model/century/draws.ts'
import { growthSources } from '../../src/model/century/growth-words.ts'
import { countryFiles, loadSetup, worldFile } from '../../src/model/century/load.ts'
import { capital, inWords, list, withDead } from '../../src/model/century/measure.ts'
import { byVoice, handedOn, handedSaid, inTurn, withoutReading, type Futures, type Held } from '../../src/model/century/by-voice.ts'
import { betweenAreas, deepFalls, middleYears, type Checks, type Line, type Middle, type Nation, type Range, type Road, type Voice } from '../../src/model/century/middle-file.ts'
import { between as knownWars, nations, nationsMore } from '../../src/data/century/replay-verdict.ts'
import type { Bets } from '../../src/model/century/bets.ts'
import { crises } from '../../src/model/century/crises.ts'
import { calibration, quantities, walked, type EnergyRecord, type History, type Part, type Path, type Replay, type Score, type Total } from '../../src/model/century/replay.ts'
import { added, against, amount, bestOf, caught, everywhere, fallen, fitted, formNames, heldOf, kept as keptIn, lost, nameOf, older, outranged, overlapping, paced, parted, ranges, shared, shiftsOf, simple, special, standing, summed, trusted, versions } from '../../src/model/century/replay-words.ts'
import { stretched, triedBefore } from '../../src/model/century/soon.ts'
import { asked as askedOf, blind, groupOf, groups, ready, scaleOf, stretches, widen, type Group } from '../../src/model/century/widen.ts'
import { chanceBy, type Open, type Panel } from '../../src/model/century/panels-file.ts'
import { oneBlind, unreached } from '../../src/model/century/limits.ts'
import { blindly, blindRows, chosenBlind, leastOf, type Nested } from '../../src/model/century/nested.ts'
import { pooled, type Recalibrated } from '../../src/model/century/recalibrated.ts'
import type { Judgement, Rates } from '../../src/model/century/setup.ts'
import { rests, type Weights } from '../../src/model/century/weights-file.ts'
import { acting, effectsRead, effectsTold, type Hazard, type Parameter, type Scheduled, type Technology } from '../../src/model/century/world-files.ts'
import type { Apart, Told } from './apart.ts'
import type { Hosts } from '../../src/model/century/hosts.ts'
import type { Healing } from './healing.ts'
import type { Heat } from './heat.ts'
import { besideIpcc } from './ipcc.ts'
import type { Marks, Published } from './published.ts'
import { afterwards, pathOf, tenth, yearly } from './panels.ts'
import { numbersOf, typed, typedNumber } from './typed.ts'

/** Every number and table that research/century/engine.md shows, by the key of its mark. scripts/century/guide.ts writes them in. */

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
const rights = read<Rights>('rights'), jobs = read<Jobs>('jobs')
const setup = loadSetup({ from: 2025 })
const { rates, tuned, start } = setup, { countries } = start
const pairs = setup.pairs, set = pairs.sets['2025'], ends = pairs.ends['2025']
/** How many rows each rate was fitted on and how often the thing happened, which the engine does not read. */
const counts = read<Record<string, { rates: Record<string, { rows: number; yes: number }> }>>('rates')['2025'].rates
const { years } = read<{ sets: Record<string, { years: number }> }>('pairs').sets['2025']
/** What nobody measured at the start, and how it was filled. */
const { filled } = read<{ filled: { what: string; how: string; places: string[] }[] }>('starts/2025')
const history = read<History>('history'), middle = read<Middle>('middle'), /** The futures in which the year of AI is drawn, by which growth was set: published forecasts do not assume AGI by 2027. */ dated = read<Middle>('middle-drawn'), replay = read<Replay>('replay'), weights = read<Weights>('weights')
const fresh = read<Replay>('fresh'), recalibrated = read<Recalibrated>('recalibrated'), nested = read<Nested>('nested'), stamps = read<Record<string, string>>('stamps')
const book = read<Published>('published')
/** The middle of each country in every tenth year, and how often things come to it; how often pairs fight and disasters strike in a thousand futures. */
const spread = read<{ decades: number[]; countries: Record<string, { gdp: Range[]; pop: Range[]; ever: Record<string, number[]> }> }>('spread'), behind = read<{ futures: number; years: number[]; fights: Record<string, number[]>; disasters: Record<string, number[]> }>('behind')
const emitted = read<{ places: { name: string; current: number[]; stated: number[] }[] }>('emitters')
type Projection = { id: string; line: string; value: number; low: number | null; high: number | null; who: string; note: string; span?: string; held?: string; times?: [number, number]; carbon?: { last: number; total: number } }
const projections = read<Projection[]>('projections')
const { readings, panels } = read<{ readings: Judgement[]; panels: Panel[] }>('judgement')
type Hosted = Hosts & { violence: Record<string, Record<'war' | 'poor' | 'rich', number>>; finances: number; across: Record<'all' | 'before', { hosts: number; slope: number; low: number; high: number }>; check: Record<string, { from: number; came: number; rule: [number, number, number]; before: number; after: number; changed: number; others: number; hosts: number }> }
const hosts = read<Hosted>('hosts')
const apart = read<Apart>('apart'), fund = read<{ years: number; made: number[]; cases: number; countries: number; base: number; slope: number; slopes: [number, number]; largest: { count: number; base: number; slope: number; slopes: [number, number] }; forecast: number; came: number; missed: [number, number]; world: Record<string, { forecast: number; worth: number; alone: number; came: number; middle: number }> }>('fund')
/** The rule of the disasters without a name beside the record (scripts/century/disasters.py). */
const natureCheck = read<{ check: { steps: number[]; years: number; kinds: Record<string, Record<'rule' | 'since' | 'before', number[]>>; unseen: Record<'rule' | 'list' | 'came', number[]>; income: [number, number] } }>('disasters').check
const heat = read<Heat>('heat'), scenarios = read<{ times: Record<string, Record<string, [number, number]>> }>('ssp')
const technologies = worldFile<Technology>({ kind: 'technology' }), hazards = worldFile<Hazard>({ kind: 'hazards' }), dates = worldFile<Scheduled>({ kind: 'scheduled' }), parameters = worldFile<Parameter>({ kind: 'parameters' })
const byId = <T extends { id: string }>(entries: readonly T[]): Record<string, T> => Object.fromEntries(entries.map((entry) => [entry.id, entry]))
/** The futures by whose view of AI, the bomb and made epidemics they follow. */
const heard = byVoice({ futures: read<Futures>('futures'), voices: inTurn<{ panel?: string }>({ readings: readings.map(() => ({})), panels: panels }) })
const others = byId(projections), published = byId(parameters)

/** Where a key such as `rates.growth.world.mean:p2` starts. */
const healing = read<Healing>('healing'), leftBehind = (whose: 'record' | 'futures', years: number): string => Math.abs(healing.after[whose][healing.after.years.indexOf(years)]).toFixed(0), percentOf = (share: number): string => `${(100 * share).toFixed(1)}%`
const roots: Record<string, unknown> = { industry: read<Record<string, unknown>>('industry'), fund: fund, apart: apart, dated: dated, rates: rates, energy: setup.energy, edges: setup.edges, tuned: tuned, set: set, ends: ends, pairs: pairs, middle: middle, others: others, published: published, hazard: byId(hazards), disasters: setup.disasters }

const minus = (text: string): string => text.replace('-', '−')
/** Adding zero turns a minus zero into a plain one. */
const fixed = (value: number, digits: number): string => minus((Number(value.toFixed(digits)) + 0).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }))
/** As many digits as the number has, five at most. */
const natural = (value: number): string => minus(value.toLocaleString('en-US', { maximumSignificantDigits: 5 }))
/** A number in the form a key asks for: digits after the point, `%` for a share, `p` for a share in points, `$` for money, `y` for a year, `w` for a word, `+` to show the sign, `-` to turn it. */
export function written({ value, form }: { value: number; form: string }): string {
  const parts = /^([+-]?)([%p$yw]?)(\d?)$/.exec(form)
  if (!parts) throw new Error(`No such form: ${form}`)
  const [, sign, unit, digits] = parts
  const shown = (sign === '-' ? -value : value) * (unit === '%' || unit === 'p' ? 100 : 1)
  if (unit === 'y') return String(value)
  if (unit === 'w') return inWords(value)
  const text = digits === '' ? natural(Number(shown.toPrecision(5))) : fixed(shown, Number(digits))
  return `${sign === '+' && shown > 0 ? '+' : ''}${unit === '$' ? '$' : ''}${text}${unit === '%' ? '%' : ''}`
}
const percent = (value: number, digits = 0): string => `${fixed(100 * value, digits)}%`
const thousands = (value: number): string => `$${fixed(Math.round(value / 1000) * 1000, 0)}`
const simpleNames = ['still', 'trend', 'pace', 'peers'] as const, ruleSaid: Record<(typeof simpleNames)[number], string> = { still: 'nothing changes', trend: 'the trend', pace: 'the typical pace', peers: 'the peers' }
const table = (head: string[], rows: (string | number)[][]): string => [`| ${head.join(' | ')} |`, `|${'---|'.repeat(head.length)}`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n')
const block = (lines: string[]): string => lines.map((line) => `    ${line}`).join('\n')
const withSign = (value: number, digits: number): string => `${Number(value.toFixed(digits)) === 0 ? '' : value < 0 ? '−' : '+'}${fixed(Math.abs(value), digits)}`
const signed = (value: number, digits: number, unit = ''): string => `${value < 0 ? '−' : '+'} ${fixed(Math.abs(value), digits)}${unit}`
const sum = (values: readonly number[]): number => values.reduce((all, value) => all + value, 0)
const spreadOf = (values: readonly number[]): number => { const mean = sum(values) / values.length; return Math.sqrt(sum(values.map((value) => (value - mean) ** 2)) / (values.length - 1)) }
const together = (a: readonly number[], b: readonly number[]): number => { const [x, y] = [sum(a) / a.length, sum(b) / b.length]; return sum(a.map((value, k) => (value - x) * (b[k] - y))) / Math.sqrt(sum(a.map((value) => (value - x) ** 2)) * sum(b.map((value) => (value - y) ** 2))) }
const at = (values: readonly number[], share: number): number => { const sorted = [...values].sort((a, b) => a - b); return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] }
const between = ([low, , high]: Range, digits: number): string => `${fixed(low, digits)}–${fixed(high, digits)}`
const code = (id: string, at = 0): number => typedNumber({ id: id, at: at })
const n = (value: number): string => natural(value)

// The record, by country and year.
const ids = Object.keys(history.countries)
const known = ({ iso3, name, year }: { iso3: string; name: string; year: number }): number | null => history.countries[iso3][name]?.[year - history.from] ?? null
const span = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, k) => from + k)
/** An average over people in one year. */
const mean = ({ name, year }: { name: string; year: number }): number => {
  const kept = ids.filter((iso3) => known({ iso3: iso3, name: name, year: year }) !== null && known({ iso3: iso3, name: 'pop', year: year }) !== null)
  const people = (iso3: string): number => known({ iso3: iso3, name: 'pop', year: year })!
  return sum(kept.map((iso3) => people(iso3) * known({ iso3: iso3, name: name, year: year })!)) / sum(kept.map(people))
}
/** What the country files make of a pair's chance of a new fight, before the world's total is put back. */
const tiltOf = (id: string): number => {
  const said = Object.entries(setup.casts).filter(([iso3]) => id.split('-').includes(iso3)).flatMap(([iso3, cast]) => cast.rivals.filter((rival) => [iso3, rival.iso3].sort().join('-') === id).map((rival) => Math.exp(code('rivals') * (rival.rung - code('rivals', 1))) * code('rivals', 2) ** rival.trend))
  return (sum(said) + (2 - said.length) * code('rivals', 3)) / 2
}
const besides = new Set(pairs.land), claimed = (id: string, year: number): boolean => pairs.claims.some(([pair, since, until]) => pair === id && since <= year && (until === null || year <= until))
const far = (since: number): { all: number; far: number } => { const list = history.began.filter(([year]) => year >= since); return { all: list.length, far: list.filter(([year, pair]) => !besides.has(pair) && !claimed(pair, year)).length } }
/** The name of an organisation in a country file. */
const actorOf = ({ iso3, id }: { iso3: string; id: string }): string => read<{ actors: { id: string; name: string }[] }>(`countries/${iso3}`).actors.find((actor) => actor.id === id)?.name ?? '—'
/** How many fights a pair began since 1961, up to a year. */
const begunBy = ({ id, until }: { id: string; until: number }): number => history.began.filter(([year, pair]) => pair === id && year <= until).length
const fighters = [...new Set(history.began.map(([, pair]) => pair))], usualFights = history.began.length / fighters.length
/** The chance of a fight in 25 years at a pair's own rate since 1961, as if it had lived a second such record at the average of the pairs that ever fought. */
const ownRate = (begun: number): number => 1 - Math.exp((-25 * (begun + usualFights)) / 130)
const today = { income: sum(countries.map((c) => sum(c.ages) * c.gdp)) / sum(countries.map((c) => sum(c.ages))) }

const roadNames = { stall: 'AI stalls', steady: 'AI is steady', fast: 'AI is fast', explosive: 'AI explodes' } as const
/** Income on some of the paths of AI, where its year is drawn. Those a machine or a war stops have no income in 2100. */
type Paces = Required<Omit<Road, 'richest'>>
const roadOf = (roads: readonly string[]): Paces => (roads.length === 1 ? dated.roads![roads[0]] : roads.length === 2 ? dated.plain : dated.all) as Paces
/** The same for the futures of the site, where AI can do office work by the end of 2027. */
const ours = middle.all as Paces, tamed = dated.tame as Paces
/** How many countries one way to fit the formula expects from 2000. */
const faced2000 = (way: 'yearly' | 'whole'): string => fixed(replay.starts['2000'].conflict.faced.find((entry) => entry.id === way)!.expected, 0)
/** What the leans of the country files add to growth, in shares a year. */
const growthLeans = (): number[] => countryFiles().map((file) => Math.log(file.tilt.growth) * code('tilt'))
/** How often a conflict came where the chance given was low, and where it was high, over all starts. */
function chancesKept(): string {
  const risk = every.flatMap((score) => score.risk.filter((entry) => entry.since === undefined)), [low, , , , high] = calibration({ risk: risk })
  return `Of the ${low.countries} countries given a chance under ${percent(low.to)}, ${percent(low.chance)} on average, ${low.happened === 0 ? 'none' : low.happened} saw a conflict: ${percent(low.happened / low.countries, 1)}. Of the ${high.countries} given ${percent(high.from)} or more, ${percent(high.chance)} on average, ${percent(high.happened / high.countries)} did.`
}
/** Whether the starts in the past were scored on energy. */
const energyMet = [replay, fresh].some((file) => Object.values(file.starts).some((score) => score.paths.some((path) => path.id === 'energy')))
/** The middle income of a country in 2100 where the year of AI is drawn and AI stalls or is steady. */
const usualOf = (name: string): number => dated.nations.largest.find((entry) => entry.name === name)!.income!.usual!
const everyRoad = Object.keys(roadNames), plainRoads = ['stall', 'steady']
/** The published sources of growth, how all of them together stand to 2050 and after it, and what they add on average in each year, in points. */
const outlooks = tuned.outlooks ?? [], weighed = (value: (source: (typeof growthSources)[number]) => number): number => sum(growthSources.map((source) => source.weight * value(source))) / sum(growthSources.map((source) => source.weight))
const mean2 = (values: readonly number[]): number => sum([...values]) / values.length
const broughtIn = (year: number): number => (100 * sum(outlooks.map((outlook) => outlook.weight * broughtBy({ outlook: outlook, year: year })))) / sum(outlooks.map((outlook) => outlook.weight))

const starts: Score[] = Object.values(replay.starts), every = [...starts, ...Object.values(fresh.starts)].sort((a, b) => a.from - b.from)
const bets = read<Bets>('bets')
const totalOf = ({ score, id }: { score: Score; id: string }): Total | undefined => score.totals.find((entry) => entry.id === id)
/** One total of the world from every start, those outside the engine's range, and both in words: the engine's middle against what came. */
type Case = Total & { from: number }
const casesOf = (id: string): Case[] => every.map((score) => ({ from: score.from, ...totalOf({ score: score, id: id })! }))
/** The totals of the world's account of energy, and how each is written. */
const energies = [{ id: 'energy', digits: 0, unit: '' }, { id: 'oil', digits: 0, unit: '' }, { id: 'clean', digits: 0, unit: '%' }, { id: 'carbon', digits: 1, unit: '' }, { id: 'warming', digits: 2, unit: '' }]
const missedOf = (id: string): Case[] => casesOf(id).filter((total) => !caught({ total: total }))
const saidOf = ({ total, value }: { total: Total; value: number }): string => (['people', 'democracy', 'warming'].includes(total.id) ? fixed(value, 2) : amount({ value: value, unit: total.unit }))
const told = ({ rows }: { rows: readonly Case[] }): string => (rows.length === 0 ? 'as many as came' : list(rows.map((total) => `${saidOf({ total: total, value: total.middle })} against ${saidOf({ total: total, value: total.truth })} from ${total.from}`)))
/** The same where one thing came, whatever the start. */
const toldOf = ({ rows }: { rows: readonly Case[] }): string => (rows.length === 0 ? 'what came' : `${list(rows.map((total) => `${saidOf({ total: total, value: total.middle })} from ${total.from}`))}, where ${saidOf({ total: rows[0], value: rows[0].truth })} came`)
/** Every quantity from every start, and how the engine's middle did against the best of the simple forecasts. */
const duels = every.flatMap((score) => score.quantities.map((miss) => ({ from: score.from, id: miss.id, result: against({ miss: miss }) })))
const line = ({ of, year }: { of: Line; year: number }): Range => middle.lines[of][middleYears.indexOf(year)]
const checks: Checks | undefined = middle.checks
/** Everything the engine and the simple forecasts were compared on, by quantity, then the chances of conflict against the formula. */
const scoreboard = (): { name: string; results: readonly ('wins' | 'level' | 'loses')[]; sure: [number, number]; rival: string }[] => [
  ...quantities.map(({ id, name }) => {
    const misses = every.flatMap((score) => score.quantities.filter((miss) => miss.id === id)), results = misses.map((miss) => against({ miss: miss })), lost = misses.filter((_, k) => results[k] === 'loses').map((miss) => bestOf({ miss: miss }).name)
    return { name: name, results: results, sure: [misses.filter((miss, k) => results[k] === 'wins' && miss.lead.low > 0).length, misses.filter((miss, k) => results[k] === 'loses' && miss.lead.high < 0).length] as [number, number], rival: [...new Set(lost)].join(', ') }
  }),
  { name: 'Chance of a conflict in each country, against a formula with four facts', results: every.map((score) => (score.conflict.lead.brier.gain > 0 ? 'wins' : 'loses')), sure: [every.filter((score) => score.conflict.lead.brier.low > 0).length, every.filter((score) => score.conflict.lead.brier.high < 0).length], rival: '' },
]
/** The chance that something comes to a country by 2050. */
const by2050 = (iso3: string, thing: string): string => percent(spread.countries[iso3].ever[thing][spread.decades.indexOf(2050)])
/** A figure that a script will write at its next run. */
const later = <T>(value: T | undefined, say: (value: T) => string): string | null => (value === undefined ? null : say(value))

/** How a number stands beside another, in words. */
const beside = (value: number, other: number): string => { const off = Math.round(100 * (value / other - 1)); return off === 0 ? 'level with' : `${Math.abs(off)}% ${off > 0 ? 'above' : 'below'}` }
const nation = (name: string): Nation => middle.nations.largest.find((entry) => entry.name === name)!

const inputs: Record<string, string> = {
  income: 'income', size: 'population up to 100 million', order: 'income × democracy', growth: 'growth of the last three years', shut: 'share of people shut out of power', open: 'democracy', openSquared: 'its square', quiet: 'years of quiet', past: 'share of recent years in conflict',
  nearby: 'a neighbour in conflict', unhealed: 'long fighting before a young peace', youth: 'youth', infant: 'infant deaths', coupLately: 'a recent coup', noEpr: 'whether the share shut out is known', rich: 'income above $25,000', oldFight: 'how long the fighting has lasted, up to ten years', stayed: 'how long the conflict has stayed small, up to 15 years', several: 'the number of conflicts, as a logarithm', further: 'the number of conflicts beyond the first, up to three', split: 'whether there is more than one conflict', oldWar: 'how long it has been a war, up to six years', warLately: 'a war in the last five years', wasWar: 'a war in the last ten years', warToll: 'last year’s battle deaths, as a logarithm', toll: 'last year’s battle deaths, as a logarithm', fighting: 'fighting inside',
}
/** The scores of fit.md on years the fits never saw, in the order of its table: three rows for each rate. */
const [onUnseen, , develops] = readFileSync('research/century/fit.md', 'utf8').split(/## The slope of the rate|## What development brings/)
const scores = onUnseen.split('\n').filter((row) => /\| (1980|1990|2000) \|/.test(row)).map((row) => row.split('|').map((cell) => cell.trim()))
const aucOf = (said: string): string[] => scores.filter((row) => row[1].startsWith(said)).map((row) => fixed(Number(row[6]), 2))
const rateRows: { id: keyof typeof rates.rates; name: string; said: string }[] = [
  { id: 'onset', name: 'A conflict starts', said: 'an internal conflict starts' }, { id: 'onsetWar', name: 'It is a war at once', said: 'of those that start' }, { id: 'rise', name: 'A conflict becomes a war', said: 'a conflict becomes a war' },
  { id: 'fade', name: 'A conflict falls quiet', said: 'a conflict falls quiet' }, { id: 'cool', name: 'A war cools to a conflict', said: 'a war cools' }, { id: 'stop', name: 'A war stops at once', said: 'a war stops' },
  { id: 'joins', name: 'Another conflict joins one under way', said: 'a further conflict begins' }, { id: 'leaves', name: 'One of several falls quiet', said: 'one of several conflicts' },
]

const share = (value: number): string => `${natural(Number((100 * value).toPrecision(3)))}%`
/** The lowest and highest of the readings. */
const spanOf = (value: (reading: Judgement) => number, say: (value: number) => string): string => { const all = readings.map(value); return `${say(Math.min(...all))} to ${say(Math.max(...all))}` }
/** The name of a row, its value, how it is written, and what a panel must have been asked to give it. */
const readingRows: [string, (reading: Judgement) => number, (value: number) => string, Open?, Open?][] = [
  ['The path: stall', (r) => r.paths.stall, share], ['steady', (r) => r.paths.steady, share], ['fast', (r) => r.paths.fast, share], ['explosive', (r) => r.paths.explosive, share],
  ['AI does nine in ten tasks done at a computer: steady', (r) => r.remoteWork.steady, String], ['fast', (r) => r.remoteWork.fast, String], ['explosive', (r) => r.remoteWork.explosive, String],
  ['Growth added at the peak, points a year: steady', (r) => r.growthBoost.steady, n], ['fast', (r) => r.growthBoost.fast, n], ['explosive', (r) => r.growthBoost.explosive, n],
  ['The billionth robot: steady', (r) => r.robots.steady, String, 'robots'], ['fast', (r) => r.robots.fast, String, 'robots'], ['explosive', (r) => r.robots.explosive, String, 'robots'],
  ['AI escapes human control in the century: steady', (r) => r.lossOfControl.steady, share], ['fast', (r) => r.lossOfControl.fast, share], ['explosive', (r) => r.lossOfControl.explosive, share], ['An escape ends humanity', (r) => r.lossOfControl.terminal, share, 'terminal'],
  ['A country is taken over with AI: steady', (r) => r.misuse.steady, share, 'misuse'], ['fast', (r) => r.misuse.fast, share, 'misuse'], ['explosive', (r) => r.misuse.explosive, share, 'misuse'],
  ['Nuclear use, a year', (r) => r.nuclearUse, share, 'nuclear'], ['Between two nuclear powers it is a few weapons', (r) => r.nuclearScale.few, share, 'nuclear'], ['a regional war', (r) => r.nuclearScale.regional, share, 'nuclear'], ['a general war', (r) => r.nuclearScale.general, share, 'nuclear'],
  ['A made epidemic, a year: now', (r) => r.engineeredPandemic.now, share, 'made'], ['later', (r) => r.engineeredPandemic.later, share, 'made', 'madeLater'], ['War over Taiwan by 2050', (r) => r.taiwan, share, 'taiwan'],
]

/** Rows of section 15: the engine's line, its form, and what others publish for the same year. */
const compared: { name: string; line: Line; year: number; digits: number; ids: string[]; share?: boolean }[] = [
  { name: 'People in 2050, billion', line: 'people', year: 2050, digits: 2, ids: ['people-2050'] }, { name: 'People in 2100, billion', line: 'people', year: 2100, digits: 2, ids: ['people-2100'] },
  { name: 'Births per woman in 2100, averaged over people', line: 'births', year: 2100, digits: 2, ids: ['births-2100'] }, { name: 'Life expectancy in 2100, averaged over people', line: 'life', year: 2100, digits: 1, ids: ['life-2100'] },
  { name: 'Child deaths in 2050, per 1,000 births, averaged over people', line: 'child', year: 2050, digits: 1, ids: ['child-2050'] }, { name: 'Child deaths in 2100, the same', line: 'child', year: 2100, digits: 1, ids: ['child-2100'] },
  { name: 'Energy in 2050, against 2025', line: 'energy', year: 2050, digits: 2, ids: ['energy-current', 'energy-stated'] }, { name: 'Energy in 2100, against 2025', line: 'energy', year: 2100, digits: 2, ids: ['energy-ssp1', 'energy-ssp2', 'energy-ssp3', 'energy-ssp4', 'energy-ssp5'] },
  { name: 'Oil in 2050, against 2025', line: 'oil', year: 2050, digits: 2, ids: ['oil-current', 'oil-stated'] }, { name: 'Clean power in 2050, % of all power', line: 'clean', year: 2050, digits: 0, ids: ['clean-current', 'clean-stated'] }, { name: 'Carbon dioxide in 2050, billion tonnes', line: 'carbon', year: 2050, digits: 1, ids: ['carbon-current', 'carbon-stated'] },
  { name: 'Warming in 2100, °C', line: 'warming', year: 2100, digits: 2, ids: ['warming-current', 'warming-stated', 'warming-rff'] }, { name: 'Countries with a conflict inside in 2050, %', line: 'conflict', year: 2050, digits: 0, ids: ['conflict-2050'] },
]
const others15 = (entry: Projection, digits: number): string => `${fixed(entry.value, Math.min(digits, 2))}${entry.low === null || entry.high === null ? '' : `, ${entry.held ?? '80%'} range ${fixed(entry.low, Math.min(digits, 1))}–${fixed(entry.high, Math.min(digits, 1))}`}`

const wars = (from: number, to: number): number => history.wars.filter(([year]) => year >= from && year <= to).length
const coupsIn = (year: number): number => ids.filter((iso3) => (known({ iso3: iso3, name: 'coups', year: year }) ?? 0) > 0).length
/** New conflicts since 2000, and those in a country that had known one before. */
const relapses = (): number => {
  let all = 0, before = 0
  for (const iso3 of ids) for (const year of span(2000, 2025)) {
    const level = (when: number): number => known({ iso3: iso3, name: 'civil', year: when }) ?? 0
    if (level(year) === 0 || level(year - 1) > 0) continue
    all++
    before += Number(span(history.from, year - 2).some((when) => level(when) > 0))
  }
  return before / all
}
/** Births 25 years on, as a change in logarithms, for the starts whose birth rate lies in a band. */
const birthsLater = ({ over, upTo, from }: { over: number; upTo: number; from: number }): number[] => ids.flatMap((iso3) => span(from, 1998).flatMap((year) => {
  const now = known({ iso3: iso3, name: 'fertility', year: year }), then = known({ iso3: iso3, name: 'fertility', year: year + 25 })
  return now === null || then === null || now <= over || now > upTo ? [] : [Math.log(then / now)]
}))
const jumpsOf = (): { yearly: number[]; decades: number[] } => {
  const steps = ids.map((iso3) => span(1961, 2025).map((year) => Math.log(known({ iso3: iso3, name: 'gdp', year: year })! / known({ iso3: iso3, name: 'gdp', year: year - 1 })!)))
  return { yearly: steps.map((values) => Math.log(spreadOf(values))), decades: steps.map((values) => Math.log(spreadOf(Array.from({ length: 6 }, (_, k) => sum(values.slice(5 + 10 * k, 15 + 10 * k)) / 10)))) }
}
const poorest = (): { gdp: number; name: string; year: number } => countries.flatMap((c) => span(history.from, 2025).flatMap((year) => { const gdp = known({ iso3: c.iso3, name: 'gdp', year: year }); return gdp === null ? [] : [{ gdp: gdp, name: c.name, year: year }] })).reduce((low, entry) => (entry.gdp < low.gdp ? entry : low))
/** Distant pairs without one of the five that a country file lets fight, by the rule of block 7. */
const reaching = (): number => {
  const five = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA']), least = code('reaches'), named = new Map<string, { rung: number; trend: number }>()
  for (const cast of Object.values(setup.casts)) for (const rival of cast.rivals) {
    const pair = [cast.iso3, rival.iso3].sort().join('-'), before = named.get(pair)
    if (!before || rival.rung > before.rung || (rival.rung === before.rung && rival.trend > before.trend)) named.set(pair, { rung: rival.rung, trend: rival.trend })
  }
  return [...named].filter(([pair, { rung, trend }]) => !besides.has(pair) && !claimed(pair, 2025) && !pair.split('-').some((iso3) => five.has(iso3)) && (rung >= least || (rung >= 1 && trend > 0))).length
}
const tiedChild = (life: number): string => { const { tie } = rates.health, x = (life - 70) / 10; return natural(Number(Math.exp(tie.base + tie.level * x + tie.squared * x * x).toPrecision(2))) }
const lostOf = (share: number): number => code('collapse') * (1 - Math.exp(-share / code('collapse', 1)))
const cleaned = (income: number): string => percent(rates.air.base + rates.air.income * Math.min(2, Math.max(-1, Math.log(income) - 9)), 2)
const childMiss = (score: Score): { engine: number; pace: number } => { const miss = score.quantities.find((entry) => entry.id === 'child')!; return { engine: miss.engine, pace: miss.pace } }
const howNames: Record<string, string> = { 'low activity': 'by fading', ceasefire: 'with a ceasefire', agreement: 'with an agreement', 'government victory': 'with a victory of the government', 'rebel victory': 'with one of the rebels', 'self-rule': 'with self-rule for a region' }
const inOrder = ['low activity', 'ceasefire', 'agreement', 'government victory', 'rebel victory']

/** A range of countries with a conflict inside, as wide as the starts in the past ask for. */
const fightingIn = (range: number[]): readonly number[] => askedOf({ range: range as Range, id: 'conflict', starts: every, whole: true }).range
/** Countries with a conflict inside in 2100, for one slope of income in slope.json. */
const inConflict = (at: number): string => { const [low, mid, high] = fightingIn(read<{ slopes: { y2100: number[] }[] }>('slope').slopes.at(at)!.y2100); return `${mid} (${low} to ${high})` }
/** The typical miss of one way to say the next 45 years of growth from the last 20, on years before 1980. */
const longMiss = (way: 'recent' | 'usual' | 'half'): string => fixed(read<{ tried: { back: number; ahead: number; recent: number; usual: number; half: number }[] }>('long-run').tried.find((entry) => entry.back === 20 && entry.ahead === 45)![way], 2)
/** The part of the differences between futures in income that the growth of the world makes. */
const grownShare = (set: 'outcomes' | 'lasting'): string => percent(weights[set].income.find((entry) => entry.id === 'world growth')!.share)
/** Growth a year to 2050 in the middle of all futures, and in the second scenario. */
const poorPace = (iso3: string): { own: number; ssp: number } => ({ own: (100 * Math.log(spread.countries[iso3].gdp[spread.decades.indexOf(2050)][1] / countries.find((country) => country.iso3 === iso3)!.gdp)) / 25, ssp: (100 * Math.log(scenarios.times[iso3].SSP2[0])) / 25 })

/** Figures and tables that take more than one number. `null`: the file does not hold it yet. */
export const figures: Record<string, () => string | null> = {
  // The page at the top.
  'past.simple': () => {
    const count = (result: string): number => duels.filter((duel) => duel.result === result).length, losses = quantities.map(({ id }) => ({ name: nameOf({ id: id }).toLowerCase(), times: duels.filter((duel) => duel.id === id && duel.result === 'loses').length })).sort((a, b) => b.times - a.times)
    return `closer than the best of the simple forecasts in ${count('wins')} of ${duels.length} comparisons and further off in ${count('loses')}, mostly on ${losses[0].name} and ${losses[1].name}. ${overlapping({ scores: every }).replace(/\.$/, '')}`
  },
  'table.duels': () => table(['Of 7 starts', 'Closer', 'of these beyond luck', 'Level, within 3%', 'Further off', 'of these beyond luck', 'What came closer'], scoreboard().map(({ name, results, sure, rival }) => { const count = (result: string): number => results.filter((entry) => entry === result).length; return [name, count('wins'), sure[0], count('level'), count('loses'), sure[1], rival || '–'] })),
  'past.closer': () => { const rows = summed({ scores: every }); return `${rows.filter((row) => simple.every(({ id }) => (row.rules[id] ?? Infinity) > row.engine)).length} of ${rows.length} comparisons` },
  'duels.child': () => inWords(every.filter((score) => { const miss = score.quantities.find(({ id }) => id === 'child')!; return against({ miss: miss }) === 'loses' && bestOf({ miss: miss }).id === 'pace' }).length),
  'slope.none': () => inConflict(0),
  'slope.used': () => inConflict(-1),
  'slope.wider': () => fixed(askedOf({ range: [1, 1, 1], id: 'conflict', starts: every }).factor, 2),
  'hosts.rich': () => { const { slope, low, high, hosts: many } = hosts.across.before; return `${fixed(Math.abs(slope), 1)}% ${slope > 0 ? 'more' : 'fewer'} homicides across the ${n(many)} countries that were rich then (95% range ${withSign(low, 1)}% to ${withSign(high, 1)}%)` },
  'long.half': () => longMiss('half'),
  'long.pace': () => longMiss('recent'),
  'long.usual': () => longMiss('usual'),
  'caught.came': () => { const slopes = ['1980', '1985', '1990'].map((from) => -(apart.past as unknown as Record<string, { came: { slope: number } }>)[from].came.slope); return `${fixed(Math.min(...slopes), 2)} to ${fixed(Math.max(...slopes), 2)}` },
  'weights.income': () => `${grownShare('outcomes')} over all futures and ${grownShare('lasting')} among those that reach 2100`,
  'past.ages': () => later(older({ scores: every }), (text) => text),
  /** Of the comparisons with the best simple forecast, those that hold in other draws of the world's regions. */
  'past.luck': () => later(every.every((score) => score.quantities.every((miss) => miss.lead !== undefined)) ? every.flatMap((score) => score.quantities) : undefined, (misses) => {
    const wins = misses.filter((miss) => against({ miss: miss }) === 'wins'), losses = misses.filter((miss) => against({ miss: miss }) === 'loses')
    return `With the world’s regions drawn again, ${wins.filter((miss) => miss.lead.low > 0).length} of the ${wins.length} wins and ${losses.filter((miss) => miss.lead.high < 0).length} of the ${losses.length} losses are beyond luck.`
  }),
  /** The years inside the range, start by start: years in a row go wrong together. */
  'trusted.starts': () => {
    const said = groups.map((group) => {
      const shares = every.map((score) => { const rows = stretches({ starts: [score] }).filter((row) => groupOf({ id: row.id }) === group); return { from: score.from, share: sum(rows.map((row) => row.inside)) / sum(rows.map((row) => row.years)) } }).sort((a, b) => a.share - b.share), [least, most] = [shares[0], shares.at(-1)!]
      return `${group === 'violence' ? 'the ranges held fighting' : 'the other lines'} in ${percent(least.share)} of the years (from ${least.from}) to ${percent(most.share)} (from ${most.from})`
    })
    return `Start by start, ${said.join(', and ')}. Years in a row go wrong together and the starts share their years, so these shares rest on few separate cases.`
  },
  'past.names': () => {
    const sure = every.filter((score) => standing({ lead: score.conflict.lead.top }) === 'leads').length, all = (of: (duel: Score['conflict']) => number): number => sum(every.map((score) => of(score.conflict)))
    return `Over all starts the engine named ${all((duel) => duel.top.engine)} of the ${all((duel) => duel.happened)} countries where conflict came, and a formula with four facts, in the better of two ways to fit it, ${all((duel) => duel.rival.top)}: a lead beyond luck from ${sure === 0 ? 'no start' : `${sure} of ${every.length} starts`}.`
  },
  'past.chances': () => {
    const closer = every.filter((score) => score.conflict.lead.brier.gain > 0), sure = every.filter((score) => standing({ lead: score.conflict.lead.brier }) === 'leads'), weak = sure.filter((score) => score.conflict.faced.length === 1), froms = (rows: readonly Score[]): string => list(rows.map((score) => String(score.from)))
    return `The engine’s chances lay closer to what came than the formula’s from ${closer.length === every.length ? `all ${inWords(every.length)}` : `${inWords(closer.length)} of ${inWords(every.length)}`} starts, but beyond luck only from ${sure.length === 0 ? 'none' : froms(sure)}${weak.length === 0 ? '' : `${weak.length === sure.length ? '' : `; from ${froms(weak)}`}, where only the weaker way could be fitted`}.`
  },
  /** The world's totals against the simple forecasts of every country, added up. */
  'past.world': () => {
    const rows = summed({ scores: every }), closest = rows.filter((row) => simple.every(({ id }) => (row.rules[id] ?? Infinity) > row.engine)).length
    const best = simple.map(({ id, name }) => ({ name: name, count: rows.filter((row) => (row.rules[id] ?? Infinity) < row.engine).length, of: rows.filter((row) => row.rules[id] !== undefined).length })).reduce((most, entry) => (entry.count > most.count ? entry : most))
    return `On the totals of the world it is closer than every simple forecast in ${closest} of ${rows.length}, and ${best.name} alone is closer than the engine in ${best.count} of ${best.of}.`
  },
  'past.wars': () => { const [first] = casesOf('stateWars'); return `${saidOf({ total: first, value: first.middle })} against ${saidOf({ total: first, value: first.truth })} from ${first.from}` },
  'past.clean': () => { const missed = missedOf('clean'), [first] = missed; return `${fixed(first.middle, 0)}% of the world’s power in 2025 against ${fixed(first.truth, 0)}% from ${first.from}, outside its range from ${inWords(missed.length)} starts` },
  'past.carbon': () => { const better = every.filter((score) => score.quantities.some((miss) => miss.id === 'co2' && miss.peers < miss.engine)); return `“the pace of its peers” comes closer from ${inWords(better.length)} of ${inWords(every.length)} starts` },
  'past.years': () => { const went = every.map((score) => walked({ path: score.paths.find((entry) => entry.id === 'conflict')! })); return percent(1 - sum(went.map((row) => row.inside)) / sum(went.map((row) => row.years))) },
  /** Counted apart for violence and the rest, always: the pooled count looks right and hides both faults. */
  'past.totals': () => parted({ scores: every }),
  /** Empty until the replays hold the forecast that shares the engine's number. */
  'past.income': () => shared({ scores: every }) ?? '',
  /** The rule for famines fitted on the years before 2000 (fit.md): what it expects, and how well it orders countries and years. */
  'famine.pairs': () => {
    const [, , , , came, expected, auc] = readFileSync('research/century/fit.md', 'utf8').split('\n').find((line) => line.startsWith('| a famine begins') && line.includes('| 2000–2023 |'))!.split('|').map((cell) => cell.trim())
    return `expects ${expected} famines from 2000 to 2023, where ${came} came, and gives a country in the year its famine begins a higher chance than another in ${Math.round(100 * Number(auc))} pairs of 100`
  },
  'past.hungry': () => { const all = (of: (famine: Score['famine']) => number): number => sum(every.map((score) => of(score.famine))); return `Over the ${inWords(every.length)} starts it named ${all((famine) => famine.places)} countries, as many as saw a famine, and ${all((famine) => famine.named)} of them did. Of as many countries taken from the poorest up, ${all((famine) => famine.poorest)} did.` },
  'slope.missed': () => { const { slopes } = read<{ slopes: { y2100: number[] }[] }>('slope'); return fallen({ scores: every, middle: slopes.at(-1)!.y2100[1], none: slopes[0].y2100[1] }) },
  'weights.rests': () => rests({ weights: weights, id: 'living', name: 'the life score' }),

  countries: () => n(countries.length),
  'panel.rows': () => n(countries.length * (years + 1)),
  'jobs.surveyed': () => n(jobs.line.surveyed),
  'jobs.modelled': () => n(jobs.line.modelled),
  'rights.law': () => String(rights.moves.law.democracy),
  'rights.liberty': () => String(rights.moves.liberty.democracy),
  'rights.decades': () => n(rights.moves.law.decades),
  'rights.unasked': () => n(rights.unasked.length),
  'safe.asked': () => n(countries.filter((c) => c.feelSafe != null).length),
  'safe.unasked': () => n(countries.filter((c) => c.feelSafe == null).length),
  'safe.sentence': () => {
    const now = century({ setup: setup, seed: 1, to: 2025, quiet: true }), said = (iso3: string): string => { const at = now.ids.indexOf(iso3); return `${percent(now.series.safety[at])} and ${fixed(100 * now.series.score[at], 0)} points of 100` }
    return `Russia starts at ${said('RUS')}, the United States at ${said('USA')}, North Korea at ${said('PRK')} and China at ${said('CHN')}.`
  },
  'safe.line': () => `\`${n(code('homicides'))} − ${n(code('homicides', 1))} · ln(homicides per 100,000)\`, held between ${n(code('homicides', 4))} and ${n(code('homicides', 5))}`,
  'safe.region': () => n(new Set(filled.filter((entry) => entry.what === 'homicide' && entry.how.startsWith('the middle')).flatMap((entry) => entry.places)).size),
  warheads: () => ['Russia', 'United States', 'China', 'France', 'United Kingdom', 'India', 'Pakistan', 'Israel', 'North Korea'].map((name, k) => `${name} ${n(code('warheads', k))}`).join(', '),
  'count.technologies': () => n(technologies.length),
  'count.hazards': () => n(hazards.filter((hazard) => !hazard.general).length),
  'moves.own': () => list(['CHN', 'IND', 'BRA', 'IDN', 'NGA', 'MEX', 'BGD', 'USA', 'CAN', 'AUS'].map((iso3) => `${countries.find((c) => c.iso3 === iso3)!.name} ${fixed(rates.moves.own[iso3], 2)}`)),
  'count.dates': () => n(dates.length),
  'count.law': () => n(dates.filter((entry) => entry.certainty === 'law').length),
  'count.plans': () => n(dates.filter((entry) => entry.certainty === 'plan').length),
  'count.sky': () => n(dates.filter((entry) => entry.certainty === 'sky').length),
  'count.readings': () => inWords(readings.length),
  'count.fits': () => n(rates.rates.onset.again!.length),
  'count.goods': () => inWords(setup.goods.goods.length),
  'Count.goods': () => capital(inWords(setup.goods.goods.length)),
  'technologies.acting': () => n(technologies.filter((entry) => effectsRead.some((effect) => acting({ technology: entry })[effect])).length),
  'Technologies.noted': () => capital(inWords(technologies.filter((entry) => effectsTold.some((effect) => entry.effects[effect])).length)),
  'warming.spread': () => fixed((published['warming-per-1000-gtco2'].high - published['warming-per-1000-gtco2'].low) / code('tonne', 1), 3),
  'gases.luck': () => fixed(published['warming-other-gases'].high - published['warming-other-gases'].value, 2),
  eraStep: () => `\`${n(code('era'))} · w · z\``,
  'speed.top': () => n(1 + code('speed')),

  // 4. The world economy.
  'formula.world': () => block([`shared(t) = m + L + ${fixed(rates.growth.world.carry, 3)} · (shared(t−1) − m − L) + noise`]),
  'jumps.record': () => {
    const income = (year: number): number => mean({ name: 'gdp', year: year })
    return fixed(100 * spreadOf(span(1986, 2025).map((year) => Math.log(income(year) / income(year - 1)))), 2)
  },
  'years.sentence': () => later(apart.years, ({ since, best, worst, beyond }) => `Where AI adds nothing unusual the best year of a century is ${withSign(best.calm[1], 1)}% in the middle (${withSign(best.calm[0], 1)}% to ${withSign(best.calm[2], 1)}%) and the worst ${withSign(worst.calm[1], 1)}% (${withSign(worst.calm[0], 1)}% to ${withSign(worst.calm[2], 1)}%). The record since ${since} has ${withSign(best.record, 1)}% in ${best.in} and ${withSign(worst.record, 1)}% in ${worst.in}. ${percent(beyond[0])} of these futures hold a better year, and ${percent(beyond[1])} a worse one. Among all futures the best year is ${withSign(best.all[1], 1)}% in the middle.`),
  'ceilings.sentence': () => later(apart.ceilings, ({ saved, asked, income, output, richest, most }) => `Where the year of AI is drawn, the limit on saving holds in some year of ${percent(saved)} of futures and that on demand in ${percent(asked)}. In ${percent(income)} a country that began well below the first ceiling reaches it. The world’s output grows as fast as it may in some year of ${percent(output)} of these futures. Their richest country of 2100 has $${n(Number((richest[1] / 1e6).toPrecision(2)))} million a person in the middle, and $${n(Number((most / 1e6).toPrecision(2)))} million in the most extreme of ${n(apart.pace.futures)} futures.`),
  /** How a country comes to a million dollars a person. */
  'rich.sentence': () => later(middle.rich, ({ million, most }) => { const top = countries.reduce((best, country) => (country.gdp > best.gdp ? country : best)); return `In the futures of the site a country passes $1 million a person by 2100 in ${percent(million)} of cases. ${top.name} starts at ${thousands(top.gdp)}, and ${fixed((100 * Math.log(1e6 / top.gdp)) / 75, 1)}% a year for 75 years is enough. In one future of a hundred the average person of the world ends above ${thousands(most)}.` }),
  'table.growth': () => {
    const all = roadOf(everyRoad), wholes = growthSources.map(({ whole }) => whole)
    const row = (name: string, { futures: held, reached, growth, poorer }: Paces): string[] => [name, percent(held / all.futures), n(reached), fixed(growth[1], 2), between(growth, 1), percent(poorer, 1)]
    return table(['Growth of income per person from 2026 to 2100', 'Share of futures', 'Futures that reach 2100', 'Middle, % a year', '80% range', 'Poorer in 2100 than today'], [
      row('**The site: AGI by the end of 2027**', ours), row('**The year of AI drawn**', all),
      ...Object.entries(roadNames).map(([road, name]) => row(name, roadOf([road]))), row('AI stalls or is steady', roadOf(plainRoads)), row('AI does not explode', tamed),
      ['The published sources, on average, and the lowest and the highest', '', '', fixed(weighed(({ whole }) => whole), 2), `${fixed(Math.min(...wholes), 2)}–${fixed(Math.max(...wholes), 2)}`, ''],
    ])
  },
  'poorer.sentence': () => { const all = ours; return `In ${percent(all.poorer, 1)} of the futures that reach 2100 the average person is poorer then than today. Those that a machine, a war or an epidemic stops are left out: ${n(all.reached)} of ${n(all.futures)} remain.` },
  'reached.sentence': () => { const all = ours; return `A future that stops counts up to the year before: ${n(all.reached)} of ${n(all.futures)} reach 2100.` },

  // 5. Disasters.
  'made.year': () => String(2026 + code('made')),
  'made.law': () => `\`${n(code('made', 3) / 1e6)} million · u^(−1/${n(code('made', 4))})\``,
  'falls.record': () => {
    const lives = (year: number): number => mean({ name: 'life', year: year }), years = span(1961, 2025).filter((year) => lives(year) < lives(year - 1) - 0.5)
    return `The record since 1961 has ${inWords(years.length)} such years${years.length === 0 ? '' : `, ${list(years.map(String))}`}.`
  },

  // 6. Fighting inside.
  'table.rates': () => table(['Rate', 'Rows', 'Times it happened', 'Inputs', 'On unseen years (AUC, fitted to 1980, 1990, 2000)'], rateRows.map(({ id, name, said }) => { const rate = rates.rates[id]; return [name, n(counts[id].rows), n(counts[id].yes), capital(Object.keys(rate.weights).filter((input) => input !== 'era').map((input) => inputs[input] ?? input).join(', ') || 'none: one rate for all'), aucOf(said).join(', ')] })),
  'rich.double': () => percent(1 - Math.exp(rates.rates.onset.weights.rich * Math.LN2)),
  'table.places': () => {
    if (every.some((score) => !totalOf({ score: score, id: 'countries' }))) return null
    const cells = (score: Score, id: string): string[] => { const total = totalOf({ score: score, id: id })!; return [n(total.truth), `${n(total.middle)} (${n(total.low)}–${n(total.high)})`] }
    return table(['From', 'New conflicts by 2025: record', 'Engine, 80% range', 'Countries where one began: record', 'Engine, 80% range', 'Of those at peace at the start: record', 'Engine', 'Years of civil war, added over all countries: record', 'Engine, 80% range'], every.map((score) => [score.from, ...cells(score, 'conflicts'), ...cells(score, 'countries'), `${score.conflict.happened} of ${score.conflict.countries}`, fixed(score.conflict.expected, 0), ...cells(score, 'war')]))
  },
  'table.takeovers': () => {
    // The files hold this count from the next run of replay.ts on.
    const rows: { from: number; takeovers?: { until: number; came: number; expected: number; range: [number, number] } }[] = every
    if (rows.some((row) => row.takeovers === undefined)) return null
    return table(['From', 'Rebels took power: record', 'Engine, 80% range', 'Record, times a year', 'Engine, times a year'], rows.map(({ from, takeovers }) => { const { until, came, expected, range } = takeovers!, years = until - from; return [from, n(came), `${fixed(expected, 0)} (${n(range[0])}–${n(range[1])})`, fixed(came / years, 2), fixed(expected / years, 2)] }))
  },
  'formula.file': () => block([`tilt · exp(${n(code('heat'))} · (heat − rung) · min(1, ${n(code('heat', 1))} · share)) · (1 + ${n(code('heat', 4))} · shock)`]),
  'returns.engine': () => later(checks, ({ ends: made }) => { const parts = inOrder.map((how) => (made[how] ? percent(made[how].back) : 'none')); return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` }),
  'table.returns': () => table(['How it ended', 'Countries at peace again', 'Saw another conflict within ten years', 'The fitted chances expected', 'So the chance is multiplied by'], inOrder.map((how) => { const row = ends.returns[how as keyof typeof ends.returns]; return [howNames[how], n(row.ended), n(row.back), fixed(row.expected, 0), fixed(row.times, 2)] })),
  relapses: () => percent(relapses()),
  'tilt.past': () => fixed(together(countries.map((c) => Math.log(setup.casts[c.iso3].tilt.civilWar)), countries.map((c) => span(history.from, 2025).filter((year) => (known({ iso3: c.iso3, name: 'civil', year: year }) ?? 0) > 0).length)), 1),
  'coups.tilt': () => { const own = rates.rates.coup.own ?? {}, held = countries.filter((c) => own[c.iso3] !== undefined); return fixed(together(held.map((c) => Math.log(setup.casts[c.iso3].tilt.coup)), held.map((c) => own[c.iso3])), 1) },
  'tilt.world': () => fixed((100 * code('tilt') * sum(countries.map((c) => sum(c.ages) * c.gdp * Math.log(setup.casts[c.iso3].tilt.growth)))) / sum(countries.map((c) => sum(c.ages) * c.gdp)), 2),
  'rebels.typed': () => { const typed = read<{ named: unknown[]; read: unknown[]; apart: unknown[] }>('rebels'); return `${typed.named.length} stand in that table under another name, and Claude read ${typed.read.length} from sources given in \`rebels.json\``},
  'rebels.known': () => { const [weakest, weaker, equal, stronger] = ends.met.map((met, k) => `${ends.metWon[k]} of ${met}`); return `In the ${sum(ends.met)} endings rebels stronger than the army won ${stronger}, its equals ${equal}, weaker ones ${weaker} and much weaker ones ${weakest}` },
  'rebels.strength': () => fixed(ends.rebels.strength, 2),
  'rebels.law': () => `\`${fixed(ends.rebels.base, 2)} ${signed(ends.rebels.state, 2)} if for the country ${signed(ends.rebels.war, 2)} after a war ${signed(ends.rebels.income, 2)} · (ln income − 9)\``,
  'table.endings': () => table(['What they fought for', 'Fading', 'Ceasefire', 'Agreement', 'Government victory'], (['region', 'state'] as const).flatMap((aim) => (['small', 'war'] as const).map((size) => {
    const shares = ends.shares[aim][size], all = sum(Object.values(shares))
    return [`${aim === 'region' ? 'A region, a people’s land, a trade' : 'The country'}, ${size === 'war' ? 'after a war' : 'small conflict'}`, ...(['low activity', 'ceasefire', 'agreement', 'government victory'] as const).map((how) => percent(shares[how]! / all))]
  }))),
  'ends.futures': () => later(checks, ({ ends: made }) => `In the futures ${list([...inOrder, 'self-rule'].filter((how) => made[how]).map((how, k) => `${percent(made[how].share, made[how].share < 0.02 ? 1 : 0)}${k === 0 ? ' of conflicts end' : ''} ${howNames[how]}`))}.`),

  // 7. Fighting between states.
  'pairs.count': () => n((countries.length * (countries.length - 1)) / 2),
  'formula.pairs': () => { const w = set.weights; return block([`log-odds = ${fixed(set.base, 2)} ${signed(w.border, 2)} contact ${signed(w.across, 2)} far reach ${signed(w.record, 2)} · ln(1 + record)      record = the sum of exp(−age / ${set.decay}) over the fights begun, ${fixed(set.ceiling, 1)} at most`, `           ${signed(w.democracy, 2)} democracy ${signed(w.unrest, 2)} either at war inside ${signed(w.allied, 2)} defence pact`]) },
  'pairs.ceiling': () => fixed(set.ceiling, 1),
  'pairs.own': () => fixed(set.own['IND-PAK'], 2),
  'pairs.third': () => readFileSync('research/century/pairs.md', 'utf8').split('\n').find((row) => row.startsWith('| a third or a later one |'))!.split('|')[4].trim(),
  'pairs.decays': () => { const decays = Object.values(pairs.sets).map(({ decay }) => decay); return `${Math.min(...decays)} to ${Math.max(...decays)}` },
  'pairs.borne.wars': () => n(set.borne.wars),
  'pairs.borne.distant': () => n(set.borne.distant),
  'pairs.borne.slope': () => fixed(Math.exp(set.borne.slope), 2),
  'pairs.borne.spread': () => fixed(Math.exp(set.borne.spread), 1),
  'pairs.borne.far': () => percent(Math.exp(set.borne.far), 1),
  'seen.ukraine': () => percent(1 - setup.seen!.between['RUS-UKR'].borne!),
  'seen.usa': () => percent(1 - setup.seen!.between['IRN-USA'].borne!, 1),
  'table.bomb': () => {
    // The answers in shares of all that each source names: the tournament's by state, the study's by quarrel.
    const rows: [string, string, number, number][] = [['Russia and NATO', 'RUS-USA', 1, 26], ['India and Pakistan', 'IND-PAK', 0.4, 19], ['Korea', 'KOR-PRK', 0.35, 20], ['China with the United States and those it protects', 'CHN-USA', 0.25, 13], ['Israel and Iran', 'IRN-ISR', 0.1, 14], ['Any other', 'other', 0, 8]]
    const outside = 1 - typedNumber({ id: 'flashpoints', at: 7 }) / typedNumber({ id: 'flashpoints', at: 6 }), used = (id: string): string => { const pair = checks?.nuclearBy?.find(({ places }) => places.join('-') === id); return pair ? percent(pair.share, 1) : '—' }
    return table(['Quarrel', 'First use by 2030', 'Catastrophe by 2045', 'Mean of the two', 'Of the world’s chance in 2026', 'Futures that see its first pair use one by 2100'], [...rows.map(([name, id, first, second], at) => { const mean = typedNumber({ id: 'flashpoints', at: at }); return [name, id === 'other' ? 'not asked' : percent(first / 2.1), percent(second / 100), percent(mean), percent((1 - outside) * mean), used(id)] }), ['Russia and Ukraine, while they are at war', 'not asked', 'not asked', '—', percent(outside), used('RUS-UKR')]])
  },
  'generals.sentence': () => later(checks?.generals, (voices) => `They come in ${list(voices.map(({ voice, share }) => `${percent(share, 1)} (${voice.replace(/^The/, 'the')})`))} of the centuries that follow each voice. The two panels of 2022 gave 4% and 8%.`),
  'pairs.sent': () => [['USA', 'the United States'], ['GBR', 'the United Kingdom'], ['FRA', 'France'], ['RUS', 'Russia'], ['CHN', 'China']].map(([iso3, name]) => `${fixed(set.sent[iso3], 2)} for ${name}`).join(', '),
  'far.ruled': () => `${inWords(set.strangers.ruled)} of their ${inWords(set.strangers.ruled + set.strangers.never)} such fights`,
  'far.less': () => fixed(set.strangers.less, 2),
  'between.won': () => `${ends.between.warWon} of the ${ends.between.warEnded} fights that were wars to the end, and ${ends.between.clashWon} of the ${ends.between.clashEnded} that ended small`,
  'between.lately': () => `${ends.between.warLatelyWon} of ${ends.between.warLatelyEnded} wars and ${ends.between.clashLatelyWon} of ${ends.between.clashLatelyEnded} small fights`,
  'between.shares': () => `${percent(ends.between.war)} of wars and ${percent(ends.between.clash)} of small fights`,
  'between.larger': () => `${ends.between.larger} of ${ends.between.weighed}`,
  'between.slope': () => fixed(ends.between.power, 2),
  'outcomes.futures': () => later(checks, ({ outcomes, taken }) => (outcomes && taken ? `In the futures ${percent(outcomes.won ?? 0)} of the ends told have a winner who leaves the other side its government, ${percent(outcomes.ousted ?? 0)} put a new government in the loser’s capital, and ${percent((outcomes.end ?? 0) + (outcomes['ceasefire line'] ?? 0))} have no winner. Beijing governs Taiwan by 2050 in ${percent(taken.by2050)} of futures and by 2100 in ${percent(taken.by2100)}.` : 'Not counted yet.')),
  'table.fighters': () => later(checks, ({ pairs: likely, groups: sets }) => {
    const met = pairs.met!, last = [...(likely ?? [])].sort((a, b) => b.by2100 - a.by2100), begun = (years: readonly number[], since: number): string => n(years.filter((year) => year >= since).length)
    const chances = ({ by2050, by2100, war, soon }: { by2050: number; by2100: number; war: number; soon?: number }): string[] => [percent(by2050), percent(by2100), soon === undefined ? '…' : percent(soon), percent(war)]
    const listed = (likely ?? []).filter((entry, k) => k < 10 || last.indexOf(entry) < 10).map((entry) => {
      const id = entry.places.join('-'), years = met.pairs.filter(([, pair]) => pair === id).map(([year]) => year), since = years.filter((year) => year > 1960).length
      return [entry.names.join(' and '), begun(years, 1949), begun(years, 1990), since === 0 ? '—' : percent(ownRate(since)), ...chances(entry), `${(likely ?? []).indexOf(entry) + 1} · ${last.indexOf(entry) + 1}`, id === 'CHN-TWN' ? 'read, not fitted' : `× ${fixed(tiltOf(id), 2)}`]
    })
    const wide = (sets ? [['Russia and any member of NATO', 'nato'], ['Any two great powers', 'greats']] as const : []).map(([name, id]) => [name, begun(met.groups[id], 1949), begun(met.groups[id], 1990), '—', ...chances(sets![id]), '—', '—'])
    return table(['Two states', 'Fights begun since 1949', 'Since 1990', 'A fight in 25 years at its own rate since 1961', 'A new fight by 2050', 'By 2100', 'A new war by 2050', 'A war by 2100', 'Place by 2050 · by 2100', 'Raised or lowered by the files'], [...listed, ...wide])
  }),
  'fighters.groups': () => { const { groups: sets } = pairs.met!, said = (years: readonly number[]): string => list(years.map(String)); return `Two great powers have fought each other three times since 1949: in Korea in ${said(sets.greats.slice(0, 1))}, over the Taiwan Strait in ${said(sets.greats.slice(1, 2))}, and on the border of China and the Soviet Union in ${said(sets.greats.slice(2))}.` },
  'fights.filed': () => { const since = history.began.filter(([year]) => year > 2000).length, own = pairs.filed!; return `UCDP itself files ${n(own)} of the ${n(since)} between two states. The other ${n(since - own)} it files inside Azerbaijan, Georgia and Ukraine, and moving them here raises the level by ${percent(since / own - 1)}: without it the futures would hold ${fixed(own / 25, 2)} new fights a year, and ${fixed((since - own) / 25, 2)} more would stay inside countries.` },
  'pairs.naming': () => { const scores = Object.values({ ...read<Replay>('replay').starts, ...read<Replay>('fresh').starts }), add = (of: (score: Score) => number): number => sum(scores.map(of)), named = `Over the seven starts ${n(add((s) => s.pairs.named))} of its ${n(add((s) => s.pairs.came.length))} likeliest pairs came to fight. Of as many that had fought most by then, each fight counting less the longer ago it began, ${n(add((s) => s.pairs.lately))} did.`; return scores.every((s) => s.pairs.brier) ? `${named} The squared misses of the chances add up to ${fixed(add((s) => s.pairs.brier!.engine), 1)} for the engine, ${fixed(add((s) => s.pairs.brier!.lately), 1)} for that count taken as a forecast and ${n(add((s) => s.pairs.brier!.nobody))} for “nobody fights”.` : named },
  'read.strait.alone': () => spanOf((r) => r.strait.alone, share),
  'read.strait.joined': () => spanOf((r) => r.strait.joined, share),
  'read.strait.chips': () => spanOf((r) => r.strait.chips, share),
  'conflict.share': () => { const [first, middle, last] = [history.from, 1990, 2025].map((year) => pairs.shares.find((row) => row[0] === year)!), told = ([, fighting, states]: number[]): string => percent(fighting / states); return `from ${told(first)} of all states in ${first[0]} to ${told(middle)} in ${middle[0]} and ${told(last)} in ${last[0]}, or from ${first[1]} of ${first[2]} to ${last[1]} of ${last[2]},` },
  // How soon peace breaks, and where conflicts begin.
  'table.peace': () => later(checks?.peace, ({ broken }) => { const of = (since: string, k: number): string => { const [began, years] = pairs.broken[since][k]; return `${n(began)} of ${n(years)} (${percent(began / years, k < 4 ? 0 : 1)})` }; return table(['Year of peace', 'A new conflict followed, since 1990', 'Since 2010', 'In the futures, 2027 to 2049'], ['First', 'Second', 'Third', 'Fourth and fifth', 'Sixth to tenth', 'Later', 'No conflict on record before'].map((name, k) => [name, of('1990', k), of('2010', k), percent(broken[k], k < 4 ? 0 : 1)])) }),
  'bets.young': () => { const [first, second] = ['BDI', 'AGO'].map((iso3) => percent(bets.countries[iso3].sim.start ?? 0)); return `${first} in Burundi and ${second} in Angola` },
  'pairs.never': () => n(countries.filter((c) => c.past === 0).length),
  'peace.first': () => later(checks?.peace, ({ first }) => fixed(first, 1)),
  // What the count of 2026 and the country files say of the fighting inside a country.
  'seen.differ': () => { const rows = countries.flatMap((c) => { const dead = ((setup.seen!.inside[c.iso3]?.worst ?? 0) * 12) / 11, rung = Math.max(0, ...setup.casts[c.iso3].divides.filter((divide) => !divide.away).map((divide) => divide.rung)), counted = dead >= 1000 ? 2 : dead >= 25 ? 1 : 0, told = Math.max(0, rung - 3); return counted === told ? [] : [{ name: c.name, counted: counted, told: told }] }), of = (counted: number, told: number): string => list(rows.filter((row) => row.counted === counted && row.told === told).map((row) => row.name)); return `The files put fighting at rung 4 where the count is under 25 in ${of(0, 1)}. They put a war where the count is under 1,000 in ${of(1, 2)}, and less than a war where it is over in ${of(2, 1)}. The count has a conflict that no file has at rung 4 in ${of(1, 0)}` },
  'rebels.futures': () => later(checks && middle.often.ends, (ended) => { const lately = pairs.takeovers.won.filter(([year]) => year >= 2000).length; return `In the futures rebels take power ${fixed((ended * (checks!.ends['rebel victory']?.share ?? 0)) / 74, 2)} times a year on average to 2100. The record holds ${inWords(lately)} cases from 2000 to 2024, ${fixed(lately / 25, 2)} a year.` }),
  'rebels.large': () => { const { endings, won, expected } = ends.large; return `${n(endings)} have ended, the formula expects ${fixed(expected, 1)} victories, and ${won.length === 1 ? 'one' : n(won.length)} came: the People’s Liberation Army took China in 1949, with 544 million people` },
  'rebels.richest': () => { const { iso3, year, gdp } = ends.richest; return `${countries.find((c) => c.iso3 === iso3)!.name} in ${year}, the year before its war, with $${n(gdp)}` },
  // Fights of the five far from home.
  'far.table': () => { const rows = readFileSync('research/century/pairs.md', 'utf8').split('\n').filter((row) => /^\| \d{4} \| (USA|RUS|CHN|GBR|FRA) \|/.test(row)).map((row) => row.split('|').map((cell) => cell.trim())); return `${n(rows.length)} such fights since 1951, every one against a state with a democracy score under ${fixed(Math.ceil(10 * Math.max(...rows.map((row) => Number(row[4])))) / 10, 1)}` },
  'far.quiet': () => `${percent(pairs.sets['1980'].quiet, 0)} from 1980 and ${percent(pairs.sets['2010'].quiet, 0)} from 2010`,
  'pairs.drawn': () => fixed(set.drawn, 1),
  'armies.inside': () => n(read<{ rows: { counted: string }[] }>('between').rows.filter(({ counted }) => counted === 'inside').length),
  'afar.sentence': () => later(checks?.afar, ({ fights }) => `In the futures the five begin or meet ${fixed(fights, 1)} fights far from home by 2100.`),
  'reasons.sentence': () => { const reasons = checks?.afar?.reasons; if (!reasons) return ''; const all = sum(Object.values(reasons)), part = (kind: string): string => percent(reasons[kind] / all); return `In the futures ${part('again')} take up an earlier fight, ${part('quarrel')} rest on a named quarrel, ${percent(1 - (reasons.again + reasons.quarrel + reasons.border) / all)} on what happened inside a state, and ${part('border')} on a border alone.` },
  'giant.sentence': () => `${n(set.giant.years)} years of such wars are on record, and ${set.giant.last === set.giant.years ? 'every one was the last' : `${n(set.giant.last)} were the last`}. With half a case added the chance that one ends is ${percent(set.giant.over)} a year`,
  'soon.level': () => later(checks?.soon, (soon) => { const said = (iso3: string): string => `${iso3 === 'CIV' ? 'Ivory Coast' : countries.find((c) => c.iso3 === iso3)!.name} in ${percent(soon[iso3])}`; return `${['TZA', 'CIV', 'ZWE', 'ZMB'].map(said).join(', ').replace('%', '% of futures')} and ${said('MWI')}, and to ${said('LBY')} and ${said('VEN')}` }),
  'soon.UKR': () => later(checks?.soon, (soon) => percent(soon.UKR)),
  'soon.TUR': () => later(checks?.soon, (soon) => percent(soon.TUR)),
  'peace.three': () => later(checks?.peace, ({ three }) => percent(three)),
  strangers: () => later(checks?.afar, ({ strangers }) => fixed(strangers, 1)),
  'indopak.ten': () => later(checks?.ten, (ten) => percent(ten)),
  'development.slopes': () => { const row = (said: string): string => { const cells = develops.split('\n').find((line) => line.startsWith(`| ${said}`))!.split('|'); return `${fixed(Number(cells[2]), 2)} (standard error ${cells[3].trim()})` }; return `${row('the country’s mean')} between countries and ${row('the distance from')} within one country over time` },
  'development.shares': () => { const { shares } = rates.rates.onset, at = (k: number): string => `${fixed(100 * shares![k] / Math.max(...shares!), 0)}`; return `none fits ${at(0)}% as well as the best share, half ${at(5)}% and all ${at(10)}%` },
  'development.none': () => { const { shares } = rates.rates.onset; return percent(shares![0] / sum(shares!), 1) },
  'development.middle': () => (['onset', 'rise', 'coup'] as const).map((name) => percent(rates.rates[name].shares!.reduce((sum, chance, k) => sum + (chance * k) / 10, 0))).join(', '),
  'claims.now': () => n(pairs.claims.filter(([, , until]) => until === null).length),
  'claims.all': () => n(pairs.claims.length),
  'own.usual': () => fixed(usualFights, 1),
  'own.backtest': () => { const often = fighters.filter((id) => begunBy({ id: id, until: 2000 }) >= 3); return `Of the ${often.length} pairs with three fights or more by 2000, a constant rate of their own expects ${fixed(sum(often.map((id) => 1 - Math.exp((-25 * begunBy({ id: id, until: 2000 })) / 40))), 1)} to fight again by 2025. ${often.filter((id) => begunBy({ id: id, until: 2025 }) > begunBy({ id: id, until: 2000 })).length === 1 ? 'One did' : `${often.filter((id) => begunBy({ id: id, until: 2025 }) > begunBy({ id: id, until: 2000 })).length} did`}` },
  'own.after': () => {
    const since = (id: string): { years: number; fights: number } => { const third = history.began.filter(([, pair]) => pair === id).map(([year]) => year).sort((a, b) => a - b)[2]; return { years: 2025 - third, fights: begunBy({ id: id, until: 2025 }) - 3 } }
    const often = fighters.filter((id) => begunBy({ id: id, until: 2025 }) >= 3), one = since('IND-PAK'), others = often.filter((id) => id !== 'IND-PAK').map(since)
    return `India and Pakistan began ${inWords(one.fights)} more in ${one.years} years, the ${inWords(others.length)} other pairs ${inWords(sum(others.map((entry) => entry.fights)))} in ${sum(others.map((entry) => entry.years))} years together`
  },
  'fights.reached': () => later(tuned.fights, ({ aim, made }) => `${fixed(made, 3)} against ${fixed(aim, 3)}`),
  'table.capitals': () => later(checks?.capitals, (rows) => table(['Country', 'Who takes the capital', 'By 2050', 'By 2100'], rows.slice(0, 10).map(({ place, name, divide, by2050, by2100 }) => { const cast = setup.casts[place], rebel = cast.divides.find((entry) => entry.id === divide)?.rebel; return [name, actorOf({ iso3: place, id: rebel ?? '' }), percent(by2050), percent(by2100)] }))),
  'table.slope': () => { const file = 'src/data/century/slope.json'; if (!existsSync(file)) return null; const { slopes } = read<{ slopes: { name: string; slope: number; y2050: number[]; y2100: number[] }[] }>('slope'), told = (range: number[]): string => { const [low, middle, high] = fightingIn(range); return `${middle} (${low}–${high})` }; return table(['What income does to a country that grows rich', 'Slope', 'Countries in conflict in 2050', 'In 2100'], slopes.map((row) => [row.name, minus(fixed(row.slope, 2)), told(row.y2050), told(row.y2100)])) },
  'fights.yearly': () => fixed(history.began.filter(([year]) => year > 2000).length / 25, 2),
  'fights.lately': () => fixed(history.began.filter(([year]) => year > 2015).length / 10, 1),
  'pairs.auc': () => list(readFileSync('research/century/pairs.md', 'utf8').split('\n').filter((row) => /^\| (1980|1990|2000) \|/.test(row)).map((row) => fixed(Number(row.split('|')[5]), 2))),
  'pairs.pacts': () => n(pairs.pacts['2025'].length),
  'reaches.count': () => n(reaching()),
  'far.sentence': () => { const [all, late] = [far(1961), far(2001)], before = `On the record ${late.far} of the ${late.all} fights begun since 2001 were between distant states, and ${all.far} of the ${all.all} since 1961.`; return later(checks, ({ states }) => `${before} In the futures it is ${percent(states.distant / states.fights)} of those of the next 25 years.`) },
  'wars.sentence': () => later(checks, ({ states }) => `In the 25 years from 2027 the futures hold ${fixed(states.wars, 1)} new wars between states that kill 1,000 in a year. From 2001 to 2025 the record holds ${wars(2001, 2025)}.`),
  'war.cools': () => percent(set.cool / (set.cool + set.stop)),
  'rivals.law': () => `\`exp(${n(code('rivals'))} · (rung − ${n(code('rivals', 1))})) · ${n(code('rivals', 2))}^trend\``,
  'named.share': () => later(checks, ({ states }) => percent(states.named / states.fights)),
  'read.taiwan.range': () => spanOf((r) => r.taiwan, share),
  'read.nuclearUse.range': () => spanOf((r) => r.nuclearUse, share),
  'read.yearsToPeak.range': () => spanOf((r) => r.growthBoost.yearsToPeak, n),
  'sizes.law': () => `\`${n(code('sizes', 4))} · u^(−1/${n(code('sizes', 5))})\``,
  'famine.futures': () => (middle.often.famines === undefined ? null : `The futures hold ${fixed(middle.often.famines, 0)} famines on average from 2027 to 2100.`),
  'greatwars.futures': () => { const greats = checks?.greats; return greats ? `In ${n(middle.futures)} futures ${n(greats.wars)} such wars ended, half of them with more than ${natural(Number(greats.toll.toPrecision(2)))} dead in battle.` : null },
  'crises.sentence': () => `${n(crises.length)} crises since 1949 between two states with the bomb ${n(crises.filter(({ fight }) => !fight).length)} passed with fewer than 25 dead, which is no fight`,
  'crises.unfought': () => percent(unfought),
  'nuclear.alarm': () => later(checks?.nuclear.alarm, (alarm) => percent(alarm)),
  'far.american': () => { const record = history.began.filter(([year, pair]) => year >= 2001 && pair.split('-').includes('USA')).length; return later(checks?.states.american, (american) => `The United States began or met ${fixed(american, 1)} new fights in the 25 years from 2027, on average. From 2001 to 2025 it was ${record}.`) },
  'fights.far': () => later(tuned.far, ({ aim, made }) => `${fixed(made, 3)} against ${fixed(aim, 3)}`),
  'nuclear.path': () => {
    const chance = (value: number): string => percent(value, 3), by = (use: number, ratio: number, years: number): string => percent(1 - Math.pow(1 - use, 24) * Math.pow(1 - ratio * use, years))
    const rows = ([['Superforecasters of 2022', tenth.forecasters, yearly(0.04, 8)], ['Experts of 2022', tenth.experts, yearly(0.05, 8)]] as const).map(([name, asked, use]) => { const { before, after, ratio } = pathOf(asked); return [name, asked.map((value) => natural(100 * value)).join(', ') + '%', chance(before), chance(after), fixed(ratio, 2), by(use, ratio, 0), by(use, ratio, 50)] })
    const ever = middle.ever.nuclear, { used } = setup.tuned
    return table(['', 'A tenth of humanity killed by 2030, 2050, 2100', 'That is a year to 2050', 'After 2050', 'After against before', 'A weapon used by 2050', 'By 2100'], [...rows, ['The engine, all futures', '—', '—', '—', used ? fixed(used.made[1] / used.made[0], 2) : '…', ever ? percent(ever.by2050) : '—', ever ? percent(ever.by2100) : '—']])
  },
  'nuclear.after': () => fixed(afterwards, 2),
  'nuclear.used': () => later(tuned.used, ({ aim, made }) => `${fixed(made[0], 2)} times what the voices give up to 2050, where ${fixed(aim[0], 0)} is wanted, and ${fixed(made[1], 2)} after, where ${fixed(aim[1], 2)} is`),
  'nuclear.bearing': () => later(tuned.bearing, ([soon, late]) => `${fixed(soon, 1)} times what they carried in 2026 from 2031 to 2050, and ${fixed(late, 1)} times from 2075 on`),
  'nuclear.engine': () => later(checks, ({ nuclear }) => `with a chance of ${percent(nuclear.before, 2)} a year up to 2050 and ${percent(nuclear.after, 2)} after`),
  'weapons.regional': () => `${n(code('weapons', 2))} to ${n(code('weapons', 2) + code('weapons', 3))}`,
  'weapons.general': () => `${n(code('weapons', 4))} to ${n(code('weapons', 4) + code('weapons', 5))}`,
  'collapse.law': () => `\`${n(code('collapse'))} · (1 − exp(−d / ${n(code('collapse', 1))}))\``,
  'collapse.three': () => percent(1 - Math.exp(-lostOf(0.03))),
  'collapse.ten': () => percent(1 - Math.exp(-lostOf(0.1))),
  'collapse.life': () => fixed(code('collapse', 2) * Math.LN2, 0),
  'regained.ten': () => percent(1 - (1 - code('regained')) ** 10),

  // 8. Rule.
  'auc.coup': () => list(aucOf('a coup is tried')),
  'auc.coupWins': () => list(aucOf('a coup that is tried')),
  'coup.after': () => fixed(rates.democracy.afterCoup * code('coup'), 2),
  'coups.record': () => fixed(sum(span(2016, 2025).map(coupsIn)) / 10, 1),
  'coups.futures': () => later(checks, ({ coups }) => `The futures hold ${fixed(coups.first, 1)} a year from 2027 to 2036 and ${fixed(coups.last, 1)} from 2091 to 2100.`),
  'democracy.slump': () => fixed(Math.exp(rates.democracy.stir.slump), 2),
  'democracy.coup': () => fixed(Math.exp(rates.democracy.stir.coup), 2),
  'democracy.path': () => later(apart.democracy, ({ years, all }) => `From ${fixed(all[0][1], 2)} in ${years[0]} the average score of all countries goes to ${list(years.slice(1).map((year, k) => `${fixed(all[k + 1][1], 2)} (${fixed(all[k + 1][0], 2)} to ${fixed(all[k + 1][2], 2)}) in ${year}`))}.`),
  'formula.democracy': () => { const d = rates.democracy; return block([`change = wave of the world + ${n(code('pull'))} · (${fixed(d.base, 4)} ${signed(d.level, 4)} · score ${signed(d.income, 4)} · (ln income − 9)) + shock`]) },

  // 10. AI.
  /** What each panel says, in the fields of a reading. A field nobody asked it takes the middle of the readings, and shows a dash. */
  'table.panels': () => table(['', ...panels.map((entry) => entry.panel)], readingRows.map(([name, value, say, ...open]) => [name, ...panels.map((entry) => (open.some((asked) => asked !== undefined && entry.silent.includes(asked)) ? '–' : say(value(entry))))]).filter((row) => row.slice(1).some((cell) => cell !== '–'))),
  'count.panels': () => inWords(panels.length),
  'count.panels.nuclear': () => inWords(panels.filter((entry) => !entry.silent.includes('nuclear')).length),
  'count.panels.silent': () => inWords(panels.filter((entry) => entry.silent.includes('nuclear')).length),
  'voices.readings': () => later(middle.voices, (voices) => percent(voices.readings.futures / middle.futures)),
  'voices.panels': () => later(middle.voices, (voices) => percent(voices.panels.futures / middle.futures)),
  'panels.nuclearUse': () => list(panels.filter((entry) => !entry.silent.includes('nuclear')).map((entry) => share(entry.nuclearUse))),
  /** What futures hold by the voice they follow. */
  'table.voices': () => later(middle.voices, (voices) => {
    const { ever, lines } = middle, every: Omit<Voice, 'desk'> = { futures: middle.futures, growth: middle.growth, income: lines.income.at(-1)!, energy: lines.energy.at(-1)!, warming: lines.warming.at(-1)!, ever: { escape: ever.escape!.by2100, takeover: ever.takeover!.by2100, made: ever.made!.by2100, nuclear: ever.nuclear!.by2100, taiwan: ever.taiwan!.by2100 } }
    const sides = [every, voices.readings, voices.panels], row = (name: string, of: (voice: Omit<Voice, 'desk'>) => string): string[] => [name, ...sides.map(of)], ends = [heard.all, heard.readings, heard.panels], dead = (name: string, of: (held: Held) => number): string[] => [name, ...ends.map((held) => percent(of(held), 1))]
    return table(['', 'All', 'Follow a reading', 'Follow a panel'], [
      row('Futures', (voice) => fixed(voice.futures, 0)), dead('Over half of humanity dies within a year', (held) => held.ends), dead('Over 900 million killed by 2100', (held) => held.tenth), dead('Over 4 billion killed', (held) => held.half),
      row('Growth of income per person, % a year', (voice) => `${fixed(voice.growth[1], 2)} (${between(voice.growth, 2)})`), row('Income per person in 2100', (voice) => `${thousands(voice.income[1])} (${thousands(voice.income[0])} to ${thousands(voice.income[2])})`),
      row('Energy in 2100, against 2025', (voice) => `${fixed(voice.energy[1], 2)} (${between(voice.energy, 2)})`), row('Warming in 2100, °C', (voice) => `${fixed(voice.warming[1], 2)} (${between(voice.warming, 2)})`),
      row('AI escapes human control', (voice) => percent(voice.ever.escape, 1)), row('A country is taken over with AI', (voice) => percent(voice.ever.takeover)), row('A nuclear weapon is used', (voice) => percent(voice.ever.nuclear)), row('A made epidemic', (voice) => percent(voice.ever.made)), row('War over Taiwan', (voice) => percent(voice.ever.taiwan)),
    ])
  }),
  /** What the engine makes of the two panels that were asked for a catastrophe, and what the futures hold without the reading that quotes a wrong figure. */
  'voices.handed': () => handedSaid({ rows: handedOn({ each: heard.each, panels: panels }) }),
  'voices.wrong': () => list(readings.flatMap((reading, at) => ((reading as { wrong?: { text: string }[] }).wrong ?? []).map(({ text }) => `Reading ${at + 1} quotes a source wrongly. ${text} ${withoutReading({ held: heard, reading: at })}`))),
  'table.readings': () => table(['', `Middle of the ${inWords(readings.length)}`, 'Lowest', 'Highest'], readingRows.map(([name, value, say]) => { const all = readings.map(value); return [name, say(value(setup.judgement!)), say(Math.min(...all)), say(Math.max(...all))] })),
  'escape.law': () => `\`${share(code('escape', 4))} · u^(−1/${n(code('escape', 5))})\``,

  // 11. Growth, health, births, moves, carbon.
  'formula.growth': () => {
    const g = rates.growth, part = (value: number, digits = 2): string => signed(100 * value, digits, '%')
    return block([
      'the world’s growth',
      `+ a pull: ${part(g.gap)} to ${part(g.gapLately)} · gap, drawn once for each century, ${part(g.above - code('above', 0))} · gap above the frontier      gap = ln(income / frontier)`,
      `+ the way back: ${part(g.regain)} · ln(best income of the last ${n(code('memory'))} years / income)`,
      `${part(g.open)} · democracy ${part(g.lives)} for each 10 years more of life`,
      '− the average of these three lines over all countries, weighed by output',
      `${part(g.work)} for each 10 points more of working age than the world had in 2025`,
      '+ what the published source of the century adds, from 2032 on',
      `${part(g.conflict)} in a conflict, ${part(g.war)} in a war      × 10 million / people, ${n(code('heaviest'))} at most`,
      `+ the lead of the forecast to 2031 + the slow part of the country and of its area + a pace of its own, both less their average weighed by output + ${fixed(g.momentum, 2)} · last year’s surprise + this year’s surprise`,
      '+ AI + technology + prices − heat − disaster − coup − war between states − broken trade − energy still owed',
    ])
  },
  /** What the middle country is expected to grow by to 2031, beside the Fund and the years behind it. */
  'fund.middle': () => {
    const told = countries.flatMap((c) => (c.outlook == null ? [] : [100 * c.outlook])).sort((a, b) => a - b), said = told[Math.floor(told.length / 2)]
    const lately = (years: number): number => { const all = ids.map((iso3) => (100 / years) * Math.log(known({ iso3: iso3, name: 'gdp', year: 2025 })! / known({ iso3: iso3, name: 'gdp', year: 2025 - years })!)).sort((a, b) => a - b); return all[Math.floor(all.length / 2)] }
    return `The Fund gives the middle country ${fixed(said, 1)}% a year to 2031 and the engine ${fixed(fund.base + fund.slope * said, 1)}%. The middle country had ${fixed(lately(10), 1)}% over the last ten years and ${fixed(lately(20), 1)}% over the last twenty.`
  },
  /** What the forecasts of each year were worth for the world, with one line for all countries and with a line of their own for the largest economies. */
  'fund.alone': () => { const rows = Object.values(fund.world), under = (name: 'worth' | 'alone'): number => rows.filter((row) => row[name] < row.came).length, short = (name: 'worth' | 'alone'): string => fixed(sum(rows.map((row) => row.came - row[name])) / rows.length, 2); return `One line for every country stood below the world’s growth in ${under('alone')} of ${rows.length} years of forecasts, by ${short('alone')} points a year on average. With two it does in ${under('worth')}, by ${short('worth')}.` },
  /** How countries part and catch up, from every start in the past, beside what came. */
  'table.caught': () => table(['From', 'Growth for each step of e in income', 'came', 'Poorest quarter', 'came', 'Countries poorer', 'came'], Object.entries(apart.past).map(([from, { made, came }]) => {
    const cell = (name: keyof Told, digits: number): string => `${fixed(made[name][1], digits)} (${fixed(made[name][0], digits)} to ${fixed(made[name][2], digits)})`
    return [from, cell('slope', 2), fixed(came.slope, 2), cell('poorest', 1), fixed(came.poorest, 1), `${percent(made.poorer[1])} (${percent(made.poorer[0])} to ${percent(made.poorer[2])})`, percent(came.poorer)]
  })),
  /** The same from 2025, beside every window of the record of that length. */
  'table.apart': () => {
    const rows: { name: keyof Told; said: string; digits: number; share?: true }[] = [
      { name: 'poorer', said: 'Countries poorer than at the start', digits: 0, share: true }, { name: 'apart', said: 'Spread of the change of income (logarithm)', digits: 2 }, { name: 'slope', said: 'Growth for each step of e in income, points a year', digits: 2 },
      { name: 'poorest', said: 'Growth of the poorest quarter, % a year', digits: 1 }, { name: 'middle', said: 'Growth of the middle country, % a year', digits: 1 }, { name: 'gain', said: 'Its growth less the world’s, points a year', digits: 2 },
    ]
    const cell = ({ values: [low, mid, high], digits, share }: { values: Range; digits: number; share?: true }): string => { const w = (value: number): string => (share ? percent(value) : fixed(value, digits)); return `${w(mid)} (${w(low)} to ${w(high)})` }
    return table(['', ...Object.entries(apart.ahead).flatMap(([span, { windows }]) => [`Record, ${windows} windows of ${span} years`, `${span} years from 2025, no unusual AI`, 'All futures'])], rows.map(({ name, said, digits, share }) => [said, ...Object.values(apart.ahead).flatMap(({ record, calm, all }) => [record, calm, all].map((values) => cell({ values: values[name], digits: digits, share: share })))]))
  },
  'gain.sentence': () => { const [short, long] = [apart.ahead['25'], apart.ahead['45']]; return `On the record the middle country outgrew the world in ${short.ahead} of ${short.windows} windows of 25 years and ${long.ahead} of ${long.windows} of 45. Without China it did in ${short.aheadWithoutChina} and in ${long.aheadWithoutChina}, by up to ${fixed(long.gainWithoutChina[2], 2)} points a year over 45 years.` },
  'thrift.sentence': () => {
    const { all, calm, quickest, until, last, beyond, beyondCalm } = apart.thrift, whole = apart.pace.parts.findIndex(([from, to]) => to - from === 75)
    return `In the middle the world needs ${fixed(all[whole][1], 2)}% less energy a year for the same output, over the 75 years, and ${fixed(calm[whole][1], 2)}% less where AI adds nothing unusual. The world’s quickest 25 years on record, to ${until}, had ${fixed(quickest, 2)}%, the last ${fixed(last, 2)}%. To 2050 ${percent(beyond)} of futures are quicker than that, ${percent(beyondCalm)} of those without unusual AI.`
  },
  /** What of the saving happens inside countries, on the record and here. */
  'thrift.inside': () => { const { since, whole, inside } = read<{ record: EnergyRecord }>('energy').record.inside; return later(apart.thrift.inside, ({ all }) => { const long = apart.pace.parts.findIndex(([from, to]) => to - from === 75), world = apart.thrift.all[long][1]; return `Since ${since} the world saved ${fixed(whole, 2)}% a year, but countries ${fixed(inside, 2)}%: output moved to those that use more energy for it, China first. Here countries save ${fixed(all[1], 2)}% a year in the middle, and output moves the other way, which brings the world to ${fixed(world, 2)}%.` }) },
  /** The energy of 2100 with the pace of saving held at the record's quickest. */
  'healing.record': () => `${leftBehind('record', 10)}% on the record, then ${leftBehind('record', 20)}% after twenty years and ${leftBehind('record', 30)}% after thirty`,
  'healing.futures': () => `${leftBehind('futures', 10)}%, ${leftBehind('futures', 20)}% and ${leftBehind('futures', 30)}%`,
  'healing.half': () => `${percentOf(healing.far.futures[0])} of countries in ${healing.far.years} years where societies adapt, and ${percentOf(healing.far.record[0])} on record`,
  'healing.fifth': () => percentOf(healing.far.futures[1]),
  'healing.past': () => { const [most] = [...healing.half.starts].sort((a, b) => b.made[1] - b.came - (a.made[1] - a.came)); return `From ${most.from} the middle run has ${inWords(most.made[1])} countries lose half, and ${inWords(most.came)} did.` },
  'thrift.held': () => later(apart.held, ({ pace, own, slower }) => `Where every country saves less, so that the world keeps to the pace of its quickest 25 years, ${fixed(pace, 2)}% a year, the middle future uses ${fixed(slower.energy[1], 2)} times the energy of 2025 in 2100, not ${fixed(own.energy[1], 2)}. It gives off ${fixed(slower.carbon[1], 1)} billion tonnes of carbon dioxide that year, land included, not ${fixed(own.carbon[1], 1)}, and is ${fixed(slower.warming[1], 2)} °C warmer than before industry, not ${fixed(own.warming[1], 2)}.`),
  /** The rule of each past start given the incomes that came after it: the test of the pace of saving alone. */
  'thrift.fed': () => later(read<{ record: EnergyRecord }>('energy').record.fed, (all) => { const made = all.map((entry) => mean2(entry.made)), short = all.map((entry, k) => entry.came - made[k]); const fewer = short.filter((value) => value > 0).length; return `Given the incomes that came, the rule saves less energy than the world did from ${fewer === all.length ? 'all' : `${inWords(fewer)} of`} ${inWords(all.length)} past starts: ${fixed(mean2(made), 2)}% a year on average, where ${fixed(mean2(all.map((entry) => entry.came)), 2)}% came.` }),
  /** What the countries that were rich at the start of 25 years did, taken together. */
  'thrift.rich': () => {
    const { rich } = read<{ record: EnergyRecord }>('energy').record, [slow, quick] = [Math.min, Math.max].map((end) => end(...rich.map((entry) => entry.fall))), [low, high] = [Math.min, Math.max].map((end) => end(...rich.map((entry) => entry.growth))), later_ = apart.pace.parts.findIndex(([from, to]) => from === 2050 && to === 2100)
    return `Countries of over $25,000 a person at the start of 25 years, taken together, cut it by ${fixed(slow, 2)}% to ${fixed(quick, 2)}% a year in the ${n(rich.length)} spans since ${rich[0].from}, while their income grew by ${fixed(low, 1)}% to ${fixed(high, 1)}%. From 2050 the whole world has such an income. Where AI adds nothing unusual it then grows by ${fixed(apart.pace.calm[later_][1], 1)}% a year and cuts it by ${fixed(apart.thrift.calm[later_][1], 2)}%, as they did.`
  },
  /** How much of the distance to the middle scenario goes when the engine's energy is counted as if all power still came from fuel. */
  'energy.counted': () => { const own = line({ of: 'energy', year: 2100 })[1], fuel = middle.energies?.counted?.[1] ?? apart.thrift.asked[1], other = others['energy-ssp2'].value; return `That closes ${percent(Math.log(fuel / own) / Math.log(other / own))} of the distance to SSP2. The rest is the pace of saving.` },
  /** The fastest country of each quarter of the century, beside the record. */
  'fastest.sentence': () => {
    const { calm, all, record, windows, parts } = apart.fastest, told = (of: Range[]): string => list(of.map((range, k) => `${fixed(range[1], 1)}% a year from ${parts[k].join(' to ')}`))
    return `On the record the fastest country of over a million people grew by ${fixed(record[0], 1)}% to ${fixed(record[2], 1)}% a year over 25 years, ${fixed(record[1], 1)}% in the middle of ${n(windows)} spans since 1960. Where AI adds nothing unusual the fastest of a future grows by ${told(calm)}, in the middle; where AI may take any path the most is ${fixed(Math.max(...all.map((range) => range[1])), 1)}%.`
  },
  /** The quickest that a country already rich has grown for 25 years, and how often the fastest of a future is one. */
  'fastest.rich': () => {
    const quickest = Math.max(...span(1960, 2000).flatMap((year) => ids.flatMap((iso3) => { const at = (name: string, when: number): number => known({ iso3: iso3, name: name, year: when }) ?? 0; return at('gdp', year) > 25_000 && at('pop', year) >= 1e6 && at('gdp', year + 25) > 0 ? [4 * Math.log(at('gdp', year + 25) / at('gdp', year))] : [] })))
    return `No country has yet grown by more than ${fixed(quickest, 1)}% a year over 25 years from above $25,000. In the futures without unusual AI the fastest country starts from above it in ${list(apart.fastest.rich.map((share, k) => `${percent(share)} of cases from ${apart.fastest.parts[k].join(' to ')}`))}, because the whole world grows richer: its average person has ${thousands(line({ of: 'income', year: 2050 })[1])} in 2050 in the middle future.`
  },
  /** What the ageing of the world takes from its growth, and what fewer or more births do. */
  'ageing.sentence': () => {
    const { futures: count, cost, fewer, more } = apart.ageing, told = ({ people, work, income }: typeof fewer): string => `${fixed(people, 1)} billion people, ${fixed(100 * work, 1)}% of them at the ages of work, and ${percent(Math.abs(income - 1), 1)} ${income > 1 ? 'more' : 'less'} income a person`
    return `This moves growth by ${list(cost.map((value, k) => `${withSign(value, 2)} points a year from ${apart.fastest.parts[k].join(' to ')}`))}, in the middle of ${n(count)} futures. The same futures with fewer births end with ${told(fewer)}, those with more births with ${told(more)}.`
  },
  /** What people who arrive change where they come to, as read from two studies. */
  'table.hosts': () => {
    const said = ([low, middle, high]: readonly number[]): string => `${withSign(middle, 2)} (${withSign(low, 2)} to ${withSign(high, 2)})`, killed = ([low, middle, high]: readonly number[]): string => `+${fixed(middle, 1)} (${fixed(low, 0)} to +${fixed(high, 1)})`
    return table(['For each 1% of the people who arrive', 'Output a person after 5 years, %', 'After 20 years, %', 'Homicides, %'], ([['war', 'Fled a war'], ['poor', 'From a poor country at peace'], ['rich', 'From a rich country']] as const).map(([group, name]) => [name, said(hosts.output[group].soon), said(hosts.output[group].late), group === 'rich' ? '0' : killed(hosts.homicides[group])]))
  },
  'hosts.violence': () => { const all = Object.values(hosts.violence), ends = (group: 'war' | 'poor' | 'rich'): string => { const values = all.map((host) => host[group]).sort((a, b) => a - b); return `${fixed(values[0], 1)} to ${fixed(values[values.length - 1], 1)}` }; return `${ends('war')} times as often as residents for people from countries at war, ${ends('poor')} times for people from poor countries at peace and ${ends('rich')} times for people from rich ones` },
  'hosts.killings': () => fixed(1 + hosts.homicides.war[2], 1),
  'hosts.across': () => { const { all, before } = hosts.across, told = ({ slope, low, high }: typeof all): string => `${withSign(slope, 1)}% (${withSign(low, 1)}% to ${withSign(high, 1)}%)`; return `for each 1% who arrived since 1995, homicides moved by ${told(all)} across ${n(all.hosts)} rich countries, and by ${told(before)} across the ${n(before.hosts)} that were rich then` },
  'hosts.finances': () => withSign(hosts.finances, 2),
  'hosts.twin': () => { const { share, after, income, ages, safe } = apart.arrivals.twin; return `A Germany that takes in ${percent(share)} of its people from Syria in one year has ${fixed(-income[0], 1)}% less income a person than its twin after ${inWords(after[0])} years and ${fixed(-income[1], 1)}% less after ${after[1]}, and ${fixed(-safe[0], 1)} and ${fixed(-safe[1], 1)} fewer people in 100 feel safe. Their ages alone, which the engine counts by itself, add ${fixed(ages[0], 1)}% and ${fixed(ages[1], 1)}%.` },
  'hosts.check': () => {
    const told = (name: string, { from, came, rule, changed, others }: (typeof hosts.check)[string]): string => `${name} took in ${fixed(came, 1)}% of its people from such countries from ${from} to 2024. The rule adds ${n(rule[1])}% to its homicides (${n(rule[0])} to ${n(rule[2])}). They ${changed < 0 ? 'fell' : 'rose'} by ${n(Math.abs(changed))}%, and in the middle rich country they ${others < 0 ? 'fell' : 'rose'} by ${n(Math.abs(others))}%.`
    return `${told('Sweden', hosts.check.SWE)} ${told('Germany', hosts.check.DEU)}`
  },
  'table.arrivals': () => {
    const { places, world } = apart.arrivals, said = ([low, middle, high]: readonly number[]): string => `${withSign(middle, 1)} (${withSign(low, 1)} to ${withSign(high, 1)})`, came = ([low, middle, high]: readonly number[]): string => `${fixed(middle, 1)} (${fixed(low, 1)} to ${fixed(high, 1)})`
    return table(['To 2050', 'People who arrive, % of the people', 'What they take off output a person, before their ages, %', 'Income a person against no effect, %', 'People who feel safe, in 100'], [...Object.entries(places).map(([iso3, row]) => [countries.find((c) => c.iso3 === iso3)!.name, came(row.came), said(row.whole), said(row.income), said(row.safe)]), ['World', '–', '–', said(world), '–']])
  },
  'arrivals.futures': () => n(apart.arrivals.futures),
  'thrift.past': () => { const [came, seen] = [apart.thrift.past.map((entry) => entry.came), apart.thrift.past.map((entry) => entry.known)]; return `the world then saved ${fixed(Math.min(...came), 2)}% to ${fixed(Math.max(...came), 2)}% a year where the quickest pace known was ${fixed(Math.min(...seen), 2)}% to ${fixed(Math.max(...seen), 2)}%` },
  /** The furthest falls and rises of 2026, output per person, and the countries without an estimate from the Fund. */
  'first.extremes': () => {
    const rows = countries.flatMap((c) => (c.first == null || c.outlook == null ? [] : [{ name: c.name, grew: Math.exp(c.first) - 1 }])).sort((a, b) => a.grew - b.grew), say = ({ name, grew }: { name: string; grew: number }): string => `${withSign(100 * grew, 0)}% in ${name}`
    return `output per person is ${list(rows.slice(0, 3).map(say))}, and ${list(rows.slice(-2).reverse().map(say))}`
  },
  'first.others': () => {
    const typed = JSON.parse(readFileSync('src/data/century/known-2026.json', 'utf8')) as { growth: Record<string, { output: number; source: { publisher: string; url: string } }> }, named = (iso3: string): string => countries.find((c) => c.iso3 === iso3)!.name
    const alone = countries.filter((c) => c.outlook == null && c.first != null && !(c.iso3 in typed.growth)).map((c) => c.name)
    return `Of these, ${list(alone)} has the Fund’s figure for 2026, and ${list(Object.entries(typed.growth).map(([iso3, { output, source }]) => `${named(iso3)} that of its government (${withSign(output, 0)}%, [${source.publisher}](${source.url}))`))}. The others grow by the rule from the start.`
  },
  /** Where peace is taken to be in the Fund's forecast, by the engine's own test. */
  'peace.where': () => list(countries.filter((c) => { const dead = ((setup.seen!.inside[c.iso3]?.worst ?? 0) * 12) / 11, past = c.lately ?? [c.change ?? 0.02]; return dead >= 1000 && c.outlook != null && c.outlook > code('peace', 0) + sum(past) / past.length }).map((c) => c.name)),
  /** The coups tried in 2026. */
  tried: () => list((JSON.parse(readFileSync('src/data/century/known-2026.json', 'utf8')) as { coups: { iso3: string; date: string; won: boolean; source: { publisher: string; url: string } }[] }).coups.map(({ iso3, date, won, source }) => `the one that ${won ? 'won' : 'failed'} in ${countries.find((c) => c.iso3 === iso3)!.name} on ${new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })} ([${source.publisher}](${source.url}))`)),
  /** What happened in the last three years of the start and still weighs. */
  recent: () => {
    const fell = countries.filter((c) => (c.lately ?? []).some((grew) => grew < -code('links', 5))), coups = countries.filter((c) => -6 * Math.log(Math.max(1e-6, c.coupLately)) < 2.5)
    return `conflicts begun in ${list(countries.filter((c) => c.began !== undefined).map((c) => c.name))}, coups tried in ${list(coups.map((c) => c.name))}, and output that fell by over ${percent(code('links', 5))} in ${list(fell.map((c) => c.name))}, all from 2023 to 2025`
  },
  'outlook.missing': () => { const none = countries.filter((c) => c.outlook == null).map((c) => c.name).sort(); return `${capital(inWords(none.length))} countries have no such forecast: ${list(none)}.` },
  /** How far countries part to 2025 on the record, for the third whose growth had been steadiest before each start and for the wildest third. */
  'steady.thirds': () => {
    const sets = read<Record<string, Rates>>('rates'), froms = ['1980', '1985', '1990', '1995', '2000']
    const thirds = froms.map((from) => {
      const rows = Object.entries(sets[from].growth.spread).flatMap(([iso3, luck]) => { const [then, now] = [Number(from), 2025].map((year) => (history.countries[iso3] ? known({ iso3: iso3, name: 'gdp', year: year }) : null)); return then && now ? [{ luck: luck, pace: (100 * Math.log(now / then)) / (2025 - Number(from)) }] : [] }).sort((a, b) => a.luck - b.luck), size = Math.floor(rows.length / 3)
      return [rows.slice(0, size), rows.slice(-size)].map((part) => spreadOf(part.map(({ pace }) => pace)))
    }), ends = (at: number): string => { const values = thirds.map((pair) => pair[at]); return `${fixed(Math.min(...values), 1)} to ${fixed(Math.max(...values), 1)}` }
    return `On the record to 2025, from ${inWords(froms.length)} past starts, the third of countries with the steadiest growth lay ${ends(0)} points a year apart, the wildest third ${ends(1)}.`
  },
  'steady.together': () => { const { yearly, decades } = jumpsOf(); return fixed(together(yearly, decades), 2) },
  'poorest.record': () => { const low = poorest(); return `$${n(Math.round(low.gdp))} a person (${low.name} in ${low.year})` },
  'areas.record': () => fixed(100 * betweenAreas({ values: ids.map((iso3) => Math.log(known({ iso3: iso3, name: 'gdp', year: 2025 })! / known({ iso3: iso3, name: 'gdp', year: 1960 })!) / 65), areas: ids.map((iso3) => rates.areas[countries.find((country) => country.iso3 === iso3)!.region]) }), 2),
  'regain.starts': () => { const sets = read<Record<string, { growth: { regain: number } }>>('rates'); return list(['1990', '2000', '2025'].map((year) => `${fixed(100 * sets[year].growth.regain, 1)} from ${year}`)) },
  'regain.first': () => fixed(100 * read<Record<string, { growth: { regain: number } }>>('rates')['1980'].growth.regain, 1),
  'regain.half': () => fixed(100 * rates.growth.regain * Math.LN2, 1),
  'deep.record': () => {
    const change = ids.map((iso3) => known({ iso3: iso3, name: 'gdp', year: 2025 })! / known({ iso3: iso3, name: 'gdp', year: 1960 })!)
    return deepFalls.map((left) => percent(change.filter((value) => value < left).length / change.length, 1)).join(', ')
  },
  'deep.futures': () => later(checks?.deep, ({ ruined }) => `the futures without unusual AI hold ${dated.checks!.deep!.left!.map((value) => percent(value, 1)).join(', ')}, and ${percent(ruined, 1)} of all futures take a country from over $8,000 a person to under $1,000`),
  'deep.ruined': () => later(checks?.deep, ({ ruined }) => percent(ruined, 1)),
  'oil.largest': () => {
    const fuels = setup.goods.goods.filter((good) => good.id === 'oil' || good.id === 'gas'), sold = countries.map((c) => ({ name: c.name, share: (1e6 * sum(fuels.map((good) => Math.max(0, -(good.net[c.iso3] ?? 0))))) / (1000 * sum(c.ages) * c.gdp * setup.goods.dollars[c.iso3]) }))
    const { name, share: most } = sold.reduce((top, entry) => (entry.share > top.share ? entry : top))
    return `${percent(most)}, in ${name}`
  },
  'gulf.home': () => { const rates = Object.values(setup.home); return `${percent(Math.min(...rates))} to ${percent(Math.max(...rates))}` },
  'gulf.origins': () => n(new Set(Object.values(setup.workers).flatMap((origins) => Object.keys(origins))).size),
  'apart.record': () => fixed(spreadOf(ids.map((iso3) => Math.log(known({ iso3: iso3, name: 'gdp', year: 2025 })! / known({ iso3: iso3, name: 'gdp', year: 1960 })!))), 2),
  'Median.held': () => capital(inWords(new Set(filled.filter((entry) => entry.what === 'median').flatMap((entry) => entry.places)).size)),
  'child.pace': () => percent(-(rates.health.child.base + tuned.lean.child), 1),
  'child.typical': () => percent(-setup.edges.typical, 1),
  'child.lately': () => percent(-(rates.health.child.baseLately + tuned.lean.child), 1),
  'disasters.quakes': () => n(Object.keys(setup.disasters.kinds.earthquake.places).length),
  'disasters.tails': () => { const { earthquake, flood, storm } = setup.disasters.kinds; return `${fixed(earthquake.tail.shape, 2)} for earthquakes, ${fixed(flood.tail.shape, 2)} for floods and ${fixed(storm.tail.shape, 2)} for storms`; },
  'disasters.most': () => list((['earthquake', 'flood', 'storm'] as const).map((kind) => n(setup.disasters.kinds[kind].tail.most))),
  'disasters.worst': () => percent(setup.disasters.worst, 1),
  'disasters.unseen': () => { const { steps, unseen } = natureCheck, at = (dead: number): number => steps.indexOf(dead), each = (dead: number): string => `${fixed(unseen.rule[at(dead)], 0)} disasters of ${n(dead)} dead or more, where ${n(unseen.came[at(dead)])} came and the sizes on the list alone expect ${fixed(unseen.list[at(dead)], 0)}`; return `From the seven past starts, on the years after each, the law expects ${each(10_000)}, and ${each(100_000).replace(' disasters', '')}.`; },
  'disasters.income': () => `${fixed(natureCheck.income[0], 2)} with a standard error of ${fixed(natureCheck.income[1], 2)}`,
  'table.disasters': () => { const { steps, kinds, years } = natureCheck, cells = (dead: number, kind: string): string[] => { const at = steps.indexOf(dead), { rule, since, before } = kinds[kind]; return [fixed(rule[at], 1), fixed((100 * since[at]) / years, 1), fixed((100 * before[at]) / 65, 1)]; }; return table(['In a century, on the countries of 1965 to 2024', '10,000 dead or more: the rule', 'As from 1965 to 2024', 'As from 1900 to 1964', '100,000 dead or more: the rule', 'As from 1965 to 2024', 'As from 1900 to 1964'], [['Earthquakes', 'earthquake'], ['Floods', 'flood'], ['Storms', 'storm']].map(([name, kind]) => [name, ...cells(10_000, kind), ...cells(100_000, kind)])); },
  'disasters.storms': () => n(Object.keys(setup.disasters.kinds.storm.places).length),
  'tie.examples': () => `${tiedChild(60)}, ${tiedChild(70)} and ${tiedChild(80)}`,
  'few.sentence': () => later(checks, ({ few }) => `In the middle future ${few.one[1]} countries end the century under 1 per 1,000, and ${few.half[1]} under 0.5. The United Nations expects ${others['child-under-1'].value} and ${others['child-under-half'].value}.`),
  'child.duel': () => { const all = starts.map((score) => ({ from: score.from, ...childMiss(score) })); return `Its typical miss is ${list(all.map((entry) => `${fixed(entry.engine, 2)} against ${fixed(entry.pace, 2)} from ${entry.from}`))}.` },
  'life.at70': () => fixed(rates.health.life.base - 10 * rates.health.life.below, 2),
  'fade.year': () => percent(1 - Math.exp(rates.health.life.fade), 0),
  'formula.births': () => { const { settle } = rates.health.births; return block([`${fixed(settle.middle, 2)} + ${fixed(settle.century, 2)} z(century) + ${fixed(settle.country, 2)} z(country) + ${n(code('settle'))} · (today’s births, ${n(code('settle', 1))} at most, − ${n(code('settle', 2))})      held between ${n(code('settle', 3))} and ${n(code('settle', 4))}`]) },
  /** The simple rule that came closest on the years before each start, its typical miss, and that of the next. */
  /** The rule in use at the last start, and the next best, on the spans before it. */
  'simple.best': () => {
    const { life, births } = rates.simple, next = ({ rule, miss }: typeof life): string => fixed(Math.min(...simpleNames.filter((name) => name !== rule).map((name) => miss[name])), 2)
    return `Known at the start of 2025 its typical miss is ${fixed(life.miss[life.rule], 2)} years of life and ${fixed(births.miss[births.rule], 2)} births, that of the next best rule ${next(life)} and ${next(births)}.`
  },
  /** On which single spans another rule than the one in use came closest. */
  'simple.spans': () => {
    const sets = read<Record<string, Rates>>('rates'), every = Object.keys(sets).flatMap((from) => (['life', 'births'] as const).flatMap((id) => Object.entries(sets[from].simple[id].spans).map(([span, miss]) => ({ id: id, from: from, span: span, rule: sets[from].simple[id].rule, best: simpleNames.reduce((best, name) => (miss[name] < miss[best] ? name : best)) }))))
    const other = every.filter((entry) => entry.best !== entry.rule)
    return `Taken apart, the spans agree in ${every.length - other.length} of ${every.length} cases${other.length === 0 ? '' : `. The others: ${list(other.map((entry) => `${entry.id === 'life' ? 'life expectancy' : 'births'} over ${entry.span} years, known in ${entry.from} (${ruleSaid[entry.best]})`))}`}.`
  },
  'simple.life': () => { const { base, slope, weight } = rates.simple.life, own = (level: number): number => rates.health.life.base + rates.health.life.below * Math.min(0, level - 80); return list([70, 80, 85].map((level) => `${fixed(own(level) + weight * (base + slope * level - own(level)), 2)} at ${level}`)) },
  'simple.lines': () => { const { life, births } = rates.simple; return `${fixed(life.base, 2)} − ${fixed(-life.slope, 4)} · life expectancy, and ${fixed(births.base, 3)} − ${fixed(-births.slope, 4)} · births` },
  'simple.rest': () => { const { life, births } = rates.simple; return `${fixed(-life.base / life.slope, 0)} years and ${fixed(-births.base / births.slope, 1)} births` },
  'table.births': () => {
    const record = (values: number[]): string[] => [0.1, 0.5, 0.9, 0.99].map((part) => fixed(at(values, part), 2)), engine = (values: number[] | undefined): string[] => (values ?? []).map((value) => fixed(value, 2))
    return later(checks, ({ births }) => table(['Births at the start', '', 'One in ten below', 'Middle', 'One in ten above', 'One in a hundred above'], [
      ['More than 4', 'Record, starts since 1985', ...record(birthsLater({ over: 4, upTo: 99, from: 1985 }))], ['', 'Engine, from 2025', ...engine(births.many)],
      ['2.5 to 4', 'Record, starts since 1960', ...record(birthsLater({ over: 2.5, upTo: 4, from: 1960 }))], ['', 'Engine, from 2025', ...engine(births.some)],
    ]))
  },
  'air.examples': () => `${cleaned(3000)}, ${cleaned(8100)} and ${cleaned(22000)}`,
  'formula.clean': () => block([`− ${fixed(100 * code('clean'), 1)}% a year · pace · 1 / (1 + exp(−(year − middle year) / ${n(code('clean', 1))}))`]),
  /** What 1% of growth asks for in energy, and what is saved in a year without growth, at four incomes. */
  'energy.answers': () => { const at = (dollars: number): string => { const income = Math.log(dollars) - 9; return `${fixed(100 * (energyGrowth({ income: income, growth: 0.01, levels: 1, rule: setup.energy.income }) - energyGrowth({ income: income, growth: 0, levels: 1, rule: setup.energy.income })), 2)}%` }; return `${at(2000)} more energy at $2,000 a person, ${at(8100)} at $8,100, ${at(25000)} at $25,000 and ${at(76930)} at the $77,000 of the United States` },
  'energy.trends': () => { const at = (dollars: number): string => percent(-energyGrowth({ income: Math.log(dollars) - 9, growth: 0, levels: 1, rule: setup.energy.income }), 2); return `${at(8100)} a year at $8,100, by ${at(25000)} at $25,000 and by ${at(76930)} at $77,000` },
  'energy.rise': () => { const { less, alike } = setup.energy.income; return `${percent(less[4], 1)} to ${percent(alike[2], 1)}` },
  'energy.line': () => { const [level, slope, fall] = setup.energy.income.line; return `${n(Math.round(Math.exp(level)))} kilowatt-hours a person at $8,100 in 2025, going with income to the power ${fixed(slope, 2)} and falling by ${percent(fall, 1)} a year` },
  'energy.alike': () => `${fixed(100 * (energyGrowth({ income: 0, growth: 0.01, levels: 0, rule: setup.energy.income }) - energyGrowth({ income: 0, growth: 0, levels: 0, rule: setup.energy.income })), 2)}%, and use falls by ${percent(-energyGrowth({ income: 0, growth: 0, levels: 0, rule: setup.energy.income }), 2)} a year`,
  /** Where births settle by start, and what the world's middle country grew by. */
  'settle.starts': () => { const sets = read<Record<string, Rates>>('rates'); return list(['1980', '1990', '2000', '2025'].map((year) => `${fixed(sets[year].health.births.settle.middle, 2)} from ${year}`)) },
  'settle.century': () => fixed(rates.health.births.settle.century, 2),
  'settle.country': () => fixed(rates.health.births.settle.country, 2),
  'settle.middle': () => fixed(rates.health.births.settle.middle, 2),
  'mean.starts': () => { const sets = read<Record<string, Rates>>('rates'); return list(['1980', '1990', '2000'].map((year) => `${percent(sets[year].growth.world.recent, 2)} and ${percent(sets[year].growth.world.usual, 2)} from ${year}`)) },
  'carbon.rule': () => { const { base, level, growth } = rates.health.carbon; return `${signed(100 * (base + tuned.lean.carbon), 2, '%')} a year ${signed(100 * level, 2, '%')} · ln(tonnes a person) ${signed(growth, 2)} · growth of income` },
  'shared.life': () => fixed(rates.health.life.slow.shared ?? 0, 2),
  'shared.rest': () => { const { child, births, carbon } = rates.health, points = (value: number | undefined): string => fixed(100 * (value ?? 0), 1); return `${points(child.slow.shared)} points a year for child deaths, ${points(births.slow.shared)} for births and ${points(carbon.slow.shared)} for carbon` },
  'table.long': () => { const long = read<{ tried: { back: number; ahead: number; cases: number; recent: number; usual: number; half: number }[] }>('long-run'); return table(['Years seen', 'Years ahead', 'Cases', 'The pace just seen', 'The average since 1870', 'Half and half'], long.tried.map((entry) => [n(entry.back), n(entry.ahead), n(entry.cases), fixed(entry.recent, 2), fixed(entry.usual, 2), fixed(entry.half, 2)])) },
  'edge.example': () => { const said = (year: number): string => { const edge = healthiest({ gdp: 2000, year: year, edges: setup.edges }); return `${fixed(edge.life, 0)} years and ${fixed(Math.exp(edge.child), edge.child > Math.log(10) ? 0 : 1)} child deaths per 1,000` }; return `At $2,000 a person it stands at ${said(2023)} in 2023, and at ${said(2100)} in 2100.` },
  /** The account of energy.ts, every quantity against 2025. */
  'formula.energy': () => {
    const { power } = setup.energy, part = (value: number): string => fixed(value, 3)
    return block([
      'demand        the sum of what the countries ask for',
      `power         demand · wired / ${fixed(power.wired, 2)}      wired: the share of demand that power stations meet, ${percent(power.wired)} in 2025`,
      `fuels         demand · (1 − wired) / ${fixed(1 - power.wired, 2)}      oil goes with them`,
      'burned        power · fossil share of power / its share of 2025',
      `energy        ${part(power.fuels)} · fuels + ${part(power.burned)} · burned + ${part(power.steady)} + ${part(power.added)} · (power · clean share − clean share of 2025)`,
      `carbon        ${fixed(1 - power.plants, 2)} · fuels + ${fixed(power.plants, 2)} · burned · (1 − ${n(code('supply'))} · part of the way to all clean)`,
    ])
  },
  'files.growth.most': () => (100 * Math.max(...growthLeans())).toFixed(2),
  'files.growth.least': () => (100 * -Math.min(...growthLeans())).toFixed(2),
  /** The engine on the question of a published forecast (scripts/century/published.ts). */
  'table.published': () => {
    const [least, most] = [20, 1], cells = ({ auc, sure, likely }: Marks): string[] => [fixed(auc, 3), ...[sure, likely].map((entry) => `${percent(entry.hits)} · ${percent(entry.alarms, most)}`)]
    return table(['Who', 'Years', 'Order (AUC)', 'Chance over 50%: caught · false alarms', 'Chance over 30%: caught · false alarms'], book.tests.flatMap((test) => [
      [`Hegre and others`, test.published.years.join('–'), ...cells(test.published)],
      [`The engine, from ${test.from}`, test.years.join('–'), ...cells(test.engine)],
      [`Who fought in ${test.from}, then years of conflict in the last ${least}`, test.years.join('–'), fixed(test.past, 3), `${percent(test.stays.hits)} · ${percent(test.stays.alarms, most)}`, 'the same'],
    ]))
  },
  'published.top': () => `Of the ${book.top.of} countries each put first for ${book.top.year}, a conflict went on in ${book.top.engine} for the engine, in ${book.top.past} for the past alone, and in ${book.top.published} for theirs. They count ${book.top.publishedFought} countries in conflict that year, this record ${book.top.fought}.`,
  'goals.net': () => later(middle.goals?.zero, (zero) => percent(zero)),
  'clean.most': () => percent(1 / (1 + Math.exp(-code('cleanMost', 3)))),
  'lean.moved': () => { const over = (from: number, to: number): string => withSign(sum(span(from, to).map(broughtIn)) / (to - from + 1), 2); return `${over(2032, 2040)} points a year from 2032 to 2040, ${over(2041, 2050)} from 2041 to 2050, ${over(2051, 2060)} and ${over(2061, 2070)} in the next two decades and ${over(2071, 2100)} from 2071 on, on average over the sources` },
  /** What each source has, what it takes to bring the engine there, and what the futures that hold it then come to. */
  'table.outlooks': () => table(['Source', 'Its growth to 2050, % a year', 'and after', 'Added to 2050, points a year', 'and after', 'The engine’s middle where AI does not explode', 'Income in 2100: engine', 'as published'], growthSources.map(({ id, who, aim, whole }) => {
    const outlook = outlooks.find((entry) => entry.id === id), made = dated.outlooks?.find((entry) => entry.id === id), over = (from: number, to: number): string => (outlook === undefined ? '' : withSign((100 * sum(span(from, to).map((year) => broughtBy({ outlook: outlook, year: year })))) / (to - from + 1), 2))
    return [`${who.charAt(0).toUpperCase()}${who.slice(1)}`, fixed(aim[0], 2), fixed(aim[1], 2), over(2026, 2050), over(2051, 2100), made?.growth === undefined ? '' : `${fixed(made.growth[1], 2)} (${between(made.growth, 1)})`, made === undefined ? '' : `${thousands(made.income[1])} (${thousands(made.income[0])}–${thousands(made.income[2])})`, thousands(today.income * Math.exp((75 * whole) / 100))]
  })),
  /** The average where the two that rest on one method and the two scenarios without chances count once each. */
  'sources.paired': () => { const of = (id: string): number => growthSources.find((source) => source.id === id)!.whole; return fixed(mean2([of('growth-experts'), mean2([of('growth-pooled'), of('growth-scenarios')]), mean2([of('growth-ssp2'), of('growth-oecd')])]), 2) },
  'sources.first': () => fixed(weighed(({ aim }) => aim[0]), 2),
  'sources.second': () => fixed(weighed(({ aim }) => aim[1]), 2),
  'sources.whole': () => fixed(weighed(({ whole }) => whole), 2),
  'near.sentence': () => `Eight in ten of those forecasts missed by ${fixed(-fund.missed[0], 1)} points a year too much to ${fixed(fund.missed[1], 1)} too little, a width of ${fixed(fund.missed[1] - fund.missed[0], 1)}. Eight in ten futures of a country lie within ${fixed(apart.pace.near, 1)}.`,
  'lean.effect': () => later(dated.bare?.tame && dated.tame && { alone: dated.bare.tame, set: dated.tame }, ({ alone, set }) => `Without that the middle income of 2100 where AI does not explode would be ${thousands(alone.income[1])}, not ${thousands(set.income[1])}.`),
  /** The world's energy and carbon from every past start, whose account uses the shares and trends of the years before it. */
  'table.energies': () => table(['From', 'Energy, EJ', 'Oil, EJ', 'Clean share of power', 'Carbon, billion tonnes', 'Warming, °C'], [
    ...every.map((score) => [String(score.from), ...energies.map(({ id, digits, unit }) => { const total = totalOf({ score: score, id: id })!, said = `${fixed(total.middle, digits)}${unit} (${fixed(total.low, digits)}–${fixed(total.high, digits)})`; return caught({ total: total }) ? said : `**${said}**` })]),
    ['What came', ...energies.map(({ id, digits, unit }) => `${fixed(totalOf({ score: every[0], id: id })!.truth, digits)}${unit}`)],
  ]),
  'clean.range': () => { const [low, middle, high] = line({ of: 'clean', year: 2050 }); return `In 2050 the clean share is ${fixed(middle, 0)}% in the middle future, and ${fixed(low, 0)} to ${fixed(high, 0)}% in eight of ten.` },
  'zero.sentence': () => later(middle.goals?.zero, (zero) => `In these futures ${percent(zero, 1)} do.`) ?? '',
  'floor.futures': () => later(checks, ({ floor }) => `This floor binds in ${percent(floor.futures)} of futures, and in ${percent(floor.years, 1)} of all years.`),
  'famine.law': () => { const { base, weights } = rates.famine; return block([`${fixed(base, 2)} ${signed(weights.war, 2)} in a war ${signed(weights.income, 2)} · (ln income − 9) ${signed(weights.open, 2)} · (democracy − 0.4) ${signed(weights.people, 2)} · (ln people − 16)`]) },
  'formula.ways': () => fitted({ scores: every }),
  'formula.versions': () => versions({ scores: every }),
  /** The two ways to fit the formula beside the engine. */
  'formula.yearly': () => faced2000('yearly'),
  'formula.whole': () => faced2000('whole'),
  'formula.came': () => String(replay.starts['2000'].conflict.happened),
  'table.formula': () => {
    const ways = ['yearly', 'whole'] as const, cells = (entry: { expected: number; top: number; brier: number } | undefined): string[] => (entry === undefined ? ['–', '–', '–'] : [fixed(entry.expected, 0), n(entry.top), fixed(entry.brier, 3)])
    const say = { leads: 'yes', unsure: 'no', loses: 'behind' }
    return table(['From', 'Conflict came in', ...ways.flatMap((way) => [`Formula, ${formNames[way]}: expected`, 'named', 'Brier']), 'Engine: expected', 'named', 'Brier', 'Ahead of the better beyond luck'], every.map(({ from, conflict }) => [
      String(from), n(conflict.happened), ...ways.flatMap((way) => cells(conflict.faced.find((entry) => entry.id === way))), ...cells({ expected: conflict.expected, top: conflict.top.engine, brier: conflict.brier.engine }), say[standing({ lead: conflict.lead.brier })],
    ]))
  },
  'rules.sentence': () => added({ scores: every }),
  'rates.sentence': () => paced({ scores: every }),
  /** The world's totals: how far off the engine and each simple forecast are on average, and from how many starts the simple one is closer. */
  'table.rules': () => {
    const rows = summed({ scores: every }), kinds = every[0].totals.filter((total) => rows.some((row) => row.id === total.id)), average = (values: readonly number[]): number => sum(values) / values.length
    const after = '\u00a0·\u00a0'
    return table([`Average miss over the starts${after}starts, of ${every.length}, from which it is closer than the engine`, 'Engine', ...everywhere.map(({ name }) => capital(name)), 'Made for this total'], kinds.map(({ id, name, unit }) => {
      const own = rows.filter((row) => row.id === id), plain = scaleOf({ id: id }) === 'plain', say = (value: number): string => (plain ? `${fixed(value, id === 'democracy' || id === 'warming' ? 2 : 1)} ${unit}` : percent(Math.exp(value) - 1))
      const beside = (rule: (typeof simple)[number]): string | null => { const mine = own.filter((row) => row.rules[rule.id] !== undefined); return mine.length === 0 ? null : `${say(average(mine.map((row) => row.rules[rule.id]!)))}${after}${mine.filter((row) => row.rules[rule.id]! < row.engine).length}` }
      const made = special.map((rule) => ({ name: rule.name, said: beside(rule) })).find((entry) => entry.said !== null)
      return [name, say(average(own.map((row) => row.engine))), ...everywhere.map((rule) => beside(rule) ?? '–'), made === undefined ? '–' : `${made.name}: ${made.said}`]
    }))
  },
  'trusted.sentence': () => trusted({ scores: every }),
  'trusted.alike': () => { const unseen = blind({ starts: every }), of = (group: Group): string => percent(unseen[group].alike / unseen[group].years); return `${of('violence')} of the years of fighting and ${of('rest')} of the others` },
  'table.trusted': () => table(['The world, year after year', 'Record inside the 80% range', 'From 1990 on', 'Factor asked for from 1990 on'], stretches({ starts: every }).map((row) => { const late = stretches({ starts: ready({ starts: every }) }).find((entry) => entry.id === row.id)!; return [row.name, percent(row.inside / row.years), percent(late.inside / late.years), late.factor === 1 ? 'none' : fixed(late.factor, 2)] })),
  'table.tried': () => {
    const rows = shiftsOf({ scores: every }), change = (value: number): string => `${value > 0 ? '+' : ''}${fixed(100 * value, 1)}%`
    const units: Record<string, string> = { growth: 'log points a year', carbon: 'log points a year', child: 'log points a year', births: 'log points a year', life: 'years a year', onset: 'log-odds', rise: 'log-odds' }
    return table(['Shift', 'What it would be for 2025', 'Miss of what it shifts, five starts', 'Without the start it helps most'], rows.map((row) => [
      capital(row.name), `${minus((tuned.shifts?.[row.id as keyof typeof tuned.shifts] ?? Number.NaN).toFixed(4))} ${units[row.id]}`, change(row.all), change(row.rest),
    ]))
  },
  'table.learned': () => table(['Start', 'Countries inside the 80% range: nothing learned', 'With the wider ranges', 'Counts of violence inside: nothing learned', 'With the wider ranges', 'Other totals inside: nothing learned', 'With the wider ranges'], every.flatMap((score) => {
    const [none, widths] = ['none', 'widths'].map((id) => score.parts?.find((part) => part.id === id)), inside = (part: Part): string => percent(sum(quantities.map(({ id }) => part.misses[id].inside)) / quantities.length)
    if (none === undefined || widths === undefined) return []
    const totals = groups.flatMap((group, k) => [none, widths].map((part) => `${heldOf({ part: part })[k]} of ${score.totals.filter((total) => groupOf({ id: total.id }) === group).length}`))
    return [[String(score.from), inside(none), inside(widths), ...totals]]
  })),
  'table.damage': () => {
    const { low, value, high } = published['damage-world'], from = published['warming-today'].value, lost = (each: number, to: number): string => percent(1 - Math.exp((-each / 100) * (to - from)), 1)
    return table(['World at', 'Middle', 'One future in ten under', 'One in ten over', 'DICE-2023'], [2, 3, 4].map((to) => [`${to} °C`, lost(value, to), lost(low, to), lost(high, to), percent((0.3467 / 100) * (to ** 2 - from ** 2), 1)]))
  },
  'table.heat': () => table(['World in 2100', 'Futures', 'Middle warming', 'Income lost: one in ten under', 'Middle', 'One in ten over'], heat.bands.map(({ from, to, futures: count, warming, lost: [low, value, high] }) => [from === 0 ? `Under ${fixed(to!, 1)} °C` : to === null ? `${fixed(from, 1)} °C or more` : `${fixed(from, 1)} to ${fixed(to, 1)} °C`, String(count), `${fixed(warming, 2)} °C`, percent(low, 1), percent(value, 1), percent(high, 1)])),
  'heat.sentence': () => `Of ${heat.futures} futures, ${heat.richer === 0 ? 'none ends' : `${percent(heat.richer)} end`} richer with the cost than without it.`,
  'table.ipcc': () => table(['Scenario', 'Carbon from 2026 to 2100, billion tonnes', 'Engine', 'IPCC'], besideIpcc({ numbers: setup.numbers }).map(({ name, carbon, engine, warming, set: sets }) => [`${name}${sets ? '' : ', not used to set them'}`, fixed(carbon, 0), `${fixed(engine, 2)} °C`, `${fixed(warming, 1)} °C`])),
  'formula.moves': () => block([`size · (${fixed(1000 * rates.moves.base, 1)} ${signed(1000 * rates.moves.gap, 1)} · ln(income / income of the richest fifth, ${n(code('size', 3))} at least))  people per 1,000 a year      size = (people / 10 million)^−${n(code('size'))}, between ${n(code('size', 1))} and ${n(code('size', 2))}`]),

  /** Written by africa.ts in its report. */
  'africa.past': () => /the engine’s middle income for 2023 was (.*?)\./.exec(readFileSync('research/century/africa.md', 'utf8').replaceAll(/(\d)\.(\d) times/g, '$1·$2 times'))![1].replaceAll('·', '.'),

  // 13. Corrections.
  Half: () => (code('half') === 0.5 ? 'Half' : percent(code('half'))),
  'table.paths': () => table(['Start', 'Years', 'Record inside the 80% range', 'Below it', 'Above it', 'Average miss of the middle, countries', '“Nothing changes”'], every.map((score) => {
    const path: Path = score.paths.find((entry) => entry.id === 'conflict')!, went = walked({ path: path })
    return [String(score.from), went.years, went.inside, went.below, went.above, fixed(went.miss, 1), fixed(went.still, 1)]
  })),
  'soon.sentence': () => `${triedBefore({ past: every })} ${stretched({ stretch: bets.stretch })}`,
  'soon.violence': () => n(bets.stretch.violence.factor),
  'soon.rest': () => n(bets.stretch.rest.factor),
  'soon.own': () => percent(bets.stretch.own),
  'nations.sentence': () => nations({ score: replay.starts['2000'] }),
  'nations.more': () => nationsMore({ score: replay.starts['2000'], earlier: starts.filter((score) => score.from < 2000) }),
  'table.nations': () => table([`From 2000, ${replay.starts['2000'].un![0].countries} countries`, 'Engine, typical miss', 'United Nations'], replay.starts['2000'].un!.map((entry) => { const { name, log, unit } = quantities.find(({ id }) => id === entry.id)!; return [`${name}${log ? ', log' : unit ? `, ${unit}` : ''}`, fixed(entry.engine, 2), fixed(entry.un, 2)] })),
  /** The people of 2000 as the United Nations counted them then, and as they are counted today. */
  'un.counted': () => { const then = read<{ projections: { start: number; own: { people: [number, number][] } }[] }>('world/un-then').projections.find((entry) => entry.start === 2000)!; return `${fixed(then.own.people[0][1], 2)} billion people in 2000, ${fixed(totalOf({ score: replay.starts['2000'], id: 'people' })!.start!, 2)} in today’s count` },
  'past.people': () => { const total = totalOf({ score: replay.starts['2000'], id: 'people' })!; return `From 2000 the engine now expects ${fixed(total.middle, 2)} billion people in 2023; ${fixed(total.truth, 2)} came.` },
  /** Births per woman in three large countries over the 1990s. */
  'births.fell': () => list(['CHN', 'IRN', 'BGD'].map((iso3, k) => { const [from, to] = [1990, 2000].map((year) => fixed(known({ iso3: iso3, name: 'fertility', year: year })!, 1)); return `from ${from} to ${to}${k === 0 ? ' for each woman' : ''} in ${countries.find((c) => c.iso3 === iso3)!.name}` })),
  'table.then': () => {
    const rows = ['people', 'births', 'life', 'child'].flatMap((id) => starts.flatMap((score) => { const total = totalOf({ score: score, id: id })!; return total.un === undefined || total.printed === undefined ? [] : [{ from: score.from, total: total, un: total.un, printed: total.printed }] }))
    return table(['The world', 'From', 'What happened', 'Engine, 80% range', 'United Nations, moved to today’s figure for the start', 'As printed'], rows.map(({ from, total, un, printed }, k) => {
      const say = (value: number): string => (total.id === 'people' ? fixed(value, 2) : amount({ value: value, unit: total.unit }))
      return [rows[k - 1]?.total.id === total.id ? '' : `${total.name}, ${total.unit}`, String(from), say(total.truth), `${say(total.middle)} (${say(total.low)}–${say(total.high)})${caught({ total: total }) ? '' : ', outside'}`, say(un), say(printed)]
    }))
  },

  // 14. What the outcome rests on.
  /** Over all futures and over those that reach 2100, side by side: one alone gives the wrong answer to what matters most. */
  'table.weights': () => {
    const first = (set: 'outcomes' | 'lasting', id: 'living' | 'income' | 'people' | 'warming'): string => [...weights[set][id]].sort((a, b) => b.share - a.share).slice(0, 3).map((entry) => `${entry.name.charAt(0).toLowerCase()}${entry.name.slice(1)} ${percent(Math.min(1, entry.share))}`).join('; ')
    return table(['What the differences between futures in 2100 rest on most', `Over all futures (${weights.futures.toLocaleString('en-US')})`, 'Among those that reach 2100'], (['living', 'income', 'people', 'warming'] as const).map((id) => [{ living: 'Life score', income: 'Income per person', people: 'People', warming: 'Warming' }[id], first('outcomes', id), first('lasting', id)]))
  },

  // 15. Beside other forecasts.
  'past.coups': () => told({ rows: missedOf('coups') }),
  'past.stateWars': () => told({ rows: missedOf('stateWars') }),
  'past.fights': () => told({ rows: missedOf('states') }),
  'past.kept': () => {
    const fought = every.map((score) => ({ from: score.from, went: walked({ path: score.paths.find((entry) => entry.id === 'conflict')! }) })), most = (of: (went: ReturnType<typeof walked>) => number): (typeof fought)[number] => fought.reduce((high, row) => (of(row.went) / row.went.years > of(high.went) / high.went.years ? row : high))
    const [under, over] = [most((went) => went.below), most((went) => went.above)]
    return `${keptIn({ scores: every }).replace(/The middle beat “nothing changes” from (\S+) of them\./, 'The middle beat “nothing changes” by 3% or more from $1 of them.')} It lay below the range in ${under.went.below} of ${under.went.years} years from ${under.from}, and above it in ${over.went.above} of ${over.went.years} from ${over.from}.`
  },
  'past.small': () => chancesKept(),
  'past.famine': () => { const dead = every.map((score) => ({ from: score.from, came: sum(score.famine.came.map((entry) => entry.dead)) / 1e6, made: score.famine.dead / 1e6 })); return list(dead.filter((row) => row.made > 1.5 * row.came).map((row) => `${fixed(row.made, 1)} million against ${fixed(row.came, 1)} from ${row.from}`)) },
  'past.few': () => every.filter(({ famine }) => famine.came.length > famine.range[1] || famine.came.length < famine.range[0]).map(({ from, famine }) => `From ${from} it expected ${fixed(famine.expected, 0)} famines (${famine.range.join('–')}), and ${famine.came.length} came.`).join(' '),
  'past.lasting': () => { const { from, lasts } = every.reduce((far, score) => (Math.abs(score.lasts.stillWar.truth - score.lasts.stillWar.engine) > Math.abs(far.lasts.stillWar.truth - far.lasts.stillWar.engine) ? score : far)); return `From ${from}, ${percent(lasts.stillWar.engine)} of its wars go on three years later, against ${percent(lasts.stillWar.truth)} on the record, and ${percent(lasts.brief.engine)} of its conflicts are over within a year, against ${percent(lasts.brief.truth)}.` },
  'past.narrow': () => { const cells = every.flatMap((score) => score.quantities.map((miss) => ({ from: score.from, name: nameOf({ id: miss.id }).toLowerCase(), inside: miss.inside }))), narrow = cells.filter((cell) => cell.inside < 0.7), worst = cells.reduce((least, cell) => (cell.inside < least.inside ? cell : least)); return `In ${narrow.length} of ${cells.length} cases it held fewer than 70 in 100; the worst is ${worst.name} from ${worst.from}, with ${Math.round(100 * worst.inside)}. ${capital(inWords(narrow.filter((cell) => cell.from < 1990).length))} of them are from 1980 and 1985, which have no earlier start to learn from.` },
  /** Of the sizes drawn for a war between two great powers, the share above the most that one between two nuclear powers may reach. */
  'largest.passed': () => { const z = (Math.log(code('largest')) - code('sizes', 2)) / code('sizes', 3), share = Array.from({ length: 10_000 }, (_, k) => inverseNormal((k + 0.5) / 10_000)).filter((value) => value > z).length / 10_000; return percent(share) },
  'air.china': () => percent(countries.find((c) => c.iso3 === 'CHN')!.cleanAir),
  'child.ahead': () => `${fixed(line({ of: 'child', year: 2100 })[1], 1)} child deaths in 1,000 births, the United Nations ${fixed(others['child-2100'].value, 1)}`,
  'list.wrong': () => {
    if (every.some((score) => !totalOf({ score: score, id: 'countries' }))) return null
    /** Said in this list alone. */
    const here = {
      democracy: () => { const went = every.map((score) => walked({ path: score.paths.find((entry) => entry.id === 'democracy')! })); return `${sum(went.map((row) => row.inside))} of ${sum(went.map((row) => row.years))} years` },
      lost: () => lost({ scores: every }).replace(/ It is level on .*$/, ''),
      outranged: () => outranged({ scores: every }).replace('The engine', 'the engine').replace(/ It is level on .*$/, ''),
    }
    const say = (name: string): string => figures[name]() ?? '', from2000 = replay.starts['2000'], crowded = every.filter((score) => { const total = totalOf({ score: score, id: 'countries' })!; return total.middle > total.truth }).length
    const missed = (id: string): string => list(missedOf(id).filter((total) => total.middle > total.truth).map((total) => String(total.from)))
    return [
      `- **Too many wars between states** from ${missed('stateWars')}. Calmer years followed than those a start takes its level from. ${knownWars({ score: from2000, names: new Map(countries.map((c) => [c.iso3, c.name])) }).replace('It did not see the wars between states.', 'From 2000 it did not see which states would fight.')}`,
      `- **How many countries are in conflict, year by year.** ${say('past.kept')} From ${crowded} of ${every.length} starts it spreads conflict over too many countries (section 6).`,
      `- **Which countries.** ${say('past.chances')} ${say('past.small')}`,
      `- **Too many coups** from ${missed('coups')}.`,
      `- **Simple forecasts often do as well**, country by country. ${here.lost().replace(/^The engine beats every simple forecast.*?\. /, '')} With whole ranges, against the better of the two simple forecasts that have one, ${here.outranged()}`,
      `- **Ranges too narrow.** ${say('past.narrow')}`,
      `- **The democracy of the world** strays further than the engine lets it: the average of all countries lies inside the range in ${here.democracy()}. From 1980 and 1985 the runs did not see the rise around 1990 coming.`,
      `- **Too many dead of famine from old starts**: ${say('past.famine')}. ${say('past.few')}`,
      `- **How fighting ends.** ${say('past.lasting')}`,
    ].join('\n')
  },
  'table.totals': () => table(['Engine’s middle/what came', ...every.map((score) => `From ${score.from}`)], every[0].totals.map(({ id, name, unit }) => [`${name}${unit && unit !== '$' ? `, ${unit}` : ''}`, ...casesOf(id).map((total) => { const cell = `${saidOf({ total: total, value: total.middle })}/${saidOf({ total: total, value: total.truth })}`; return caught({ total: total }) ? cell : `**${cell}**` })])),
  /** What each start would have gained from a map of its chances, learned from the starts at least ten years older. */
  'table.corrected': () => table(['Start', 'Learned from', 'Level', 'Slope', 'Expected', 'Corrected', 'Came', 'Brier score', 'Corrected', 'Log score', 'Corrected'], recalibrated.taught.filter((row) => row.kind === 'conflict').map((row) => [String(row.on), list(row.by.map(String)), fixed(row.learned.level, 2), fixed(row.learned.slope, 2), fixed(row.plain.expected, 0), fixed(row.corrected.expected, 0), String(row.came), fixed(row.plain.brier, 3), fixed(row.corrected.brier, 3), fixed(row.plain.log, 3), fixed(row.corrected.log, 3)])),
  'corrected.sentence': () => {
    const [conflict, war] = (['conflict', 'war'] as const).map((kind) => pooled({ taught: recalibrated.taught, kind: kind })), said = ({ starts: many, plain, corrected, better }: typeof conflict): string => `the Brier score goes from ${fixed(plain.brier, 4)} to ${fixed(corrected.brier, 4)}, better from ${better.brier} of ${many} starts`
    return `For a new conflict ${said(conflict)}. For a civil war, the chance the pages print, ${said(war)}.`
  },
  'corrected.free': () => { const { income, freedom, starts: many, conflict } = recalibrated.free; return `${fixed(conflict.expected, 1)} new conflicts were expected in countries over ${thousands(income)} a person and over ${freedom} on the democracy index, and ${conflict.came} came, over ${inWords(many)} starts` },
  /** Countries that were no democracies at a start and became one, and the world’s average, from the two oldest starts. */
  'democracy.missed': () => {
    const [first, second] = [...every].sort((a, b) => a.from - b.from).map((score) => ({ from: score.from, to: score.to, total: score.totals.find((total) => total.id === 'democracy')! })), then = recalibrated.becoming.find((row) => row.from === second.from)!
    return `From ${first.from} and ${second.from} the engine expected the average country at ${fixed(first.total.middle, 2)} and ${fixed(second.total.middle, 2)} in ${second.to}, on a scale of liberal democracy from 0 to 1, and ${fixed(second.total.truth, 2)} came. From ${second.from} it expected ${fixed(then.expected, 0)} of the ${then.countries} countries under 0.5 to pass that mark, and ${then.came} did.`
  },
  /** The future with the best score of those that lost over four billion people and still reach 2100: what the measure does to it. */
  'score.dead': () => {
    const { first, living, dead, people } = read<Futures>('futures'), lost = living.flatMap((life, at) => (life > 0 && dead[at] * 1e4 > 4e9 ? [at] : []))
    if (lost.length === 0) return ''
    const at = lost.reduce((best, other) => (living[other] > living[best] ? other : best)), life = living[at] / 10
    return `Future ${first + at} has ${fixed(dead[at] / 1e5, 1)} billion killed and ${fixed(people[at] / 1000, 1)} billion alive in 2100. The living stand at ${fixed(life, 0)} of 100, the century at ${fixed(withDead({ life: life, dead: dead[at] * 1e4, people: people[at] * 1e6 }), 0)}.`
  },
  'past.blind': () => blindly({ blind: chosenBlind({ nested: nested }), versions: nested.versions.length }),
  'table.blind': () => table(['Start', 'Chosen by', 'Version', 'Chosen blind: closer', 'level', 'further off', 'In use: closer', 'level', 'further off'], blindRows({ blind: chosenBlind({ nested: nested }) }).map((row) => [String(row.from), list(row.by.map(String)), row.version, ...[row.chosen, row.used].flatMap((count) => [count.closer, count.level, count.further].map(String))])),
  'past.untested': () => unreached,
  'past.oneblind': () => oneBlind({ bets: bets, engine: stamps['bets.json'] }),
  /** Child deaths in the last two versions, as a share of the miss of the best simple forecast. */
  'versions.last': () => {
    const over = (id: string): number => sum(nested.starts.map((from) => nested.versions.find((entry) => entry.id === id)!.misses[from][nested.end].child[0] / leastOf(nested.rules[from][nested.end].child)[1])) / nested.starts.length
    return `their typical miss goes from ${fixed(over('12b'), 2)} to ${fixed(over('13'), 2)} times that of the best simple forecast`
  },
  /** What the draw between two paces did to child deaths by country: the versions before and after it. */
  'child.drawn': () => {
    const [before, after] = ['12b', '13'].map((id) => nested.versions.find((entry) => entry.id === id)!), scored = nested.starts.map((from) => [before, after].map((entry) => entry.misses[from][nested.end].child)), averaged = (side: number, part: number): string => fixed(sum(scored.map((row) => row[side][part])) / scored.length, 3)
    const [better, worse] = [scored.filter(([was, is]) => is[0] < was[0]).length, scored.filter(([was, is]) => is[0] > was[0]).length]
    return `Beside the first pace alone the typical miss by country is smaller from ${inWords(better)} of ${inWords(scored.length)} starts and larger from ${inWords(worse)}, ${averaged(1, 0)} against ${averaged(0, 0)} on average, and the miss of the whole range ${averaged(1, 1)} against ${averaged(0, 1)}`
  },
  'table.beside': () => {
    const plain = roadOf(plainRoads).growth, all = roadOf(everyRoad).growth, { 'growth-experts': experts, 'growth-pooled': pooled, 'growth-ssp2': road, 'growth-oecd': oecd } = others
    const factors = new Map(stretches({ starts: ready({ starts: every }) }).map((row) => [row.id, row.factor]))
    /** The range as wide as the past asks for, or nothing where the line was never held against the past. */
    const asked = ({ of, year, digits }: { of: Line; year: number; digits: number }): string => { const factor = factors.get(of), [low, , high] = widen({ range: line({ of: of, year: year }), factor: factor ?? 1, scale: scaleOf({ id: of }) }); return factor === undefined ? 'never tested' : factor === 1 ? 'the same' : `${fixed(low, digits)}–${fixed(high, digits)}` }
    const rows = compared.filter(({ line: of }) => middle.lines[of] !== undefined).map(({ name, line: of, year, digits, ids: named }) => { const [bottom, mid, top] = line({ of: of, year: year }); return [name, fixed(mid, digits), `${fixed(bottom, digits)}–${fixed(top, digits)}`, asked({ of: of, year: year, digits: digits }), named.map((id) => `${others15(others[id], digits)} (${others[id].who.replace(/^(SSP\d), .*$/, '$1')})`).join('; ')] })
    const income80 = factors.get('income') === 1 ? 'the same' : `${fixed(factors.get('income')!, 2)} times as wide`
    const growth: string[][] = [
      ['Growth of income per person, 2026–2100, % a year', fixed(middle.growth[1], 2), between(middle.growth, 2), income80, 'none assumes AGI by 2027'],
      ['The same where the year of AI is drawn', fixed(all[1], 2), between(all, 2), income80, `${fixed(experts.value, 2)}, 80% range ${fixed(experts.low!, 2)}–${fixed(experts.high!, 2)} (${experts.who}); ${fixed(pooled.value, 2)}, ${pooled.held} range ${fixed(pooled.low!, 2)}–${fixed(pooled.high!, 2)} (${pooled.who}); ${fixed(road.value, 2)} (SSP2); ${fixed(oecd.value, 2)} (OECD)`],
      ['and AI does not explode', fixed(tamed.growth[1], 2), between(tamed.growth, 2), income80, `${fixed(weighed(({ whole }) => whole), 2)}, the average of the five sources (section 4)`],
      ['and AI stalls or is steady', fixed(plain[1], 2), between(plain, 2), income80, '–'],
    ]
    return table(['World', 'Engine: middle', '80% range', 'As wide as the past asks for', 'Published'], [...rows.slice(0, 6), ...growth, ...rows.slice(6)])
  },
  /** When AI does most desk work, beside the nearest thing the panels were asked. */
  'table.timing': () => later(dated.desk && dated.voices && { all: dated.desk, ...dated.voices }, ({ all, readings: read, panels: heard }) => {
    const years = [2035, 2040, 2050, 2100], own = (name: string, desk: Record<string, number>): string[] => [name, ...years.map((year) => percent(desk[year]))]
    return table(['The chance that AI does it by', ...years.map(String)], [
      ['**The site assumes it**', ...years.map(() => '100%')], own('**The year of AI drawn**', all), own('where it follows a reading', read.desk), own('where it follows a panel', heard.desk),
      ...panels.filter((entry) => entry.asked !== '2022').map((entry) => [entry.panel, ...years.map((year) => percent(chanceBy({ timing: entry.says.timing, year: year })))]),
      ['Superforecasters of 2022', '–', '–', '21%', '75%'],
    ])
  }),
  /** Growth on the years the panels were asked about. */
  'table.window': () => later(dated.window && middle.window && ({ ...dated.window, ours: middle.window.all } as NonNullable<Middle['window']>), (window) => {
    const speeds = [{ id: 'usual', name: 'AI stalls or is steady', pace: 'steady', word: 'slow' }, { id: 'fast', name: 'AI is fast', pace: 'fast', word: 'moderate' }, { id: 'explosive', name: 'AI is explosive', pace: 'explosive', word: 'rapid' }, { id: 'all', name: 'The year of AI drawn', pace: 'all', word: '' }, { id: 'ours', name: 'The site: AGI by the end of 2027', pace: null, word: '' }] as const
    const shown = panels.filter((entry) => entry.asked !== '2022'), said = (range: Range): string => `${fixed(range[1], 1)} (${between(range, 1)})`
    return table(['Growth of output, 2045 to 2049, % a year', 'Engine: world', 'Engine: United States', 'Asked of the United States', ...shown.map((entry) => entry.panel)], speeds.filter((speed) => window[speed.id] !== undefined).map((speed) => [speed.name, said(window[speed.id].world), said(window[speed.id].states), speed.word === '' ? 'no condition' : `progress to 2030 is ${speed.word}`, ...shown.map((entry) => (speed.pace === null ? '–' : fixed(entry.says.growth[speed.pace], 1)))]))
  }),
  /** Income in the largest countries beside the revision of the scenarios, each carried from the income of 2025. */
  'table.incomes': () => (middle.nations.largest[0].income === undefined ? null : table(['Income per person', '2025', 'Engine, 2100', '80% range', 'Year of AI drawn, nothing unusual', 'SSP2, middle of the road', 'The five scenarios'], middle.nations.largest.slice(0, 10).flatMap(({ name, income }) => {
    const own = scenarios.times[countries.find((country) => country.name === name)?.iso3 ?? '']
    if (income === undefined || own === undefined) return []
    const ends = Object.values(own).map(([, last]) => last * income.today)
    return [[name, thousands(income.today), thousands(income.engine[1]), `${thousands(income.engine[0])} to ${thousands(income.engine[2])}`, thousands(usualOf(name)), thousands(own.SSP2[1] * income.today), `${thousands(Math.min(...ends))} to ${thousands(Math.max(...ends))}`]]
  }))),
  'incomes.sentence': () => (middle.nations.largest[0].income === undefined ? null : (() => {
    const sided = middle.nations.largest.flatMap(({ name, income }) => { const own = scenarios.times[countries.find((country) => country.name === name)?.iso3 ?? '']; if (income === undefined || own === undefined) return []; const ends = Object.values(own).map(([, last]) => last * income.today); return [{ name: name, over: usualOf(name) > Math.max(...ends), under: usualOf(name) < Math.min(...ends), above: usualOf(name) > own.SSP2[1] * income.today }] })
    const [over, under] = [sided.filter((entry) => entry.over), sided.filter((entry) => entry.under)], named = (entries: typeof sided): string => (entries.length === 0 ? 'in none' : `in ${list(entries.map((entry) => entry.name.replace(/^(?=United States$)/, 'the ')))}`)
    return `Where AI adds nothing unusual the engine stands above SSP2 in ${sided.filter((entry) => entry.above).length} of the ${sided.length} largest countries, above all five scenarios ${named(over)}, and under all five ${named(under)}.`
  })()),
  'window.sentence': () => later(dated.window, ({ all, usual }) => { const asked = panels.map((entry) => entry.says.growth.all); return `Where the year of AI is drawn the middle has ${fixed(all.states[1], 1)}% a year for the United States, where the panels have ${fixed(Math.min(...asked), 1)}% to ${fixed(Math.max(...asked), 1)}%. Where AI adds nothing unusual it has ${fixed(usual.states[1], 1)}%, where the two forecasts that say nothing of AI have 1.3% and 1.6%.` }),
  /** Growth by part of the century, beside the experts and the scenarios. */
  'table.quarters': () => {
    const row = (name: string, all: Range[]): string[] => [name, ...all.map(([low, middle_, high]) => `${fixed(middle_, 2)} (${fixed(low, 1)} to ${fixed(high, 1)})`)], [first, second] = [0, 1].map((part) => weighed(({ aim }) => aim[part]))
    return table(['Growth of world income per person, % a year', ...apart.pace.parts.map(([from, until]) => `${from}–${until}`)], [
      row('**Engine, the year of AI drawn**', apart.pace.all), row('**Engine, where AI stalls or is steady**', apart.pace.calm),
      ['The five sources on average, for the futures where AI does not explode', fixed(first, 2), '', '', fixed(second, 2), fixed((first + 2 * second) / 3, 2)],
      ['Economists, Christensen and others 2018', '2.59 (2010–2050)', '', '', '1.58', '2.03 (2010–2100)'],
      ['The statistical method of the same paper', '2.20 (2010–2050)', '', '', '2.20', '2.20 (2010–2100)'],
    ])
  },
  /** The pace to 2050 beside the best 25 years on record. */
  'level.best': () => {
    const income = (year: number): number => mean({ name: 'gdp', year: year }), spans = span(history.from, 2000).map((year) => ({ from: year, pace: 4 * Math.log(income(year + 25) / income(year)) })), best = spans.reduce((top, entry) => (entry.pace > top.pace ? entry : top)), first = (road: Road | undefined): number | null => (road?.halfway === undefined ? null : 4 * Math.log(road.halfway[1] / today.income)), [own, tame] = [first(middle.all), first(dated.tame)]
    return `The world’s best 25 years on record had ${fixed(best.pace, 2)}% a year, from ${best.from} to ${best.from + 25}.${own === null || tame === null ? '' : ` The middle of the futures of the site has ${fixed(own, 2)}% to 2050. Where the year of AI is drawn and AI does not explode it is ${fixed(tame, 2)}%.`}`
  },
  'quarters.sentence': () => `${percent(apart.pace.fasterCalm)} of the ${n(apart.pace.plain)} futures without unusual AI grow faster after 2050 than before, and ${percent(apart.pace.faster)} of all ${n(apart.pace.futures)} whose year of AI is drawn.`,
  /** Both levels of the engine beside every published one. Each published growth is carried from the same start, today's income, so that no price index is needed. */
  'table.levels': () => {
    const { value, low, high } = others['growth-experts'], carried = (pace: number): string => thousands(today.income * Math.exp((75 * pace) / 100))
    const engine = (name: string, { growth, income, halfway }: Paces): string[] => [name, fixed(growth[1], 2), between(growth, 1), thousands(halfway[1]), thousands(income[1])], bare = dated.bare as Record<'all' | 'plain' | 'tame', Paces>
    return table(['Income of the average person', 'Growth, % a year', '80% range', 'In 2050', 'In 2100'], [
      engine('**The site: AGI by the end of 2027**', ours), engine('**Engine, the year of AI drawn**', roadOf(everyRoad)), engine('**where AI stalls or is steady**', roadOf(plainRoads)), engine('**where AI does not explode**', tamed),
      engine('Engine, the year of AI drawn, nothing added', bare.all), engine('nothing added, where AI stalls or is steady', bare.plain), engine('nothing added, where AI does not explode', bare.tame),
      ['Economists, Christensen and others 2018, 2010–2100', fixed(value, 2), between([low!, value, high!], 2), '', carried(value)],
      ...['growth-pooled', 'growth-scenarios', 'growth-oecd'].map((id) => { const entry = others[id]; return [`${entry.who}, ${entry.span}`, fixed(entry.value, 2), entry.low === null || entry.high === null ? '' : `${fixed(entry.low, 2)}–${fixed(entry.high, 2)} (${entry.held})`, '', carried(entry.value)] }),
      ...projections.flatMap((entry) => (entry.times === undefined ? [] : [[entry.who, fixed(entry.value, 2), 'a scenario', thousands(today.income * entry.times[0]), thousands(today.income * entry.times[1])]])),
    ])
  },
  /** The level the fitted rule gives with nothing added, from its own thousand futures. */
  'bare.sentence': () => later(dated.bare, ({ all }) => `They stand on ${n(all.futures)} futures of their own.`) ?? '',
  'luck.lasts': () => fixed(2 ** read<Record<string, { growth: { luck: number } }>>('rates')['2025'].growth.luck, 1),
  'luck.power': () => fixed(read<Record<string, { growth: { luck: number } }>>('rates')['2025'].growth.luck, 2),
  /** The power that explosive AI draws, as a share of the world's. */
  'datacentres.explosive': () => { const { value, low, high } = published['ai-power-share']; return `${fixed(low, 1)}% to ${n(high)}% of the world’s power, ${n(value)}% in the middle` },
  'datacentres.sentence': () => { const { value, low, high } = published['data-centre-power']; return `Data centres took ${fixed(low, 1)}% of the world’s power in 2024. The International Energy Agency [expects](https://www.iea.org/reports/energy-and-ai/energy-demand-from-ai) nearly ${fixed(value, 0)}% in 2030, and up to ${fixed(high, 1)}% in 2035 in its highest case.` },
  /** The level and the shape that the fitted rule gives with nothing added. */
  'bare.parts': () => later(dated.bare?.tame?.halfway && dated.bare.tame, ({ halfway, income }) => { const half = halfway![1]; return `With nothing added the middle income where AI does not explode grows by ${fixed((100 * Math.log(half / today.income)) / 25, 2)}% a year to 2050 and by ${fixed((100 * Math.log(income[1] / half)) / 50, 2)}% after.` }) ?? '',
  /** The growth of the world in the years around the last of the Fund's forecast. */
  'pace.soon': () => { const at = (year: number): string => `${fixed(apart.pace.yearly[year - 2026], 1)}% in ${year}`; return `Where the year of AI is drawn the middle future has ${list([2030, 2031, 2032, 2033, 2035, 2040].map(at))}.` },
  'level.sentence': () => {
    const [all, plain] = [everyRoad, plainRoads].map(roadOf)
    return `The middle future of the site grows by ${fixed(ours.growth[1], 2)}% a year and reaches ${thousands(ours.income[1])}. Where the year of AI is drawn it is ${fixed(all.growth[1], 2)}% and ${thousands(all.income[1])}, and where AI adds nothing unusual ${fixed(plain.growth[1], 2)}% and ${thousands(plain.income[1])}. The first gap rests on the assumption that AGI comes by the end of 2027, the second on the ${percent(1 - plain.futures / all.futures)} of drawn futures where AI is fast or explodes.`
  },
  /** How far the futures without unusual AI lie below the middle of all, beside the slowest stretch on record. */
  'level.below': () => {
    const [all, plain] = [everyRoad, plainRoads].map((roads) => roadOf(roads).growth[1])
    const income = (year: number): number => mean({ name: 'gdp', year: year }), pace = (from: number, to: number): number => (100 * Math.log(income(to) / income(from))) / (to - from)
    const slowest = span(history.from, 2025 - 45).reduce((low, year) => (pace(year, year + 45) < pace(low, low + 45) ? year : low))
    return `Where AI adds nothing unusual growth is ${fixed(all - plain, 2)} points a year less than in all futures whose year of AI is drawn. The world has grown by ${fixed(pace(history.from, 2025), 2)}% a year since ${history.from}, and by ${fixed(pace(slowest, slowest + 45), 2)}% in its slowest 45 years, from ${slowest}.`
  },
  'table.groups': () => table(['Countries by income in 2025', 'People in 2100, million: engine', 'United Nations', 'Life expectancy: engine', 'United Nations', 'Births per woman: engine', 'United Nations'], middle.nations.groups.map(({ name, countries: count, engine, un }) =>
    [`${name}, ${count}`, fixed(engine.people[1], 0), fixed(un.people, 0), fixed(engine.life[1], 1), fixed(un.life, 1), fixed(engine.births[1], 2), fixed(un.births, 2)])),
  'people.sentence': () => {
    const world = middle.nations.groups[0], single = (name: string): string => { const entry = nation(name); return `${name} ${fixed(entry.engine.people[1], 0)} million against ${fixed(entry.un.people, 0)}` }
    return `The world ends ${beside(world.engine.people[1], world.un.people)} the United Nations’ medium projection for 2100. ${['China', 'India', 'Nigeria', 'United States'].map(single).join(', ')}.`
  },
  'life.sentence': () => {
    const nigeria = nation('Nigeria'), now = countries.find((c) => c.iso3 === 'NGA')!.life
    const risen = ids.filter((iso3) => { const life = known({ iso3: iso3, name: 'life', year: 1960 }); return life !== null && life >= 50 && life <= 55 }).map((iso3) => known({ iso3: iso3, name: 'life', year: 2023 })! - known({ iso3: iso3, name: 'life', year: 1960 })!)
    return `The United Nations gives Nigeria ${fixed(nigeria.un.life - now, 0)} more years by 2100, the engine ${fixed(nigeria.engine.life[1] - now, 0)}. The ${risen.length} countries that stood at 50 to 55 years in 1960 had gained ${fixed(at(risen, 0.5), 0)} by 2023 in the middle, and ${fixed(Math.min(...risen), 0)} at the least.`
  },
  'childs.sentence': () => { const { un, truth } = totalOf({ score: every.find((score) => score.from === 2000)!, id: 'child' })!, asks = (100 * Math.log(line({ of: 'child', year: 2025 })[1] / others['child-2100'].value)) / 75; return `They fall further than the United Nations expects: ${fixed(line({ of: 'child', year: 2100 })[1], 1)} against ${fixed(others['child-2100'].value, 1)} in 2100. The engine’s pace lies around those of the last 10 and 20 years. The United Nations expects ${fixed(asks, 1)}% a year, under half of it. Its projection of 2000 was too slow: ${fixed(un!, 1)} for 2023, where ${fixed(truth, 1)} came. So the engine is not moved towards it.` },
  /** What sets the four largest countries apart from the United Nations' projection: births and lives in 2100. */
  'people.why': () => { const told = (name: string, of: 'births' | 'life', digits: number): string => { const { engine, un } = nation(name); return `${fixed(engine[of][1], digits)} against ${fixed(un[of], digits)}` }; return `Fewer births do most of it in three: China ${told('China', 'births', 2)} a woman in 2100, India ${told('India', 'births', 2)} and the United States ${told('United States', 'births', 2)}. In Nigeria longer lives do: ${told('Nigeria', 'life', 0)} years.` },
  'health.un': () => later(apart.health, ({ un }) => `In ${percent(un.life, 1)} of futures the average person of 2100 lives no longer than the United Nations expects, and in ${percent(un.child, 1)} as many children die.`),
  'health.over': () => later(apart.health, ({ over }) => `Of the countries under $3,000 in 2100, ${percent(over[1])} live over a year longer than the line, most of them after a fall in income.`),
  'table.health': () => later(apart.health, ({ bands }) => {
    const all = sum(bands.map(({ then }) => then.cases)), digits = (value: number): number => (value < 10 ? 1 : 0), told = ([low, half, high]: Range): string => `${fixed(half, digits(half))} (${fixed(low, digits(low))}–${fixed(high, digits(high))})`, seen = (value: number | null): string => (value === null ? '–' : fixed(value, digits(value)))
    return table(['Income a person', 'Countries in 2023', 'Life expectancy', 'Child deaths', 'Share of countries in 2100', 'Life expectancy', 'Child deaths'], bands.map(({ from, to, now, then }) =>
      [from === 0 ? `Under $${n(to!)}` : to === null ? `Over $${n(from)}` : `$${n(from)} to $${n(to)}`, n(now.countries), seen(now.life), seen(now.child), percent(then.cases / all, 1), told(then.life), told(then.child)]))
  }),
  /** Countries where many children died, and how fast that has fallen since. */
  'child.record': () => {
    const stood = ids.flatMap((iso3) => { const first = span(1960, 1973).find((year) => { const value = known({ iso3: iso3, name: 'child', year: year }); return value !== null && value >= 90 && value <= 130 }); return first === undefined ? [] : [Math.log(known({ iso3: iso3, name: 'child', year: first })! / known({ iso3: iso3, name: 'child', year: 2023 })!) / (2023 - first)] })
    return `the ${stood.length} countries that stood at 90 to 130 in some year from 1960 to 1973 had them fall by ${percent(at(stood, 0.5), 1)} a year to 2023 in the middle, and by ${percent(at(stood, 0.1), 1)} in the slowest tenth.`
  },
  'energy.sentence': () => { const now = line({ of: 'energy', year: 2050 })[1], income = line({ of: 'income', year: 2050 }), people = line({ of: 'people', year: 2050 }), output = (100 * Math.log((income[1] * people[1]) / (middle.lines.income[0][1] * middle.lines.people[0][1]))) / 25; return `Energy in 2050 is ${beside(now, others['energy-current'].value)} the IEA’s current policies and ${beside(now, others['energy-stated'].value)} its stated policies. The IEA lets world output grow by 2.6% a year to 2050; the middle future here grows by ${fixed(output, 1)}%, partly from AI.` },
  'energy.ssp': () => later(middle.energies, ({ above, below, counted, countedBelow }) => `In 2100 the middle future uses ${fixed(line({ of: 'energy', year: 2100 })[1], 2)} times the energy of 2025. ${percent(above, 1)} of futures use more than the highest of the five scenarios (${fixed(others['energy-ssp5'].value, 2)}), and ${percent(below)} less than the lowest (${fixed(others['energy-ssp1'].value, 2)}).${counted === undefined || countedBelow === undefined ? '' : ` With all power counted as if it came from fuel, the middle has ${fixed(counted[1], 2)}, and ${percent(countedBelow)} lie below the lowest.`}`),
  'oil.sentence': () => later(middle.lines.oil && middle.lines.clean, () => { const at50 = (of: Line): number => line({ of: of, year: 2050 })[1]; return `Oil in 2050 is ${beside(at50('oil'), others['oil-current'].value)} the IEA’s current policies and ${beside(at50('oil'), others['oil-stated'].value)} its stated ones, and ${fixed(at50('clean'), 0)}% of power is clean, where they have ${fixed(others['clean-current'].value, 0)}% and ${fixed(others['clean-stated'].value, 0)}%.` }),
  /** Warming beside the one published ensemble that gives chances, and what the distance is made of. */
  'warming.sentence': () => {
    const rff = others['warming-rff'], { warming, carbon, last } = apart.climate
    // Their total begins in 2020: fuel, cement and land of the six years to 2025 are taken off it.
    const before = sum(span(2020, 2025).map((year) => sum(ids.map((iso3) => known({ iso3: iso3, name: 'co2', year: year }) ?? 0)) / 1000 + code('land', 0))), less = rff.carbon!.total - before - carbon[1]
    return `The scenarios of Resources for the Future, which carry chances as the engine does, have ${fixed(rff.value, 1)} °C in 2100 (${rff.held} range ${fixed(rff.low!, 1)} to ${fixed(rff.high!, 1)}). Where the year of AI is drawn it is ${fixed(warming[1], 2)} °C here (${fixed(warming[0], 1)} to ${fixed(warming[2], 1)} over the same share of futures). They still give off ${fixed(rff.carbon!.last, 1)} billion tonnes of carbon dioxide in 2100, land included, where the middle of these futures has ${fixed(last[1], 1)}. That is ${n(Math.round(less / 10) * 10)} billion tonnes less from 2026 to 2100, or about ${fixed((less / 1000) * published['warming-per-1000-gtco2'].value, 1)} °C. The rest of the distance is their climate model and their other gases.`
  },
  'carbon.sentence': () => { const now = line({ of: 'carbon', year: 2050 })[1]; return `In 2050 it is ${beside(now, others['carbon-current'].value)} the IEA’s current policies and ${beside(now, others['carbon-stated'].value)} its stated ones. All three count international ships and flights.` },
  'emitters.sentence': () => later(middle.emitters, (places) => `In 2050, in billion tonnes: ${list(places.filter(({ name }) => name !== 'World').map(({ name, years: made }) => { const said = emitted.places.find((place) => place.name === name)!; return `${name} ${fixed(made[1][1] / 1000, 1)} (${fixed(said.current[1] / 1000, 1)} and ${fixed(said.stated[1] / 1000, 1)})` }))}, with the IEA’s current and stated policies in brackets.`),
  /** The four largest economies, by the middle of people times the middle of income. */
  'largest.sentence': () => { const four = (year: number): string => { const k = spread.decades.indexOf(year); return list(Object.entries(spread.countries).map(([iso3, { gdp, pop }]) => ({ name: countries.find((country) => country.iso3 === iso3)!.name, output: gdp[k][1] * pop[k][1] })).sort((a, b) => b.output - a.output).slice(0, 4).map(({ name }) => name.replace(/^(?=United )/, 'the '))) }; return `In the middle of all futures the four largest economies are ${four(2050)} in 2050, and ${four(2080)} in 2080.` },
  /** How often a poor country has kept the pace that SSP2 gives Pakistan, over spans of 25 years. */
  'poor.record': () => {
    const { ssp } = poorPace('PAK'), from = [1974, 1979, 1984, 1989, 1994, 1999], kept_ = from.map((year) => {
      const all = ids.flatMap((iso3) => { const [first, last, people] = [known({ iso3: iso3, name: 'gdp', year: year }), known({ iso3: iso3, name: 'gdp', year: year + 25 }), known({ iso3: iso3, name: 'pop', year: year })]; return first === null || last === null || people === null || first >= 10_000 || people < 1e6 ? [] : [4 * Math.log(last / first)] })
      return { share: all.filter((pace) => pace >= ssp).length / all.length, middle: at(all, 0.5) }
    }), own = (iso3: string): number => 4 * Math.log(known({ iso3: iso3, name: 'gdp', year: 2024 })! / known({ iso3: iso3, name: 'gdp', year: 1999 })!)
    return `SSP2 gives Pakistan ${fixed(ssp, 1)}% a year to 2050. Of the countries of over a million people under $10,000 a person, ${percent(Math.min(...kept_.map(({ share }) => share)))} to ${percent(Math.max(...kept_.map(({ share }) => share)))} have kept such a pace for 25 years, by the year in which the span began (1974 to 1999); the middle one had ${fixed(Math.min(...kept_.map(({ middle }) => middle)), 1)}% to ${fixed(Math.max(...kept_.map(({ middle }) => middle)), 1)}%. From 1999 to 2024 it was ${list(['PAK', 'NGA', 'COD', 'BGD'].map((iso3) => `${fixed(own(iso3), 1)}% in ${countries.find((country) => country.iso3 === iso3)!.name.replace(/^DR Congo$/, 'the DR Congo')}`))}, and ${fixed(own('USA'), 1)}% in the United States, which SSP2 has at ${fixed(poorPace('USA').ssp, 1)}%.`
  },
  'poor.sentence': () => { const all = ['PAK', 'NGA', 'BGD', 'ETH'].map((iso3) => ({ name: countries.find((country) => country.iso3 === iso3)!.name, ...poorPace(iso3) })); return `To 2050 income grows here, AI included, by ${list(all.map(({ name, own, ssp }) => `${fixed(own, 1)}% a year in ${name} (${fixed(ssp, 1)}% in SSP2)`))}.` },
  'panels.rapid': () => { const shares = panels.filter((entry) => entry.asked !== '2022').map((entry) => entry.paths.explosive); return `${percent(Math.min(...shares))} to ${percent(Math.max(...shares))}` },
  /** Cases of next.md that a reader can look up on the site. */
  'odd.wars': () => list(['KEN', 'IDN', 'THA', 'TZA'].map((iso3) => `${countries.find((country) => country.iso3 === iso3)!.name} ${by2050(iso3, 'civil war')}`)),
  'odd.broken': () => list(['LBY', 'VEN'].map((iso3) => `${countries.find((country) => country.iso3 === iso3)!.name} ${by2050(iso3, 'civil war')}`)),
  'odd.korea': () => percent(behind.fights['KOR-PRK'][behind.years.indexOf(2050)] / behind.futures),
  'odd.quakes': () => list(['CAN', 'KAZ'].map((iso3) => `${percent(behind.disasters[`earthquake:${iso3}`][0] / behind.futures)} of futures in ${countries.find((country) => country.iso3 === iso3)!.name}`)),
  'conflict.sentence': () => `Hegre and others forecast ${others['conflict-2050'].value}% for 2050 from data to 2009, before the rise since 2010: ${percent(countries.filter((c) => c.civil > 0).length / countries.length)} of the ${countries.length} countries had one in 2025. The middle future has ${fixed(line({ of: 'conflict', year: 2050 })[1], 0)}%.`,
  'roads.sentence': () => { const money = (value: number): string => `$${n(Math.round(value / 1000) * 1000)}`; return `${Object.keys(roadNames).map((road) => `${road} ${money(roadOf([road]).income[1])}`).join(', ')}. In the futures of the site, where AGI comes by the end of 2027, it is ${money(ours.income[1])}. The richest country reaches $${n(Number((middle.richest[1] / 1e6).toPrecision(2)))} million in the middle future and $${n(Number((middle.richest[2] / 1e6).toPrecision(2)))} million in one in ten.` },

  // 16. Typed numbers: those the guide says nowhere else.
  'list.typed': () => {
    const said = saidInText()
    return typed.map(({ subject, rows }) => ({ subject: subject, rows: rows.filter((row) => row.told !== true && [...row.does.matchAll(/\{(\d+)/g)].some(([, which]) => !said.has(`${row.id ?? ''}.${Number(which)}`))) })).filter(({ rows }) => rows.length > 0).map(({ subject, rows }) => `**${subject}**\n\n${rows.map((row) => {
      const values = numbersOf({ row: row })
      return `- ${row.does.replace(/\{(\d+)(?::([^}]*))?\}/g, (_, which: string, form?: string) => { const value = values[Number(which)]; if (value === undefined) throw new Error(`“${row.does}” has no number ${which}`); return written({ value: value, form: form ?? '' }) })}.`
    }).join('\n')}`).join('\n\n')
  },
}
/** The typed numbers that the text of the guide shows, by a mark of its own or through a figure that reads them. */
function saidInText(): ReadonlySet<string> {
  const keys = new Set([...readFileSync('research/century/engine.md', 'utf8').matchAll(/<!--=(.+?)-->/g)].map(([, key]) => key)), said = new Set<string>()
  for (const key of keys) {
    const [path] = key.split(':'), [root, id, which = '0'] = path.split('.')
    if (root === 'code') said.add(`${id}.${which}`)
    else if (key in figures && key !== 'list.typed') for (const [, name, place = '0'] of figures[key].toString().matchAll(/code\('(\w+)'(?:, (\d+))?\)/g)) said.add(`${name}.${place}`)
  }
  return said
}

/** The text that belongs between a mark and its end, or null when the file that holds it lacks it. */
export function figure({ key }: { key: string }): string | null {
  if (key in figures) return figures[key]()
  const [path, form = ''] = key.split(':'), [root, ...steps] = path.split('.')
  if (root === 'code') return written({ value: typedNumber({ id: steps[0], at: Number(steps[1] ?? 0) }), form: form })
  if (!(root in roots)) throw new Error(`No figure ${key}: guide-figures.ts knows neither the name nor the file`)
  let value: unknown = roots[root]
  for (const [k, step] of steps.entries()) {
    value = (value as Record<string, unknown>)[step]
    // A file written by an older script may lack a whole part, such as the checks of middle.json.
    if (value === undefined) { if (root === 'middle' && steps[0] === 'checks' && checks === undefined) return null; throw new Error(`No figure ${key}: ${[root, ...steps.slice(0, k + 1)].join('.')} is missing`) }
  }
  if (typeof value !== 'number') throw new Error(`No figure ${key}: it is no number`)
  return written({ value: value, form: form })
}
/** Names of figures that no mark of the guide uses. */
export const unused = ({ keys }: { keys: ReadonlySet<string> }): string[] => Object.keys(figures).filter((key) => !keys.has(key))
