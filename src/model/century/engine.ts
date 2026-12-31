import { agiOf, dangerIn, fallsBy, growthBy, plagues, poorerBy, spreadBy, stirredBy } from './agi.ts'
import { assumedYear, goneBy, lossOf, surplusOf, unrests, type Pace, type Unrest, type Work } from './jobs.ts'
import { scoreOf } from './score.ts'
import industry from '../../data/century/industry.json' with { type: 'json' }
import { warmingFrom, warmingIn } from './climate.ts'
import { opening, today } from './clock.ts'
import { crises } from './crises.ts'
import { heatDeaths, heatFrom, movedBySea, natureLoss, seaRise, slowOften, slowPart, slowToll, warmthOf, wellLoss } from './dangers.ts'
import { shareOver, sizeAt, topOf } from './deadly.ts'
import { comesRound, measures, type Condition, type Measure, type Move, type Rules } from './dossier.ts'
import { clamp, drawsOf, fromQuantiles, inverseNormal, logistic, type Draws, type Held, type Swap } from './draws.ts'
import { energyGrowth, mixOf, wiredAt } from './energy.ts'
import { dilution, groups, hostingOf } from './hosts.ts'
import { incomesOf } from './incomes.ts'
import type { Cast, CastDivide, Century, Edges, EventType, Happening, Judgement, Outlook, Rates, Reason, Series, Setup, Simple, Slow, StartCountry, World } from './setup.ts'
import { acting } from './world-files.ts'
import { behind, homeOf, ledTo, natural, open, spanOf, standing, stands, tally, worldwide } from './stories.ts'

/**
 * One century, one step a year. Rates fitted on 1950–2025 say how often, accounts say what is possible, country files say who.
 * research/century/engine.md explains each block in the order it runs.
 */

/** `over`: its rebels won or left the stage, and no fighting starts from it again. */
type Divide = CastDivide & { heat: number; burning: boolean; last: number[]; settledIn: number; over?: boolean }
export type Country = {
  at: number; iso3: string; region: string; borders: number[]; nuclear: boolean; cast: Cast | null; divides: Divide[]
  ages: Float64Array; prime: number; pop: number; gdp: number; change: number; outgrown: number; past3: [number, number, number]
  /** The changes of the income of households in the last ten years, the latest last. */
  decade: number[]
  libdem: number; reference: number; civil: number; interstate: number; warYear: number; calm: number; past: number; sinceCoup: number
  shut: number; noEpr: number; fertility: number; birthPath: number; settle: number; /** How far a country's luck sets that point from where the rule has it. */ apart: number; life: number; child: number; infantGap: number
  /** Moves in less moves out this year, per person. People who fled abroad, this year and in all. */
  migration: number; fled: number; abroad: number; guests: number
  /** People from wars who arrived in about the last five years, in per cent of the people here. */
  refuge: number
  /** Those who arrived last year as a share of the people, by where they come from (`groups`): all of them, less refugees who went home, and those the growth rule does not hold yet. And what each of the last twenty years wins back in a year. */
  came: number[]; beyond: number[]; closing: number[]
  /** Births less deaths, and arrivals less departures, of the last year, per person. */
  natural: number; arrivals: number
  /** Growth to 2031 by the forecast, its lead over the fitted rule, and the level of the table of deaths by age that gives the country's life expectancy. */
  /** What the Monetary Fund expects a year to 2031 and in its middle year, and how far what such forecasts were worth stands above the rule: the first counts to 2031, the second goes on fading after it. */
  outlook: number | null; pace: number; first: number | null; charged: number; lead: number | null; lasting: number; level: number
  /** How many years behind the United States its gains from AI come, set in the year they begin there. */
  behind: number | null
  /** The share of those gains that reaches it at all, set in the same year. */
  gains: number
  /** The share of women among people of 15 to 49, the ages of mothers, and the years of life expectancy that the year's disasters and epidemics take. */
  women: number; mothers: number[]
  /** Years of life that the sudden deaths of the year have taken, and, in the year of the start alone, the child deaths beyond those that last, as a logarithm. */
  dip: number; toll: number
  /** Of the year's sudden dead, those of hunger, and those of an epidemic that leaves children as COVID-19 did. */
  starved: number; elders: number
  /** The logarithm of the births and deaths recorded in the start year over those that the ages and the tables give. Both fade. */
  bore: number; buried: number
  /** Births per woman a year ago. */
  bred: number
  /** Slow parts of its own in growth, child deaths, births, life expectancy and carbon, and the last yearly surprise in growth. */
  slow: Record<SlowName, number>; surprise: number
  /** The largest output it has had since the start, and what it sells of oil and gas this year as a share of its output. */
  most: number; sold: number
  /** Its best years of the last twenty, best first: the year, and the logarithm of income per person. */
  best: { year: number; income: number }[]
  /** What is still to be paid of the lasting cost of conflicts and coups, in log points; the last new conflict, fall of output over 7% and failure to pay; the lowest share of people under $10 a day so far, and how far above it the last ten years stood. */
  /** Deaths that milder winters spare this year. People moved by the sea since the start, in each of the last years. */
  eased: number; moved: number[]
  /** Those of this year's dead whom heat or a slow epidemic took. The record of each country leaves them out: its dead are read as those of wars, hunger and disasters. */
  slowly: number
  wound: number; lastStart: number; lastFall: number; debtYear: number; fewest: number; pushed: number[]
  /** The shares of its office jobs and of its other jobs that machines have taken, and of those workers still without work. */
  taken: { desks: number; hands: number }; idle: { desks: number; hands: number }
  /** The parts of household income and of output that lost jobs take from households and from the state, what they took more than the year before, and graduates out of work beyond those of the start, in spreads of the record. */
  unpaid: number; unpaidMore: number; untaxed: number; surplus: number
  spread: number; mu: number; safe: number; fear: number; struck: boolean; surveyed: boolean; cleanAir: number; to70Gap: number; heat: number; co2: number; clean: number; energy: number; debt: number
  /** How much power goes with each unit of its energy, as at the start: its weight in the world's clean share of power. */
  plug: number
  /** Numbers of recent events here, newest last, that later ones can cite. */
  recent: Happening[]
  army: string | null; ruler: string | null; blocs: { actor: string; share: number }[]
  /** The last year of its famine, how many it kills a year, and its event. */
  hunger: { last: number; yearly: number; n: number }
  /** The year's battle deaths inside the country, those of its wars with other states, the place of the first in the record (0 is the middle), and whether a war between states is fought on its soil. */
  fallen: number; slain: number; fury: number; home: boolean
  /** The last year in which the way a conflict ended still moves the chance of the next one, and by how much. */
  mindful: number; again: number
  /** The part of its chance of a new conflict that its file leaves it (`stakeOf`). */
  stake: number
  /** The divide that stands for the fighting under way. */
  front: Divide | null
  noVote: number
  /** The last vote: who governed before it and after it, and the number of the event where power changed hands. */
  vote: { year: number; from: string; to: string; n: number }
  /** Taken over with the help of AI and not freer since: nobody votes. */
  seized: boolean
  /** Years the fighting has gone on, years it has been a war without a break, and years it has stayed small. */
  lasted: number; warYears: number; stayed: number
  /** Conflicts under way inside it, as UCDP numbers them: one for power and one for each region fought over. */
  fronts: number
  /** Nuclear warheads it has left. */
  stock: number
  /** The last war that put another government in its capital, and the state that governs it since a war. */
  ousted: { n: number; year: number }; held: { by: string; year: number; n: number } | null
  /** The worst the present fighting has been: 2 once it was a war. */
  peak: number
  /** Output per person lost when many were killed and not yet regained, in log points, and what of it was lost since the last count of growth. */
  ruin: number; fell: number
  /** The last disaster that cost it a hundredth of its output or more. */
  blow: { n: number; year: number }
  /** The event that began the fighting here or last made it worse. */
  fight: number
  slumpYear: number; coupYear: number; protestYear: number; repressYear: number; settlementYear: number; truceYear: number; warLoss: number; trade: number; killed: number; shock: number; lost: number
  threads: Set<string>
  /** Groups that will not fight here again: those that took power by arms, and those a story of the country has disarmed, dissolved or sent home. The second kind does nothing at all. */
  tamed: Set<string>; gone: Set<string>
  /** Usual size of a year's own shock to growth, and shares worked out from the ages. */
  yearly: number; old: number; youth: number; work: number; weakest: number
}
type Pair = {
  a: Country; b: Country; id: string
  /** Whether they lie within 240 km of each other, and whether they share a land border or quarrel over islands, waters or land that one holds inside the other. */
  near: boolean; beside: boolean
  /** The nuclear powers bound to defend `a` and not `b`, and the other way round. */
  shields: [string[], string[]]
  /** Who fights beside each side once its pacts are honoured: those nuclear powers, and the members of its pacts that lie beside the other side. */
  bonds: [string[], string[]]
  /** The level of fighting in December 2026, from the country files. */
  today: number
  /** What the files say of the rivalry today, and what lasts: a nuclear power's promise that keeps a clash from becoming a war. */
  fixed: number; tilt: number; lasting: number; level: number
  /** The fights the two have begun and those that grew into wars, each worth less the longer ago it was, and the level of last year. `struck` is 1 while they fight and fades at the same pace after. */
  record: number; stood: number; struck: number
  /** Battle deaths a year, all of them since the war began, and the share that falls on `a` where it was counted. */
  deaths: number; lost: number; borne: number | null
  /** The chance of a new fight this year. */
  chance: number
  /** What the pair's own long row of fights adds to its chance, whether it has used more than a few nuclear weapons, and whether both files put it at rung 4 or more today. */
  habit: number; burnt: boolean; sure: boolean
  started: number; event: number
  /** The side that began the fight, 0 for `a`. A fight older than the run has called its allies already. */
  attacker: 0 | 1; old: boolean
  /** A war that one side fights only for an ally. */
  ally: boolean
  /** The allies that fight for each side, and whether both sides have nuclear weapons. */
  helpers: [string[], string[]]; armed: boolean
  /** What a long arm adds for two states that are not neighbours. */
  across: number
  /** The state that one of the five would fight far from home. Null for neighbours, and where both or neither is one of the five. */
  target: Country | null
  /** Whether a country file names a quarrel between the two that is not dormant. */
  quarrel: boolean
  /** The organisation of `a` and of `b` that the other state fights, where it is not the government. */
  fighters: [string | null, string | null]
  /** Neighbours at blows through armed groups, which the record counts as fighting inside one of them. */
  through: boolean
}

/** A year's expected change, part the engine's own and part that of the best simple rule before the start (fit.py). No start has tested the rule for more than 45 years, so from then on its part fades, over as many years again. */
export const withPeers = ({ own, simple, level, ahead }: { own: number; simple: Simple; level: number; ahead: number }): number => own + simple.weight * clamp((90 - ahead) / 45, 0, 1) * (simple.base + simple.slope * level - own)
/** Where births are above 2.1 they fall or hold, and rise for long almost nowhere: in the record since 1985, one country in a hundred with more than four had more 25 years later. A rise counts for a quarter. */
const seldom = (step: number): number => (step > 0 ? 0.25 * step : step)
/** The poorest income of a country in the record since 1950 is $285 a person (China, 1961), and one country-year in 130 lies under $600. Below `thin`, each fall counts for less, and none leads under `poorest`. */
const poorest = 300, thin = 900
/** The fastest falls of carbon per unit of energy in a rich country (Sweden), over ten and over twenty years. */
const quickest = [[10, 0.056], [20, 0.035]] as const
const poorer = (gdp: number, change: number): number => {
  if (change >= 0 || gdp <= poorest) return gdp * Math.exp(Math.max(0, change))
  const room = Math.log(thin / poorest), above = Math.log(gdp / poorest), straight = Math.min(-change, Math.max(0, above - room))
  return poorest * Math.exp((above - straight) * Math.exp((change + straight) / room))
}
/** A war is counted from 1,000 deaths a year, so what each person bears of it falls with their number: told for 10 million people, and at most this many times that (fit.py, which fits the harm the same way). */
const heaviest = 2
type SlowName = 'growth' | 'child' | 'births' | 'life' | 'carbon'
const swing = (c: Country): number => clamp(c.yearly / 0.047, 0.25, 1.7)
const bell = (z: number): number => {
  // The share of a bell curve below z (Abramowitz and Stegun 26.2.17).
  const t = 1 / (1 + 0.2316419 * Math.abs(z))
  const tail = 0.3989422804014327 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return z > 0 ? 1 - tail : tail
}
/** The kinds of great disaster that are fitted on the record, and the named dangers that each holds. */
const kindsOf = ['earthquake', 'flood', 'storm'] as const
const sorts: Partial<Record<string, (typeof kindsOf)[number]>> = { earthquake: 'earthquake', tsunami: 'earthquake', flood: 'flood', landslide: 'flood', storm: 'storm' }
/** Places among the 177 that are no states: they fight nobody, inside or outside, and see no coup. */
const territories = new Set(['HKG', 'PRI'])
const reach = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA'])
/** Those of them that ruled states far away in the last century. */
const empires = new Set(['FRA', 'GBR'])
/** The great powers of the Correlates of War list. */
const great = new Set([...reach, 'DEU', 'JPN'])
/** Per cent of output lost in the first year of a war over Taiwan between the United States and China (Bloomberg Economics 2026). Others lose 9. */
const tradeShares: Record<string, number> = { TWN: 40, KOR: 23, JPN: 14.7, CHN: 11, USA: 6.6, IND: 8, GBR: 6.1 }
/** Goods sold less as the world burns less oil. */
const fuels = new Set(['oil', 'gas'])
/** States that send their oil through the Strait of Hormuz, or stand on it. */
const strait = new Set(['ARE', 'BHR', 'IRN', 'IRQ', 'KWT', 'QAT', 'SAU'])
const union = new Set('AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE'.split(' '))
/** What each move does to the heat of a divide, in rungs. Judged; the fitted rates, not these, decide how often fighting starts. */
const push: Record<Move, number> = { bargain: -0.22, campaign: 0.03, protest: 0.3, repress: 0.18, split: 0.05, arm: 0.35, fight: 0.4, settle: -0.9 }

/** `quiet` leaves out what the named groups do between the great events, and the slumps. It is for counting many runs: everything else comes as often, but the same seed gives another future.
 * `removed` takes events out by their key. `held` fixes slow things that are no event, such as the path of AI ('ai path|0') or the pace of clean power ('clean pace|0'). */
/** `mild`: societies adapt. `severe`: they adapt badly. `extreme`: crises set each other off. */
export type Response = 'mild' | 'severe' | 'extreme'
export const responses: readonly Response[] = ['mild', 'severe', 'extreme']
/**
 * Per cent of output lost for each degree. Mild: losses that last without growing for ever (Nath, Ramey and Klenow 2024, NBER 32761: 2.2 to 3.5). Severe: what shocks to the temperature of the whole planet have cost (Bilal and Känzig 2024 and 2026, NBER 32450: 12 in the first version, about 20 in the last).
 * Extreme: beyond any estimate, judged. In the last two each degree above two costs half as much again (judged).
 */
const harms: Record<Response, { low: number; value: number; high: number }> = { mild: { low: 2.2, value: 2.9, high: 3.5 }, severe: { low: 12, value: 16, high: 20 }, extreme: { low: 20, value: 25, high: 30 } }
/** The share of people whose country has had a new conflict, a coup or a fall of output within three years, in a usual year of 1966 to 2025 (scripts/century/healing.ts). */
const usualStress = 0.156
/** How far the world's total of conflicts and coups follows the share of people whose country is in a crisis: not at all, by half, in full (judged). */
const contagion: Record<Response, number> = { mild: 0, severe: 0.5, extreme: 1 }
/** How much of what a country gains in income after the start still shields it from storms and floods (judged). */
const shielding: Record<Response, number> = { mild: 1, severe: 0.5, extreme: 0 }
/** Below this income people cannot escape a climate too hot to live in (judged). */
const sheltered: Record<Response, number> = { mild: 10_000, severe: 25_000, extreme: 1e9 }
/** How many times as often as in 1850 to 1900 a rain, a drought in drying regions and a hot day of one year in ten come at 1, 1.5, 2 and 4 °C (IPCC 2021, figure SPM.6). */
const often = { degrees: [0, 1, 1.5, 2, 4], rain: [1, 1.3, 1.5, 1.7, 2.7], drought: [1, 1.7, 2, 2.4, 4.1], hot: [1, 2.8, 4.1, 5.6, 9.4] }
export function timesAsOften({ kind, warming }: { kind: 'rain' | 'drought' | 'hot'; warming: number }): number {
  const { degrees } = often, row = often[kind], last = degrees.length - 1
  const at = Math.max(1, Math.min(last, degrees.findIndex((degree) => degree >= warming) === -1 ? last : degrees.findIndex((degree) => degree >= warming)))
  return row[at - 1] + ((row[at] - row[at - 1]) * (Math.max(0, warming) - degrees[at - 1])) / (degrees[at] - degrees[at - 1])
}
/** What a new conflict and a coup go on to cost, in log points of income for a country of 20 million, over about ten years: set so that futures show what the record shows (research/century/tests.md, tests 1 and 2). */
export const wounds = { start: 0.08, coup: 0.035 }
/**
 * What these cost a country of 20 million in a usual year of the record, 1966 to 2025: at the frontier, and more for each step of e below it, up to two and a half (scripts/century/healing.ts). The fitted averages already hold it,
 * so a country gets back what countries of its income and size usually lose, and not what it loses itself: where crises come more often than on record, the world pays for them.
 */
const usualScar = { frontier: 0.0003, step: 0.0012 }
/** What one crisis adds to the log-odds of another in the next three years, and the chance a year that a new conflict brings a bad year (tests 4 to 7). */
export const links = { startToCoup: 0.7, fallToStart: 0.3, fallToCoup: 0.3, badYear: 0.03 }
/**
 * What is left of the fitted pace at which a country grows back, in the first ten years after its best one, so that a fall of output costs in futures what it costs on record after ten years (test 3).
 * After them the whole pace holds. On record countries a fifth or more under their best year lost 3.3 points a year on the others in years five to nine, and 0.7 to 0.8 in years ten to nineteen (scripts/century/healing.ts).
 */
const regained10 = 0.1
/** How much more often a flood kills many where incomes grow, beside what rich and poor countries of the same year show: within countries since 1980 each doubling of income took a fifth of the deadly floods, against a third between countries. For storms the two agree (research/century/tests.md). */
const shieldOf = { storm: 1, flood: 0.6 } as const
/** A fall of output that counts as one of the crises (tests 3 and 5 to 7). */
const steep = 0.07
/** The last of the three years before a start in which output fell by that much. */
const fallBefore = ({ lately, year }: { lately: readonly number[]; year: number }): number => { const at = lately.findLastIndex((change) => -change > steep); return at < 0 ? -99 : year - lately.length + 1 + at }
/** Neighbours of Russia in NATO, whose danger the services of several states call rising in 2026. The chance of a fight is raised threefold now, half as much every five years (judged). */
const facingRussia = new Set(['EST', 'LVA', 'LTU', 'POL', 'FIN', 'NOR'])
export type Options = {
  setup: Setup; seed: number; to: number; removed?: Pick<ReadonlySet<string>, 'has'>; held?: Held; swap?: Swap; quiet?: boolean
  /** The world totals of an earlier run. A replay without one event uses them, so that countries the event never touched keep their own history. */
  scales?: Float32Array
  /** How societies answer to warming and to one another's crises. Nobody can measure it, so the same futures are run under each of the three. */
  response?: Response
  /** Degrees added to the warming from 2030 on. For tests. */
  warmer?: number
  /** Without the dangers of research/century/dangers.md. For tests. */
  spared?: boolean
  /** When AI can do the work of offices, and whether jobs go with it (jobs.ts). By the end of 2027 unless said otherwise: the assumption of the site. */
  work?: Work
  /** Looks at every country and at every pair of states before anyone moves, once people have moved, and at the end of the year. For tests. */
  watch?: (moment: { year: number; when: 'before moves' | 'after moves' | 'end'; countries: readonly Readonly<Country>[]; pairs: readonly Readonly<Pair>[] }) => void
}
/** Places in `scales`, for each year. */
const scale = { onset: 0, rise: 1, coup: 2, between: 3, less: 4, more: 5, atOnce: 6, afar: 7, bare: 8, shown: 9, fresh: 10, calm: 11, wins: 12, count: 13 } as const
/**
 * Where the world's chance of nuclear use lies: the mean of two published answers. In 2022 superforecasters gave each state a chance to use a weapon first by 2030: Russia 1%, North Korea 0.35%, India and Pakistan 0.2% each, China 0.15%, the United States and Israel 0.1% each
 * (Existential Risk Persuasion Tournament), each against a nuclear power or its ally. In 2024 experts split a nuclear catastrophe by 2045 between Russia and NATO 26%, Korea 20%, India and Pakistan 19%, Israel and Iran 14%, China and the United States 13% (Forecasting Research Institute and Open Nuclear Network). Each share bears the name of the pair that carries it.
 * Both answers leave out a use against a country that nobody is bound to defend: see `outside`.
 */
export const flashpoints: Record<string, number> = { 'RUS-USA': 0.37, 'IND-PAK': 0.19, 'KOR-PRK': 0.18, 'CHN-USA': 0.13, 'IRN-ISR': 0.09, other: 0.04 }
/**
 * The part of the world's chance that lies outside these quarrels while Russia fights Ukraine: the same superforecasters gave 4% to a weapon that kills more than 1,000 by 2030, and 2.7% to a first use against a nuclear power or its ally. It goes to that war, and ends with it.
 */
export const outside = (0.04 - 0.027) / 0.04
/**
 * The world's chance does not fall with that war: the panels, asked while it was fought, see no less danger in a year from 2030 to 2050 than before 2030, and two thirds to four fifths of it after 2050. Quarrels that no file can name today take up what those of today leave, year by year and the same in every future.
 * Which they will be nobody can say, so all of today's carry them in proportion. `tuned.bearing` holds the two levels that this takes: one is reached in 2031, when the war in Ukraine is over in most futures, and holds to 2050, the other is reached in 2075 (judged).
 */
export const bears = [2026, 2031, 2050, 2075] as const
/** One use in five comes by a false alarm or a mistake (judged). The others come out of crises between two states, and a crisis is no fight: UCDP counts one from 25 dead. */
export const alarms = 0.2
/** The share of the uses that comes with no fight between the two before it: the false alarms, and of the others as many as there are crises on record that passed without a fight. Each crisis counts as equally dangerous (judged). */
export const unfought = alarms + ((1 - alarms) * crises.filter(({ fight }) => !fight).length) / crises.length
/** The most battle deaths of a war between two states that stays without the bomb: the largest since 1945, Iran and Iraq (Correlates of War). The largest of the 87 wars since 1823 without a great power on each side is the same. */
const largest = 1_250_000
/** The most of its people that a state lost in battle in one war since 1948, and in one year of it: Iraq lost 3.7% against Iran, and Eritrea 0.76% a year against Ethiopia (Correlates of War). */
const bled = { war: 0.04, year: 0.008 }
/** What can happen inside a state that another then strikes, in the order in which a reader would name it. */
const inside: ['civil war' | 'uprising' | 'coup' | 'its own war', EventType[]][] = [['civil war', ['conflict-start', 'war-start', 'conflict-rise']], ['uprising', ['uprising']], ['coup', ['coup', 'coup-failed']], ['its own war', ['clash', 'interstate-war', 'interstate-rise']]]
/** The quarrel that a pair belongs to. */
function flashpointOf({ id, a, b, shields }: { id: string; a: { iso3: string }; b: { iso3: string }; shields: [string[], string[]] }): string {
  const has = (iso3: string): boolean => a.iso3 === iso3 || b.iso3 === iso3, backed = has('USA') || shields.some((side) => side.includes('USA'))
  return id === 'IND-PAK' || id === 'RUS-UKR' ? id : has('PRK') && !has('CHN') && !has('RUS') ? 'KOR-PRK' : has('ISR') ? 'IRN-ISR' : has('RUS') && backed ? 'RUS-USA' : has('CHN') && backed ? 'CHN-USA' : 'other'
}
/** What a state can still begin, join or fire: everything while it has half of the largest output it has had since the start, and less in proportion below that (judged). On record states with half to four fifths of theirs left began or joined 15 fights with other states in 492 years, and the others 132 in 9,974. */
const ableOf = (c: { pop: number; gdp: number; most: number }): number => clamp((2 * c.pop * c.gdp) / c.most, 0, 1)
/** Warheads each country could use, from the military stockpiles of 2026 (Federation of American Scientists, https://fas.org/initiative/status-world-nuclear-forces/). */
const warheads: Record<string, number> = { RUS: 4400, USA: 3700, CHN: 620, FRA: 290, GBR: 225, IND: 190, PAK: 170, ISR: 90, PRK: 60 }

