import type { LostIncome, LostWork } from './agi.ts'
import type { Jobs } from './jobs.ts'
import type { Rights } from './score.ts'
import type { Condition, Measure, Move, Rules } from './dossier.ts'
import type { Answers, Power } from './energy.ts'
import type { Hosts } from './hosts.ts'
import type { Hazard, Scheduled, Technology } from './world-files.ts'

/** Everything a century starts from. All of it is data: the same file is read by Node and by the browser. */

export type StartCountry = {
  iso3: string; name: string; region: string; ages: number[]; borders: string[]; nuclear: boolean
  civil: number; interstate: number; /** The last year in which fighting inside it killed 1,000 or more, up to the start. */ lastWar: number | null
  /** Years of fighting inside the country up to the start without a year of peace, and years of it at war without a break. */
  lasted: number; warYears: number
  /** Conflicts under way inside it in the year of the start (UCDP). */
  fronts?: number
  /** The worst level this fighting has reached: 2 once it was a war. */
  peak: number
  /** Battle deaths inside the country in the year of the start (UCDP, from 1989 on). */
  battle?: number
  /** Growth of output per person in each of the last three years, and the year of the last new conflict where it is one of them. */
  lately?: [number, number, number]; began?: number
  gdp: number; libdem: number; quiet: number; past: number; coupLately: number; shut: number; noEpr: number; change: number | null
  /** Lives and child deaths are those that last: where a disaster of the last three years took years of life at once, `dip` holds what was still missing in the year of the start, in years and as a logarithm. */
  fertility: number; child: number; infant: number; life: number; dip?: { life: number; child: number }; migration: number | null
  /** Mean growth of output per person a year from 2026 to 2031 by the International Monetary Fund's forecast. Only from 2025. */
  outlook?: number | null
  /** Its growth in 2026 alone, the year that was ending when the start was written: the Fund's estimate, or the one of known-2026.json. */
  first?: number | null
  /** Its growth in the middle year of that forecast. */
  pace?: number | null
  /** The share of women among people of 15 to 49, and how births fall on mothers of 10 to 14, 15 to 19 and so on up to 50 to 54. */
  women: number; mothers: number[]
  /** Births and deaths of the start year for every 1,000 people. */
  born: number; died: number
  gini: number | null; pm25: number | null; homicide: number | null; water: number | null; power: number | null; debt: number | null
  under10: number | null; under20: number | null; under30: number | null
  /** The middle income in dollars a day: half the people live on more. Null in 1980, before the first surveys. */
  median: number | null
  co2: number | null; energy: number | null; electricity: number | null; cleanPower: number | null; sunWind: number | null
  to70?: number | null; feelSafe?: number | null
  /** The share of people who breathe less than 35 micrograms of fine particles, told from the average of their country. */
  cleanAir: number
  /** The year it became a state, when that came after this start. */
  since?: number
}
/** Something no one measured for these places at that start: what it is, how the value was come by, and where. */
export type Filled = { what: string; how: string; places: string[] }
/** A start before 2025 brings its own deaths and births by age and its own temperatures, measured up to that year. */
export type Start = { year: number; people?: People; temperature?: Record<string, number>; countries: StartCountry[]; filled: Filled[] }
/** `again` holds the same rule fitted on countries drawn again with replacement: the constant first, then the weights in their order. A century uses one of them. */
type Rate = { base: number; weights: Record<string, number>; again?: number[][]
  /** How well each share fits the record, from none to all in tenths, of the difference between rich and poor countries that also comes to a country as it develops. */
  shares?: number[]
  /** What each country's own past adds to its log-odds: what it did against what the rule expected of it. Coups only. */
  own?: Record<string, number> }
