import { warmingFrom, warmingIn } from './climate.ts'
import { drawsOf } from './draws.ts'
import { agedOnly } from './engine.ts'
import type { Century, Setup, Start, StartCountry, Takeovers } from './setup.ts'
import { countedIn, recordedIn, simpleSoon, soonIds, span as threeYears, type SoonId } from './soon.ts'
import type { Group } from './widen.ts'

/** What really happened, one value a year from 1960 (scripts/century/start.py). `began` lists the fights between two states by the year they began, `wars` those that reached 1,000 battle deaths in a year, by the first such year. */
export type History = { from: number; countries: Record<string, Record<string, (number | null)[]>>; began: [number, string][]; wars: [number, string][] }

export const quantities = [
  { id: 'gdp', name: 'Income per person', log: true, last: 2025, unit: '' },
  { id: 'life', name: 'Life expectancy', log: false, last: 2023, unit: 'years' },
  { id: 'child', name: 'Child deaths', log: true, last: 2023, unit: '' },
  { id: 'fertility', name: 'Births per woman', log: false, last: 2023, unit: 'births' },
  { id: 'pop', name: 'Population', log: true, last: 2023, unit: '' },
  { id: 'co2', name: 'Carbon per person', log: true, last: 2025, unit: '' },
  { id: 'libdem', name: 'Liberal democracy', log: false, last: 2025, unit: 'of 1' },
] as const
export type Quantity = (typeof quantities)[number]['id']
/** The world's energy and oil in exajoules, the clean share of its power, year by year (energy.json; the last years may be missing). */
export type EnergyRecord = { from: number; energy: readonly (number | null)[]; oil: readonly (number | null)[]; clean: readonly (number | null)[]; rich: readonly { from: number; countries: number; fall: number; growth: number }[]; inside: { since: number; until: number; whole: number; inside: number }; /** What the rule of each past start makes of the incomes that came: the yearly fall of energy per output, in per cent, with energy alike at every income and with the whole of the fit, beside the one that came. */ fed?: readonly { from: number; until: number; countries: number; came: number; made: readonly [number, number] }[] }
/** The last year with a measure. The United Nations counts births, deaths and people up to 2023: its later years are a projection, not something that happened. */
export const lastMeasured = ({ id }: { id: Quantity }): number => quantities.find((entry) => entry.id === id)!.last

/** A country at peace when the run starts: the share of runs in which a conflict began, and what came. */
export type Risk = { iso3: string; name: string; chance: number; began: number | null; war: boolean; since?: number }
/**
 * Typical misses of the engine and of four simple forecasts: nothing changes, the trend goes on, every country moves at the typical pace, and
 * every country moves as fast as those that stood where it stands (`peers`). `cloud` is the miss of the engine's whole range (CRPS) and `inside`
 * how often its 80% range held the truth. `rival` holds both for the typical pace and `peer` for the pace of the peers, the two with a range.
 * `ages`, for people alone: the ages of the start go on, with births, lives and child deaths at the pace of the peers.
 * `since`, for income alone: every country grows by the average since 1870, which the engine reads at every start.
 * `lead`: how much closer the engine's middle is than the best of these, in other draws of the world's regions.
 * `shared`, no rival but a measure: every country grows at the engine's own pace of the world, half that average and half the last 30 years. What the engine knows of single countries is what it gains on this.
 */
export type Miss = { id: Quantity; countries: number; until: number; engine: number; still: number; trend: number; pace: number; peers: number; ages?: number; since?: number; /** Warming belongs to the world, not to a country. */ burnt?: never; shared?: number; cloud: number; inside: number; rival: { cloud: number; inside: number }; peer: { cloud: number; inside: number }; lead: Lead }
/** How well a chance sorts the countries where it happened from the others (`auc`), and how many saw it among the first it names (`top`), as many as really did. */
export type Sorting = { countries: number; happened: number; expected: number; auc: { engine: number; past: number; poor: number }; top: { engine: number; past: number; poor: number }; brier: { engine: number; flat: number } }
/** The engine's lead over the formula, and its range over 95 in 100 redraws of the world's regions. `behind` is the share of redraws where it does not lead. */
export type Lead = { gain: number; low: number; high: number; behind: number }
type Marks = { expected: number; auc: number; top: number; brier: number }
type Leads = { top: Lead; auc: Lead; brier: Lead }
/** The two ways to fit the formula of scripts/century/rival.py: one year at a time and held to 2025, or the whole span at once. The second has no window to learn from in the starts of 1980 and 1985. */
export type FormId = 'yearly' | 'whole'
/**
 * New conflicts, sorted by the engine and by the formula. `faced` holds the formula in each of its two forms. On every score the engine meets the better of the two: `form` names it, `rival` and `lead` hold its scores.
 * `tried` are the other versions of the formula. `cuts`: how many saw one among the first 10, 20 and so on that each names.
 */
export type Duel = Sorting & { form: Record<keyof Leads, FormId>; rival: Marks; faced: (Marks & { id: FormId; lead: Leads })[]; tried: { name: string; expected: number; auc: number; brier: number; lead: Lead }[]; cuts: { cut: number; engine: number; rival: number }[]; regions: number; redraws: number; lead: Leads }
/** A formula fitted on windows of some years from `since` on, and its chance of a new conflict by 2025, by country. */
export type Form = { since: number; window: number; years: number; began: number; base: number; weights: Record<string, number>; chances: Record<string, number> }
export type Forms = { yearly: Form; whole: Form | null; tried: Record<string, Form> }
/**
 * What the engine reads at a start from outside the record of the panel: the yearly growth of income since 1870 (`since`), with the pace of the world made of it (`shared`), and how carbon warms the world (IPCC 2021).
 */
export type Outside = { since: number; shared: number; climate: { sensitivity: number; each: number; most: number } }
export function outsideOf({ setup: { rates, numbers } }: { setup: Pick<Setup, 'rates' | 'numbers'> }): Outside {
  return { since: rates.growth.world.usual, shared: rates.growth.world.mean, climate: { sensitivity: numbers['warming-per-1000-gtco2'].value, each: numbers['warming-other-gases'].value, most: numbers['warming-other-gases-most'].value } }
}
/** The formulas of each start (rival.json). */
export type Rivals = Record<string, Forms>
/**
 * The four simple forecasts of a quantity, and one more for each of three that the engine tells from something the four do not read: `ages` for people, `since` for income, `burnt` for warming.
 * The rule behind it: a number from outside the record that sets where a line of the engine goes is given to one simple forecast too. There are two (`Outside`). The clean share of power reads none: its pace is half that of the ten years before.
 */
const common = ['still', 'trend', 'pace', 'peers'] as const
export const ruleIds = [...common, 'ages', 'since', 'burnt'] as const
export type Rule = (typeof ruleIds)[number]
type Common = (typeof common)[number]
/**
 * `un`: today's figure for the start, moved by the change that the United Nations then expected from their own (world/un-then.json). `printed`: the figure they printed. `start`: the record in the year of the start.
 * `rules`: what the simple forecasts of every country add up to. `rate`: as many events a year as over the 20 years before the start.
 */