export function century({ setup, seed, to, removed = new Set(), held, swap, quiet = false, scales: given, watch, response = 'severe', warmer = 0, spared = false, work = 'agi' }: Options): Century {
  const draws = drawsOf({ seed: seed, swap: swap, held: held, years: [setup.start.year + 1, to] })
  const { rates, people, start, tuned } = setup
  const from = start.year
  const count = start.countries.length
  const years = to - from + 1
  const events: Happening[] = []
  const index = new Map(start.countries.map((country, at) => [country.iso3, at]))
  const number = (id: string, fallback: number): number => setup.numbers[id]?.value ?? fallback
  /** A number of the engine drawn for this century from its published range. */
  const drawn = (id: string, fallback: { low: number; value: number; high: number }): number => {
    const range = setup.numbers[id] ?? fallback
    return clamp(fromQuantiles({ u: draws.uniform('number', id, 0), p10: range.low, p50: range.value, p90: range.high }), Math.min(range.low, range.value * 0.4), range.high * 1.4)
  }
  const ahead = from >= 2025
  /** The files were read in December 2026, so 2026 is taken from them and not drawn. */
  const known = ahead && Object.keys(setup.casts).length > 0 ? today : -1
  const countries = start.countries.map((entry, at) => begin({ entry: entry, at: at, setup: setup, draws: draws, index: index }))
  // Each rate was fitted again on countries drawn with replacement. This century uses one of those fits: another past would have taught another rate.
  const chosen = draws.uniform('fitted again', 0, 0)
  const rules = Object.fromEntries(Object.entries(rates.rates).map(([name, rate]) => {
    const fit = rate.again?.[Math.floor(chosen * rate.again.length)]
    return [name, fit ? { base: fit[0], weights: Object.fromEntries(Object.keys(rate.weights).map((input, at) => [input, fit[at + 1]])) } : rate]
  })) as Rates['rates']
  // Years a century never reaches stay empty, so that a replay which goes on past them works out its own.
  const scales = new Float32Array(years * scale.count).fill(NaN)
  /** A factor that puts a world total back after country files moved the shares. A replay takes the factor of the run it replays. */
  const total = (year: number, which: number, value: number): number => {
    const at = (year - from) * scale.count + which, kept = given?.[at]
    scales[at] = kept === undefined || Number.isNaN(kept) ? value : kept
    return scales[at]
  }
  const make = (): Float32Array => new Float32Array(count * years)
  const rights = setup.rights, unasked = new Set(rights?.unasked), startCountry = setup.start.countries
  const series: Series = { pop: make(), gdp: make(), life: make(), child: make(), libdem: make(), civil: new Uint8Array(count * years), interstate: new Uint8Array(count * years), health: make(), safety: make(), comfort: make(), surroundings: make(), law: make(), liberty: make(), score: make(), co2: make(), fertility: make(), killed: make(), fallen: make(), slow: make() }
  const world: World[] = []
  /** What the stories of the countries count. */
  const counts = Object.fromEntries(measures.map((measure) => [measure, make()])) as Record<Measure, Float32Array>
  /** The ids and shared names of the stories, dates, technologies, dangers and steps of the world that have happened, with the number of their event. */
  const done = new Map<string, number>()

  /** Writes an event down, unless this replay takes it out. */
  const happen = (event: Omit<Happening, 'n' | 'because'> & { because?: (number | undefined)[] }): Happening | null => {
    if (removed.has(event.key)) return null
    // The first year is known already: nothing sudden is made up in it.
    if (event.year === known && event.detail !== 'known' && event.type !== 'scheduled' && event.type !== 'scheduled-off') return null
    const because = [...new Set((event.because ?? []).filter((n): n is number => n !== undefined && n >= 0))].slice(0, 5)
    const before = event.type === 'hazard' || event.type === 'pandemic' ? events.filter((other) => other.type === event.type && other.about === event.about && other.places[0] === event.places[0]).length : 0
    const full: Happening = { ...event, ...(before > 0 ? { nth: before + 1 } : {}), n: events.length, because: because }
    events.push(full)
    if (single.has(event.type)) for (const name of [event.about ?? event.key, event.key]) done.set(name, full.n)
    for (const iso3 of full.places.slice(0, 6)) {
      const place = countries[index.get(iso3) ?? -1]
      if (!place) continue
      place.recent.push(full)
      if (place.recent.length > 24) place.recent.shift()
    }
    return full
  }
  /** The last thing that struck the whole world at once: a pandemic, nuclear weapons, a machine out of control. */
  let jolt = { n: -1, year: -99 }
  /** The world's last slump. */
  let slumping = { n: -1, year: -99 }
  /** The disaster that cost the country a hundredth of its output or more, this year or in the two before. */
  const blowOf = (country: Country, year: number): number[] => (year - country.blow.year <= 2 ? [country.blow.n] : [])
  /** The last march, or the last arrests, of the two years before. */
  const stir = (country: Country, year: number, act: Move): number[] =>
    country.recent.filter((event) => event.type === 'move' && event.year < year && year - event.year <= 2 && event.detail === act).slice(-1).map((event) => event.n)
  /** What an event names as its causes are things that moved its chance. This one is the fighting inside a country, while it lasts. */
  const unrest = (country: Country): number[] => (country.civil > 0 && country.fight >= 0 ? [country.fight] : [])
  /** What heated a divide before it broke: marches, arrests, arms or attacks of the last ten years, or a fight that only faded. Talks, settlements and victories made a new fight less likely, so none is named. */
  const heated = (divide: Divide | undefined, year: number): number[] =>
    (divide?.last ?? []).filter((n) => { const { type, detail, year: then } = events[n]; return type === 'move' ? push[detail as Move] > 0 && year - then <= 10 : type === 'conflict-end' && detail === 'low activity' })
  const why = (country: Country, year: number, types: readonly EventType[], within = 3, most = 3): number[] =>
    country.recent.filter((event) => year - event.year <= within && types.includes(event.type)).slice(-most).map((event) => event.n)

  // Pairs of states that could fight: neighbours, any pair with one of the five that fight worldwide, old enemies and rivals named in a country file.
  const pairRates = setup.pairs.sets[String(from)], recedes = Math.exp(-1 / pairRates.decay)
  const near = new Set(setup.pairs.near), once = new Set(setup.pairs.ruled)
  /** The pairs that quarrel over islands, waters or land without a border. */
  const disputed = new Set(setup.pairs.claims.filter(([, since, until]) => since <= from && (until === null || until > from)).map(([id]) => id))
  const beside = new Set([...setup.pairs.land, ...setup.pairs.gone.filter(([, until]) => until >= from).map(([id]) => id), ...disputed])
  const pairs: Pair[] = []
  const pairOf = new Map<string, Pair>()
  {
    const fighting = setup.pairs.fighting[String(from)] ?? {}
    const past = setup.pairs.past[String(from)] ?? {}
    const allied = new Set(setup.pairs.pacts[String(from)] ?? [])
    const toll = setup.pairs.toll[String(from)] ?? {}, spent = setup.pairs.spent[String(from)] ?? {}
    const bound = (x: string, y: string): boolean => allied.has(x < y ? `${x}-${y}` : `${y}-${x}`)
    /** The nuclear powers with a pact to defend `x` and none with `against`. Taiwan has no pact. American law promises it arms and leaves open whether the United States would fight; the engine counts that as a pact. */
    const shieldsOf = (x: string, against: string): string[] => countries.filter((c) => c.nuclear && c.iso3 !== against && reach.has(c.iso3) && (bound(c.iso3, x) || (ahead && x === 'TWN' && c.iso3 === 'USA')) && !bound(c.iso3, against)).map((c) => c.iso3)
    /** A member beside the enemy that no file puts at rung 2 or more with it stays out, as Oman, which carries messages between Riyadh and the Houthis (judged). */
    const quarrels = (x: string, against: string): boolean => !named || (today.get([x, against].sort().join('-'))?.rung ?? 0) >= 2
    const bondsOf = (x: string, against: string, shields: string[]): string[] => [...shields, ...countries.filter((c) => c.iso3 !== x && c.iso3 !== against && !shields.includes(c.iso3) && bound(c.iso3, x) && !bound(c.iso3, against) && quarrels(c.iso3, against) && beside.has(c.iso3 < against ? `${c.iso3}-${against}` : `${against}-${c.iso3}`)).map((c) => c.iso3)]
    const rivals = new Map<string, number[]>(), fighters = new Map<string, string>()
    const today = new Map<string, { rung: number; trend: number }>(), arms = new Map<string, number[]>()
    let named = false
    for (const country of countries) for (const rival of country.cast?.rivals ?? []) {
      named = true
      const id = [country.iso3, rival.iso3].sort().join('-')
      rivals.set(id, [...(rivals.get(id) ?? []), Math.exp(0.75 * (rival.rung - 1.6)) * 1.15 ** rival.trend])
      arms.set(id, [...(arms.get(id) ?? []), clamp(rival.rung + 0.5 * Number(rival.trend > 0) - 3, 0, 1)])
      if (rival.fighter) fighters.set(`${id} ${homeOf(rival.fighter)}`, rival.fighter)
      const before = today.get(id)
      if (!before || rival.rung > before.rung || (rival.rung === before.rung && rival.trend > before.trend)) today.set(id, { rung: rival.rung, trend: rival.trend })
    }
    for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) {
      const [a, b] = [countries[i], countries[j]].sort((x, y) => (x.iso3 < y.iso3 ? -1 : 1))
      const id = `${a.iso3}-${b.iso3}`
      // The record counts the fighting between Israel and Palestinian groups as a conflict inside Palestine.
      if (ahead && id === 'ISR-PSE') continue
      if (territories.has(a.iso3) || territories.has(b.iso3)) continue
      const far = !beside.has(id) && (reach.has(a.iso3) || reach.has(b.iso3))
      if (!beside.has(id) && !far && !rivals.has(id) && past[id] === undefined && fighting[id] === undefined) continue
      // Two files are two witnesses: the pair counts for the average of what they say. Once every country file names its rivals, a pair that neither file names is unlikely, and more so where nothing but a long arm joins the two. The world's total is put back below.
      // Judged. In the futures more than nine fights in ten are between countries that already quarrel; of the 22 fights begun since 1994, 16 were.
      // The record cannot say whether a nuclear power's promise to defend one side keeps the peace: it promises where war is feared. A halving is judged. It holds a clash back from war, not the clash: North and South Korea have exchanged fire under such a promise.
      const shields: [string[], string[]] = [shieldsOf(a.iso3, b.iso3), shieldsOf(b.iso3, a.iso3)]
      const bonds: [string[], string[]] = [bondsOf(a.iso3, b.iso3, shields[0]), bondsOf(b.iso3, a.iso3, shields[1])]
      const guarded = (a.nuclear && shields[1].length > 0) || (b.nuclear && shields[0].length > 0)
      const now = today.get(id)
      const recorded = past[id] !== undefined || fighting[id] !== undefined
      // Judged. Distant rivals at rung 3 can reach each other as a great power can. Two whose files both put them at rung 4 or more have shown that their missiles reach, and count as neighbours; at 3 and rising in both, they are halfway there.
      const met = arms.get(id) ?? [], close = beside.has(id) || met.length < 2 ? 0 : Math.min(...met)
      const reaches = far || (now !== undefined && (now.rung >= 3 || (now.rung >= 1 && now.trend > 0)))
      // France and the United Kingdom have fought far from home where they once ruled, in four of their five such fights since 1951. Another state counts as less, unless a file names a quarrel or the two have fought.
      const stranger = !beside.has(id) && empires.has(a.iso3) !== empires.has(b.iso3) && reach.has(a.iso3) !== reach.has(b.iso3) && !once.has(id) && !recorded && (now?.rung ?? 0) < 1
      const pair: Pair = {
        a: a, b: b, id: id, near: near.has(id), beside: beside.has(id), shields: shields, bonds: bonds, fighters: [fighters.get(`${id} ${a.iso3}`) ?? null, fighters.get(`${id} ${b.iso3}`) ?? null], today: now ? (now.rung - Number(now.trend < 0) >= 5 ? 2 : now.rung - Number(now.trend < 0) === 4 ? 1 : 0) : 0,
        fixed: pairRates.base + pairRates.weights.border * Number(beside.has(id)) + pairRates.weights.allied * Number(bound(a.iso3, b.iso3)) + (pairRates.own?.[id] ?? 0) + (beside.has(id) ? 0 : (1 - close) * Math.log((pairRates.sent[a.iso3] ?? 1) * (pairRates.sent[b.iso3] ?? 1))) + (stranger ? Math.log(pairRates.strangers.less) : 0),
        tilt: named ? [0, 1].reduce((sum, k) => sum + (rivals.get(id)?.[k] ?? 0.15) / 2, 0) : 1, lasting: guarded ? 0.5 : 1, armed: a.nuclear && b.nuclear, helpers: [[], []], level: fighting[id] ?? 0, record: past[id] ?? 0, stood: fighting[id] ?? 0, struck: Math.min(1, past[id] ?? 0), deaths: toll[id] ?? 1000, lost: spent[id] ?? 0, habit: pairRates.own?.[id] ?? 0, burnt: false, sure: met.length === 2 && Math.min(...met) === 1, borne: ahead ? (setup.seen?.between[id]?.borne ?? null) : null, chance: 0, started: setup.pairs.since[String(from)]?.[id] ?? from, ally: false, event: -1, attacker: 0, old: fighting[id] !== undefined, through: near.has(id) && !recorded, target: beside.has(id) || reach.has(a.iso3) === reach.has(b.iso3) ? null : reach.has(a.iso3) ? b : a, quarrel: (now?.rung ?? 0) >= 1, across: !beside.has(id) && reaches ? pairRates.weights.across + close * (pairRates.weights.border - pairRates.weights.across) : 0,
      }
      pairs.push(pair)
      pairOf.set(id, pair)
    }
  }

  // The century's own character: things nobody can know in the first year.
  const readings = setup.readings ?? []
  const judged = ahead ? (readings[Math.floor(draws.uniform('reading', 0, 0) * readings.length)] ?? setup.judgement) : null
  // An AI that does the work of offices by 2027 is on the fastest of the judged paths: on the others that year is out of reach.
  const dated = work === 'drawn' || work === 'later'
  const path = judged ? (dated ? pathOf({ judged: judged, u: draws.uniform('ai path', 0, 0) }) : 'explosive') : 'none'
  const straitAtStart = judged ? Math.min(...countries.filter(({ iso3 }) => iso3 === 'CHN' || iso3 === 'TWN').map((c) => c.libdem)) : 0
  let remote = judged && !dated ? assumedYear : path === 'none' || path === 'stall' ? 2300 : from + (judged!.remoteWork[path] - from) * Math.exp(0.3 * draws.normal('ai year', 0, 0))
  /** The rules of a world where AGI has come and spreads at its own pace (agi.ts). */
  const agi = judged && !dated ? agiOf({ uniform: (name) => draws.uniform(name, 0, 0) }) : null
  let robotYear = agi ? remote + (judged!.robots.explosive - judged!.remoteWork.explosive) * Math.exp(0.25 * draws.normal('robot year', 0, 0)) : path === 'none' || path === 'stall' ? 2300 : Math.max(remote + 1, from + (judged!.robots[path] - from) * Math.exp(0.25 * draws.normal('robot year', 0, 0)))
  const boost = path === 'none' || path === 'stall' ? 0 : (judged!.growthBoost[path] / 100) * Math.exp(0.35 * draws.normal('ai boost', 0, 0)) * (agi ? growthBy({ spread: agi.spread, yearsToPeak: 0 }).share : 1)
  /** How this future loses the jobs of its offices, and how strongly graduates out of work go with each kind of unrest: drawn from the margin of the record, where it can be nothing. */
  const jobs = judged && work !== 'kept' && !removed.has('ai:remote-work') ? setup.jobs : undefined
  const jobPace: Pace = {
    most: 0.6 + 0.35 * draws.uniform('jobs most', 0, 0), delay: fromQuantiles({ u: draws.uniform('jobs delay', 0, 0), p10: 1, p50: 3, p90: 8 }), width: 2,
    back: clamp(fromQuantiles({ u: draws.uniform('jobs back', 0, 0), p10: 0.03, p50: 0.08, p90: 0.18 }), 0.01, 0.3), slump: clamp(fromQuantiles({ u: draws.uniform('jobs slump', 0, 0), p10: 0.05, p50: 0.3, p90: 0.8 }), 0, 1),
  }
  const surplus = Object.fromEntries(unrests.map((name) => { const { odds, error } = jobs?.graduates.odds[name] ?? { odds: 0, error: 0 }; return [name, odds + error * draws.normal('graduates', name, 0)] })) as Record<Unrest, number>
  /** The part of it that holds in this future. The futures of `drawn` keep the rules of 28 December 2026, which growth was set by. */
  const stirring = work === 'drawn' ? 0 : stirredBy[response]
  /** How much likelier graduates out of work make one kind of unrest here. The record counts five years for a move of democracy: its shocks have tails so heavy that a chance goes by the power 1.6 of their size. */
  const angrier = (c: Country, name: Unrest): number => (jobs && stirring > 0 && c.surplus > 0 ? Math.exp((stirring * surplus[name] * c.surplus) / (name === 'fall' || name === 'rise' ? 1.6 : 1)) : 1)
  /** What brings democracies down is all the work that is lost, not that of graduates alone, and the income that households have lost, not slumps alone (rules 12 and 13 of research/century/agi.md). */
  const lost = work === 'drawn' ? undefined : setup.lost, workLuck = draws.normal('lost work', 0, 0), incomeLuck = draws.normal('lost income', 0, 0)
  const falling = (c: Country): number => {
    if (!lost) return angrier(c, 'fall')
    const { office } = setup.jobs!.places[c.iso3], idle = office * c.idle.desks + (1 - office) * c.idle.hands
    return (fallsBy({ record: lost.work, lost: idle, luck: workLuck, holds: stirring }) * poorerBy({ record: lost.income, changes: c.decade, luck: incomeLuck })) / Math.exp(rates.democracy.stir.slump * Number(slumped(c)))
  }
  // The range is the IPCC's "likely" one, two chances in three. Four in five reach a third further.
  const heating = setup.numbers['warming-per-1000-gtco2'] ?? { low: 0.27, value: 0.45, high: 0.63 }
  const sensitivity = Math.max(0.12, heating.value + ((heating.high - heating.low) / 1.935) * draws.normal('number', 'warming-per-1000-gtco2', 0))
  /** Output lost for each degree of local warming, in per cent, where the year averages 25 °C and 10 °C. */
  const damage = { hot: number('damage-hot-country', 3), cool: number('damage-cool-country', 0.5) }
  const patternOf = (c: { heat: number }): number => damage.cool + (damage.hot - damage.cool) * clamp((c.heat - 10) / 15, -0.5, 1.4)
  const usualHarm = countries.reduce((sum, c) => sum + c.pop * c.gdp * patternOf(c), 0) / countries.reduce((sum, c) => sum + c.pop * c.gdp, 0)
  /** The dearer the draw of this century, the more alike the countries: the highest estimates come from shocks to the whole planet, in which no country gained (Bilal and Känzig 2026, figure A.24). */
  const harmOf = (c: { heat: number }): number => patternOf(c) + 0.5 * clamp((worldDamage - number('damage-world', 2.9)) / 12.1, 0, 1) * (usualHarm - patternOf(c))
  /** Methane, nitrous oxide and clearer skies: the middle follows carbon, and this century's draw moves it up or down (climate.ts). */
  const others = { each: number('warming-other-gases', 0.1), most: number('warming-other-gases-most', 0.3), luck: drawn('warming-other-gases', { low: 0.01, value: 0.1, high: 0.19 }) - number('warming-other-gases', 0.1) }
  /** Billion tonnes of carbon dioxide a year that land gives off, or takes up, from 2085 on. The low is set so that one future in twenty reaches net zero by 2100, as in the projections of Resources for the Future (Rennert and others 2021). */
  const landEnds = fromQuantiles({ u: draws.uniform('land', 0, 0), p10: -5, p50: 0.4, p90: 1.4 })
  /** Per cent on the price for each per cent of supply lost: measured for oil, taken to hold for the other goods. */
  const squeeze = drawn('oil-price-per-lost-supply', { low: 2.1, value: 4.2, high: 7.5 })
  /** What a war between the United States and China takes from the output of every country in its first year. */
  const tradeLoss = drawn('trade-lost-to-great-war', { low: 5, value: 9.6, high: 10.2 }) / 100
  /** The yearly pace of the clean share of power, in log-odds: one draw for the century, as wide as the pace of ten years missed what came from the seven past starts (scripts/century/energy_income.py). */
  const { power } = setup.energy, cleanTrend = power.cleanTrend + power.cleanSpread * draws.normal('clean trend', 0, 0)
  const cleanPace = Math.exp(0.5 * draws.normal('clean pace', 0, 0)), cleanYear = 2043 + 6 * draws.normal('clean year', 0, 0)
  /** How much more or less violent, coup-prone or free the world is than its past: a slow walk nobody can foresee. */
  const era = { fighting: 0, war: 0, coups: 0, between: 0, wave: 0, tide: tuned.widen.democracyWorld * rates.democracy.wave.slow.spread * draws.normal('era tide', 0, from), child: 0, births: 0, life: 0, carbon: 0 }
  const ends = setup.pairs.ends[String(from)]
  const workers = Object.entries(setup.workers).map(([host, origins]) => ({ host: countries[index.get(host)!], home: setup.home[host], origins: Object.entries(origins).map(([origin, share]) => ({ place: countries[index.get(origin)!], share: share / Object.values(origins).reduce((sum, value) => sum + value, 0) })) }))
  // One draw for the century: growth over decades is far less certain than its yearly ups and downs suggest (Christensen, Gillingham and Nordhaus 2018).
  // The yearly shocks and what AI adds already account for part of the published spread, 1.1 points a year. This draw brings the futures to it.
  const longRun = ((0.92 * number('growth-long-run-spread', 1.1)) / 100) * draws.normal('long-run growth', 0, 0)
  /** Whose view of the world's growth this century holds (`outlooks`, tune.ts): one of five published sources, each with a level to 2050 and one after it. */
  const outlook = ahead ? draws.pick('growth source', 0, 0, tuned.outlooks ?? [], ({ weight }) => weight) : undefined
  /** Output the world loses for each degree, in per cent, and how it falls on hot and cool countries. */
  const harm = harms[response], worldDamage = setup.numbers['damage-world']?.value === 0 ? 0 : from >= 2025 ? clamp(fromQuantiles({ u: draws.uniform('number', 'damage-world', 0), p10: harm.low, p50: harm.value, p90: harm.high }), harm.low * 0.7, harm.high * 1.3) : drawn('damage-world', { low: 0.6, value: 2.9, high: 15 })
  /** Whether poor countries gain on rich ones. They did from about 1980 to 2013, and neither before nor since: half of the years since 1960. So it stops and starts, for about 25 and 33 years on average. Off until 2031, where the forecasts of the Monetary Fund hold. */
  let catching = from < 2025
  /** The share of people whose country has had a new conflict, a coup or a fall of output within three years. */
  let stress = 0
  /** How much the world's totals of new conflicts and coups rise with it. */
  let spreads = 1
  /** How much more often new epidemics come from 2050 on than today: more people, farms and roads where wild animals live. */
  const moreDisease = drawn('pandemic-risk-growth', { low: 1, value: 2, high: 3 })
  /** What this century saves beyond the usual trend, or less: as far as 25 years of the rich countries have strayed from their average. */
  const saving = (drawn('energy-saving-yearly', { low: 1.36, value: 1.6, high: 1.89 }) - number('energy-saving-yearly', 1.6)) / 100
  /** The power that explosive AI takes at its height beside all other uses, as a multiple of theirs: `ai-power-share` is its share of the world's power. Other centuries have none: what data centres take there is in the energy that output needs. */
  const hungry = path === 'explosive' ? ((share: number): number => share / (1 - share))(drawn('ai-power-share', { low: 4.4, value: 9, high: 20 }) / 100) : 0
  /** How far energy stops following income where people are rich: from not at all, as across 99 countries from 1971 to 2010 (Csereklyei, Rubio-Varas and Stern 2016), to as far as the fit says. */
  const levelsOff = draws.uniform('energy levels off', 0, 0)
  // How much faster poor countries grow for being poor has changed with the decades. A century lies somewhere between the fit on all years before the start and the one on the last thirty.
  /** To 2031 a country with a forecast of the Fund grows by it, within the range of what such forecasts missed. */
  const promisedTo = (c: Country, year: number): boolean => c.outlook !== null && year <= 2031, reined = tuned.near ?? 1
  const catchUp = draws.uniform('catch-up', 0, 0), pull = (1 - catchUp) * rates.growth.gap + catchUp * rates.growth.gapLately
  /** What the poorest countries gain from AI, as a share of what the rich do. */
  const reaches = 0.45 + 0.55 * draws.uniform('ai for the poor', 0, 0)
  // How fast children stop dying has changed with the decades. The average person’s country, over the last twenty years and the last ten, tells one pace, the middle country another. No start tells which goes on, so a century lies somewhere between the two, and strays as far as the first missed what came before.
  const { base: usualPace, baseLately, strays } = rates.health.child, typically = draws.uniform('child rule', 0, 0)
  const childPace = (1 - typically) * (usualPace + baseLately) / 2 + typically * setup.edges.typical + strays * inverseNormal(draws.uniform('child pace', 0, 0))
  /** How often a defence pact is honoured. Two counts of the same wars differ, so each century draws its own rate. */
  const honoured = drawn('pacts-honoured', { low: 0.22, value: 0.41, high: 0.75 })
  /** How much likelier a new conflict gets for each degree in a hot, poor country, and for each 1% of the people who arrive from wars within five years. */
  const perDegree = drawn('conflict-per-degree', { low: 0, value: 10, high: 28 }) / 100, perArrivals = drawn('conflict-per-arrivals', { low: -2, value: 10, high: 23 }) / 100
  /** What arrivals change in output a person and in homicides. */
  const hosting = hostingOf({ hosts: setup.hosts, work: draws.uniform('number', 'arrivals and output', 0), crime: draws.uniform('number', 'arrivals and homicides', 0) })
  /** Heat counts in full where the year averages 20 °C or more and people live on $5,000 or less, and not at all under 15 °C or above six times that income. */
  const strainOf = (c: Country): number => !ahead ? 0
    : Math.log(1 + perDegree * Math.max(0, warming - warmingAtStart) * clamp((c.heat - 15) / 5, 0, 1) * clamp(1 - Math.log(c.gdp / 5000) / Math.log(6), 0, 1)) + Math.log(1 + perArrivals) * Math.min(10, c.refuge)
  /** World harvests: the usual size of a deviation, how much larger it gets for each degree, the rise in the price of grain for each share of the harvest lost, the loss that makes news, and what a doubled price adds to the log-odds of a famine. */
  const harvest = {
    spread: number('harvest-spread', 2.5) / 100, perDegree: drawn('harvest-spread-per-degree', { low: 4, value: 10, high: 20 }) / 100,
    price: drawn('grain-price-per-lost-harvest', { low: 3.8, value: 4.5, high: 5.6 }), told: 0.04, famine: drawn('famine-per-dear-grain', { low: 0, value: 1, high: 2 }),
  }
  /**
   * How much of what sets rich countries apart from poor ones also comes to a country that grows rich: none, all, or anything between. The record hardly says,
   * so each century draws one place among the shares, by how well each fits the record (`shares` in fit.py).
   */
  const first = countries.map((c) => look({ c: c, countries: countries, year: from }))
  const lot = draws.uniform('what development brings', 0, 0)
  const brings = { onset: shareAt(rates.rates.onset.shares!, lot), rise: shareAt(rates.rates.rise.shares!, lot), coup: shareAt(rates.rates.coup.shares!, lot) }
  const developed = (x: Look, at: number, share: number): Look => {
    const moved = (name: 'income' | 'rich' | 'infant' | 'youth'): number => first[at][name] + share * (x[name] - first[at][name])
    return { ...x, income: moved('income'), rich: moved('rich'), infant: moved('infant'), youth: moved('youth'), order: moved('income') * countries[at].libdem }
  }
  /** The chance of a nuclear use in each year, with 1 for the yearly chance that this century's voice gives the world, by quarrel. A new fight counts in the year it begins, with all it carries on average: so the luck of a few fights between Russia and the United States does not set the scale. */
  const nuclearShares: Record<string, Float32Array> = Object.fromEntries([...Object.keys(flashpoints), 'RUS-UKR'].map((name) => [name, new Float32Array(to - from + 1)]))
  /** How far the era and the regime of China have moved the chance of a war over Taiwan, on average up to 2050. */
  let straitWeight = 0
  const newFights = new Float32Array(to - from + 1), newAfar = new Float32Array(to - from + 1)
  let shared = rates.growth.world.mean
  let warming = number('warming-today', 1.37)
  /** What the output of every country still gets back after an epidemic, and the echoes of its shock, which the next year cancels. */
  let regain = 0, echoes = 0
  /** The smoke of a nuclear war cools the world for ten years and more. The carbon goes on warming it underneath. */
  const smoke = { cools: 0, year: -99 }
  const chillIn = (year: number): number => (year < smoke.year ? 0 : smoke.cools * (year === smoke.year ? 0.5 : Math.exp(-Math.max(0, year - smoke.year - 2) / 10)))
  /** The wars between states that broke the world's trade this year: the share of output that each country loses, and the event of the worst. */
  const broken = { share: new Float64Array(count), worst: 0, n: -1 }
  /** How fast it warmed in the ten years before the start. The usual growth of those years already bears what that pace costs, so only warming beyond it takes more. */
  const usualWarming = (warmingIn(from) - warmingIn(from - 10)) / 10
  if (from < 2025) warming = warmingIn(from)
  const warmingAtStart = warming
  /** Slow epidemics like HIV: their first year, the share of the people alive they kill in all, and how hard each country is struck. The metres of sea since the start. */
  const slowOnes: { year: number; toll: number; weights: number[] }[] = [], risky = ahead && !spared
  let risen = 0
  let carbon = 0
  let deadTotal = 0
  let ending = ''
  let ruinYear = 9999
  /** The last year in which more than one person in fifteen died: ribbon cuttings wait. */
  let darkYear = -99
  /** Games that were called off: nobody wins a medal there. */
  const unheld = new Set<string>()
  /** The event that killed most in that year. */
  let darkBy: number | undefined
  let removal = 0
  /** Energy that output already asks for and nobody has built yet, in log points. It is held back from the next year's growth until it is supplied. */
  let owed = 0
  /** The extra clean power so far, which also turns cars and heating to electricity. */
  let extraSoFar = 0
  const energyAtStart = countries.reduce((sum, c) => sum + c.pop * c.energy, 0)
  let energyLast = energyAtStart
  /** Carbon of ships and aircraft between countries, in billion tonnes a year (Global Carbon Budget): no country's own, and it warms like the rest. */
  const shipsAtStart = from < 1985 ? 0.44 : from < 1995 ? 0.56 : from < 2015 ? 0.79 : 1.24
  const learned = new Map<string, number>()
  /** Years of the road each technology has behind it, at the pace of 2026. */
  const progress = new Map<string, number>()
  // Who sells what is known for 2024 only, so a start in the past runs without scarce goods.
  const goods = (ahead ? setup.goods.goods : []).map((good) => ({ ...good, price: 1, before: 1, sellersAt: good.sellers.map(([iso3, share]) => ({ place: countries[index.get(iso3) ?? 0], share: share })), short: -1, usual: -1, kept: new Map<number, number>(), sold: new Map<number, number>(), sells: new Map<number, number>() }))
  /** The share of the oil on sale that comes through the Strait of Hormuz. */
  const through = goods.flatMap((good) => (good.id === 'oil' ? good.sellersAt : [])).reduce((sum, { place, share }) => sum + (strait.has(place.iso3) ? share : 0), 0)
  /** Tonnes of carbon dioxide a person would give off if all the energy it burns were coal, 0.341 for each 1,000 kilowatt-hours. */
  const coalOf = (c: Country): number => 0.000341 * c.energy * (1 - Math.min(0.9, c.plug * c.clean))
  /** How far a country stands over that at the start, where cement or a gap in the count of its energy puts it. */
  const sooty = countries.map((c) => Math.max(1, c.co2 / coalOf(c)))
  /** The luck a region shares from one year to the next. */
  const regions = new Map(countries.map((country) => [country.region, 0]))
  // What a whole area shares of the slow parts, such as a lost decade in Latin America. It starts from the mean of its countries, and each country keeps the rest.
  const slowParts: Record<SlowName, Slow> = { growth: rates.growth.slow, child: rates.health.child.slow, births: rates.health.births.slow, life: rates.health.life.slow, carbon: rates.health.carbon.slow }
  const slowNames = Object.keys(slowParts) as SlowName[]
  const areas = [...new Set(countries.map((c) => rates.areas[c.region]))].map((name) => ({ name: name, members: countries.filter((c) => rates.areas[c.region] === name), slow: { growth: 0, child: 0, births: 0, life: 0, carbon: 0 }, lead: 0 }))
  for (const area of areas) for (const name of slowNames) {
    area.slow[name] = area.members.reduce((sum, c) => sum + c.slow[name], 0) / area.members.length
    for (const c of area.members) c.slow[name] -= area.slow[name] * (name === 'growth' ? swing(c) : 1)
  }
  /** How much faster or slower a country grows than the rule for as long as the run lasts. Steady economies part less in this too: from five past starts their third differed by 1.0 to 1.4 points a year to 2025, the wildest third by 2.0 to 2.2. */
  const ownPace = countries.map((c) => (tuned.ownPace ?? 0) * swing(c) * draws.normal('own pace', c.at, 0))
  /** What the whole world shares of the slow parts. Its growth has a draw of its own. No start knows how the next ten years will stray from the rule, so each begins with a draw as wide as such decades strayed. */
  const everywhere: Record<SlowName, number> = { growth: 0, child: 0, births: 0, life: 0, carbon: 0 }
  for (const name of ['child', 'births', 'life', 'carbon'] as const) {
    const together = name === 'life' ? rates.health.tie.together : 0
    everywhere[name] = tuned.widen[`${name}World`] * (slowParts[name].shared ?? 0) * (together * draws.normal('world slow', 'child', from) + Math.sqrt(1 - together ** 2) * draws.normal('world slow', name, from))
  }
  const areaOf = countries.map((c) => areas.find((area) => area.name === rates.areas[c.region])!)
  /** The largest economies of the start: the Fund's forecasts for them have been worth more. */
  const giants = new Set([...countries].sort((a, b) => b.pop * b.gdp - a.pop * a.gdp).slice(0, setup.fund.largest.count).map((c) => c.at))
  /** The share of people at the ages of work in the first year, weighed by output. */
  let workAtStart: number | undefined
  // One area's luck is told against the mean of all countries, which takes some of its spread away. This gives it back.
  const areaShares = areas.map((area) => area.members.length / countries.length)
  const areaStretch = 1 / Math.sqrt(1 - 2 / areas.length + areaShares.reduce((sum, share) => sum + share * share, 0))

  /** The share of the world's people killed in each year. */
  const tolls: number[] = []
  /** A crisis weighs less on a country of many people, where it seldom reaches all of it (judged). */
  const sized = (c: Country): number => clamp(Math.pow(2e7 / c.pop, 0.25), 0.35, 1.25)
  const note = (year: number): void => {
    const chill = chillIn(year)
    let lost = 0, slain = 0, hotter = 0, pop = 0, gdp = 0, co2 = 0, low = 0, high = 0, poor = 0, average = 0, behind = 0, cleanSum = 0, cleanWeight = 0
    for (const c of countries) {
      const at = (year - from) * count + c.at
      const wellbeing = living({ c: c, warming: warming, warmingAtStart: warmingAtStart, chill: chill, people: people })
      // Those killed during the year count as zero in it.
      const alive = c.pop / (c.pop + c.killed)
      // The health share already counts the dead of the year, through the years of life they take.
      for (const part of ['safety', 'comfort', 'surroundings'] as const) wellbeing[part] *= alive
      series.pop[at] = c.pop; series.killed[at] = c.killed - c.slowly; series.fallen[at] = c.fallen; series.slow[at] = c.slowly; series.gdp[at] = c.gdp; series.life[at] = c.life - c.dip; series.child[at] = Math.exp(c.child + c.toll); series.libdem[at] = c.libdem
      series.civil[at] = c.civil; series.interstate[at] = c.interstate; series.co2[at] = c.co2; series.fertility[at] = c.fertility
      series.health[at] = wellbeing.health; series.safety[at] = wellbeing.safety; series.comfort[at] = wellbeing.comfort; series.surroundings[at] = wellbeing.surroundings
      // Law and liberties follow democracy, by the slope of the last fifty years. What sets a country apart from others as free as it is stays with it.
      const held = rights?.places[c.iso3], freer = c.libdem - startCountry[c.at].libdem
      if (rights && held) { series.law[at] = clamp(held.law + rights.moves.law.democracy * freer, 0, 1); series.liberty[at] = clamp(held.liberty + rights.moves.liberty.democracy * freer, 0, 1) }
      // Where nobody has asked how safe people are, safety is left out. A war weighs on the whole.
      const parts = [wellbeing.health, unasked.has(c.iso3) ? null : Math.min(1, c.safe) * alive, wellbeing.comfort, wellbeing.surroundings, ...(held ? [series.law[at] * alive, series.liberty[at] * alive] : [])]
      series.score[at] = Math.min(scoreOf({ parts: parts, calm: c.fear }), alive)
      pop += c.pop; gdp += c.pop * c.gdp; co2 += c.pop * c.co2
      const shares = [wellbeing.health, wellbeing.safety, wellbeing.comfort, wellbeing.surroundings]
      low += c.pop * Math.max(0, 1 - shares.reduce((sum, share) => sum + 1 - share, 0))
      high += c.pop * Math.min(...shares)
      const mean = series.score[at]
      average += c.pop * mean
      if (mean < 0.35) behind += c.pop
      poor += c.pop * bell((Math.log(10) - c.mu) / c.spread)
      // People pushed under $10 a day for ten years in a row, against the lowest share before, and people in a heat above 29 °C, new since the start, whose country is too poor to shelter them.
      const poor10 = bell((Math.log(10) - c.mu) / c.spread)
      c.fewest = Math.min(c.fewest, poor10)
      c.pushed = [...c.pushed.slice(-9), poor10 - c.fewest]
      const pushed = c.pushed.length < 10 ? 0 : Math.max(0, Math.min(...c.pushed)), heatOf = (degrees: number): number => 1 - bell(29 - (c.heat + 0.84 + 1.05 * degrees))
      const inHeat = ahead ? Math.max(0, heatOf(warming - chill - warmingAtStart) - heatOf(0)) * clamp(2 - (2 * c.gdp) / (sheltered[response] + c.gdp), 0, 1) ** 2 : 0
      // Those the sea has made leave their homes in the last ten years.
      if (risky) c.moved = [...c.moved.slice(-10), movedBySea({ iso3: c.iso3, risen: risen, response: response })]
      const adrift = risky ? Math.min(0.5, (c.moved[c.moved.length - 1] - (c.moved.length > 10 ? c.moved[0] : 0)) / c.pop) : 0
      lost += c.pop * (1 - (1 - pushed) * (1 - inHeat) * (1 - adrift)); slain += c.killed; hotter += c.pop * inHeat
      cleanSum += c.pop * c.energy * c.plug * c.clean; cleanWeight += c.pop * c.energy * c.plug
    }
    const last = world[world.length - 1]
    tolls.push(Math.min(1, slain / Math.max(pop, last?.pop ?? pop)))
    world.push({ year: year, lost: lost / pop, inHeat: hotter / pop, killed10: 1 - tolls.slice(-10).reduce((left, value) => left * (1 - value), 1), pop: pop, gdp: gdp, warming: warming - chill, chill: chill, co2: co2 / 1e9, ships: last?.ships ?? shipsAtStart, net: last?.net ?? co2 / 1e9 + shipsAtStart + 4, slowed: false, oil: last?.oil ?? 1, ai: aiLevel(year, 0), robots: logistic((year - robotYear) / 2.5), cleanEnergy: cleanSum / cleanWeight, energy: last?.energy ?? 1, asked: last?.asked ?? 1, dead: deadTotal, livingLow: low / pop, livingHigh: high / pop, under10: poor / pop, living: average / pop, behind: behind / pop })
  }
  /** Stories that put an end to a danger. With those that end an armed group they are the only stories that move a number, and have draws of their own. */
  /** What a story has answered for good: the quarrel of a country file, or two states that became one. */
  const settled = new Set<string>()
  const calms = new Set(setup.hazards.flatMap((hazard) => hazard.before ?? []))
  /** The last year of each named danger. */
  const struck = new Map<string, number>()
  /** A fault or a volcano that has broken takes longer than a century to load again, unless its record shows shorter rests. */
  const spent = (hazard: Setup['hazards'][number], year: number): boolean => {
    const last = struck.get(hazard.id)
    return last !== undefined && (hazard.rest === undefined ? slowKinds.has(hazard.kind) : year - last < hazard.rest)
  }
  /** The dead that make a disaster great in a country, or that let it into the record its chance is fitted on. */
  const bound = (c: { pop: number }, [share, low, high]: [number, number, number]): number => clamp(share * c.pop, low, high)
  /** The yearly chance that a named danger strikes a country with a great disaster of each kind. It comes off the chance that the record gives the country. */
  const namedIn = new Map<string, number>()
  if (ahead) for (const hazard of setup.hazards) {
    const kind = sorts[hazard.kind], place = countries[index.get(hazard.places[0] ?? '') ?? -1]
    if (kind === undefined || place === undefined || hazard.general) continue
    const [p10, p50, p90] = [hazard.deaths.low, hazard.deaths.middle, hazard.deaths.high].map((dead) => Math.log(Math.max(1, dead))), least = Math.log(bound(place, setup.disasters.great))
    const reaches = Array.from({ length: 100 }, (_, k) => Number(fromQuantiles({ u: (k + 0.5) / 100, p10: p10, p50: p50, p90: p90 }) >= least)).reduce((sum, value) => sum + value, 0) / 100
    namedIn.set(`${kind} ${place.iso3}`, (namedIn.get(`${kind} ${place.iso3}`) ?? 0) + hazard.yearly * reaches)
  }
  /** Whether AI has reached remote work and the billionth robot has been built. Each is told once. */
  const came = { work: false, robots: false }
  const aiLevel = (year: number, lag: number): number => logistic((year - remote - lag) / 2.2)
  /** Extra growth from AI in a year: it builds up, peaks and fades as the easy gains are used. */
  const aiGrowth = (year: number, lag: number): number => {
    const since = year - remote - lag + 3
    if (since <= 0 || boost === 0) return 0
    const peak = agi ? growthBy({ spread: agi.spread, yearsToPeak: judged!.growthBoost.yearsToPeak }).yearsToPeak : judged!.growthBoost.yearsToPeak
    return boost * (since < peak ? since / peak : Math.exp(-(since - peak) / 14))
  }

  // A war with another state that is under way has already done its part, on a country's own soil where nobody was surveyed.
  for (const pair of pairs) if (pair.today === 2) for (const side of [pair.a, pair.b]) {
    side.slain += Math.min(side.pop * bled.year, pair.deaths * burden(side, pair))
    side.fear = fearOf({ dead: (killedIn(start.countries[side.at]) + side.slain) / side.pop, home: pair.near && !side.surveyed })
  }
  note(from)
  tally({ counts: counts, countries: countries, row: 0 })
  for (let year = from + 1; year <= to; year++) {
    const last = world[world.length - 1]
    if (year > ruinYear) { for (const c of countries) { c.killed = 0; c.starved = 0; c.elders = 0; c.eased = 0; c.slowly = 0; c.toll = 0 } note(year); continue }

    // 1. Technology: the thinking part of the road shortens with AI, trials and building do not. Turmoil slows both.
    const speed = 1 + 6 * aiLevel(year, 1)
    // Where AGI has come, trials and building go faster too as it spreads, and building faster still once robots are many. No robot shortens a trial.
    const trials = agi ? 1 + (agi.builds - 1) * spreadBy({ since: year - remote, spread: agi.spread }) : 1, building = trials * (agi ? 1 + 0.5 * logistic((year - robotYear) / 2.5) : 1)
    // Research has kept its share of the world's output since 1996 (1.9 to 2.6%, World Bank), so where output falls the pace falls with it. AI waits in the same way: its years move back by what was lost.
    const kept = Math.min(1, last.gdp / Math.max(...world.map((entry) => entry.gdp)))
    const turmoil = Math.min(clamp(1 - 3 * Math.max(0, 0.005 - shared) * 10, 0.5, 1), kept)
    remote += 1 - kept
    robotYear += 1 - kept
    const helped = { childDeaths: 0, lifeExpectancy: 0, growth: 0, clean: 0 }
    if (ahead) for (const technology of setup.technologies) {
      const id = `technology:${technology.id}`
      if (learned.has(technology.id)) continue
      if (technology.after.some((needed) => !learned.has(needed) && setup.technologies.some((entry) => entry.id === needed))) continue
      // Nothing arrives in less than half the road to its earliest plausible year: a bell curve's tail would otherwise land people on Mars next spring.
      const due = Math.max((technology.years.p10 - 2026) / 2, fromQuantiles({ u: draws.uniform('technology', technology.id, 0), p10: technology.years.p10, p50: technology.years.p50, p90: technology.years.p90 }) - 2026)
      const done = progress.get(technology.id) ?? 0
      const step = turmoil / ((1 - technology.thinking) / (technology.area === 'health' || technology.area === 'biology' ? trials : building) + technology.thinking / speed)
      progress.set(technology.id, done + step)
      if (done + step < due || year < 2027) continue
      const first = draws.pick('leader', technology.id, 0, technology.leaders.filter((iso3) => countries[index.get(iso3) ?? 0].civil < 2), () => 1) ?? technology.leaders[0]
      const event = happen({ year: year, type: 'technology', key: id, places: first ? [first] : [], about: technology.id, because: [] })
      if (event) learned.set(technology.id, year)
    }
    // Medicine that nobody can name today, from five years after the arrival.
    if (agi && year >= remote + 5) helped.lifeExpectancy += agi.finds
    for (const technology of setup.technologies) {
      const since = learned.get(technology.id)
      if (since === undefined) continue
      const spreading = logistic((year - since - 7) / 2.5) * (1 - logistic((year - since - 7) / 2.5)) * 0.4 // sums to 1 over the years it spreads
      // Ordinary medicine is in the fitted pace of health already.
      const effects = acting({ technology: technology })
      helped.childDeaths += (effects.childDeaths ?? 0) * spreading
      helped.lifeExpectancy += (effects.lifeExpectancy ?? 0) * spreading
      // Child deaths, life expectancy, clean power and carbon removal are totals, reached as the thing spreads. Growth is a yearly addition that lasts thirty years.
      helped.growth += (technology.effects.growth ?? 0) * logistic((year - since - 7) / 2.5) * Number(year - since < 37)
      helped.clean += (technology.effects.cleanPower ?? 0) * spreading
      removal += (technology.effects.carbonRemoval ?? 0) * spreading
    }

    // 2. The world economy: one shared shock a year, and one for each region.
    if (ahead && year > 2031 && draws.uniform('catch-up switch', 0, year) < (catching ? 0.03 : 0.04)) catching = !catching
    const g = { ...rates.growth, gap: catching ? pull : 0 }
    const near = (when: number): number => Number(year - when <= 3 && year > when)
    stress = countries.reduce((sum, c) => sum + c.pop * Math.max(near(c.lastStart), near(c.coupYear), near(c.lastFall)), 0) / countries.reduce((sum, c) => sum + c.pop, 0)
    spreads = ahead ? Math.min(3, Math.max(1, stress / usualStress)) ** contagion[response] : 1
    shared = g.world.mean + longRun * Math.min(1, (year - from) / 15) + g.world.carry * (shared - g.world.mean - longRun * Math.min(1, (year - 1 - from) / 15)) + g.world.spread * tuned.jumps * Math.sqrt(1 - g.world.carry ** 2) * draws.normal('world growth', 0, year) * (year === known ? 0.3 : 1)
    let worldSlump = -1
    if (shared < -0.012) {
      // A second bad year in a row belongs to the slump already told.
      const event = year - slumping.year <= 2 ? slumping : happen({ year: year, type: 'slump', key: `slump:world:${year}`, places: [], size: shared, because: goods.filter((good) => good.short >= 0).map((good) => good.short) })
      // Taken out, the world has a usual year instead.
      if (event) { worldSlump = event.n; slumping = { n: event.n, year: event.year } }
      else shared = g.world.mean
    }
    for (const region of regions.keys()) regions.set(region, 0.45 * draws.normal('region growth', region, year))

    // 2b. The harvest of the world: Student’s t with five degrees of freedom, whose spread is 1.29. A bad year is as deep as those since 1961, and deeper as the planet warms.
    const weather = ahead ? Math.max(0, -draws.tails('harvest', 0, year, 5) * harvest.spread / 1.29) : 0, lostHarvest = weather * (1 + harvest.perDegree * Math.max(0, warming - warmingAtStart))
    // 3. Scarce goods: a seller at war or in turmoil sells less, and the price moves for everyone.
    // Trade was counted with the wars of that time in it. Which of them are on a seller's own soil is known once the first year has been played, so what sellers lose to them is counted then, and only what comes on top is a shortage.
    // Oil also stops at a strait, by an embargo or by a war: 1973, 1979, 1980, 1990 and 2026, five times in 54 years, 9.3% of them.
    // It comes more often in a year after a state of the Gulf has fought another, a quarter of all years here, so that 9.5% of years hold one. It takes from the sellers there one of the five losses of the record.
    const quarrel = ahead ? events.filter((event) => (event.type === 'clash' || event.type === 'interstate-war') && event.year >= year - 1 && event.places.some((iso3) => strait.has(iso3))).slice(-1) : []
    const shut = ahead && year > from + 1 && draws.uniform('strait shut', 0, year) < (quarrel.length > 0 ? 0.25 : 0.045) ? [0.075, 0.085, 0.065, 0.065, 0.13][Math.floor(5 * draws.uniform('strait loss', 0, year))] : 0
    for (const good of goods) {
      if (year === from + 2) { good.kept.clear(); good.usual = -1 }
      good.before = good.price
      let missing = 0, held = 0
      let worst: Country | null = null
      good.sold = good.sells
      good.sells = new Map()
      for (const { place, share } of good.sellersAt) {
        // What a taken island no longer sells comes back by half every five years after the first five (judged).
        const cut = good.id === 'chips' && place.held && judged ? (1 - judged.strait.chips) * Math.pow(0.5, Math.max(0, year - place.held.year - 5) / 5) : 0
        const torn = share * Math.max(cut, clamp(0.3 * Number(place.civil === 2) + 0.35 * Number(place.interstate === 2 && place.home) + 0.2 * place.shock + (year - place.coupYear <= 1 ? 0.1 : 0), 0, 0.85)), lost = Math.max(torn, good.id === 'oil' && strait.has(place.iso3) ? (share * shut) / through : 0)
        missing += lost
        held += torn
        // What it lost already when the trade was counted is in the count.
        if (!good.kept.has(place.at)) good.kept.set(place.at, 1 - torn / share)
        good.sells.set(place.at, Math.min(1, (1 - lost / share) / good.kept.get(place.at)!))
        if (lost > 0.015 && (worst === null || lost > (worst as Country).lost)) { worst = place; place.lost = lost }
      }
      const usual = good.usual < 0 ? held : good.usual
      good.usual = usual * 0.8 + missing * 0.2
      const jump = Math.max(0, missing - usual)
      const eased = good.id === 'oil' || good.id === 'gas' ? clamp(last.oil, 0.25, 1) : 1
      // Grain has a price scale of its own, measured on calories.
      const failed = good.id === 'grain' ? lostHarvest : 0
      good.price = 1 + (good.price - 1) * 0.55 + (Math.exp((jump * eased + failed) * (good.id === 'grain' ? harvest.price : squeeze)) - 1)
      good.short = -1
      if (jump > 0.035 && worst) {
        const place = worst as Country
        const event = happen({ year: year, type: 'shortage', key: `shortage:${good.id}:${year}`, places: [place.iso3], about: good.id, size: good.price, because: [...(good.id === 'oil' && shut > 0 ? quarrel.map((event) => event.n) : []), ...(place.civil === 2 ? unrest(place) : []), ...(place.held && year - place.held.year <= 3 ? [place.held.n] : why(place, year, ['interstate-war', 'interstate-rise'], 3, 1)), ...why(place, year, ['coup', 'coup-failed'], 1, 1), ...blowOf(place, year), ...(place.shock > 0.1 && year - jolt.year <= 1 ? [jolt.n] : [])] })
        // Taken out, the price only keeps what is left of earlier shortages.
        if (event) good.short = event.n
        else good.price = 1 + (good.before - 1) * 0.55
      } else if (failed > harvest.told) {
        // The warming since the start is named only when the same weather would have made no news without it.
        const fields = good.sellersAt.filter(({ place }) => place.pop > 1e7), most = draws.pick('harvest where', 0, year, fields, ({ share }) => share)
        const event = happen({ year: year, type: 'shortage', key: `shortage:harvest:${year}`, places: most ? [most.place.iso3] : [], about: 'grain', detail: 'harvest', size: good.price, because: weather > harvest.told ? [] : events.filter((entry) => entry.type === 'warming').slice(-1).map((entry) => entry.n) })
        if (event) good.short = event.n
        else good.price = 1 + (good.before - 1) * 0.55
      }
    }

    // Log-odds that dear grain adds to a famine.
    const dearness = harvest.famine * Math.max(0, (goods.find((good) => good.id === 'grain')?.price ?? 1) - 1)

    // 4. Shocks of nature and disease.
    let plague = 0, leaving = 0
    // The best year on record, 2021, grew 3.5 points faster than the average of all years since 1951: what a deeper fall leaves to regain takes more years.
    const back = Math.min(regain, 0.035), rebound = back + echoes
    regain -= back
    echoes = 0
    for (const c of countries) { c.killed = 0; c.starved = 0; c.elders = 0; c.eased = 0; c.slowly = 0; c.slain = 0; c.shock *= 0.5; c.warLoss = 0; c.fled = 0 }
    broken.share.fill(0); broken.worst = 0; broken.n = -1
    // The dead of what strikes no country more than another, and the share of the world's output it takes.
    let strewn = 0
    if (ahead) for (const hazard of setup.hazards) {
      if (hazard.general) continue
      const often = hazard.yearly * (hazard.kind === 'pandemic' ? 1 + (moreDisease - 1) * clamp((year - 2026) / 24, 0, 1) : 1)
      if (spent(hazard, year) || hazard.before?.some((name) => done.has(name)) || draws.uniform('hazard', hazard.id, year) >= often * (hazard.kind === 'flood' || hazard.kind === 'storm' ? timesAsOften({ kind: 'rain', warming: warming }) / timesAsOften({ kind: 'rain', warming: warmingAtStart }) : 1)) continue
      const key = `hazard:${hazard.id}:${year}`
      const spreadOf = Math.exp(fromQuantiles({ u: draws.uniform('hazard size', hazard.id, year), p10: Math.log(Math.max(1, hazard.deaths.low)), p50: Math.log(Math.max(1, hazard.deaths.middle)), p90: Math.log(Math.max(1, hazard.deaths.high)) }))
      const deaths = Math.min(spreadOf, hazard.deaths.high * 3)
      if (hazard.kind === 'pandemic') {
        const event = happen({ year: year, type: 'pandemic', key: key, places: hazard.places.slice(0, 1), about: hazard.id, size: deaths })
        if (event) { plague += deaths; if (hazard.id === 'pandemic-covid-size') leaving += deaths; jolt = { n: event.n, year: year } }
        continue
      }
      const event = happen({ year: year, type: 'hazard', key: key, places: hazard.places, about: hazard.id, size: deaths })
      if (!event) continue
      struck.set(hazard.id, year)
      const place = countries[index.get(hazard.places[0] ?? '') ?? -1]
      // Nobody knows where the next Tambora will be. What has no place takes its dead and its share of output from every country.
      if (place) place.killed += Math.min(place.pop * 0.3, deaths)
      else strewn += deaths
      for (const c of place ? [place] : countries) {
        c.shock = Math.min(1, c.shock + hazard.damage * 4)
        if (hazard.damage >= 0.01) c.blow = { n: event.n, year: year }
        c.gdp = poorer(c.gdp, Math.log(1 - Math.min(0.4, hazard.damage)))
      }
    }
    // Every other great earthquake, flood and storm, as often and as deadly as on record (scripts/century/disasters.py). The countries struck grew as fast in the year and the next as before it, so none loses output.
    if (year !== known) for (const c of countries) for (const kind of kindsOf) {
      const { base, income, people: more, places } = setup.disasters.kinds[kind]
      // Where the ground or the sea does not make them, none comes.
      if (places[c.iso3] === undefined) continue
      const least = bound(c, setup.disasters.least), wanted = bound(c, setup.disasters.great), named = namedIn.get(`${kind} ${c.iso3}`), sort = { kind: setup.disasters.kinds[kind], top: topOf({ kind: setup.disasters.kinds[kind], worst: setup.disasters.worst, people: c.pop, least: least }) }
      const shield = ahead ? start.countries[c.at].gdp * Math.max(0.2, c.gdp / start.countries[c.at].gdp) ** (kind === 'earthquake' ? 1 : shielding[response] * shieldOf[kind]) : c.gdp
      const more3 = ahead && kind !== 'earthquake' ? timesAsOften({ kind: 'rain', warming: warming }) / timesAsOften({ kind: 'rain', warming: warmingAtStart }) : 1
      const often = more3 * logistic(base + income * (Math.log(shield) - 9) + more * (Math.log(c.pop) - 16) + places[c.iso3]) - (named === undefined ? 0 : named / Math.max(1e-3, shareOver({ ...sort, times: wanted / least })))
      if (draws.uniform(`great ${kind}`, c.at, year) >= often) continue
      const deaths = least * sizeAt({ ...sort, place: draws.uniform(`great ${kind} size`, c.at, year) })
      // A smaller one is among the usual deaths.
      if (deaths < wanted) continue
      const event = happen({ year: year, type: 'hazard', key: `hazard:great-${kind}:${c.iso3}:${year}`, places: [c.iso3], about: `great-${kind}`, size: deaths })
      if (event) c.killed += deaths
    }
    if (judged) {
      const made = judged.engineeredPandemic.now + (judged.engineeredPandemic.later - judged.engineeredPandemic.now) * clamp((year - 2026) / 34, 0, 1.3) + (agi && year > remote ? plagues[response] : 0)
      if (draws.uniform('made pandemic', 0, year) < made) {
        const deaths = Math.min(last.pop * 0.6, 1e7 * Math.pow(draws.uniform('made size', 0, year), -1 / 0.6))
        const event = happen({ year: year, type: 'pandemic', key: `pandemic:made:${year}`, places: [], about: 'engineered', size: deaths })
        if (event) { plague += deaths; jolt = { n: event.n, year: year } }
      }
    }
    // 4b. Heat, less the cold that no longer kills: the old die of both. Then epidemics that take decades, as HIV does (dangers.ts).
    if (risky && year !== known) {
      for (const c of countries) {
        const own = { temperature: warmthOf(c.iso3), richer: c.gdp / start.countries[c.at].gdp }
        const dead = c.pop * (heatDeaths({ ...own, over: warming - chillIn(year) - heatFrom }) - heatDeaths({ ...own, over: warmingAtStart - heatFrom }))
        if (dead > 0) { c.killed += dead; c.elders += dead; c.slowly += dead } else c.eased -= dead
      }
      if (draws.uniform('slow epidemic', 0, year) < slowOften) {
        const toll = slowToll * Math.exp(0.7 * draws.normal('slow epidemic size', 0, year)), event = happen({ year: year, type: 'epidemic', key: `epidemic:${year}`, places: [], size: toll * last.pop })
        const weights = countries.map((c) => c.pop * clamp((12000 / c.gdp) ** 0.7, 0.05, 4) * Math.exp(0.8 * draws.normal('slow epidemic luck', c.at, year))), all = weights.reduce((sum, value) => sum + value, 0)
        if (event) slowOnes.push({ year: year, toll: toll, weights: weights.map((value) => value / all) })
      }
      for (const { year: first, toll, weights } of slowOnes) for (const c of countries) { const dead = Math.min(0.012 * c.pop, last.pop * toll * slowPart({ age: year - first }) * weights[c.at]); c.killed += dead; c.slowly += dead }
    }
    const weight = countries.reduce((sum, c) => sum + c.pop * Math.exp(0.25 * c.child), 0)
    if (strewn > 0) for (const c of countries) c.killed += Math.min(c.pop * 0.3, (c.pop * strewn * Math.exp(0.25 * c.child)) / weight)
    if (plague > 0) {
      for (const c of countries) {
        const died = Math.min(0.7, (plague * Math.exp(0.25 * c.child)) / weight)
        c.killed += c.pop * died
        c.elders += (c.pop * died * leaving) / plague
        // The influenza of 1918 killed 2% and cost 6% of output (Barro, Ursúa and Weng 2020, NBER 26866), which the world's shock below holds. Beyond that, disease costs a quarter of what the same deaths cost by war and hunger.
        collapse(c, 0.25 * Math.max(0, died - 0.02))
        c.shock = Math.min(1, c.shock + clamp(plague / last.pop / 0.004, 0, 0.6))
      }
      const cost = clamp(0.015 + (plague / last.pop) * 6, 0, 0.12), hit = 0.05 * clamp(plague / last.pop / 0.004, 0, 0.6), carry = g.world.carry
      shared -= cost
      // Of the 6 points that output per person lost against its trend in 2020, 4.2 were back by 2024, nearly all in the first year.
      // Both shocks leave echoes: the next year takes back its own, the later ones what is regained in them.
      regain += 0.7 * (cost + hit) + hit / 2 + (cost * carry * carry) / (1 - carry)
      echoes = hit / 2 + cost * carry
    }

    // Slow walks in log-odds, each stretched by what earlier starts missed of its own kind of violence. Half their variance comes off,
    // so that not knowing the future changes the spread of wars and hardly their mean number: 337 years of civil war a century with the walks, 322 without (200 futures).
    for (const name of ['fighting', 'coups', 'between', 'war'] as const) {
      const step = tuned.widen[name] * 0.055
      era[name] += step * draws.normal(`era ${name}`, 0, year) - step ** 2 / 2
    }
    for (const name of ['child', 'births', 'life', 'carbon'] as const) {
      const { spread, carry } = rates.health[name].slow.world, together = rates.health.tie.together, own = draws.normal('era health', name, year)
      era[name] = carry * era[name] + spread * Math.sqrt(1 - carry * carry) * (name === 'life' ? together * draws.normal('era health', 'child', year) + Math.sqrt(1 - together ** 2) * own : own)
    }
    era.wave = rates.democracy.wave.carry * era.wave + rates.democracy.wave.spread * Math.sqrt(1 - rates.democracy.wave.carry ** 2) * draws.normal('era wave', 0, year)
    // Under the yearly wave of democracy runs a slow one: averages of ten years lie further apart on the record than single years explain.
    const { slow: tide } = rates.democracy.wave, still = Math.pow(tide.carry, 0.1)
    era.tide = still * era.tide + tuned.widen.democracyWorld * tide.spread * Math.sqrt(1 - still * still) * draws.normal('era tide', 0, year)

    // 5. What each country looks like as the year begins, in the inputs of the fitted rates.
    const looks = countries.map((c) => look({ c: c, countries: countries, year: year }))

    // 6. Fighting inside countries. The fitted chance is moved by the country file, then the world total is put back.
    const chance = looks.map((x, at) => (countries[at].civil === 0 && !territories.has(countries[at].iso3) ? logistic(rules.onset.base + tuned.lean.onset + era.fighting + strainOf(countries[at]) + dot(rules.onset.weights, developed(x, at, brings.onset))) : 0))
    // A shock moves where conflicts begin. When every country is shocked at once none stands out, so the mean comes off before the world's total is put back: else a replay without an epidemic would keep the epidemic's total.
    const usualShock = 1 + 0.8 * chance.reduce((sum, value, at) => sum + value * countries[at].shock, 0) / Math.max(1e-9, chance.reduce((sum, value) => sum + value, 0))
    // Where every quarrel is settled nobody is left to fight, and the chance goes to the other countries.
    const lean = countries.map((c) => Number(c.divides.length === 0 || c.divides.some((divide) => likely(divide) > 0)) * c.stake * (c.cast ? c.cast.tilt.civilWar : 1) * clamp(Math.exp(0.5 * Math.max(-1, ...c.divides.map((divide) => (divide.away ? -1 : (divide.heat - divide.rung) * Math.min(1, divide.share * 3))))), 0.6, 1.8) * (1 + 0.8 * c.shock) / usualShock * (year <= c.mindful ? c.again : 1) * Math.exp(links.fallToStart * near(c.lastFall)))
    // The file says where, the record how many: among countries that never fought, among those in their first three years of peace and among the others. With one total for all, the files gave to old fighting what the record gives to peace, and nearly nothing was left for a country's first conflict.
    const stages = countries.map((c) => (c.past === 0 ? 0 : c.calm <= 3 ? 1 : 2))
    const put = [scale.onset, scale.fresh, scale.calm].map((which, stage) => total(year, which, putBack({ values: chance.map((value, at) => (stages[at] === stage ? value : 0)), leans: lean, cap: mostStarts })))
    // The same for small conflicts that grow into wars: the file says where, the record how many.
    const mains = countries.map((c) => (c.civil === 1 ? (draws.pick('main front', c.at, year, c.divides.filter((divide) => divide.burning), (entry) => entry.share) ?? c.divides[0]) : undefined))
    const growing = looks.map((x, at) => (countries[at].civil === 1 ? logistic(rules.rise.base + dot(rules.rise.weights, developed(x, at, brings.rise))) * Math.exp(tuned.lean.rise + 0.4 * era.fighting + era.war) : 0))
    const eager = countries.map((c, at) => (c.cast?.tilt.civilWar ?? 1) ** 0.5 * Math.sqrt(ready(mains[at])))
    const putRise = total(year, scale.rise, putBack({ values: growing, leans: eager }))
    // A new conflict is a war at once as often as in the record; the divides say where.
    const atOnce = looks.map((x, at) => (countries[at].civil === 0 ? Math.min(mostStarts, chance[at] * lean[at] * put[stages[at]]) * logistic(rules.onsetWar.base + dot(rules.onsetWar.weights, x)) : 0))
    const putAtOnce = total(year, scale.atOnce, putBack({ values: atOnce, leans: countries.map((c) => readiness(c.divides)) }))
    // How the fighting ends. Where the rebels win, the files say who and the record how often: with what each side fights for and its arms unknown, as they are to the fitted rule, the world's victories of a year are as many as with the files.
    // Rebels whom their file puts far below the army keep the chance that the record gives such rebels: two of 93 won.
    const rateOf = (name: keyof typeof rules, x: Look): number => logistic(rules[name].base + dot(rules[name].weights, x))
    // One divide stands for the fighting from its first event to its end, so that a war over the hills of Manipur does not end in Kashmir.
    const fronts = countries.map((c) => (c.civil > 0 && !c.held ? ((c.front?.burning ? c.front : null) ?? draws.pick('main front', c.at, year, c.divides.filter((divide) => divide.burning), (entry) => entry.share) ?? c.divides[0]) : undefined))
    const stopping = looks.map((x, at) => (countries[at].civil === 0 || countries[at].held ? 0 : countries[at].civil === 1 ? rateOf('fade', x) : rateOf('stop', x) * Math.exp(-0.5 * era.war)))
    // An armed group that fights for a region, a people's land or a trade wins the running of it, not of the whole country. A past start has no country files. Its rebels have no name, and what they fight for is drawn as often as on the record.
    const apart = fronts.map((main, at) => (main === undefined ? draws.uniform('aim', at, year) < ends.region : main.local === true || (main.national !== true && ['regional', 'ethnic', 'criminal'].includes(main.kind))))
    const winning = countries.map((c, at) => {
      if (stopping[at] === 0) return { plain: 0, file: 0, most: 0, held: false }
      const main = fronts[at], plain = usualWins({ c: c, x: looks[at], region: false })
      return { held: main !== undefined && main.strength < 0, plain: stopping[at] * (1 - ends.region) * plain, most: stopping[at] * winsOf({ c: c, x: looks[at], region: false, strength: 2 }), file: main === undefined ? stopping[at] * (1 - ends.region) * plain : apart[at] || main.rebel === null || main.unarmed ? 0 : stopping[at] * (toldOf(year) * winsOf({ c: c, x: looks[at], region: false, strength: main.strength }) + (1 - toldOf(year)) * plain) }
    })
    const putWins = total(year, scale.wins, winning.some(({ file, held }) => file > 0 && !held) ? putBack({ values: winning.map(({ plain }) => plain), leans: winning.map(({ plain, file }) => (plain > 0 ? file / plain : 0)), cap: winning.map(({ most }) => most), held: winning.map(({ held }) => held) }) : 1)
    for (const c of countries) {
      // An island held by another state has no war of its own.
      if (c.held) { c.civil = c.fronts = c.fallen = 0; continue }
      const x = looks[c.at]
      const rate = (name: keyof typeof rules): number => rateOf(name, x)
      if (year === known) { settleKnown(c, year); c.peak = c.civil > 0 ? Math.max(c.peak, c.civil) : 0; c.fallen = countedIn(c, year); c.killed += c.fallen; continue }
      const u = draws.uniform('fighting', c.at, year)
      if (c.civil === 0) {
        if (u >= Math.min(mostStarts, chance[c.at] * lean[c.at] * put[stages[c.at]] * spreads * angrier(c, 'fighting'))) continue
        const divide = draws.pick('which divide', c.at, year, c.divides, likely)
        const war = draws.uniform('war at once', c.at, year) < rate('onsetWar') * ready(divide) * putAtOnce
        const event = happen({ year: year, type: war ? 'war-start' : 'conflict-start', key: `conflict:${c.iso3}:${year}`, places: [c.iso3], about: divide?.id, actors: divide && fightersOf(c, divide), because: [...heated(divide, year), ...(year - c.ousted.year <= 3 ? [c.ousted.n] : []), ...why(c, year, ['coup', 'coup-failed', 'slump', 'democracy-falls'], 3, 2), ...neighbourWars(c)] })
        if (!event) continue
        c.civil = war ? 2 : 1
        if (year - c.lastStart > 5) c.wound += wounds.start * sized(c)
        c.lastStart = year
        c.fronts = 1
        c.fight = event.n
        c.peak = c.civil
        if (divide) { divide.burning = true; if (!divide.unarmed) divide.arms = 1; divide.heat = 4 + Number(war); divide.last = [event.n]; c.front = divide }
      } else {
        const main = fronts[c.at], end = stopping[c.at]
        const turn = c.civil === 1 ? growing[c.at] * eager[c.at] * putRise : rate('cool') * Math.exp(-0.5 * era.war)
        if (u < end) {
          const region = apart[c.at], victor = main?.rebel ?? null, met = strengthAt(draws.uniform('rebel strength', c.at, year))
          const strength = main === undefined ? met : toldOf(year) * main.strength + (1 - toldOf(year)) * met
          // A side without arms wins no battle. It can bring the government down as often as unarmed campaigns have since 2010 (Chenoweth 2020).
          if (main?.unarmed && draws.uniform('uprising', c.at, year) < number('mass-campaign-succeeds', 0.34)) { rise({ c: c, main: main, year: year }); continue }
          const own = winsOf({ c: c, x: x, region: region, strength: strength })
          const wins = main !== undefined && (victor === null || main.unarmed) ? 0 : region || (main !== undefined && main.strength < 0) ? own : Math.min(winsOf({ c: c, x: x, region: false, strength: 2 }), own * putWins)
          const drawn = endOf({ u: draws.uniform('how it ends', c.at, year), wins: wins, shares: ends.shares[region ? 'region' : 'state'][c.peak === 2 ? 'war' : 'small'] })
          // Where the army is a foreign one, there is no victory of the government to announce: its guns fall silent.
          const how = drawn === 'rebel victory' && region ? 'self-rule' : drawn === 'government victory' && main?.foreign ? 'ceasefire' : drawn
          const event = happen({ year: year, type: 'conflict-end', key: `peace:${c.iso3}:${year}`, places: [c.iso3], about: main?.id, detail: how, actors: main && fightersOf(c, main), because: unrest(c) })
          if (!event) continue
          atPeace({ c: c, main: main, how: how, event: event })
          if (how === 'rebel victory') install({ c: c, victor: victor, year: year })
        } else if (u > 1 - Math.min(0.5, turn)) {
          const event = happen({ year: year, type: c.civil === 1 ? 'conflict-rise' : 'conflict-cool', key: `turn:${c.iso3}:${year}`, places: [c.iso3], about: main?.id, actors: main && fightersOf(c, main), because: [...unrest(c), ...(c.civil === 1 ? why(c, year, ['coup', 'democracy-falls'], 3, 1) : [])] })
          if (!event) continue
          // A war that cools started nothing: what the fighting leads to later still goes back to what began it or made it worse.
          if (c.civil === 1) c.fight = event.n
          c.civil = c.civil === 1 ? 2 : 1
          c.peak = Math.max(c.peak, c.civil)
          if (main) { main.heat = 3 + c.civil; main.last = [event.n]; c.front = main }
        }
        if (c.civil > 0) recount(c, year, x)
      }
      c.fallen = deathsOf(c, year)
      c.killed += c.fallen
    }

    // 7. Fighting between states.
    fightBetween(year)

    // 7b. Famine, after the fighting that brings most of them. The chance, the dead and the years come from the famines of 100,000 deaths or more on record; dear grain adds to it.
    // The richest country on record where one began had the income of Nigeria in 2016. Beyond it the chance is judged to fall with the eighth power of income: the square would let one famine in seven begin above it, the fourth one in twenty, and none has.
    // Nor has a state of fewer than 5 million people had one, but for occupied East Timor. Below that it falls with the square of the people.
    for (const c of countries) {
      if (c.hunger.last >= year) { const dead = Math.min(c.pop * 0.08, c.hunger.yearly); c.killed += dead; c.starved += dead; continue }
      if (year === known || year - c.hunger.last < 2) continue
      const x = looks[c.at], { base, weights, size, spread, years } = rates.famine
      const often = logistic(base + weights.income * x.income + weights.war * Number(c.civil === 2) + weights.open * x.open + weights.people * (Math.log(c.pop) - 16) + dearness) * (ahead ? timesAsOften({ kind: 'drought', warming: warming }) / timesAsOften({ kind: 'drought', warming: warmingAtStart }) : 1) * Math.min(1, (8600 / c.gdp) ** 8) * Math.min(1, (c.pop / 5e6) ** 2)
      if (draws.uniform('famine', c.at, year) >= often) continue
      const lasts = Math.min(6, years[Math.floor(draws.uniform('famine years', c.at, year) * years.length)])
      // The list begins at 100,000 dead. A smaller draw is mirrored above that line, so that famines do not pile up on it.
      const toll = Math.exp(size + spread * draws.normal('famine dead', c.at, year)), least = Math.min(100_000, c.pop * 0.02)
      const dead = Math.min(toll < least ? least ** 2 / toll : toll, c.pop * 0.12)
      const event = happen({ year: year, type: 'famine', key: `famine:${c.iso3}:${year}`, places: [c.iso3], size: dead, lasts: lasts, because: [...(c.civil === 2 ? unrest(c) : []), ...goods.filter((good) => good.id === 'grain' && good.short >= 0).map((good) => good.short), ...blowOf(c, year)] })
      if (event) { c.hunger = { last: year + lasts - 1, yearly: dead / lasts, n: event.n }; c.killed += c.hunger.yearly; c.starved += c.hunger.yearly }
    }

    // 8. Coups, uprisings, elections and the slow drift of democracy. The files move the shares, the fitted totals stay.
    // No democracy richer than Spain in 1981 has faced an attempt, in 2,000 country-years above that income. Beyond it the chance is judged to fall with the square of income.
    const plots = looks.map((x, at) => Number(!territories.has(countries[at].iso3)) * logistic(rules.coup.base + tuned.lean.coup + era.coups + (rates.rates.coup.own?.[countries[at].iso3] ?? 0) + dot(rules.coup.weights, developed(x, at, brings.coup))) * (countries[at].libdem > 0.5 ? Math.min(1, (25_000 / countries[at].gdp) ** 2) : 1))
    // A crisis makes a coup likelier where it is, and the world's total stays that of the record.
    const shaken = countries.map((c) => Math.exp(links.startToCoup * near(c.lastStart) + links.fallToCoup * near(c.lastFall)))
    const putCoups = total(year, scale.coup, putBack({ values: plots, leans: countries.map((c) => (c.cast?.tilt.coup ?? 1) * shaken[c.at]) }))
    const open = countries.map((c) => loose(c.libdem) * stirred(c))
    const putLess = total(year, scale.less, putBack({ values: open, leans: countries.map((c) => downhill(c, year)) }))
    const putMore = total(year, scale.more, putBack({ values: open, leans: countries.map((c) => uphill(c, year)) }))
    for (const c of countries) govern(c, year, looks[c.at], { plot: plots[c.at] * putCoups * shaken[c.at] * spreads * angrier(c, 'coup'), less: putLess * falling(c), more: putMore * angrier(c, 'rise') })
    // The coups of 2026 are read, not drawn.
    if (year === known) for (const { iso3, won } of setup.tried ?? []) {
      const c = countries[index.get(iso3)!], event = happen({ year: year, type: won ? 'coup' : 'coup-failed', key: `known:coup:${iso3}`, places: [iso3], detail: 'known', actors: c.army ? [c.army] : [] })
      if (event) { c.sinceCoup = 0; c.coupYear = year }
    }

    // 9. What the sides of each divide do short of war.
    if (!quiet) for (const c of countries) act(c, year)

    // 10. AI that escapes, and people who use it to take a country.
    if (judged && path !== 'none' && path !== 'stall' && year > remote - 2) {
      const left = Math.max(5, 2100 - remote + 2)
      const chanceOf = (chance: number): number => (agi ? dangerIn({ year: year, from: opening, century: chance }) : 1 - Math.pow(1 - chance, 1 / left))
      if (draws.uniform('escape', 0, year) < chanceOf(judged.lossOfControl[path])) {
        const terminal = draws.uniform('escape end', 0, year) < judged.lossOfControl.terminal
        const share = terminal ? 0.97 : Math.min(0.5, (judged.lossOfControl.least ?? 0.01) * Math.pow(draws.uniform('escape size', 0, year), -1 / 0.9))
        const event = happen({ year: year, type: terminal ? 'ruin' : 'ai', key: `ai:escape:${year}`, places: ['USA'], about: 'escape', size: share * last.pop })
        if (event) { jolt = { n: event.n, year: year }; for (const c of countries) { c.killed += c.pop * share; c.shock = 1; collapse(c, share) } if (terminal) { ruinYear = year; ending = 'machines' } }
      }
      if (draws.uniform('misuse', 0, year) < chanceOf(judged.misuse[path])) {
        const target = draws.pick('misuse where', 0, year, countries.filter((c) => c.libdem > 0.5), (c) => (1.1 - c.libdem) * Math.sqrt(c.pop))
        if (target) {
          const event = happen({ year: year, type: 'takeover', key: `takeover:${target.iso3}:${year}`, places: [target.iso3], about: 'ai', actors: target.army ? [target.army] : [], because: why(target, year, ['democracy-falls'], 4, 1) })
          if (event) { target.libdem = 0.12; target.reference = 0.12; target.ruler = null; target.blocs = []; target.seized = true }
        }
      }
    }
    if (ahead && !came.work && year >= Math.round(remote)) { came.work = true; happen({ year: year, type: 'ai', key: 'ai:remote-work', places: ['USA'], about: 'remote-work' }) }
    if (ahead && !came.robots && year >= Math.round(robotYear)) { came.robots = true; happen({ year: year, type: 'ai', key: 'ai:robots', places: ['CHN'], about: 'robots', because: events.filter((event) => event.key === 'ai:remote-work').map((event) => event.n) }) }

    // 11. Growth, health, births, moves, carbon.
    const frontier = median(countries.map((c) => c.gdp).sort((a, b) => b - a).slice(0, 25))
    // How many years behind the United States a country's gains from AI come, set by its income in the year they begin there. Counted anew each year, a country that grows would skip some of them.
    const lagOf = (c: Country): number => (c.iso3 === 'USA' ? 0 : c.iso3 === 'CHN' ? 1 : clamp(16 - 6 * (Math.log(c.gdp) - 8.5), 2, 18))
    // Rich countries gain more than twice what the poorest do (Cerutti and others, IMF 2025), or as much: each century draws where between the two. A country in between gains by its income.
    if (year - remote + 3 > 0) for (const c of countries) if (c.behind === null) { c.behind = lagOf(c); c.gains = 1 - (1 - reaches) * clamp(Math.log(40_000 / c.gdp) / Math.log(40_000 / 3000), 0, 1) }
    // Jobs go once AI can do the work: first in the richest countries, then by the years that AI takes to reach the others.
    if (jobs && remote < 2200) for (const c of countries) {
      const { office } = jobs.places[c.iso3], late = c.behind ?? lagOf(c)
      const desks = Math.max(c.taken.desks, agi ? jobPace.most * spreadBy({ since: year - remote - late, spread: agi.spread }) : goneBy({ since: year - remote - late, pace: jobPace })), hands = Math.max(c.taken.hands, goneBy({ since: year - robotYear - late, pace: { ...jobPace, width: 2.5 } }))
      c.idle = { desks: c.idle.desks * (1 - jobPace.back) + desks - c.taken.desks, hands: c.idle.hands * (1 - jobPace.back) + hands - c.taken.hands }
      c.taken = { desks: desks, hands: hands }
      // Where AGI has come, those who found other work earn less than they did: a part of the lost pay stays lost, and with it of the taxes on it.
      const less = agi ? agi.less : 0, short = (sort: 'desks' | 'hands'): number => c.idle[sort] + less * Math.max(0, c.taken[sort] - c.idle[sort])
      const loss = lossOf({ office: office, desks: short('desks'), hands: short('hands'), gdp: c.gdp, response: response })
      c.unpaidMore = loss.household - c.unpaid; c.unpaid = loss.household; c.untaxed = loss.tax
      c.surplus = surplusOf({ jobs: jobs, iso3: c.iso3, desks: c.idle.desks })
    }
    let gdpNew = 0, carbonNew = 0
    /** The mean of a value over countries, each weighed by its output. */
    const weighed = (value: (c: Country) => number): number => countries.reduce((sum, c) => sum + c.pop * c.gdp * value(c), 0) / countries.reduce((sum, c) => sum + c.pop * c.gdp, 0)
    const leaning = outlook ? broughtBy({ outlook: outlook, year: year }) : tuned.lean.growth
    const worldRuin = countries.reduce((sum, c) => sum + c.pop * c.ruin, 0) / countries.reduce((sum, c) => sum + c.pop, 0)
    const drift = (part: Slow, now: number, name: string, c: Country, widen: number, luck = draws.normal(name, c.at, year)): number => {
      const carry = Math.pow(part.carry, 0.1)
      return now * carry + widen * part.spread * Math.sqrt(1 - carry * carry) * luck
    }
    const { tie } = rates.health
    /** Luck with life expectancy that goes with luck in child deaths as it did on the record. */
    const alike = (childLuck: number, own: number): number => tie.together * childLuck + Math.sqrt(1 - tie.together ** 2) * own
    const cleanOf = (when: number): number => (ahead ? 0.027 * cleanPace * logistic((when - cleanYear) / 7) + helped.clean * 0.4 : 0)
    /** China builds more than half of the world's new solar and wind power, and is taken to be eight years ahead of the others. Judged. */
    const extraCleans = { others: cleanOf(year), CHN: cleanOf(year + 8) }
    /** What a country sells of a good, as a share of its output: what it sold at the start, less as the world burns less oil, and less as its own output stands under the largest it has had. So nobody sells more than it makes. */
    const salesOf = (good: (typeof goods)[number], c: Country, oil: number): number => (Math.max(0, -(good.net[c.iso3] ?? 0)) * 1e6 * (fuels.has(good.id) ? oil : 1)) / (Math.max(c.most, c.pop * c.gdp) * setup.goods.dollars[c.iso3])
    /** Workers who come and go keep the Gulf states at the ages of work. That is no growth of their own, so there the rule adds nothing for it. */
    const settled = looks.filter((_, at) => !gulf.has(countries[at].iso3)), workHere = settled.reduce((sum, x) => sum + x.work, 0) / settled.length
    // Countries richer than the frontier fall back towards it. Year by year the fit sees little of it; over ten years they have lost 2.6 to 3.9 points of growth a year for each step of e above the United States since 1960,
    // all of it among sellers of oil. Taken for all by judgment: without it the richest country of 2100 would stand at 16 times the world's average. It stood at 28 in 1960, 10 in 1990 and 6 in 2024.
    // A country under its best income of the last twenty years grows faster: what it had learned and built is not all gone. What a catastrophe or a broken trade took has a way back of its own.
    const told = countries.map((c) => {
      const x = looks[c.at], gap = Math.log(c.gdp / frontier), fallen = Math.max(0, c.best[0].income - Math.log(c.gdp) - c.ruin - c.trade)
      return g.gap * gap + (g.above - 0.035) * Math.max(0, gap) + g.regain * (year - c.best[0].year >= 10 ? 1 : regained10) * fallen + g.open * x.open + (gulf.has(c.iso3) ? 0 : g.work * (x.work - workHere)) + g.lives * ((c.life - 70) / 10)
    })
    /** What sets countries apart says who grows faster, not how fast the world grows: weighed by output it adds up to nothing. */
    const balance = weighed((c) => told[c.at])
    // One part of it moves the world as well: with fewer people at the ages of work than at the start, a world makes less per person.
    const atWork = weighed((c) => (gulf.has(c.iso3) ? workHere : looks[c.at].work))
    workAtStart ??= atWork
    const aged = g.work * (atWork - workAtStart)
    /** How far each country has outgrown the average person's, on average over about ten years. */
    const usualGrowth = countries.reduce((sum, c) => sum + c.pop * c.change, 0) / countries.reduce((sum, c) => sum + c.pop, 0)
    /** The share of the world's output in states that failed to pay in the last three years. */
    const failing = weighed((c) => Number(year - c.debtYear <= 3))
    for (const c of countries) c.outgrown += 0.1 * (c.change - usualGrowth - c.outgrown)
    const areaLuck = Object.fromEntries(slowNames.map((name) => {
      const drawn = areas.map((area) => draws.normal(`area ${name}`, area.name, year)), mean = drawn.reduce((sum, luck, k) => sum + luck * areaShares[k], 0)
      return [name, drawn.map((luck) => (luck - mean) * areaStretch)]
    })) as Record<SlowName, number[]>
    for (const [k, area] of areas.entries()) for (const name of slowNames) {
      const { spread, carry } = slowParts[name].area, kept = Math.pow(carry, 0.1)
      area.slow[name] = area.slow[name] * kept + (name === 'growth' && ahead && year <= 2031 ? reined : tuned.widen[name]) * spread * Math.sqrt(1 - kept * kept) * (name === 'life' ? alike(areaLuck.child[k], areaLuck.life[k]) : areaLuck[name][k])
      if (name === 'growth' && year === 2031) area.lead = area.members.reduce((sum, c) => sum + (c.outlook === null ? 0 : c.lasting), 0) / Math.max(1, area.members.filter((c) => c.outlook !== null).length)
    }
    // The pace of the whole world strays as well, for a decade or so at a time. Past starts say how much further than the record before them showed.
    for (const name of ['child', 'births', 'life', 'carbon'] as const) {
      const { shared: strays = 0, area: { carry } } = slowParts[name], kept = Math.pow(carry, 0.1), luck = draws.normal('world slow', name, year)
      everywhere[name] = everywhere[name] * kept + tuned.widen[`${name}World`] * strays * Math.sqrt(1 - kept * kept) * (name === 'life' ? alike(draws.normal('world slow', 'child', year), luck) : luck)
    }
    /** The whole slow part of a country: its own, its area's and the world's, and in growth the pace that is its own for good. To 2031 the Fund's forecast holds that. */
    const slowOf = (name: SlowName, c: Country): number => c.slow[name] + areaOf[c.at].slow[name] * (name === 'growth' ? swing(c) : 1) + everywhere[name] + (name === 'growth' && !promisedTo(c, year) ? ownPace[c.at] : 0)
    // To 2031 the ranges are those of the misses of the Fund's forecasts, so there the slow part is not stretched yet, and it and the yearly luck are scaled by `reined`.
    for (const c of countries) c.slow.growth = drift(g.slow, c.slow.growth, 'slow growth', c, (promisedTo(c, year) ? reined : tuned.widen.growth) * swing(c))
    /** What is left of the lead of the Fund's forecast after 2031, which fades as countries' own paces have. */
    const leftOf = (c: Country): number => {
      const past = (year - 2031) / 10, common = areaOf[c.at].lead
      return past <= 0 ? 0 : (c.lasting - common) * Math.pow(g.slow.carry, past) + common * Math.pow(g.slow.area.carry, past)
    }
    /** Nor does the slow part of countries move the world: the growth of the whole world, which sets its pace, already counts that the lucky ones weigh more. */
    const parted = weighed((c) => slowOf('growth', c))
    for (const c of countries) {
      const x = looks[c.at]
      const wobble = g.momentum * c.surprise + (promisedTo(c, year) ? reined : 1) * tuned.swing * g.scale * c.yearly * (0.89 * draws.tails('growth', c.at, year, g.tails) + (regions.get(c.region) ?? 0)) * (year === known ? 0.4 : 1)
      c.surprise = clamp(wobble, -0.15, 0.15)
      let prices = 0
      for (const good of goods) {
        // A price that stays high costs its rise once, and gives it back as it falls. A seller is paid for what it still sells: one whose own exports are cut earns nothing from the shortage it makes.
        const seller = (good.net[c.iso3] ?? 0) < 0, sells = seller ? (good.sells.get(c.at) ?? 1) : 1, sold = seller ? (good.sold.get(c.at) ?? 1) : 1
        const paid = (price: number, sells: number): number => (sells < 1 ? Math.min(1, price * sells) : price * sells)
        const rose = paid(good.price, sells) - paid(good.before, sold)
        if (Math.abs(rose) < 0.01) continue
        // No country's own use of one good costs it more than about 8% of its income; above that the trade data count goods passing through a port such as Hong Kong.
        const bill = seller ? -salesOf(good, c, last.oil) : Math.min(0.08, ((good.net[c.iso3] ?? 0) * 1e6) / (c.pop * c.gdp * setup.goods.dollars[c.iso3]))
        prices -= clamp(bill * rose * (year - from > 25 ? 0.7 : 1), -0.08, 0.08)
      }
      // As the world burns less oil, those who sell oil and gas sell less of it, dollar for dollar. What that money paid for at home is left out.
      if (ahead) for (const good of goods) if (fuels.has(good.id)) prices += clamp(salesOf(good, c, last.oil) - salesOf(good, c, world[world.length - 2]?.oil ?? last.oil), -0.08, 0.08)
      // What a further tenth of a degree costs: the world's loss, larger in hot countries and smaller in cold ones.
      // From 2025 on every degree is charged in full: the level of growth comes from forecasts of economists, and is set with this cost in it. In past starts the fitted growth already bears what the pace of those years cost, at whatever a degree costs in this century's draw, so only warming beyond that pace takes more.
      // To 2031 the Fund's forecast already holds the usual pace.
      const promised = promisedTo(c, year), heatLoss = (harmOf(c) / usualHarm) * (worldDamage / 100) * (response !== 'mild' && ahead ? 1 + 0.5 * clamp((warming - 2) / 0.5, 0, 1) : 1) * (warming - (world.length > 1 ? world[world.length - 2].warming + world[world.length - 2].chill : warming - usualWarming) - (ahead && !promised ? 0 : usualWarming))
      // What published projections add to the record's growth rests on poor countries catching up. While they do not, a country keeps of it only as much as it is rich.
      const usual = told[c.at] - balance + aged + leaning * (catching || leaning < 0 ? 1 : clamp(1 - Math.log(frontier / c.gdp) / Math.log(20), 0, 1))
      // What a new conflict or a coup goes on to cost is lost for good: the best years behind it, towards which a country grows back, come down with it.
      // What nature and wells no longer give is lost for good too (dangers.ts).
      const gone = (at: number): number => natureLoss({ gdp: c.gdp, region: c.region, year: at, response: response }) + wellLoss({ iso3: c.iso3, gdp: c.gdp, gdpAtStart: start.countries[c.at].gdp, year: at, response: response })
      const withered = risky ? gone(year) - gone(year - 1) : 0
      const scar = 0.2 * c.wound
      c.wound -= scar
      for (const entry of c.best) entry.income -= scar + withered
      // A new conflict brings a bad year more often than chance would.
      const bad = near(c.lastStart) && draws.uniform('bad year', c.at, year) < links.badYear ? 0.08 + 0.06 * draws.uniform('bad year size', c.at, year) : 0
      // A state that owes much falls more often: within three years 13% of those under 90% of output, 20% of those above, 25% above 120% (IMF, 1983 to 2019, research/century/debt.md). Where people earn over $25,000 debt adds three tenths as much. Where many owe, one failure brings others (judged).
      const owes = (0.4 * clamp((c.debt - 75) / 30, 0, 1) + 0.5 * clamp((c.debt - 105) / 30, 0, 1)) * (25_000 < c.gdp ? 0.3 : 1), broke3 = ahead && draws.uniform('debt', c.at, year) < 0.045 * owes * (1 + contagion[response] * 4 * failing)
      const defaulted = broke3 && year - c.debtYear > 5 ? 0.06 + 0.06 * draws.uniform('debt size', c.at, year) : 0
      if (defaulted > 0) { c.debtYear = year; c.debt *= 0.75 }
      // Dear energy and Chinese exports weigh on the industry of Europe (industry.json, judged).
      const rivalry = ahead && year <= industry.until ? ((industry.exposed as Record<string, number>)[c.iso3] ?? (industry.others.countries.includes(c.iso3) ? industry.others.share : 0)) * industry.cost[response] / 100 : 0
      // To 2031 a country grows by what such forecasts of the International Monetary Fund were worth, give or take the draws. After that its lead over the rule fades as countries' own paces have.
      // What wars, epidemics and broken trade take on average is in the record of those forecasts: `early` gives it back, so that they are not taken off twice.
      const borne = Math.min(heaviest, 1e7 / c.pop), fighting = (g.conflict * Number(c.civil === 1) + g.war * Number(c.civil === 2)) * borne
      // The Fund's forecast for a country at war holds the war, but where it expects five points more than the average of its last three years: there it takes the war to end, and one that goes on is charged.
      const peace = c.civil === 2 && (c.outlook ?? 0) > 0.05 + (c.past3[0] + c.past3[1] + c.past3[2]) / 3
      const worth = giants.has(c.at) ? setup.fund.largest : setup.fund, over = (expected: number): number => clamp(expected + worth.base / 100 - g.world.mean - usual - c.charged, -0.06, 0.06)
      if (year === from + 1) { c.charged = peace ? 0 : fighting; c.lasting = over(c.pace * worth.slope) }
      // The year that is ending is the Fund's own estimate of it, war, closed ports and all. What its six years were worth is left to the five that follow.
      const published = year === known && c.first !== null, settled = known > 0 && c.first !== null ? c.first - worth.base / 100 : null
      if (c.lead === null && !published) c.lead = over((settled === null ? (c.outlook ?? 0) * worth.slope : (setup.fund.years * (c.outlook ?? 0) * worth.slope - settled) / (setup.fund.years - 1)) + (tuned.early ?? 0))
      const lead = promised ? c.lead ?? 0 : c.outlook !== null ? leftOf(c) : 0
      let change = shared + usual + lead + fighting + slowOf('growth', c) - parted + wobble + kept * c.gains * aiGrowth(year, c.behind ?? 0) + helped.growth
      // The oil and gas that a country sells grow neither with the rest of its economy nor with its people, so that share of any growth past its largest output is not there. To 2031 the Fund's forecast already counts them.
      if (c.sold > 0 && (year > 2031 || c.outlook === null)) change -= c.sold * Math.max(0, Math.log((c.pop * c.gdp) / c.most) + c.natural + c.arrivals + change)
      // The trade that a great war broke comes back as the losses of a catastrophe do.
      const cut = -Math.log(1 - Math.min(0.6, broken.share[c.at])), reopened = 0.13 * c.trade
      c.trade += cut - reopened
      change += dilution({ came: c.beyond, closing: c.closing, hosting: hosting }) + prices - scar - withered - bad + (usualScar.frontier + usualScar.step * clamp(Math.log(frontier / c.gdp), 0, 2.5)) * sized(c) - defaulted - rivalry - heatLoss - 0.05 * c.shock - c.warLoss - 0.02 * Number(c.coupYear === year) - cut + reopened + rebound - (c.hunger.last >= year ? (0.49 * c.hunger.yearly) / c.pop : 0) - owed
      // Households that lose their pay buy less. That comes back as the losses of a catastrophe do.
      const unsold = c.unpaidMore > 0 ? jobPace.slump * c.unpaidMore : 0
      change -= unsold
      c.ruin += unsold
      // The news a file was written from was known to the Fund too, so its lean on growth counts once the forecast ends.
      const whole = published ? c.first! + shared - g.world.mean + wobble : change + (promised ? 0 : Math.log(c.cast?.tilt.growth ?? 1) * 0.012)
      // Nobody but sellers of oil and gas has stood above 2.3 times the middle of the 25 richest countries, where Luxembourg stood in 2001. Whoever comes that far grows only as they do, or gets back what a catastrophe took (below).
      change = Math.min(clamp(whole, -0.35, 0.3), Math.max(0, Math.log(2.3 * frontier / c.gdp)))
      // Where the floor of a year's loss holds, the trade it spared is not lost and does not come back.
      const broke = Math.max(0, cut - Math.max(0, change - whole))
      c.trade -= cut - broke
      if (change < 0) change = Math.log(poorer(c.gdp, change) / c.gdp)
      if (change < -0.045 && year - c.slumpYear > 2 && !quiet && year !== known) {
        const event = happen({ year: year, type: 'slump', key: `slump:${c.iso3}:${year}`, places: [c.iso3], size: change, because: [...why(c, year, ['war-start', 'conflict-rise', 'interstate-war'], 2, 2), ...blowOf(c, year), ...(prices < -0.015 ? goods.filter((good) => good.short >= 0).map((good) => good.short) : []), ...(worldSlump >= 0 ? [worldSlump] : []), ...(cut > 0.015 ? [broken.n] : []), ...(c.shock > 0.1 && year - jolt.year <= 1 ? [jolt.n] : []), ...(unsold > 0.015 ? events.filter((event) => event.key === 'ai:remote-work').map((event) => event.n) : [])] })
        // Taken out, output stands still that year and the bad luck leaves no echo.
        if (event) c.slumpYear = year
        else { change = 0; c.surprise = Math.max(0, c.surprise); c.trade -= broke }
      }
      // What a catastrophe took comes back, three quarters of it in ten years, or far more slowly when the whole world was struck and nobody is left to buy or lend.
      const regained = 0.13 * Math.exp(-1.5 * worldRuin) * c.ruin
      c.ruin -= regained
      // Nor does it lift anybody over the healthiest line.
      c.life = Math.max(c.life, Math.min(c.life + 7 * regained, healthiest({ gdp: c.gdp, year: year - 1, edges: setup.edges }).life))
      c.safe += 0.12 * regained
      // It lifts nobody over the ceiling, but to what the country had before.
      change += clamp(Math.max(Math.log(2.3 * frontier / c.gdp), c.best[0].income - Math.log(c.gdp)) - change, 0, regained)
      // Rebels, voters and officers see the whole fall of the year, with what a catastrophe took at once.
      // They see what reaches households: what the owners of the machines earn in their place is not counted.
      const paid = Math.log((1 - c.unpaid) / (1 - c.unpaid + c.unpaidMore))
      c.change = change - c.fell + paid
      if (year - c.lastFall > 5 && -c.change > steep) c.lastFall = year
      c.past3 = [c.past3[1], c.past3[2], c.change]
      c.decade.push(c.change)
      if (c.decade.length > remembered) c.decade.shift()
      c.fell = 0
      c.gdp *= Math.exp(change)
      remember({ best: c.best, year: year, income: Math.log(c.gdp) })
      c.mu += change * 0.92 + paid
      // Across the 55 countries with a survey, people of a country three times richer feel safe walking at night 6 points more often.
      c.safe = clamp(c.safe + 0.0586 * change, 0.1, 0.95)
      // The homicides that go with arrivals weigh on it as homicides do where no survey asked.
      c.safe = clamp(c.safe - 0.09 * Math.log(1 + c.came.reduce((sum, share, k) => sum + share * hosting.homicides[k], 0)), 0.1, 0.95)
      c.debt = clamp(c.debt * (1 - change) + 1.6 - 0.02 * (c.debt - 60) + 40 * Math.max(0, -change - 0.01) + 100 * c.untaxed, 5, 260)
      // Health.
      const { child, births, life, carbon: burn } = rates.health
      c.slow.child = drift(child.slow, c.slow.child, 'slow child', c, tuned.widen.child)
      c.slow.births = drift(births.slow, c.slow.births, 'slow births', c, tuned.widen.births)
      c.slow.life = drift(life.slow, c.slow.life, 'slow life', c, tuned.widen.life, alike(draws.normal('slow child', c.at, year), draws.normal('slow life', c.at, year)))
      c.slow.carbon = drift(burn.slow, c.slow.carbon, 'slow carbon', c, tuned.widen.carbon)
      const [oldChild, oldLife] = [c.child, c.life]
      const turn = clamp(childPace + tuned.lean.child + era.child + slowOf('child', c) + setup.edges.follow * c.outgrown - helped.childDeaths + child.war * Number(c.civil === 2) * borne + child.yearly * draws.normal('child', c.at, year), -0.16, 0.12)
      c.child = Math.max(Math.log(lowest), c.child + (turn < 0 ? turn / (1 + setup.edges.slowing / Math.exp(c.child)) : turn))
      c.life = clamp(c.life + withPeers({ own: life.base + tuned.lean.life + life.below * Math.min(0, c.life - 80), simple: rates.simple.life, level: c.life, ahead: year - from }) + (life.after * Number(c.civil < 2 && year - c.warYear <= 5) + life.war * Number(c.civil === 2)) * borne + (era.life + slowOf('life', c) * Math.exp(life.fade * (clamp(c.life, 50, 85) - 65))) * Math.exp(-0.1 * clamp(c.life - 75, 0, 10)) + helped.lifeExpectancy * clamp(0.4 + 0.3 * x.income, 0.2, 1) + life.yearly * alike(draws.normal('child', c.at, year), draws.normal('life', c.at, year)), 35, 104)
      // No country keeps child deaths that never went with such a life expectancy. Each of the two gives way for half of the distance.
      const years = (c.life - 70) / 10, goes = tie.base + tie.level * years + tie.squared * years * years, most = Math.max(Math.log(lowest) + 0.3, goes + tie.high)
      const beyond = Math.max(0, c.child - most) - Math.max(0, goes + tie.low - c.child)
      if (beyond !== 0) { c.child -= beyond / 2; c.life += (beyond / 2) / ((tie.level + 2 * tie.squared * Math.max(-1.5, years)) / 10) }
      // Nor does any leave behind the healthiest countries the record has seen at its income. The nearer it stands, the slower it gains on their line, and at the line no faster than the line itself moves. One whose income falls away under its health comes back a fifth of the distance a year.
      const edge = healthiest({ gdp: c.gdp, year: year, edges: setup.edges }), before = healthiest({ gdp: c.gdp, year: year - 1, edges: setup.edges })
      c.life = oldLife + nearingLine({ gain: c.life - oldLife, rise: edge.life - before.life, left: before.life - oldLife, near: 3 * (1 - edge.rising) })
      c.child = oldChild - nearingLine({ gain: oldChild - c.child, rise: before.child - edge.child, left: oldChild - before.child, near: 0.3 * (1 - edge.rising) })
      // Where births settle is the country's own luck, so the line of the peers is read as if that luck were not there.
      const fallOf = (now: number): number => { const own = tuned.lean.births + births.base + births.level * (Math.log(c.birthPath) - 1) + births.income * x.income + births.child * (c.child - 3); return Math.log(1 + withPeers({ own: (Math.exp(own) - 1) * now, simple: rates.simple.births, level: now, ahead: year - from }) / now) }
      const nearing = (now: number): number => withPeers({ own: 0.045 * (c.settle - now), simple: rates.simple.births, level: now - c.apart, ahead: year - from })
      if (c.birthPath > 2.1) c.birthPath *= Math.exp(Math.min(0.01, fallOf(c.birthPath)))
      else c.birthPath += nearing(c.birthPath)
      if (c.fertility > 2.1) c.fertility *= Math.exp(seldom(fallOf(c.fertility) + era.births + slowOf('births', c) - 0.03 * Math.log(c.fertility / c.birthPath)) + births.yearly * draws.normal('births', c.at, year))
      else c.fertility = clamp(c.fertility * Math.exp(tuned.lean.births) + nearing(c.fertility) + 0.035 * draws.normal('births', c.at, year), 0.6, 2.3)
      // Carbon: rises with income, less so when rich, and falls faster as clean energy takes over.
      const grown = clamp(change, -0.15, 0.15)
      const extraClean = c.iso3 === 'CHN' ? extraCleans.CHN : extraCleans.others
      const burned = burn.base + burn.level * clamp(Math.log(c.co2), -4, 4) + tuned.lean.carbon + burn.growth * grown
      // China, India, the United States and the European Union start on the pace of their last three years, for each person. What sets it apart from the rule fades as countries' own paces have.
      const pace = ahead && year === from + 1 ? setup.numbers[`carbon-pace-${union.has(c.iso3) ? 'EU' : c.iso3}`]?.value : undefined
      const cleaner = extraClean * clamp(0.75 + 0.15 * x.income, 0.5, 1.15)
      if (pace !== undefined) c.slow.carbon = clamp(pace / 100 - burned + cleaner, -0.06, 0.06) - areaOf[c.at].slow.carbon
      c.co2 = clamp(c.co2 * Math.exp(burned + era.carbon + slowOf('carbon', c) + 0.6 * burn.yearly * draws.normal('carbon', c.at, year) - cleaner), 0.01, 60)
      c.clean = logistic(clamp(Math.log(c.clean / (1 - c.clean)) + cleanTrend + extraClean, -6, 4))
      c.energy *= Math.exp(energyGrowth({ income: Math.log(c.gdp) - 9, growth: change, levels: levelsOff, rule: setup.energy.income, energy: Math.log(c.energy), years: year - from }) - saving)
      c.cleanAir = clamp(c.cleanAir + (rates.air.base + rates.air.income * clamp(x.income, -1, 2) + extraClean * 0.35) * (1 - c.cleanAir), 0.02, 1)
    }
    watch?.({ year: year, when: 'before moves', countries: countries, pairs: pairs })
    move({ countries: countries, workers: workers, draws: draws, year: year, rule: rates.moves, frontier: frontier, widen: tuned.widen.migration, foreseen: (c) => promisedTo(c, year), perDeath: number('refugees-per-war-death', 18), nextDoor: number('refugees-to-neighbours', 0.65) })
    watch?.({ year: year, when: 'after moves', countries: countries, pairs: pairs })
    let dead = 0
    let cleanNew = 0, plugged = 0, energyNew = 0
    gdpNew = 0; carbonNew = 0
    for (const c of countries) { c.dip = dipOf(c); age({ c: c, people: people }); dead += c.killed; gdpNew += c.pop * c.gdp; carbonNew += c.pop * c.co2; energyNew += c.pop * c.energy; plugged += c.pop * c.energy * c.plug; cleanNew += c.pop * c.energy * c.plug * c.clean }
    const clean = cleanNew / plugged
    // A unit of output never needs over 4% less energy than the year before: twice the pace of 2022, which governments promised in 2023 to reach by 2030. The best year on record, 1980, saved 3%.
    // Nor has the world ever added more than about 6% of energy in a year for long. The two together hold its output to 10% a year: what would pass that is not made.
    const over = Math.max(0, Math.log(gdpNew / last.gdp) - 0.1)
    if (over > 0) for (const c of countries) { c.gdp *= Math.exp(-over); c.energy *= Math.exp(-over); c.mu -= 0.92 * over; c.change -= over; c.past3[2] = c.change; c.decade[c.decade.length - 1] = c.change; c.best[c.best.length - 1].income -= over }
    gdpNew *= Math.exp(-over)
    energyNew *= Math.exp(-over)
    const spared = Math.max(0, Math.log(gdpNew / last.gdp) - Math.log(energyNew / energyLast) - 0.04)
    for (const c of countries) c.energy *= Math.exp(spared)
    energyNew *= Math.exp(spared)
    energyLast = energyNew
    extraSoFar += extraCleans.others
    // What AI takes is power, so it comes on top of what power stations give to everything else. What the world could not add in the year is owed: next year grows less by as much.
    const plugs = wiredAt({ years: year - from, extra: extraSoFar + (year - from) * (cleanTrend - power.cleanTrend), power: power }), thinking = plugs * hungry * (agi ? spreadBy({ since: year - remote, spread: agi.spread }) : aiLevel(year, 0))
    const wanted = Math.log(((1 + thinking) * energyNew) / energyAtStart / last.asked)
    owed = Math.max(0, wanted - 0.06)
    const demand = (((1 + thinking) * energyNew) / energyAtStart) * Math.exp(-owed)
    const mix = mixOf({ demand: demand, wired: (plugs + thinking) / (1 + thinking), clean: clean, cleanAtStart: world[0].cleanEnergy, power: power })
    // Carbon for each unit of energy falls no faster than in the quickest rich country: Sweden lost 5.6% a year from 1976 to 1986, and 3.5% a year over twenty years.
    // Once four fifths of power is clean the rest can follow faster, up to twice that pace: 7% a year for each unit of energy, as in the paths that hold warming to 1.5 °C (IPCC 2022).
    const quicker = 1 + clamp((clean - 0.8) / 0.2, 0, 1)
    const least = Math.max(...quickest.map(([most, pace]) => { const span = Math.min(most, world.length), then = world.length - span; return (world[then].co2 / world[then].asked) * Math.exp(-span * pace * quicker) })) * demand
    // The account of energy gives the world's carbon, from today and from every start in the past, and the countries share it out by their own rules.
    const emitted = 1e9 * Math.max(least, world[0].co2 * mix.carbon)
    // None can give off more than its energy would as coal. What would pass that goes to the others.
    let portion = emitted / carbonNew
    for (let round = 0; round < 6; round++) portion *= emitted / countries.reduce((sum, c) => sum + c.pop * Math.min(c.co2 * portion, sooty[c.at] * coalOf(c)), 0)
    for (const c of countries) c.co2 = Math.min(c.co2 * portion, sooty[c.at] * coalOf(c))
    const given = countries.reduce((sum, c) => sum + c.pop * c.co2, 0)
    for (const c of countries) c.co2 *= emitted / given
    carbonNew = emitted
    deadTotal += dead
    if (dead > last.pop / 15) {
      darkYear = year
      darkBy = events.findLast((event) => event.year === year && killers.has(event.type))?.n
    }
    // Land gives off 4 billion tonnes a year. By 2085 it reaches the balance drawn for this century: forests cut or planted, and plants burned with their carbon buried.
    const land = 4 - (4 - landEnds) * Math.min(1, (year - 2025) / 60)
    const ships = shipsAtStart * mix.fuels
    const net = carbonNew / 1e9 + ships + (ahead ? land - removal : 4)
    carbon += net
    warming = warmingAtStart + warmingFrom({ carbon: carbon, years: year - from, sensitivity: sensitivity, others: others }) + (year >= 2030 ? warmer : 0)
    risen += seaRise({ warming: warming, warmingAtStart: warmingAtStart })
    for (const step of [2, 3, 4]) if (warming - chillIn(year) >= step && !world.some((entry) => entry.warming >= step)) happen({ year: year, type: 'warming', key: `warming:${step}`, places: [], size: step })

    for (const c of countries) {
      c.calm = c.civil > 0 ? 0 : c.calm + 1
      // Fear comes with the fighting and leaves slowly: a seventh of it goes each year after. Judged.
      const now = fearOf({ dead: (c.fallen + c.slain) / c.pop, home: c.struck && c.warLoss > 0.01 })
      c.fear = Math.min(now, c.fear + (now - c.fear) / 7)
      if (c.civil === 2) c.warYear = year
      c.lasted = c.civil > 0 ? c.lasted + 1 : 0
      c.warYears = c.civil === 2 ? c.warYears + 1 : 0
      c.stayed = c.civil === 1 ? c.stayed + 1 : 0
      // Weapons that were fired are built again in twenty years by a state with its people and output, and later by one without (judged).
      const full = warheads[c.iso3] ?? 0
      if (c.stock < full) c.stock = Math.min(full, c.stock + (full / 20) * ableOf(c))
      c.past = c.past * 0.93 + (c.civil > 0 ? 0.07 : 0)
      if (c.coupYear !== year) c.sinceCoup += 1
    }

    // 12. Each country's own stories, and what the calendar already holds.
    if (ahead) {
      tally({ counts: counts, countries: countries, row: (year - from) * count })
      keepDates(year)
      if (year - darkYear > 12) tell(year)
    }
    for (const c of countries) c.recent = c.recent.filter((event) => year - event.year <= 40)
    note(year)
    const now = world[world.length - 1]
    now.energy = mix.supply
    now.asked = demand
    now.oil = mix.fuels
    now.ships = ships
    now.net = net
    now.slowed = emitted <= 1e9 * least
    for (const c of countries) { c.most = Math.max(c.most, c.pop * c.gdp); c.sold = goods.reduce((sum, good) => sum + (fuels.has(good.id) ? salesOf(good, c, now.oil) : 0), 0) }
    watch?.({ year: year, when: 'end', countries: countries, pairs: pairs })
    if (now.pop < last.pop * 0.5) { ruinYear = year; ending = ending || (events.some((event) => event.year === year && event.type === 'nuclear-use') ? 'war' : 'plague') }
  }
  for (const entry of world) if (entry.year >= ruinYear) entry.living = entry.livingLow = entry.livingHigh = 0
  return { seed: seed, from: from, to: to, ids: start.countries.map((entry) => entry.iso3), series: series, world: world, events: events, path: path, spread: agi?.spread ?? null, stopped: ruinYear <= to ? ruinYear : null, ending: ending || endingOf({ world: world }), scales: scales, nuclearShares: nuclearShares, straitWeight: straitWeight, newFights: newFights, newAfar: newAfar, counts: counts }

  /** How strong its file says that a side is counts in full at the start, and half as much after twenty years. The rest is drawn from the rebels on record. */
  function toldOf(year: number): number {
    return Math.pow(0.5, (year - from) / 20)
  }
  /** The chance that the rebels win when a fight ends (pairs.py). Beyond the income of the richest country that rebels had taken by the start, the year before its war, it is judged to fall with the square of income. */
  function winsOf({ c, x, region, strength }: { c: Country; x: Look; region: boolean; strength: number }): number {
    const { base, state, war, income, strength: arms } = ends.rebels
    return Math.min(1, (ends.richest.gdp / c.gdp) ** 2) * logistic(base + state * Number(!region) + war * Number(c.peak === 2) + income * x.income + arms * strength)
  }
  /** The same for rebels of whom nothing is known, over all those on record. */
  function usualWins({ c, x, region }: { c: Country; x: Look; region: boolean }): number {
    return ends.met.reduce((sum, count, at) => sum + count * winsOf({ c: c, x: x, region: region, strength: at - 1 }), 0) / ends.met.reduce((sum, count) => sum + count, 0)
  }

  function neighbourWars(c: Country): number[] {
    return c.borders.flatMap((at) => (countries[at].civil === 2 ? countries[at].recent.filter((event) => event.type === 'war-start' || event.type === 'conflict-rise').slice(-1).map((event) => event.n) : [])).slice(0, 1)
  }

  /** Two distant states that have just struck each other have shown that distance does not stop them: they count as neighbours, less and less as the fight recedes. Judged: the record holds one new fight in 538 pair-years of such pairs, too few to fit. This rule expects 1.1. */
  function reachNow(pair: Pair): number {
    return pair.beside ? 0 : Math.max(pair.across, pairRates.weights.border * pair.struck)
  }

  /** What made two states likelier to fight: their last fight, fighting inside either, and a fall of the less democratic of the two. */
  function behindFight(pair: Pair, year: number): number[] {
    const { a, b } = pair
    const less = a.libdem <= b.libdem ? a : b
    const last = pair.record > 0.1 && pair.event >= 0 ? events[pair.event] : null
    const before = last === null ? [] : last.type === 'interstate-end' ? last.because : [last.n]
    return pair.target === null ? [...before, ...why(less, year, ['democracy-falls', 'takeover', 'coup'], 4, 1), ...unrest(a), ...unrest(b)] : [...before, ...troubles(pair.target, year), ...unrest(pair.target === a ? b : a)]
  }
  /** What a reader would name as the reason why one of the five fought a state far away, and what the reasons on record are: the fighting inside it, its coups and uprisings, and its wars with others, of the last five years. */
  function troubles(c: Country, year: number): number[] {
    return [...unrest(c), ...inside.flatMap(([, types]) => why(c, year, types, 5, 1))]
  }
  /** Why the two fight: their last fight if this century told of it, else the quarrel that a file or a claim names, else an older fight, else what happened inside the state that is struck, or inside either of two neighbours. Only a replay of the past, which has no country files, has distant fights without a reason. */
  function reasonOf(pair: Pair, year: number): Reason | undefined {
    const last = pair.record > 0.1 && pair.event >= 0 ? events[pair.event] : null
    if (last !== null) return { kind: 'again', of: last.type === 'interstate-end' ? (last.because[0] ?? last.n) : last.n }
    if ((pair.quarrel && !moot(pair)) || disputed.has(pair.id)) return { kind: 'quarrel' }
    if (pair.record > 0.1) return { kind: 'again' }
    const { a, b, target } = pair
    if (target === null) {
      const torn = [a, b].filter((side) => side.civil > 0), [coup] = why(a.libdem <= b.libdem ? a : b, year, ['coup'], 4, 1)
      if (torn.length > 0) { const [of] = torn.flatMap(unrest); return { kind: 'civil war', ...(of === undefined ? {} : { of: of }) } }
      return coup !== undefined ? { kind: 'coup', of: coup } : pair.beside ? { kind: 'border' } : undefined
    }
    for (const [kind, types] of inside) {
      const of = [...(kind === 'civil war' ? unrest(target) : []), ...why(target, year, types, 5, 1)][0]
      if (of !== undefined) return { kind: kind, of: of }
      if (kind === 'civil war' ? target.civil > 0 || target.calm <= 5 : kind === 'coup' ? target.sinceCoup <= 5 : kind === 'its own war' && series.interstate[(year - 1 - from) * count + target.at] > 0) return { kind: kind }
    }
    return undefined
  }
  /** A quarrel with an organisation that is gone. */
  function moot({ a, b, fighters }: Pair): boolean {
    return [a, b].some((side, k) => fighters[k] !== null && side.gone.has(fighters[k]))
  }
  /** Whether it had any of them. The first five years ask what the start knows as well. */
  function troubled(c: Country, year: number): boolean {
    return c.civil > 0 || c.interstate > 0 || c.calm <= 5 || c.sinceCoup <= 5 || troubles(c, year).length > 0
  }

  function fightBetween(year: number): void {
    const w = pairRates.weights
    const chances = pairs.map((pair) => (pair.level > 0 ? 0 : logistic(pair.fixed + reachNow(pair) + era.between + w.record * Math.log1p(Math.min(pairRates.ceiling, pair.record)) + w.democracy * (pair.target?.libdem ?? freest(pair)) + w.unrest * Number(pair.a.civil > 0 || pair.b.civil > 0))))
    if (year === known) { recall(year); return }
    // Fights on record already raise the fitted chance, up to 85% of what a file adds to it. The rivalry named in a country file must not count them a second time.
    const extra = pairs.map((pair) => 1 - 0.85 * Math.min(1, pair.record))
    // Where both files put the pair at rung 4 or more and it fought in 2026, what they say is no echo of old fights: it holds in full until the two begin a new one.
    // What the files say of today's rivals counts half as much every 25 years: enemies of 2026 need not be those of 2090.
    const fades = Math.pow(0.5, Math.max(0, year - 2026) / 25)
    // A quarrel with an organisation that is gone counts like one that no file names.
    const tilts = pairs.map((pair, at) => Math.pow(moot(pair) ? Math.min(pair.tilt, 0.15) : pair.tilt, pair.tilt > 1 && !moot(pair) ? fades * (pair.sure && pair.old ? 1 : extra[at]) : fades))
    if (ahead) pairs.forEach((pair, at) => { if ((pair.a.iso3 === 'RUS' && facingRussia.has(pair.b.iso3)) || (pair.b.iso3 === 'RUS' && facingRussia.has(pair.a.iso3))) tilts[at] *= 1 + 2 * Math.pow(0.5, (year - 2026) / 5) })
    // On record every state that one of the five fought far from home had a coup, a conflict or a war behind it, or a quarrel with that power. `quiet` is the share of those without any that the start knows of: none from 2025.
    // What a state with nothing behind it had above that goes to those with a trouble of their own. Pairs with a quarrel or a fight behind them keep what they have. With the country files, two distant states that no quarrel joins have no more reason, whoever they are.
    const singled = pairs.map((pair) => pair.beside || pair.quarrel || pair.record > 0.1 || (pair.target === null && !ahead)), faced = pairs.map((pair, at) => (pair.target === null && singled[at] ? 0 : chances[at] * tilts[at]))
    const shows = pairs.map((pair) => pair.target !== null && troubled(pair.target, year)), sumOf = (which: (at: number) => boolean): number => faced.reduce((sum, value, at) => sum + (which(at) ? value : 0), 0)
    const bare = sumOf((at) => !singled[at] && !shows[at]), shown = sumOf((at) => !singled[at] && shows[at])
    const spare = total(year, scale.bare, bare > 0 && shown > 0 ? Math.min(1, (pairRates.quiet * sumOf(() => true)) / bare) : 1), gain = total(year, scale.shown, shown > 0 ? 1 + (bare * (1 - spare)) / shown : 1)
    pairs.forEach((pair, at) => { if (!singled[at]) tilts[at] *= shows[at] ? gain : spare })
    // What the files give to some pairs is taken from the others, and `tuned` moves the world's level. Neighbours and distant pairs each have a total of their own, held to their own record: else what the files give to neighbours is taken from the fights of the great powers far from home.
    // Both fall less on pairs whose own record already speaks: over the 25 years before 2025
    // the fit expects 4.4 fights of pairs that had fought before, who began 7, and 12.6 of the others, who began 10.
    const [put, putAfar] = [true, false].map((here) => {
      const own = (value: number, at: number): number => (pairs[at].beside === here ? value : 0)
      return total(year, here ? scale.between : scale.afar, putBackOn({ values: chances.map((chance, at) => own(chance * tilts[at], at)), aim: Math.exp(here ? tuned.lean.between : (tuned.lean.afar ?? tuned.lean.between)) * chances.reduce((sum, chance, at) => sum + own(chance, at), 0), powers: extra }))
    })
    for (const c of countries) { c.interstate = 0; c.home = false; c.struck = false }
    // The record holds no war like one over Taiwan, so its chance is read rather than counted. The readings stop in 2050; after that it halves every 25 years, like every rivalry of today.
    // A freer or a harder China moves it as democracy moves every pair.
    // The readings already allow for the China of those years, so `tuned.strait` brings the average of 2027 to 2050 back to what they say.
    const moved = judged ? Math.exp(era.between + w.democracy * (freest(pairOf.get('CHN-TWN')!) - straitAtStart)) : 0
    if (year > known && year <= 2050) straitWeight += moved / (2050 - known)
    const strait = judged ? (1 - Math.pow(1 - judged.taiwan, 1 / (2050 - known))) * (tuned.strait ?? 1) * Math.pow(0.5, Math.max(0, year - 2050) / 25) * moved : 0
    pairs.forEach((pair, at) => {
      const u = draws.uniform('between', pair.id, year)
      const { a, b } = pair
      const places = [a.iso3, b.iso3]
      if (pair.level === 0) {
        const read = judged !== null && pair.id === 'CHN-TWN'
        // Two states laid waste do not send armies at each other. As output comes back, so does the chance.
        const able = (pair.burnt ? Math.exp(-a.ruin - b.ruin) : 1) * startOf(pair)
        pair.chance = settled.has(pair.id) || a.held || b.held ? 0 : able * (read ? strait : chances[at] * tilts[at] * Math.pow(pair.beside ? put : putAfar, extra[at]))
        ;(pair.beside ? newFights : newAfar)[year - from] += pair.chance
        if (judged) foresee(pair, read, year)
        if (u < pair.chance) {
          const war = read || draws.uniform('between war', pair.id, year) < pairRates.warAtOnce * wary(pair)
          const event = happen({ year: year, type: war ? 'interstate-war' : 'clash', key: `pair:${pair.id}:${year}`, places: places, reason: read ? { kind: 'quarrel' } : reasonOf(pair, year), because: read ? [] : behindFight(pair, year) })
          if (event) { pair.level = war ? 2 : 1; pair.started = year; pair.event = event.n; pair.old = false; pair.ally = false; pair.borne = null; pair.helpers = [[], []]; pair.attacker = read ? 0 : beganBy(pair, year); if (war) { pair.deaths = sizeOf(pair, year); breakTrade(pair); callAllies(pair, year) } }
        }
      } else if (pair.level === 1) {
        if (u < pairRates.fade[year - pair.started > 1 ? 1 : 0]) {
          // A small fight that dies down makes no news, unless one side has put a government in the other's capital.
          const { how, winner, routs } = outcomeOf({ pair: pair, year: year, share: ends.between.clash })
          const event = how === 'ousted' ? happen({ year: year, type: 'interstate-end', key: `pair peace:${pair.id}:${year}`, places: places, detail: how, about: (winner === 0 ? a : b).iso3, because: [pair.event] }) : null
          pair.level = 0
          if (event) { pair.event = event.n; oust({ loser: winner === 0 ? b : a, victor: winner === 0 ? a : b, event: event }) }
          if (routs) rout({ place: winner === 0 ? b : a, fighter: routs, by: pair.event, year: year })
        } else if (u > 1 - pairRates.rise * wary(pair)) {
          const event = happen({ year: year, type: 'interstate-rise', key: `pair:${pair.id}:${year}`, places: places, reason: events[pair.event]?.reason ?? reasonOf(pair, year), because: [pair.event] })
          if (event) { pair.level = 2; pair.started = year; pair.event = event.n; pair.deaths = sizeOf(pair, year); breakTrade(pair); callAllies(pair, year) }
        }
      } else if (year > pair.started && u < overOf(pair, year)) {
        const cools = u < overOf(pair, year) * (pairRates.cool / (pairRates.cool + pairRates.stop))
        const taken = judged !== null && pair.id === 'CHN-TWN' && draws.uniform('island taken', pair.id, year) < (pair.helpers[1].length > 0 ? judged.strait.joined : judged.strait.alone)
        const { how, winner, routs } = taken ? { how: 'taken', winner: 0, routs: null } : cools || pair.id === 'CHN-TWN' ? { how: cools ? 'ceasefire line' : 'end', winner: null, routs: null } : outcomeOf({ pair: pair, year: year, share: ends.between.war })
        const event = happen({ year: year, type: 'interstate-end', key: `pair peace:${pair.id}:${year}`, places: places, size: pair.lost, detail: how, ...(winner === null ? {} : { about: (winner === 0 ? a : b).iso3 }), ...(routs === null ? {} : { actors: [routs] }), because: [pair.event] })
        if (event) {
          pair.level = cools && !taken ? 1 : 0
          pair.event = event.n
          pair.lost = 0
          standDown(pair, year, event.n)
          if (taken) take({ place: b, by: a, event: event })
          if (how === 'ousted') oust({ loser: winner === 0 ? b : a, victor: winner === 0 ? a : b, event: event })
          if (routs) rout({ place: winner === 0 ? b : a, fighter: routs, by: event.n, year: year })
        }
      }
    })
    for (const pair of pairs) { bleed(pair, year); if (judged) nuclear(pair, year) }
  }

  /** What two states can still begin: either side may, and far from home only the one that comes. */
  function startOf({ a, b, target }: Pair): number {
    return target === null ? (ableOf(a) + ableOf(b)) / 2 : ableOf(target === a ? b : a)
  }
  /** Two nuclear powers clash as often as the other inputs say, and go to war half as often (nuclear peace, Rauchhaus 2009, contested). So do a nuclear power and a state that another one has promised to defend (judged). */
  function wary({ armed, lasting }: Pair): number {
    return armed ? 0.5 : lasting
  }
  /** Whoever is at war with the same enemy, on each side, for as long as it fights, called by a pact or not. */
  function besideOf(pair: Pair): string[][] {
    const sides = [pair.a, pair.b]
    return sides.map((side, at) => pairs.filter((other) => other !== pair && other.level === 2 && (other.a === sides[1 - at] || other.b === sides[1 - at])).map((other) => (other.a === sides[1 - at] ? other.b : other.a)).filter((other) => other !== side).map(({ iso3 }) => iso3))
  }
  /** Output, or output times income per person, of each side of a war and those who fight beside it. */
  function sizesOf(pair: Pair, power: 1 | 2): number[] {
    const beside = pair.level > 0 ? besideOf(pair) : [[], []]
    return [pair.a, pair.b].map((side, at) => [side, ...beside[at].map((iso3) => countries[index.get(iso3)!])].reduce((sum, c) => sum + c.pop * c.gdp ** power, 0))
  }
  /** Whether a side that no nuclear power arms or protects stands against one twenty times as strong. */
  function giant(pair: Pair): boolean {
    const strength = sizesOf(pair, 2), weaker = strength[0] < strength[1] ? 0 : 1, side = weaker === 0 ? pair.a : pair.b
    return !pair.ally && strength[1 - weaker] >= 20 * strength[weaker] && !side.nuclear && pair.shields[weaker].length === 0 && !(ahead && side.iso3 === 'UKR')
  }
  /** The chance that a war ends this year. Against a giant every one on record was over within the year. */
  function overOf(pair: Pair, year: number): number {
    return giant(pair) ? pairRates.giant.over : pairRates.over[year - pair.started > 1 ? 1 : 0]
  }
  /** The democracy score of the less free of the two. */
  function freest({ a, b }: Pair): number {
    return Math.min(a.libdem, b.libdem)
  }
  /**
   * How a fight between two states ends: with a winner as often as on record, and the stronger side, allies counted, wins as often as it did. Strength is output times income per person (Beckley 2018). None is drawn between two nuclear powers.
   * Where nuclear powers arm or protect the weaker side, the chances are even (judged).
   * A winner put its own government in the capital in eight of the 20 victories since 1946 that left the loser a state: in six of the seven of the United States or the Soviet Union over a state with less
   * than a thirtieth of its output (Hungary, Afghanistan twice, Grenada, Panama and Iraq in 2003, not Iraq in 1991), in two of the nine of a state with half the loser's output or more (Uganda, Cambodia), and in none
   * of the four of a smaller one. No loser there had a nuclear power behind it.
   * Where the winner fought an organisation that does not govern, the government stays and the organisation is broken (`routs`, the one actor of the event). Nobody brings down a government that it backs.
   */
  function outcomeOf({ pair, year, share }: { pair: Pair; year: number; share: number }): { how: 'end' | 'won' | 'ousted'; winner: 0 | 1 | null; routs: string | null } {
    if (pair.armed || pair.ally || draws.uniform('war won', pair.id, year) >= share) return { how: 'end', winner: null, routs: null }
    const sides = [pair.a, pair.b], beside = besideOf(pair)
    const output = sizesOf(pair, 1), power = sizesOf(pair, 2)
    const backed = sides.map((side, at) => pair.shields[at].length > 0 || beside[at].length > 0 || side.nuclear || (ahead && side.iso3 === 'UKR'))
    const lead = Math.log(power[0] / power[1]), weaker = lead > 0 ? 1 : 0
    // Those at war with the same enemy already count with their strength. Even chances need a nuclear power that arms or protects the weaker side, as in Vietnam: far from home no other state has won a war against one of the five since 1950.
    const armed = pair.shields[weaker].length > 0 || (ahead && sides[weaker].iso3 === 'UKR')
    const winner = draws.uniform('who won', pair.id, year) < logistic(armed && !sides[weaker].nuclear ? 0 : ends.between.power * lead) ? 0 : 1
    const strong = reach.has(sides[winner].iso3), over = Math.log(output[winner] / output[1 - winner])
    const often = strong && over > Math.log(30) ? 6 / 7 : strong || over >= Math.log(0.5) ? 2 / 9 : 0
    const falls = !backed[1 - winner] && draws.uniform('capital falls', pair.id, year) < often
    const loser = sides[1 - winner], fighter = pair.fighters[1 - winner], elsewhere = fighter !== null && fighter !== loser.ruler
    return { how: falls && !elsewhere && !backs({ friend: sides[winner].iso3, c: loser }) ? 'ousted' : 'won', winner: winner, routs: falls && elsewhere ? fighter : null }
  }
  /** Whether the country file lists a state behind a side that those who govern stand on: it arms them, pays them or fights for them. */
  function backs({ friend, c }: { friend: string; c: Country }): boolean {
    return c.ruler !== null && c.divides.some((divide) => divide.sides.some((side) => side.actors.includes(c.ruler!) && side.friends?.includes(friend)))
  }
  /** An organisation beaten by another state fights no more, and its quarrels are over. Fighting inside the country that nobody else kept up ends with it. */
  function rout({ place, fighter, by, year }: { place: Country; fighter: string; by: number; year: number }): void {
    const main = place.front?.burning ? place.front : place.divides.find((divide) => divide.burning && divide.rebel === fighter), actors = main && fightersOf(place, main), how = main?.foreign ? 'ceasefire' : 'government victory'
    close({ quits: [fighter] }, events[by])
    if (place.civil === 0 || place.divides.some((divide) => divide.burning && !divide.over)) { for (const divide of place.divides) if (divide.over) divide.burning = false; place.fronts = Math.max(Math.min(1, place.fronts), place.fronts - 1); return }
    const event = happen({ year: year, type: 'conflict-end', key: `peace:${place.iso3}:${year}`, places: [place.iso3], about: main?.id, detail: how, actors: actors, because: [...unrest(place), ...(by >= 0 ? [by] : [])] })
    if (event) atPeace({ c: place, main: main, how: how, event: event })
  }
  /**
   * A country can hold several conflicts at once. Another one joins those under way, or one of several falls quiet, as often as on the record: the run counts them and tells only the one that stands for the fighting, which is the last to end.
   */
  function recount(c: Country, year: number, x: Look): void {
    const u = draws.uniform('fronts', c.at, year), chance = (name: 'joins' | 'leaves'): number => logistic(rules[name].base + dot(rules[name].weights, x))
    if (u < chance('joins')) {
      c.fronts += 1
      const joins = draws.pick('which joins', c.at, year, c.divides.filter((divide) => !divide.burning), likely)
      if (joins) { joins.burning = true; joins.heat = Math.max(4, joins.heat) }
    } else if (c.fronts > 1 && u > 1 - chance('leaves')) {
      c.fronts -= 1
      const quiet = draws.pick('which leaves', c.at, year, c.divides.filter((divide) => divide.burning && divide !== c.front), () => 1)
      if (quiet) { quiet.burning = false; quiet.heat = 2.6 }
    }
  }
  /** The country is at peace again: the front that stood for the fighting ended this way, and any other fell quiet with nothing settled. */
  function atPeace({ c, main, how, event }: { c: Country; main: Divide | undefined; how: End; event: Happening }): void {
    c.civil = c.fronts = 0
    for (const divide of c.divides.filter((entry) => entry.burning)) {
      const about = divide === main
      divide.burning = false
      divide.heat = !about || how === 'low activity' ? 2.6 : how === 'agreement' || how === 'self-rule' ? 1 : 2
      divide.last = [event.n]
      if (about && how === 'agreement') divide.settledIn = event.year
    }
    if (how === 'agreement') c.settlementYear = event.year
    if (how === 'agreement' || how === 'ceasefire') c.truceYear = event.year
    c.mindful = event.year + heeded
    c.again = ends.returns[how === 'self-rule' ? 'rebel victory' : how].times
  }
  /** How strong rebels are against the army, drawn from the fights on record: -1 much weaker, 0 weaker, 1 its equal, 2 stronger. */
  function strengthAt(u: number): number {
    let left = u * ends.met.reduce((sum, count) => sum + count, 0)
    return ends.met.findIndex((count) => (left -= count) < 0) - 1
  }
  /** A government put in by a victor: rule moves a third of the way to the victor's, as in the six on record. Four of the six had fighting inside the country within three years, so a new conflict is ten times as likely for that long. */
  function oust({ loser, victor, event }: { loser: Country; victor: Country; event: Happening }): void {
    loser.ruler = loser.blocs.filter((bloc) => bloc.actor !== loser.ruler).reduce<Country['blocs'][number] | null>((best, bloc) => (best === null || bloc.share > best.share ? bloc : best), null)?.actor ?? null
    loser.seized = false
    loser.libdem = clamp(loser.libdem + (victor.libdem - loser.libdem) / 3, 0.02, 0.9)
    loser.reference = loser.libdem
    loser.noVote = event.year + 2
    loser.mindful = event.year + 3
    loser.again = 10
    loser.ousted = { n: event.n, year: event.year }
  }
  /**
   * The share of a war's dead that falls on `side`. Neither output nor people says who loses more in the wars since 1950 (`pairRates.borne`, pairs.py), so each war draws its own share around a half.
   * One of the five that fights far from home against a state that is not a great power bears a small part, as in the wars on record. In the wars of 2026 it is what was counted.
   */
  function burden(side: Country, pair: Pair): number {
    if (pair.borne !== null) return side === pair.a ? pair.borne : 1 - pair.borne
    const far = (one: Country, other: Country): number => Number(away(one, pair) && !great.has(other.iso3))
    const borne = logistic(pairRates.borne.spread * draws.normal('war size borne', pair.id, pair.started) + pairRates.borne.far * (far(pair.a, pair.b) - far(pair.b, pair.a)))
    return side === pair.a ? borne : 1 - borne
  }
  /** The most battle deaths a war can reach: the most that states have lost on record, for the side that bears it worst, and no more than the largest war. Only wars between two great powers have passed that, and those that both have the bomb will not. */
  function worst(pair: Pair, share: number = bled.war): number {
    const both = great.has(pair.a.iso3) && great.has(pair.b.iso3) && !(pair.a.nuclear && pair.b.nuclear)
    return Math.min(both ? Infinity : largest, share * Math.min(...[pair.a, pair.b].map((side) => side.pop / burden(side, pair))))
  }
  /**
   * Battle deaths of a war in one year: the size of the whole war over the years a war lasts on average, so a war twice as long kills twice as many. In the 40 wars since 1948 the dead rise with the years (rank correlation 0.4)
   * and with neither the output nor the people of the smaller side (0.03 and 0.02). What a state can lose in a year does have a limit in its people.
   */
  function sizeOf(pair: Pair, year: number): number {
    const alone = giant(pair), lasts = alone ? 1 / pairRates.giant.over : 1 + (1 - pairRates.over[0]) / pairRates.over[1]
    const most = worst(pair)
    // The deadliest of the wars against a giant since 1950 killed 8,000, so all of them come from the smaller half.
    return Math.max(1000, Math.min(warSize({ u: draws.uniform('war size', pair.id, year), v: alone ? 0 : draws.uniform('war small', pair.id, year), most: most, great: great.has(pair.a.iso3) && great.has(pair.b.iso3) }) / lasts, worst(pair, bled.year)))
  }
  /** The side that attacks. Of 40 wars since 1823 between a great power and another state, the great power began 29 (Correlates of War). Between equals the sides are as likely. */
  function beganBy({ a, b, id }: Pair, year: number): 0 | 1 {
    return draws.uniform('who attacks', id, year) < (great.has(a.iso3) === great.has(b.iso3) ? 0.5 : great.has(a.iso3) ? 29 / 40 : 11 / 40) ? 0 : 1
  }
  /**
   * The side that is attacked calls on its pacts, which are honoured as often as defence pacts were in the wars of 1816 to 2003 (Berkemeier and Fuhrmann 2018, Leeds and others 2000). The members come together or not at all (judged).
   * A pact covers the soil of its members (article 6 of the treaty of NATO), so one of the five that is struck where it fights far from home calls nobody.
   * A side five times as strong as its enemy is in no danger and calls nobody.
   * Nobody is bound over Taiwan: that the United States fights there two times in five is judged. In a fight older than the run, whoever would come has come.
   */
  function safe(pair: Pair, side: number): boolean {
    const strength = sizesOf(pair, 2)
    return strength[side] >= 5 * strength[1 - side]
  }
  function callAllies(pair: Pair, year: number): void {
    if (pair.old) return
    pair.bonds.forEach((bonds, side) => {
      if (side === pair.attacker || bonds.length === 0) return
      const friend = side === 0 ? pair.a : pair.b, enemy = side === 0 ? pair.b : pair.a
      if (away(friend, pair) || safe(pair, side)) return
      if (draws.uniform('ally joins', `${bonds[0]}-${pair.id}`, year) >= (friend.iso3 === 'TWN' ? 0.4 : honoured)) return
      const comes = bonds.flatMap((shield) => { const joined = pairOf.get([shield, enemy.iso3].sort().join('-')); return joined && joined.level < 2 && draws.uniform('ally able', shield, year) < ableOf(countries[index.get(shield)!]) ? [{ shield: shield, joined: joined }] : [] })
      const small = comes.filter(({ shield }) => !great.has(shield) || !great.has(enemy.iso3)).length
      for (const { shield, joined } of comes) {
        const event = happen({ year: year, type: 'interstate-war', key: `pair:${joined.id}:${year}`, places: [shield, enemy.iso3], about: friend.iso3, detail: 'ally', reason: { kind: 'ally', of: pair.event }, because: [pair.event] })
        if (event) { pair.helpers[side].push(shield); joined.level = 2; joined.ally = true; joined.started = year; joined.event = event.n; joined.deaths = great.has(shield) && great.has(enemy.iso3) ? sizeOf(joined, year) : Math.max(1000, pair.deaths / 2 / small); breakTrade(joined) }
      }
    })
  }
  /** Those who came for one side go home when its war ends. */
  function standDown(pair: Pair, year: number, n: number): void {
    pair.helpers.forEach((helpers, side) => {
      for (const iso3 of helpers) {
        const joined = pairOf.get([iso3, (side === 0 ? pair.b : pair.a).iso3].sort().join('-'))
        if (!joined?.ally || joined.level !== 2) continue
        const event = happen({ year: year, type: 'interstate-end', key: `pair peace:${joined.id}:${year}`, places: [joined.a.iso3, joined.b.iso3], size: joined.lost, detail: 'end', because: [joined.event, n] })
        if (event) { joined.level = 0; joined.event = event.n; joined.lost = 0 }
      }
    })
  }
  /** An island taken by the state that claims it. Whatever its people fought over among themselves is over. */
  function take({ place, by, event }: { place: Country; by: Country; event: Happening }): void {
    place.held = { by: by.iso3, year: event.year, n: event.n }
    if (place.civil === 0) return
    const main = place.front?.burning ? place.front : place.divides.find((divide) => divide.burning)
    const end = happen({ year: event.year, type: 'conflict-end', key: `peace:${place.iso3}:${event.year}`, places: [place.iso3], about: main?.id, detail: 'low activity', actors: main && fightersOf(place, main), because: [event.n] })
    if (end) atPeace({ c: place, main: main, how: 'low activity', event: end })
  }
  /** Who is fighting whom in December 2026, from the country files, and how many died of it: what UCDP counted from January to November, for twelve months. A war that goes on kills a thousand a year or more, as every war does. */
  function recall(year: number): void {
    for (const c of countries) { c.interstate = 0; c.home = false; c.struck = false }
    for (const pair of pairs) {
      const dead = setup.seen?.between[pair.id]?.dead ?? 0, quiet = pair.level === 0
      if (pair.a.cast && pair.b.cast) {
        // Two witnesses, as for the fighting inside countries: the level of 2025 rises as far as both the files and the count say, and falls as far as both say.
        const counted = setup.seen === undefined ? pair.today : dead >= 1000 ? 2 : dead >= 25 ? 1 : 0
        const now = Math.min(Math.max(pair.level, Math.min(pair.today, counted)), Math.max(pair.today, counted))
        if (now > pair.level) {
          const event = happen({ year: year, type: now === 2 ? 'interstate-war' : 'clash', key: `known:${pair.id}`, places: [pair.a.iso3, pair.b.iso3], detail: 'known', reason: reasonOf(pair, year) })
          if (event) { pair.started = year; pair.event = event.n; pair.old = true }
        }
        pair.level = now
      }
      pair.deaths = pair.level === 2 && setup.seen ? inYear(dead) : pair.deaths
      bleed(pair, year)
      // A fight that killed 25 or more and is over by December is on the record all the same.
      if (quiet && pair.level === 0 && dead >= 25) { pair.record += 1; pair.struck = 1 }
      pair.deaths = Math.max(1000, pair.deaths)
    }
  }
  /**
   * What a war between two states takes from the output of everybody in its first year, through broken trade. For the United States against China and for Taiwan, country by country as published
   * (Bloomberg Economics 2026: a war of the two, and a blockade if the United States stays out). For any other pair the same loss for all, in step with the smaller economy of the two:
   * a fifth of a per cent between Russia and Ukraine; what grain and gas cost comes with their prices.
   */
  function breakTrade({ a, b, event }: Pair): void {
    const all = countries.reduce((sum, c) => sum + c.pop * c.gdp, 0), known = (a.iso3 === 'CHN' || b.iso3 === 'CHN') && [a, b].some(({ iso3 }) => iso3 === 'USA' || iso3 === 'TWN')
    const part = known ? (a.iso3 === 'TWN' || b.iso3 === 'TWN' ? 5.3 / 9.6 : 1) : Math.min(1, Math.min(a.pop * a.gdp, b.pop * b.gdp) / all / 0.147)
    for (const c of countries) broken.share[c.at] = Math.max(broken.share[c.at], tradeLoss * part * (known ? (tradeShares[c.iso3] ?? (union.has(c.iso3) ? 10.9 : 9)) / 9.6 : 1))
    if (part > broken.worst) { broken.worst = part; broken.n = event }
  }
  /** Of the five that reach worldwide, the United States, Britain and France fight Russia and China near the other's shore. */
  function away(side: Country, { a, b, near }: Pair): boolean {
    const other = side === a ? b : a
    return reach.has(side.iso3) && !near && !(reach.has(other.iso3) && (side.iso3 === 'RUS' || side.iso3 === 'CHN'))
  }
  /** What a year of fighting costs both sides. */
  function bleed(pair: Pair, year: number): void {
    const { a, b } = pair
    pair.record = pair.record * recedes + Number(pair.level > pair.stood && !(pair.through && pair.old))
    pair.stood = pair.level
    pair.struck = pair.level > 0 ? 1 : pair.struck * recedes
    if (pair.level === 0) return
    a.interstate = Math.max(a.interstate, pair.level)
    b.interstate = Math.max(b.interstate, pair.level)
    if (pair.level < 2) return
    // A war that has reached the most it can kill goes on small.
    const deaths = Math.min(pair.deaths, Math.max(1000, worst(pair) - pair.lost))
    for (const side of [a, b]) {
      const lost = Math.min(side.pop * bled.year, deaths * burden(side, pair))
      side.killed += lost
      side.slain += lost
      pair.lost += lost
      // Where people were surveyed during a war that goes on, what they said holds until it ends.
      side.struck ||= !(pair.old && side.surveyed)
      side.warLoss += clamp(0.005 + (lost / side.pop) * 40, 0, 0.18) * (away(side, pair) ? 0.15 : 1)
      // One of the five that fights far away keeps the war off its own soil. Most people flee in the first year of a war between states.
      if (!away(side, pair)) { side.home = true; side.fled += lost * (year - pair.started <= 1 ? 1 : 0.2) }
    }
  }
  /** How much a fight at this level weighs within its quarrel. */
  function weightOf(pair: Pair, level: number): number {
    const { a, b } = pair, armed = Number(a.nuclear) + Number(b.nuclear)
    if (armed === 0) return 0
    // The one without: a neighbour whom other nuclear powers arm or have promised to defend weighs most, one far away that already strikes the other's soil comes next, one that stands alone least.
    const alone = a.nuclear ? b : a, holder = a.nuclear ? a : b
    const backed = pair.shields[a.nuclear ? 1 : 0].length > 0 || (ahead && (alone.iso3 === 'UKR' || alone.iso3 === 'TWN'))
    // Whoever outweighs the other thirty times wins without them: none was used in Korea, Vietnam, Iraq or Afghanistan.
    const needless = !backed && holder.pop * holder.gdp > 30 * alone.pop * alone.gdp
    return armed === 2 ? [0, 5, 50][level] : level < 2 || needless ? 0 : pair.near || pair.beside ? (backed ? 8 : 1.5) : !reach.has(holder.iso3) ? 4 : 1
  }
  /**
   * The nuclear uses that a new fight carries over all its years on average: those of a clash, those of a war if it is one or becomes one, and those of the wars that allies then join. `tune.ts` adds them up. A fight older than the run is counted as it goes.
   */
  function foresee(pair: Pair, war: boolean, year: number): void {
    const { fade, over, warAtOnce, rise } = pairRates, clash = 1 + (1 - fade[0]) / fade[1], long = giant(pair) ? 1 / pairRates.giant.over : 1 + (1 - over[0]) / over[1], atOnce = war ? 1 : warAtOnce * wary(pair)
    const wars = pair.chance * (atOnce + (1 - atOnce) * Math.min(1, clash * rise * wary(pair)))
    weigh({ pair: pair, level: 1, begun: pair.chance * (1 - atOnce), years: clash, year: year })
    weigh({ pair: pair, level: 2, begun: wars, years: long, year: year })
    pair.bonds.forEach((bonds, side) => {
      const friend = side === 0 ? pair.a : pair.b, enemy = side === 0 ? pair.b : pair.a
      if (away(friend, pair) || safe(pair, side)) return
      const attacked = war ? side : great.has(friend.iso3) === great.has(enemy.iso3) ? 0.5 : great.has(friend.iso3) ? 11 / 40 : 29 / 40
      for (const iso3 of bonds) { const joined = pairOf.get([iso3, enemy.iso3].sort().join('-')); if (joined) weigh({ pair: joined, level: 2, begun: wars * attacked * (friend.iso3 === 'TWN' ? 0.4 : honoured) * ableOf(countries[index.get(iso3)!]), years: long, year: year }) }
    })
  }
  /** Adds up what fights at one level carry: how many begin, and how many years each lasts if no weapon is used. A use ends it. */
  function weigh({ pair, level, begun, years, year }: { pair: Pair; level: number; begun: number; years: number; year: number }): void {
    const chance = chanceOf(pair, level, year)
    if (chance > 0) nuclearShares[flashpointOf(pair)][year - from] += (begun * chance) / (1 - (1 - chance) * (1 - 1 / years)) / judged!.nuclearUse
  }
  /** The chance that a pair at this level uses a nuclear weapon in the year. */
  function chanceOf(pair: Pair, level: number, year: number): number {
    const quarrel = flashpointOf(pair), [soon, late] = tuned.bearing ?? [1, 1]
    if (quarrel === 'RUS-UKR') return level === 2 ? Math.min(0.5, judged!.nuclearUse * outside) : 0
    const carried = (1 - outside) * between({ x: year, line: [[bears[0], 1], [bears[1], soon], [bears[2], soon], [bears[3], late]] }) * flashpoints[quarrel]
    const share = quarrel === 'other' ? weightOf(pair, level) * (tuned.nuclear.other ?? 1) : level === 0 ? unfought * Number(pair.id === quarrel) * startOf(pair) : (1 - unfought) * (tuned.nuclear[quarrel] ?? 1) * weightOf(pair, level)
    // A crisis like Cuba's is put at one chance in two at most (Hellman 2008): a clash of two years stays under that.
    return Math.min(level === 2 ? 0.5 : 0.2, judged!.nuclearUse * carried * share)
  }
  /**
   * Nuclear weapons. The yearly chance judged for the whole world is split between the quarrels that carry it (`flashpoints`), and the war in Ukraine while it lasts (`outside`). On average over all futures it follows the panels' own path to 2100 (`bears`). Within each, the part of `unfought` comes with no fight before it, between the pair that gives the quarrel its name, and the rest out of fights:
   * most of these out of a war between two nuclear powers, less out of a clash or a war of one of them, and far from home hardly any. `tuned.nuclear` makes the fights of each quarrel give their part on average from 2027 to 2050.
   */
  function nuclear(pair: Pair, year: number): void {
    const { a, b } = pair
    const armed = Number(a.nuclear) + Number(b.nuclear)
    if (armed === 0 || !judged) return
    // Nobody fires more than it has left and can still send, with those bound to defend it.
    const sides = [a, b].map((side, at) => [side, ...pair.shields[at].map((iso3) => countries[index.get(iso3)!])]), left = sides.map((side) => side.reduce((sum, c) => sum + c.stock * ableOf(c), 0))
    if (Math.max(...left) < 1) return
    const chance = chanceOf(pair, pair.level, year)
    if (pair.old || pair.level === 0) weigh({ pair: pair, level: pair.level, begun: 1, years: 1, year: year })
    if (chance === 0 || draws.uniform('nuclear', pair.id, year) >= chance) return
    if (pair.level === 0) {
      const event = happen({ year: year, type: 'interstate-war', key: `pair:${pair.id}:${year}`, places: [a.iso3, b.iso3], detail: 'alarm', reason: { kind: draws.uniform('alarm or crisis', pair.id, year) < alarms / unfought ? 'alarm' : 'crisis' }, because: behindFight(pair, year) })
      if (!event) return
      pair.event = event.n
    }
    const scale = draws.uniform('nuclear scale', pair.id, year)
    const v = draws.uniform('nuclear dead', pair.id, year)
    // The other side answers in kind: twice the smaller stockpile at most.
    const most = 2 * Math.min(...left)
    // The judged share of general wars is one of all uses. Only quarrels in which both sides have a thousand weapons can hold them, so those hold them all.
    const { few, regional, general } = judged.nuclearScale, all = armed === 2 && most >= 1000 ? Math.min(0.9, general / (flashpoints['RUS-USA'] + flashpoints['CHN-USA'])) : 0
    const weapons = armed === 1 || most < 4 || scale < ((1 - all) * few) / (few + regional) ? 1 + Math.floor(3 * v) : Math.min(most, scale < 1 - all ? 60 + 190 * v : 1000 + 3400 * v)
    const size = weapons <= 3 ? 'few' : weapons < 1000 ? 'regional' : 'general'
    // Xia and others (2022) for wars with 100, 250, 500 and 4,400 weapons on cities: who dies at once, and who is left without food.
    // Which cities and which weapons nobody knows: each use draws its dead for each weapon from the published range.
    const struck = setup.numbers['nuclear-deaths-per-weapon'] ?? { low: 80_000, value: 330_000, high: 510_000 }
    const each = clamp(fromQuantiles({ u: draws.uniform('nuclear struck', pair.id, year), p10: struck.low, p50: struck.value, p90: struck.high }), 0.4 * struck.low, 1.4 * struck.high)
    const direct = Math.min((a.pop + b.pop) * 0.55, weapons * between({ x: weapons, line: [[250, each], [4400, Math.min(each, 80000)]] }))
    const famine = size === 'few' ? 0 : between({ x: weapons, line: [[0, 0], [100, number('nuclear-famine-small-war', 0.04)], [250, number('nuclear-famine-regional-war', 0.21)], [500, 0.37], [4400, number('nuclear-famine-great-power-war', 0.76)]] })
    // The harvest that is lost settles how many go without food: income only settles who. The event gives the sum of what each country loses, so the two agree.
    const people = countries.reduce((sum, c) => sum + c.pop, 0), hungry = (c: Country): number => clamp(1.5 - 0.35 * Math.log(c.gdp / 5000), 0.25, 1.6)
    let level = 1
    for (let round = 0; round < 8 && famine > 0; round++) level *= (famine * people) / countries.reduce((sum, c) => sum + c.pop * Math.min(0.95, famine * level * hungry(c)), 0)
    const losses = countries.map((c) => ({ c: c, share: Math.min(0.95, (c === a || c === b ? direct / (a.pop + b.pop) : 0) + famine * level * hungry(c)), starved: Math.min(0.95, famine * level * hungry(c)) }))
    const event = happen({ year: year, type: 'nuclear-use', key: `nuclear:${pair.id}:${year}`, places: [a.iso3, b.iso3], detail: size, size: losses.reduce((sum, { c, share }) => sum + c.pop * share, 0), because: [pair.event] })
    if (!event) return
    jolt = { n: event.n, year: year }
    // What was fired is gone from both stockpiles, half on each side, or all from the one that has any.
    sides.forEach((side, at) => { const fired = left[1 - at] < 1 ? weapons : left[at] < 1 ? 0 : weapons / 2; for (const c of side) if (left[at] >= 1) c.stock = Math.max(0, c.stock - (fired * c.stock * ableOf(c)) / left[at]) })
    // The fall of the world's average temperature by the weapons used: 5 million tonnes of soot for 100 (Robock and others 2007), 27 and 47 for 250 and 500 (Toon and others 2019: 2 to 5 degrees for 16 to 36), 150 for 4,400 (Robock, Oman and Stenchikov 2007).
    // After ten years a little under half is left, as in both papers of 2007.
    if (size !== 'few') Object.assign(smoke, { cools: chillIn(year) + between({ x: weapons, line: [[0, 0], [100, number('nuclear-cooling-small-war', 1.25)], [250, number('nuclear-cooling-regional-war', 3.6)], [500, 5], [4400, number('nuclear-cooling-great-power-war', 7.5)]] }), year: year })
    for (const { c, share, starved } of losses) {
      if (share === 0) continue
      c.killed += c.pop * share
      c.starved += c.pop * starved
      c.shock = 1
      collapse(c, share)
    }
    // Nobody has fought on after nuclear weapons fell. The war is over, and so are those that others fight for its sake.
    const over = happen({ year: year, type: 'interstate-end', key: `pair peace:${pair.id}:${year}`, places: [a.iso3, b.iso3], size: pair.lost, detail: 'end', because: [pair.event, event.n] })
    pair.level = 0
    pair.lost = 0
    if (over) { pair.event = over.n; standDown(pair, year, over.n) }
    // Two states that destroyed each other's cities have no more of the habit that made them fight year after year.
    if (size !== 'few') { pair.fixed -= pair.habit; pair.habit = 0; pair.burnt = true }
  }
  /**
   * What the living lose when part of a people is killed or starves: 3% dead cost a third of output per person, 10% more than half. Set by eye on the incomes
   * of countries before and after (Maddison Project): Germany 1944 to 1946, Greece 1939 to 1944, Austria 1945, Russia 1913 to 1921, China 1958 to 1962,
   * Rwanda 1994, North Korea after 1990. Most had it back in ten years. Life expectancy falls by 5 years for half of output and murder doubles, as in Russia after 1989.
   */
  function collapse(c: Country, share: number): void {
    const left = poorer(c.gdp, -1.1 * (1 - Math.exp(-share / 0.07))), lost = Math.log(c.gdp / left)
    // Only what was really lost can come back, and the year counts it as the fall it was.
    c.ruin += lost
    c.fell += lost
    c.gdp = left
    // Energy and carbon fall with output as they grow with it, so that the way back brings back what was lost and no more.
    const answer = (growth: number): number => energyGrowth({ income: Math.log(left) - 9, growth: growth, levels: levelsOff, rule: setup.energy.income })
    c.energy *= Math.exp(answer(-lost) - answer(0))
    c.co2 *= Math.exp(-rates.health.carbon.growth * lost)
    c.mu -= 0.92 * lost
    c.life = Math.max(35, c.life - 7 * lost)
    c.safe = Math.max(0.1, c.safe - 0.12 * lost)
  }
  /** The place in the record where a country's years of fighting lie when nothing else is known: what its own past years say, and how unsure they leave it. One without a past draws it from all countries. */
  function usualFury(c: Country, kind: 'war' | 'small'): number {
    const { own, lasting } = setup.pairs.fallen[String(from)][kind], [mean, spread] = own[c.iso3] ?? [0, Math.sqrt(lasting)]
    return mean + spread * draws.normal('civil dead', `usual ${kind} ${c.at}`, 0)
  }
  /** Battle deaths of a year inside a country: a place in the record since 1989, near the country's usual one and close to the place it held the year before. */
  function deathsOf(c: Country, year: number): number {
    const kind = c.civil === 2 ? 'war' : 'small', { sizes, carry, lasting } = setup.pairs.fallen[String(from)][kind], usual = usualFury(c, kind)
    if (c.civil === 0) { c.fury = usual + Math.sqrt(1 - lasting) * draws.normal('civil dead', c.at, year); return 0 }
    c.fury = usual + carry * (c.fury - usual) + Math.sqrt((1 - carry * carry) * (1 - lasting)) * draws.normal('civil dead', c.at, year)
    const at = clamp(bell(c.fury), 0, 0.99999) * (sizes.length - 1)
    const low = Math.floor(at)
    return Math.min(c.pop * (c.civil === 2 ? 0.005 : 0.002), sizes[low] + (sizes[low + 1] - sizes[low]) * (at - low))
  }
  /** What UCDP counted in 2026 from January to November, for twelve months. */
  function inYear(dead: number): number {
    return (dead * 12) / 11
  }
  /** Battle deaths of 2026 inside a country: those counted, and the place they hold in the record is where 2027 starts from. */
  function countedIn(c: Country, year: number): number {
    if (!setup.seen || !c.cast) return deathsOf(c, year)
    const dead = inYear(setup.seen.inside[c.iso3]?.dead ?? 0)
    c.fury = c.civil === 0 ? draws.normal('civil dead', c.at, year) : furyOf({ sizes: setup.pairs.fallen[String(from)][c.civil === 2 ? 'war' : 'small'].sizes, dead: dead })
    return dead
  }
  /** Conflicts that grew, cooled, ended or began in 2026. The deadliest one's deaths, for twelve months, give the level by the rule of the record: 25 for a conflict, 1,000 for a war. The country file says which quarrel it is and how hot 2027 begins. */
  function settleKnown(c: Country, year: number): void {
    if (!c.cast) return
    const near = c.divides.filter((divide) => !divide.away), worst = near.reduce((best, divide) => (best === null || divide.rung > best.rung ? divide : best), null as Divide | null)
    const dead = inYear(setup.seen?.inside[c.iso3]?.worst ?? 0), told = worst && worst.rung >= 5 ? 2 : worst && worst.rung === 4 ? 1 : 0
    const now = setup.seen === undefined ? told : dead >= 1000 ? 2 : dead >= 25 ? 1 : 0
    if (worst && c.civil > 0 && now > c.civil) {
      const event = happen({ year: year, type: 'conflict-rise', key: `known:${c.iso3}`, places: [c.iso3], about: worst.id, detail: 'known', actors: worst.sides.flatMap((side) => side.actors.slice(0, 1)) })
      if (event) { worst.last = [event.n]; c.front = worst }
    }
    // A conflict of 2025 that is over in both counts as settled where the file has the armed quarrel at rung 1 or less and easing: Turkey, where the PKK dissolved itself and parliament voted an amnesty. Else it only fell quiet, which changes nothing.
    const armed = c.divides.filter((divide) => divide.army && !divide.away)
    if (c.civil > 0 && now === 0 && armed.length > 0 && armed.every((divide) => divide.rung <= 1 && divide.trend < 0)) {
      c.settlementYear = c.truceYear = year
      c.mindful = year + heeded
      c.again = ends.returns.agreement.times
      for (const divide of armed) divide.settledIn = year
    }
    if (c.civil === 0 && now > 0) c.lastStart = year
    c.civil = now
    c.fronts = now > 0 ? Math.max(1, setup.seen?.inside[c.iso3]?.conflicts ?? c.fronts) : 0
    for (const divide of c.divides) divide.burning = now > 0 && !divide.away && (divide.rung >= 4 || divide === worst)
  }

  /** Rebels who won rule with most of the votes that count and hold none for five years. Those who won since 1975 mostly stayed for decades: Uganda, Ethiopia, Rwanda. */
  function install({ c, victor, year }: { c: Country; victor: string | null; year: number }): void {
    c.libdem = Math.min(c.libdem, 0.25)
    c.reference = c.libdem
    c.noVote = year + 5
    c.seized = false
    if (victor === null) return
    c.ruler = victor
    c.tamed.add(victor)
    for (const divide of c.divides) if (divide.rebel === victor) divide.over = true
    entrench(c, victor)
  }
  /** Crowds bring the government down. The movement takes over, the country is freer by the least that the engine calls an uprising, and votes the year after next. */
  function rise({ c, main, year }: { c: Country; main: Divide; year: number }): void {
    const up = happen({ year: year, type: 'uprising', key: `uprising:${c.iso3}:${year}`, places: [c.iso3], size: clamp(c.libdem + 0.12, 0.01, 0.92), actors: main.rebel ? [main.rebel] : [], because: unrest(c) })
    if (!up) return
    const event = happen({ year: year, type: 'conflict-end', key: `peace:${c.iso3}:${year}`, places: [c.iso3], about: main.id, detail: 'low activity', actors: sidesOf(c, main), because: [up.n] })
    if (event) atPeace({ c: c, main: main, how: 'low activity', event: event })
    c.libdem = c.reference = up.size!
    c.noVote = year + 2
    c.seized = false
    c.ruler = main.rebel
    for (const divide of c.divides) if (divide.rebel === main.rebel) divide.over = true
  }
  /** Those who took power by force hold four votes in five that count. */
  function entrench(c: Country, holder: string): void {
    c.blocs = [{ actor: holder, share: 0.8 }, ...c.blocs.filter((bloc) => bloc.actor !== holder).map((bloc) => ({ actor: bloc.actor, share: 0.2 * bloc.share }))]
  }

  function slumped(c: Country): boolean { return Math.min(...c.past3) < -0.045 }
  /** Slumps and coups make scores move further in the years after, up and down, as on the record. */
  function stirred(c: Country): number {
    const { stir: after } = rates.democracy
    return Math.exp(after.slump * Number(slumped(c)) + after.coup * Number(c.sinceCoup <= 3))
  }
  /** Where falls and rises come: the country file, and marches or arrests of the last two years. The world keeps its totals. */
  function downhill(c: Country, year: number): number {
    return (c.cast?.tilt.autocracy ?? 1) * (year - c.repressYear <= 2 ? 1.5 : 1)
  }
  function uphill(c: Country, year: number): number {
    return (year - c.protestYear <= 2 ? 1.5 : 1) / Math.sqrt(c.cast?.tilt.autocracy ?? 1)
  }

  function govern(c: Country, year: number, x: Look, put: { plot: number; less: number; more: number }): void {
    if (c.held) { c.ruler = null; c.libdem = c.reference = countries[index.get(c.held.by)!].libdem; return }
    const d = rates.democracy
    if (draws.uniform('coup', c.at, year) < put.plot * (c.cast?.tilt.coup ?? 1) && !(c.cast?.army && c.gone.has(c.cast.army))) {
      const wins = draws.uniform('coup wins', c.at, year) < logistic(rules.coupWins.base + dot(rules.coupWins.weights, x))
      const event = happen({ year: year, type: wins ? 'coup' : 'coup-failed', key: `coup:${c.iso3}:${year}`, places: [c.iso3], actors: c.army ? [c.army] : [], because: [...why(c, year, ['slump', 'coup', 'coup-failed'], 3, 2), ...unrest(c)] })
      if (event) {
        c.sinceCoup = 0
        if (year - c.coupYear > 3) c.wound += wounds.coup * sized(c)
        c.coupYear = year
        if (wins) { c.libdem = clamp(c.libdem * d.afterCoup * 0.8, 0.02, 0.9); c.ruler = c.army ?? c.ruler; c.seized = false; c.reference = c.libdem; c.noVote = year + (25_000 < c.gdp ? 2 : 4)
          // Six won coups in ten since 1990 left a new autocracy or the old one in place (Wright, Derpanopoulos, Frantz and Geddes), and those who made them won the votes they held.
          if (c.army && draws.uniform('coup keeps', c.at, year) < 0.6) entrench(c, c.army)
        }
      }
    }
    const shock = year === known || draws.uniform('democracy still', c.at, year) < d.still ? 0 : d.scale * loose(c.libdem) * tuned.widen.democracy * stirred(c) * draws.tails('democracy', c.at, year, Math.max(1.6, d.tails))
    const weight = shock < 0 ? put.less * downhill(c, year) : put.more * uphill(c, year)
    // Without a coup no score on record fell by more than 0.25 in a year, though some rose by 0.5. So a fall counts by half beyond 0.1.
    const blow = clamp(shock * weight, -0.35, 0.35)
    // Half of the fitted pull towards what income predicts: of all of it, half and none, half came closest to the countries of the seven past starts.
    c.libdem = clamp(c.libdem + (era.wave + era.tide) * (1 - Math.abs(2 * c.libdem - 0.9)) * 1.3 + 0.5 * (d.base + d.level * c.libdem + d.income * x.income) + (blow < -0.1 ? -0.1 + 0.5 * (blow + 0.1) : blow), 0.01, 0.92)
    const moved = c.libdem - c.reference
    if (moved < -0.12 || moved > 0.12) {
      const down = moved < 0
      // Crowds that have just brought the government down are one uprising, not two.
      const protest = year - c.protestYear <= 2 && !events.some((event) => event.key === `uprising:${c.iso3}:${year}`)
      const event = happen({ year: year, type: down ? 'democracy-falls' : protest && c.reference < 0.35 ? 'uprising' : 'democracy-rises', key: `regime:${c.iso3}:${year}`, places: [c.iso3], size: c.libdem, actors: c.ruler ? [c.ruler] : [], because: [...why(c, year, ['slump'], 3, 1), ...why(c, year, ['coup', 'coup-failed'], 4, 1), ...stir(c, year, down ? 'repress' : 'protest')] })
      // Taken out, the country goes back to where it stood before the drift the event reports.
      if (!event) c.libdem = c.reference
      else if (!down) c.seized = false
      c.reference = c.libdem
    } else c.reference += 0.04 * moved
    const election = c.cast?.election
    if (!election || year < election.next || (year - election.next) % Math.max(1, election.every) !== 0 || c.blocs.length < 2 || year < c.noVote || c.seized) return
    if (c.civil === 2 && draws.uniform('vote put off', c.at, year) < 0.5) return
    if (c.cast!.above && c.ruler === c.cast!.rules) return
    // Nobody votes in a year that kills one in ten, nor in the first three years after a catastrophe that took a fifth of output.
    if (c.killed > 0.1 * c.pop || (c.ruin > 0.2 && c.shock > 0.2)) return
    // Governing costs votes, and a bad year more of them. The luck and the cost are set so that power changes hands as often as in Marx, Pons and Rollet (2025, figure 1b).
    const mood = clamp((c.past3[1] + c.past3[2]) * 4, -0.35, 0.25) - 0.4
    /** How free the vote is: not at all under a score of 0.25, wholly over 0.5. */
    const open = clamp((c.libdem - 0.25) / 0.25, 0, 1)
    const before = c.ruler
    let sum = 0
    for (const bloc of c.blocs) {
      const holds = bloc.actor === before
      bloc.share *= Math.exp(open * (0.4 * draws.normal('votes', bloc.actor, year) + (holds ? mood : 0)) + (1 - open) * (holds ? 0.05 : -0.02))
      bloc.share = Math.max(0.005, bloc.share)
      sum += bloc.share
    }
    for (const bloc of c.blocs) bloc.share /= Math.max(1, sum)
    const first = c.blocs.reduce((best, bloc) => (bloc.share > best.share ? bloc : best))
    c.ruler = first.actor
    // Someone who governed without a party leaves none behind.
    if (before !== null && before !== first.actor && ['institution', 'army'].includes(c.cast!.kinds[before])) c.blocs = c.blocs.filter((bloc) => bloc.actor !== before)
    const changed = before === null || before === first.actor ? null : happen({ year: year, type: 'power-changes', key: `vote:${c.iso3}:${year}`, places: [c.iso3], actors: [first.actor, before], size: first.share, because: why(c, year, ['slump', 'war-start'], 2, 2) })
    if (before === first.actor || changed) c.vote = { year: year, from: before ?? '', to: first.actor, n: changed ? changed.n : -1 }
    if (before === first.actor && !['institution', 'army'].includes(c.cast!.kinds[before]) && draws.uniform('vote told', c.at, year) < 0.25) happen({ year: year, type: 'election', key: `vote:${c.iso3}:${year}`, places: [c.iso3], actors: [first.actor], size: first.share })
  }

  /** The moves of each side of each divide, by its record in calm and tense years. */
  function act(c: Country, year: number): void {
    if (!c.cast || c.held) return
    const election = c.cast.election
    const strain = clamp(0.12 + 4 * Math.max(0, -c.change) + 0.25 * Number(c.civil > 0) + 0.12 * Number(year - c.coupYear <= 2) + 0.12 * Number(election !== null && (year - election.next) % election.every === 0) + 0.15 * c.shock + 0.1 * Number(c.borders.some((at) => countries[at].civil === 2)) + 0.15 * draws.normal('strain', c.at, year), 0, 1)
    c.divides.forEach((divide, at) => {
      const id = c.at * 16 + at
      divide.heat += 0.12 * (divide.rung + 0.02 * divide.trend * Math.min(20, year - from) - divide.heat)
      if (year - divide.settledIn < 12) divide.heat -= 0.1
      const loud = 0.05 + 0.025 * divide.heat + 0.25 * strain
      if (!alone(c, divide) && draws.uniform('acts', id, year) < loud) {
        const side = draws.uniform('who acts', id, year) < 0.5 || divide.sides.length === 1 ? 0 : Math.min(divide.sides.length - 1, 1 + Math.floor(draws.uniform('which side', id, year) * (divide.sides.length - 1)))
        const { low, high } = divide.sides[side]
        const free = divide.sides[side].actors.filter((entry) => !c.gone.has(entry))
        const first = draws.pick('actor', id, year, free, () => 1)
        // Whoever holds the country does not rise against it, and a group that won or laid down its arms does not take them up again.
        const calm = (entry: string): boolean => entry === c.ruler || c.tamed.has(entry)
        const drawn = first && draws.pick('move', id, year, (Object.keys({ ...low, ...high }) as Move[]).filter((entry) => !calm(first) || !['fight', 'arm', 'protest'].includes(entry)), (entry) => ((low[entry] ?? 0) * (1 - strain) + (high[entry] ?? 0) * strain) * (entry === 'fight' && c.civil === 0 ? 0.25 : 1))
        // An act of force is told of a member of the side that could do it. A side with none marches or campaigns instead: a congregation arrests nobody.
        const able = drawn && drawn in hands ? free.filter((entry) => (drawn === 'repress' ? entry === c.ruler || hands.repress!.includes(c.cast!.kinds[entry]) : hands[drawn]!.includes(c.cast!.kinds[entry]) && !calm(entry))) : null
        const actor = !able || able.length === 0 || able.includes(first!) ? first : draws.pick('who can', id, year, able, () => 1)
        const move = able?.length === 0 ? (drawn === 'fight' && !calm(first!) && hands.protest!.includes(c.cast!.kinds[first!]) ? 'protest' : 'campaign') : drawn
        // How an open fight ends is for the fitted endings; no side signs a settlement in the middle of it.
        if (move && actor && !(move === 'settle' && (divide.heat < 1.2 || (divide.burning && c.civil > 0)))) {
          const event = happen({ year: year, type: 'move', key: `move:${divide.id}:${year}`, places: [c.iso3], about: divide.id, actors: [actor], detail: move, because: [...divide.last.slice(-1), ...[...why(c, year, ['slump', 'coup', 'coup-failed'], 1, 1), ...why(c, year, ['power-changes'], 0, 1)].slice(0, 1)] })
          if (event) {
            divide.heat += push[move]
            divide.last = [...divide.last.slice(-1), event.n]
            if (move === 'protest') c.protestYear = year
            if (move === 'repress') c.repressYear = year
            if (move === 'settle') { divide.settledIn = year; c.settlementYear = year; divide.burning = false }
          }
        }
      }
      // Only the fitted rates can take a divide into open fighting.
      divide.heat = divide.burning && c.civil > 0 ? Math.max(4, divide.heat) : clamp(divide.heat, 0, 3.8)
      divide.heat = Math.min(5.4, divide.heat)
    })
  }

  function holds(condition: Condition, c: Country, year: number): boolean {
    const now = world[world.length - 1]
    switch (condition) {
      case 'peace': return c.civil === 0 && c.interstate === 0
      case 'war': return c.civil === 2 || c.interstate === 2
      case 'protest': return year - c.protestYear <= 2
      case 'boom': return (c.past3[0] + c.past3[1] + c.past3[2]) / 3 > 0.035
      case 'slump': return c.change < -0.02
      case 'rich': return c.gdp > 40000
      case 'poor': return c.gdp < 8000
      case 'democracy': return c.libdem > 0.45
      case 'autocracy': return c.libdem < 0.28
      case 'ageing': return c.old > 0.2
      case 'young': return c.youth > 0.28
      case 'shrinking': return c.pop < series.pop[(year - 1 - from) * count + c.at]
      case 'warming2': return warming - chillIn(year) >= 2
      case 'warming3': return warming - chillIn(year) >= 3
      case 'cheapPower': return c.clean > 0.75 || now.cleanEnergy > 0.7
      case 'oilDecline': return now.oil < 0.75
      case 'strongAI': return year >= remote
      case 'robots': return year >= robotYear
      case 'neighbourWar': return c.borders.some((at) => countries[at].civil === 2 || countries[at].interstate === 2)
      case 'debt': return c.debt > 85
      case 'livingWell': return c.weakest > 0.6
      case 'coup': return year - c.coupYear <= 3
      case 'settlement': return year - c.settlementYear <= 6
      case 'truce': return year - c.truceYear <= 1
    }
  }
  function tell(year: number): void {
    for (const c of countries) for (const thread of c.cast?.threads ?? []) {
      if (c.threads.has(thread.id) || c.held) continue
      // A count passed for the first time is told in that year, and who won a vote in the year of the vote. Anything else has a window and a chance.
      const { power } = thread, voted = power !== undefined && power.holds === undefined
      if (power && !(voted ? turned({ power: power, c: c, year: year }) : power.holds!.includes(c.ruler ?? ''))) continue
      const passed = voted || (thread.levels !== undefined && thread.levels.some((level) => level.first))
      if ((!passed || voted) && (year < thread.earliest || year > thread.latest)) continue
      if ((thread.cycle !== undefined && (!comesRound({ calendar: thread.cycle, year: year }) || unheld.has(`${thread.cycle} ${year}`))) || !open({ rules: thread, done: done, year: year })) continue
      if (thread.levels !== undefined && !thread.levels.every((level) => stands({ level: level, value: (at) => (at < from ? undefined : counts[level.of][(at - from) * count + c.at]), year: year, cycle: thread.cycle }))) continue
      if (!thread.needs.every((condition) => holds(condition, c, year)) || thread.stops.some((condition) => holds(condition, c, year))) continue
      // The end of a fight is told once the fight has ended.
      if (thread.kind === 'conflict' && thread.tone === 'good' && c.civil > 0 && !thread.needs.includes('war')) continue
      // A story that waits for a truce has only that moment to happen in.
      const span = thread.needs.includes('truce') ? 1 : spanOf({ earliest: thread.earliest, latest: thread.latest, cycle: thread.cycle })
      if (!passed && (thread.quits || calms.has(thread.id) ? draws.uniform('last story', thread.id, year) : draws.uniform('thread', thread.id, year)) >= 1 - Math.pow(1 - thread.chance, 1 / span)) continue
      const event = happen({ year: year, type: 'thread', key: `thread:${thread.id}`, places: [c.iso3], about: thread.id, detail: thread.tone, because: [...(voted && c.vote.n >= 0 ? [c.vote.n] : []), ...followed({ rules: thread, kind: thread.kind, year: year }), ...thread.needs.filter((condition) => !natural.has(thread.kind) || condition in worldwide).map((condition) => behindIt(condition, c, year, { kind: thread.kind, since: standing.has(condition) ? (thread.latest > thread.earliest ? thread.earliest : year + 1) : undefined }))] })
      if (!event) continue
      c.threads.add(thread.id)
      close(thread, event)
    }
  }
  /** Whether this year's vote did what a story says of it. */
  function turned({ power, c, year }: { power: NonNullable<Rules['power']>; c: Country; year: number }): boolean {
    const { from: lost, to: won } = c.vote
    if (c.vote.year !== year) return false
    return power.kept ? lost === won : lost !== won && (power.from === undefined || power.from.includes(lost)) && (power.to === undefined || power.to.includes(won))
  }
  /** What a story had to wait for, where that is also why it came. */
  function followed({ rules, year, kind }: { rules: Rules; year: number; kind?: string }): number[] {
    return (rules.after ?? []).map((name) => done.get(name)).filter((n) => n !== undefined && ledTo({ event: events[n], year: year, kind: kind })) as number[]
  }
  /** The event that made a condition true, where there was one. */
  function behindIt(condition: Condition, c: Country, year: number, of: { kind?: string; since?: number } = {}): number | undefined {
    if (condition in worldwide) return done.get(worldwide[condition]!)
    const at = condition === 'neighbourWar' ? c.borders.find((at) => countries[at].civil === 2 || countries[at].interstate === 2) : c.at
    // A date asks the whole record, which the last events of a busy country do not hold.
    const own = at === undefined ? undefined : behind({ ...of, condition: condition === 'neighbourWar' ? 'war' : condition, recent: of.kind === undefined ? events.filter((event) => event.places.includes(countries[at].iso3)) : countries[at].recent, year: year })
    // Where the country had no slump of its own, the world's may have done it.
    return own ?? (condition === 'slump' ? events.findLast((event) => event.type === 'slump' && event.places.length === 0 && year - event.year < 2)?.n : undefined)
  }
  /** A quarrel whose other side has gone home or given up its arms has nobody left to quarrel with. */
  function alone(c: Country, divide: Divide): boolean {
    return c.gone.size > 0 && divide.sides.filter((side) => side.actors.some((entry) => !c.gone.has(entry))).length < 2
  }
  /** Who stands for each side of a divide: its first group that is still there. */
  function sidesOf(c: Country, divide: Divide | null | undefined): string[] {
    return (divide?.sides ?? []).flatMap((side) => side.actors.filter((entry) => !c.gone.has(entry)).slice(0, 1))
  }
  /** Who is told as fighting over a divide: of each side whoever governs, else its first group with arms. A union, a newspaper or an ombudsman has none, and is never told as a side of a fight: where a side is left empty, an armed group that no file names fights for it. */
  function fightersOf(c: Country, divide: Divide): string[] {
    return divide.sides.flatMap((side) => { const armed = side.actors.filter((entry) => !c.gone.has(entry) && c.cast?.armed.includes(entry)); return armed.length === 0 ? [] : [side.actors.includes(c.ruler ?? '') ? c.ruler! : armed[0]] })
  }
  /** What a story or a date settles for good: nothing else of the same name happens after it, and those who left or gave up their arms act no more, wherever they were. */
  function close({ once, prize, quits, settles }: Rules, event: Happening): void {
    for (const id of settles ?? []) { settled.add(id); for (const c of countries) for (const divide of c.divides) if (divide.id === id) divide.over = true }
    if (once !== undefined) done.set(once, event.n)
    if (prize !== undefined) done.set(`${prize} ${event.year}`, event.n)
    for (const actor of quits ?? []) {
      const place = countries[index.get(homeOf(actor)) ?? -1]
      if (!place) continue
      place.gone.add(actor)
      for (const divide of place.divides) if (divide.rebel === actor || alone(place, divide)) divide.over = true
      place.blocs = place.blocs.filter((bloc) => bloc.actor !== actor)
      if (place.ruler === actor) place.ruler = place.blocs.reduce<Country['blocs'][number] | null>((best, bloc) => (best === null || bloc.share > best.share ? bloc : best), null)?.actor ?? null
      if (place.army === actor) place.army = null
    }
  }
  function keepDates(year: number): void {
    for (const date of setup.scheduled) {
      if (date.year !== year || !open({ rules: date, done: done, year: year })) continue
      const place = countries[index.get(date.places[0] ?? '') ?? -1]
      const dark = year - darkYear <= 12, stop = place && date.stops.find((condition) => holds(condition, place, year))
      // Why it was called off: the great loss of life of those years, what the entry names, or a goal that was late.
      const off = date.certainty === 'sky' ? undefined : dark ? 'dark' : (stop ?? (date.slips && draws.uniform('plan', date.id, year) < 0.2 ? 'late' : undefined))
      const event = happen({ year: year, type: off ? 'scheduled-off' : 'scheduled', key: `date:${date.id}`, places: date.places, about: date.id, ...(off ? { detail: off } : {}), because: off === 'dark' ? [darkBy] : stop && place && off ? [behindIt(stop, place, year)] : followed({ rules: date, year: year }) })
      // What is only late may still come, as a country's own story. What was called off may not.
      if (event && off && date.cycle) unheld.add(`${date.cycle} ${year}`)
      if (event && off !== 'late') close(off ? { once: date.once } : date, event)
    }
  }
}