/** What a yearly rule misses about a country for ten years running: its size, how much carries on, and where each country stands. `area` is the part that all countries of one area share. */
/** `shared`: how far the pace of all countries together strays from one decade to the next (health and carbon only). */
export type Slow = { carry: number; spread: number; area: { spread: number; carry: number }; world: { spread: number; carry: number }; shared?: number; trend: Record<string, number> }
/** The simple rule that came closest on the years before a start: every country's yearly change as one line on its level (`line` as replay.ts draws it, `base` and `slope` as the engine steps it), its share in the engine's own change, and the typical misses of the four rules there. */
export type Simple = { rule: 'still' | 'trend' | 'pace' | 'peers'; line: [number, number]; base: number; slope: number; weight: number; miss: Record<'still' | 'trend' | 'pace' | 'peers', number>; spans: Record<string, Record<'still' | 'trend' | 'pace' | 'peers' | 'spans', number>> }
type Rule<Name extends string> = Record<Name | 'base' | 'yearly', number> & { slow: Slow }
export type Rates = {
  rates: Record<'onset' | 'onsetWar' | 'rise' | 'fade' | 'cool' | 'stop' | 'joins' | 'leaves' | 'coup' | 'coupWins', Rate>
  democracy: { base: number; level: number; income: number; still: number; tails: number; scale: number; stir: { slump: number; coup: number }; /** What all countries share from year to year, and under it a slow part: how far averages of ten years lie apart beyond that, and how much of it ten years keep. */ wave: { spread: number; carry: number; slow: { spread: number; carry: number } }; afterCoup: number }
  growth: {
    /** `mean` lies halfway between the middle country's growth of the last thirty years (`recent`) and since 1870 (`usual`). */
    world: { mean: number; recent: number; usual: number; spread: number; carry: number }
    base: number; gap: number; above: number; conflict: number; war: number; open: number; work: number; lives: number; momentum: number
    /** The pull toward the frontier (`gap`) as the last thirty years before the start had it: a century lies somewhere between the two. */
    gapLately: number
    /** How far countries grew apart over 25 and 45 years, in the middle window that ends by the start: the spread of the change of log income, and the share that ended poorer. */
    apart: Record<string, { spread: number; poorer: number; windows: number }>
    /** Growth a year for each step of e under the best income of the last twenty years, and those best years at the start: the year, and how far above the income of the start. */
    regain: number; best: Record<string, [number, number][]>
    slow: Slow; tails: number; scale: number; spread: Record<string, number>
  }
  /** Famines of 100,000 deaths or more: the yearly chance that one begins, the logarithm of the dead, and the years each lasted. */
  famine: { base: number; weights: Record<'income' | 'war' | 'open' | 'people', number>; size: number; spread: number; years: number[] }
  /** The area of each region: neighbouring regions share part of their slow luck. */
  areas: Record<string, string>
  /** Net moves per person: the pace that size and income beside the richest fifth of the world's people go with, and what is left after ten years of a country's own distance from it. */
  moves: { base: number; gap: number; carry: number; spread: number
    /** How far each country strays from that pace against the average country, by its record so far, and how much of such a difference a later decade has kept. */
    own: Record<string, number>; lasts: number }
  /** The share of the way to clean air a country goes in a year. */
  air: { base: number; income: number }
  /** `base` is the pace of child deaths over the last twenty years before the start, `baseLately` that of the last ten, `strays` how far a rule halfway between the two has missed the years that followed. */
  simple: Record<'life' | 'births' | 'child' | 'carbon' | 'democracy', Simple>
  health: { child: Rule<'war'> & { baseLately: number; strays: number }; births: Rule<'level' | 'income' | 'child'> & { settle: { middle: number; century: number; country: number } }; life: Rule<'below' | 'war' | 'after' | 'fade'>; carbon: Rule<'level' | 'growth'>
    /** Child deaths that go with a life expectancy (a logarithm, with `x = (life - 70) / 10`), the band that held 99 country-years in 100, and how the ten-year changes of the two go together. */
    tie: { base: number; level: number; squared: number; low: number; high: number; together: number } }
}
/** What the years before a start said of energy and power (energy_income.py), and of the healthiest countries at each income and the slowing of child deaths (income_health.py). */
export type Energy = { income: Answers; power: Power }
/** `life` and `child`: the level of the line at $8,100 in 2000, its slope, its rise in ten years, the rise by income, and its bend under $3,000. `follow`: how the yearly change of child deaths follows a country's growth beyond that of others. `until`: the start. */
export type Edges = { life: readonly number[]; child: readonly number[]; slowing: number; follow: number; /** The yearly change of the logarithm of child deaths in the middle country over the 20 years before the start. */ typical: number; until: number }
export type PairRates = {
  /** How much more often than the others each of the five powers has fought far from home, drawn toward one as far as so few cases ask for: by `drawn` fights that nobody fought. */
  sent: Record<string, number>; drawn: number
  /** How much less often France and the United Kingdom fight far from home against a state they never ruled than against one they did (empires.json), and their fights of both kinds. */
  strangers: { less: number; ruled: number; never: number }
  /** The share of the states fought far from home by one of the five that had no reason to show that the start knows of. */
  quiet: number
  /** The years of war against a state twenty times as strong, how many were the last, and the chance that such a year is. */
  giant: { years: number; last: number; over: number }
  /** The years after which a fight behind two states counts for 1/e of itself. */
  decay: number
  /** The highest count of fights behind two states that still raises the chance of another, and what a pair has of its own where the record demands it. */
  ceiling: number; own: Record<string, number>
  /** How far apart the logarithms of the dead of two sides lie, and what is added for a side that fights far from home. */
  borne: { spread: number; far: number; slope: number; wars: number; distant: number }
  base: number; weights: { border: number; record: number; democracy: number; unrest: number; across: number; allied: number }; warAtOnce: number; rise: number; fade: [number, number]; cool: number; stop: number; over: [number, number] }
