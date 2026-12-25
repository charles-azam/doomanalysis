import { inverseNormal } from './draws.ts'
import { auc, brier, type Famines, type History } from './replay.ts'
import { simpleSoon, type SoonId, type Stretch } from './soon.ts'

/** The forecast of 2027 to 2029, frozen before those years, and how it is scored once they are over (scripts/century/bets.ts, research/century/next-test.md). */

export const questions = ['start', 'coup', 'active', 'war', 'famine'] as const
export type Question = (typeof questions)[number]
/** The numbers of the world. The first six are counted from the rows of the countries. */
export const worldIds = ['active 2027', 'active 2028', 'active 2029', 'start', 'coup', 'famine', 'fights', 'wars', 'growth', 'carbon', 'warming'] as const
export type WorldId = (typeof worldIds)[number]
/** The three years as every start in the past counts them (soon.ts). */
export const soonOf = ({ id }: { id: Exclude<WorldId, 'warming'> }): SoonId => ({ 'active 2027': 'active 1', 'active 2028': 'active 2', 'active 2029': 'active 3' } as const)[id as 'active 2027'] ?? (id as SoonId)
const given = ['fights', 'wars', 'growth', 'carbon', 'warming'] as const satisfies readonly WorldId[]

/** `values`: the 1st, 3rd, 5th … 99th hundredth, each the middle of a fiftieth of the forecast. */
export type Range = { low: number; middle: number; high: number; values: number[] }
/** The three rules on the eleven numbers together: ranges that hold, misses beside the simple rules, misses beside what the ranges promise. */
export const worldTests = ['world', 'simple rules', 'promise'] as const
export type WorldTest = (typeof worldTests)[number]
/** How often a rule fails the simulation: when it is right, when its ranges are too narrow and hold six times in ten, and when the simple rules are right. */
export type Luck = { right: number; narrow: number; beaten: number }
type Chances = Partial<Record<Question, number>>
export type By = 'sim' | 'bare' | 'rule'
/** `bare`: the simulation with the leans of the country files taken out. `views`: deaths that VIEWS expects in 2027, 2028 and 2029. */
export type Place = { sim: Chances; bare: Chances; rule: Chances; views?: [number, number, number] }
export type Bets = {
  made: string; futures: number; from: number; to: number
  note: string
  /** Chances below `least` are not written and count as `floor`. */
  least: number; floor: number
  questions: { id: Question; asks: string; decides: string; out: string; url: string }[]
  scoring: { scores: string[]; against: string[]; fails: string[] }
  /** What the past starts taught about the ranges of the world. They are widened by its factor, but for warming, which no past start holds. */
  stretch: Stretch
  /** `simple`: the simple rule for the same number, made from the record alone (simpleWorld), and how it is made. `plain`: the range as the futures gave it, before it was widened. */
  world: ({ id: WorldId; name: string; unit: string; decides: string; plain: Pick<Range, 'low' | 'middle' | 'high'>; simple: { how: string } & Range } & Range)[]
  /** The average miss of the world numbers may be this many times what the ranges promise. A simulation that is right goes beyond it once in twenty. */
  most: number
  /** `stretch`: how much wider than its futures the truth must spread for the ranges to hold it six times in ten. `held`: how often they hold their own futures. */
  luck: { stretch: number; held: number; tests: Record<WorldTest | 'any', Luck> }
  /** `left`: countries that VIEWS does not have, or whose only fighting in 2026 is with another state. They are not compared with it. */
  views: { run: string; title: string; url: string; licence: string; months: string; left: string[] }
  /** Countries with a conflict in 2026, as the simulation starts. */
  fighting: string[]
  countries: Record<string, Place>
}

export const chanceOf = ({ bets, iso3, by, question }: { bets: Bets; iso3: string; by: By; question: Question }): number => bets.countries[iso3][by][question] ?? bets.floor

export type Came = { country: string; year: number; question: string; value: number | null }
/**
 * What happened, one line each: country,year,question. `active` is a conflict of 25 battle deaths in that year, `war` one of 1,000, `start` a conflict in a year after a year without.
 * What the countries do not tell is given for the world with a fourth column: WORLD,2028,fights,2 or WORLD,2029,warming,1.45.
 */
