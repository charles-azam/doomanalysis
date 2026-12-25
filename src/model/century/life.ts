import { insteadOf } from './life-ask.ts'
import { knownFight, namedAt, reachesMost } from './life-fights.ts'
import { clamp, drawsOf } from './draws.ts'
import { incomesOf } from './incomes.ts'
import { fateFor, fateOf, sinceFor, tableOf, tooYoung, type Fate, type Table } from './fate.ts'
import { endingsOf, landOf, openingOf, witnessOf, type After } from './life-after.ts'
import { causeIn, dyingOf, isEarly, othersOf, tooSoon } from './life-death.ts'
import { strikeIn } from './life-strike.ts'
import { atHome, attackedIn, beforeBomb, besideEachOther, catastrophesOf, civilIn, faminesOf, fightsOf, hush, indexOf, isWar, lastEvent, livedThrough, outlived, reasonFor, reliefFor, strikeOf, wasWar, type Catastrophe, type Famine, type Fight, type Reason } from './life-record.ts'
import { agesOf } from './life-ages.ts'
import { aged, babies, babiesGrave, bareBelow, filled, fits, holds, type Line, type Reader } from './life-lines.ts'
import { leaving, rewrites } from './life-leaving.ts'
import { isLight } from './life-reach.ts'
import { amongThem, castOf, deaths, givenAt, leftBehind, named, occasionIn, peopleIn, speaksOf, friends, visits, type Cast, type Kin, type Occasion, type Role } from './life-people.ts'
import { dealtOut, join as together, keepWays, mapWays, waysOf, type Lands, type Ways } from './life-share.ts'
import { turnsOf } from './life-turns.ts'
import { causesOf, groundOf, rareOf, rateOf, type Cause } from './life-why.ts'
import { brokenOff, echoesOf, ends, goesOn, outlasted, printed } from './life-ends.ts'
import { fightingSince, fightingStill, fightingThere, foeStill, shotsAt, warCame, warLeft, warStill, warThere, warWith } from './life-news.ts'
import { openingWays } from './life-open.ts'
import { people } from './measure.ts'
import { capital, chance, courseOf, dollars, fallWords, headlinesOf, inWords, list, localOf, memories, nameOf, passingAll, passingWords, quietWords, riseWords, sayings, sentencesOf, sinceWhen, untilWhen, yearsOf, type Said, type Scene, type Version } from './life-words.ts'
import { endingOf, labelOf, noteOf } from './notes.ts'
import { livesThen, type Odds } from './odds.ts'
import type { Century, Happening, Setup, StartCountry } from './setup.ts'
import type { Words } from './words.ts'
import { whyFight, type Why } from './why-fight.ts'

/** One reader's life through one century: who they are, the years that weighed on them, and how it ends. */
export type Person = { born: number; iso3: string }
/** A country in one year: the middle income in dollars a day, the years a newborn can expect, and the shares who feel safe at night and live where the air and the heat can be borne. */
export type Figures = { income: number; life: number; safe: number; air: number }
export type { Cause } from './life-why.ts'
/** Where a fact of today is kept: in the facts of a country or of the world, or in the file of a country's odds. */
export type FactRef = { id: string; file: string; kept: 'facts' | 'odds' }
export type Moment = {
  n: number; year: number; age: number
  /** 3 is the weightiest. */
  size: 1 | 2 | 3
  /** An epidemic, a war or a machine of which people of the reader’s country died in numbers. */
  grave: boolean
  label: string; text: string
  /** How it went, and what it was to the reader. Either can be empty. */
  how: string; you: string
  /** Whether `you` tells what the reader was doing at that age, whatever the news. */
  stage: boolean
  /** For a war with another state, the sentence of `how` that says why. */
  reason: string
  /** Said beside something at home that hardly any future holds. */
  rare: string
  /** Something about the reader's country that had changed by then, worked out from its yearly figures. */
  turn: string
  figures: Figures; moved: (keyof Figures)[]
  /** What led to it; where nothing did, `ground` says so, and for a war which fights are counted as one. `rate` is how often a danger of nature comes. */
  because: Cause[]; ground: string; rate: string; facts: FactRef[]
  /** Which of the counted things it is, to say how many futures hold it. */
  kind: string | null
}
/** Something of the reader's own, in its year: a wedding, a birth or the death of somebody close. No event of the century stands behind it. */
export type Own = { year: number; age: number; /** 'known' is what happened to somebody whom the reader knows. */ kind: Occasion | 'known'; text: string; /** Where a line about the law of a country comes from. */ source?: string }
/** Another life of the same future, and who that is to the one who is told of. */
export type Relative = Person & { role: Role | 'parent' | 'grandchild' }
/** Years of a life that a picture of it marks: a war of the country, an epidemic, a famine, nuclear weapons, or the year in which the country was seized. */
export type Mark = { from: number; to: number; kind: 'war' | 'year'; name: string }
export type Life = Person & {
  seed: number; place: string
  /** Which telling this is: empty for the first. The same person, future and telling always give the same life, so a link holds all three. */
  telling: string
  /** The year in which the record of the world stops, if it does. */
  stopped: number | null
  first: { year: number; age: number; text: string; /** What the person in the middle of the country lived on, in a sentence, for a page without the small lines. */ found: string; figures: Figures }
  moments: Moment[]
  own: Own[]
  /** Who is in this life, and the years in which they are born and die. */
  cast: Cast | null
  /** The longest quiet stretch, told between the moments before and after it. */
  quiet: { after: number; text: string } | null
  /** Where an event was taken out: the weightiest entries that went with it, by the names of their events, and what the same year holds instead. */
  instead: { of: string; year: number; text: string }[]
  last: { year: number; age: number; why: 'dies' | 'dies a child' | 'end of the record' | 'the record breaks off'; text: string; /** The last of these lines alone: where the life ends, and the sentence after it. */ close: string; figures: Figures
    /** How others of the same birth fare in this future. Empty where the record breaks off. */ others: string
    /** The events that these last lines speak of, by their numbers. */ about: number[]; /** Whether they speak of somebody or something of the reader's own that this life has told. */ own: boolean }
  /** The death this birth has drawn in this future: null where the record stops before it. */
  fate: Fate | null
  /** What became of the century after a life that ends within it, as somebody of that life saw it. */
  after: After | null
  /** The country's own path through this life, one figure a year from the first year on. */
  course: { income: number[]; life: number[]; well: number[]; /** What stands out in those years, whatever the figures say. */ marks: Mark[] }
  /** Three moments that sum it up, by their event numbers, and a few words for the life as a whole. */
  three: number[]; gist: string
}
export const bornFrom = 1930, bornTo = 2060

/** What half the people of a country live on more than, in dollars a day of 2021: the engine's own middle income, which follows output per person by 0.92 for one. */
export function middleIncome({ entry, gdp }: { entry: StartCountry; gdp: number }): number {
  return Math.exp(incomesOf({ entry: entry }).mu + 0.92 * Math.log(gdp / entry.gdp))
}
export function figuresOf({ century, setup, iso3, year }: { century: Century; setup: Setup; iso3: string; year: number }): Figures {
  const i = century.ids.indexOf(iso3)
  const at = (year - century.from) * century.ids.length + i
  return { income: middleIncome({ entry: setup.start.countries[i], gdp: century.series.gdp[at] }), life: century.series.life[at], safe: century.series.safety[at], air: century.series.surroundings[at] }
}
/** How life is in a country, from 0 to 1: the average of the four shares in grades.ts, to the hundredth that a page shows, so that one figure never stands beside two grades. */
export function wellOf({ century, iso3, year }: { century: Century; iso3: string; year: number }): number {
  const at = (year - century.from) * century.ids.length + century.ids.indexOf(iso3)
  return Math.round(25 * (century.series.health[at] + century.series.safety[at] + century.series.comfort[at] + century.series.surroundings[at])) / 100
}

/** The people of a life with their deaths, for a page that tells no life: what they are to the reader, and how each of them dies in this century. */
export function circleOf({ person, century, setup }: { person: Person; century: Century; setup: Setup }): { role: 'child' | 'sibling' | 'friend' | 'mother' | 'father'; /** "sister". */ name: string; she: 'She' | 'He' | 'They'; born: number; fate: Fate }[] {
  const mine = fateFor({ who: person, century: century, setup: setup }), fates = new Map<string, Fate>(), own = `${person.iso3}:${person.born}`
  const { mother, father, sibling, friend, child } = castOf({
    born: person.born, own: own, kin: [], luck: drawsOf({ seed: century.seed + 510007 }), today: century.from + 1, from: Math.max(century.from, person.born), ends: mine.within ? mine.year : Infinity, calm: () => true,
    fateOf: ({ name, born, since }) => { const fate = fateOf({ name: name, who: { born: born, iso3: person.iso3 }, century: century, setup: setup, since: since }); fates.set(name, fate); return fate },
  })
  const one = (role: 'child' | 'sibling' | 'friend' | 'mother' | 'father', name: string, she: 'She' | 'He' | 'They', born: number): ReturnType<typeof circleOf> => { const fate = fates.get(`${own} ${role}`); return fate === undefined ? [] : [{ role: role, name: name, she: she, born: born, fate: fate }] }
  return [
    ...(child === null ? [] : one('child', child.word, child.word === 'daughter' ? 'She' : child.word === 'son' ? 'He' : 'They', child.born)), ...one('sibling', sibling.word, sibling.word === 'sister' ? 'She' : 'He', sibling.born),
    ...one('mother', 'mother', 'She', mother.born), ...one('father', 'father', 'He', father.born), ...one('friend', friend.called, friend.she ? 'She' : 'He', friend.born),
  ]
}
/** The years a country stops being a democracy or becomes one, counted as the ensemble counts them: at 0.5 on V-Dem's index it is one, below 0.4 no longer. */
export function crossingsOf({ century, iso3 }: { century: Century; iso3: string }): Map<number, string> {
  const n = century.ids.length, i = century.ids.indexOf(iso3)
  const crossed = new Map<number, string>()
  let was = century.series.libdem[i] >= 0.5
  for (let year = century.from + 1; year <= century.to; year++) {
    const now = century.series.libdem[(year - century.from) * n + i]
    if (was && now < 0.4) { was = false; crossed.set(year, 'stops being a democracy') } else if (!was && now >= 0.5) { was = true; crossed.set(year, 'becomes a democracy') }
  }
  return crossed
}
/** Which of the things counted in every future (the kinds of spread.json) an event is. */
const kindOf = ({ event, crossed }: { event: Happening; crossed: Map<number, string> }): string | null => {
  switch (event.type) {
    case 'war-start': case 'conflict-rise': return 'civil war'
    case 'interstate-war': case 'interstate-rise': return 'war with a state'
    case 'coup': return 'coup'
    case 'democracy-falls': case 'takeover': return crossed.get(event.year) === 'stops being a democracy' ? 'stops being a democracy' : null
    case 'democracy-rises': case 'uprising': return crossed.get(event.year) === 'becomes a democracy' ? 'becomes a democracy' : null
    case 'conflict-end': return event.detail === 'agreement' ? 'peace treaty' : null
    default: return null
  }
}
/** How much an event weighs in the life of someone from this country, whoever they are: two people of one country live through the same public events. Judged: what happens at home first, then next door, then what reaches everyone. */
function weight({ event, iso3, where, warHere, abroad, chance, bare }: { event: Happening; iso3: string; where: Scene['where']; warHere: boolean; /** What a war with another state weighs, by how near it comes and how many of the country die in it. */ abroad: number; chance: number; /** Whether half the country has too little to live on, so that the price of grain is the price of a meal. */ bare: boolean }): number {
  const here = where === 'here', near = where === 'near'
  switch (event.type) {
    case 'ruin': return 0
    case 'nuclear-use': return here ? 400 : 220
    case 'takeover': return here ? 130 : near ? 40 : 14
    case 'war-start': case 'conflict-rise': return here ? 120 : near ? 34 : 0
    case 'interstate-war': case 'interstate-rise': return here ? abroad : near ? 30 : event.places.every((id) => ['USA', 'CHN', 'RUS', 'IND', 'TWN'].includes(id)) ? 34 : 0
    case 'interstate-end': { const { how, loser } = endingOf({ event: event })!; return here ? (how === 'taken' || how === 'ousted' ? (loser === iso3 ? 190 : 100) : (how === 'won' ? 0.84 : 0.77) * abroad) : how === 'taken' ? 40 : near ? (how === 'ousted' ? 36 : 14) : 0 }
    case 'conflict-end': return here ? (warHere ? 95 : 16) + (event.detail === 'agreement' ? 12 : 0) : near ? 18 : 0
    case 'conflict-start': return here ? 34 : 0
    case 'conflict-cool': return here ? 60 : 0
    case 'coup': return here ? 90 : near ? 22 : 0
    case 'coup-failed': return here ? 34 : 0
    case 'uprising': return here ? 88 : near ? 24 : 0
    case 'democracy-falls': return here ? 60 : near ? 9 : 0
    case 'democracy-rises': return here ? 50 : near ? 7 : 0
    case 'power-changes': return here ? 11 : 0
    case 'move': return here && event.detail === 'settle' ? 34 : 0
    case 'clash': return here ? 16 : 0
    case 'ai': return event.about === 'escape' ? 130 : event.about === 'remote-work' ? 78 : 70
    case 'warming': return event.size === 2 ? 44 : 50
    case 'pandemic': return 62 + 8 * Math.log10(Math.max(1, (event.size ?? 0) / 1e6))
    case 'hazard': return here ? 26 + 9 * Math.max(0, Math.log10(Math.max(1, event.size ?? 1)) - 1.5) : event.places.length === 0 ? ((event.size ?? 0) > 1e5 ? 70 : 16) : near ? 12 : 0
    case 'famine': return here ? 130 + 20 * Math.log10(Math.max(1, (event.size ?? 0) / 1e5)) : near ? 26 + 6 * Math.log10(Math.max(1, (event.size ?? 0) / 1e5)) : 0
    case 'shortage': return (event.detail === 'harvest' ? (bare ? 46 : here ? 40 : 30) : 15) + 6 * Math.min(3, (event.size ?? 1) - 1)
    case 'slump': return here ? 20 + 60 * Math.min(0.3, -(event.size ?? 0)) : event.places.length === 0 ? 24 : 0
    // A story almost every future holds is worth less here than one that few do.
    case 'thread': return here ? 42 - 20 * chance + (event.detail === 'good' ? 4 : 0) : near ? 11 : 0
    case 'technology': return (/^(household-humanoid|mars-landing|ageing-medicine|alzheimer-prevention|fusion-on-the-grid|sperm-whale-conversation|care-robot)$/.test(event.about ?? '') ? 22 : 15)
    case 'scheduled': return event.about === 'halley-returns' ? 26 : here ? 20 : event.places.length === 0 ? (unfelt.has(event.about ?? '') ? 5 : 11) : 0
    case 'scheduled-off': return here ? 9 : 0
    default: return 0
  }
}
/** Dates of the world that nobody could notice from a street. */
const unfelt = new Set(['wto-fish-subsidies-deadline', 'antarctic-mining-review', 'arctic-fishing-ban', 'ross-sea-reserve', 'kigali-last-step', 'supernova-encore'])
/** The fewest years of the record that a life has to leave for something to be told of them, and what is too small to be told there. */
const shortAfter = 8, aside = new Set<Happening['type']>(['scheduled-off', 'clash', 'coup-failed', 'move', 'shortage', 'conflict-cool', 'power-changes'])
const wars = new Set<Happening['type']>(['war-start', 'conflict-rise', 'interstate-war', 'interstate-rise'])
const warring = new Set<Happening['type']>(['interstate-war', 'interstate-rise'])
const lightly = new Set<Happening['type']>(['technology', 'scheduled', 'scheduled-off', 'thread', 'power-changes', 'ai', 'shortage'])
/** News that does nothing to anybody in particular, and how many years lie between two private things told beside it. */
export const unasked = new Set<Happening['type']>(['thread', 'scheduled', 'scheduled-off', 'technology', 'power-changes', 'democracy-rises']), apart = 8
/** Told on the dry side of the voice, and left out in the years of a famine at home. */
const dryly = new Set<Happening['type']>(['democracy-falls', 'democracy-rises', 'coup-failed', 'warming', 'move'])
/** Events whose size is a number of dead. */
const deadly = new Set<Happening['type']>(['pandemic', 'famine', 'hazard', 'nuclear-use', 'ruin'])
const grim = new Set<Happening['type']>([...wars, 'conflict-start', 'nuclear-use', 'hazard', 'pandemic', 'clash', 'ruin', 'famine'])
const family = (event: Happening): string => (event.type === 'conflict-rise' ? 'war-start' : event.type === 'interstate-rise' ? 'interstate-war' : event.type)
/** How often a life tells one kind of thing. Coups and catastrophes have no such limit, and a war at home has its three entries: all of them are told. */
const most: Partial<Record<Happening['type'], number>> = { slump: 3, shortage: 2, technology: 4, scheduled: 3, 'scheduled-off': 1, 'power-changes': 2, 'democracy-falls': 3, 'democracy-rises': 3, uprising: 3, 'coup-failed': 2, clash: 2, 'conflict-start': 2, hazard: 4, pandemic: 3, famine: 2, thread: 9 }