export type Total = { id: string; name: string; unit: string; truth: number; low: number; middle: number; high: number; /** The miss of the whole range (CRPS). */ cloud?: number; start?: number; un?: number; printed?: number; rules?: Partial<Record<Rule, number>>; rate?: number }
/** A projection by the middle of each period it was printed for: billions of people, births per woman, years of life, child deaths in 1,000 births. */
export type Points = readonly (readonly [year: number, value: number])[]
/** The medium projection of the United Nations made in the year of a start, from its own first figure on. */
export type UnThen = { start: number; own: { people: Points | null; births: Points | null; life: Points | null; child: Points | null } }
/** The change that the United Nations expected in each country from the start to the last year of the record: a difference for births and life, a logarithm for people and child deaths (world/un-2000.json). */
export type UnCountries = { start: number; changes: Record<string, Partial<Record<Quantity, number>>> }
/** The world year by year from the start: the engine's 80% range and middle, and the record. */
export type Path = { id: string; name: string; unit: string; low: number[]; middle: number[]; high: number[]; truth: number[] }
/** One number of the first three years after the start, as the forecast of 2027 to 2029 asks it. `own`: the share of the runs that lie inside the range. `simple`: the rule made from the record before the start. The misses are those of the whole range (CRPS). */
export type Soon = { id: SoonId; truth: number; low: number; middle: number; high: number; miss: number; own: number; simple: { low: number; middle: number; high: number; miss: number } }
/** The same start with some of its corrections: the misses for the countries, the middles of the world totals and how many of them the ranges held, violence apart from the rest. */
export type Part = { id: string; runs: number; misses: Record<Quantity, { engine: number; cloud: number; inside: number }>; conflict: number; war: number; totals: Record<string, number>; held: Record<Group, number> | /** Of all totals together, in files written before. */ number }
export type Fan = { iso3: string; name: string; continent: string; lines: { id: Quantity; low: number[]; quarter: number[]; middle: number[]; threeQuarters: number[]; high: number[]; truth: (number | null)[] }[] }
export type Score = {
  from: number; to: number; runs: number
  quantities: Miss[]
  risk: Risk[]; conflict: Duel; war: Sorting
  /** At war already, so nothing new to forecast; and countries that were not yet states. */
  fighting: string[]; unborn: Risk[]
  /** The same sorting with the later states counted, to show what leaving them out changes. */
  withUnborn: Duel
  totals: Total[]; paths: Path[]; soon: Soon[]; fans: Fan[]
  /** The engine beside the United Nations country by country, where their projection has the countries. */
  un?: { id: Quantity; countries: number; engine: number; un: number }[]
  /** What the corrections learned from earlier starts do. */
  parts?: Part[]
  /** Which two states: the chance given to every pair that came to fight, and how many of the likeliest pairs did, beside a rule that names the pairs that fought most, each fight counting less the longer ago it began.
   * `brier`: the squared misses of the chances added over all pairs, of the engine, of that rule and of a forecast that nobody fights. */
  pairs: { came: { pair: string; year: number; chance: number; rank: number }[]; named: number; lately: number; brier?: { engine: number; lately: number; nobody: number } }
  /** Famines of 100,000 deaths or more that began after the start: the chance given to each country that had one, how many the runs expected, and how many of the likeliest countries had one, beside a rule that names the poorest. */
  famine: { until: number; came: { iso3: string; year: number; dead: number; chance: number; rank: number }[]; places: number; expected: number; range: [number, number]; dead: number; named: number; poorest: number }
  /** Rebels who took power in a country after the start, up to the last year of that record: how many did, how many the runs expected, and their 80% range. */
  takeovers: { until: number; came: number; expected: number; range: [number, number] }
  /** How long fighting inside countries lasts: the share of conflicts over within their first year, and the share of country-years at war that are still at war three years later. */
  lasts: Record<'brief' | 'stillWar', { truth: number; engine: number }>
  /** The engine's lead in Brier score once the formula is moved to the engine's own number of conflicts: what is left is skill at telling countries apart. */
  level: { gain: number }
  /** The truth inside the 80% range when the runs use the widths that make the futures from 2025. */
  asNow?: { id: Quantity; inside: number }[]
  /** What the first runs give, so that a test can check that this file comes from the committed engine. */
  first: { conflicts: number[]; people: number[] }
}
export type Replay = { runs: number; starts: Record<string, Score> }

const mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
/** One value of a sorted list, by its share of the way up. */
const step = (sorted: readonly number[], share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))]
const upTo = (sorted: readonly number[], share: number): number => sorted[Math.max(0, Math.ceil(sorted.length * share) - 1)]
const sort = (values: readonly number[]): number[] => [...values].sort((a, b) => a - b)
const short = (value: number): number => Number(value.toPrecision(4))

/** The record in the units of the engine: it holds million tonnes of carbon dioxide per country, the engine tonnes per person. */
export function valueOf({ history, iso3, name, year }: { history: History; iso3: string; name: string; year: number }): number | null {
  const country = history.countries[iso3]
  const value = country[name][year - history.from] ?? null
  // A country with people burns something: a zero, found in Kosovo and Timor-Leste before 2000, is a figure that is missing.
  return name === 'co2' && value !== null ? (value === 0 ? null : (value * 1e6) / (country.pop[year - history.from] ?? 1)) : value
}

/** The chance that a case that happened was given a higher chance than one that did not. */
export function auc({ cases }: { cases: readonly { chance: number; happened: boolean }[] }): number {
  const yes = cases.filter((entry) => entry.happened), no = cases.filter((entry) => !entry.happened)
  let wins = 0
  for (const a of yes) for (const b of no) wins += a.chance > b.chance ? 1 : a.chance === b.chance ? 0.5 : 0
  return wins / (yes.length * no.length)
}
/** Average squared distance between a chance and what came, 0 or 1. */
export const brier = ({ cases }: { cases: readonly { chance: number; happened: boolean }[] }): number => mean(cases.map((entry) => (entry.chance - Number(entry.happened)) ** 2))
/** Average distance between a cloud of forecasts and the truth, less half their distance from each other (CRPS). A larger cloud gains nothing by its size alone. */
export function crps({ sorted, truth }: { sorted: readonly number[]; truth: number }): number {
  const n = sorted.length
  let near = 0, apart = 0
  sorted.forEach((value, i) => { near += Math.abs(value - truth); apart += value * (2 * i - n + 1) })
  return near / n - apart / (n * Math.max(1, n - 1))
}
/** Whether the 80% range of a cloud holds the truth. */
export const holds = ({ sorted, truth }: { sorted: readonly number[]; truth: number }): boolean => truth >= step(sorted, 0.1) && truth <= upTo(sorted, 0.9)
/** Whether a printed range holds what came, its ends included. */
export const holdsIn = ({ truth, low, high }: { truth: number; low: number; high: number }): boolean => truth >= low && truth <= high
/** How much a country changed before the start, and over how many years. */
export type Move = { change: number; years: number }
/**
 * The fourth simple forecast, the only one with a range: a country moves at the typical pace, give or take what every country did beside that pace
 * before the start. These distances grow with the square root of time, as errors that follow no direction do.
 */
export const ranged = ({ now, pace, years, moves }: { now: number; pace: number; years: number; moves: readonly Move[] }): number[] =>
  sort(moves.map((move) => now + pace * years + (move.change - pace * move.years) * Math.sqrt(years / move.years)))
/** What a country did over some years before the start: where it stood, how much it changed, over how many years. */
export type Trail = Move & { before: number }
export type Line = { base: number; slope: number; /** How far each country's change lay from the line. */ strays: Move[] }
/** The pace of the peers: a country's yearly change as a straight line on where it stood before, one intercept and one slope for all countries. */
export function lineOf({ trails }: { trails: readonly Trail[] }): Line {
  const x = mean(trails.map((trail) => trail.before)), y = mean(trails.map((trail) => trail.change / trail.years))
  const slope = trails.reduce((sum, trail) => sum + (trail.before - x) * (trail.change / trail.years - y), 0) / trails.reduce((sum, trail) => sum + (trail.before - x) ** 2, 0), base = y - slope * x
  return { base: base, slope: slope, strays: trails.map((trail) => ({ change: trail.change - trail.years * (base + slope * trail.before), years: trail.years })) }
}
/** The line stepped forward each year, and its range: what the line missed before the start, growing with the square root of time. */
export function lined({ line, now, years, bounded }: { line: Line; now: number; years: number; bounded: (value: number) => number }): { middle: number; sorted: number[] } {
  let middle = now
  for (let year = 0; year < years; year++) middle = bounded(middle + line.base + line.slope * middle)
  return { middle: middle, sorted: sort(line.strays.map((stray) => bounded(middle + stray.change * Math.sqrt(years / stray.years)))) }
}
/** A projection between the years it was printed for, by a straight line. The last line goes on beyond them. */
export function pointAt({ points, year }: { points: Points; year: number }): number {
  const after = points.findIndex(([when]) => when >= year), next = after === -1 ? points.length - 1 : Math.max(1, after), [[early, first], [late, second]] = [points[next - 1], points[next]]
  return first + ((second - first) * (year - early)) / (late - early)
}
/** How a path went: years inside, below and above the 80% range, and the average miss of the middle beside "nothing changes". */
export function walked({ path }: { path: Path }): { years: number; inside: number; below: number; above: number; miss: number; still: number } {
  const after = path.truth.map((truth, k) => ({ truth: truth, low: path.low[k], middle: path.middle[k], high: path.high[k] })).slice(1)
  const below = after.filter((year) => year.truth < year.low).length, above = after.filter((year) => year.truth > year.high).length
  return { years: after.length, inside: after.length - below - above, below: below, above: above, miss: mean(after.map((year) => Math.abs(year.middle - year.truth))), still: mean(after.map((year) => Math.abs(path.truth[0] - year.truth))) }
}
/** Of the first countries a forecast names, how many saw a conflict. */
export const hits = ({ cases, cut }: { cases: readonly { chance: number; happened: boolean }[]; cut: number }): number => [...cases].sort((a, b) => b.chance - a.chance).slice(0, cut).filter((entry) => entry.happened).length