export function readCame({ text, bets }: { text: string; bets: Bets }): Came[] {
  const [head, ...lines] = text.trim().split(/\r?\n/)
  if (!head.startsWith('country,year,question')) throw new Error('The first line must be country,year,question or country,year,question,value')
  return lines.filter((line) => line.trim() !== '').map((line, at) => {
    const [country, year, question, value = ''] = line.split(',').map((cell) => cell.trim())
    const world = country === 'WORLD'
    const known = world ? given.some((id) => id === question) && value !== '' && Number.isFinite(Number(value)) : questions.some((id) => id === question) && country in bets.countries
    if (!known || Number(year) < bets.from || Number(year) > bets.to) throw new Error(`Line ${at + 2} is not understood: ${line}`)
    return { country: country, year: Number(year), question: question, value: world ? Number(value) : null }
  })
}

type Case = { chance: number; happened: boolean }
/** Average of -ln(chance given to what happened). No chance counts as less than `floor` or more than 1 - floor, or one surprise would decide everything. */
export const logScore = ({ cases, floor }: { cases: readonly Case[]; floor: number }): number =>
  cases.reduce((sum, { chance, happened }) => { const kept = Math.min(1 - floor, Math.max(floor, chance)); return sum - Math.log(happened ? kept : 1 - kept) }, 0) / cases.length

export type Marks = { expected: number; brier: number; log: number; order: number | null }
export type QuestionScore = { id: Question; happened: number; sim: Marks; bare: Marks; rule: Marks; /** Order only, over the countries it covers. */ views: { countries: number; sim: number; rule: number; views: number } | null }
/** `sim` and `rule`: the misses, in units of what the simple rule expects of itself. `promise`: the miss of the simulation in units of what it expects of itself. */
export type Misses = { sim: number; rule: number; promise: number }
export type WorldScore = { id: WorldId; low: number; high: number; truth: number; inside: boolean } & Misses
export type BetScore = { questions: QuestionScore[]; world: WorldScore[]; misses: Misses; failed: string[] }

const order = ({ cases }: { cases: readonly Case[] }): number | null => (cases.some((entry) => entry.happened) && cases.some((entry) => !entry.happened) ? auc({ cases: cases }) : null)

export function scoreBets({ bets, came }: { bets: Bets; came: readonly Came[] }): BetScore {
  const ids = Object.keys(bets.countries)
  // Fighting is asked of the end of the last year; the other three of any of the years.
  const counts = (row: Came, question: Question): boolean => row.question === question && (row.year === bets.to || !['active', 'war'].includes(question))
  const scored = questions.map((question): QuestionScore => {
    const yes = new Set(came.filter((row) => counts(row, question)).map((row) => row.country))
    const casesOf = (by: By, places: readonly string[]): Case[] => places.map((iso3) => ({ chance: chanceOf({ bets: bets, iso3: iso3, by: by, question: question }), happened: yes.has(iso3) }))
    const marks = (by: By): Marks => { const cases = casesOf(by, ids); return { expected: cases.reduce((sum, entry) => sum + entry.chance, 0), brier: brier({ cases: cases }), log: logScore({ cases: cases, floor: bets.floor }), order: order({ cases: cases }) } }
    // VIEWS gives deaths, not chances: only the order of the countries can be compared. A new conflict is asked of the countries without one in 2026.
    const covered = ids.filter((iso3) => !bets.views.left.includes(iso3) && !(question === 'start' && bets.fighting.includes(iso3)))
    const theirs = covered.map((iso3) => { const deaths = bets.countries[iso3].views ?? [0, 0, 0]; return { chance: question === 'start' ? Math.max(...deaths) : deaths[2], happened: yes.has(iso3) } })
    const [sim, rule, views] = [casesOf('sim', covered), casesOf('rule', covered), theirs].map((cases) => order({ cases: cases }))
    return { id: question, happened: yes.size, sim: marks('sim'), bare: marks('bare'), rule: marks('rule'), views: question === 'coup' || question === 'famine' || sim === null || rule === null || views === null ? null : { countries: covered.length, sim: sim, rule: rule, views: views } }
  })
  const rows = (question: string, year?: number): Came[] => came.filter((row) => row.question === question && (year === undefined || row.year === year))
  const distinct = (list: readonly Came[]): number => new Set(list.map((row) => `${row.country} ${row.year}`)).size
  const truthOf = (id: WorldId): number | null => {
    if (id === 'start' || id === 'coup' || id === 'famine') return distinct(rows(id))
    // No year of the record is without conflict: no row means that the year is not in yet.
    if (id === 'active 2027' || id === 'active 2028' || id === 'active 2029') return distinct(rows('active', Number(id.slice(-4)))) || null
    const list = rows(id)
    return list.length === 0 ? null : list.reduce((sum, row) => sum + (row.value ?? 0), 0)
  }
  const world = bets.world.flatMap((entry) => { const truth = truthOf(entry.id); return truth === null ? [] : [{ id: entry.id, low: entry.low, high: entry.high, truth: truth, ...marksOf({ entry: entry, truth: truth }) }] })
  const failed = scored.filter(({ id, sim, rule }) => (id === 'start' || id === 'coup') && (sim.brier >= rule.brier || sim.log >= rule.log)).map(({ id }) => id as string)
  return { questions: scored, world: world, misses: missesOf({ marks: world }), failed: world.length === bets.world.length ? [...failed, ...failedBy({ marks: world, most: bets.most })] : failed }
}
/** Of the eleven ranges, each made to hold the truth eight times in ten: fewer than this is a failure. */
export const enough = 7