/** One thing within reach of a life. */
type Entry = { event: Happening; where: Scene['where']; weight: number; must: boolean; fight: Fight | null; grave: Catastrophe | null }

type Asked = { person: Person; century: Century; setup: Setup; words: Words; /** What all the futures hold for the country, where that is known: it says what is rare, and what a newborn could expect in the year of birth. */ odds?: Odds | null; /** The lives of this future that the reader knows beside this one: they are born and die here as they do there. */ kin?: Relative[] }

/** The same person, number and telling always give the same life. The first telling is the one a plain link opens. */
export const lifeOf = ({ telling = '', ...asked }: Asked & { telling?: string }): Life => tellerOf(asked).tell({ telling: readTelling(telling), seen: null, twin: false, like: null })
/** The countries whose own sentences any telling of this life can need, so that a page has them before the first word. */
export const placesOf = (asked: Asked): string[] => tellerOf(asked).places

/**
 * Which words a life is told in: a digit in base 36 that moves every list of sentences on by so many places, pairs that move a single one further (how many are passed over
 * since the last pair, and by how many places), and after a hyphen the subjects left out because the reader had met them, two digits each.
 */
type Telling = { choice: number; moved: Map<number, number>; out: Set<number> }
export const isTelling = (text: string): boolean => text.length <= 300 && /^[0-9a-z](?:[0-9a-z]{2})*(?:-(?:[0-9a-z]{2})+)?$/.test(text)
const base = 36
/** What it costs to say nothing, beside four for a sentence the reader has read and one for a sentence that is new only in its numbers. */
const unsaidCost = 3
function readTelling(text: string): Telling {
  const [head = '', tail = ''] = text.split('-'), moved = new Map<number, number>()
  let at = -1
  for (const [skip, digit] of head.slice(1).match(/../g) ?? []) { at += parseInt(skip, base) + 1; if (digit !== '0') moved.set(at, parseInt(digit, base)) }
  return { choice: parseInt(head[0] ?? '0', base), moved: moved, out: new Set((tail.match(/../g) ?? []).map((pair) => parseInt(pair, base))) }
}
function writeTelling({ choice, moved, out }: Telling): string {
  let at = -1, pairs = ''
  for (const [slot, digit] of [...moved].sort((a, b) => a[0] - b[0])) {
    while (slot - at > base) { pairs += 'z0'; at += base }
    pairs += (slot - at - 1).toString(base) + digit.toString(base)
    at = slot
  }
  const head = `${choice.toString(base)}${pairs}`, tail = [...out].sort((a, b) => a - b).map((subject) => subject.toString(base).padStart(2, '0')).join('')
  return tail !== '' ? `${head}-${tail}` : head === '0' ? '' : head
}