/** Battle deaths of a year of fighting inside a country: the record in a hundred steps from its smallest to its largest, how much of the spread between years is a country's own and lasts, how far the rest goes from one year to the next, and where the years of each country lie, with how unsure that is. */
export type Fallen = Record<'war' | 'small', { sizes: number[]; carry: number; lasting: number; own: Record<string, [number, number]> }>
/** `near` lists the pairs within 240 km of each other, `land` those with a land border, `claims` those without one that quarrel over islands, waters or land, with the first year and the last, `ruled` those of France or the United Kingdom with a state that it held since 1900, `gone` the borders that have ceased to be since 1950, with their last year. `past` is what each pair has behind it: its fights, each worth less the longer ago it began. */
export type Pairs = { sets: Record<string, PairRates>; past: Record<string, Record<string, number>>; fighting: Record<string, Record<string, number>>; since: Record<string, Record<string, number>>; near: string[]; land: string[]; gone: [string, number][]; claims: [string, number, number | null][];
  /** When two armies began to fight each other since 1949, at an ally's side too, and the same for any two great powers and for Russia with any member NATO had; its members of today; the new fights since 2001 as UCDP files them. Only the guide and the counts read these. */
  met?: { pairs: [number, string][]; groups: Record<'greats' | 'nato', number[]>; nato: string[] }; filed?: number; ruled: string[]; pacts: Record<string, string[]>; toll: Record<string, Record<string, number>>
  /** The dead of each war under way at a start, since it began. */
  spent: Record<string, Record<string, number>>; fallen: Record<string, Fallen>; ends: Record<string, Ends>; takeovers: Takeovers
  /** How often a new conflict followed a year of peace, since 1990 and since 2010, by how long the peace had lasted (`calmBand`): the starts and the years. Only the guide reads it. */
  broken: Record<string, [number, number][]>
  /** For each year the states with a conflict inside, and all states. */
  shares: [number, number, number][] }
