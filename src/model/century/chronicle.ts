import { arcsOf, overIn, underWay, type Arc } from './arcs.ts'
import { today } from './clock.ts'
import { waySaid, type Ended } from './fights.ts'
import type { Idle } from './idle.ts'
import { deadIn, hungerOf, list, lossOf, people, slowDeadOf, weigh } from './measure.ts'
import { endingSaid, labelOf, noteOf } from './notes.ts'
import type { Century, Happening } from './setup.ts'
import type { Words } from './words.ts'

/**
 * Everything in a future that matters, by year: the timeline under the player of the front page. A war is one entry from its first year to its last, however often it flares up, and the shortages of one year are one entry.
 * Left out: what parties do, elections, dates of the calendar, slumps of single countries, disasters of fewer than ten thousand dead, and coups and lost freedoms in small countries. They stand among the causes where they led to an entry.
 */
export const lanes = [
  { id: 'machines', name: 'AI and robots' }, { id: 'war', name: 'Wars between states' }, { id: 'civil', name: 'Civil wars' }, { id: 'power', name: 'Coups, revolts, lost freedoms' }, { id: 'disease', name: 'Epidemics' }, { id: 'hunger', name: 'Famines' },
  { id: 'nature', name: 'Disasters and heat' }, { id: 'lack', name: 'Shortages and slumps' }, { id: 'finds', name: 'Discoveries' },
] as const
export type Lane = (typeof lanes)[number]['id']
export type Entry = {
  /** The number of its event in the record. */ n: number
  year: number; /** Its last year, for a war, a famine or an epidemic. */ to: number
  lane: Lane; says: string; places: string[]; /** The people it killed, where the record counts them. */ dead: number
  /** What it weighs beside the others: its kind, the people and the output of its countries, and its dead. */ weight: number
  /** How it ended, or how large it was. */ more?: string
  /** The entries that led to it, straight or through something smaller. */ from: number[]
  /** What else led to it, in words. */ why: string[]
}
/** The dead from which a disaster is an entry. The loss of freedom from which it is one, on V-Dem's scale of 0 to 1, against the best of so many years before. */
const least = 1e4, lost = 0.3, freer = 8
/** The weight from which a coup, an uprising or a loss of freedom is an entry: about a coup in a country of seven million people, or a loss of freedom in one of fifty million. */
const heard = 18
/** Technologies that are robots and thinking machines. */
const machines = new Set(['driverless-trucks', 'robot-built-homes', 'care-robot', 'household-humanoid', 'three-thousand-languages', 'orbital-computing'])
/** So many steps back through smaller events, so many entries and so many other causes. */
const back = 3, mostFrom = 3, mostWhy = 2
/** The people whom machines have left without work, from which it is an entry, and its weight. Judged: a billion of them weigh as much as the day AI can do the work of an office. */
const without = [{ people: 1e8, weight: 110 }, { people: 5e8, weight: 140 }, { people: 1e9, weight: 170 }, { people: 2e9, weight: 200 }]
/** What machines do in the two largest economies, where it shows first: the share of the office work they do there, or of the workers they leave without work, from which it is an entry. */
const tenth = 0.1
const near = (value: number): number => (value === 0 ? 0 : Number(value.toPrecision(3)))

