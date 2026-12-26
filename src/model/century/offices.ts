import type { Draws } from './draws.ts'
import { hungerOf, inWords, nth, numberOf } from './measure.ts'
import type { Arc, Grave, Item } from './plan.ts'
import type { Century, Happening } from './setup.ts'
import { daily } from './subject.ts'
import { type Telling } from './telling-code.ts'

/**
 * Who tells a history that nobody wrote by hand: a small office somewhere, a taxi driver, a class of ten-year-olds, chosen by the number of the future. They speak on the first page,
 * once in every decade and on the last page, and what they say there follows from what the record holds for their own country.
 * The sentences stand in the country's telling file, under `office`. A line may have several lines of its own: `\n` begins one in the same voice, `\n\t` one in another.
 */

/**
 * What an office can speak of in a decade, and how many versions of it a file holds. `thread` is the one thing it follows through the whole book, in steps that
 * stand in their order: its object, a decision about it, what became of it. The first page says what is at stake (`stake`).
 * `richer`, `healthier` and `poorer` are how ordinary life there changed: the first two of them when the country produces twice as much for each person and when nobody has to work any more.
 * `far`, `hungry`, `strike` and `seized` are what an office sees of a war, a famine, a nuclear weapon and a stolen country that are not its own.
 * What happens in its own country is told first, and each kind of it has its scenes: `uprising`, `coup` and the later ones (`coups`), the end of free votes and their return (`shut`, `open`),
 * a government that another state put in office (`ousted`), a country taken by a few with machines (`taken`), a famine (`lean`) and a treaty that the country had waited for (`treaty`).
 */
export const moments = { war: 2, again: 1, still: 2, abroad: 1, peace: 2, epidemic: 2, dark: 1, after: 2, far: 2, hungry: 2, strike: 1, seized: 1, lean: 1, uprising: 1, coup: 1, coups: 1, shut: 2, open: 2, ousted: 1, taken: 1, treaty: 1, desks: 1, robots: 1, slump: 1, heat: 1, more: 2, fewer: 2, richer: 2, healthier: 1, poorer: 1, plain: 4, thread: 6 } as const
export type Moment = keyof typeof moments
export const endings = ['end good', 'end war', 'end grave', 'end broken'] as const
/** `thread more` is a second thing that an office follows, and `stake more` what is at stake in it: a history has the one or the other. */
export type Part = 'opening' | 'stake' | 'stake more' | 'thread more' | Moment | (typeof endings)[number]
/** What an office says, with the titles a history may take from it. `after`: it goes on from another line, “war 2” being the second of those on a war, and is said only where that one was. */
export type Line = { text: string; titles: string[]; after?: string; /** How a last page ends. */ kind?: Close; when?: When }
/** In which years a step of a thread can be told, since people grow old: the first and the last of them, and how many years at least and at most after another step, which has then been told. */
export type When = { from?: number; to?: number; since?: [step: number, least: number, most: number] }
/** The ways in which a history can end: on the last evening, in the middle of something, on some other day of the year, in the hand of whoever comes next, with the last entry alone, or with a look at the rest of the world. */
export const closes = ['evening', 'midway', 'ordinary', 'successor', 'entry', 'world'] as const
export type Close = (typeof closes)[number]
export type Office = { name: string; lines: Partial<Record<Part, Line[]>> }
/** The number an office counts, and what in the record moves it. It is the office's own invention, moved by the country's people, births or income or by the warming of the Earth. */
type Count = { base: number } & ({ of: 'people' | 'births' | 'income'; power?: number } | { of: 'warming'; slope: number; date?: true })
/** `since` is the year in which the war of 2025 began. Where war is likely (`torn`), hunger (`lean`, with how many lines) or more than one coup (`coups`), the file holds more lines for it. `treaty` is the thread of the country that ends an old war or quarrel. */
/** `heir`: the step of the thread after which a woman keeps the office that a man had kept. Its lines say {he}, {his} and {him}. */
export type Seat = { iso3: string; count?: Count; since?: number; torn?: true; lean?: 1 | 2; coups?: true; treaty?: string; heir?: number; /** Somebody who talks, writes letters or acts, where the others keep the log of an office. */ speaks?: true }