/** The years in which rebels took power in a country, up to the last year of the record. Only a replay reads them. */
export type Takeovers = { last: number; won: [number, string][] }
/** How fighting inside a country ends: the chance that the rebels win (log-odds), and the shares of the other endings, by what is fought for and whether the fight ever was a war. */
export type Ends = {
  /** The share of the endings on record that were of a fight for a region. What a fight is for is drawn from it where no country file says so. */
  region: number
  /** The richest country that rebels had taken by the start, by its income the year before the fighting began. */
  richest: { iso3: string; year: number; gdp: number }
  /** Fights for the whole country among more than 50 million people that ended before the start: how many, which of them the rebels won, and how many the fit expects. Only the guide reads it. */
  large: { endings: number; won: string[]; expected: number }
  /** How many fights on record had rebels much weaker than the army, weaker, its equal and stronger. */
  met: [number, number, number, number]
  /** How many of these the rebels won. */
  metWon: [number, number, number, number]
  rebels: { base: number; state: number; war: number; income: number; strength: number }; shares: Record<'region' | 'state', Record<'small' | 'war', Record<'agreement' | 'ceasefire' | 'government victory' | 'low activity', number>>>
  /** How much likelier a new conflict is in the ten years after each ending than the fitted chance says: how many countries at peace again there were, how many saw another, how many the fit expected. */
  returns: Record<'agreement' | 'ceasefire' | 'government victory' | 'rebel victory' | 'low activity', { ended: number; back: number; expected: number; times: number }>
  /** How the last conflict ended, and in which year, in countries at peace again for less than ten years at the start. */
  last: Record<string, [number, keyof Ends['returns']]>
  /** Fights between states: the share that ended with a winner, by whether the last year was a war (the last 35 years before the start, drawn toward the whole record), and what each log point of output times income per person adds to a side's log-odds of being the winner. */
  between: { war: number; clash: number; power: number; warEnded: number; warWon: number; warLatelyEnded: number; warLatelyWon: number; clashEnded: number; clashWon: number; clashLatelyEnded: number; clashLatelyWon: number; weighed: number; larger: number } }
export type People = { mortality: [number, number, number][]; to70: [number, number, number]; births: Record<string, number> }
export type Goods = { year: number; goods: { id: string; name: string; world: number; sellers: [string, number][]; buyers: Record<string, [string, number][]>; net: Record<string, number> }[]; temperature: Record<string, number>
  /** What a unit of a country's output, counted at its own prices, is worth in dollars. Trade is counted in dollars. */
  dollars: Record<string, number> }

/** The part of a country file the engine needs. The words stay in the file and are read only when a page shows them. */
export type CastDivide = {
  id: string; kind: string; share: number; rung: number; trend: -1 | 0 | 1
  /** Whether the country's army stands on one side and an armed group on another. */
  army?: true
  /** Whether a foreign army fights the armed group, and the country's own army stands on no side. */
  foreign?: true
  /** How well armed its sides are: 1 with an armed group, less with only a criminal group or an army, least with neither. */
  arms: number
  /** The group that would rule after a rebel victory: an armed group where one side has one, else the movement or party of a side that holds neither an office nor the army. */
  rebel: string | null
  /** Whether that group has no arms: it can bring a government down, and win no battle. */
  unarmed?: true
  /** How strong that group is against the strongest army or foreign force on another side: -1 much weaker, 0 weaker, 1 its equal, 2 stronger. */
  strength: number
  /** The record counts this quarrel's fighting in another country, so none starts here. */
  away?: true
  /** Its armed side fights for one part of the country, not for the capital, or no side stands for the state. */
  local?: true
  /** Its rebels fight to govern the country, though the quarrel is about a region, a people or a trade. */
  national?: true
  /** `friends`: the states that back a side. */
  sides: { actors: string[]; friends?: string[]; low: Partial<Record<Move, number>>; high: Partial<Record<Move, number>> }[]
}
export type CastThread = { id: string; kind: string; tone: 'good' | 'bad' | 'neutral'; earliest: number; latest: number; chance: number; needs: Condition[]; stops: Condition[] } & Rules
export type Cast = {
  iso3: string
  tilt: { civilWar: number; coup: number; autocracy: number; growth: number }
  election: { next: number; every: number } | null
  /** Who governs at the start, and whether no vote can change it. */
  rules: string | null; above: boolean
  blocs: { actor: string; share: number }[]
  army: string | null
  /** What each actor is: a party, an army, a religious body. */
  kinds: Record<string, string>
  /** Those with arms: the only ones told as a side of a fight. */
  armed: string[]
  divides: CastDivide[]
  /** `fighter`: the organisation of either country that the other state fights, where it is not the government. */
  rivals: { iso3: string; rung: number; trend: -1 | 0 | 1; fighter?: string }[]
  threads: CastThread[]
}