const redraws = 4000
const cuts = [10, 20, 25, 30, 35, 40, 50]
/** What the lead would be in other worlds: the regions are drawn again with replacement, each with all its countries. Neighbours share their wars, so countries are not separate cases. */
function leadOf({ cases, measure }: { cases: readonly { region: string; engine: number; rival: number; happened: boolean }[]; measure: (chances: readonly { chance: number; happened: boolean }[]) => number }): Lead {
  const regions = [...Map.groupBy(cases, (entry) => entry.region).values()]
  const gain = (rows: typeof cases): number => measure(rows.map((entry) => ({ chance: entry.engine, happened: entry.happened }))) - measure(rows.map((entry) => ({ chance: entry.rival, happened: entry.happened })))
  const draws = drawsOf({ seed: 0 })
  const again = sort(Array.from({ length: redraws }, (_, turn) => gain(regions.flatMap((_, k) => regions[Math.floor(regions.length * draws.uniform('regions', k, turn))]))).filter(Number.isFinite))
  return { gain: short(gain(cases)), low: short(step(again, 0.025)), high: short(upTo(again, 0.975)), behind: short(mean(again.map((value) => Number(value <= 0)))) }
}
/** The same for the misses of the middle: how much closer the engine comes than a simple forecast, on average over countries. */
function closerBy({ cases }: { cases: readonly { region: string; engine: number; rule: number }[] }): Lead {
  const regions = [...Map.groupBy(cases, (entry) => entry.region).values()].map((rows) => ({ rows: rows.length, gain: rows.reduce((sum, entry) => sum + entry.rule - entry.engine, 0) }))
  const gain = (drawn: typeof regions): number => drawn.reduce((sum, entry) => sum + entry.gain, 0) / drawn.reduce((sum, entry) => sum + entry.rows, 0)
  const draws = drawsOf({ seed: 0 }), again = sort(Array.from({ length: redraws }, (_, turn) => gain(regions.map((_, k) => regions[Math.floor(regions.length * draws.uniform('regions', k, turn))]))))
  return { gain: short(gain(regions)), low: short(step(again, 0.025)), high: short(upTo(again, 0.975)), behind: short(mean(again.map((value) => Number(value <= 0)))) }
}

const continents: Record<string, string> = { Africa: 'Africa', America: 'the Americas', Caribbean: 'the Americas', Asia: 'Asia', Europe: 'Europe' }
export const continentOf = ({ region }: { region: string }): string => continents[region.split(' ').at(-1) ?? ''] ?? 'Oceania'

const bins = [0, 0.15, 0.3, 0.5, 0.7, 1.01]
/** Of the countries given about the same chance, how many saw it. */
export function calibration({ risk }: { risk: readonly Pick<Risk, 'chance' | 'began'>[] }): { from: number; to: number; countries: number; chance: number; happened: number }[] {
  return bins.slice(1).flatMap((to, at) => {
    const inside = risk.filter((entry) => entry.chance >= bins[at] && entry.chance < to)
    return inside.length === 0 ? [] : [{ from: bins[at], to: Math.min(1, to), countries: inside.length, chance: mean(inside.map((entry) => entry.chance)), happened: inside.filter((entry) => entry.began !== null).length }]
  })
}
/** What surprised the engine: conflicts it gave less than even odds, and countries it gave more than even odds where none came. */
export function surprises({ risk }: { risk: readonly Risk[] }): { unseen: Risk[]; silent: Risk[] } {
  return {
    unseen: risk.filter((entry) => entry.began !== null && entry.chance < 0.5).sort((a, b) => a.chance - b.chance),
    silent: risk.filter((entry) => entry.began === null && entry.chance > 0.5).sort((a, b) => b.chance - a.chance),
  }
}

/**
 * The simple rules for what the record keeps of the world alone, such as its energy. No country has a pace of its own there, so two rules are left: the last value stays, or the change
 * of the years before the start repeats. `before` stands `back` years before the start, `now` at it. The forecast is for `ahead` years after it.
 */