/** Neighbouring numbers get tellers on different continents, and every third one speaks instead of keeping a log. */
export const seats: Seat[] = [
  { iso3: 'JPN', count: { of: 'warming', base: 22, slope: -5.5, date: true } }, { iso3: 'COL', count: { of: 'births', base: 73 }, treaty: 'accord-completed' }, { iso3: 'KEN', speaks: true }, { iso3: 'DEU', count: { of: 'people', base: 212, power: 1.4 } }, { iso3: 'LBN', count: { of: 'income', base: 318, power: -0.6 }, heir: 4, treaty: 'peace-treaty' }, { iso3: 'ARG', speaks: true },
  { iso3: 'MOZ', count: { of: 'warming', base: 4, slope: 2.4 }, lean: 2, coups: true, treaty: 'ceasefire-in-the-north' }, { iso3: 'CAN', count: { of: 'warming', base: 68, slope: -24 } }, { iso3: 'IND', speaks: true }, { iso3: 'GHA', count: { of: 'income', base: 41, power: 0.45 }, coups: true }, { iso3: 'CHN', count: { of: 'income', base: 214, power: -0.55 }, treaty: 'strait-accord' }, { iso3: 'IRL', speaks: true },
  { iso3: 'ITA', heir: 6 }, { iso3: 'MEX', count: { of: 'warming', base: 640, slope: 170 } }, { iso3: 'SEN', speaks: true }, { iso3: 'AUS', count: { of: 'births', base: 104 } }, { iso3: 'MAR', count: { of: 'income', base: 90, power: -0.45 }, heir: 6 }, { iso3: 'POL', speaks: true },
  { iso3: 'KOR', count: { of: 'births', base: 31 }, treaty: 'treaty' }, { iso3: 'BOL', count: { of: 'income', base: 180, power: -0.5 }, coups: true }, { iso3: 'PRT', speaks: true }, { iso3: 'UZB', count: { of: 'income', base: 40, power: 0.5 } }, { iso3: 'NGA', count: { of: 'people', base: 62 }, since: 2009, torn: true, lean: 1, coups: true, treaty: 'lake-peace' }, { iso3: 'PER', speaks: true },
  { iso3: 'USA', count: { of: 'warming', base: 61, slope: 38 } }, { iso3: 'MMR', since: 2021, torn: true, lean: 2, coups: true, treaty: 'karen-peace' }, { iso3: 'HUN', speaks: true }, { iso3: 'ZAF', count: { of: 'people', base: 58 } }, { iso3: 'GEO', count: { of: 'people', base: 1700 }, treaty: 'eu-member' }, { iso3: 'JAM', speaks: true },
  { iso3: 'PHL', count: { of: 'income', base: 380, power: -0.35 }, treaty: 'shoal-accord' }, { iso3: 'HTI', count: { of: 'income', base: 46, power: 0.4 }, torn: true, lean: 1, coups: true }, { iso3: 'EST', speaks: true }, { iso3: 'VEN', count: { of: 'births', base: 340 }, coups: true, lean: 1 }, { iso3: 'UKR', count: { of: 'people', base: 864 }, since: 2022, torn: true, treaty: 'border-treaty' }, { iso3: 'KHM', speaks: true },
  { iso3: 'SDN', since: 2023, torn: true, lean: 2, coups: true }, { iso3: 'NPL', count: { of: 'income', base: 1312, power: 0.35 } }, { iso3: 'FRA', speaks: true }, { iso3: 'PNG', count: { of: 'income', base: 26, power: 0.45 }, lean: 1 }, { iso3: 'AFG', torn: true, lean: 2, coups: true }, { iso3: 'BRA', speaks: true },
]
/**
 * How many wordings there are. Two futures of different wordings draw their stock sentences from different sets and never share an office,
 * so a reader who goes from one wording to another meets new words. The text itself knows nothing of its reader: a link shows the same one to everybody.
 */