/** What history cannot measure: the middle of several separate readings, one of them, or a panel of forecasters written the same way (`panel` names it). Each is kept with its reasons in judgement.json. */
export type Judgement = {
  panel?: string
  paths: { stall: number; steady: number; fast: number; explosive: number }
  remoteWork: { steady: number; fast: number; explosive: number }
  growthBoost: { steady: number; fast: number; explosive: number; yearsToPeak: number }
  robots: { steady: number; fast: number; explosive: number }
  /** `terminal` is the share of escapes that ends humanity. `least` is the smallest share of people another one kills: the panels were asked only of catastrophes that kill a tenth. */
  lossOfControl: { steady: number; fast: number; explosive: number; terminal: number; least?: number }
  misuse: { steady: number; fast: number; explosive: number }
  nuclearUse: number
  nuclearScale: { few: number; regional: number; general: number }
  engineeredPandemic: { now: number; later: number }
  /** The chance by 2050 of a war between China and Taiwan with at least 1,000 battle deaths. */
  taiwan: number
  /** The chance that Beijing governs the island after such a war, without the United States and with it, and the share of its chips that still leaves the island in the five years after. */
  strait: { alone: number; joined: number; chips: number }
}
/** A published source of the world's growth, the share of the centuries that take it, and what it adds. */
export type Outlook = { id: string; weight: number; growth: number; later: number }
/**
 * What starting earlier and stopping at this start taught (scripts/century/tune.ts). `lean` is added to the log-odds of coups and of fights between
 * states, to bring both to the years before the start. The others stay at zero but where replay.ts tries `shifts`.
 * `ownPace` is how far countries' lasting paces of growth lie apart, a year, so that they part over 25 and 45 years as they did.
 * `widen` stretches the country drifts whose range was too narrow. `fighting`, `war`, `coups` and `between` stretch the slow walks of new conflicts, of conflicts that grow into wars, of coups and of fights between states, each by its own misses.
 * `childWorld` and the like stretch the waves that all countries share, each by the misses of its own world average. The world's growth is not stretched.
 * `jumps` scales the yearly luck that all economies share, so that the world's growth jumps from year to year as much as it did.
 * `swing` scales each country's own yearly luck in growth, so that the median country's income jumps from year to year as much as it did.
 * `near` scales each country's own luck in growth to 2031, so that the ranges are those of what the Fund's forecasts missed. Only from 2025.
 * `early` is what a country's growth to 2031 is raised by, so that wars, epidemics and broken trade, whose usual toll is in the record of the Fund's forecasts, do not take it off again.
 * `strait` brings the chance of a war over Taiwan back to the readings, on average up to 2050.
 * `fights`: the new fights between states a year that the level aims at, and those that other runs then hold.
 * `nuclear` scales the weights of the pairs in each quarrel that could turn nuclear, so that the quarrel gives its share of the judged yearly chance.
 */
export type Tuned = {
  /** What each of the earlier starts asks for in the waves that all countries share, before the bounds. */
  asks?: Record<'democracyWorld' | 'childWorld' | 'birthsWorld' | 'lifeWorld' | 'carbonWorld', number[]>
  /** Half of the steady error of earlier starts. The engine does not read this: replay.ts tries it. */
  shifts?: Record<'growth' | 'carbon' | 'child' | 'births' | 'life' | 'onset' | 'rise', number>
  lean: { coup: number; growth: number; carbon: number; child: number; births: number; life: number; onset: number; rise: number; between: number; afar?: number }
  /** How fast the world grows from 2032 on, by published source: what is added to the growth of every country to 2040 and from 2070 on, in log points a year. In between the one becomes the other. A century draws one, by its weight. */
  outlooks?: Outlook[]
  nuclear: Record<string, number>; /** What all quarrels but Ukraine's carry from 2031 to 2050 and from 2075 on, in multiples of today, so that the chance of a year follows the panels' path. `used` keeps the two aims and what the runs then hold. */ bearing?: [number, number]; used?: { aim: [number, number]; made: [number, number] }; strait?: number; early?: number; near?: number; fights?: { aim: number; made: number }; far?: { aim: number; made: number }; jumps: number; swing: number; ownPace?: number; widen: { fighting: number; war: number; coups: number; between: number; growth: number; child: number; births: number; life: number; carbon: number; democracy: number; migration: number; democracyWorld: number; childWorld: number; birthsWorld: number; lifeWorld: number; carbonWorld: number } }