/** Events that a story, a date or a technology can name: what it follows, what rules it out. */
const single = new Set<EventType>(['thread', 'scheduled', 'technology', 'hazard', 'pandemic', 'warming', 'ai'])
/** Who can do what: an act of force needs an army, an armed group or an office, and offices and armies do not march in protest. */
const hands: Partial<Record<Move, readonly string[]>> = {
  repress: ['army', 'institution', 'regional government', 'foreign force'],
  arm: ['army', 'institution', 'regional government', 'foreign force', 'armed group', 'criminal group'],
  fight: ['army', 'foreign force', 'armed group', 'criminal group'],
  protest: ['party', 'movement', 'union or business', 'community organisation', 'religious body', 'regional government', 'armed group'],
}
/** What takes centuries to come back. */
const slowKinds = new Set(['earthquake', 'volcano', 'landslide', 'tsunami'])
/** What can kill a fifteenth of the world in a year. */
const killers = new Set<EventType>(['nuclear-use', 'pandemic', 'hazard', 'ai', 'ruin'])

/**
 * What is left of the share of people who feel safe while a country fights, inside its borders or against another state. Judged: ten killed in battle for 100,000 people in a year take 45% of it, a tenth of that 14%,
 * and more dead take no more. A war with another state on a country's own soil takes a third of the rest.
 */