export function chronicleOf({ run, words, idle = [], ended = [] }: { run: Century; words: Words; /** What machines do to work, by year (idle.ts). */ idle?: Idle[]; /** How the wars of today end in it (fights.ts). */ ended?: Ended[] }): Entry[] {
  const count = run.ids.length, last = run.stopped ?? run.to, name = (iso3: string): string => words.names[iso3] ?? iso3, byNumber = new Map(run.events.map((event) => [event.n, event]))
  const arcs = arcsOf({ events: [...underWay({ run: run }), ...run.events], stopped: run.stopped }).flatMap((arc) => [arc, ...arc.allies])
  /** The share of the output of the world made in the countries of an event, the year before. */
  const richIn = ({ places, year }: { places: string[]; year: number }): number => {
    const row = Math.max(0, year - 1 - run.from) * count, output = (at: number): number => run.series.gdp[row + at] * run.series.pop[row + at]
    return places.reduce((sum, iso3) => sum + (run.ids.includes(iso3) ? output(run.ids.indexOf(iso3)) : 0), 0) / run.ids.reduce((sum, _, at) => sum + output(at), 0)
  }
  const entry = ({ event, lane, says, dead = 0, to = event.year, places = event.places, more, weight }: { event: Happening; lane: Lane; says: string; dead?: number; to?: number; places?: string[]; more?: string; weight?: number }): Entry => ({
    n: event.n, year: event.year, to: Math.min(to, last), lane: lane, says: says, places: places.slice(0, 3), dead: Math.round(near(dead)),
    // A judged measure: a country with a quarter of the output of the world weighs twice what a poor one of its size does, and ten times the dead weigh as much as a small war.
    weight: near((weight ?? weigh({ event: event, century: run })) * (1 + 4 * Math.min(1, richIn({ places: places, year: event.year }))) + 25 * Math.max(0, Math.log10(Math.max(1, dead) / 1e5))),
    ...(more === undefined ? {} : { more: more }), from: [], why: [],
  })
  const warOf = (arc: Arc): Entry => {
    const { war, end, struck } = arc, to = overIn({ arc: arc }) ?? last
    if (arc.between) return entry({ event: war, lane: 'war', says: war.detail === 'ally' ? labelOf({ event: war, words: words }) : `War between ${list(war.places.slice(0, 2).map(name))}`, dead: end?.size ?? 0, to: to, places: war.places.slice(0, 2), more: struck !== null ? 'ended by nuclear weapons' : end === null ? undefined : `${end.year}: ${endingSaid({ event: end, words: words })}` })
    return entry({ event: war, lane: 'civil', says: `Civil war in ${name(war.places[0])}`, dead: deadIn({ century: run, place: war.places[0], from: war.year, to: to }), to: to, places: war.places.slice(0, 1) })
  }
  /** The falls of freedom that are entries, with the score each country fell from: a slide of several years is told once, in the year in which so much of it is lost. */
  const falls = new Map<number, number>(), told = new Map<string, number>()
  for (const { type, places: [iso3], year, n } of run.events) if (type === 'democracy-falls' && run.ids.includes(iso3)) {
    const free = (when: number): number => run.series.libdem[(when - run.from) * count + run.ids.indexOf(iso3)], first = Math.max(run.from, year - freer, told.get(iso3) ?? 0)
    const best = Math.max(...Array.from({ length: Math.max(1, year - first) }, (_, k) => free(first + k)))
    if (best - free(year) >= lost) { falls.set(n, best); told.set(iso3, year) }
  }
  const plain = (event: Happening): Entry[] => {
    const says = labelOf({ event: event, words: words }), make = (lane: Lane, more: Omit<Partial<Parameters<typeof entry>[0]>, 'event' | 'lane'> = {}): Entry[] => [entry({ event: event, lane: lane, says: says, ...more })]
    switch (event.type) {
      case 'nuclear-use': return make('war', { dead: event.detail === 'few' ? (event.size ?? 0) : lossOf({ century: run, event: event }) })
      case 'coup': case 'uprising': return make('power')
      case 'democracy-falls': { const best = falls.get(event.n); return best === undefined ? [] : make('power', { ...(best >= 0.5 && (event.size ?? 0) < 0.4 ? { says: says.replace('becomes less free', 'stops being a democracy') } : {}), more: `its score of freedom falls from ${best.toFixed(2)} to ${(event.size ?? 0).toFixed(2)}, on a scale of 0 to 1` }) }
      case 'pandemic': return make('disease', { says: event.about === 'engineered' ? 'A pandemic made by people' : 'A pandemic', dead: lossOf({ century: run, event: event }) })
      case 'epidemic': return make('disease', { says: 'An epidemic that kills for decades', dead: slowDeadOf({ century: run, event: event }), to: last, weight: 60 })
      case 'famine': { const { dead, to } = hungerOf({ century: run, event: event }); return make('hunger', { dead: dead, to: to }) }
      case 'hazard': { const dead = lossOf({ century: run, event: event }); return dead < least ? [] : make('nature', { dead: dead }) }
      case 'warming': return make('nature')
      case 'slump': return event.places.length > 0 ? [] : make('lack', { weight: 45, more: `a shock of ${Math.abs(100 * (event.size ?? 0)).toFixed(1)}% to the output of every country` })
      case 'ai': case 'takeover': case 'ruin': return make('machines', { dead: event.type === 'takeover' ? 0 : lossOf({ century: run, event: event }) })
      case 'technology': return make(machines.has(event.about ?? '') ? 'machines' : 'finds')
      default: return []
    }
  }
  /** The shortages of one year, named by the good whose price rises most. In a year that lacks nothing the year before did not, the same shortage goes on. */
  const lacks: { one: Entry; events: Happening[] }[] = []
  const named = (event: Happening): string => (event.detail === 'harvest' ? 'grain' : labelOf({ event: event, words: words }).replace('Shortage of ', ''))
  for (const [year, all] of Map.groupBy(run.events.filter(({ type }) => type === 'shortage'), ({ year }) => year)) {
    const before = lacks.at(-1), known = new Set(before?.events.map(named))
    const events = before !== undefined && before.one.to === year - 1 && all.every((event) => known.has(named(event))) ? [...before.events, ...all] : all
    const sorted = [...events].sort((a, b) => (b.size ?? 1) - (a.size ?? 1)), top = sorted[0], goods = [...new Set(sorted.map(named))]
    const says = sorted.every(({ detail }) => detail === 'harvest') ? 'Harvests fail around the world' : goods.length <= 3 ? `Shortage of ${list(goods)}` : `Shortages of ${goods.slice(0, 2).join(', ')} and ${goods.length - 2} other goods`
    const one = { ...entry({ event: top, lane: 'lack', says: says, places: [], to: year, more: `the price of ${goods[0]} reaches ${(top.size ?? 1).toFixed(1)} times the usual` }), year: events[0].year }
    if (events === all) lacks.push({ one: one, events: events })
    else lacks[lacks.length - 1] = { one: one, events: events }
  }
  // Jobs go little by little, so no event of the record tells it: each of these marks the year in which so many people have lost theirs to machines. The first of them can go before AI does nearly all that an office does.
  const able = run.events.find(({ type, about }) => type === 'ai' && about === 'remote-work'), first = (reached: (year: Idle) => boolean): number | undefined => idle.find(reached)?.year
  const steps: { year: number | undefined; says: string; weight: number; places?: string[] }[] = [
    ...without.map(({ people: many, weight }) => ({ year: first(({ people: out }) => out >= many), says: `${people(many)} people without work because of machines`, weight: weight })),
    { year: first(({ taken }) => taken >= 0.5), says: 'Machines do half of the office work of the world', weight: 130 },
    { year: first(({ own }) => (own.USA?.taken ?? 0) >= tenth), says: `Machines do a tenth of the office work of ${name('USA')}`, weight: 32, places: ['USA'] },
    ...['USA', 'CHN'].map((iso3) => ({ year: first(({ own }) => (own[iso3]?.out ?? 0) >= tenth), says: `Machines have put one worker in ten out of work in ${name(iso3)}`, weight: 48, places: [iso3] })),
  ]
  const lostWork = steps.flatMap(({ year, says, weight, places = [] }, place) => (year === undefined ? [] : [{ ...entry({ event: { n: -1 - place, year: year, type: 'ai', key: `ai:jobs:${place}`, places: places, because: [] }, lane: 'machines', says: says, more: 'how fast machines take jobs is judged, not measured', weight: weight }), from: able === undefined || able.year > year ? [] : [able.n] }]))
  // What came by today is no event of the future: the wars of today are told by their end.
  const entries = [...arcs.map(warOf), ...run.events.flatMap(plain), ...lacks.map(({ one }) => one), ...lostWork].filter(({ year, lane, weight }) => year > today && (lane !== 'power' || weight >= heard))
  // What an event belongs to: every number of a war or of a year of shortages leads to its entry.
  const home = new Map(entries.map(({ n }) => [n, n]))
  for (const arc of arcs) for (const event of [arc.cool, arc.end]) if (event !== null && home.has(arc.war.n)) home.set(event.n, arc.war.n)
  // So does every time it flares up again before its end.
  const flares = run.events.filter(({ type }) => type === 'war-start' || type === 'conflict-rise')
  for (const arc of arcs) if (!arc.between && home.has(arc.war.n)) for (const event of flares) if (!home.has(event.n) && event.places[0] === arc.places[0] && event.year >= arc.war.year && event.year <= (overIn({ arc: arc }) ?? last)) home.set(event.n, arc.war.n)
  for (const { one, events } of lacks) for (const event of events) home.set(event.n, one.n)
  /** A smaller event as a cause: fighting that is over by the years behind it, and a group by its whole name. */
  const whyOf = (event: Happening): string => (event.type === 'conflict-end' || event.type === 'conflict-cool' ? `Earlier fighting in ${name(event.places[0])}, until ${event.year}` : `${event.year}: ${labelOf({ event: event, words: words, full: true })}`)
  for (const one of entries) {
    const event = byNumber.get(one.n)
    if (event === undefined) continue
    const from = new Set<number>()
    let edge = lacks.find((lack) => lack.one === one)?.events.flatMap(({ because }) => because) ?? event.because
    for (let step = 0; step < back && edge.length > 0; step++) {
      const small: number[] = []
      for (const n of edge) { const own = home.get(n); if (own === undefined) small.push(...(byNumber.get(n)?.because ?? [])); else if (own !== one.n) from.add(own) }
      edge = small
    }
    one.from = [...from]
    one.why = noteOf({ event: event, century: run, words: words }).because.filter(({ n }) => !home.has(n)).slice(0, mostWhy).map(({ n, label }) => (n >= 0 ? whyOf(byNumber.get(n)!) : label))
  }
  // The wars that were under way before the first year are told by their end. Those inside countries that end in one year are one entry, as its shortages are.
  const over = ended.flatMap((war, at) => (war.over === null ? [] : [{ ...war, over: war.over, n: -100 - at }]))
  for (const wars of Map.groupBy(over, ({ places, over: year, n }) => (places.length === 2 ? String(n) : `in ${year}`)).values()) {
    const [lead] = wars, between = lead.places.length === 2, way = ({ way, places }: Ended): string => waySaid({ way: way, places: places, name: name }), how = (war: Ended): string => (war.settled === null ? way(war) : 'fighting fades')
    /** What comes after its last year as a war: how it is settled, whom it still kills, and whether it is back. */
    const later = (war: Ended): string => [war.settled === null ? '' : `${war.settled}: ${way(war)}`, (war.dead ?? 0) >= 1000 ? `${people(war.dead!)} more killed from ${today + 1} on` : '', war.again === null ? '' : `war again in ${war.again}`].filter(Boolean).join(', ')
    entries.push({
      n: lead.n, year: lead.over, to: lead.over, lane: between ? 'war' : 'civil', places: wars.flatMap(({ places }) => places), dead: 0, from: [], why: [],
      says: wars.length > 1 ? `Wars end in ${list(wars.map(({ places }) => name(places[0])))}` : `The war ${between ? `between ${list(lead.places.map(name))}` : `in ${name(lead.places[0])}`} ends: ${how(lead)}`,
      more: (wars.length > 1 ? wars.map((war) => `${name(war.places[0]).replace(/^the /, 'The ')}: ${[how(war), later(war)].filter(Boolean).join(', ')}`).join(' · ') : later(lead)) || undefined,
      // Judged: as much as a coup where they killed a few thousand people in 2026, as much as a new war where they killed tens of thousands.
      weight: near(10 + 25 * Math.log10(wars.reduce((sum, { killed }) => sum + killed, 0) / 1000)),
    })
  }
  entries.sort((a, b) => a.year - b.year || b.weight - a.weight)
  // The third war of two countries comes from the second, and only through it from the epidemic behind the first: what already led to another of its causes is left out.
  // The whole chain is read first: a war and the coup it led to can fall in one year, in either order.
  const own = new Map(entries.map(({ n, from }) => [n, from])), roots = new Map<number, Set<number>>()
  const behind = (n: number): Set<number> => {
    const known = roots.get(n), all = known ?? new Set<number>(), next = known ? [] : [...(own.get(n) ?? [])]
    for (let cause = next.pop(); cause !== undefined; cause = next.pop()) if (!all.has(cause)) { all.add(cause); next.push(...(own.get(cause) ?? [])) }
    roots.set(n, all)
    return all
  }
  // A year of shortages can stand on both sides of a thing. Of two that led to each other the first is kept.
  for (const one of entries) one.from = one.from.filter((n) => !one.from.some((other) => other !== n && behind(other).has(n) && (other < n || !behind(n).has(other)))).slice(0, mostFrom)
  return entries
}
/** The entries that stand for a stretch of years where not all fit: the heaviest of each lane first, `each` of them, then the heaviest of what is left, in the order of the years. */
export function chiefOf({ entries, most, each }: { entries: Entry[]; most: number; each: number }): Entry[] {
  const ranked = [...entries].sort((a, b) => b.weight - a.weight), first = ranked.filter((one) => ranked.filter(({ lane }) => lane === one.lane).indexOf(one) < each).slice(0, most)
  return [...first, ...ranked.filter((one) => !first.includes(one)).slice(0, most - first.length)].sort((a, b) => a.year - b.year || b.weight - a.weight)
}
/** The name of an entry on its own lane, which already says that it is a famine or a civil war. */
export const nameOn = ({ entry }: { entry: Pick<Entry, 'says' | 'lane'> }): string => {
  const short = entry.says.replace(/^(?:Civil war|Famine) in (?:the )?/, '').replace(/^War between (.+) and (.+)$/, '$1 and $2').replace(/^A pandemic made by people$/, 'Made by people').replace(/ because of machines$/, '').replace(/^The war (?:in|between) (?:the )?(.+) ends: .+$/, '$1: over').replace(/^Wars end in (?:the )?(.+)$/, '$1: over').replace(/^Machines have put (.+) out of work in (?:the )?(.+)$/, '$2: $1 out of work')
  return `${short[0].toUpperCase()}${short.slice(1)}`
}
/** "310,000 killed", or nothing where the record counts nobody. */
export const killedSaid = ({ entry }: { entry: Pick<Entry, 'dead'> }): string => (entry.dead < 1000 ? '' : `${people(entry.dead)} killed`)