/** A sentence as somebody remembers it: without its numbers and without the name of the country. */
export const shapeOf = ({ sentence, place }: { sentence: string; place: string }): string => sentence.replaceAll(place, '@').replaceAll(capital(place), '@').replace(/\b(\d[\d,.]*|not yet one|no|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g, '#')
/** The same thing with one word put for another, wherever it stands in it. */
function reworded<T>({ value, from, to }: { value: T; from: string; to: string }): T {
  if (from === to) return value
  const put = (part: unknown): unknown => (typeof part === 'string' ? part.replaceAll(from, to) : Array.isArray(part) ? part.map(put) : part !== null && typeof part === 'object' && Object.getPrototypeOf(part) === Object.prototype ? Object.fromEntries(Object.entries(part).map(([key, inner]) => [key, put(inner)])) : part)
  return put(value) as T
}
/** The shortest sentences are nobody's. */
const longEnough = (sentence: string): boolean => sentence.split(' ').length > 3
/** All that a life says, a sentence at a time. */
export const sentencesIn = ({ life }: { life: Life }): string[] => [life.first.text, ...life.moments.flatMap((moment) => [moment.text, moment.how, moment.you, moment.turn]), ...life.own.map(({ text }) => text), life.quiet?.text ?? '', life.last.text].map((text) => (life.cast === null ? text : text.replaceAll(life.cast.friend.called, friends[0]))).flatMap((text) => sentencesOf({ text: text })).filter(longEnough)
/** The same as a reader would know it again. */
export const shapesOf = ({ life }: { life: Life }): string[] => [...new Set(sentencesIn({ life: life }).map((sentence) => shapeOf({ sentence: sentence, place: life.place })))]
/** What a reader has already read: every sentence as it stood, and as somebody remembers it. */
export type Seen = { /** How many lives. */ lives: number; has: (sentence: string) => boolean }
/** A life as it was told in one version of a future, for the same life in another version to keep its words, and all of its past: up to the first event that the two do not share nothing is told anew. */
export type Alike = { life: Life; century: Century }
/** The telling that says as little as can be of what a reader has already read. The life carries it, so that a link gives everyone the same one. `twin` is the telling of another life this reader has had in the same country and future: the two live through the same public events. `like` is this very life before something was taken out of its future: what happens in both is told in the same words. */
export function freshLife({ seen, twin = null, like = null, ...asked }: Asked & { seen: Seen; twin?: string | null; like?: Alike | null }): Life {
  const model = like === null ? twin : like.life.telling
  return tellerOf(asked).tell({ telling: { choice: like === null ? seen.lives % base : readTelling(like.life.telling).choice, moved: new Map(), out: model === null ? new Set() : readTelling(model).out }, seen: seen, twin: model !== null, like: like })
}

/** What the lines of a life ask about every country, worked out once for each start. */
const lands = new WeakMap<Setup, Lands>()
function landsOf({ setup }: { setup: Setup }): Lands {
  const known = lands.get(setup)
  if (known) return known
  const made: Lands = new Map(setup.start.countries.map((entry) => [entry.iso3, { income: middleIncome({ entry: entry, gdp: entry.gdp }), heat: setup.goods.temperature[entry.iso3] ?? 20, pop: entry.ages.reduce((sum, count) => sum + count, 0) * 1000 }]))
  lands.set(setup, made)
  return made
}

/** In how many futures one story of a country is told at the most. */
const oneInSix = 0.16
/** Small fighting that nobody can place a year later is told in passing. From two years on it can have an entry of its own. */
const shortFight = 2
/** A war at home of so many years is told in its middle as well as at its two ends. */
const longWar = 6
/** Among how many of the lines that belong to other countries one is drawn. */
const leastUsed = 4
type Teller = { tell: (asked: { telling: Telling; /** Without it the telling names every word. With it the words are looked for. */ seen: Seen | null; twin: boolean; like: Alike | null }) => Life; places: string[] }
function tellerOf({ person, century, setup, words, odds = null, kin = [] }: Asked): Teller {
  const { born, iso3 } = person
  const entry = setup.start.countries.find((country) => country.iso3 === iso3)
  if (!entry) throw new Error(`No country ${iso3}`)
  const place = words.names[iso3] ?? entry.name
  const lifeThen = livesThen({ odds: odds, born: born })
  const draws = drawsOf({ seed: century.seed + 510007 })
  const figures = (year: number): Figures => figuresOf({ century: century, setup: setup, iso3: iso3, year: year })
  const wellAt = (year: number): number => wellOf({ century: century, iso3: iso3, year: year })
  const stop = century.stopped, final = lastEvent({ century: century })
  if (stop !== null && born >= stop) { const life = unborn({ person: person, century: century, place: place, stop: stop, figures: figures(stop - 1), well: wellAt(stop - 1) }); return { tell: () => life, places: [iso3] } }

  // The death this birth has drawn, and how others of the same birth fare.
  const fate = fateFor({ who: person, century: century, setup: setup }), table = tableOf({ who: person, century: century, setup: setup, since: sinceFor({ born: born, century: century }) })
  const end = fate.within ? fate.year : (stop ?? century.to), dies = fate.within, soon = dies && isEarly({ fate: fate, table: table })
  // 2025 is measured and 2026 is under way: a life begins with the first year nobody has seen, or with a birth.
  const opens = century.from + 2, from = Math.max(century.from, born), begin = Math.max(opens, born)
  if (dies && fate.age < tooYoung) { const life = cutShort({ person: person, century: century, place: place, table: table, fate: fate, from: from, figures: figures(from), well: wellAt(from) }); return { tell: () => life, places: [iso3] } }
  const span = end - begin
  const at = (year: number): number => (year - century.from) * century.ids.length + century.ids.indexOf(iso3)
  const civil = (year: number): number => civilIn({ century: century, iso3: iso3, year: year })
  const within = born >= century.from ? 'in your life' : 'since 2025'

  // 1. The fights of the country from first to last.
  const all = fightsOf({ century: century, setup: setup, iso3: iso3 })
  /** An ally that comes in for a country this one attacked fights in a war already told. */
  const beside = (fight: Fight): boolean => { const first = fight.wars[0]; return first?.detail === 'ally' && first.about !== undefined && first.places[1] === iso3 && all.some((other) => other.foe === first.about && other.wars.some((war) => war.year === first.year)) }
  const fights = all.filter((fight) => !beside(fight))
  /** Whether there is a war with another state where the reader lives. */
  const attacked = (year: number): boolean => attackedIn({ century: century, setup: setup, iso3: iso3, fights: all, year: year })
  const index = indexOf({ century: century }), { allies, alarmed } = index
  const crossed = crossingsOf({ century: century, iso3: iso3 })
  // The borders of French Guiana are not what is next door to somebody in France.
  const near = new Set(iso3 === 'FRA' ? entry.borders.filter((id) => !['BRA', 'SUR'].includes(id)) : entry.borders), told = setup.casts[iso3] !== undefined
  const chances = new Map(Object.values(setup.casts).flatMap((cast) => cast.threads.map((thread): [string, number] => [thread.id, thread.chance])))
  // A story, a quarrel or a date that many futures hold is told in some of them only: whoever deals six lives does not meet it twice. Two people of one country are told the same ones. A quarrel that is fought over is always told.
  const untoldHere = ({ event, fought }: { event: Happening; fought: boolean }): boolean => {
    const often = event.type === 'thread' ? Math.min(1, 1.6 * (chances.get(event.about ?? '') ?? 0)) : event.type === 'move' && !fought ? 0.5 : event.type === 'scheduled' ? 1 : event.type === 'technology' ? 0.3 : 0
    return often > oneInSix && draws.uniform('told here', event.about ?? '', 0) > oneInSix / often
  }

  // 2. What happened within reach of somebody who lived here through some years, weighed: for this life, and for the whole record.
  const reachOver = ({ begin, end, always = new Set<number>() }: { begin: number; end: number; /** The events that are told whatever stands beside them. */ always?: Set<number> }) => {
    const graves = catastrophesOf({ century: century, iso3: iso3, from: begin, to: end, fights: fights })
    /** The famines at home that these years knew, however few died: nothing light is told in their years. */
    const famines = faminesOf({ century: century, iso3: iso3 }).filter((famine) => famine.to >= begin && famine.from <= end && famine.from !== stop)
    const hungry = (year: number): boolean => famines.some((famine) => year >= famine.from && year <= famine.to)
    const graveOf = new Map(graves.flatMap((grave): [number, Catastrophe][] => (grave.event ? [[grave.event.n, grave]] : [])))
    const hushed = (year: number): boolean => graves.some((grave) => year >= grave.from && year <= grave.to + hush(grave))
    /** Fighting inside the country that has not become a war by the last of these years: when it is told, it says how long it went on. */
    const minor = (fight: Fight | null): boolean => fight !== null && fight.foe === null && !wasWar({ fight: fight, year: end })
    const nearby = new Set([...index.everyone, ...[iso3, ...entry.borders].flatMap((id) => index.of.get(id) ?? []), ...graves.flatMap((grave) => (grave.event ? [grave.event] : []))])
    const warred = fights.some((fight) => fight.foe === null && wasWar({ fight: fight, year: end }) && (fight.over ?? Infinity) >= begin)
    /** One war at home is told where it comes, once in between, where it first shrinks or comes back, and where it ends. What it did in the other years is said there. */
    const middles = new Set(fights.filter((fight) => fight.foe === null && !minor(fight)).flatMap((fight) => {
      const swings = fight.events.filter((event) => (event.type === 'conflict-rise' || event.type === 'conflict-cool') && (fight.open || event !== fight.wars[0]) && event.year >= begin && event.year <= end)
      return swings.some((event) => graveOf.has(event.n)) ? [] : swings.slice(0, 1)
    }))
    const reach = [...nearby].filter((event) => event.year >= begin && event.year <= end && (final === null || event.n <= final.n)).sort((a, b) => a.n - b.n).flatMap((event): Entry[] => {
      const everywhere = event.type === 'technology' || event.type === 'ai' || event.type === 'ruin'
      // Several countries can be named beside a disaster. It struck the first.
      const here = !everywhere && (event.type === 'hazard' ? event.places[0] === iso3 : event.places.includes(iso3))
      const where: Scene['where'] = here ? 'here' : !everywhere && event.places.some((id) => (near.has(id) && !farFrom({ century: century, setup: setup, event: event, id: id })) || id === iso3) ? 'near' : 'world'
      const grave = graveOf.get(event.n) ?? null
      const fight = here ? (fights.find((fight) => fight.events.includes(event)) ?? null) : null
      const ends = fight !== null && fight.end === event
      if (!grave && !always.has(event.n)) {
        if (event.year === stop || alarmed.has(event.n)) return []
        if (here && !fight && ['interstate-war', 'interstate-rise', 'interstate-end', 'clash'].includes(event.type)) return []
        // Where the bomb ended a war, its own entry says so. The end is told only where one side won.
        if (event.type === 'interstate-end' && index.bombs.some((bomb) => bomb.year === event.year && event.because.includes(bomb.n)) && (endingOf({ event: event })?.winner ?? null) === null) return []
        if (!here && (event.detail === 'ally' || (allies.get(event.n) ?? []).some((ally) => ally.places[0] === iso3))) return []
        if (fight !== null && fight.foe === null && !minor(fight) && !ends && !middles.has(event) && (fight.open || event !== fight.wars[0])) return []
        if (event.type === 'move' && civil(event.year) > 0) return []
        if (event.type === 'shortage' && event.detail !== 'harvest' && event.places.includes(iso3)) return []
        if (hungry(event.year) && (lightly.has(event.type) || dryly.has(event.type)) && event.about !== 'escape' && event.about !== 'grain') return []
      }
      const warHere = event.type === 'conflict-end' && century.series.civil[(event.year - 1 - century.from) * century.ids.length + century.ids.indexOf(event.places[0])] === 2
      // Beside a war at home there is little room for anything light.
      const room = lightly.has(event.type) && (civil(event.year) === 2 || attacked(event.year)) ? 0.35 : 1
      const base = room * weight({ event: event, iso3: iso3, where: where, warHere: warHere, abroad: fight?.foe ? weightOf({ century: century, setup: setup, iso3: iso3, fight: fight, foe: fight.foe, year: event.year }) : 0, chance: chances.get(event.about ?? '') ?? 0.5, bare: figures(event.year).income < bareBelow }) * (untoldHere({ event: event, fought: fights.some((fight) => fight.about === event.about) }) ? 0 : 1) * (!told && (where === 'near' || event.type === 'technology' || event.type === 'scheduled') ? 1.35 : 1) * (0.72 + 0.56 * draws.uniform(`what stays ${iso3}`, event.key, event.year))
      // A war at home is told from its beginning to its end. One that cools and rises again is still the same war.
      const first = fight !== null && wars.has(event.type) && (fight.wars[0] === event && !fight.open)
      const long = fight !== null && middles.has(event) && (fight.over ?? end) - (fight.wars[0]?.year ?? begin) >= longWar
      // Fighting that never becomes a war is told where it begins, and at its end only if it began before these years. Beside a real war it is said in passing.
      const small = fight !== null && minor(fight) && fight.events.length > 0 && ((event.type === 'conflict-start' && !warred && (fight.over ?? end) - event.year >= shortFight) || (ends && (fight.began ?? 0) < begin))
      const must = grave !== null || event.type === 'nuclear-use' || (here && (event.type === 'coup' || event.type === 'takeover' || event.type === 'famine' || first || long || small || (ends && (isWar(fight) || endingOf({ event: event })?.how === 'ousted'))))
      if (!must && !always.has(event.n) && (base === 0 || hushed(event.year) || (minor(fight) && warred))) return []
      return [{ event: event, where: where, must: must, fight: fight, grave: grave, weight: grave ? 500 + 100 * Math.log10(1 + 100 * (1 - grave.lived)) : base * (here && fight && !first && wars.has(event.type) ? 0.5 : 1) }]
    })
    // One quarrel has three entries at most, however often it is taken up again. The fights that find no room are told in passing, and where a settlement follows a ceasefire the settlement is told.
    const crowded = new Set<Entry>()
    for (const about of new Set(reach.flatMap(({ fight }) => (fight !== null && minor(fight) && fight.about !== undefined ? [fight.about] : [])))) {
      const mine = reach.filter(({ event, fight, where }) => where === 'here' && ((fight !== null && fight.about === about) || (event.type === 'move' && event.about === about)))
      const settled = mine.filter(({ event }) => event.type === 'move'), kept = new Set<Entry>()
      for (const { event } of settled) for (const entry of mine) if (entry.fight?.end === entry.event && event.year >= entry.event.year && event.year - entry.event.year <= 3 && mine.some((other) => other.fight === entry.fight && other !== entry)) crowded.add(entry)
      const left = mine.filter((entry) => !crowded.has(entry)), spare = 3 - Math.min(1, settled.length)
      for (const fight of new Set(left.flatMap((entry) => (entry.fight ? [entry.fight] : [])))) { const all = left.filter((entry) => entry.fight === fight); if (!minor(fight) || kept.size + all.length <= spare) all.forEach((entry) => kept.add(entry)) }
      for (const entry of left) if (entry.fight !== null && !kept.has(entry)) crowded.add(entry)
    }
    return { graves: graves, famines: famines, hungry: hungry, hushed: hushed, minor: minor, middles: middles, reach: reach.filter((entry) => !crowded.has(entry) || always.has(entry.event.n)) }
  }
  const { graves, famines, hungry, hushed, minor, middles, reach } = reachOver({ begin: begin, end: end })
  const known = stop ?? century.to, whole = begin === opens && end === known ? reach : reachOver({ begin: opens, end: known }).reach
  /** Two entries of a life that no longer fit the others are still told where they were told before. */
  const reachAlways = (told: Set<number>): Entry[] => (told.size === 0 || [...told].every((n) => reach.some((entry) => entry.event.n === n)) ? reach : reachOver({ begin: begin, end: end, always: told }).reach)
  const rank = rankOf({ entries: whole, span: known - opens, words: words })
  /** Whether a year can carry a smile: no war and no famine where the reader lives, nothing near that nobody forgets, and where there is little to live on, no fighting at all. */
  const calmIn = (year: number, income: number): boolean => !hushed(year) && !hungry(year) && civil(year) < (income < bareBelow ? 1 : 2) && !attacked(year)
  /** What a reader who has met it before can be spared: the stories of the country and of those beside it, the inventions, the dates and the disasters. */
  const subjects = subjectsOf({ iso3: iso3, borders: entry.borders, words: words })
  const subjectOf = ({ event }: Entry): number => (['thread', 'technology', 'scheduled', 'scheduled-off', 'hazard', 'move'].includes(event.type) ? (subjects.get(event.about ?? '') ?? -1) : -1)

  // What stands behind an event does not depend on how it is told.
  const kept = new Map<number, Pick<Moment, 'because' | 'ground' | 'rate' | 'facts' | 'kind'>>()
  const behind = ({ event, where }: Entry): Pick<Moment, 'because' | 'ground' | 'rate' | 'facts' | 'kind'> => {
    const known = kept.get(event.n)
    if (known) return known
    const because = causesOf({ event: event, century: century, words: words, depth: 3 })
    const fresh = { because: because, ground: groundOf({ event: event, century: century, words: words, setup: setup, led: because.length > 0 }), rate: rateOf({ event: event, setup: setup, century: century, words: words }), facts: factsBehind({ event: event, century: century, words: words, iso3: iso3 }), kind: where === 'here' ? kindOf({ event: event, crossed: crossed }) : null }
    kept.set(event.n, fresh)
    return fresh
  }
  const firstFigures = figures(from)
  const under = underway({ words: words, iso3: iso3, first: from === century.from, place: place, fights: fights, famine: famines.filter((famine) => famine.from < begin).map((famine) => ({ famine: famine, lived: outlived({ century: century, famine: famine, from: begin, to: end === stop ? end - 1 : end }) })).at(-1), nextTo: (foe) => (words.borders[iso3] ?? []).includes(foe), born: born, from: from, begin: begin, civil: civil(from), next: civil(Math.min(from + 1, century.to)) })
  const turns = turnsOf({ century: century, setup: setup, iso3: iso3, place: place, words: words, from: from, to: end })
  const why = dies ? 'dies' : stop !== null ? 'the record breaks off' : 'end of the record'
  const years = Array.from({ length: end - from + 1 }, (_, k) => from + k)
  const course = { income: years.map((year) => Number(figures(year).income.toPrecision(6))), life: years.map((year) => Number(figures(year).life.toPrecision(3))), well: years.map(wellAt), marks: marksIn({ century: century, iso3: iso3, words: words, years: years, fights: fights }) }

  // Who is in this life, and how each of them dies.
  const deathOf = (iso3: string) => ({ name, born, since }: { name: string; born: number; since: number }): Fate => fateOf({ name: name, who: { born: born, iso3: iso3 }, century: century, setup: setup, since: since })
  const endOf = (fate: Fate): number | null => (fate.within ? fate.year : null)
  const castFor = ({ who, kin, fate }: { who: Person; kin: Kin[]; fate: Fate }): Cast => castOf({ born: who.born, own: `${who.iso3}:${who.born}`, kin: kin, luck: draws, fateOf: deathOf(who.iso3), today: century.from + 1, from: Math.max(century.from, who.born), ends: endOf(fate) ?? Infinity, calm: (year) => year >= known || (!hushed(year) && !hungry(year) && civilIn({ century: century, iso3: who.iso3, year: year }) < 2) })
  const relatives = kin.flatMap(({ role, ...who }): Kin[] => {
    const theirs = fateFor({ who: who, century: century, setup: setup }), people = castFor({ who: who, kin: [], fate: theirs })
    // In a future in which somebody dies before a birth, that birth is not theirs.
    if ((stop !== null && who.born >= stop) || (['mother', 'father', 'parent'].includes(role) && theirs.within && theirs.year <= born)) return []
    return [{ role: role, born: who.born, dies: endOf(theirs), fate: theirs, wedding: people.wedding, heir: people.child?.born ?? null }]
  })
  const drawnCast = castFor({ who: person, kin: relatives, fate: fate })

  const places = [...new Set([iso3, ...reach.filter(({ where, grave }) => where !== 'world' || grave !== null).flatMap(({ event }) => event.places.slice(0, 2))])]
  const { called } = drawnCast.friend, [friend] = friends
  // The lines are written, looked up and remembered with one word for the friend. A life says its own.
  return { places: places, tell: ({ like, ...rest }) => reworded({ value: written({ ...rest, like: like === null ? null : { ...like, life: reworded({ value: like.life, from: called, to: friend }) } }), from: friend, to: called }) }
  function written({ telling, seen, twin, like }: Parameters<Teller['tell']>[0]): Life {
    const { choice } = telling, own = `${iso3}:${born}`
    // The same life in another version of the future: what the two share, up to the first event that only one of them has.
    // A war that one of them starts with and the other does not parts them from the first day.
    const unlike = like !== null && [century.series.civil, century.series.interstate].some((level, k) => level[century.ids.indexOf(iso3)] !== [like.century.series.civil, like.century.series.interstate][k][century.ids.indexOf(iso3)])
    const parts = like === null ? -1 : unlike ? 0 : like.century.events.findIndex((event, n) => { const other = century.events[n]; return other === undefined || other.key !== event.key || other.type !== event.type || other.about !== event.about })
    const cut = like === null || parts < 0 ? null : { n: parts, year: unlike ? century.from : like.century.events[parts].year }
    /** What was told before the two part, by the number of its event. */
    const past = new Map<number, Moment>(like === null || cut === null ? [] : like.life.moments.filter((moment) => moment.n < cut.n).map((moment) => [moment.n, moment]))
    // The people of a life stay who they were, and what was before the cut stays. After it each of them meets the risks of the other century with the same luck.
    const was = like?.life.cast ?? null, still = (role: 'mother' | 'father' | 'parent'): boolean => cut !== null && was?.[role] != null && (was[role].dies ?? Infinity) <= cut.year
    const gone = (one: { dies: number | null } | null | undefined): boolean => cut !== null && (one?.dies ?? Infinity) <= cut.year
    const cast: Cast = was === null || cut === null ? drawnCast : {
      ...drawnCast, mother: still('mother') ? was.mother : drawnCast.mother, father: still('father') ? was.father : drawnCast.father, parent: still('parent') ? was.parent : drawnCast.parent, sibling: gone(was.sibling) ? was.sibling : drawnCast.sibling, friend: gone(was.friend) ? was.friend : drawnCast.friend,
      wedding: was.wedding !== null && was.wedding <= cut.year ? was.wedding : drawnCast.wedding, child: was.child !== null && (gone(was.child) || (drawnCast.child === null && was.child.born <= cut.year)) ? was.child : drawnCast.child,
    }
    /** What a line leaves at the end of the life, and the event or the entry it was told beside. */
    const traces = new Map<string, number | null>(), met = new Set<string>()
    /** Those of them that speak of somebody who has died. */
    const mourned = new Set<string>()
    const shape = (sentence: string): string => shapeOf({ sentence: sentence, place: place })
    /** How much of a text the reader has already read: a sentence with other numbers in it is only half known. */
    const known = (text: string): number => (seen === null ? 0 : sentencesOf({ text: text }).filter(longEnough).reduce((sum, sentence) => sum + (seen.has(sentence) ? 4 : seen.has(shape(sentence)) ? 1 : 0), 0))

    // 3. All of the gravest, and enough of the rest. What the reader has met before gives way to what is new, as long as there is enough of it.
    const reached = reachAlways(new Set(past.keys())), toldKeys = new Set(like === null || cut === null ? [] : like.life.moments.map((moment) => like.century.events[moment.n].key)), bothHold = new Set(like === null || cut === null ? [] : like.century.events.map((event) => event.key))
    // What both futures hold and this life did not tell before stays untold, unless it lies beyond the old end. So all that is new after the cut comes of the cut.
    const tellable = cut === null || like === null ? reached : reached.filter(({ event, must }) => (event.n < cut.n ? past.has(event.n) : must || toldKeys.has(event.key) || !bothHold.has(event.key) || event.year > like.life.last.year))
    const choose = (out: Set<number>): Entry[] => chooseFrom({ reach: tellable.filter((entry) => entry.must || !(out.has(subjectOf(entry)) || (soon && entry.event.year === end && unasked.has(entry.event.type)))), rank: rank, span: span, born: born, iso3: iso3, words: words, dies: dies, kept: ({ event }) => toldKeys.has(event.key) })
    let out = telling.out
    if (seen !== null && !twin) {
      const isMet = (texts: string[]): boolean => texts.length > 0 && texts.every((text) => known(text) >= 4)
      const met = new Set(reach.filter((entry) => !entry.must && subjectOf(entry) >= 0 && isMet(headlinesOf({ event: entry.event, words: words, near: entry.where === 'near' }))).sort((a, b) => (rank.get(a.event.n) ?? 0) - (rank.get(b.event.n) ?? 0)).map(subjectOf))
      while (met.size > 0 && choose(met).length < Math.min(9, span)) met.delete([...met][0])
      out = new Set()
      for (let more = true; more;) { more = false; for (const entry of choose(out)) if (!entry.must && met.has(subjectOf(entry))) { out.add(subjectOf(entry)); more = true } }
    }
    const chosen = choose(out)
    const byWeight = [...chosen].sort((a, b) => b.weight - a.weight)
    // A settlement or a law more or less is told in one general sentence, which cannot carry the largest letters.
    const general = ({ event }: Entry): boolean => event.type === 'move' || event.type === 'democracy-rises' || (event.type === 'democracy-falls' && (event.size ?? 0) > 0.5)
    const loudest = byWeight.filter((entry) => !general(entry)).slice(0, 3)
    const sizeOf = (entry: Entry): 1 | 2 | 3 => (loudest.includes(entry) ? 3 : byWeight.indexOf(entry) < 8 ? 2 : 1)

    // 4. The words. A sentence already used in this life is not used again, and one that differs only in its numbers waits until the others are spent.
    const used = new Set<string>(), shapes = new Set<string>(), moved = new Map<number, number>()
    /** All that this telling has said so far: what a quarrel is over is said once in a life. */
    let toldSoFar = ''
    const spend = (text: string): void => { toldSoFar += ` ${text}`; sentencesOf({ text: text }).forEach((sentence) => { used.add(sentence); shapes.add(shape(sentence)) }) }
    const isNew = (text: string): boolean => sentencesOf({ text: text }).every((sentence) => sentence === '' || !used.has(sentence))
    let slot = 0
    // What the same life said of the same event in the other version of the future, by the key of the event.
    const saidOf = (texts: string[]): Set<string> => new Set(texts.flatMap((text) => sentencesOf({ text: text })))
    const before = like === null ? null : new Map<string, Set<string>>()
    if (like !== null && before !== null) {
      const { life } = like, keep = (key: string, texts: string[]): void => { before.set(key, new Set([...(before.get(key) ?? []), ...saidOf(texts)])) }
      keep('', [life.first.text, life.last.text, life.quiet?.text ?? '', life.after?.text ?? '', life.after?.close.text ?? '', ...life.moments.map((moment) => moment.turn)])
      for (const moment of life.moments) keep(like.century.events[moment.n].key, [moment.text, moment.how, moment.you, moment.turn])
      for (const line of life.after?.lines ?? []) keep(like.century.events[line.n].key, [line.text])
      for (const { kind, text } of life.own) keep(`own ${kind}`, [text])
    }
    let subject = ''
    const isKept = (text: string): boolean => text !== '' && before !== null && sentencesOf({ text: text }).every((sentence) => before.get(subject)?.has(sentence) === true)
    /** Whether the other version says it of something else, which is to keep its words. */
    const saidBefore = new Set(before === null ? [] : [...before.values()].flatMap((sentences) => [...sentences]))
    const isTaken = (text: string): boolean => before !== null && sentencesOf({ text: text }).some((sentence) => saidBefore.has(sentence) && before.get(subject)?.has(sentence) !== true)
    /** One of a row, by the place the telling names. For a reader who has read other lives it is the first of which least has been read. */
    const pick = <T>(row: T[], textsOf: (one: T) => string[]): T => {
      const here = slot++
      let digit = telling.moved.get(here) ?? 0
      if (seen !== null) for (let k = 0, least = Infinity; k < Math.min(base, row.length) && (least > 0 || before !== null); k++) {
        const read = textsOf(row[k]).reduce((sum, text) => sum + (text === '' ? unsaidCost : isKept(text) ? -8 : isTaken(text) ? 8 : known(text)), 0)
        if (read < least) { least = read; digit = k }
      }
      if (digit > 0) moved.set(here, digit)
      return row[digit % row.length]
    }
    /** A list from a drawn place on, and round. */
    const turned = <T>(list: T[], key: string, year: number): T[] => { const k = (Math.floor(draws.uniform(key, own, year) * list.length) + choice) % Math.max(1, list.length); return [...list.slice(k), ...list.slice(0, k)] }
    /** One of several ways to say a thing. What can be left out is left out where the reader has read all of them. */
    const take = (options: string[] | Ways, key: string, year: number, spare = false): string => {
      const { mine, rest, spill = [] }: Ways = Array.isArray(options) ? { mine: options, rest: [] } : options
      const unused = (list: string[]): string[] => list.filter((option) => option !== '' && isNew(option)), fresh = (list: string[]): string[] => unused(list).filter((option) => sentencesOf({ text: option }).every((sentence) => !shapes.has(shape(sentence))))
      // First what is the country's own, then what is left, of which the first few are the least used elsewhere. Where nothing of that is new and something has to be said, a line of another birth is taken.
      const [first, others] = fresh([...mine, ...rest]).length > 0 ? [fresh(mine), fresh(rest)] : !spare && fresh(spill).length > 0 ? [[], fresh(spill)] : unused([...mine, ...rest]).length > 0 || spare ? [unused(mine), unused(rest)] : [[], unused(spill)]
      if (first.length + others.length === 0) return ''
      const borrowed = spill.includes(others[0])
      // The lines of other births stand last: only a reader who has read this birth's own is given one of them.
      const line = pick([...turned(first, key, year), ...(borrowed ? others : [...turned(others.slice(0, leastUsed), key, year), ...others.slice(leastUsed)]), ...(spare ? [''] : []), ...(borrowed ? [] : fresh(spill))], (text) => [text])
      spend(line)
      return line
    }
    const tell = (groups: Version[][], mixed: boolean, key: string, year: number): Version => {
      // The country's own sentences weigh twice as much as the general ones where the two take turns.
      const orders = (mixed && groups.length > 1 ? [[...groups[0], ...groups[0], ...groups[1]], ...groups.slice(2)] : groups).map((group) => group.filter((version) => isNew(version.text) && isNew(version.how ?? ''))).filter((group) => group.length > 0)
      if (orders.length === 0) { const rest = groups.flat(), text = (rest.find((version) => isNew(version.text)) ?? rest[0])?.text ?? ''; spend(text); return { text: text } }
      const full = [...turned(orders[0], key, year), ...orders.slice(1).flat()]
      // Where the reader has read how such a thing went, what happened is told alone.
      const alone = full.some(({ how = '' }) => how !== '') ? [...new Set(full.map(({ text }) => text))].map((text): Version => ({ text: text })) : []
      const version = pick([...full.slice(0, base - 12), ...alone].slice(0, base), ({ text, how = '' }) => [text, how])
      spend(version.text)
      spend(version.how ?? '')
      return version
    }
    const sayOne = take
    /** Of a list of sentences, those that belong to this birth. */
    const ownOnly = (texts: string[]): Ways => dealtOut({ lines: texts, birth: { iso3: iso3, born: born, seed: century.seed }, fits: () => true, say: (text) => text })
    /** How others of the same birth fare. */
    const others = why === 'the record breaks off' ? '' : othersOf({ table: table, fate: fate, born: born, place: place, today: century.from + 1 })
    /** Why a state is in a war with another: said where the war is told, or at its end where its beginning was not. */
    const behindWar = (event: Happening): Why | null => {
      const war = event.type === 'nuclear-use' ? [beforeBomb({ century: century, event: event })].find(({ kind }) => kind === 'crisis')?.cause : event.type === 'interstate-end' ? century.events.findLast((other) => other.n < event.n && warring.has(other.type) && other.places.every((place) => event.places.includes(place))) : warring.has(event.type) ? event : undefined
      return war === undefined ? null : whyFight({ run: century, event: war, setup: setup, words: words, told: toldSoFar })
    }
    /** What became of the century after the reader, at the ages of the one who lived longest after them. */
    const afterOf = (): After | null => {
      const latest = stop ?? century.to
      if (!dies || latest - end < shortAfter) return null
      subject = ''
      const witness = witnessOf({ cast: cast, end: end, known: latest }), until = witness?.dies ?? latest + 1, wanted = Math.min(soon ? 5 : 3, 1 + Math.floor((Math.min(until, latest) - end) / 9))
      const opened = take(openingOf({ witness: witness, end: end, place: place }), 'after', end), picked: Entry[] = []
      for (const entry of [...whole].filter(({ event }) => event.year > end && event.year < until && event.year !== stop && !aside.has(event.type)).sort((a, b) => b.weight - a.weight)) if (picked.length < wanted && picked.every((other) => Math.abs(other.event.year - entry.event.year) >= 3 && (other.event.type !== entry.event.type || other.grave !== null))) picked.push(entry)
      const lines = picked.sort((a, b) => a.event.n - b.event.n).flatMap((entry): After['lines'] => {
        const { event, where, fight, grave } = entry, age = event.year - (witness?.born ?? born)
        subject = event.key
        const { told, then } = sayings({
          event: event, words: words, iso3: iso3, place: place, lands: landsOf({ setup: setup }), where: where, nth: 1, same: false, fight: fight ?? (where === 'here' ? null : fightAbroad({ century: century, setup: setup, event: event })), reader: { ...readerIn({ year: event.year, nth: 1, calm: false }), ...besideWar(entry), age: Math.max(18, age) },
          home: fight?.foe ? reachOf({ century: century, setup: setup, iso3: iso3, foe: fight.foe, year: event.year }) : 'here', border: (words.borders[event.places[0] ?? ''] ?? []).includes(event.places[1] ?? ''), since: [], course: [], smouldered: null, wide: fight === null || reachesMost({ century: century, iso3: iso3, fight: fight, year: event.year }),
          weapons: event.type === 'nuclear-use' ? strikeIn({ century: century, setup: setup, event: event }) : null, allies: [], friend: null, settled: null, unbroken: false, rested: 0, opened: false, other: another(fight, event), grave: null, hushed: true, within: within, crossed: false,
          hunger: where !== 'here' ? null : (faminesOf({ century: century, iso3: iso3 }).filter((famine) => famine.event === event).map((famine) => ({ famine: famine, lived: 1, whole: true }))[0] ?? null), before: index.bombs.some((other) => other.n < event.n), brought: event.type === 'nuclear-use' ? beforeBomb({ century: century, event: event }).kind : 'war', spared: 1, came: false, still: true, why: behindWar(event), told: toldSoFar,
        })
        const text = take([...new Set(told.flat().map(({ text }) => text))].filter((text) => !/\b[Yy]ou(rs?)?\b/.test(text)), `after ${event.type}`, event.year), cost = event.type === 'nuclear-use' ? take(then[2] ?? [], `after cost ${event.key}`, event.year) : where === 'here' ? (behindWar(event)?.text ?? '') : ''
        return text === '' ? [] : [{ n: event.n, year: event.year, age: witness === null ? null : age, text: join([text, cost]) }]
      })
      subject = ''
      const land = stop === null ? landOf({ place: place, known: latest, there: witness !== null && witness.dies === null, before: figures(end), after: figures(latest) }) : ''
      if (witness === null) return { who: null, name: '', text: opened, lines: lines, close: { year: latest, age: null, text: stop === null ? land : `The record breaks off in ${stop}.` } }
      const { year, age, lead, keeps } = endingsOf({ witness: witness, mine: end - born, end: end, known: latest, stop: stop, words: words, cast: cast })
      return { who: witness.who, name: witness.name, text: opened, lines: lines, close: { year: year, age: age, text: join([lead, draws.uniform('what they kept', own, 0) < 0.6 ? take(ownOnly(keeps), 'keeps', end) : '', land]) } }
    }
    const join = (parts: string[]): string => parts.filter((text) => text !== '').join(' ')

    // What was taken out lies after this life: all of it stands, and only what came after it is another story.
    if (like !== null && cut !== null && dies && cut.year > like.life.last.year) {
      for (const text of [like.life.first.text, like.life.last.text, like.life.quiet?.text ?? '', ...like.life.moments.flatMap((moment) => [moment.text, moment.how, moment.you, moment.turn]), ...like.life.own.map((own) => own.text)]) spend(text)
      return { ...like.life, last: { ...like.life.last, others: others }, after: afterOf() }
    }
    // The country as the reader finds it: a word of its own, its figures, and the fights already under way.
    const { lead, land, found } = openingWays({ iso3: iso3, place: place, age: from - born, year: from, income: firstFigures.income, people: people(century.series.pop[at(from)]), calm: calmIn(begin, firstFigures.income) && civil(from) < 2 && under.length === 0, free: century.series.libdem[at(from)] >= 0.5 })
    const opening = like !== null && cut !== null && cut.year > from ? like.life.first.text : join([take(ownOnly(lead), 'lead', from), take(givenAt({ cast: cast, year: from, age: from - born, born: born }), 'given', from), take({ mine: land.mine, rest: [] }, 'land', from, true), ...under.map(({ ways, more }, k) => `${take(ways, `under ${k}`, from)}${more}`)])
    const foundThen = like !== null && cut !== null && cut.year > from ? like.life.first.found : take(found, 'found', from)
    spend(opening)

    /** The fights of this country that the reader has known, up to an event. */
    const lived = (fight: Fight, event: Happening): boolean => isWar(fight) && (fight.over ?? century.to) >= from && (fight.open || fight.wars[0].n < event.n)
    const toldBefore = (event: Happening): Entry[] => chosen.filter((other) => other.event.n < event.n)
    const counted = ({ event, where, fight }: Entry): { nth: number; same: boolean; opened: boolean } => {
      if (fight && (wars.has(event.type) || event.type === 'conflict-start')) {
        const small = (other: Fight): boolean => (other.over ?? century.to) >= from && other.events.some((beginning) => beginning.n < event.n)
        const earlier = fights.filter((other) => other !== fight && (other.foe === null) === (fight.foe === null) && (event.type === 'conflict-start' ? small(other) : lived(other, event)))
        return { nth: earlier.length + 1, same: earlier.some((other) => (fight.foe === null ? other.about !== undefined && other.about === fight.about : other.foe === fight.foe)), opened: earlier.some((other) => other.open || (other.wars[0]?.year ?? other.began ?? 0) < begin) }
      }
      if (event.type === 'pandemic') { const earlier = index.plagues.filter((other) => other.n < event.n && other.year >= from); return { nth: earlier.length + 1, same: false, opened: false } }
      const alike = toldBefore(event).filter((other) => other.where === where && family(other.event) === family(event))
      const kin = alike.filter((other) => other.event.about === event.about && (event.type !== 'hazard' || other.event.places[0] === event.places[0]))
      return { nth: (['move', 'hazard'].includes(event.type) ? kin : alike).length + 1, same: kin.length > 0, opened: false }
    }
    /** Whether another fight goes on when one at home ends. */
    const another = (fight: Fight | null, event: Happening): boolean => fight !== null && fight.end === event && (civil(event.year) > 0 || attacked(event.year))
    /** Whom a war is with, or where it is, and whether many of this country die in it. */
    const besideWar = ({ fight, where, event }: Entry): Pick<Reader, 'foe' | 'lost'> => ({ foe: fight?.foe ?? (where === 'here' ? undefined : event.places.find((id) => id !== iso3)), lost: fight !== null && lostIn({ century: century, iso3: iso3, fight: fight }) >= manyDead })
    const readerIn = ({ year, nth, calm }: { year: number; nth: number; calm: boolean }): Reader => ({ iso3: iso3, seed: century.seed, age: year - born, born: born, income: figures(year).income, heat: setup.goods.temperature[iso3] ?? 20, pop: century.series.pop[at(year)], nth: nth, calm: calm })
    /** The war that an ally of the other side goes on with, after the one it came in for has ended. */
    const goesOn = (fight: Fight, year: number): string => {
      const still = all.filter((other) => beside(other) && other.wars[0]?.about === fight.foe && other.wars[0].year <= year && (other.over ?? Infinity) > year)
      if (still.length === 0) return ''
      const who = list(still.map((other) => words.names[other.foe ?? ''] ?? 'an ally'))
      return ` The war with ${who}, which had come in on the other side, was not over.`
    }
    /** A country can hold several conflicts at once, and the one that ends last is not always the one that was told of first. */
    const elseBy = ({ start, end: last }: { start: Happening | undefined; end: Happening }): string => {
      const over = last.type !== 'conflict-end' || start === undefined || start.about === last.about ? undefined : localOf({ words: words, iso3: iso3 }).divides?.[last.about ?? '']?.over
      return over === undefined ? '' : ` What was left of it by then was over ${over}.`
    }
    const saidRare = new Set<string>()
    /** The private things already told beside the news (life-ages.ts), and the year of the last of them. */
    const hadKinds = new Set<string>()
    let hadAt = -Infinity
    let shown = firstFigures, shownAt = { income: from, life: from, safe: from, air: from }, last = { year: from, figures: firstFigures }
    /** 5. What a figure beside an entry, or beside the last line, has done since it was last seen: the falls, the rises of the share who feel safe, and the words for both. */
    const changesBy = ({ year, calm, event, fight, here }: { year: number; calm: boolean; event: Happening | null; fight: Fight | null; here: boolean }): { fell: Set<keyof Figures>; rose: boolean; /** What a war has done again, which the page leaves out: neither the words nor the number. */ hidden: Set<keyof Figures>; turns: string[][] } => {
      const now = figures(year)
      const fell = (['safe', 'air', 'income', 'life'] as const).flatMap((figure): { reason: Reason; figure: keyof Figures; was: number; since: number }[] => {
        const was = Math.max(last.figures[figure], shown[figure]), since = was === last.figures[figure] ? last.year : shownAt[figure]
        const far = figure === 'income' ? now.income < was * 0.85 : figure === 'life' ? was - now.life >= 5 : Math.round(was * 100) - Math.round(now[figure] * 100) > 10
        return far ? [{ figure: figure, was: was, since: since, reason: reasonFor({ figure: figure, century: century, iso3: iso3, fights: [...fights, ...all.filter(beside)], catastrophes: graves, after: since, year: year }) }] : []
      })
      const itself = (reason: Reason): boolean => event !== null && (('event' in reason && reason.event === event) || ('famine' in reason && reason.famine.event === event) || ('entry' in reason && (reason.entry.event === event || (fight !== null && reason.entry.fight === fight)))
        || ('fight' in reason && reason.fight !== null && reason.fight.events.includes(event) && event.type !== 'conflict-end' && event.type !== 'interstate-end'))
      /** What strikes later in the same year has its own entry a line further on. It is not given away here, and neither is what it did. */
      const ahead = (reason: Reason): boolean => { const blow = reason.kind === 'blow' ? reason.event : reason.kind === 'catastrophe' ? reason.entry.event : null; return event !== null && blow !== null && blow.year === event.year && blow.n > event.n && chosen.some((other) => other.event === blow) }
      const unsaid = fell.filter(({ reason }) => !itself(reason) && !ahead(reason))
      /** What a war at home does to the figures is said once in each direction, and not at every one of its bad years. */
      const again = (mark: string): boolean => { const before = explained.has(mark); explained.add(mark); return before }
      /** Once the middle of a war has been told, with the years in which it came back, only its cost is still news. */
      const coursed = (fight: Fight): boolean => chosen.some((other) => other.fight === fight && middles.has(other.event) && other.event.year <= year)
      const stale = ({ reason, figure }: { reason: Reason; figure: keyof Figures }): boolean => (reason.kind === 'civil war' || reason.kind === 'fighting') && reason.fight !== null && ((figure !== 'income' && coursed(reason.fight)) || again(`${figure === 'income' ? 'cost' : 'fall'} ${all.indexOf(reason.fight)}`))
      const hidden = new Set<keyof Figures>(fell.filter(({ reason }) => ahead(reason)).map(({ figure }) => figure))
      const falls = unsaid.filter(({ reason }, k) => unsaid.findIndex((other) => other.reason.kind === reason.kind) === k).filter((entry) => { const old = stale(entry); if (old) for (const { reason, figure } of unsaid) if (reason.kind === entry.reason.kind && figure !== 'income') hidden.add(figure); return !old })
        .map(({ figure, reason, since }) => fallWords({ figure: figure, reason: reason, year: year, iso3: iso3, place: place, words: words, after: since }))
      const low = Math.min(last.figures.safe, shown.safe), lowAt = low === last.figures.safe ? last.year : shownAt.safe, rose = Math.round(now.safe * 100) - Math.round(low * 100) > 10
      const relief = rose ? reliefFor({ century: century, iso3: iso3, fights: all, catastrophes: graves, after: lowAt, year: year }) : null
      const ending = here && event !== null && ((relief?.kind === 'war smaller' && event.type === 'conflict-cool') || ((relief?.kind === 'war over' || relief?.kind === 'fighting over') && event.type === 'conflict-end') || (relief?.kind === 'war abroad over' && event.type === 'interstate-end' && event.places.includes(relief.foe)))
      const known = relief !== null && !ending && ['war smaller', 'cooling'].includes(relief.kind) && (fights.some((fight) => coursed(fight) && (fight.over ?? Infinity) > year) || again(relief.kind))
      if (known) hidden.add('safe')
      return { fell: new Set(fell.map(({ figure }) => figure)), rose: rose, hidden: hidden, turns: [...falls, ...(relief && !ending && !known ? [riseWords({ relief: relief, year: year, place: place, words: words })] : [])] }
    }
    /** The falls and rises of safety that a war at home has already explained. Its years are named once. */
    const explained = new Set<string>()
    /** The years of the entries and of the deaths in the family, in order, and which of them are sad: a death at home, or a million dead. What the reader was doing that week, whatever the news, is told only three entries from any of them. */
    const line = [...chosen.map(({ event, grave }) => ({ year: event.year, sad: grave !== null || (deadly.has(event.type) && (event.size ?? 0) >= 1e6) })), ...occasionsOf({ cast: cast, kin: relatives }).filter(({ kind, year }) => deaths.has(kind) && year > from && year < end).map(({ year }) => ({ year: year, sad: true }))].sort((a, b) => a.year - b.year)
    const atEase = (year: number): boolean => line.every((sad) => !sad.sad || line.filter((other) => other.year > Math.min(year, sad.year) && other.year < Math.max(year, sad.year)).length > 1)
    const moments = chosen.map((entry): Moment => {
      const { event, where, fight, grave } = entry
      subject = event.key
      const age = event.year - born, now = figures(event.year), quiet = grave !== null || hushed(event.year)
      // Its beginning, if this life has told it: the year it became a war, or the year the shooting began.
      const start = fight === null || fight.open ? undefined : toldBefore(event).find((other) => other.event === (fight.wars[0] ?? fight.events[0]))
      const settled = event.type === 'hazard' ? toldBefore(event).filter((other) => other.event.about === event.about && other.event.places[0] === event.places[0]).at(-1) : event.about === undefined ? undefined : toldBefore(event).filter((other) => other.where === 'here' && other.event.about === event.about && (other.event.type === 'move' || (other.event.type === 'conflict-end' && other.event.detail === 'agreement')) && other.event.year < event.year).at(-1)
      const between = (first: number): number[] => Array.from({ length: Math.max(0, event.year - first) }, (_, k) => event.year - 1 - k).filter((year) => year > century.from)
      const rested = between(century.from).findIndex((year) => civil(year) !== 1)
      const joined = (allies.get(event.n) ?? []).filter((ally) => ally.places[0] !== iso3)
      const calm = grave === null && calmIn(event.year, now.income), { nth, same, opened } = counted(entry)
      const reader: Reader = { ...readerIn({ year: event.year, nth: nth, calm: calm }), ...besideWar(entry) }
      const middle = toldBefore(event).findLast((other) => other.fight === fight && middles.has(other.event))
      const why = event.type === 'interstate-end' && start !== undefined ? null : behindWar(event)
      const said = sayings({
        event: event, words: words, iso3: iso3, place: place, lands: landsOf({ setup: setup }), where: where, nth: nth, same: same, fight: fight ?? (where === 'here' ? null : fightAbroad({ century: century, setup: setup, event: event })), reader: reader,
        home: fight?.foe ? reachOf({ century: century, setup: setup, iso3: iso3, foe: fight.foe, year: event.year }) : 'here', border: (words.borders[event.places[0] ?? ''] ?? []).includes(event.places[1] ?? ''),
        since: fight !== null && event === fight.end ? sinceWhen({ fight: fight, iso3: iso3, told: start?.event.year ?? null, born: born, from: century.from }).map((text) => text + elseBy({ start: start?.event, end: event }) + goesOn(fight, event.year)) : [],
        course: fight !== null && fight.foe === null && event === fight.end && !minor(fight) && middle !== undefined ? courseOf({ level: civil, from: middle.event.year, to: event.year - 1 }) : [],
        smouldered: fight !== null && event === fight.wars[0] && !fight.open && fight.began !== null && event.year - fight.began >= 2 ? fight.began : null,
        wide: fight === null || reachesMost({ century: century, iso3: iso3, fight: fight, year: event.year }),
        weapons: event.type === 'nuclear-use' ? strikeIn({ century: century, setup: setup, event: event }) : null,
        allies: joined.map((ally) => ally.places[0]), friend: joined[0]?.about ?? null, settled: settled?.event.year ?? null, unbroken: settled !== undefined && between(settled.event.year + 1).every((year) => civil(year) === 0), rested: rested < 0 ? 0 : rested, opened: opened, other: another(fight, event), grave: grave, hushed: quiet, within: within, crossed: ['stops being a democracy', 'becomes a democracy'].includes(kindOf({ event: event, crossed: crossed }) ?? ''),
        hunger: where !== 'here' ? null : (famines.filter((famine) => famine.event === event).map((famine) => ({ famine: famine, lived: outlived({ century: century, famine: famine, from: begin, to: end === stop ? end - 1 : end }), whole: famine.over && famine.to <= end }))[0] ?? null),
        before: index.bombs.some((other) => other.n < event.n), brought: event.type === 'nuclear-use' ? beforeBomb({ century: century, event: event }).kind : 'war', spared: livedThrough({ century: century, iso3: iso3, year: event.year }), came: !dies || Math.max(event.year, grave?.to ?? 0, where === 'here' && event.type === 'famine' ? (famines.find((famine) => famine.event === event)?.to ?? 0) : 0) < end, still: event.year >= (stop ?? century.to) || (civil(event.year + 1) === 0 && !attacked(event.year + 1)),
        why: why, told: toldSoFar,
      })
      // Where a figure beside the entry has fallen far, or the streets have become much safer, the entry says why, unless it is the reason itself.
      const { fell, turns: moves, rose, hidden } = changesBy({ year: event.year, calm: calm, event: event, fight: fight, here: where === 'here' })
      // The year in which the reader dies holds nothing of theirs but that. Where the death comes too soon it holds no figures of the country either.
      const lastYear = dies && event.year === end, changes = soon && lastYear ? [] : moves
      if (soon && lastYear) for (const key of ['income', 'life', 'safe', 'air'] as const) hidden.add(key)
      const looks = lastYear ? [] : said.you.map((ways) => amongThem({ ways: end - event.year < (soon ? 25 : 4) ? keepWays({ ways: ways, test: (line) => !(soon ? lasting : ahead).test(line) }) : ways, cast: cast, year: event.year }))
      // Somebody of this life comes back when the country is struck.
      const comes = !lastYear && (where === 'here' || event.type === 'pandemic') ? peopleIn({ type: event.type, home: fight?.foe ? reachOf({ century: century, setup: setup, iso3: iso3, foe: fight.foe, year: event.year }) : 'here', wide: fight === null || reachesMost({ century: century, iso3: iso3, fight: fight, year: event.year }), cast: cast, reader: reader, year: event.year, met: met }) : []
      const old = past.get(event.n)
      const stands = old !== undefined && holdsStill({ old: old, said: said, turns: changes, looks: looks })
      if (old !== undefined && stands) {
        spend([old.text, old.how, old.you, old.turn].join(' '))
        const kind = old.stage ? agesOf({ reader: reader, had: hadKinds, lands: landsOf({ setup: setup }), cast: cast, year: event.year }).find(({ ways }) => ways.mine.includes(old.you) || ways.rest.includes(old.you))?.kind : undefined
        if (kind !== undefined) { hadKinds.add(kind); hadAt = event.year }
        const back = comes.find(({ text }) => old.you.includes(text))
        if (back) { met.add(back.who); traces.set(back.after, event.n) }
      }
      const version = stands ? { text: old!.text } : tell(said.told, said.mixed, `text ${event.type}`, event.year)
      const how = stands ? old!.how : join([version.how ?? '', ...said.then.map((options, k) => take(options, `then ${event.key} ${k}`, event.year, options.includes('')))])
      const back = stands || comes.length === 0 ? '' : take(comes.map(({ text }) => text), `people ${event.key}`, event.year, true), whoever = comes.find(({ text }) => text === back)
      if (whoever) { met.add(whoever.who); traces.set(whoever.after, event.n) }
      /** Grave news stands alone. */
      const alone = dark.test(`${version.text} ${how}`)
      const you = stands ? old!.you : alone && unasked.has(event.type) ? '' : join([...looks.slice(0, back === '' ? undefined : -1).map((options, k) => take(options, `you ${event.key} ${k}`, event.year, true)), back])
      const small = !stands && !(alone && unasked.has(event.type)) && you === '' && age < 4 && event.year !== stop && !lastYear ? take(amongThem({ ways: waysOf({ lines: calm && !alone && !grim.has(event.type) ? babies : babiesGrave, reader: reader, lands: landsOf({ setup: setup }) }), cast: cast, year: event.year }), `small ${event.key}`, event.year) : ''
      let own = you || small, stage = stands && old!.stage
      // News that asks nothing of anybody comes with what the reader was doing that week.
      if (!stands && !alone && own === '' && calm && !lastYear && unasked.has(event.type) && words.threads[event.about ?? '']?.kind !== 'conflict' && event.year - hadAt >= apart && atEase(event.year)) {
        const kinds = agesOf({ reader: reader, had: hadKinds, lands: landsOf({ setup: setup }), cast: cast, year: event.year }).map(({ kind, ways }) => ({ kind: kind, ways: soon ? keepWays({ ways: ways, test: (line) => !lasting.test(line) }) : ways }))
        own = take({ mine: kinds.flatMap(({ ways }) => ways.mine), rest: kinds.flatMap(({ ways }) => ways.rest) }, `age ${event.type}`, event.year, true)
        const kind = kinds.find(({ ways }) => ways.mine.includes(own) || ways.rest.includes(own))?.kind
        if (kind !== undefined) { hadKinds.add(kind); hadAt = event.year; stage = true }
      }
      const reasonsSaid = stands ? [old!.turn] : changes.map((options, k) => take(options, `turn ${k}`, event.year))
      // A long life can have used up the words for safer streets. Then the figure waits for an entry that has some.
      if (rose && (stands ? !old!.moved.includes('safe') : reasonsSaid.at(-1) === '')) hidden.add('safe')
      const spoken = { text: version.text, how: how, you: own, turn: join(reasonsSaid) }

      const changed = (['income', 'life', 'safe', 'air'] as const).filter((key) => !hidden.has(key)).filter((key) => fell.has(key) || (key === 'safe' && rose) || (key === 'income' ? Math.abs(Math.log(now.income / shown.income)) > 0.14 : key === 'life' ? Math.abs(now.life - shown.life) >= 1.5 : Math.abs(now[key] - shown[key]) >= 0.045))
      shown = { ...shown, ...Object.fromEntries(changed.map((key) => [key, now[key]])) }
      shownAt = { ...shownAt, ...Object.fromEntries(changed.map((key) => [key, event.year])) }
      last = { year: event.year, figures: now }
      const reasons = behind(entry), rare = reasons.kind === null || saidRare.has(reasons.kind) ? '' : rareOf({ kind: reasons.kind, place: place, odds: odds })
      if (reasons.kind !== null) saidRare.add(reasons.kind)
      // Up to the cut an entry is the one that stood there, with its letters, its figures and its reasons.
      if (stands && cut !== null && event.year < cut.year) return { ...old! }
      return {
        n: event.n, year: event.year, age: age, size: sizeOf(entry), grave: entry.grave !== null, label: labelOf({ event: event, words: words }), ...spoken, stage: stage, reason: why !== null && where === 'here' && how.includes(why.text) ? why.text : '', rare: rare, figures: now, moved: changed, ...reasons,
      }
    })

    subject = ''
    // What is no longer so, told anew: how the country was in that year, and what this reader was doing.
    const standing = new Set(century.events.map(namedBy)), instead: Life['instead'] = []
    for (const { moment, event } of like === null || cut === null ? [] : like.life.moments.map((moment) => ({ moment: moment, event: like.century.events[moment.n] })).filter(({ moment, event }) => !standing.has(namedBy(event)) && !unspoken.has(event.type) && moment.year < end).sort((a, b) => b.moment.size - a.moment.size || a.moment.year - b.moment.year)) {
      // Where there was fighting all the same, nobody had peace. Only the war never came.
      const fighting = (event.type === 'war-start' || event.type === 'conflict-rise') && civilIn({ century: century, iso3: event.places[0], year: event.year }) > 0
      const said = fighting ? 'It never grew into a war.' : `${capital(insteadOf({ event: event, iso3: iso3, words: words }))}.`
      if (instead.length === 3 || instead.some(({ text }) => text.startsWith(said)) || instead.some(({ year }) => year === moment.year)) continue
      subject = `instead ${event.key}`
      const reader = readerIn({ year: moment.year, nth: 1, calm: calmIn(moment.year, figures(moment.year).income) }), kinds = reader.calm && atEase(moment.year) ? agesOf({ reader: reader, had: hadKinds, lands: landsOf({ setup: setup }), cast: cast, year: moment.year }) : []
      const own = take({ mine: kinds.flatMap(({ ways }) => ways.mine), rest: kinds.flatMap(({ ways }) => ways.rest) }, 'instead', moment.year, true), kind = kinds.find(({ ways }) => ways.mine.includes(own) || ways.rest.includes(own))?.kind
      if (kind !== undefined) hadKinds.add(kind)
      instead.push({ of: namedBy(event), year: moment.year, text: join([said, own]) })
    }
    subject = ''
    // 6. Fighting too short for an entry is told in passing, at the next one after its end or in the last lines.
    const late: string[] = []
    // What is still going on at the end is said there, and more than two of them are told in one sentence. Beside an early death, and in its year, nothing is said, so there only those count that an entry before it can still carry.
    const lastly = (soon ? moments.findLast((moment) => moment.year < end) : moments.at(-1))?.year ?? begin
    const passing = fights.filter((fight) => minor(fight) && fight.began !== null && fight.began >= begin && fight.began < end && (fight.over ?? Infinity) <= (soon ? lastly : end) && !chosen.some((entry) => entry.fight === fight))
    const settledBefore = (n: number | undefined): boolean => n !== undefined && past.has(n)
    const inPassing = (year: number, options: string[]): void => {
      const k = moments.findIndex((moment) => moment.year >= year)
      if (settledBefore(moments[k]?.n) || (soon && moments[k]?.year === end)) return
      const text = take(options, `passing ${year}`, year)
      if (k < 0) late.push(text); else moments[k].turn = join([text, moments[k].turn])
    }
    // Small fighting that has an entry for its beginning ends beside the next one.
    for (const { fight, event } of chosen) if (fight !== null && event.type === 'conflict-start' && event === fight.events[0] && minor(fight) && fight.over !== null && fight.over <= end && !chosen.some((other) => other.event === fight.end)) inPassing(fight.over, untilWhen({ place: place, began: event.year, over: fight.over, born: born, signed: fight.end?.detail === 'agreement' }))
    // Beside an early death there is no last line that could say it, so what outlasts the last entry is told where it begins.
    if (soon) for (const fight of fights) if (minor(fight) && fight.began !== null && fight.began >= begin && fight.began < lastly && (fight.over ?? Infinity) > lastly && !chosen.some((entry) => entry.fight === fight)) inPassing(fight.began, passingWords({ place: place, began: fight.began, over: null, now: moments.find((moment) => moment.year >= (fight.began ?? 0))?.year ?? end, born: born }))
    if (passing.length > 2) { const over = Math.max(...passing.map((fight) => fight.over ?? end)); inPassing(over, passingAll({ place: place, from: passing[0].began ?? begin, to: over, times: passing.length })) }
    else {
      // Two that end beside the same entry are told in one sentence.
      const host = (fight: Fight): number => moments.findIndex((moment) => moment.year >= (fight.over ?? fight.began ?? begin)), [one, two] = passing
      if (two !== undefined && host(one) === host(two)) { const over = Math.max(...passing.map((fight) => fight.over ?? end)); inPassing(over, passingAll({ place: place, from: Math.min(...passing.map((fight) => fight.began ?? begin)), to: over, times: 2 })) }
      else for (const fight of [...passing].sort((a, b) => (b.began ?? begin) - (a.began ?? begin))) { const began = fight.began ?? begin, over = fight.over ?? began; inPassing(over, passingWords({ place: place, began: began, over: fight.over, now: moments.find((moment) => moment.year >= over)?.year ?? end, born: born })) }
    }

    // 7. A catastrophe comes back once, some years later: beside an entry that can carry it, or in the last lines.
    const heavy = (k: number): boolean => chosen[k].grave !== null || grim.has(chosen[k].event.type) || chosen[k].event.type === 'coup'
    const unkept: Catastrophe[] = []
    /** The memories already told, without what they were of: nobody remembers two things in the same way. */
    const remembered = new Set<string>()
    for (const grave of graves.filter((entry) => entry.counts && entry.event !== null && !entry.last && entry.to < end)) {
      // What was remembered before the cut is not remembered again.
      if ([...past.values()].some((moment) => moment.year > grave.to && moment.turn.toLowerCase().includes(nameOf({ entry: grave, words: words, by: moment.year }).toLowerCase()))) continue
      const k = moments.findIndex((moment, k) => !settledBefore(moment.n) && moment.year >= Math.max(grave.to, grave.event?.year ?? 0) + 3 && moment.turn === '' && !heavy(k))
      if (k < 0) { unkept.push(grave); continue }
      const name = nameOf({ entry: grave, words: words, by: moments[k].year }), since = moments[k].year - Number(/\b(\d{4})\b/.exec(name)?.[1] ?? grave.to)
      const asked = { since: since, entry: grave, reader: readerIn({ year: moments[k].year, nth: 1, calm: false }), lands: landsOf({ setup: setup }) }, ways = memories({ name: name, ...asked }), blank = memories({ name: '§', ...asked })
      const under = new Map((['mine', 'rest', 'spill'] as const).flatMap((part) => (ways[part] ?? []).map((text, at): [string, string] => [text, shape((blank[part] ?? [])[at] ?? text)])))
      moments[k].turn = sayOne(amongThem({ ways: keepWays({ ways: ways, test: (text) => !remembered.has(under.get(text) ?? '') }), cast: cast, year: moments[k].year }), `memory ${grave.from}`, moments[k].year)
      remembered.add(under.get(moments[k].turn) ?? '')
      if (moments[k].turn === '') unkept.push(grave)
    }

    // 8. What had changed in the country's figures, said at the next moment that can carry it.
    let spare = 4
    for (const turn of turns) {
      if (cut !== null && turn.year < cut.year) continue
      const k = moments.findIndex((moment, k) => !settledBefore(moment.n) && moment.year >= turn.year && moment.year <= turn.year + 2 && moment.turn === '' && !heavy(k) && calmIn(moment.year, moment.figures.income))
      if (k < 0 || spare === 0) continue
      moments[k].turn = sayOne(turn.text(moments[k].year, (lines) => waysOf({ lines: lines, reader: readerIn({ year: moments[k].year, nth: 1, calm: true }), lands: landsOf({ setup: setup }) })), `turn ${turn.year}`, moments[k].year, true)
      if (moments[k].turn !== '') spare--
    }

    // 9. The years without an entry, and the last lines: what was not over, what is remembered, and the tables.
    /** The years whose entry is grave: a meeting moves to a year beside them, and what cannot move is told as the bare fact. */
    const grievous = new Set(moments.filter(({ n, text, how }) => grim.has(century.events[n].type) || dark.test(`${text} ${how}`)).map(({ year }) => year))
    const clearOf = ({ kind, year }: { kind: Occasion; year: number }): number => {
      if (!grievous.has(year) || !visits.has(kind)) return year
      const until = Math.min(end, (kind === 'withOthers' ? null : cast[kind === 'withSibling' ? 'sibling' : 'friend'].dies) ?? Infinity)
      return [1, -1, 2, -2, 3, -3].map((step) => year + step).find((near) => near > from + 1 && near < until && !grievous.has(near) && !hushed(near)) ?? year
    }
    const planned = occasionsOf({ cast: cast, kin: relatives }).map((one) => ({ ...one, year: clearOf(one) })).filter(({ year }) => year > from && year < end).sort((a, b) => a.year - b.year)
    // What was before the cut is told as it was. After it the people of this life go on with the luck they had.
    const ownBefore = like === null || cut === null ? [] : like.life.own.filter(({ year }) => year < cut.year)
    // In one life of three, a line on what the law of today does to whoever leaves a religion: in a year with nothing else in it, and before anything that could have changed that law.
    const law = soon || draws.uniform('leaving', own, 0) > 1 / 3 ? undefined : leaving[iso3], full = new Set([...moments, ...planned, ...ownBefore].map(({ year }) => year))
    const free = law === undefined || ownBefore.some(({ kind }) => kind === 'known') ? undefined : [2027, 2028, 2029, 2030].find((year) => year > from && year < end && year - born >= 18 && (cut === null || year >= cut.year) && !full.has(year) && !century.events.some((event) => rewrites.has(event.type) && event.year <= year && event.places.includes(iso3)))
    const quietWas = like === null || cut === null ? null : like.life.quiet, resumes = moments.find((moment) => quietWas !== null && moment.n > quietWas.after)
    const quiet = quietWas !== null && settledBefore(quietWas.after) && settledBefore(resumes?.n) ? quietWas : quietOf({ taken: [...planned.map(({ year }) => year), ...(free === undefined ? [] : [free])], from: Math.max(0, moments.findLastIndex((moment) => settledBefore(moment.n))), moments: moments, take: (options, key, year) => sayOne(amongThem({ ways: Array.isArray(options) ? { mine: options, rest: [] } : options, cast: cast, year: year }), key, year), reader: (year) => readerIn({ year: year, nth: 1, calm: true }), lands: landsOf({ setup: setup }), hushed: hushed, war: (year) => civil(year) === 2 || attacked(year), fighting: (year) => civil(year) === 1, hungry: hungry })
    /** What a line of somebody's own leaves at the end. Where somebody has died, what was left of them alive goes. */
    const leave = (kind: Occasion, after: string): void => {
      if (deaths.has(kind)) for (const line of [...traces.keys()]) if (!mourned.has(line) && !speaksOf({ text: line, cast: cast, year: end })) traces.delete(line)
      if (after !== '') { traces.set(after, null); if (deaths.has(kind)) mourned.add(after) }
    }
    for (const { kind, text, year } of ownBefore) {
      spend(text)
      if (kind === 'known') continue
      const dies = planned.find((other) => other.kind === kind && other.year === year)?.dies ?? null
      leave(kind, occasionIn({ kind: kind, cast: cast, reader: readerIn({ year: year, nth: 1, calm: true }), year: year, calm: true, bare: false, dies: dies === null ? null : { ...dies, mine: year - born }, words: words }).find((option) => option.text === text)?.after ?? '')
    }
    const ownAfter = planned.filter(({ kind, year }) => cut === null || (year >= cut.year && !(visits.has(kind) && ownBefore.some((other) => other.kind === kind && year - other.year < 4)))).map(({ kind, year, dies }): Own => {
      subject = `own ${kind}`
      const calm = !hushed(year) && !hungry(year) && civil(year) < 2 && !attacked(year) && !(grievous.has(year) && visits.has(kind))
      const options = occasionIn({ kind: kind, cast: cast, reader: readerIn({ year: year, nth: 1, calm: calm }), year: year, calm: calm, bare: grievous.has(year), dies: dies === null ? null : { ...dies, mine: year - born }, words: words }), left = soon ? options.filter(({ text }) => !lasting.test(text)) : options, among = left.length > 0 ? left : options
      const text = take({ mine: among.filter(({ turn }) => turn === 0).map(({ text }) => text), rest: [], spill: among.filter(({ turn }) => turn !== 0).sort((a, b) => a.turn - b.turn).map(({ text }) => text) }, `own ${kind}`, year), after = options.find((option) => option.text === text)?.after ?? ''
      leave(kind, after)
      return { year: year, age: year - born, kind: kind, text: text }
    }).filter(({ text }) => text !== '')
    subject = 'own known'
    const heard: Own[] = law === undefined || free === undefined ? [] : [take({ mine: [law.text], rest: [] }, 'own known', free, true)].filter((text) => text !== '').map((text) => ({ year: free, age: free - born, kind: 'known', text: text, source: law.source }))
    const ownOnes = [...ownBefore, ...ownAfter, ...heard].sort((a, b) => a.year - b.year)
    subject = ''
    const untold = graves.filter((grave) => grave.event === null && grave.counts && grave.kind !== 'famine')
    const open = end === stop ? [] : fights.filter((fight) => (fight.over ?? century.to + 1) > end && (fight.began ?? century.from) <= end && !untold.some((grave) => grave.fight === fight) && (fight.foe === null ? civil(end) > 0 : wasWar({ fight: fight, year: end }) && century.series.interstate[at(end)] === 2))
    const final = end === stop ? [] : changesBy({ year: end, calm: calmIn(end, figures(end).income), event: null, fight: null, here: false }).turns.map((options, k) => sayOne(options, `end ${k}`, end))
    const { ways: echoes, about: spoken, weighty } = echoesOf({ told: byWeight.filter(({ event }) => event.year < end).map(({ event, where, fight, grave }) => ({ event: event, where: where, over: fight === null || (fight.over !== null && fight.over <= end), war: fight !== null && wasWar({ fight: fight, year: end }), ended: fight?.over ?? null, lasted: fight === null ? 0 : Math.min(end, fight.over ?? end) - (fight.began ?? begin), close: fight === null || (fight.foe !== null ? reachOf({ century: century, setup: setup, iso3: iso3, foe: fight.foe, year: event.year }) !== 'away' : fight.wars.some((war) => reachesMost({ century: century, iso3: iso3, fight: fight, year: war.year }) || (knownFight(iso3)?.wide === true && fight.open))), grave: grave !== null, age: event.year - born })), words: words, birth: readerIn({ year: end, nth: 1, calm: true }), iso3: iso3, place: place, age: end - born, calm: calmIn(end, figures(end).income), dead: dies, able: figures(end).income >= bareBelow, snow: holds.snow(readerIn({ year: end, nth: 1, calm: true })) })
    const unsettled = [
      ...late,
      ...final,
      ...untold.map((grave) => `${capital(nameOf({ entry: grave, words: words, by: end }))} was not over. ${chance({ place: place, lived: grave.lived, last: false, what: 'the years of it that you knew', came: !dies })[0]}`),
      ...open.map((fight, k) => take(fight.foe !== null ? foeStill(words.names[fight.foe] ?? fight.foe) : !wasWar({ fight: fight, year: end }) ? (!fight.open && fight.began !== null && fight.began >= begin && !chosen.some((entry) => entry.fight === fight) ? fightingSince({ place: place, year: fight.began }) : fightingStill(place)) : civil(end) === 2 ? warStill(place) : warLeft(place), `open ${k}`, end)),
      ...(end !== stop && famines.some((famine) => famine.to > end || !famine.over) ? [`The famine in ${place} was not over.`] : []),
      ...(unkept.length > 0 ? [sayOne(behindYou(unkept.map((grave) => nameOf({ entry: grave, words: words, by: end }))), 'behind', end)] : []),
    ]
    // A life that has lost one of its entries has another last sentence, but where it ends in the same year of the same thing: there it keeps the one it had, while that still holds.
    const dealt = like === null || cut === null ? null : like.life, sameEnd = dealt !== null && dealt.last.year === end && dealt.last.why === why && dealt.fate?.cause === fate?.cause
    const endedOn = dealt !== null && (sameEnd || instead.length > 0) ? dealt.last.close : ''
    const close = closing({
      why: why, fate: fate, soon: soon, words: words, year: end, age: end - born, table: table, traces: [...traces.keys()].filter((line) => why !== 'end of the record' || !/\bto the end\b/.test(line)), left: leftBehind({ cast: cast, dead: dies, year: end, age: end - born, reader: readerIn({ year: end, nth: 1, calm: true }) }), today: century.from + 1 - born, lifeThen: lifeThen, born: born,
      plain: !calmIn(end, figures(end).income), echoes: echoes, weighty: weighty, about: (lines, more) => fittingNow({ lines: lines, reader: { ...readerIn({ year: end, nth: 1, calm: calmIn(end, figures(end).income) }), ...more } }),
      take: (options, key, year, spare) => { const ways = Array.isArray(options) ? { mine: options, rest: [] } : options; const possible = keepWays({ ways: ways, test: (line) => (mourned.has(line) || speaksOf({ text: line, cast: cast, year: year })) && (key !== 'closing' || sameEnd || !endedOn.includes(line)) }), kept = key === 'closing' && sameEnd ? [...possible.mine, ...possible.rest, ...(possible.spill ?? [])].find((line) => line !== '' && endedOn.includes(line)) : undefined; if (kept !== undefined) { spend(kept); return kept } return sayOne(possible, key, year, spare) },
    })
    // Beside a death that came too soon nothing else is said. Somebody who lives on tells the rest.
    const text = [...(soon ? [] : unsettled), close].join(' ')
    const after = afterOf()
    for (const [line, n] of traces) if (n !== null) spoken.set(line, n)
    return {
      born: born, iso3: iso3, seed: century.seed, telling: writeTelling({ choice: choice, moved: moved, out: out }), place: place, stopped: stop, first: { year: from, age: from - born, figures: firstFigures, text: opening, found: foundThen }, moments: moments, own: ownOnes, cast: cast, quiet: quiet, instead: instead,
      fate: fate, after: after,
      last: { year: end, age: end - born, why: why, figures: figures(end), text: text, close: close, others: others, about: [...new Set([...spoken].filter(([line]) => text.includes(line)).slice(0, 1).map(([, n]) => n).concat(unkept.flatMap((grave) => (grave.event === null ? [] : [grave.event.n]))))], own: [...traces].some(([line, n]) => n === null && close.includes(line)) }, course: course,
      three: threeOf({ chosen: byWeight }), gist: gistOf({ century: century, iso3: iso3, words: words, chosen: byWeight, quiet: !all.some((fight) => (fight.over ?? century.to) >= begin && (fight.began ?? century.from) <= end), begin: begin, end: end, first: firstFigures, last: figures(end), broken: end === stop, died: soon ? fate : null }),
    }
  }
}
/** Whether all that an entry said in another version of the future can still be said in this one: a war that now ends in another year is told anew. What the reader was doing depends on nobody. */
function holdsStill({ old, said, turns, looks }: { old: Moment; said: Said; turns: string[][]; looks: Ways[] }): boolean {
  const offered = new Set([...said.told.flat().flatMap(({ text, how = '' }) => [text, how]), ...said.then.flat(), ...turns.flat(), ...looks.flatMap(({ mine, rest }) => [...mine, ...rest])].flatMap((text) => sentencesOf({ text: text })))
  const year = Math.max(0, ...[...`${old.text} ${old.how} ${old.turn}`.matchAll(/\b(20\d\d|2100)\b/g)].map(([text]) => Number(text)))
  return sentencesOf({ text: `${old.text} ${old.how}` }).every((sentence) => offered.has(sentence)) && year <= old.year + 1
}
/** What a picture of these years marks. An epidemic counts from a million dead on. */
function marksIn({ century, iso3, words, years, fights }: { century: Century; iso3: string; words: Words; years: number[]; fights: Fight[] }): Mark[] {
  const wars = fights.flatMap((fight): Mark[] => { const at = years.filter((year) => isWar(fight) && wasWar({ fight: fight, year: year }) && (fight.over ?? Infinity) >= year && (fight.foe !== null || civilIn({ century: century, iso3: iso3, year: year }) === 2)); return at.length === 0 ? [] : [{ from: at[0], to: at[at.length - 1], kind: 'war', name: fight.foe === null ? 'civil war' : `war with ${words.names[fight.foe] ?? 'a neighbour'}` }] })
  const hungry = faminesOf({ century: century, iso3: iso3 }).filter((famine) => famine.to >= years[0] && famine.from <= years[years.length - 1]).map((famine): Mark => ({ from: Math.max(years[0], famine.from), to: Math.min(years[years.length - 1], famine.to), kind: 'war', name: 'famine' }))
  const single = century.events.filter(({ year }) => year >= years[0] && year <= years[years.length - 1]).flatMap((event): Mark[] => {
    const name = event.type === 'pandemic' && (event.size ?? 0) >= 1e6 ? 'epidemic' : event.type === 'nuclear-use' ? 'nuclear weapons' : event.type === 'takeover' && event.places.includes(iso3) ? 'seized' : event.type === 'coup' && event.places.includes(iso3) ? 'coup' : event.type === 'ai' && event.about === 'escape' ? 'AI escapes' : null
    return name === null ? [] : [{ from: event.year, to: event.year, kind: 'year', name: name }]
  })
  return [...wars, ...hungry, ...single].sort((a, b) => a.from - b.from)
}
/** An event by its name, in any version of a future: one key can stand for a fight that flares up in one version and dies down in another. */
export const namedBy = (event: Happening): string => `${event.key} ${event.type} ${event.about ?? ''}`
/** What leaves nothing to be told in its place: an end, a lull, a story of the country or an invention that only moved. */
const unspoken = new Set<Happening['type']>(['conflict-end', 'conflict-cool', 'interstate-end', 'thread', 'technology', 'scheduled', 'scheduled-off', 'move', 'power-changes', 'warming', 'shortage'])
/** The years of a life that belong to it alone. */
function occasionsOf({ cast, kin }: { cast: Cast; kin: Kin[] }): { kind: Occasion; year: number; /** The one who dies in it, and whether that life has been read. */ dies: { fate: Fate; read: boolean } | null }[] {
  type Planned = ReturnType<typeof occasionsOf>
  const read = (role: Kin['role']): Kin | null => kin.find((other) => other.role === role) ?? null, plain = (kind: Occasion, year: number | null | undefined): Planned => (year == null ? [] : [{ kind: kind, year: year, dies: null }])
  const dead = (kind: Occasion, who: { dies: number | null; fate: Fate | null } | null, known = kin.some((other) => other.role === kind)): Planned => (who === null || who.dies === null || who.fate === null ? [] : [{ kind: kind, year: who.dies, dies: { fate: who.fate, read: known } }])
  const there = ({ who, year }: Cast['meets'][number]): boolean => who === 'others' || ((cast[who].dies ?? Infinity) > year && cast[who].born + 16 <= year)
  return [
    ...(cast.parent === null ? [...dead('mother', cast.mother), ...dead('father', cast.father)] : dead('parent', cast.parent)), ...dead('sibling', cast.sibling), ...dead('friend', cast.friend), ...dead('child', cast.child, kin.some(({ role }) => ['daughter', 'son', 'child'].includes(role))), ...dead('grandmother', read('grandmother')), ...dead('grandfather', read('grandfather')),
    ...cast.meets.filter(there).flatMap(({ who, year }) => plain(who === 'sibling' ? 'withSibling' : who === 'friend' ? 'withFriend' : 'withOthers', year)),
    ...plain('wedding', cast.wedding), ...plain('birth', cast.child?.born), ...(read('grandchild') === null ? [] : plain('grandchild', cast.child?.heir)),
  ]
}
/** News of killing, cutting, hunger or poison, in whatever story of a country it stands. Nothing of the reader's stands beside it. */
export const dark = /\b(kill(s|ed|ings?)?|massacred?s?|mutilat\w+|circumci\w+|famines?|starv\w+|poison\w*|raped?|rapists?|murder\w*|execut(ed|ions?)|hanged|tortur\w*|genocid\w*|slaves?|slavery|enslaved|dead(?! Sea)|died|deaths?|graves?|bodies|drown\w*|disappeared|bomb\w*|landmines?|hunger|shootings?|stillborn|suicides?|orphans?|trafficked|coffins?|stoned|lynch\w*|kidnap\w*|abduct\w*|prison camps?)\b|\bcutting\b(?=.*\b(girl|wom[ae]n|genital|crime))|\b(girls?|wom[ae]n)\b.*\bbeen cut\b|\bcut\b(?=[^.]*\b(girls|daughters)\b)|child marriage|married (as|before)[^.]*(girl|child|eighteen)/i
/** A line that looks years ahead is not said to somebody whose life is told for two more. */
const ahead = /for (some |many )?years after|ever since|has not|have not|never|\bstill\b|[Ll]ong after|For a long time|the next night|the winter|in the spring|By the second year/
/** The same for somebody whose life is cut short: nothing is told as if they were looking back on it from far away. */
const lasting = new RegExp(`${ahead.source}|\\bnow\\b|\\byears\\b|You remember|you remember|later|to this day|\\bhave it\\b`)

/** The subjects a telling can leave out, each with its number: the country's own stories first, then what every country hears of, then the stories next door. */
const numbered = new WeakMap<Words['threads'], Map<string, Map<string, number>>>()
function subjectsOf({ iso3, borders, words }: { iso3: string; borders: string[]; words: Words }): Map<string, number> {
  const kept = numbered.get(words.threads) ?? new Map<string, Map<string, number>>(), known = kept.get(iso3)
  numbered.set(words.threads, kept)
  if (known) return known
  const threads = Object.keys(words.threads), of = (id: string): string[] => threads.filter((thread) => thread.startsWith(`${id}:`))
  const made = new Map([...of(iso3), ...Object.keys(words.divides).filter((id) => id.startsWith(`${iso3}:`)), ...Object.keys(words.technologies), ...Object.keys(words.scheduled), ...Object.keys(words.hazards), ...borders.flatMap(of)].slice(0, base * base).map((id, k): [string, number] => [id, k]))
  kept.set(iso3, made)
  return made
}

/**
 * The order in which the events of a whole record are told in a country: the weightiest first, spread over the years and not all of one kind. It is the same for everybody
 * who lives there, so that of two people of one country in one future the one with more room is told what the other is told, and more.
 */
function rankOf({ entries, span, words }: { entries: Entry[]; span: number; words: Words }): Map<number, number> {
  const rank = new Map<number, number>(), room = Math.max(1, span / 18)
  const left = new Map(entries.map((entry) => [entry, { value: entry.weight, gap: span + 4 }]))
  const kindOf = ({ event }: Entry): string | undefined => words.threads[event.about ?? '']?.kind
  const place = (entry: Entry): void => {
    left.delete(entry)
    rank.set(entry.event.n, rank.size)
    for (const [other, state] of left) {
      state.gap = Math.min(state.gap, Math.abs(other.event.year - entry.event.year))
      const both = entry.event.type === 'thread' && other.event.type === 'thread'
      if (!both && family(other.event) === family(entry.event)) state.value *= entry.event.type === 'technology' || entry.event.type === 'scheduled' ? 0.86 : 0.75
      if (both) state.value *= kindOf(other) === kindOf(entry) ? 0.85 : 0.97
      if (other.where === 'near' && entry.where === 'near') state.value *= 0.8
    }
  }
  for (const entry of entries) if (entry.must) place(entry)
  while (left.size > 0) {
    let best: Entry | null = null, strongest = -1
    for (const [entry, { value, gap }] of left) { const pull = value * (0.3 + 0.7 * Math.min(1, gap / (room * 1.15))) * (gap === 0 ? 0.35 : 1); if (pull > strongest) { best = entry; strongest = pull } }
    if (best === null) break
    place(best)
  }
  return rank
}

/** The entries of a life: all of the gravest, and enough of the rest to make between ten and eighteen, in the order of the country. Few years left hold fewer. */
function chooseFrom({ reach, rank, span, born, iso3, words, dies, kept }: { reach: Entry[]; iso3: string; rank: Map<number, number>; span: number; born: number; words: Words; /** Whether the life ends in a death. */ dies: boolean; /** Whether the same life told it in another version of the future. */ kept: (entry: Entry) => boolean }): Entry[] {
  const chosen = reach.filter((entry) => entry.must || kept(entry))
  const usual = Math.round(span < 9 ? 4 + span * 0.7 : clamp(9 + span * 0.12, 10, 18)), wanted = Math.max(usual, Math.min(chosen.length + 5, 24))
  const light = ({ event }: Entry): boolean => isLight({ event: event, iso3: iso3, words: words })
  const allowed = (entry: Entry): boolean => {
    const { event, where } = entry
    if (light(entry) && chosen.filter(light).length >= fewLight) return false
    const alike = chosen.filter((other) => other.event.type === event.type), kin = alike.filter((other) => other.event.about === event.about)
    if (alike.filter((other) => !other.must).length >= (most[event.type] ?? 99)) return false
    if (['hazard', 'shortage', 'scheduled', 'technology', 'thread'].includes(event.type) && kin.length > 0) return false
    if (event.type === 'move' && (kin.length > 1 || alike.length > 2)) return false
    // A child is not asked who won.
    if (event.type === 'power-changes' && event.year - born < 16) return false
    // One neighbour's war or coup is told once, and no more than two of a kind.
    if (where === 'near' && event.type !== 'thread') { const beyond = alike.filter((other) => other.where === 'near'); return beyond.length < 2 && !beyond.some((other) => other.event.places[0] === event.places[0]) }
    return true
  }
  const left = reach.filter((entry) => !chosen.includes(entry)).sort((a, b) => (rank.get(a.event.n) ?? Infinity) - (rank.get(b.event.n) ?? Infinity))
  for (const entry of left) {
    if (chosen.length >= wanted) break
    if (chosen.includes(entry) || !allowed(entry)) continue
    chosen.push(entry)
    // Fighting told from its start is told to its end.
    const ends = entry.event.type === 'conflict-start' && entry.where === 'here' ? left.find((other) => other.event === entry.fight?.end) : undefined
    if (ends && !chosen.includes(ends)) chosen.push(ends)
  }
  chosen.sort((a, b) => a.event.n - b.event.n)
  while (dies && chosen.length > 4 && light(chosen.at(-1)!) && !chosen.at(-1)!.must && !kept(chosen.at(-1)!)) chosen.pop()
  return chosen
}
/** How much light news a whole life holds. */
const fewLight = 4

/** Somebody whose birth the record of this future does not reach. */
function unborn({ person, century, place, stop, figures, well }: { person: Person; century: Century; place: string; stop: number; figures: Figures; well: number }): Life {
  const { born, iso3 } = person
  const early = born === stop ? 'the year you were to be born' : `${yearsOf(born - stop)} before you were to be born`
  return {
    born: born, iso3: iso3, seed: century.seed, telling: '', place: place, stopped: stop, moments: [], own: [], cast: null, quiet: null, instead: [], fate: null, after: null, three: [], gist: 'A record that stops before your birth', course: { income: [Number(figures.income.toPrecision(3))], life: [Number(figures.life.toPrecision(3))], well: [well], marks: [] },
    first: { year: born, age: 0, figures: figures, found: '', text: `The history of this future breaks off here, ${early}. In the last full year it holds, half the people of ${place} lived on less than ${dollars(figures.income)} a day, and ${Math.round(figures.safe * 100)} people in a hundred felt safe walking alone at night.` },
    last: { year: born, age: 0, why: 'the record breaks off', figures: figures, text: 'You were to be born that year, and this history does not reach it.', close: 'You were to be born that year, and this history does not reach it.', others: '', about: [], own: false },
  }
}
/** Somebody who does not live to be sixteen. It is said in one line, without an age and without a cause, and nothing else is told. */
function cutShort({ person, century, place, table, fate, from, figures, well }: { person: Person; century: Century; place: string; table: Table; fate: Fate; from: number; figures: Figures; well: number }): Life {
  const { born, iso3 } = person, text = tooSoon({ table: table, born: born, place: place, today: century.from + 1 }), edge = { year: from, age: from - born, figures: figures, text: text, found: '' }
  return {
    born: born, iso3: iso3, seed: century.seed, telling: '', place: place, stopped: century.stopped, moments: [], own: [], cast: null, quiet: null, instead: [], fate: fate, after: null, three: [], gist: 'A short life', course: { income: [Number(figures.income.toPrecision(3))], life: [Number(figures.life.toPrecision(3))], well: [well], marks: [] },
    first: edge, last: { ...edge, why: 'dies a child', close: text, others: '', about: [], own: false },
  }
}
/** How near a war with another state comes: fought where people of this country live, sent by air from a state that is not beside it, or fought a long way off or in the smaller of the two. */
function reachOf({ century, setup, iso3, foe, year }: { century: Century; setup: Setup; iso3: string; foe: string; year: number }): Scene['home'] {
  if (!atHome({ setup: setup, iso3: iso3, foe: foe })) return 'away'
  const people = (place: string): number => century.series.pop[(year - century.from) * century.ids.length + century.ids.indexOf(place)] ?? 0
  return !besideEachOther({ setup: setup, a: iso3, b: foe }) ? 'air' : people(iso3) > 3 * people(foe) ? 'away' : 'here'
}
/** What a war with another state is to a country: by where it is fought, and by the share of the country that it kills from its first year to its last. A long way off and with few dead, it stands below whatever reached every street. */
const nearness: Record<Scene['home'], number> = { here: 104, air: 74, away: 38 }
function weightOf({ century, setup, iso3, fight, foe, year }: { century: Century; setup: Setup; iso3: string; fight: Fight; foe: string; year: number }): number {
  return nearness[reachOf({ century: century, setup: setup, iso3: iso3, foe: foe, year: year })] + 13 * Math.log10(1 + lostIn({ century: century, iso3: iso3, fight: fight }) * 2e5)
}
/** From this share of a country on, one in twenty thousand, most people know of somebody who was killed. */
const manyDead = 5e-5
/** The share of a country that its fighting has killed in the years of one war. */
function lostIn({ century, iso3, fight }: { century: Century; iso3: string; fight: Fight }): number {
  const at = (year: number): number => (year - century.from) * century.ids.length + century.ids.indexOf(iso3), from = Math.max(century.from, fight.began ?? century.from), to = Math.min(fight.over ?? century.to, century.stopped ?? century.to, century.to)
  return Array.from({ length: Math.max(1, to - from + 1) }, (_, k) => century.series.killed[at(from + k)] ?? 0).reduce((sum, dead) => sum + dead, 0) / Math.max(1, century.series.pop[at(from)] ?? 1)
}
/** Two states with no border between them, or of very different size, fight where the smaller one is. The neighbours of the larger see nothing of it. */
function farFrom({ century, setup, event, id }: { century: Century; setup: Setup; event: Happening; id: string }): boolean {
  const other = ['interstate-war', 'interstate-rise', 'interstate-end', 'clash'].includes(event.type) ? event.places.slice(0, 2).find((place) => place !== id) : undefined
  if (other === undefined) return false
  const people = (place: string): number => century.series.pop[(event.year - century.from) * century.ids.length + century.ids.indexOf(place)] ?? 0
  return people(id) > people(other) * (besideEachOther({ setup: setup, a: id, b: other }) ? 3 : 1)
}
/** The war inside a neighbouring country, or between two others, that an event belongs to. */
function fightAbroad({ century, setup, event }: { century: Century; setup: Setup; event: Happening }): Fight | null {
  return event.type === 'conflict-end' ? (fightsOf({ century: century, setup: setup, iso3: event.places[0] }).find((fight) => fight.events.includes(event)) ?? null) : null
}

/** The fights already under way when the reader comes to the country, and a famine older than the reader. */
function underway({ iso3, first, place, words, fights, famine, nextTo, born, from, begin, civil, next }: { iso3: string; /** Whether the reader was there when the record begins. */ first: boolean; place: string; words: Words; fights: Fight[]; /** A famine older than the reader, and the share of the country that lived through the rest of it. */ famine: { famine: Famine; lived: number } | undefined; nextTo: (foe: string) => boolean; born: number; from: number; begin: number; civil: number; next: number }): { ways: string[] | Ways; /** What is added to any of them. */ more: string }[] {
  const names = (list: Fight[]): string => list.map((fight) => words.names[fight.foe ?? ''] ?? fight.foe).join(' and with ')
  const under = fights.filter((fight) => (fight.over ?? 9999) >= from && (fight.began ?? 0) < begin), older = (fight: Fight): string => (born === from && (fight.began ?? 0) < born ? ' It was older than you were.' : '')
  const home = under.filter((fight) => fight.foe === null).at(-1), rose = home?.wars.find((war) => war.year >= from && war.year < begin)
  const during = (fight: Fight): boolean => fight.open || (fight.wars[0] !== undefined && fight.wars[0].year < from)
  const abroad = under.filter((fight) => fight.foe !== null && during(fight)), joined = under.filter((fight) => fight.foe !== null && !during(fight) && fight.wars[0] !== undefined && fight.wars[0].year < begin)
  // Shooting on a border dies down without an event, so only what is recent is said to be going on.
  const shooting = under.filter((fight) => fight.foe !== null && !abroad.includes(fight) && !joined.includes(fight) && nextTo(fight.foe) && (fight.began ?? from) >= from - 1)
  const over = (fight: Fight): string => (fight.over !== null && fight.over < begin ? ` It ended in ${fight.over}.` : '')
  const about = (fight: Fight): string => { const feud = localOf({ words: words, iso3: iso3 }).divides?.[fight.about ?? '']; return feud ? `, over ${feud.over}` : '' }
  // What was being fought when the record begins has a name and a place. To somebody born later it is older than they are.
  const named = home?.began === null ? knownFight(iso3) : null, since = named !== null && !first ? ` It had begun in ${named.since}, in ${named.where}.` : ''
  return [
    ...(home ? [civil === 2 ? { ways: first && named ? namedAt(named) : warThere, more: `${since || older(home)}${from < begin - 1 && next === 1 ? ` By ${from + 1} it had cooled.` : ''}${over(home)}` }
      : civil === 1 ? { ways: first && named ? namedAt(named) : fightingThere, more: `${since || older(home)}${rose ? ` In ${rose.year} it became a war.` : ''}${over(home)}` }
      : { ways: rose ? [`In ${home.began ?? from} a war began inside the country${about(home)}.`] : [`In ${home.began ?? from} fighting began in part of the country${about(home)}.`, `In part of ${place} fighting broke out in ${home.began ?? from}${about(home)}.`], more: over(home) }] : []),
    ...(abroad.length > 0 ? [{ ways: warWith(names(abroad)), more: abroad.length === 1 ? over(abroad[0]).replace(' It ended', ' That war ended') : abroad.filter((fight) => over(fight)).map((fight) => ` The war with ${names([fight])} ended in ${fight.over}.`).join('') }] : []),
    ...(joined.length > 0 ? [{ ways: warCame({ foe: names(joined), year: joined[0].wars[0].year }), more: joined.length === 1 ? over(joined[0]).replace(' It ended', ' That war ended') : '' }] : []),
    ...(shooting.length > 0 && abroad.length + joined.length === 0 ? [{ ways: shotsAt(words.names[shooting[0].foe ?? ''] ?? 'a neighbour'), more: '' }] : []),
    ...(famine ? [{ ways: [`There was a famine in the country, older than you were.${famine.famine.over ? ` It ended ${famine.famine.to === born ? 'the same year' : `in ${famine.famine.to}`}.` : ''} ${chance({ place: place, lived: famine.lived, last: false, what: 'the years of it that you knew' })[0]}`], more: '' }] : []),
  ]
}

/** The facts of today that stand behind an event, the closest first. */
function factsBehind({ event, century, words, iso3 }: { event: Happening; century: Century; words: Words; iso3: string }): FactRef[] {
  const note = noteOf({ event: event, century: century, words: words })
  const odds = (id: string, file: string): FactRef => ({ id: id, file: file, kept: 'odds' })
  const place = event.places[0] ?? iso3
  // A quarrel may stand in the file of either country, so both are asked for below.
  const refs: FactRef[] = note.fact && !note.fact.id.startsWith('with:') ? [{ ...note.fact, kept: 'facts' }] : []
  switch (event.type) {
    case 'interstate-war': case 'interstate-rise': case 'interstate-end': case 'clash': case 'nuclear-use': refs.push(odds(`with:${event.places[1]}`, place), odds(`with:${place}`, event.places[1])); break
    case 'conflict-start': case 'war-start': case 'conflict-rise': case 'conflict-end': case 'conflict-cool': refs.push(odds('fighting', place)); break
    case 'coup': case 'coup-failed': case 'democracy-falls': case 'democracy-rises': case 'uprising': case 'takeover': case 'power-changes': case 'election': refs.push(odds('freedom', place)); break
    case 'slump': if (event.places.length > 0) refs.push(odds('growth', place)); else refs.push(odds('growth', iso3)); break
    case 'shortage': if (event.detail !== 'harvest') refs.push(odds(`shortage:${event.about}`, 'world')); break
  }
  return refs
}

function quietOf({ taken, from, moments, take, reader, lands, hushed, war, fighting, hungry }: { /** The years with a line of the reader's own: no silence reaches over them. */ taken: number[]; /** The entry before which every silence has been told already. */ from: number; moments: Moment[]; take: (options: string[] | Ways, key: string, year: number) => string; reader: (year: number) => Reader; lands: Lands; hushed: (year: number) => boolean; war: (year: number) => boolean; fighting: (year: number) => boolean; hungry: (year: number) => boolean }): Life['quiet'] {
  let widest = 0, after = -1
  for (let k = from + 1; k < moments.length; k++) if (moments[k].year - moments[k - 1].year > widest && !taken.some((year) => year > moments[k - 1].year && year < moments[k].year)) { widest = moments[k].year - moments[k - 1].year; after = k - 1 }
  if (widest < 6) return null
  const { year, n } = moments[after], between = Array.from({ length: widest - 1 }, (_, k) => year + k + 1)
  const text = take(quietWords({ years: widest, reader: reader(year), lands: lands, war: between.filter(war).length, fighting: between.filter(fighting).length, hungry: between.filter(hungry).length, grave: hushed(year) || hushed(year + 1) }), 'quiet', widest)
  return text === '' ? null : { after: n, text: text }
}

/** The catastrophes of a life that no later entry has come back to. */
function behindYou(names: string[]): string[] {
  const all = `${names.slice(0, -1).join(', ')}${names.length > 1 ? ' and ' : ''}${names[names.length - 1]}`
  return [`You had lived through ${all}.`, `${capital(all)} ${names.length > 1 || all.includes('bombs') ? 'were' : 'was'} behind you.`, `You were one of the people who remembered ${all}.`, `You had been there for ${all}.`, `People asked you about ${all}, and you answered.`]
}
const fittingNow = ({ lines, reader }: { lines: readonly Line[]; reader: Reader }): Ways => dealtOut({ lines: lines, birth: reader, fits: (line) => fits({ line: line, reader: reader }), say: ([, , text]) => filled({ text: text, reader: reader }) })
/** The last lines: in plain words when the life ends or how far the record goes, and then what stayed of the weightiest thing in it, or what anybody leaves behind. After a death that came too soon there is no second sentence. */
function closing({ why, fate, soon, words, year, age, table, traces, left, today, lifeThen, born, plain, echoes, weighty, about, take }: { why: Life['last']['why']; fate: Fate; soon: boolean; words: Words; year: number; age: number; table: Table; traces: string[]; /** What anybody leaves to those who are still there. */ left: Ways; today: number; lifeThen: number | null; born: number; plain: boolean; /** What this life held, in the words of its end, and whether something in it leaves no room for anything else. */ echoes: Ways; weighty: boolean; /** The lines that fit this reader at the end. */ about: (lines: readonly Line[], more: Pick<Reader, 'given' | 'hundred'>) => Ways; take: (options: string[] | Ways, key: string, year: number, spare?: boolean) => string }): string {
  if (why === 'the record breaks off') return take(brokenOff({ age: age }), 'closing', year)
  const lead = take(why === 'end of the record' ? printed({ age: age, left: Math.max(1, Math.round(table.left(age))) }) : dyingOf({ fate: fate, words: words }), 'ends', year)
  if (soon) return lead
  const one = Math.round(1 / Math.max(1e-6, table.hundred)), then = lifeThen === null ? 0 : Math.round(lifeThen)
  const general = why === 'end of the record' ? about(goesOn, {}) : today >= 90 ? { mine: outlasted, rest: [] } : mapWays({ ways: about(ends, { given: !plain && lifeThen !== null && age - lifeThen >= 6, hundred: !plain && one <= 60 && one >= 2 && born + 100 <= 2100 && age < 98 }), by: (text) => text.replaceAll('{then}', String(then)).replaceAll('{One}', one === 2 ? 'Every second person' : `One in ${inWords(one)} of those`) })
  // The last sentence is about something that happened in this life. Where nothing did, it is about somebody in it, or what anybody could end on.
  const mine = weighty && echoes.mine.length > 0 ? echoes.mine : [...traces, ...echoes.mine]
  return `${lead} ${take(mine.length > 0 ? together({ mine: mine, rest: echoes.rest }, { ...left, mine: [], rest: left.mine }) : together(left, general), 'closing', year)}`
}

/** The three moments that go on a card, in the order they came: the best of the country's own stories and the two weightiest things of different kinds. Beside a catastrophe there is no story. */
function threeOf({ chosen }: { chosen: Entry[] }): number[] {
  const story = chosen.some(({ grave, event, where }) => grave !== null || (event.type === 'famine' && where === 'here')) ? undefined : (chosen.find(({ event }) => event.type === 'thread') ?? chosen.find(({ event }) => event.type === 'technology' || event.type === 'scheduled'))
  const three = story ? [story.event] : []
  // A war that stayed a long way off is not one of them while anything else is left.
  for (const { event, fight, where, weight } of chosen) if (three.length < 3 && !(where === 'here' && fight !== null && fight.foe !== null && weight < 60) && !three.some((other) => family(other) === family(event))) three.push(event)
  for (const { event } of chosen) if (three.length < 3 && !three.includes(event)) three.push(event)
  return three.sort((a, b) => a.n - b.n).map((event) => event.n)
}

/** A few words for a whole life, to tell one future from the next. It counts what the life tells and nothing else. */
function gistOf({ century, iso3, words, chosen, quiet, begin, end, first, last, broken, died }: { /** A death told as an early one. */ died: Fate | null; century: Century; iso3: string; words: Words; chosen: Entry[]; quiet: boolean; begin: number; end: number; first: Figures; last: Figures; broken: boolean }): string {
  const mine = chosen.filter((entry) => entry.where === 'here')
  const count = (type: Happening['type']): number => mine.filter(({ event }) => event.type === type).length
  const has = (type: Happening['type'], test: (event: Happening) => boolean = () => true): boolean => chosen.some(({ event }) => event.type === type && test(event))
  const lostTo = (how: 'ousted' | 'taken'): boolean => mine.some(({ event }) => { const ending = endingOf({ event: event }); return ending?.how === how && ending.loser === iso3 })
  const parts: [number, string][] = []
  if (died !== null && died.cause !== 'illness') return `${died.cause === 'war' || died.cause === 'bomb' || died.cause === 'disaster' ? 'Killed' : 'Dead'} in ${causeIn({ fate: died, words: words })} at ${died.age}`
  if (died !== null) parts.push([300, `a life of ${died.age} years`])
  const fought = [...new Set(mine.flatMap(({ fight, event }) => (fight && wasWar({ fight: fight, year: end }) && event.type !== 'clash' && !fight.events.some(({ detail }) => detail === 'alarm') ? [fight] : [])))]
  const civil = fought.filter((fight) => fight.foe === null), foreign = fought.filter((fight) => fight.foe !== null)
  /** Whether one of the wars with other states came anywhere near. */
  const close = mine.some(({ fight, weight }) => fight !== null && foreign.includes(fight) && weight > 60)
  const begun = (fights: Fight[]): boolean => !mine.some(({ event, fight }) => fight === fights[0] && event === fight?.end) || mine.some(({ event, fight }) => fight === fights[0] && wars.has(event.type))
  const plagues = chosen.filter(({ event }) => event.type === 'pandemic'), dire = plagues.some(({ grave }) => grave !== null)
  if (broken) parts.push([200, 'no last page'])
  if (has('nuclear-use')) parts.push([120, 'the bomb'])
  if (has('ai', (event) => event.about === 'escape')) parts.push([118, 'machines that would not stop'])
  if (count('takeover') > 0) parts.push([110, 'power seized with machines'])
  if (lostTo('taken')) parts.push([116, 'the end of a republic'])
  if (lostTo('ousted')) parts.push([112, 'a government from abroad'])
  if (plagues.length > 0) parts.push([dire ? 108 : 55, plagues.length === 1 ? (dire ? 'a great epidemic' : 'an epidemic') : `${inWords(plagues.length)} epidemics`])
  if (count('famine') > 0) parts.push([104, count('famine') === 1 ? 'a famine' : `${inWords(count('famine'))} famines`])
  if (civil.length > 0) parts.push([100, civil.length > 1 ? `${inWords(civil.length)} civil wars` : begun(civil) ? 'a civil war' : 'the end of a civil war'])
  if (foreign.length > 0) {
    const foes = [...new Set(foreign.map((fight) => fight.foe ?? ''))], foe = words.names[foes[0]] ?? foes[0]
    parts.push([close ? 96 : 52, foreign.length === 1 ? `${begun(foreign) ? 'a war' : 'the end of the war'} with ${foe}` : foes.length === 1 ? `${inWords(foreign.length)} wars with ${foe}` : `${inWords(foreign.length)} wars with other states`])
  }
  if (count('coup') > 0) parts.push([90, count('coup') === 1 ? 'a coup' : `${inWords(count('coup'))} coups`])
  if (count('uprising') > 0) parts.push([80, 'a full square'])
  if (mine.some(({ event }) => event.type === 'conflict-end' && event.detail === 'agreement')) parts.push([70, 'a peace signed'])
  const struck = mine.filter(({ event }) => event.type === 'hazard' && (event.size ?? 0) >= 1000)
  if (struck.length > 0) parts.push([92, struck.some(({ event }) => /earthquake/i.test(words.hazards[event.about ?? '']?.kind ?? '')) ? 'a great earthquake' : 'a great disaster'])
  const times = last.income / first.income
  if (times >= 20) parts.push([60, `from ${dollars(first.income)} a day to ${dollars(last.income)}`])
  else if (times >= 2.5) parts.push([times >= 7 ? 98 : 60, `${inWords(Math.round(times))} times richer`])
  else if (times < 0.9) parts.push([88, 'poorer than it began'])
  else if (times < 1.25 && end - begin > 15) parts.push([66, 'hardly richer'])
  if (count('democracy-falls') > 0) parts.push([50, 'less freedom'])
  if (count('democracy-rises') > 0) parts.push([48, 'more freedom'])
  if (has('warming', (event) => event.size === 3)) parts.push([46, 'three degrees'])
  if (quiet && count('coup') + count('democracy-falls') + struck.length + count('famine') + count('nuclear-use') + chosen.filter(({ grave }) => grave !== null).length === 0) parts.push([45, 'a quiet country'])
  const story = count('famine') > 0 ? undefined : chosen.filter(({ event }) => event.type === 'thread' && event.places[0] === iso3).map(({ event }) => words.threads[event.about ?? '']?.title ?? '').find((title) => /^(A|An|The) /.test(title) && title.length <= 28)
  parts.sort((a, b) => b[0] - a[0])
  const text = [...parts.slice(0, story ? 1 : 2).map(([, part]) => part), ...(story ? [story[0].toLowerCase() + story.slice(1)] : [])].join(', ')
  return text ? capital(text) : 'An ordinary life'
}