function fearOf({ dead, home }: { dead: number; home: boolean }): number {
  return (1 - 0.45 * Math.min(1, Math.sqrt(dead / 1e-4))) * (home ? 0.65 : 1)
}
/** Battle deaths of the year of the start. Before 1989 nobody counted them: the least that makes a conflict or a war. */
const killedIn = (entry: StartCountry): number => Math.max(entry.battle ?? 0, [0, 25, 1000][entry.civil])
type Look = { income: number; rich: number; size: number; order: number; growth: number; shut: number; open: number; openSquared: number; quiet: number; unhealed: number; past: number; nearby: number; youth: number; infant: number; coupLately: number; noEpr: number; fighting: number; warLately: number; wasWar: number; oldFight: number; oldWar: number; work: number; era: number; toll: number; warToll: number; stayed: number; several: number; further: number; split: number }

/** The people of a start by year of age: each group of five years shared out evenly, all from 100 on together. */
function byAge({ entry }: { entry: Pick<StartCountry, 'ages'> }): Float64Array {
  const ages = new Float64Array(101)
  entry.ages.forEach((thousands, group) => {
    const first = group * 5
    if (first >= 100) ages[100] += thousands * 1000
    else for (let year = first; year < first + 5; year++) ages[year] = thousands * 200
  })
  return ages
}
/** A country of a start with its people, its own table of deaths and nothing else. */
function agedOf({ entry, people }: { entry: StartCountry; people: Setup['people'] }): Aged {
  const ages = byAge({ entry: entry }), pop = ages.reduce((sum, value) => sum + value, 0)
  const c: Aged = { iso3: entry.iso3, women: entry.women, mothers: entry.mothers, fertility: entry.fertility, life: entry.life, child: Math.log(entry.child), level: 0, killed: 0, starved: 0, elders: 0, eased: 0, slowly: 0, fallen: 0, slain: 0, toll: 0, bore: 0, buried: 0, bred: entry.fertility, pop: pop, ages: ages, arrivals: 0, natural: 0, old: 0, youth: 0, work: 0 }
  level({ c: c, mortality: people.mortality, rounds: 12 })
  Object.assign(c, recorded({ entry: entry, c: c, mortality: people.mortality }))
  return c
}
/**
 * A country of a start whose people are born, age and die as in the engine, with nothing else: births per woman, child deaths and lives in each later year are told from outside, and `moves` is what comes or goes each year as a share of the people.
 * Returns the people of the last year by year of age. replay.ts makes a simple forecast of it.
 */