export const wordings = 6
export const wordingOf = ({ seed }: { seed: number }): number => ((seed % wordings) + wordings) % wordings
/** Whether a version of a list belongs to a wording. Each belongs to one, so that a short list has none for some of them. */
export const belongs = ({ at, salt, wording }: { at: number; salt: string; wording: number }): boolean => (at + (numberOf(salt) % wordings)) % wordings === wording
/**
 * Whose a sentence about the world is: an invention or a date of the calendar has each of its sentences dealt to one office, so that a reader who goes from office to office
 * never meets one twice. `at` is its place among the sentences for that thing.
 */
export const dealtTo = ({ id, at }: { id: string; at: number }): number => (numberOf(id) + 5 * at) % seats.length
/** How many offices there are, and so after how many futures one of them comes back. */
export const frames = seats.length
/** The office that tells the future of a number: two futures of the same frame have the same place, the same people and the same thread. Books written by hand have a frame of their own. */
export const frameOf = ({ seed }: { seed: number }): string => seatOf({ seed: seed }).iso3
export const seatOf = ({ seed, telling }: { seed: number; /** The telling, where it names another office. */ telling?: Telling }): Seat => seats.find(({ iso3 }) => iso3 === telling?.seat) ?? seats[((seed % seats.length) + seats.length) % seats.length]
/** How many versions of a moment there are. An office without a count has one more ordinary day. */
export const stockOf = ({ seat, moment }: { seat: Seat; moment: Moment }): number =>
  moment === 'lean' ? (seat.lean ?? 0) : moment === 'coups' ? Number(seat.coups === true) : moment === 'treaty' ? Number(seat.treaty !== undefined) : seat.torn && moment === 'still' ? 7 : seat.torn && moment === 'again' ? 2 : seat.count ? moments[moment] : moment === 'more' || moment === 'fewer' ? 0 : moment === 'plain' ? 5 : moments[moment]

/** One thing an office says: of which moment, in which years it can be said, and what stands in its gaps in each of them. */
export type Remark = {
  moment: Moment; years: number[]
  /** Told with a smile, so that it cannot stand beside the dead. */
  light: boolean
  /** What it reacts to, which the history should have told before. */
  cause?: Happening
  gapsIn: (year: number) => Record<string, string>
}
/** What is written into a plan: a remark in its year. */
export type Said = { moment: Moment; year: number; gaps: Record<string, string> }
export type Voice = { home: string; opening: Record<string, string>; remarks: Remark[][]; end: { part: (typeof endings)[number]; gaps: Record<string, string> } }

/** What is told of a change at home even while there is a war, and of the machines in a country where it never ends. */
const turning = new Set<Moment>(['coup', 'coups', 'shut', 'open', 'desks'])
const sober = new Set<Moment>(['war', 'again', 'still', 'abroad', 'peace', 'epidemic', 'dark', 'after', 'far', 'hungry', 'strike', 'seized', 'lean', 'uprising', 'ousted', 'taken', 'treaty'])
/**
 * What an office of this century says, decade by decade: what happened to it, and what it saw of each event that the history tells. `told` holds those events,
 * `hushed` the years in which nothing light is told.
 */