export function alone({ before, now, back, ahead, log }: { before: number; now: number; back: number; ahead: number; log: boolean }): { still: number; trend: number } {
  return { still: now, trend: log ? now * (now / before) ** (ahead / back) : now + ((now - before) * ahead) / back }
}
/** Famines of 100,000 deaths or more: country, first year, last year, deaths (famines.json). `last` is the last year of the record. */
export type Famines = { last: number; began: [string, number, number, number][] }
/** The simple forecasts of every country, read off the record up to the start and nothing later: `guessed` those of each quantity, `agesOn` the one that knows how old a people is. */
export function guessesOf({ start, history }: { start: Start; history: History }) {
  const from = start.year, countries = start.countries
  const at = (iso3: string, name: string, year: number): number | null => valueOf({ history: history, iso3: iso3, name: name, year: year })

  /** The simple forecasts of one quantity, in its own scale: a logarithm for some. */
  const simpleOf = (quantity: (typeof quantities)[number]) => {
    const f = (value: number): number => (quantity.log ? Math.log(Math.max(1e-6, value)) : value)
    /** How much a country changed over the 20 years before the start, or over 10 where the record is shorter. */
    const moveOf = (iso3: string): Trail | null => {
      const now = at(iso3, quantity.id, from)
      const back = at(iso3, quantity.id, from - 20) !== null ? 20 : 10
      const before = at(iso3, quantity.id, from - back)
      return now === null || before === null ? null : { before: f(before), change: f(now) - f(before), years: back }
    }
    const moves = countries.map(({ iso3 }) => moveOf(iso3)).filter((move) => move !== null), line = lineOf({ trails: moves })
    const typical = step(sort(moves.map((move) => move.change / move.years)), 0.5)
    /** Democracy has no typical direction: there the rival with a range expects no change. */
    const drift = quantity.id === 'libdem' ? 0 : typical
    const bounded = (value: number): number => (quantity.id === 'libdem' ? Math.min(1, Math.max(0, value)) : quantity.id === 'fertility' ? Math.max(0.8, value) : value)
    /** What each rule expects of a country after some years, or none where the record of the start is missing. */
    const rules = (iso3: string, ahead: number): Record<Common, number> | null => {
      const now = at(iso3, quantity.id, from), own = moveOf(iso3)
      return now === null ? null : {
        still: f(now), trend: bounded(f(now) + (own === null ? 0 : own.change / own.years) * ahead), pace: bounded(f(now) + typical * ahead),
        peers: lined({ line: line, now: f(now), years: ahead, bounded: bounded }).middle,
      }
    }
    return { f: f, moves: moves, line: line, drift: drift, bounded: bounded, rules: rules }
  }
  const guessed = Object.fromEntries(quantities.map((quantity) => [quantity.id, simpleOf(quantity)])) as Record<Quantity, ReturnType<typeof simpleOf>>
  /**
   * The simple forecast of people that knows their ages, as a logarithm: born, aged and dying as in the engine, with births, lives and child deaths at the pace of the peers. As many come or go each year, per person, as over the
   * ten years before the start.
   */
  const agesOn = (entry: StartCountry, ahead: number): number | null => {
    const now = at(entry.iso3, 'pop', from), at0 = (['fertility', 'child', 'life'] as const).map((id) => guessed[id].rules(entry.iso3, 1))
    if (now === null || at0.includes(null) || start.people === undefined) return null
    const told = (year: number): { fertility: number; child: number; life: number } => ({ fertility: guessed.fertility.rules(entry.iso3, year)!.peers, child: Math.exp(guessed.child.rules(entry.iso3, year)!.peers), life: Math.min(90, guessed.life.rules(entry.iso3, year)!.peers) })
    const counted = agedOnly({ entry: entry, people: start.people, years: ahead, moves: (entry.migration ?? 0) / 1000, told: told }).reduce((all, value) => all + value, 0)
    return Math.log((now * counted) / (1000 * entry.ages.reduce((all, value) => all + value, 0)))
  }
  return { guessed: guessed, agesOn: agesOn }
}
/** Every score of one start, from its runs and the record. The simple forecasts know the record up to the start and nothing else, but for the two that share what the engine reads from outside it. */
export function scoreOf({ start, runs, history, rival, to, past, un, unCountries, famines, takeovers, energy, outside }: { start: Start; runs: readonly Century[]; history: History; rival: Forms; to: number; past: Readonly<Record<string, number>>; un?: UnThen; unCountries?: UnCountries; famines: Famines; takeovers: Takeovers; energy: EnergyRecord; outside: Outside }): Score {
  const from = start.year, years = to - from
  const countries = start.countries
  const count = countries.length
  const at = (iso3: string, name: string, year: number): number | null => valueOf({ history: history, iso3: iso3, name: name, year: year })
  const { guessed, agesOn } = guessesOf({ start: start, history: history })
  const misses = quantities.map((quantity): Miss => {
    const { f, moves, line, drift, bounded, rules } = guessed[quantity.id]
    const engine: number[] = [], still: number[] = [], trend: number[] = [], pace: number[] = [], peers: number[] = [], ages: number[] = [], since: number[] = [], shared: number[] = [], cloud: number[] = [], theirs: number[] = [], lines: number[] = [], regions: string[] = []
    let inside = 0, held = 0, kept = 0
    countries.forEach((entry, i) => {
      const { iso3, region } = entry
      let until = Math.min(to, quantity.last)
      while (until > quantity.last - 3 && at(iso3, quantity.id, until) === null) until--
      const truth = at(iso3, quantity.id, until), now = at(iso3, quantity.id, from)
      if (truth === null || now === null) return
      const sorted = sort(runs.map((run) => f(run.series[quantity.id][(until - from) * count + i])))
      const rule = rules(iso3, until - from)!
      const guesses = ranged({ now: f(now), pace: drift, years: until - from, moves: moves }).map(bounded)
      regions.push(region)
      engine.push(Math.abs(step(sorted, 0.5) - f(truth)))
      still.push(Math.abs(rule.still - f(truth)))
      trend.push(Math.abs(rule.trend - f(truth)))
      pace.push(Math.abs(rule.pace - f(truth)))
      peers.push(Math.abs(rule.peers - f(truth)))
      const aged = quantity.id === 'pop' ? agesOn(entry, until - from) : null
      if (aged !== null) ages.push(Math.abs(aged - f(truth)))
      if (quantity.id === 'gdp') for (const [misses, pace] of [[since, outside.since], [shared, outside.shared]] as const) misses.push(Math.abs(f(now) + pace * (until - from) - f(truth)))
      const peer = lined({ line: line, now: f(now), years: until - from, bounded: bounded })
      cloud.push(crps({ sorted: sorted, truth: f(truth) }))
      lines.push(crps({ sorted: peer.sorted, truth: f(truth) }))
      kept += Number(holds({ sorted: peer.sorted, truth: f(truth) }))
      theirs.push(crps({ sorted: guesses, truth: f(truth) }))
      inside += Number(holds({ sorted: sorted, truth: f(truth) }))
      held += Number(holds({ sorted: guesses, truth: f(truth) }))
    })
    const best = [still, trend, pace, peers, ...(ages.length === engine.length ? [ages] : []), ...(since.length === engine.length ? [since] : [])].reduce((least, rule) => (mean(rule) < mean(least) ? rule : least))
    return { id: quantity.id, countries: engine.length, until: Math.min(to, quantity.last), engine: short(mean(engine)), still: short(mean(still)), trend: short(mean(trend)), pace: short(mean(pace)), peers: short(mean(peers)), ...(ages.length === engine.length ? { ages: short(mean(ages)) } : {}), ...(since.length === engine.length ? { since: short(mean(since)), shared: short(mean(shared)) } : {}), cloud: short(mean(cloud)), inside: short(inside / engine.length), rival: { cloud: short(mean(theirs)), inside: short(held / engine.length) }, peer: { cloud: short(mean(lines)), inside: short(kept / engine.length) }, lead: closerBy({ cases: engine.map((miss, k) => ({ region: regions[k], engine: miss, rule: best[k] })) }) }
  })

  // Fighting inside countries: 0 none, 1 from 25 battle deaths a year, 2 from 1,000.
  const span = Array.from({ length: years }, (_, k) => k + 1)
  const now = countries.map(({ iso3 }) => at(iso3, 'civil', from) ?? 0)
  const truth = countries.map(({ iso3 }) => span.map((k) => at(iso3, 'civil', from + k) ?? 0))
  const simulated = countries.map((_, i) => runs.map((run) => span.map((k) => run.series.civil[k * count + i])))
  const record = countries.map(({ iso3 }) => Array.from({ length: Math.min(20, from - 1960) }, (_, k) => at(iso3, 'civil', from - k) ?? 0))
  const share = (rows: readonly number[][], floor: number): number => mean(rows.map((row) => Number(row.some((value) => value >= floor))))
  const riskOf = (entry: StartCountry, i: number): Risk => {
    const first = truth[i].findIndex((value) => value > 0)
    return { iso3: entry.iso3, name: entry.name, chance: short(share(simulated[i], 1)), began: first === -1 ? null : from + 1 + first, war: truth[i].includes(2), ...(entry.since === undefined ? {} : { since: entry.since }) }
  }
  /** Ties go to the poorer country. */
  const poorerFirst = <Row extends { chance: number; gdp: number }>(rows: readonly Row[]): Row[] => [...rows].sort((a, b) => b.chance - a.chance || a.gdp - b.gdp)
  const sorting = ({ rows, floor }: { rows: readonly number[]; floor: number }): Sorting => {
    const happened = rows.map((i) => truth[i].some((value) => value >= floor))
    const chances = {
      engine: rows.map((i) => share(simulated[i], floor)),
      past: rows.map((i) => mean(record[i].map((value) => Number(value >= floor)))),
      poor: rows.map((i) => -countries[i].gdp),
    }
    const cases = (chance: readonly number[]): { chance: number; happened: boolean }[] => chance.map((value, k) => ({ chance: value, happened: happened[k] }))
    const top = (chance: readonly number[]): number => hits({ cases: poorerFirst(cases(chance).map((entry, k) => ({ ...entry, gdp: countries[rows[k]].gdp }))), cut: happened.filter(Boolean).length })
    const rate = mean(happened.map(Number))
    return {
      countries: rows.length, happened: happened.filter(Boolean).length, expected: short(chances.engine.reduce((sum, value) => sum + value, 0)),
      auc: { engine: short(auc({ cases: cases(chances.engine) })), past: short(auc({ cases: cases(chances.past) })), poor: short(auc({ cases: cases(chances.poor) })) },
      top: { engine: top(chances.engine), past: top(chances.past), poor: top(chances.poor) },
      brier: { engine: short(brier({ cases: cases(chances.engine) })), flat: short(rate * (1 - rate)) },
    }
  }
  const duel = ({ rows }: { rows: readonly number[] }): Duel => {
    const among = rows.map((i) => ({ iso3: countries[i].iso3, region: countries[i].region, gdp: countries[i].gdp, engine: share(simulated[i], 1), happened: truth[i].some((value) => value > 0) })).sort((a, b) => a.gdp - b.gdp)
    const against = (form: Form) => among.map((entry) => ({ ...entry, rival: form.chances[entry.iso3] })), chancesOf = (form: Form) => among.map((entry) => ({ chance: form.chances[entry.iso3], happened: entry.happened }))
    const ours = among.map((entry) => ({ chance: entry.engine, happened: entry.happened })), came = among.filter((entry) => entry.happened).length
    /** The share of the conflicts found among as many countries as there were conflicts. */
    const found = (chances: readonly { chance: number; happened: boolean }[]): number => { const cut = chances.filter((entry) => entry.happened).length; return hits({ cases: chances, cut: cut }) / cut }
    const near = (chances: readonly { chance: number; happened: boolean }[]): number => -brier({ cases: chances }), summed = (form: Form): number => short(chancesOf(form).reduce((sum, entry) => sum + entry.chance, 0))
    const faced = (['yearly', 'whole'] as const).flatMap((id): Duel['faced'] => {
      const form = rival[id]
      if (form === null) return []
      const theirs = chancesOf(form), cases = against(form)
      return [{
        id: id, expected: summed(form), auc: short(auc({ cases: theirs })), top: hits({ cases: theirs, cut: came }), brier: short(brier({ cases: theirs })),
        lead: { top: leadOf({ cases: cases, measure: found }), auc: leadOf({ cases: cases, measure: (chances) => auc({ cases: chances }) }), brier: leadOf({ cases: cases, measure: near }) },
      }]
    })
    /** The better of the two on one score: more is better, or less for the size of the chances. */
    const better = (score: keyof Leads): Duel['faced'][number] => faced.reduce((best, entry) => ((score === 'brier' ? entry.brier < best.brier : entry[score] > best[score]) ? entry : best))
    const [top, order, size] = [better('top'), better('auc'), better('brier')]
    return {
      ...sorting({ rows: rows, floor: 1 }), form: { top: top.id, auc: order.id, brier: size.id }, rival: { expected: size.expected, auc: order.auc, top: top.top, brier: size.brier }, faced: faced,
      tried: Object.entries(rival.tried).map(([name, form]) => ({ name: name, expected: summed(form), auc: short(auc({ cases: chancesOf(form) })), brier: short(brier({ cases: chancesOf(form) })), lead: leadOf({ cases: against(form), measure: near }) })),
      cuts: cuts.map((cut) => ({ cut: cut, engine: hits({ cases: ours, cut: cut }), rival: Math.max(...faced.map(({ id }) => hits({ cases: chancesOf(rival[id]!), cut: cut }))) })),
      regions: new Set(among.map((entry) => entry.region)).size, redraws: redraws, lead: { top: top.lead.top, auc: order.lead.auc, brier: size.lead.brier },
    }
  }
  /** The formula moved up or down in log-odds until it expects as many conflicts as the engine. */
  const levelled = ({ rows, form }: { rows: readonly number[]; form: FormId }): number => {
    const ours = rows.map((i) => share(simulated[i], 1)), theirs = rows.map((i) => Math.min(0.999, Math.max(0.001, rival[form]!.chances[countries[i].iso3]))), wanted = ours.reduce((a, b) => a + b, 0)
    const moved = (by: number): number[] => theirs.map((chance) => 1 / (1 + Math.exp(-(Math.log(chance / (1 - chance)) + by))))
    let low = -6, high = 6
    for (let turn = 0; turn < 50; turn++) { const middle = (low + high) / 2; if (moved(middle).reduce((a, b) => a + b, 0) > wanted) high = middle; else low = middle }
    const cases = (chances: readonly number[]): { chance: number; happened: boolean }[] => chances.map((chance, k) => ({ chance: chance, happened: truth[rows[k]].some((value) => value > 0) }))
    return short(brier({ cases: cases(moved(low)) }) - brier({ cases: cases(ours) }))
  }
  const all = countries.map((_, i) => i)
  const states = all.filter((i) => countries[i].since === undefined)
  const calm = states.filter((i) => now[i] === 0)

  // World totals. Money and carbon count the same countries in the runs and in the record.
  const begins = (row: readonly number[], first: number): number => row.filter((value, k) => value > 0 && (k === 0 ? first : row[k - 1]) === 0).length
  const has = (name: string, year: number): number[] => all.filter((i) => at(countries[i].iso3, name, year) !== null)
  const sum = (rows: readonly number[], value: (i: number) => number): number => rows.reduce((total, i) => total + value(i), 0)
  const peopleYear = Math.min(to, lastMeasured({ id: 'pop' }))
  /** The average of a measure in its last year: over people, and for child deaths over births, as people times births per woman. */
  const average = (id: Quantity): [number, number[]] => {
    const year = Math.min(to, lastMeasured({ id: id })), rows = has(id, year), row = (year - from) * count
    const over = (value: (name: Quantity, i: number) => number): number => {
      const weight = (i: number): number => value('pop', i) * (id === 'child' ? value('fertility', i) : 1)
      return sum(rows, (i) => weight(i) * value(id, i)) / sum(rows, weight)
    }
    return [over((name, i) => at(countries[i].iso3, name, year)!), runs.map((run) => over((name, i) => run.series[name][row + i]))]
  }
  /** The same average in the record of any year. */
  const averageIn = (id: 'gdp' | 'life' | 'fertility' | 'child', year: number): number => {
    const rows = has(id, year), weight = (i: number): number => at(countries[i].iso3, 'pop', year)! * (id === 'child' ? at(countries[i].iso3, 'fertility', year)! : 1)
    return sum(rows, (i) => weight(i) * at(countries[i].iso3, id, year)!) / sum(rows, weight)
  }
  const healthYear = Math.min(to, lastMeasured({ id: 'life' }))
  /** Democracy of the world: the plain average of the scores, one country as much as another. */
  const scored = all.filter((i) => Array.from({ length: years + 1 }, (_, k) => from + k).every((year) => at(countries[i].iso3, 'libdem', year) !== null))
  const freely = (value: (i: number) => number): number => sum(scored, value) / scored.length
  /** What the simple forecasts of every country add up to: a sum, or an average weighted by the people and births that the same rule expects. */
  const ruled = (id: 'people' | 'income' | 'life' | 'births' | 'child' | 'carbon'): Partial<Record<Rule, number>> => {
    const name = ({ people: 'pop', income: 'gdp', life: 'life', births: 'fertility', child: 'child', carbon: 'co2' } as const)[id], year = Math.min(to, lastMeasured({ id: name })), rows = has(name, year)
    const back = (what: Quantity, i: number, rule: Common): number => { const value = guessed[what].rules(countries[i].iso3, year - from); return value === null ? NaN : quantities.find((entry) => entry.id === what)!.log ? Math.exp(value[rule]) : value[rule] }
    const aged = id === 'people' ? rows.map((i) => agesOn(countries[i], year - from)) : [null]
    const five = aged.includes(null) ? {} : { ages: short(sum(aged.map((_, k) => k), (k) => Math.exp(aged[k]!)) / 1e9) }
    // Every country at one pace: the average of the start grows by it, the people of each country keeping their share.
    const old = id === 'income' ? { since: short((sum(rows, (i) => at(countries[i].iso3, 'pop', from)! * at(countries[i].iso3, 'gdp', from)!) / sum(rows, (i) => at(countries[i].iso3, 'pop', from)!)) * Math.exp(outside.since * (year - from))) } : {}
    return { ...Object.fromEntries(common.map((rule) => {
      const all = rows.flatMap((i) => { const people = back('pop', i, rule), value = name === 'pop' ? 1 : back(name, i, rule), weight = people * (id === 'child' ? back('fertility', i, rule) : 1); return Number.isNaN(weight * value) ? [] : [{ weight: weight, value: value }] })
      const total = all.reduce((sum, entry) => sum + entry.weight * entry.value, 0)
      return [rule, short(id === 'people' || id === 'carbon' ? total / 1e9 : total / all.reduce((sum, entry) => sum + entry.weight, 0))]
    })), ...five, ...old }
  }
  const burning = has('co2', to)
  const total = (id: string, name: string, unit: string, happened: number, cloud: number[]): Total => {
    const sorted = sort(cloud)
    return { id: id, name: name, unit: unit, truth: short(happened), low: short(step(sorted, 0.1)), middle: short(step(sorted, 0.5)), high: short(upTo(sorted, 0.9)), cloud: short(crps({ sorted: sorted, truth: happened })) }
  }
  const events = (run: Century, types: readonly string[]): number => run.events.filter((event) => types.includes(event.type)).length
  /**
   * The United Nations on like terms: today's figure for the start, moved by the change they then expected from their own figure. Their first figures were as wrong as
   * anyone's in that year, and the engine starts from today's. People and child deaths move by a ratio, births and years of life by a difference. Every figure is that of the middle of the year.
   */
  const then = { people: 'pop', births: 'fertility', life: 'life', child: 'child' } as const
  const printed = (id: string): number | undefined => { const points = id in then ? un?.own[id as keyof typeof then] : null; return points ? pointAt({ points: points, year: Math.min(to, lastMeasured({ id: then[id as keyof typeof then] })) + 0.5 }) : undefined }
  const moved = (id: string, start: number): number | undefined => {
    const last = printed(id)
    if (last === undefined) return undefined
    const first = pointAt({ points: un!.own[id as keyof typeof then]!, year: from + 0.5 })
    return id === 'people' || id === 'child' ? (start * last) / first : start + last - first
  }
  /** Events counted over the 20 years before the start, or the years there are, at the same rate over the years of the run. */
  const before = Math.min(20, from - history.from), earlier = Array.from({ length: before }, (_, k) => from - before + 1 + k)
  const lately = (counted: number): number => short((counted * years) / before)
  const calmed = countries.map(({ iso3 }) => earlier.map((year) => at(iso3, 'civil', year) ?? 0)), first = countries.map(({ iso3 }) => at(iso3, 'civil', from - before) ?? 0)
  const rates: Record<string, number> = {
    conflicts: lately(sum(all, (i) => begins(calmed[i], first[i]))), war: lately(calmed.flat().filter((value) => value === 2).length), coups: lately(sum(all, (i) => earlier.filter((year) => (at(countries[i].iso3, 'coups', year) ?? 0) > 0).length)),
    states: lately(history.began.filter(([year]) => year > from - before && year <= from).length), stateWars: lately(warsBetween({ history: history, from: from - before, to: from })), now: all.filter((i) => now[i] > 0).length,
  }
  // Energy and oil count against the record of the year of the start; the clean share is that of the engine's own countries, which gives the record of that year back.
  const known = (id: 'energy' | 'oil' | 'clean', year: number): number | null => energy[id][year - energy.from] ?? null
  const lastOf = (id: 'energy' | 'oil' | 'clean'): number => Math.max(...Array.from({ length: years + 1 }, (_, k) => from + k).filter((year) => known(id, year) !== null))
  const powered = ([['energy', 'World energy', 'exajoules', (run: Century, k: number): number => run.world[k].asked * known('energy', from)!], ['oil', 'World oil', 'exajoules', (run: Century, k: number): number => run.world[k].oil * known('oil', from)!],
    ['clean', 'Clean share of power', '%', (run: Century, k: number): number => run.world[k].cleanEnergy * 100]] as const).map(([id, name, unit, run]) => ({ id: id, name: name, unit: unit, run: run, last: lastOf(id), record: (year: number): number => known(id, year)! * (id === 'clean' ? 100 : 1) }))
  const starting: Record<string, number> = { now: all.filter((i) => now[i] > 0).length, people: sum(all, (i) => at(countries[i].iso3, 'pop', from) ?? 0) / 1e9 }
  for (const [id, name] of [['income', 'gdp'], ['life', 'life'], ['births', 'fertility'], ['child', 'child']] as const) starting[id] = averageIn(name, from)
  for (const { id, record } of powered) starting[id] = record(from)
  starting.warming = warmingIn(from)
  starting.democracy = freely((i) => at(countries[i].iso3, 'libdem', from)!)
  /** What the record keeps of the world alone meets the two rules that need no countries, over the 20 years before the start or the years there are. */
  const single: Record<string, { last: number; log: boolean; at: (year: number) => number }> = { ...Object.fromEntries(powered.map(({ id, last, record }) => [id, { last: last, log: id !== 'clean', at: record }])), warming: { last: to, log: false, at: warmingIn } }
  const aloneOf = (id: string): Partial<Record<Rule, number>> | undefined => {
    const { last, log, at: record } = single[id] ?? { last: to, log: false, at: () => NaN }, since = Array.from({ length: 21 }, (_, k) => from - 20 + k).find((year) => year < from && record(year) > 0)
    if (since === undefined) return undefined
    const { still, trend } = alone({ before: record(since), now: record(from), back: from - since, ahead: last - from, log: log }), { sensitivity, each, most } = outside.climate
    // As much carbon every year as in the year of the start, warming the world as the engine has it.
    const burnt = id === 'warming' ? { burnt: short(record(from) + warmingFrom({ carbon: runs[0].world[0].net * (last - from), years: last - from, sensitivity: sensitivity, others: { each: each, most: most, luck: 0 } })) } : {}
    return { still: short(still), trend: short(trend), ...burnt }
  }
  const totals = [
    total('conflicts', 'New conflicts inside countries', '', sum(all, (i) => begins(truth[i], now[i])), runs.map((_, r) => sum(all, (i) => begins(simulated[i][r], now[i])))),
    total('countries', 'Countries where a conflict began or came back', '', all.filter((i) => begins(truth[i], now[i]) > 0).length, runs.map((_, r) => all.filter((i) => begins(simulated[i][r], now[i]) > 0).length)),
    total('now', `Countries with a conflict inside in ${to}`, '', all.filter((i) => truth[i].at(-1)! > 0).length, runs.map((_, r) => all.filter((i) => simulated[i][r].at(-1)! > 0).length)),
    total('war', 'Years of civil war', 'all countries added up', truth.flat().filter((value) => value === 2).length, runs.map((_, r) => sum(all, (i) => simulated[i][r].filter((value) => value === 2).length))),
    total('coups', 'Coups tried', '', sum(all, (i) => span.filter((k) => (at(countries[i].iso3, 'coups', from + k) ?? 0) > 0).length), runs.map((run) => events(run, ['coup', 'coup-failed']))),
    total('states', 'New fights between two states', '', history.began.filter(([year]) => year > from && year <= to).length, runs.map((run) => events(run, ['clash', 'interstate-war']))),
    total('stateWars', 'New wars between two states, 1,000 killed in a year', '', warsBetween({ history: history, from: from, to: to }), runs.map((run) => events(run, ['interstate-war', 'interstate-rise']))),
    total('people', `People in ${peopleYear}`, 'billion', sum(all, (i) => at(countries[i].iso3, 'pop', peopleYear) ?? 0) / 1e9, runs.map((run) => run.world[peopleYear - from].pop / 1e9)),
    total('income', `Income per person in ${to}`, '$', ...average('gdp')),
    total('life', `Life expectancy in ${healthYear}`, 'years', ...average('life')),
    total('births', `Births per woman in ${healthYear}`, 'births', ...average('fertility')),
    total('child', `Child deaths in ${healthYear}`, 'in 1,000 births', ...average('child')),
    total('democracy', `Liberal democracy in ${to}, average of all countries`, 'of 1', freely((i) => at(countries[i].iso3, 'libdem', to)!), runs.map((run) => freely((i) => run.series.libdem[(to - from) * count + i]))),
    total('carbon', `Carbon dioxide in ${to}`, 'billion tonnes', sum(burning, (i) => at(countries[i].iso3, 'pop', to)! * at(countries[i].iso3, 'co2', to)!) / 1e9, runs.map((run) => { const row = (to - from) * count; return sum(burning, (i) => run.series.pop[row + i] * run.series.co2[row + i]) / 1e9 })),
    ...powered.map(({ id, name, unit, run, last, record }) => total(id, `${name} in ${last}`, unit, record(last), runs.map((entry) => run(entry, last - from)))),
    total('warming', `Warming since 1850 to 1900 in ${to}`, '°C', warmingIn(to), runs.map((run) => run.world[to - from].warming)),
  ].map((entry): Total => {
    const start = starting[entry.id], own = start === undefined ? undefined : moved(entry.id, start)
    const id = entry.id, rules = id === 'people' || id === 'income' || id === 'life' || id === 'births' || id === 'child' || id === 'carbon' ? ruled(id)
      : id === 'democracy' ? Object.fromEntries(common.map((rule) => [rule, short(freely((i) => guessed.libdem.rules(countries[i].iso3, to - from)![rule]))])) : aloneOf(id)
    return { ...entry, ...(start === undefined ? {} : { start: short(start) }), ...(own === undefined ? {} : { un: short(own), printed: short(printed(entry.id)!) }), ...(rules === undefined ? {} : { rules: rules }), ...(rates[id] === undefined ? {} : { rate: rates[id] }) }
  })

  // The world year by year. Every average is taken over the countries with a figure in every year.
  const pathOf = ({ id, name, unit, last, record, run }: { id: string; name: string; unit: string; last: number; record: (k: number) => number; run: (r: number, k: number) => number }): Path => {
    const steps = Array.from({ length: Math.min(to, last) - from + 1 }, (_, k) => k), clouds = steps.map((k) => sort(runs.map((_, r) => run(r, k))))
    return { id: id, name: name, unit: unit, low: clouds.map((cloud) => short(step(cloud, 0.1))), middle: clouds.map((cloud) => short(step(cloud, 0.5))), high: clouds.map((cloud) => short(upTo(cloud, 0.9))), truth: steps.map((k) => short(record(k))) }
  }
  const measured = ({ id, name, unit, of }: { id: string; name: string; unit: string; of: 'gdp' | 'life' | 'fertility' | 'child' }): Path => {
    const last = lastMeasured({ id: of }), rows = all.filter((i) => Array.from({ length: Math.min(to, last) - from + 1 }, (_, k) => from + k).every((year) => at(countries[i].iso3, of, year) !== null))
    const over = (value: (name: Quantity, i: number) => number): number => { const weight = (i: number): number => value('pop', i) * (of === 'child' ? value('fertility', i) : 1); return sum(rows, (i) => weight(i) * value(of, i)) / sum(rows, weight) }
    return pathOf({ id: id, name: name, unit: unit, last: last, record: (k) => over((what, i) => at(countries[i].iso3, what, from + k)!), run: (r, k) => over((what, i) => runs[r].series[what][k * count + i]) })
  }
  const fought = ({ id, name, rows, floor }: { id: string; name: string; rows: readonly number[]; floor: number }): Path =>
    pathOf({ id: id, name: name, unit: '', last: to, record: (k) => rows.filter((i) => (at(countries[i].iso3, 'civil', from + k) ?? 0) >= floor).length, run: (r, k) => rows.filter((i) => runs[r].series.civil[k * count + i] >= floor).length })
  const always = all.filter((i) => [0, ...span].every((k) => at(countries[i].iso3, 'co2', from + k) !== null))
  const paths = [
    fought({ id: 'conflict', name: 'Countries with a conflict inside', rows: all, floor: 1 }),
    ...(states.length < all.length ? [fought({ id: 'states', name: `The same, among the states of ${from}`, rows: states, floor: 1 })] : []),
    fought({ id: 'war', name: 'Countries with a civil war', rows: all, floor: 2 }),
    pathOf({ id: 'people', name: 'People', unit: 'billion', last: lastMeasured({ id: 'pop' }), record: (k) => sum(all, (i) => at(countries[i].iso3, 'pop', from + k) ?? 0) / 1e9, run: (r, k) => runs[r].world[k].pop / 1e9 }),
    measured({ id: 'income', name: 'Income per person', unit: '$', of: 'gdp' }), measured({ id: 'life', name: 'Life expectancy', unit: 'years', of: 'life' }),
    measured({ id: 'births', name: 'Births per woman', unit: 'births', of: 'fertility' }), measured({ id: 'child', name: 'Child deaths', unit: 'in 1,000 births', of: 'child' }),
    pathOf({ id: 'carbon', name: 'Carbon dioxide', unit: 'billion tonnes', last: to, record: (k) => sum(always, (i) => at(countries[i].iso3, 'pop', from + k)! * at(countries[i].iso3, 'co2', from + k)!) / 1e9, run: (r, k) => sum(always, (i) => runs[r].series.pop[k * count + i] * runs[r].series.co2[k * count + i]) / 1e9 }),
    ...powered.map(({ id, name, unit, run, last, record }) => pathOf({ id: id, name: name, unit: unit, last: last, record: (k) => record(from + k), run: (r, k) => run(runs[r], k) })),
    pathOf({ id: 'democracy', name: 'Liberal democracy, average of all countries', unit: 'of 1', last: to, record: (k) => freely((i) => at(countries[i].iso3, 'libdem', from + k)!), run: (r, k) => freely((i) => runs[r].series.libdem[k * count + i]) }),
    pathOf({ id: 'warming', name: 'Warming since 1850 to 1900', unit: '°C', last: to, record: (k) => warmingIn(from + k), run: (r, k) => runs[r].world[k].warming }),
  ]

  // The first three years, as the forecast of 2027 to 2029 asks them.
  const came = recordedIn({ history: history, famines: famines, first: from + 1, base: from }), made3 = runs.map((run) => countedIn({ run: run, first: from + 1, base: from }))
  const rule = simpleSoon({ history: history, famines: famines, fighting: starting.now, last: from, ahead: threeYears })
  const soon = soonIds.map((id): Soon => {
    const ends = (sorted: readonly number[]): { low: number; middle: number; high: number; miss: number } => ({ low: short(step(sorted, 0.1)), middle: short(step(sorted, 0.5)), high: short(step(sorted, 0.9)), miss: short(crps({ sorted: sorted, truth: came[id] })) })
    const sorted = sort(made3.map((row) => row[id])), [low, high] = [step(sorted, 0.1), step(sorted, 0.9)]
    return { id: id, truth: short(came[id]), ...ends(sorted), own: short(mean(sorted.map((value) => Number(value >= low && value <= high)))), simple: ends(rule[id]) }
  })

  // The United Nations country by country, on like terms as well.
  const nations = unCountries?.start !== from ? undefined : (['life', 'fertility', 'child', 'pop'] as const).map((id) => {
    const quantity = quantities.find((entry) => entry.id === id)!, f = (value: number): number => (quantity.log ? Math.log(value) : value), year = Math.min(to, quantity.last)
    const rows = countries.flatMap(({ iso3 }, i) => {
      const [first, last, change] = [at(iso3, id, from), at(iso3, id, year), unCountries.changes[iso3]?.[id]]
      return first === null || last === null || change === undefined ? [] : [{ engine: Math.abs(step(sort(runs.map((run) => f(run.series[id][(year - from) * count + i]))), 0.5) - f(last)), un: Math.abs(f(first) + change - f(last)) }]
    })
    return { id: id, countries: rows.length, engine: short(mean(rows.map((row) => row.engine))), un: short(mean(rows.map((row) => row.un))) }
  })

  /** Conflicts that began after a year of peace, and how many of them were over a year later; years at war, and how many were followed by war three years on. */
  const lasting = (rows: readonly { first: number; row: readonly number[] }[]): Record<'brief' | 'stillWar', number> => {
    let began = 0, over = 0, war = 0, still = 0
    for (const { first, row } of rows) row.forEach((value, k) => {
      if (k + 1 < row.length && value > 0 && (k === 0 ? first : row[k - 1]) === 0) { began++; over += Number(row[k + 1] === 0) }
      if (k + 3 < row.length && value === 2) { war++; still += Number(row[k + 3] === 2) }
    })
    return { brief: over / began, stillWar: still / war }
  }
  const lived = lasting(states.map((i) => ({ first: now[i], row: truth[i] }))), made = lasting(states.flatMap((i) => simulated[i].map((row) => ({ first: now[i], row: row }))))
  const lasts = { brief: { truth: short(lived.brief), engine: short(made.brief) }, stillWar: { truth: short(lived.stillWar), engine: short(made.stillWar) } }

  // The most populous state of each continent at the start, whatever its score.
  const largest = new Map<string, number>()
  for (const i of states) {
    const continent = continentOf({ region: countries[i].region })
    const held = largest.get(continent)
    if (held === undefined || (at(countries[i].iso3, 'pop', from) ?? 0) > (at(countries[held].iso3, 'pop', from) ?? 0)) largest.set(continent, i)
  }
  const fans = [...largest].map(([continent, i]): Fan => ({
    iso3: countries[i].iso3, name: countries[i].name, continent: continent,
    lines: (['gdp', 'life'] as const).map((id) => {
      const clouds = [0, ...span].map((k) => sort(runs.map((run) => run.series[id][k * count + i])))
      return { id: id, low: clouds.map((cloud) => short(step(cloud, 0.1))), quarter: clouds.map((cloud) => short(step(cloud, 0.25))), middle: clouds.map((cloud) => short(step(cloud, 0.5))), threeQuarters: clouds.map((cloud) => short(upTo(cloud, 0.75))), high: clouds.map((cloud) => short(upTo(cloud, 0.9))), truth: [0, ...span].map((k) => (from + k > lastMeasured({ id: id }) ? null : at(countries[i].iso3, id, from + k))) }
    }),
  })).sort((a, b) => a.continent.replace('the ', '').localeCompare(b.continent.replace('the ', '')))

  const peace = duel({ rows: calm })
  const byChance = (a: Risk, b: Risk): number => b.chance - a.chance || a.name.localeCompare(b.name)
  return {
    from: from, to: to, runs: runs.length, quantities: misses,
    risk: calm.map((i) => riskOf(countries[i], i)).sort(byChance),
    conflict: peace, war: sorting({ rows: states, floor: 2 }),
    fighting: states.filter((i) => now[i] > 0).map((i) => countries[i].iso3), unborn: all.filter((i) => countries[i].since !== undefined).map((i) => riskOf(countries[i], i)).sort(byChance),
    withUnborn: duel({ rows: all.filter((i) => now[i] === 0) }),
    totals: totals, paths: paths, soon: soon, ...(nations ? { un: nations } : {}), lasts: lasts, fans: fans, pairs: pairsOf({ runs: runs, history: history, from: from, to: to, past: past }), famine: famineOf({ runs: runs, famines: famines, from: from }), takeovers: takeoversOf({ runs: runs, takeovers: takeovers, from: from }), level: { gain: levelled({ rows: calm, form: peace.form.brier }) }, first: firstOf({ runs: runs.slice(0, 5) }),
  }
}