export function agedOnly({ entry, people, years, moves, told }: { entry: StartCountry; people: Setup['people']; years: number; moves: number; told: (ahead: number) => { fertility: number; child: number; life: number } }): Float64Array {
  const c = agedOf({ entry: entry, people: people })
  for (let ahead = 1; ahead <= years; ahead++) {
    const { fertility, child, life } = told(ahead)
    c.fertility = fertility; c.child = Math.log(child); c.life = life
    for (let at = 0; at <= 100; at++) c.ages[at] *= 1 + moves
    age({ c: c, people: people })
  }
  return c.ages
}
/** The first year of such a country, with the shares of its people that hunger, an epidemic like COVID-19, battle and other sudden deaths take in it: its births, the child deaths of the year and its people at the end. */
export function yearOf({ entry, people, starved = 0, elders = 0, fallen = 0, alike = 0 }: { entry: StartCountry; people: Setup['people']; starved?: number; elders?: number; fallen?: number; alike?: number }): { births: number; child: number; ages: Float64Array } {
  const c = agedOf({ entry: entry, people: people }), { pop } = c
  Object.assign(c, { starved: starved * pop, elders: elders * pop, fallen: fallen * pop, killed: (starved + elders + fallen + alike) * pop })
  const births = age({ c: c, people: people })
  return { births: births, child: Math.exp(c.child + c.toll), ages: c.ages }
}
function begin({ entry, at, setup, draws, index }: { entry: StartCountry; at: number; setup: Setup; draws: Draws; index: Map<string, number> }): Country {
  const cast = setup.casts[entry.iso3] ?? null
  const ages = byAge({ entry: entry })
  const pop = ages.reduce((sum, value) => sum + value, 0)
  const { mu, spread } = incomesOf({ entry: entry })
  // People surveyed during the fighting already say how afraid they are. Those asked before it said how safe peace was.
  const older = setup.rights?.before.includes(entry.iso3) ?? false
  const fear = fearOf({ dead: killedIn(entry) / pop, home: false })
  // Where few can speak freely, what people tell a survey is worth less: under a liberal democracy of 0.2 their word counts for as much of the way, and what homicides say for the rest. Judged.
  const counted = clamp(0.8 - 0.09 * Math.log(Math.max(0.3, entry.homicide ?? 4)), 0.3, 0.92), free = clamp(entry.libdem / 0.2, 0, 1)
  const safe = entry.feelSafe != null ? free * Math.min(0.95, entry.feelSafe / (older ? 1 : fear)) + (1 - free) * counted : counted
  const { settle } = setup.rates.health.births
  const steady = settle.middle + 0.25 * (Math.min(entry.fertility, 2.1) - 1.6), settles = clamp(steady + settle.century * draws.normal('settled births', 'world', 0) + settle.country * draws.normal('settled births', at, 0), 0.7, 2.05)
  const x = (entry.life - 70) / 10
  const reach70 = logistic(reaching({ life: entry.life, people: setup.people }))
  const change = clamp(entry.change ?? 0.02, -0.1, 0.1), lately = entry.lately ?? [change, change, change]
  const { health } = setup.rates
  // A country starts on its own recent pace of growth, births and carbon. In health it starts on none: a third to a half of such a pace lasted on the record before each start, and carried on it leads astray after 1990 (engine.md, section 11).
  const stands = (part: Slow): number => clamp(part.trend[entry.iso3] ?? 0, -2.5 * part.spread, 2.5 * part.spread)
  const { returns, last } = setup.pairs.ends[String(setup.start.year)], ended = last[entry.iso3]
  const country = {
    at: at, iso3: entry.iso3, region: entry.region, borders: entry.borders.flatMap((iso3) => index.get(iso3) ?? []), nuclear: entry.nuclear, cast: cast,
    stake: stakeOf(cast),
    divides: (cast?.divides ?? []).map((divide) => ({ ...divide, heat: divide.rung, burning: entry.civil > 0 && divide.rung >= 4 && !divide.away, last: [], settledIn: -99 })),
    ages: ages, prime: movable(ages), pop: pop, gdp: entry.gdp, outlook: entry.outlook ?? null, pace: entry.pace ?? entry.outlook ?? 0, first: entry.first ?? null, charged: 0, lead: null as number | null, lasting: 0, behind: null as number | null, gains: 1, wound: 0, lastStart: entry.began ?? -99, lastFall: fallBefore({ lately: lately, year: setup.start.year }), debtYear: -99, fewest: 1, pushed: [], moved: [] as number[], most: pop * entry.gdp, sold: 0, best: [...(setup.rates.growth.best[entry.iso3] ?? []).map(([year, above]) => ({ year: year, income: Math.log(entry.gdp) + above })), { year: setup.start.year, income: Math.log(entry.gdp) }], level: 0, slow: { growth: entry.outlook == null ? stands(setup.rates.growth.slow) : 0, child: 0, births: stands(health.births.slow), life: 0, carbon: stands(health.carbon.slow) }, surprise: 0, change: change, outgrown: 0, past3: lately, decade: decadeOf({ best: setup.rates.growth.best[entry.iso3] ?? [], now: setup.start.year }),
    libdem: entry.libdem, reference: entry.libdem, civil: entry.civil, interstate: entry.interstate, warYear: entry.lastWar ?? -99, calm: entry.civil > 0 ? 0 : Math.max(1, -5 * Math.log(Math.max(1e-6, entry.quiet))), past: entry.past, sinceCoup: -6 * Math.log(Math.max(1e-6, entry.coupLately)),
    shut: entry.shut ?? 0, noEpr: entry.noEpr ?? 0, fertility: entry.fertility, birthPath: entry.fertility, settle: settles, apart: settles - steady, life: entry.life, child: Math.log(Math.max(1.5, entry.child)), infantGap: entry.infant - Math.log(Math.max(1.5, entry.child)), migration: (entry.migration ?? 0) / 1000, women: entry.women, mothers: entry.mothers, dip: entry.dip?.life ?? 0, toll: entry.dip?.child ?? 0, starved: 0, elders: 0, eased: 0, slowly: 0, bore: 0, buried: 0, bred: entry.fertility,
    taken: { desks: 0, hands: 0 }, idle: { desks: 0, hands: 0 }, unpaid: 0, unpaidMore: 0, untaxed: 0, surplus: 0,
    spread: spread, mu: mu, safe: safe, fear: fear, struck: false, surveyed: entry.feelSafe != null && !older, cleanAir: clamp(entry.cleanAir, 0.02, 1), to70Gap: entry.to70 != null ? Math.log(entry.to70 / (1 - entry.to70)) - Math.log(reach70 / (1 - reach70)) : 0,
    heat: setup.goods.temperature[entry.iso3] ?? setup.goods.temperature[entry.borders[0]] ?? 27, co2: Math.max(0.03, entry.co2 ?? 1), clean: clamp(entry.cleanPower ?? 0.3, 0.02, 0.97), energy: entry.energy ?? 6400 * Math.exp(1.35 * (Math.log(entry.gdp) - 9)), plug: setup.start.countries.some(({ electricity }) => electricity) ? (entry.energy ? (entry.electricity ?? 0) / entry.energy : 0) : 1, debt: entry.debt ?? 55,
    fury: furyOf({ sizes: setup.pairs.fallen[String(setup.start.year)][entry.civil === 2 ? 'war' : 'small'].sizes, dead: entry.battle ?? 0 }), home: false, fled: 0, abroad: 0, guests: 0, refuge: 0, came: [0, 0, 0], beyond: [0, 0, 0], closing: Array.from({ length: 20 }, () => 0), natural: 0, arrivals: (entry.migration ?? 0) / 1000,
    recent: [], army: cast?.army ?? null, ruler: null as string | null, blocs: (cast?.blocs ?? []).map((bloc) => ({ ...bloc })),
    fallen: entry.battle ?? 0, slain: 0, hunger: { last: -99, yearly: 0, n: -1 }, mindful: ended ? ended[0] + heeded : -99, again: ended ? returns[ended[1]].times : 1, front: null, lasted: entry.lasted, warYears: entry.warYears, stayed: entry.civil === 1 ? Math.min(entry.lasted, setup.start.year - (entry.lastWar ?? -99)) : 0, fronts: entry.civil > 0 ? Math.max(1, entry.fronts ?? 1) : 0, stock: warheads[entry.iso3] ?? 0, ousted: { n: -1, year: -99 }, held: null, noVote: 0, vote: { year: -99, from: '', to: '', n: -1 }, seized: false, peak: entry.peak, ruin: 0, fell: 0, blow: { n: -1, year: -99 }, fight: -1, slumpYear: -99, coupYear: setup.start.year - Math.round(-6 * Math.log(Math.max(1e-6, entry.coupLately))), protestYear: -99, repressYear: -99, settlementYear: ended?.[1] === 'agreement' ? ended[0] : -99, truceYear: ended?.[1] === 'agreement' || ended?.[1] === 'ceasefire' ? ended[0] : -99, warLoss: 0, trade: 0, killed: 0, shock: 0, lost: 0, threads: new Set<string>(), tamed: new Set<string>(), gone: new Set<string>(),
    yearly: clamp(setup.rates.growth.spread[entry.iso3] ?? 0.04, 0.012, 0.075), old: 0, youth: 0, work: 0, weakest: 0,
  }
  country.ruler = cast?.rules ?? null
  // Seats are not the executive: whoever governs won the last vote for it, and starts level with the largest bloc, with a party or without one.
  const most = Math.max(0, ...country.blocs.map((bloc) => bloc.share))
  if (country.ruler !== null && country.blocs.length > 0) country.blocs = [{ actor: country.ruler, share: most }, ...country.blocs.filter((bloc) => bloc.actor !== country.ruler)]
  country.level = x
  level({ c: country, mortality: setup.people.mortality, rounds: 12 })
  Object.assign(country, recorded({ entry: entry, c: country, mortality: setup.people.mortality }))
  structure(country)
  return country
}