export type Seen = { from: string; to: string; source: { title: string; publisher: string; url: string; date: string }; inside: Record<string, { dead: number; worst: number; /** How many of its conflicts killed 25 or more, for twelve months. */ conflicts?: number }>; between: Record<string, { dead: number; borne?: number }> }
/** The disasters without a name of their own (scripts/century/disasters.py), as the years before the start tell them. `least` and `great`: the dead that make one enter the fit, and those that make it great, as a share of the people and the two bounds of the number. */
export type Disasters = { least: [number, number, number]; great: [number, number, number]
  /** The largest share of a people that one has killed. */
  worst: number
  /** The yearly chance, in log-odds, and the dead of those on record as multiples of `least`, the smallest first. */
  kinds: Record<'earthquake' | 'flood' | 'storm', { base: number; income: number; people: number; places: Record<string, number>; sizes: number[]
    /** The dead above `from` times the least follow a Pareto law of this shape, up to `most` people: `share` of the disasters of the kind are that deadly. */
    tail: { from: number; share: number; shape: number; most: number } }> }
export type Setup = {
  tuned: Tuned
  /** What people who arrive change in the country that takes them in. */
  hosts: Hosts
  /** What the International Monetary Fund's forecasts for six years were worth: growth came at `base` + `slope` times the forecast, in points a year (scripts/century/fund.py). */
  fund: { years: number; base: number; slope: number; /** The largest economies of the start have a line of their own. */ largest: { count: number; base: number; slope: number }; /** One in ten of those forecasts missed by more on either side. */ missed: [number, number] }
  start: Start; rates: Rates; energy: Energy; edges: Edges; pairs: Pairs; people: People; goods: Goods
  /** For each of the six Gulf states, the countries its workers come from and go home to, as shares (scripts/century/workers.py). */
  workers: Record<string, Record<string, number>>
  /** For each of the six, the share of those aged 35 to 69 who go home in a year. */
  home: Record<string, number>
  casts: Record<string, Cast>
  /** Law and liberties today. A start in the past has none: its life score counts the other four parts. */
  rights?: Rights
  /** The jobs of offices, and what graduates out of work go with. */
  jobs?: Jobs
  /** What lost work and lost income did to democracies in the 1930s and since 1991. */
  lost?: { work: LostWork; income: LostIncome }
  /** What UCDP has counted in 2026 so far, provisional: deaths in fighting between a government and an armed group, and those of the deadliest conflict; and deaths in fighting between two states, with the share of the first for wars (scripts/century/seen.py). */
  seen?: Seen
  /** The coups tried in 2026, typed by hand from their sources (known-2026.json). */
  tried?: { iso3: string; date: string; won: boolean }[]
  technologies: Technology[]; hazards: Hazard[]; disasters: Disasters; scheduled: Scheduled[]
  judgement: Judgement | null
  /** The separate readings behind the middle one, and between them the panels of forecasters. A century follows one of them, each as likely as another: half of the centuries follow a reading, half a panel. */
  readings?: Judgement[]
  /** Numbers from published work, by id (parameters.json). */
  numbers: Record<string, { value: number; low: number; high: number }>
}

/** One thing that happened. `because` holds the numbers of earlier events that fed it. */
export type Happening = {
  n: number
  year: number
  type: EventType
  /** What a replay names to take it out. */
  key: string
  places: string[]
  /** The divide, thread, technology, hazard or good it is about. */
  about?: string
  actors?: string[]
  /** People killed, a price multiple, a share: its meaning depends on the type. */
  size?: number
  /** The years a famine lasts. */
  lasts?: number
  detail?: string
  /** Why two states fight. */
  reason?: Reason
  /** Of a danger that comes back: 2 for the second time in the century, and so on. */
  nth?: number
  because: number[]
}
/**
 * Why two states fight: a quarrel that a country file or the list of claims names, a fight of theirs taken up again, an ally defended, what happened inside the state that is struck (between neighbours: inside either), a war of its own with another,
 * a false alarm or a crisis in which the bomb is used, or nothing but the border they share. `of` is the number of the event it rests on. It is left out where that is older than the run.
 */