/** Wars between two states that began or grew after the start: `wars` of the record, by the first year with 1,000 battle deaths. */
const warsBetween = ({ history, from, to }: { history: History; from: number; to: number }): number => history.wars.filter(([year]) => year > from && year <= to).length

/** The famines that began after the start, against those of the runs. The record ends before the runs do, so only its years count. */
function famineOf({ runs, famines, from }: { runs: readonly Century[]; famines: Famines; from: number }): Score['famine'] {
  const began = famines.began.filter(([, first]) => first > from), had = new Set(began.map(([iso3]) => iso3)), ids = runs[0].ids
  const each = runs.map((run) => run.events.filter((event) => event.type === 'famine' && event.year <= famines.last))
  const chance = new Map(ids.map((iso3) => [iso3, each.filter((list) => list.some((event) => event.places[0] === iso3)).length / runs.length]))
  const likely = [...ids].sort((a, b) => chance.get(b)! - chance.get(a)!), poor = ids.map((iso3, i) => ({ iso3: iso3, gdp: runs[0].series.gdp[i] })).sort((a, b) => a.gdp - b.gdp).map((entry) => entry.iso3)
  const counts = each.map((list) => list.length).sort((a, b) => a - b), hit = (order: readonly string[]): number => order.slice(0, had.size).filter((iso3) => had.has(iso3)).length
  return {
    until: famines.last, came: began.map(([iso3, first, , dead]) => ({ iso3: iso3, year: first, dead: dead, chance: short(chance.get(iso3) ?? 0), rank: likely.indexOf(iso3) + 1 })), places: had.size,
    expected: short(counts.reduce((sum, count) => sum + count, 0) / runs.length), range: [counts[Math.floor(0.1 * counts.length)], counts[Math.min(counts.length - 1, Math.floor(0.9 * counts.length))]],
    dead: Math.round(each.reduce((sum, list) => sum + list.reduce((all, event) => all + (event.size ?? 0), 0), 0) / runs.length), named: hit(likely), poorest: hit(poor),
  }
}
/** Rebels who took power, against those of the runs. The record ends before the runs do, so only its years count. */
function takeoversOf({ runs, takeovers, from }: { runs: readonly Century[]; takeovers: Takeovers; from: number }): Score['takeovers'] {
  const counts = sort(runs.map((run) => run.events.filter((event) => event.type === 'conflict-end' && event.detail === 'rebel victory' && event.year <= takeovers.last).length))
  return { until: takeovers.last, came: takeovers.won.filter(([year]) => year > from).length, expected: short(mean(counts)), range: [step(counts, 0.1), upTo(counts, 0.9)] }
}
/**
 * The pairs of states that came to fight, against the chances the runs gave them and against the pairs that had fought most by the start, each fight counting less the longer ago it began.
 * As a forecast, that rule holds as many fights a year as the 25 years before the start and shares them among the pairs by that count.
 */