/** Half the average distance between the values of a forecast: the miss it expects if it is right. */
export const expectedMiss = ({ values }: { values: readonly number[] }): number => values.reduce((sum, value, i) => sum + value * (2 * i - values.length + 1), 0) / values.length ** 2
/** The miss of a whole forecast (CRPS): the average distance of its values from the truth, less half their distance from each other. The values are hundredths, not draws, so nothing is corrected for their number as in `crps`. */
export const missOf = ({ values, truth }: { values: readonly number[]; truth: number }): number => values.reduce((sum, value) => sum + Math.abs(value - truth), 0) / values.length - expectedMiss({ values: values })

type Mark = { inside: boolean } & Misses
/** One number of the world against what came. */
export function marksOf({ entry, truth }: { entry: Bets['world'][number]; truth: number }): Mark {
  const unit = expectedMiss({ values: entry.simple.values }), miss = missOf({ values: entry.values, truth: truth })
  return { inside: truth >= entry.low && truth <= entry.high, sim: miss / unit, rule: missOf({ values: entry.simple.values, truth: truth }) / unit, promise: miss / expectedMiss({ values: entry.values }) }
}
export const missesOf = ({ marks }: { marks: readonly Mark[] }): Misses => {
  const mean = (id: keyof Misses): number => marks.reduce((sum, mark) => sum + mark[id], 0) / marks.length
  return { sim: mean('sim'), rule: mean('rule'), promise: mean('promise') }
}
/** The rules that the eleven numbers together fail. */
export function failedBy({ marks, most }: { marks: readonly Mark[]; most: number }): WorldTest[] {
  const { sim, rule, promise } = missesOf({ marks: marks })
  const fails: Record<WorldTest, boolean> = { world: marks.filter((mark) => mark.inside).length < enough, 'simple rules': sim >= rule, promise: promise > most }
  return worldTests.filter((test) => fails[test])
}

/** The middles of fifty equal parts of a sorted list. */
export const hundredths = ({ sorted }: { sorted: readonly number[] }): number[] => Array.from({ length: 50 }, (_, k) => sorted[Math.floor(((2 * k + 1) * sorted.length) / 100)])

/** Warming caused by people over 2016 to 2025, °C in ten years, with its likely range (two chances in three): Forster and others 2026, table 7, the source of `warming-today`. */
export const pace = { low: 0.2, value: 0.27, high: 0.4 }
/** The simple rule for each number of the world: all that came in the last 25 years of the record, sorted (simpleSoon). `fighting`: countries with a conflict in the year before the forecast. `warming`: °C in the last year of the record. */
export function simpleWorld({ history, famines, fighting, warming, to }: { history: History; famines: Famines; fighting: number; warming: number; to: number }): Record<WorldId, number[]> {
  const last = history.from + Object.values(history.countries)[0].civil.length - 1, ahead = to - last
  const rule = simpleSoon({ history: history, famines: famines, fighting: fighting, last: last, ahead: ahead })
  // Two chances in three lie within 0.967 spreads of the middle.
  const warm = Array.from({ length: 1000 }, (_, k) => { const z = inverseNormal((k + 0.5) / 1000) / 0.967; return warming + (ahead / 10) * (pace.value + z * (z < 0 ? pace.value - pace.low : pace.high - pace.value)) })
  return Object.fromEntries(worldIds.map((id) => [id, id === 'warming' ? warm : rule[soonOf({ id: id })]])) as Record<WorldId, number[]>
}