/** For how many years the best income of households is remembered. */
const remembered = 10
/** What was lost in those years before the start: each step down from one best year to the next, in the year after it. */
function decadeOf({ best, now }: { best: readonly (readonly [number, number])[]; now: number }): number[] {
  const changes = new Array<number>(remembered).fill(0), seen = best.filter(([year]) => year >= now - remembered && year < now)
  seen.forEach(([year, above], at) => { changes[year - now + remembered] = (seen[at + 1]?.[1] ?? 0) - above })
  return changes
}

/** Keeps the best years of the last twenty: those whose income no later year has reached. The first is the best. */
function remember({ best, year, income }: { best: { year: number; income: number }[]; year: number; income: number }): void {
  while (best.length > 0 && best[best.length - 1].income <= income) best.pop()
  best.push({ year: year, income: income })
  while (best[0].year <= year - 20) best.shift()
}

/** The shares of the old, the young and those of working age. */
function structure(c: { ages: Float64Array; pop: number; old: number; youth: number; work: number }): void {
  let old = 0, young = 0, working = 0, adults = 0
  for (let at = 0; at <= 100; at++) {
    const here = c.ages[at]
    if (at >= 65) old += here
    if (at >= 15) adults += here
    if (at >= 15 && at < 25) young += here
    if (at >= 15 && at < 65) working += here
  }
  c.old = old / c.pop; c.youth = young / adults; c.work = working / c.pop
}