export function voiceOf({ century, spans, events, arcs, graves, told, hushed, stunned, voice, seat, most }: { century: Century; spans: [number, number][]; events: Happening[]; arcs: Arc[]; graves: Grave[]; told: Item[]; hushed: (year: number) => boolean; /** The years after a twentieth of humanity died. */ stunned: (year: number) => boolean; voice: Draws; seat: Seat; /** In how many scenes the office sees an event that the history tells. */ most: number }): Voice {
  const home = century.ids.indexOf(seat.iso3), count = century.ids.length, until = century.stopped ?? century.to
  const at = (year: number): number => (year - century.from) * count + home
  const own = events.filter((event) => event.places.includes(seat.iso3))

  const dated = seat.count?.of === 'warming' && seat.count.date === true
  // The number it counts.
  const value = (year: number): number | null => {
    if (!seat.count) return null
    const { series, world } = century, then = at(year), start = at(century.from), now = seat.count
    if (now.of === 'warming') return Math.max(dated ? -20 : 0, now.base + now.slope * (world[year - century.from].warming - world[0].warming))
    const of = (k: number): number => (now.of === 'people' ? series.pop[k] : now.of === 'births' ? series.pop[k] * series.fertility[k] : series.gdp[k])
    return now.base * Math.pow(of(then) / of(start), now.power ?? 1)
  }
  const said = (number: number | null): string => {
    if (number === null) return ''
    const whole = Math.round(number)
    if (dated) return whole >= 1 ? `${whole} March` : `${Math.max(1, 28 + whole)} February`
    const shown = Math.max(2, whole)
    return shown < 100 ? inWords(shown) : (shown < 1000 ? shown : Math.round(shown / 10) * 10).toLocaleString('en-US')
  }

  // How ordinary life there changed. Each of them once, in a year in which it holds, the first of them before anything else that the decade could tell.
  const made = (year: number): number => century.series.gdp[at(year)], average = (year: number): number => century.world[year - century.from].gdp / century.world[year - century.from].pop, life = (year: number): number => century.series.life[at(year)]
  const idle = events.find((event) => event.type === 'ai' && event.about === 'robots')?.year ?? Infinity
  const peak = (year: number): number => Array.from({ length: year - century.from + 1 }, (_, k) => century.from + k).reduce((best, then) => (made(then) > made(best) ? then : best), century.from)
  const twice = (year: number): boolean => made(year) >= (made(century.from) > 12000 ? 1.6 : 2) * made(century.from), freely = (year: number): boolean => year > idle && made(year) >= 40000 && made(year) >= 2.5 * made(century.from)
  const worth = (year: number): Record<string, string> => ({ output: daily(made(year)), was: daily(made(century.from)), from: String(century.from), ...(made(century.from) < 0.95 * average(century.from) && made(year) > average(year) ? { world: daily(average(year)) } : {}) })
  const turns: { moment: 'richer' | 'healthier' | 'poorer'; id: string; holds: (year: number) => boolean; gapsIn: (year: number) => Record<string, string> }[] = [
    { moment: 'richer', id: 'twice', holds: twice, gapsIn: (year) => ({ ...worth(year), step: '1' }) }, { moment: 'richer', id: 'freely', holds: freely, gapsIn: (year) => ({ ...worth(year), step: '2' }) },
    { moment: 'healthier', id: 'health', holds: (year) => life(year) >= life(century.from) + 6 && century.series.child[at(year)] <= 0.5 * century.series.child[at(century.from)], gapsIn: (year) => ({ age: String(Math.round(life(year))), aged: String(Math.round(life(century.from))), from: String(century.from) }) },
    { moment: 'poorer', id: 'poor', holds: (year) => made(year) <= 0.75 * made(peak(year)), gapsIn: (year) => ({ output: daily(made(year)), was: daily(made(peak(year))), then: String(peak(year)) }) },
  ]
  const turned = new Set<string>()
  /** Whether a change has yet to be told before the book ends: the first of all, and later in the century one for the better where only a loss was told. */
  const owed = ({ turn, from }: { turn: (typeof turns)[number]; from: number }): boolean => turned.size === 0 || (from >= 2060 && turn.moment !== 'poorer' && turns.every(({ id, moment }) => moment === 'poorer' || !turned.has(id)))
  /** The scenes so far in which the office saw something that did not happen at home. */
  let abroad = 0
  const touched = told.filter((item) => item.events[0].places.includes(seat.iso3)).length

  // The years its country was at war: with itself, or with the country named.
  type Spell = { from: number; to: number; other?: string; start?: Happening }
  const spells: Spell[] = []
  for (let year = century.from; year <= until; year++) {
    const inside = century.series.civil[at(year)] === 2, across = !inside && century.series.interstate[at(year)] === 2
    if (!inside && !across) continue
    const last = spells.at(-1)
    // A year or two in between are a lull and not a peace.
    if (last && year - last.to <= 3 && (last.other === undefined) === inside) { last.to = year; continue }
    const start = own.find((event) => event.year === year && (inside ? event.type === 'war-start' || event.type === 'conflict-rise' : event.type === 'interstate-war' || event.type === 'interstate-rise'))
    spells.push({ from: year, to: year, start: start, ...(across ? { other: start?.places.find((iso3) => iso3 !== seat.iso3) ?? '' } : {}) })
  }
  const fighting = (year: number): boolean => spells.some((spell) => year >= spell.from && year <= spell.to)
  /** The same without the lulls. */
  const open = (year: number): boolean => century.series.civil[at(year)] === 2 || century.series.interstate[at(year)] === 2
  /** The first year without fighting after a war. A war that came down to raids has not ended in peace. */
  const calmAfter = (spell: Spell): number | null => {
    for (let year = spell.to + 1; year <= until; year++) if (open(year)) return null; else if (century.series.civil[at(year)] === 0 && century.series.interstate[at(year)] === 0) return year
    return null
  }
  /** The oldest war that is being fought there in a year. A country can have one war end while another goes on. */
  const oldest = (year: number): Arc | undefined => arcs.filter((arc) => [arc, ...arc.allies].some((side) => side.places.includes(seat.iso3)) && arc.war.year <= year && (arc.end?.year ?? until) >= year).sort((a, b) => a.war.year - b.war.year)[0]
  /** The year from which its years are counted. One that had died down and came back is as old as its return. */
  const startOf = (year: number): number | undefined => {
    const arc = oldest(year), back = arcs.filter((other) => other.places.join() === arc?.places.join() && other.war.year < year && (other.end?.year ?? until) >= year && (other.cool?.year ?? until) >= year).sort((a, b) => a.war.year - b.war.year)[0]
    return arc === undefined || arc.known ? seat.since : (back ?? arc).war.year
  }
  const sinceWhen = (year: number): Record<string, string> => { const start = startOf(year); return start === undefined || start >= year ? {} : { long: long(year - start), nth: nth(year - start + 1) } }
  const long = (years: number): string => (years === 1 ? 'one year' : `${inWords(years)} years`)

  const left = new Map(Object.keys(moments).map((moment) => [moment as Moment, stockOf({ seat: seat, moment: moment as Moment })]))
  let noted = value(century.from), warm = false
  /** What it sees of something that happened in its own country, in the year it happened. */
  const homely = (event: Happening): { moment: Moment; year: number; gaps: Record<string, string> } | null => {
    const as = (moment: Moment, gaps: Record<string, string> = {}): { moment: Moment; year: number; gaps: Record<string, string> } => ({ moment: moment, year: event.year, gaps: gaps })
    switch (event.type) {
      case 'uprising': return as('uprising')
      case 'coup': return as((left.get('coup') ?? 0) > 0 ? 'coup' : 'coups')
      case 'democracy-falls': return as('shut')
      case 'democracy-rises': return as('open')
      case 'takeover': return as('taken')
      case 'thread': return as('treaty')
      case 'famine': { const { to } = hungerOf({ century: century, event: event }); return { ...as('lean'), year: Math.min(event.year + 1, to) } }
      default: return null
    }
  }
  /** What the office sees of an event that the history tells, unless it has said so already. */
  const echoOf = (item: Item): { moment: Moment; year: number; gaps: Record<string, string> } | null => {
    const event = item.events[0], place = event.places[0], home = event.places.includes(seat.iso3)
    /** Its first full year, since the passage before it tells the whole of it. */
    const later = (to: number): number => Math.min(event.year + 1, to)
    // A war at home that put another government in office is known by that, once the office has spoken of the war itself.
    const lost = [item.arc, ...(item.arc?.allies ?? [])].map((side) => side?.end ?? (item.arc ? null : event)).find((end) => end?.type === 'interstate-end' && end.detail === 'ousted' && end.places.includes(seat.iso3) && end.about !== seat.iso3)
    if (lost) return { moment: 'ousted', year: lost.year, gaps: { other: lost.about ?? '' } }
    if (item.arc && item.role === 'war') return [item.arc, ...item.arc.allies].some((side) => side.places.includes(seat.iso3)) ? null : { moment: 'far', year: later(item.arc.end?.year ?? until), gaps: { war: event.places.join('-') } }
    if (home && homely(event)) return homely(event)
    switch (event.type) {
      case 'nuclear-use': return item.grave?.tier === 'few' ? { moment: 'strike', year: event.year, gaps: {} } : null
      case 'famine': return { moment: 'hungry', year: later(hungerOf({ century: century, event: event }).to), gaps: { place: place } }
      case 'takeover': return { moment: 'seized', year: event.year, gaps: { place: place } }
      case 'pandemic': return century.series.killed[at(event.year)] / century.series.pop[at(event.year)] > 0.0004 ? { moment: 'epidemic', year: event.year, gaps: { n: said(value(event.year)) } } : null
      // The machines come to an office in a year in which it has time for them, and every office has them: they are why the world ends richer.
      case 'ai': {
        const quiet = Array.from({ length: 10 }, (_, wait) => event.year + wait).filter((year) => year <= until && year !== century.stopped && !hushed(year))
        return event.about === 'escape' ? null : { moment: event.about === 'robots' ? 'robots' : 'desks', year: quiet.find((year) => !open(year) && year <= event.year + 3) ?? quiet[0] ?? event.year, gaps: {} }
      }
      case 'slump': return { moment: 'slump', year: event.year, gaps: {} }
      default: return null
    }
  }
  const remarks = spans.map(([from, to]): Remark[] => {
    const last = to === century.stopped ? to - 1 : to, found: Remark[] = []
    const add = ({ moment, years, gapsIn = () => ({}), cause }: { moment: Moment; years: number[]; gapsIn?: Remark['gapsIn']; cause?: Happening }): boolean => {
      const open = years.filter((year) => year >= from && year <= last)
      if (open.length === 0 || (left.get(moment) ?? 0) < 1) return false
      left.set(moment, left.get(moment)! - 1)
      found.push({ moment: moment, years: open, light: !sober.has(moment), cause: cause, gapsIn: (year) => ({ year: String(year), ...gapsIn(year) }) })
      return true
    }
    const here = (event: Happening): boolean => event.year >= from && event.year <= last
    const dark = (grave: Grave): boolean => grave.tier !== 'few' && grave.tier !== 'end' && (grave.cause === 'nuclear' || grave.cause === 'escape' || grave.cause === 'hunger') && grave.dead >= 1e7
    // An office that is at war has no ordinary days left for the machines.
    const echo = (): void => {
      const own = (item: Item): boolean => [item.arc, ...(item.arc?.allies ?? [])].some((side) => side?.places.includes(seat.iso3)) || item.events[0].places.includes(seat.iso3)
      for (const item of [...told.filter(own), ...told.filter((entry) => !own(entry))]) {
        // The government that a lost war brought is told in the year in which it came, and the machines when they came to this office.
        const event = item.events[0], seen = echoOf(item), when = seen?.moment === 'ousted' || seen?.moment === 'desks' ? seen.year : event.year
        if (when < from || when > last) continue
        // Where something happened at home, what other countries went through is told without the office.
        if (seen && ['far', 'hungry', 'slump', 'robots'].includes(seen.moment) && found.some(({ cause }) => cause?.places.includes(seat.iso3))) continue
        if (!seen || found.some((remark) => (remark.cause === event || (item.arc !== undefined && remark.cause === item.arc.war)) && seen.moment !== 'ousted')) continue
        const year = Math.min(last, seen.year), foreign = !own(item)
        // A few scenes of what is far away, so that the others are about the place itself.
        if (foreign && touched + abroad >= most && abroad > 0) continue
        if ((sober.has(seen.moment) || (!hushed(year) && (!open(year) || turning.has(seen.moment)))) && !(stunned(year) && !sober.has(seen.moment)) && add({ moment: seen.moment, years: [year], cause: event, gapsIn: () => seen.gaps }) && foreign) abroad++
      }
    }
    const spokenOf = (event: Happening): boolean => told.some((item) => item.events[0] === event)
    const night = graves.find((grave) => dark(grave) && here(grave.event) && spokenOf(grave.event))
    if (night) add({ moment: 'dark', years: [night.event.year], cause: night.event })
    const begun = spells.find((spell) => spell.from > century.from && spell.from >= from && spell.from <= last)
    if (begun && found.length === 0) {
      if (begun.other !== undefined) { if (begun.other) add({ moment: 'abroad', years: [begun.from], cause: begun.start, gapsIn: () => ({ other: begun.other! }) }) }
      else {
        const before = spells.some((spell) => spell.to < begun.from && spell.other === undefined)
        void ((before && add({ moment: 'again', years: [begun.from], cause: begun.start })) || add({ moment: 'war', years: [begun.from], cause: begun.start }))
      }
    }
    const ill = graves.find((grave) => (grave.cause === 'plague' || grave.cause === 'made') && grave.tier !== 'end' && here(grave.event) && spokenOf(grave.event) && (grave.dead >= 1e7 || century.series.killed[at(grave.event.year)] / century.series.pop[at(grave.event.year)] > 0.0015))
    if (ill && found.length === 0) add({ moment: 'epidemic', years: [ill.event.year], cause: ill.event, gapsIn: (year) => ({ n: said(value(year)) }) })
    const over = spells.find((spell) => { const quiet = calmAfter(spell); return quiet !== null && quiet >= from && quiet <= last })
    if (over && (found.length === 0 || (found[0].cause !== undefined && found[0].cause === over.start && over.to - over.from >= 2))) add({ moment: 'peace', years: [calmAfter(over)!] })
    const during = spells.find((spell) => spell.from <= from && spell.to >= from + 1)
    if (during && found.length === 0) {
      const at = Math.max(from + Math.floor(3 * voice.uniform('office still', from, 0)), during.from + 2), years = Array.from({ length: Math.max(0, Math.min(last, during.to) - from + 1) }, (_, k) => from + k).filter(open)
      const then = years.find((year) => year >= at) ?? years.at(-1) ?? at, arc = oldest(then)
      if (years.length > 0) add({ moment: 'still', years: [then], gapsIn: sinceWhen, cause: arc && !arc.known ? arc.war : undefined })
    }
    const past = graves.filter((grave) => (dark(grave) || (grave.dead >= 1e8 && grave.tier !== 'end')) && grave.event.year < from && from - grave.event.year <= 20).at(-1)
    if (past && found.length === 0) add({ moment: 'after', years: [from + 1 + Math.floor(4 * voice.uniform('office after', from, 0))].map((year) => Math.min(year, last)), gapsIn: (year) => ({ then: String(past.event.year), long: long(year - past.event.year), n: said(value(year)), ...(past.dead >= 0.12 * (century.world[past.event.year - 1 - century.from]?.pop ?? 0) ? { thin: 'yes' } : {}) }) })
    // Some change for the better is told late in a century at war that has left no room for one.
    const still = Array.from({ length: Math.max(0, last - from + 1) }, (_, k) => from + k).filter((year) => !open(year) && !hushed(year)), due = found.length === 0 || from < 2070 ? undefined : turns.find((turn) => owed({ turn: turn, from: from }) && still.some(turn.holds))
    if (due && add({ moment: due.moment, years: still.filter(due.holds), gapsIn: due.gapsIn })) turned.add(due.id)
    if (found.length > 0) { echo(); return found }

    // What happened at home is the scene of its decade, and leaves room for another only on the first pages, and late in the century for a better life that nobody has spoken of.
    echo()
    const better = from >= 2060 && turns.some((turn) => owed({ turn: turn, from: from }) && still.some(turn.holds))
    if (found.some(({ cause }) => cause?.places.includes(seat.iso3)) && from !== spans[0][0] && !better) return found

    // An ordinary decade: the next step of what it follows, or what happened at home or to everybody. The years of a famine hold no such day.
    const starving = own.filter((event) => event.type === 'famine').map((event) => hungerOf({ century: century, event: event }))
    const calm = Array.from({ length: Math.max(0, last - from + 1) }, (_, k) => from + k).filter((year) => !fighting(year) && !hushed(year) && !starving.some((famine) => year >= famine.from && year <= famine.to))
    const luck = (name: string): number => 0.5 + voice.uniform('office', name, from)
    const event = (types: Happening['type'][], where: Happening[] = own): Happening | undefined => where.find((entry) => types.includes(entry.type) && entry.detail !== 'known' && calm.includes(entry.year))
    const choices: { weight: number; add: () => boolean }[] = []
    const after = (entry: Happening | undefined, moment: Moment, weight: number, wait = 0): void => {
      if (entry) choices.push({ weight: weight * luck(moment), add: () => add({ moment: moment, years: [calm.includes(entry.year + wait) ? entry.year + wait : entry.year], cause: entry }) })
    }
    after(events.find((entry) => entry.type === 'ai' && entry.about === 'robots' && calm.includes(entry.year) && !spokenOf(entry)), 'robots', 2.4)
    after(events.find((entry) => entry.type === 'slump' && (entry.places.length === 0 || entry.places[0] === seat.iso3) && calm.includes(entry.year) && !spokenOf(entry)), 'slump', 1.8)
    const hot = calm.filter((year) => century.world[year - century.from].warming >= 2)
    if (!warm && hot.length > 0) choices.push({ weight: 1.8 * luck('heat'), add: () => { warm = add({ moment: 'heat', years: hot }); return warm } })
    if (noted !== null) {
      const was = noted, change = (year: number): number => value(year)! - was, enough = (year: number): boolean => Math.abs(change(year)) >= (dated ? 2 : Math.max(1, 0.08 * was)) && said(value(year)) !== said(was)
      const middle = calm.filter(enough)
      if (middle.length > 0) {
        // The year is settled here, since the next count is held against this one.
        const year = middle[Math.floor(Math.min(4, middle.length) * voice.uniform('office count', from, 0))], now = value(year)
        choices.push({ weight: (Math.abs(change(year)) > 0.25 * was ? 2.3 : 1.5) * luck('count'), add: () => add({ moment: change(year) > 0 ? 'more' : 'fewer', years: [year], gapsIn: () => ({ n: said(now), was: said(was) }) }) && ((noted = now), true) })
      }
    }
    for (const turn of turns) {
      const { moment, id, holds, gapsIn } = turn
      if (turned.has(id)) continue
      const now = calm.filter(holds)
      if (now.length > 0) choices.push({ weight: (owed({ turn: turn, from: from }) ? 30 : moment === 'poorer' ? 8 : 5) * luck(id), add: () => add({ moment: moment, years: now.slice(0, 5), gapsIn: gapsIn }) && (turned.add(id), true) })
    }
    // The first pages begin what it follows.
    if (calm.length > 0) choices.push({ weight: (from === spans[0][0] ? 40 : 7) * luck('thread'), add: () => add({ moment: 'thread', years: calm.slice(0, 6) }) || add({ moment: 'plain', years: calm }) })
    for (const choice of choices.sort((a, b) => b.weight - a.weight)) if (choice.add()) break
    // A decade that was hushed or at war from end to end still has somebody in the office.
    if (found.length === 0) for (const moment of ['still', 'after'] as const) {
      const war = spells.find((spell) => spell.to >= from && spell.from <= last), grave = graves.filter((entry) => entry.event.year < last && entry.tier !== 'few' && entry.tier !== 'end').at(-1)
      const shooting = war ? Array.from({ length: last - from + 1 }, (_, k) => from + k).filter((year) => year > war.from && open(year)) : []
      if (moment === 'still' && shooting.length > 0 && add({ moment: 'still', years: shooting.slice(0, 1), gapsIn: sinceWhen })) break
      if (moment === 'after' && grave && add({ moment: 'after', years: [Math.max(from, grave.event.year + 1)], gapsIn: (year) => ({ then: String(grave.event.year), long: long(year - grave.event.year), n: said(value(year)) }) })) break
    }
    return found
  })
  const part = century.stopped !== null ? 'end broken' : fighting(until) ? 'end war' : graves.some((grave) => grave.dead >= 5e7) ? 'end grave' : 'end good'
  return { home: seat.iso3, opening: { from: String(century.from), n: said(value(century.from)) }, remarks: remarks, end: { part: part, gaps: { last: String(until), year: String(until), from: String(century.from), n: said(value(until)) } } }
}