function pairsOf({ runs, history, from, to, past }: { runs: readonly Century[]; history: History; from: number; to: number; past: Readonly<Record<string, number>> }): Score['pairs'] {
  const chances = new Map<string, number>()
  for (const run of runs) for (const pair of new Set(run.events.filter((event) => event.type === 'clash' || event.type === 'interstate-war').map((event) => [...event.places].sort().join('-')))) chances.set(pair, (chances.get(pair) ?? 0) + 1 / runs.length)
  const ranked = [...chances].sort((a, b) => b[1] - a[1]).map(([pair]) => pair)
  const came = new Map<string, number>()
  for (const [year, pair] of history.began) if (year > from && year <= to && !came.has(pair)) came.set(pair, year)
  const recent = Object.entries(past).sort((a, b) => b[1] - a[1]).map(([pair]) => pair)
  const hit = (pairs: readonly string[]): number => pairs.slice(0, came.size).filter((pair) => came.has(pair)).length
  const yearly = history.began.filter(([year]) => year > from - 25 && year <= from).length / 25, all = Object.values(past).reduce((sum, count) => sum + count, 0)
  const usual = new Map(Object.entries(past).map(([pair, count]) => [pair, 1 - Math.exp((-yearly * (to - from) * count) / all)]))
  const missed = (given: ReadonlyMap<string, number>): number => short([...new Set([...given.keys(), ...came.keys()])].reduce((sum, pair) => sum + ((given.get(pair) ?? 0) - Number(came.has(pair))) ** 2, 0))
  return {
    brier: { engine: missed(chances), lately: missed(usual), nobody: came.size },
    came: [...came].map(([pair, year]) => ({ pair: pair, year: year, chance: short(chances.get(pair) ?? 0), rank: ranked.indexOf(pair) + 1 })).sort((a, b) => b.chance - a.chance),
    named: hit(ranked), lately: hit(recent),
  }
}

/** A short trace of some runs: years of conflict over all countries, and millions of people alive at the end. */
export function firstOf({ runs }: { runs: readonly Century[] }): Score['first'] {
  return { conflicts: runs.map((run) => Array.from(run.series.civil).filter((value) => value > 0).length), people: runs.map((run) => Math.round(run.world[run.world.length - 1].pop / 1e6)) }
}