/** The logarithm of a middling year of small conflict, about 150 battle deaths. As in fit.py. */
const middling = 5
/** The same for a war, about 3,000. */
const middlingWar = 8
function look({ c, countries, year }: { c: Country; countries: Country[]; year: number }): Look {
  const open = c.libdem - 0.4
  return {
    income: Math.log(c.gdp) - 9, rich: Math.max(0, Math.log(c.gdp / 25_000)), size: Math.log(Math.min(1e8, c.pop)) - 16, order: (Math.log(c.gdp) - 9) * c.libdem, growth: clamp((c.past3[0] + c.past3[1] + c.past3[2]) / 3, -0.15, 0.15) * 10, shut: c.shut, open: open, openSquared: open * open,
    quiet: Math.exp(-c.calm / 5), unhealed: Math.exp(-c.calm / 5) * c.past, past: c.past, nearby: Number(c.borders.some((at) => countries[at].civil > 0)), youth: (c.youth - 0.25) * 10, infant: Math.log(Math.max(1.5, Math.exp(c.child + c.infantGap + 3))) - 3,
    coupLately: Math.exp(-c.sinceCoup / 6), noEpr: c.noEpr, fighting: Number(c.civil > 0), warLately: Number(year - c.warYear <= 5), wasWar: Number(year - c.warYear <= 11), toll: c.civil === 1 && c.fallen > 0 ? Math.log(Math.max(25, c.fallen)) - middling : 0, warToll: c.civil === 2 && c.fallen > 0 ? Math.log(Math.max(1000, c.fallen)) - middlingWar : 0, oldFight: Math.log(clamp(c.lasted, 1, 10)), oldWar: Math.log(clamp(c.warYears, 1, 6)), stayed: Math.log(clamp(c.stayed, 1, 15)), several: Math.log(Math.max(1, c.fronts)), further: clamp(c.fronts, 1, 4) - 1, split: Number(c.fronts > 1), work: (Math.min(c.work, 0.72) - 0.6) * 10, era: 0,
  }
}
/** The share at a place between 0 and 1 of a list of eleven chances, for none, a tenth, and so on to all. A list of one holds the share itself. */
function shareAt(chances: number[], place: number): number {
  if (chances.length === 1) return chances[0]
  let left = place
  for (const [tenth, chance] of chances.entries()) {
    if (left < chance) return clamp((tenth - 0.5 + left / chance) / 10, 0, 1)
    left -= chance
  }
  return 1
}
function dot(weights: Record<string, number>, x: Look): number {
  let sum = 0
  for (const name in weights) sum += weights[name] * x[name as keyof Look]
  if (Number.isNaN(sum)) throw new Error(`An input is missing among ${Object.keys(weights).join(', ')}`)
  return sum
}
/** The highest yearly chance of a new conflict in one country (judged). Since 1990 one came in 12 of the 26 country-years to which the fit gives more than half. */
const mostStarts = 0.5
/**
 * What a published source of growth adds to the growth of every country in a year, whether or not the Fund forecast it. It comes in evenly over the ten years after the Fund's forecasts, and goes from the level
 * of the first decades to the later one between 2040 and 2070, so that growth turns no corner.
 */