export type Reason = { kind: 'quarrel' | 'again' | 'ally' | 'coup' | 'civil war' | 'uprising' | 'its own war' | 'alarm' | 'crisis' | 'border'; of?: number }
export const eventTypes = [
  'conflict-start', 'war-start', 'conflict-rise', 'conflict-cool', 'conflict-end', 'coup', 'coup-failed', 'move', 'election', 'power-changes', 'democracy-falls', 'democracy-rises', 'uprising',
  'clash', 'interstate-war', 'interstate-rise', 'interstate-end', 'nuclear-use', 'shortage', 'slump', 'recovery', 'milestone', 'thread', 'technology', 'hazard', 'pandemic', 'scheduled', 'scheduled-off', 'ai', 'warming', 'takeover', 'ruin', 'famine', 'epidemic',
] as const
export type EventType = (typeof eventTypes)[number]

/** How each country stood at the end of a year. Kept small: a century holds 177 countries for 75 years. */
export type Series = {
  pop: Float32Array; gdp: Float32Array; life: Float32Array; child: Float32Array; libdem: Float32Array; civil: Uint8Array; interstate: Uint8Array
  health: Float32Array; safety: Float32Array; comfort: Float32Array; surroundings: Float32Array
  /** The rule of law and the liberties of its people, women’s first, as V-Dem scores them. Zero in a run that starts in the past. */
  law: Float32Array; liberty: Float32Array
  /** The life score, 0 to 1 (score.ts). Every page reads this one. */
  score: Float32Array
  co2: Float32Array; fertility: Float32Array
  /** People killed during the year by war, disaster, disease or hunger after a war. */
  killed: Float32Array
  /** Those of them who died in fighting inside their country. */
  fallen: Float32Array
  /** Those whom heat and slow epidemics killed during the year, which `killed` leaves out: the texts read it as the dead of wars, hunger and disasters. */
  slow: Float32Array
}
/**
 * `energy` is what the world is supplied with and `oil` what it burns, both against the start; `co2` what the countries emit, `ships` what ships and aircraft between them do and `land` what land gives off less what is taken from the air, in billion tonnes.
 * `asked` is what people ask for in energy against the start, a clean kilowatt-hour counted as the fuel that would have made it: the account of energy.ts turns it into the others.
 * `slowed`: the carbon of a unit of energy fell as fast as it can, and the rest of the fall was held back.
 */
/** `co2` is that of the countries, `ships` that of ships and aircraft between them, and `net` both with land use, less what is taken back from the air. */
export type World = { year: number; pop: number; gdp: number; warming: number; chill: number; co2: number; ships: number; net: number; slowed: boolean; asked: number; oil: number; ai: number; robots: number; cleanEnergy: number; energy: number; dead: number; livingLow: number; livingHigh: number; under10: number
  /** The life score of the average person, and the share of people whose country is graded Harsh. */
  living: number; behind: number
  /** The share of people who have lost decent living conditions, those of them in a heat they cannot escape, and the share of people killed over the last ten years. */
  lost: number; inHeat: number; killed10: number
}
export type Century = { seed: number; from: number; to: number; ids: string[]; series: Series; world: World[]; events: Happening[]; path: keyof Judgement['paths'] | 'none'; ending: string;
  /** Years until AI has taken half of the office work it will ever take, where it can do it by the end of 2027. */
  spread: number | null
  /** The year in which more than half of all people died, or machines ended the record. Nothing is simulated after it, and the life score is 0 from then on. */
  stopped: number | null; scales: Float32Array; nuclearShares: Record<string, Float32Array>; straitWeight: number;
  /** How many new fights between states each year holds on average: the chances of all pairs, added. */
  newFights: Float32Array
  /** The same for two states that are not neighbours. */
  newAfar: Float32Array
  /** What the stories of the countries count, by year and country, like the series. */
  counts: Record<Measure, Float32Array> }