export const broughtBy = ({ outlook, year }: { outlook: Outlook; year: number }): number => clamp((year - 2031) / 10, 0, 1) * (outlook.later + (outlook.growth - outlook.later) * clamp((2070 - year) / 30, 0, 1))
/** The factor that gives a world total back after some shares were moved. */
function putBack({ values, leans, cap = Infinity, held }: { values: number[]; leans: number[]; /** One for all, or one for each. */ cap?: number | number[]; /** Those that keep what the lean gave them. */ held?: boolean[] }): number {
  const most = (at: number): number => (typeof cap === 'number' ? cap : cap[at])
  const plain = values.reduce((sum, value, at) => sum + Math.min(most(at), value), 0)
  let factor = 1
  for (let step = 0; step < (cap === Infinity ? 1 : 6); step++) {
    let leaned = 0, kept = 0
    values.forEach((value, at) => { if (held?.[at]) kept += value * leans[at]; else leaned += Math.min(most(at), value * leans[at] * factor) })
    if (leaned > 0) factor *= Math.max(0, plain - kept) / leaned
  }
  return factor
}
/** The same where a value takes only a power of the factor: Newton's steps on its logarithm. */
function putBackOn({ values, aim, powers }: { values: number[]; aim: number; powers: number[] }): number {
  let factor = 1
  for (let step = 0; step < 4; step++) {
    let sum = 0, slope = 0
    values.forEach((value, at) => { if (value === 0) return; const now = powers[at] === 1 ? value * factor : value * Math.pow(factor, powers[at]); sum += now; slope += powers[at] * now })
    if (sum === 0) return 1
    factor *= Math.exp(Math.log(aim / sum) * (sum / slope))
  }
  return factor
}
/** How deadly a year of fighting is, as a normal deviate: its place among all such years on record. */
function furyOf({ sizes, dead }: { sizes: number[]; dead: number }): number {
  return inverseNormal(clamp(placeOf({ sizes: sizes, value: dead }), 0.02, 0.995))
}
/** The share of a sorted record that lies below a value. */
function placeOf({ sizes, value }: { sizes: number[]; value: number }): number {
  return sizes.filter((size) => size < value).length / sizes.length
}
/** The value of a line through known points; before the first and after the last it stays level. */
function between({ x, line }: { x: number; line: [number, number][] }): number {
  const next = line.findIndex(([at]) => at >= x)
  if (next <= 0) return next === 0 ? line[0][1] : line[line.length - 1][1]
  const [[x0, y0], [x1, y1]] = [line[next - 1], line[next]]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}
const median = (sorted: number[]): number => sorted[Math.floor(sorted.length / 2)]
/** How much a year can move a country at this level of democracy: settled democracies and settled dictatorships move least. */
function loose(libdem: number): number {
  const level = clamp(libdem, 0.02, 0.95)
  return Math.max(0.12, (level ** 0.8 * (1 - level) ** 1.5) / 0.2216)
}
/**
 * How likely each divide is to be the one that breaks: its share in the country file, how violent it was in 2026, whether a side is armed, and how much hotter or cooler it has become.
 * The record counts a conflict only when an organised armed group fights a state, and 9 of 10 new ones since 2000 came to a country that had known one before. The weights are judged.
 */
const violence = [0.1, 0.2, 0.5, 1, 2, 3]
const likely = (divide: Divide): number => (divide.away || divide.over ? 0 : divide.share * divide.arms * violence[divide.rung] * Math.exp(0.9 * (divide.heat - divide.rung)))
/**
 * How much of the chance of a new conflict stays with a country, by what its file says. Fighting that the record counts elsewhere takes its share of the quarrels with it: in Ukraine that leaves a seventh.
 * Where the file has no such fighting and names no armed group at all, 0.7 of the chance is left (judged): since 1995 the countries that had never fought and stood above 2% a year began 9 conflicts where the fit expected 12.7.
 */
function stakeOf(cast: Cast | null): number {
  if (!cast || cast.divides.length === 0) return 1
  const weight = (divides: CastDivide[]): number => divides.reduce((sum, divide) => sum + divide.share * divide.arms * violence[divide.rung], 0), all = weight(cast.divides)
  if (cast.divides.some((divide) => divide.away)) return all > 0 ? weight(cast.divides.filter((divide) => !divide.away)) / all : 1
  return Object.values(cast.kinds).includes('armed group') ? 1 : 0.7
}
/** For how many years the way a conflict ended moves the chance of the next, as pairs.py counts it. */
const heeded = 10
/** How ready a country's divides are for war on average, each counted as often as it is the one that breaks. */
function readiness(divides: Divide[]): number {
  const all = divides.reduce((sum, divide) => sum + likely(divide), 0)
  return all > 0 ? divides.reduce((sum, divide) => sum + likely(divide) * ready(divide), 0) / all : 1
}
/** How ready a divide is for war: one that only ever reached parliament rarely becomes one at once. Judged, from the rung in the country file. */
function ready(divide: Divide | undefined): number {
  return divide === undefined ? 1 : [0.15, 0.2, 0.45, 1, 1.5, 1.8][divide.rung]
}
type End = 'agreement' | 'ceasefire' | 'government victory' | 'rebel victory' | 'self-rule' | 'low activity'
/** How armed conflicts inside countries end, by the shares of UCDP's record: the rebels win with the chance `wins`, and the other endings share the rest. */
function endOf({ u, wins, shares: others }: { u: number; wins: number; shares: Partial<Record<End, number>> }): End {
  const rest = Object.values(others).reduce((sum, share) => sum + share, 0)
  const shares: [End, number][] = [['rebel victory', wins], ...(Object.entries(others) as [End, number][]).map(([how, share]): [End, number] => [how, ((1 - wins) * share) / rest])]
  let left = u * shares.reduce((sum, [, share]) => sum + share, 0)
  for (const [end, share] of shares) if ((left -= share) < 0) return end
  return 'low activity'
}
/**
 * Battle deaths of a war between states: half stay under 7,000, the rest follow a long tail, as Clauset (2018) found. The eleven wars since 1823 with a great power on
 * each side were far worse: half passed 150,000. The logarithms of their sizes have a mean of 11.9 and a spread of 2.75 (Correlates of War). The tail of the 87 others falls off as the power 0.65.
 */
function warSize({ u, v, most, great: both }: { u: number; v: number; most: number; great: boolean }): number {
  if (both) return clamp(Math.exp(11.9 + 2.75 * inverseNormal(clamp(u, 0.001, 0.999))), 1000, most)
  return Math.min(most, v < 0.5 ? 1000 * 7.061 ** u : 7061 * Math.pow(u, -1 / 0.65))
}
function pathOf({ judged, u }: { judged: Judgement; u: number }): keyof Judgement['paths'] {
  let left = u
  for (const name of ['stall', 'steady', 'fast', 'explosive'] as const) {
    left -= judged.paths[name]
    if (left < 0) return name
  }
  return 'steady'
}

/** Four shares of a country's people above fixed floors. */
/** The chance of reaching 70 that goes with a life expectancy, in log-odds. The curve is fitted on lives longer than about 50 years and would rise again below them: there it stays at its lowest. */
function reaching({ life, people }: { life: number; people: Setup['people'] }): number {
  const [q, l, k] = people.to70, x = Math.max((life - 70) / 10, q > 0 ? -l / (2 * q) : -Infinity)
  return q * x * x + l * x + k
}
function living({ c, warming, warmingAtStart, chill, people }: { c: Country; warming: number; warmingAtStart: number; chill: number; people: Setup['people'] }): { health: number; safety: number; comfort: number; surroundings: number } {
  const health = logistic(reaching({ life: c.life - c.dip, people: people }) + c.to70Gap)
  const comfort = 1 - bell((Math.log(20) - c.mu) / c.spread)
  const safety = clamp(c.safe * c.fear, 0, 1)
  // The share of people living where the year averages above 29 degrees, the edge of where people have ever lived in numbers. The shift and the spread are set so that
  // the world of today's people has about 5% there at 1.5 degrees of warming and 20% at 2.7 (Lenton and others 2023); the people of 2100 give 6% and 15%. Only averages of whole countries are known, so the hot plains of India are missed.
  const hot = 1 - bell(29 - (c.heat + 0.84 + 1.05 * (warming - chill - warmingAtStart)))
  // Under the smoke of a nuclear war it freezes in summer and the fields bear little: each degree of cold takes a sixth of the people who had good surroundings. Judged.
  const surroundings = clamp(c.cleanAir * (1 - hot) * Math.exp(-chill / 6), 0, 1)
  c.weakest = Math.min(health, comfort, safety, surroundings)
  return { health: health, safety: safety, comfort: comfort, surroundings: surroundings }
}

/**
 * The ages of people who move: the schedule of Rogers and Castro (1981) with the numbers the United Nations uses for its projections (Technical Paper 2023, Raymer and others, table 1, "Western Standard").
 * `peak` moves it: 20.04 for people who arrive where more come than go, 22.04 for those who leave the same country.
 */
function movers(peak: number): Float64Array {
  const shares = Float64Array.from({ length: 101 }, (_, x) => 0.0215 * Math.exp(-0.105 * x) + 0.0694 * Math.exp(-0.112 * (x - peak) - Math.exp(-0.391 * (x - peak))) + 0.0028 * Number(x <= 85))
  const all = shares.reduce((sum, share) => sum + share, 0)
  return shares.map((share) => share / all)
}
const moving = movers(21.04), arriving = movers(20.04), going = movers(22.04)
/** The most of an age that leaves for good in a year of peace: 40% in ten years. Of those aged 15 to 24, no country at peace has lost more than 43% in ten years since 1950, deaths included, and one in a hundred over 29%. */
const mostLeave = 0.05
/** The mean income of the richest fifth of the world's people, all people of a country counted at its average. */
function leadersOf(countries: readonly Country[]): number {
  let left = 0.2 * countries.reduce((sum, c) => sum + c.pop, 0), people = 0, output = 0
  for (const c of [...countries].sort((a, b) => b.gdp - a.gdp)) { const part = Math.min(c.pop, left); left -= part; people += part; output += part * c.gdp; if (left <= 0) break }
  return output / people
}
/** Workers come to these six for some years and go home: most of their adults were born abroad. */
const gulf = new Set(['ARE', 'BHR', 'KWT', 'OMN', 'QAT', 'SAU'])

/** The share of a people aged 15 to 39, the ages at which people leave. */
function movable(ages: Float64Array): number {
  return ages.slice(15, 40).reduce((sum, value) => sum + value, 0) / ages.reduce((sum, value) => sum + value, 0)
}
/** How much of the usual leaving is left: people leave at rates by age, so fewer go as fewer are young. */
const staying = (c: Country): number => (c.migration < 0 ? Math.min(1, movable(c.ages) / c.prime) : 1)

/** The arrivals a year, on average, of a country whose net moves lie around `usual` by `strays`: a bell curve without its part below zero. */
const arrivalsAt = ({ usual, strays }: { usual: number; strays: number }): number => usual * bell(usual / strays) + strays * 0.3989 * Math.exp(-((usual / strays) ** 2) / 2)

/** People who move: slow migration, which returns to the pace that goes with a country's income and size, and flight from war, mostly to the countries next door. */
function move({ countries, workers, draws, year, rule, frontier, widen, foreseen, perDeath, nextDoor }: { countries: Country[]; workers: { host: Country; home: number; origins: { place: Country; share: number }[] }[]; draws: Draws; year: number; rule: Rates['moves']; frontier: number; widen: number; foreseen: (c: Country) => boolean; perDeath: number; nextDoor: number }): void {
  /** People who flee a country, come from next door, go back there, and arrive home. */
  const flee = new Float64Array(countries.length), come = new Float64Array(countries.length), back = new Float64Array(countries.length), home = new Float64Array(countries.length)
  /** Spreads people over the countries next door, by the square root of the people there: a small one takes in fewer, and none more than 6% of its own in a year. */
  const nearby = (c: Country, people: number, into: Float64Array): void => {
    const room = c.borders.reduce((sum, at) => sum + Math.sqrt(countries[at].pop), 0)
    if (room === 0) return
    for (const at of c.borders) {
      into[at] += Math.min((people * nextDoor * Math.sqrt(countries[at].pop)) / room, Math.max(0, 0.06 * countries[at].pop - into[at]))
    }
  }
  const carry = Math.pow(rule.carry, 0.1)
  /** Where people come from: a country at war, one with less than 46% of the income of the 13th richest ($30,000 a person in 2019), or a richer one. And how many leave each. */
  const groupOf = (c: Country): number => groups.indexOf(c.civil === 2 ? 'war' : c.gdp / frontier < 0.46 ? 'poor' : 'rich'), out = [0, 0, 0], paces = new Float64Array(countries.length)
  let arrive = 0, leave = 0
  const leaders = leadersOf(countries)
  for (const c of countries) {
    const scale = clamp((c.pop / 1e7) ** -0.1, 0.35, 1.6)
    const usual = scale * (rule.base + rule.gap * Math.max(-0.9, Math.log(c.gdp / leaders)))
    const strays = widen * scale * rule.spread * (rule.own[c.iso3] ?? 1)
    c.migration = clamp(usual + carry * (c.migration - usual) + strays * Math.sqrt(1 - carry * carry) * draws.normal('migration', c.at, year), -0.03, 0.05)
    paces[c.at] = arrivalsAt({ usual: usual, strays: strays })
    const flow = c.migration * c.pop * staying(c)
    if (flow > 0) arrive += flow
    else { leave -= flow; out[groupOf(c)] -= flow }
    // One refugee in twenty goes home in a year of peace: 1 to 2 million of 20 to 40 million a year since 2000 (UNHCR).
    home[c.at] = c.civil === 0 && c.interstate < 2 ? 0.05 * c.abroad : 0
    c.abroad = (c.abroad - home[c.at]) * 0.98
    if (home[c.at] > 0) nearby(c, home[c.at], back)
    if (c.civil === 2 || c.fled > 0) {
      // People who cross a border for each battle death, and the share who stop next door (UNHCR and UCDP).
      flee[c.at] = Math.min(c.pop * 0.06, ((c.civil === 2 ? c.fallen : 0) + c.fled) * perDeath * Math.exp(0.7 * draws.normal('flight', c.at, year)))
      c.abroad += flee[c.at]
      nearby(c, flee[c.at], come)
    }
  }
  // No more go home from a country than it took in.
  for (const c of countries) back[c.at] = Math.min(back[c.at], c.guests)
  // As many arrive as leave: those who fled further than next door are among the others who arrive, and both sides give way by the same factor.
  const far = countries.reduce((sum, { at }) => sum + flee[at] + back[at] - come[at] - home[at], 0)
  const fit = clamp(arrive > 0 ? (far + Math.sqrt(far * far + 4 * arrive * leave)) / (2 * arrive) : 1, 0.25, 10)
  /** The groups among those who arrive by the pool: all who leave, with those who fled further than next door. */
  const pool = out.map((people, k) => Math.max(0, people / fit + (k === 0 ? far : 0))), pooled = Math.max(1, pool.reduce((sum, people) => sum + people, 0))
  /** Everyone who leaves a country this year, by age. Those who arrive have the same ages, so nobody appears or vanishes on the way. */
  const moved = new Float64Array(101), into = new Float64Array(countries.length)
  for (const c of countries) {
    const flow = clamp(c.migration * (c.migration > 0 ? fit : 1 / fit), -0.06, 0.06) * c.pop * staying(c)
    c.guests = 0.98 * c.guests + come[c.at] - back[c.at]
    c.refuge = 0.8 * c.refuge + (100 * come[c.at]) / c.pop
    into[c.at] = come[c.at] + home[c.at] + Math.max(0, flow)
    // The growth rule was fitted on years in which people moved, so it holds the arrivals that go with a country's income and size. To 2031 the Fund's forecast holds those it expects. Workers in the Gulf come for a job and go home, and count for nothing here.
    const usual = foreseen(c) ? Math.max(0, flow) : fit * paces[c.at] * c.pop
    const groupsOf = (people: number): number[] => pool.map((size, k) => (gulf.has(c.iso3) ? 0 : ((people * size) / pooled + (k === 0 ? come[c.at] - back[c.at] : 0)) / c.pop))
    c.came = groupsOf(Math.max(0, flow))
    c.beyond = groupsOf(Math.max(0, flow) - usual)
    // Those who flee and those who return have the ages of the country they leave.
    const share = (flee[c.at] + back[c.at]) / c.pop
    for (let at = 0; at <= 100; at++) {
      const here = c.ages[at] * (1 - share), goes = Math.min(mostLeave * here, Math.max(0, -flow) * moving[at])
      moved[at] += c.ages[at] - here + goes
      c.ages[at] = here - goes
    }
  }
  const arrivals = into.reduce((sum, value) => sum + value, 0)
  for (const c of countries) for (let at = 0; at <= 100; at++) c.ages[at] += (moved[at] * into[c.at]) / arrivals
  // Where more arrive than leave, many also come and go: 1.6% of the people each way, those who arrive two years younger. They come from the countries that more people leave, by their size.
  const hosts = countries.filter((c) => c.migration > 0 && !gulf.has(c.iso3)), sending = countries.filter((c) => c.migration <= 0 && !gulf.has(c.iso3))
  const people = (list: Country[]): number => list.reduce((sum, c) => sum + c.pop, 0)
  const turn = Math.min(0.016 * people(hosts), 0.016 * people(sending)), [ours, theirs] = [people(hosts), people(sending)]
  if (turn > 0) for (let at = 0; at < 80; at++) {
    const net = turn * (arriving[at] - going[at]), [losing, all, gaining, whole] = net > 0 ? [sending, theirs, hosts, ours] : [hosts, ours, sending, theirs]
    let gone = 0
    for (const c of losing) { const goes = Math.min(mostLeave * c.ages[at], (Math.abs(net) * c.pop) / all); c.ages[at] -= goes; gone += goes }
    for (const c of gaining) c.ages[at] += (gone * c.pop) / whole
  }
  // In the Gulf, workers go home between 35 and 69 and as many come from 20 to 34, to and from the countries they are counted from.
  for (const { host, home, origins } of workers) {
    let gone = 0
    for (let at = 35; at < 70; at++) {
      const goes = home * host.ages[at]
      gone += goes
      host.ages[at] -= goes
      for (const { place, share } of origins) place.ages[at] += goes * share
    }
    for (let at = 20; at < 35; at++) for (const { place, share } of origins) {
      const comes = Math.min((gone * share) / 15, 0.5 * place.ages[at])
      place.ages[at] -= comes
      host.ages[at] += comes
    }
  }
}

/** Child deaths per 1,000 births in the country that will have fewest in 2100, by the United Nations' medium projection. */
const lowest = 0.14
/** What a country gains in a year when it stands `left` behind the healthiest line, which moves by `rise`: within `near` of it, only part of what it would gain on it. */
function nearingLine({ gain, rise, left, near }: { gain: number; rise: number; left: number; near: number }): number {
  return left < 0 ? Math.min(gain, rise + 0.2 * left) : gain > rise ? rise + (gain - rise) * (left < near ? left / near : 1) : gain
}
/** The healthiest line goes on rising where people have $8,000 or more. Under $3,000 its rise halves every twenty years after the start. */
const rises = { none: 3000, full: 8000, half: 20 }
/**
 * The longest lives and the logarithm of the fewest child deaths that go with an income in a year: the line that 99 country-years in 100 stayed behind from 1960 up to the start, by income and by decade (scripts/century/income_health.py).
 * Drawn on the years to 2025 it stands at 73 years and 18 deaths for $2,000 a person in 2023, and at 86 years and 1.5 deaths for $60,000.
 */
export function healthiest({ gdp, year, edges }: { gdp: number; year: number; edges: Edges }): { life: number; child: number; rising: number } {
  const income = Math.log(gdp) - 9, ahead = Math.max(0, year - edges.until), rising = clamp(Math.log(gdp / rises.none) / Math.log(rises.full / rises.none), 0, 1)
  const fading = (rises.half / Math.LN2) * (1 - 0.5 ** (ahead / rises.half)), decades = (Math.min(year, edges.until) + rising * ahead + (1 - rising) * fading - 2000) / 10
  const at = ([base, level, time, both, bend]: readonly number[]): number => base + level * income + (time + both * income) * decades + bend * Math.min(0, Math.log(gdp / rises.none))
  return { life: at(edges.life), child: at(edges.child), rising: rising }
}
/**
 * Years of life expectancy that a year's sudden deaths take away. Those of COVID-19 in 2020 and 2021 add to the average risk of dying a third of the share of people killed:
 * 5 and 10 million more deaths than usual took 0.9 and 2.2 years (United Nations, 2024 revision). The next year they are back. The dead of battle add 0.78 of their share, fitted on the wars since 1989.
 */
const dipOf = (c: { killed: number; fallen: number; pop: number; life: number }): number => c.life - 1 / (1 / c.life + (0.32 * clamp(c.killed - c.fallen, 0, c.pop) + 0.78 * c.fallen) / c.pop)

/** The yearly rate of death under five that a child mortality stands for. */
const early = (child: number): number => -Math.log(1 - Math.min(0.5, Math.exp(child) / 1000)) / 5
/** Finds the level of the table by age at which its deaths, with the country's own under five, add up to its life expectancy. */
function level({ c, mortality, rounds }: { c: Pick<Country, 'life' | 'child' | 'level'>; mortality: Setup['people']['mortality']; rounds: number }): void {
  for (let round = 0; round < rounds; round++) {
    let alive = 1, years = 0
    for (let group = 0; group <= 20; group++) {
      const [q, l, k] = mortality[group]
      const rate = group === 0 ? early(c.child) : Math.exp(q * c.level * c.level + l * c.level + k)
      const left = group === 20 ? 0 : alive * Math.exp(-5 * rate)
      // Most who die under five die in the first months.
      years += group === 0 ? 5 * left + 1.2 * (alive - left) : (alive - left) / rate
      alive = left
    }
    c.level = clamp(c.level + (c.life - years) / 9, -4.5, 5)
  }
}
/** One year of births, deaths and birthdays. The share of women starts where it stands and nears the world's, 49 in 100, except where men keep coming to work. */
type Aged = Pick<Country, 'iso3' | 'women' | 'mothers' | 'fertility' | 'life' | 'child' | 'level' | 'killed' | 'starved' | 'elders' | 'eased' | 'slowly' | 'fallen' | 'slain' | 'toll' | 'bore' | 'buried' | 'bred' | 'pop' | 'ages' | 'arrivals' | 'natural' | 'old' | 'youth' | 'work'>
/** The children born in a year to the women of each age, by the country's births per woman and the ages of its mothers. `older`: the part of a year by which the women have aged when they give birth. */
function bornTo({ c, older }: { c: Pick<Aged, 'ages' | 'women' | 'fertility' | 'mothers'>; older: number }): number {
  let births = 0
  for (let first = 10; first < 55; first += 5) {
    let women = 0
    for (let at = first; at < first + 5; at++) women += (1 - older) * c.ages[at] + older * c.ages[at - 1]
    births += (women * c.women * c.fertility * c.mothers[first / 5 - 2]) / 5
  }
  return births
}
/** The yearly risk of dying in each age group. Under five, the country's own child deaths decide; the table by age only knows them through life expectancy. */
const ratesOf = ({ c, mortality }: { c: Pick<Aged, 'child' | 'level'>; mortality: Setup['people']['mortality'] }): number[] =>
  mortality.map(([q, l, k], group) => Math.min(1.2, group === 0 ? early(c.child) : Math.exp(q * c.level * c.level + l * c.level + k)))
/** The births and deaths that the United Nations count in the start year over those the engine's tables give the same people, as logarithms. In a year of disaster or war the deaths are not the usual ones and stay as they are. */
function recorded({ entry, c, mortality }: { entry: StartCountry; c: Aged; mortality: Setup['people']['mortality'] }): { bore: number; buried: number } {
  const births = bornTo({ c: c, older: 0 }), rates = ratesOf({ c: c, mortality: mortality })
  // The deaths of a calendar year are the people of its middle times their risks. Those under five follow from the country's own child deaths.
  let small = 0, others = 0
  for (let at = 0; at <= 100; at++) { if (at < 5) small += c.ages[at] * rates[0]; else others += c.ages[at] * rates[Math.min(20, Math.floor(at / 5))] }
  const calm = entry.dip === undefined && entry.civil < 2 && entry.interstate < 2
  return { bore: clamp(Math.log((entry.born * c.pop) / 1000 / births), -0.1, 0.1), buried: calm ? clamp(Math.log(Math.max(1, (entry.died * c.pop) / 1000 - small) / others), -0.25, 0.25) : 0 }
}
/** How much likelier hunger is to kill a child under five than anyone else: 133,000 of the 258,000 dead in Somalia from 2010 to 2012, where one in five was that young. */
const tender = 4.4
function age({ c, people }: { c: Aged; people: Setup['people'] }): number {
  if (!gulf.has(c.iso3)) c.women += (0.488 - c.women) / 40
  level({ c: c, mortality: people.mortality, rounds: 2 })
  const x = c.level
  // People have moved already: what the year adds now is births less deaths.
  const here = c.ages.reduce((sum, value) => sum + value, 0)
  c.arrivals = here / c.pop - 1
  // A year runs from July to July. On average its children are born half-way: their mothers are half a year older, and births per woman stand between those of the two calendar years.
  const births = bornTo({ c: { ...c, fertility: Math.sqrt(c.bred * c.fertility) }, older: 0.5 }) * Math.exp(c.bore)
  c.bred = c.fertility
  const usual = ratesOf({ c: c, mortality: people.mortality }).map((rate, group) => (group === 0 ? rate : rate * Math.exp(c.buried)))
  // What the start year recorded beside these tables fades: on record a third of it is left ten years later.
  c.bore *= 0.896; c.buried *= 0.896
  // The year's sudden deaths. Hunger kills the smallest first. An epidemic like COVID-19 leaves them and adds to the usual risk of the rest. All other dead come from every age alike.
  let small = 0, expected = 0
  for (let at = 0; at <= 100; at++) { if (at < 5) small += c.ages[at]; else expected += c.ages[at] * (1 - Math.exp(-usual[Math.min(20, Math.floor(at / 5))])) }
  const hunger = c.starved / (here + (tender - 1) * small), alike = Math.max(0, c.killed - c.starved - c.elders) / c.pop
  const rates = usual.map((rate, group) => (group === 0 ? rate : rate * Math.max(0.2, 1 + (c.elders - c.eased) / expected)))
  const struck = (group: number): number => Math.min(0.99, alike + hunger * (group === 0 ? tender : 1))
  // The child deaths shown are those of a life lived at the risks of this year. The dead of battle are few children.
  const lost = Math.min(0.99, Math.max(0, c.killed - c.starved - c.elders - c.fallen - c.slain) / c.pop + tender * hunger), under = Math.exp(c.child) / 1000
  c.toll = Math.log((1 - (1 - under) * (1 - lost) ** 5) / under)
  // They spare neither those who would have given birth nor the newborn. Births fall all through the year: on average the newborn have lived half of it at its end.
  let carried = births * (1 - struck(1)) * (1 - (tender * hunger) / 2) * Math.exp(-0.5 * rates[0])
  for (let group = 0; group <= 20; group++) {
    const spared = 1 - struck(group)
    // Who is 34 on the first of January turns 35 in the year, and lives half of it at the rate of each age.
    const alive = Math.exp(-rates[group]) * spared, turning = Math.exp(-(rates[group] + rates[Math.min(20, group + 1)]) / 2) * spared
    const last = group === 20 ? 100 : group * 5 + 4
    for (let at = group * 5; at <= last; at++) {
      const here = c.ages[at] * (at === last ? turning : alive)
      c.ages[at] = carried
      carried = here
    }
  }
  c.ages[100] += carried
  let pop = 0
  for (let at = 0; at <= 100; at++) pop += c.ages[at]
  c.pop = Math.max(100, pop)
  c.natural = c.pop / here - 1
  structure(c)
  return births
}

/** How the century ended. The bounds are judged; the numbers they are held against are the model's. */
function endingOf({ world }: { world: World[] }): string {
  const first = world[0], last = world[world.length - 1]
  if (last.pop < first.pop * 0.5) return 'ruin'
  if (last.gdp / last.pop < (0.75 * first.gdp) / first.pop) return 'collapse'
  if (last.living < first.living) return 'decline'
  if (last.behind > 0.2) return 'uneven'
  return last.living > 0.65 ? 'abundance' : 'better'
}
