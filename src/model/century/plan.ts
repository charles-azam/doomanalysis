import { arcsOf, broughtDown, falls, gravesOf, greatFrom, labelledFrom, lastYear, type Arc, type Grave, type Tier } from './arcs.ts'
import { drawsOf } from './draws.ts'
import { deadIn, decadesOf, lastOf, lossOf, weigh } from './measure.ts'
import { seatOf, seats, voiceOf, type Remark, type Said, type Voice } from './offices.ts'
import type { Century, Happening } from './setup.ts'
import { subjectOf, type Subject } from './subject.ts'
import type { Telling } from './telling-code.ts'
import { whyFight } from './why-fight.ts'
import { dealt, quarrelOf, toldOf, type Words } from './words.ts'

export { arcsOf, broughtDown, falls, gravesOf, greatFrom, labelledFrom, lastYear, type Arc, type Grave, type Tier } from './arcs.ts'

/**
 * What a history tells, before a word is written: the event that the line under its title names; the great catastrophes; a few things that happened in the country of the office that
 * writes it; something good; and the weightiest of the rest, until it has about six. The thread of the office goes through it, a step to a decade, and behind some of the events
 * stands what the office saw of them. Everything else heavy is in the list at its end (rest.ts).
 */

/** What a passage is in its chapter: the opening of a decade, a catastrophe, an event, a word of the office, a small thing at the end. Only books written by hand have the first and the last. */
export type Kind = 'decade' | 'grave' | 'event' | 'return' | 'small'
export type Role = 'grave' | 'war' | 'event' | 'line' | 'office' | 'kept'
export type Item = {
  /** The same for the same passage in another run of the century: its role and the event it rests on. */
  id: string
  year: number; kind: Kind; role: Role
  /** The event it tells. Empty for what no record entry stands behind. */
  events: Happening[]
  /** Everyone who died of what it tells. */
  dead: number
  /** The war it tells. */
  arc?: Arc
  /** The catastrophe it tells, and the epidemics of the years around it, which are told with it. */
  grave?: Grave; near?: Happening[]
  /** The other nuclear weapons of the same war. */
  bombs?: Grave[]
  /** What the office says, for a passage of its own, and the war at home behind it that no chapter has spoken of: null for one of 2025 that the record holds no beginning of. */
  said?: Said; since?: Arc | null
  /** Where it happens, when no event says so. */
  places?: string[]
}
export type Span = { from: number; to: number; items: Item[] }
export type Plan = { graves: Grave[]; arcs: Arc[]; chapters: Span[]; voice: Voice | null; /** What the century is, for the line under the title. */ subject: Subject | null; /** Everyone killed by a war, on all sides. */ toll: (arc: Arc) => number }

/** From this many dead on, nothing light is said beside a passage, and an event has a line of its own in the list at the end. */
export const heavyFrom = 1e5
/** Epidemics that begin within so many years of one another are told in one passage. */
export const oneWave = 5
/** So many of the deadliest events of a century always have a passage, from so many dead on. */
const deadliest = 3, deadlyFrom = 2e5
/** How many events a told history has a passage for, and how many small pieces of news from a quiet decade: an invention, or a date of the calendar. */
const usual = 6, bright = 2
/** How many of a kind it tells at most. The rest of them stand in the list. Books that tell four famines are all alike. */
const atMost: Record<string, number> = { famine: 2, nuclear: 2, takeover: 1, fall: 1, taken: 1, rule: 3, desks: 1, war: 2, between: 3, plague: 2, warming: 1, hazard: 1, slump: 1, shortage: 1 }
/** How many things that happened at home it tells, and how many scenes in all in which the office sees an event. */
const homes = 3, echoes = 4
/** A year in which so large a part of humanity died has no small news, and nor have the three after it. */
const twentieth = 0.05
/** So many dead, and an event is not small. */
const grim = 5e5
/** In so many histories the machines that learn the work of a desk have a passage. The others have them in the list. */
const machines = 0.3
/** How many a book written by hand can take in from the program. It has no list at its end. */
const beside = { usual: 5, most: 8 }

/** Every event that a passage speaks of by itself, a war with its beginning and its end. */
export const within = ({ item }: { item: Item }): Happening[] => [...item.events, ...(item.near ?? []), ...(item.bombs ?? []).map(({ event }) => event), ...(item.arc ? [item.arc, ...item.arc.allies].flatMap(({ war, end }) => (end ? [war, end] : [war])) : [])]
/** The passage on the event that the line under the title names. It is the longest of its history. */
export const chiefOf = ({ plan }: { plan: Pick<Plan, 'chapters' | 'subject'> }): Item | undefined => (plan.subject === null ? undefined : plan.chapters.flatMap(({ items }) => items).find((item) => item.role !== 'line' && item.role !== 'office' && within({ item: item }).includes(plan.subject!.event)))

/** Years after a catastrophe in which nothing light is told. */
export const hush: Record<Tier, number> = { few: 2, ten: 3, hundred: 9, billion: 16, end: 99 }
/** How a government came or went, inside a country. */
const rule = new Set<Happening['type']>(['coup', 'uprising', 'democracy-falls', 'democracy-rises'])
/** What an office says of a war at home, which the reader must have heard of. */
const wars = new Set<Remark['moment']>(['war', 'again', 'still', 'abroad', 'peace'])

export function planOf({ century, words, kept = new Set(), office = true, telling }: {
  century: Century; words: Words
  /** Keys of events another version of this century told, which stay where they can. */
  kept?: Set<string>
  /** Whether an office tells it. A history written by hand has a narrator of its own. */
  office?: boolean; /** By whom, where it is not the office that the number gives it. */ telling?: Telling
}): Plan {
  const voice = drawsOf({ seed: century.seed + 900001 })
  const last = lastOf({ century: century }), events = century.events.filter((event) => event.n <= last)
  const until = century.stopped ?? century.to, spans = decadesOf({ century: century })
  const decadeOf = (year: number): number => spans.findIndex(([from, to]) => year >= from && year <= to)
  const loss = (event: Happening): number => lossOf({ century: century, event: event })
  const arcs = arcsOf({ events: events, stopped: century.stopped }), graves = gravesOf({ century: century, events: events })
  const hushed = (year: number): boolean => graves.some((grave) => year >= grave.event.year && year - grave.event.year <= hush[grave.tier])
  /** The first years after a twentieth of humanity died, in which nothing small is told. */
  const stunned = (year: number): boolean => graves.some((grave) => (grave.tier === 'end' || grave.tier === 'billion' || grave.dead >= twentieth * century.world[Math.max(0, grave.event.year - 1 - century.from)].pop) && year >= grave.event.year && year - grave.event.year <= 3)
  /** Those killed by a war inside a country. In the years in which it also fought another state, whose dead are told with that war, it is given what it took in its other years. */
  const fallen = ({ iso3, from, to }: { iso3: string; from: number; to: number }): number => {
    const at = century.ids.indexOf(iso3), years = Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k), own = years.filter((year) => century.series.interstate[(year - century.from) * century.ids.length + at] !== 2)
    const runs = own.reduce<[number, number][]>((found, year) => { const last = found.at(-1); if (last && last[1] === year - 1) last[1] = year; else found.push([year, year]); return found }, [])
    return own.length === 0 ? 0 : (runs.reduce((sum, [first, last]) => sum + deadIn({ century: century, place: iso3, from: first, to: last }), 0) / own.length) * years.length
  }
  const tolls = new Map<Arc, number>()
  const toll = (arc: Arc): number => {
    const known = tolls.get(arc)
    if (known !== undefined) return known
    const dead = arc.between ? [arc, ...arc.allies].reduce((sum, side) => sum + (side.end?.size ?? 0), 0) : fallen({ iso3: arc.places[0], from: arc.war.year, to: lastYear({ arc: arc, until: until }) })
    tolls.set(arc, dead)
    return dead
  }
  const seat = seatOf({ seed: century.seed, telling: telling }), home = office ? seat.iso3 : ''
  /** What happened in the country of the office: how it was governed, its famines, and the treaty it had waited for. */
  const domestic = (event: Happening): boolean => event.places.includes(home) && event.detail !== 'known' && (rule.has(event.type) || event.type === 'famine' || event.type === 'takeover' || (event.type === 'interstate-end' && event.detail === 'ousted') || (event.type === 'thread' && seat.treaty !== undefined && event.about === `${home}:${seat.treaty}`))
  const warOfHome = (arc: Arc): boolean => office && !arc.known && [arc, ...arc.allies].some((side) => side.places.includes(home))
  /** The part of a people that something killed. */
  const share = ({ event, dead }: { event: Happening; dead: number }): number => { const at = century.ids.indexOf(event.places[0] ?? ''); return at < 0 ? 0 : dead / Math.max(1, century.series.pop[Math.max(0, event.year - 1 - century.from) * century.ids.length + at]) }
  const subject = office ? subjectOf({ century: century, home: home, borders: words.borders, treaty: seat.treaty, arcs: arcs, toll: toll, luck: (id) => voice.uniform('subject', id, 0) }) : null

  // 1. What could have a passage of its own. Epidemics a few years apart are one candidate.
  /** `kind`: what it is weighed against. Of two of a kind the one with more dead is told first, so that the list never holds a heavier one than a passage above it. */
  type Candidate = { item: Item; weight: number; type: string; kind: string }
  /** Whether it is what the line under the title names. */
  const named = ({ item }: Candidate): boolean => subject !== null && within({ item: item }).includes(subject.event)
  const deathly = (dead: number): number => 45 * Math.max(0, Math.log10(Math.max(1, dead) / 5e4)) + (dead >= greatFrom ? 60 : 0)
  const candidates: Candidate[] = [], held = new Set<Happening>()
  const offer = ({ item, weight, type, kind = type }: { item: Omit<Item, 'id'>; weight: number; type: string; kind?: string }): void => {
    const event = item.events[0]
    for (const other of [...item.events, ...(item.near ?? []), ...(item.arc ? [item.arc.war, item.arc.end] : [])]) if (other) held.add(other)
    // What killed a large part of a small people weighs as much as what killed more in a large one, and what happens next door more than the same far away.
    const part = office ? 60 * Math.max(0, Math.log10(Math.max(1e-6, share({ event: event, dead: item.dead })) / 0.003)) : 0, next = office && event.places.some((iso3) => words.borders[home]?.includes(iso3)) ? 1.6 : 1
    candidates.push({ item: { ...item, id: `${item.role}:${event.key}` }, type: type, kind: kind, weight: (weight + part) * next * (0.8 + 0.4 * voice.uniform('weight', event.key, 0)) * (event.places.includes(home) ? 3 : 1) * (kept.has(event.key) ? 4 : 1) })
  }
  const taken = (arc: Arc): boolean => arc.end?.detail === 'taken'
  const struckIn = (event: Happening): Arc | undefined => arcs.find((arc) => [arc, ...arc.allies].some((side) => side.struck === event))
  const graveItem = (grave: Grave, near: Happening[] = [], bombs: Grave[] = []): void =>
    offer({ item: { ...(bombs.length > 0 ? { bombs: bombs } : {}), year: grave.event.year, kind: 'grave', role: 'grave', grave: grave, near: near, arc: grave.cause === 'nuclear' ? struckIn(grave.event) : undefined, events: [grave.event], dead: grave.dead + near.reduce((sum, event) => sum + loss(event), 0) + bombs.reduce((sum, bomb) => sum + bomb.dead, 0) }, weight: 400 + deathly(grave.dead), type: grave.cause, kind: grave.cause === 'made' ? 'plague' : grave.cause === 'hunger' ? 'hazard' : grave.cause })
  /** A war is told with what it was about. One that neither the files nor the record give a reason for is left to the list, unless a million people died in it, and then the text says so. */
  const reasoned = (event: Happening): boolean => (words.strife !== undefined && whyFight({ run: century, event: event, setup: words.strife, words: words }) !== null) || event.because.map((n) => century.events[n]).some((cause) => cause?.type === 'clash' && event.year - cause.year <= 7 && cause.places.join() === event.places.join()) || quarrelOf({ words: words, places: event.places })
  // The nuclear weapons of one war are told together, where the one stands that killed the most.
  const sameWar = (a: Grave, b: Grave): boolean => a !== b && a.cause === 'nuclear' && b.cause === 'nuclear' && struckIn(a.event) !== undefined && struckIn(a.event) === struckIn(b.event)
  for (const grave of graves) if (grave.event.type !== 'pandemic' && grave.cause !== 'war') {
    const others = office ? graves.filter((other) => sameWar(grave, other)) : []
    if (grave.tier === 'end' || !others.some((other) => other.tier === 'end' || other.dead > grave.dead || (other.dead === grave.dead && other.event.n < grave.event.n))) graveItem(grave, [], others)
  }
  const waves: Happening[][] = []
  for (const event of events.filter((entry) => entry.type === 'pandemic')) { const now = waves.at(-1); if (now && event.year - now.at(-1)!.year <= oneWave) now.push(event); else waves.push([event]) }
  for (const wave of waves) {
    const worst = [...wave].sort((a, b) => Number(b.year === century.stopped) - Number(a.year === century.stopped) || loss(b) - loss(a))[0], grave = graves.find((entry) => entry.event === worst), near = wave.filter((event) => event !== worst)
    if (grave) graveItem(grave, near)
    else offer({ item: { year: worst.year, kind: 'event', role: 'event', near: near, events: [worst], dead: loss(worst) }, weight: deathly(loss(worst)), type: 'plague' })
  }
  for (const arc of arcs) {
    // What was being fought in 2025 is told where it ends. An office can come back to it; a book written by hand has its own words for it.
    if (held.has(arc.war) || (arc.known && (!office || !arc.end)) || (!office && arc.war.year >= until - 1 && !taken(arc) && toll(arc) < greatFrom)) continue
    const late = arc.war.year >= until - 1, known = !arc.between || quarrelOf({ words: words, places: arc.places })
    if (office && !arc.known && !warOfHome(arc) && !known && !reasoned(arc.war) && toll(arc) < greatFrom && !taken(arc) && !(subject?.event && [arc.war, arc.end].includes(subject.event))) continue
    const fallen = falls({ arc: arc }).length > 0, dim = office && (arc.known || late || (!known && !reasoned(arc.war))) ? 0.2 : 1
    offer({ item: { year: arc.known ? arc.end!.year : arc.war.year, kind: 'event', role: 'war', arc: arc, events: [arc.known ? arc.end! : arc.war], dead: toll(arc) }, type: office && fallen ? 'fall' : taken(arc) ? 'taken' : arc.between ? 'between' : 'war', weight: dim * (weigh({ event: arc.war, century: century }) + deathly(toll(arc)) + (taken(arc) ? (office ? 100 : 200) : arc.end?.detail === 'ousted' ? 40 : 0)) })
  }
  const degrees = events.filter((event) => event.type === 'warming')
  for (const event of events) {
    if (held.has(event) || event.detail === 'known' || event.detail === 'ally') continue
    const single = event.type === 'famine' || event.type === 'hazard' || event.type === 'takeover' || rule.has(event.type) || (office && domestic(event)) || event.type === 'shortage' || (event.type === 'slump' && event.places.length === 0) || (event.type === 'ai' && event.about !== 'escape') || (event.type === 'warming' && ((event.size ?? 0) >= 3 || event === subject?.event)) || broughtDown({ event: event, arcs: arcs })
    if (!single || (event.type === 'warming' && event !== (degrees.includes(subject?.event as Happening) ? subject?.event : degrees.at(-1)))) continue
    const dead = event.type === 'famine' || event.type === 'hazard' ? loss(event) : 0
    if (event.type === 'hazard' && dead < 1000) continue
    offer({ item: { year: event.year, kind: 'event', role: 'event', events: [event], dead: dead }, type: rule.has(event.type) ? 'rule' : office && event.type === 'interstate-end' ? 'fall' : office && event.type === 'ai' && event.about === 'remote-work' ? 'desks' : event.type, weight: weigh({ event: event, century: century }) + deathly(dead) + (event.type === 'takeover' ? 80 : 0) })
  }

  // 2. What has to be told, and then the weightiest, without too many of a type, of a country or of a decade.
  const part = (until - century.from) / (century.to - century.from), chosen: Candidate[] = [], pool = [...candidates]
  const near = (entry: Candidate, { of = 0.5 }: { of?: number } = {}): number => entry.weight * Math.pow(of, chosen.filter((other) => other.type === entry.type).length) * Math.pow(0.4, chosen.filter((other) => other.item.events[0].places.some((iso3) => entry.item.events[0].places.includes(iso3))).length) * Math.pow(0.5, chosen.filter((other) => decadeOf(other.item.year) === decadeOf(entry.item.year)).length)
  const best = (open: Candidate[], worth: (entry: Candidate) => number): Candidate => { const next = open.reduce((first, entry) => (worth(entry) > worth(first) ? entry : first)); pool.splice(pool.indexOf(next), 1); return next }
  if (!office) {
    const room = Math.max(3, Math.round(beside.usual * part)), forced = ({ item }: Candidate): boolean => item.role === 'grave' || (item.arc?.between === true && (item.dead >= greatFrom || taken(item.arc)))
    while (chosen.length < beside.most) {
      const open = chosen.length < room ? pool : pool.filter((entry) => forced(entry) || entry.item.dead >= greatFrom)
      if (open.length === 0) break
      const next = best(open, (entry) => (forced(entry) ? 1e4 : 1) * near(entry))
      if (decadeOf(next.item.year) >= 0 && (forced(next) || next.item.dead >= greatFrom || !stunned(next.item.year))) chosen.push(next)
    }
  } else {
    const take = (entry: Candidate): void => { pool.splice(pool.indexOf(entry), 1); chosen.push(entry) }, inside = (entry: Candidate): boolean => decadeOf(entry.item.year) >= 0
    const own = (entry: Candidate): boolean => entry.item.events.some(domestic) || (entry.item.arc !== undefined && warOfHome(entry.item.arc)), count = (test: (entry: Candidate) => boolean): number => chosen.filter(test).length
    const small = (entry: Candidate): boolean => entry.item.dead < grim && !own(entry), news = (entry: Candidate): boolean => entry.type === 'desks' || entry.type === 'ai' || entry.type === 'warming' || entry.type === 'slump' || entry.type === 'shortage'
    /** Whether there is room for one more of its kind, and the years are not those in which nobody told small things. */
    const open = (entry: Candidate): boolean => inside(entry) && !(entry.item.arc !== undefined && entry.item.dead < 1e4 && entry.type !== 'fall') && (count((other) => other.type === entry.type) < (atMost[entry.type] ?? 2) || (own(entry) && count(own) < 2)) && !(small(entry) && stunned(entry.item.year)) && !(news(entry) && hushed(entry.item.year))
    const next = (test: (entry: Candidate) => boolean): Candidate | undefined => pool.filter((entry) => open(entry) && test(entry)).sort((a, b) => near(b, { of: 0.3 }) - near(a, { of: 0.3 }))[0]
    const fill = (test: (entry: Candidate) => boolean, until: () => boolean): void => { while (!until()) { const entry = next(test); if (entry === undefined) return; take(entry) } }
    // What the line under the title names, and every catastrophe that killed a hundred million. Of the lesser ones the two deadliest.
    for (const entry of candidates.filter((entry) => inside(entry) && (named(entry) || (entry.item.grave !== undefined && !['few', 'ten'].includes(entry.item.grave.tier))))) take(entry)
    for (const entry of pool.filter((entry) => inside(entry) && entry.item.dead >= labelledFrom).sort((a, b) => b.item.dead - a.item.dead)) if (count((other) => other.item.dead >= labelledFrom) < 2 && open(entry)) take(entry)
    // The first use of a nuclear weapon since 1945 is news in every country, however few it killed.
    fill(({ type }) => type === 'nuclear', () => count(({ type }) => type === 'nuclear') >= 1)
    // The deadliest events have a passage each before the office has a scene, whatever they are.
    for (const entry of candidates.filter((entry) => inside(entry) && entry.item.dead >= deadlyFrom).sort((a, b) => b.item.dead - a.item.dead).slice(0, deadliest)) if (!chosen.includes(entry)) take(entry)
    // Its own country, then something good, then the weightiest of the rest.
    fill(own, () => count(own) >= homes)
    fill((entry) => entry.item.events[0].type === 'democracy-rises' || entry.item.events[0].type === 'thread', () => count(({ item }) => ['democracy-rises', 'thread'].includes(item.events[0].type)) >= 1)
    if (voice.uniform('machines', 'told', 0) < machines) fill(({ type }) => type === 'desks', () => count(({ type }) => type === 'desks') >= 1)
    const room = Math.max(3, Math.round((voice.uniform('room', 'told', 0) < 0.5 ? usual : usual - 1) * part))
    fill((entry) => entry.type !== 'desks' && !own(entry), () => chosen.length >= room)
  }
  // A decade that has nothing else and is not a dark one may have something that killed nobody. Each sentence about an invention or a date belongs to one office.
  const mild = (year: number): boolean => !hushed(year) && !chosen.some(({ item }) => decadeOf(item.year) === decadeOf(year))
  const lineFor = (event: Happening): boolean => { const told = toldOf({ words: words, event: event, plain: true }); return told !== undefined && dealt({ told: told, event: event, office: seats.findIndex(({ iso3 }) => iso3 === home) }).length > 0 }
  const news = !office ? [] : events.filter((event) => (event.type === 'technology' || event.type === 'scheduled') && event.year !== century.stopped && lineFor(event))
    .map((event) => ({ event: event, weight: (event.type === 'technology' ? 1.5 : 1) * voice.uniform('news', event.key, 0) * (kept.has(event.key) ? 4 : 1) })).sort((a, b) => b.weight - a.weight)
  for (const { event } of news) {
    if (chosen.length > usual + 1 || chosen.filter(({ type }) => type === 'news').length >= bright) break
    if (mild(event.year)) chosen.push({ item: { id: `event:${event.key}`, year: event.year, kind: 'event', role: 'event', events: [event], dead: 0 }, type: 'news', kind: 'news', weight: 0 })
  }
  const chapters: Span[] = spans.map(([from, to]) => ({ from: from, to: to, items: [] }))
  for (const { item } of chosen) chapters[decadeOf(item.year)].items.push(item)
  const voiced = office ? voiceOf({ century: century, spans: spans, events: events, arcs: arcs, graves: graves, told: chosen.map(({ item }) => item), hushed: hushed, stunned: stunned, voice: voice, seat: seat, most: echoes }) : null

  // 3. The office, behind what it speaks of or between two entries. A war at home that it speaks of and that has no passage is announced in a sentence, in its first year;
  // the end of one that was being fought in 2025, in its last. One that began in an earlier chapter is named where the office speaks of it.
  const announced = new Set<Arc>(), since = new Map<Remark, Arc | null>()
  /** The war at home of 2025 where the record holds nothing but its end. */
  const older = (year: number): Arc | undefined => { const end = events.filter((event) => event.type === 'conflict-end' && event.places[0] === home && event.year <= year).at(-1); return end && !arcs.some((arc) => arc.places[0] === home && arc.war.year <= end.year) ? { places: [home], between: false, war: end, cool: null, end: end, struck: null, allies: [], known: true } : undefined }
  for (const remark of voiced?.remarks.flat() ?? []) {
    if (!wars.has(remark.moment)) continue
    const mine = arcs.filter((arc) => [arc, ...arc.allies].some((side) => side.places.includes(home)) && arc.war.year <= remark.years[0]), year = remark.years[0]
    const arc = remark.moment === 'peace' ? mine.filter((entry) => entry.end && entry.end.year <= year).sort((a, b) => b.end!.year - a.end!.year)[0] ?? ([...since.values()].includes(null) ? undefined : older(year)) : (mine.find((entry) => entry.war === remark.cause) ?? mine.find((entry) => (entry.end?.year ?? until) >= year))
    // A war that is not in the record was being fought before it began.
    if (!arc && remark.moment !== 'peace' && since.size === 0 && [century.series.civil, century.series.interstate].some((series) => series[century.ids.indexOf(home)] === 2)) since.set(remark, null)
    if (!arc || announced.has(arc) || chosen.some(({ item }) => item.arc === arc)) continue
    const known = arc.known && remark.moment === 'peace', event = known ? arc.end! : arc.war
    // Two wars at home a few years apart, over whatever it is, need one announcement. So do two with the same enemy.
    if ([...announced].some((other) => !other.known && !arc.known && other.between === arc.between && (!arc.between || other.places.join() === arc.places.join()) && Math.abs(other.war.year - event.year) <= 6)) continue
    if (!known && (arc.known || decadeOf(event.year) < decadeOf(year))) { announced.add(arc); since.set(remark, arc); continue }
    if (decadeOf(event.year) < 0) continue
    announced.add(arc)
    if (known) remark.cause = event
    chapters[decadeOf(event.year)].items.push({ id: `line:${event.key}`, year: event.year, kind: 'event', role: 'line', arc: arc, events: [event], dead: 0 })
  }
  chapters.forEach(({ from, to, items }, at) => {
    items.sort((a, b) => a.year - b.year || a.events[0].n - b.events[0].n)
    const put = ({ remark, year, slot }: { remark: Remark; year: number; slot: number }): void => {
      const said: Said = { moment: remark.moment, year: year, gaps: remark.gapsIn(year) }, war = since.get(remark)
      items.splice(slot, 0, { id: `office:${from}:${Object.values(said.gaps).join(' ')}:${remark.moment}${war === undefined ? '' : `:${war?.war.key ?? 'since'}`}`, year: year, kind: 'return', role: 'office', events: [], dead: 0, places: [home], said: said, ...(war === undefined ? {} : { since: war }) })
    }
    for (const remark of voiced?.remarks[at] ?? []) {
      const { years, cause } = remark, told = cause ? items.findLastIndex((item) => item.events[0] === cause || (item.arc?.war === cause && !item.arc.known) || item.near?.includes(cause)) : -1
      // Words on a war that goes on stand in a year in which it is fought.
      if (told >= 0 && remark.moment === 'still') { put({ remark: remark, year: years[0], slot: Math.max(told, items.findLastIndex((item) => item.year <= years[0])) + 1 }); continue }
      if (told >= 0) { put({ remark: remark, year: Math.max(items[told].year, Math.min(years[0], items[told + 1]?.year ?? years[0])), slot: told + 1 }); continue }
      // Its light words do not stand right behind the dead: they come before them, or some years after.
      const slots = Array.from({ length: items.length + 1 }, (_, slot) => {
        const before = items[slot - 1], next = items[slot], wait = remark.light && (before?.dead ?? 0) >= heavyFrom ? 3 : 0
        const fits = years.filter((year) => year >= (before ? before.year + wait : from) && year <= (next?.year ?? to))
        return { slot: slot, year: fits[Math.floor(voice.uniform('office year', String(from), slot) * fits.length)] }
      }).filter(({ year }) => year !== undefined)
      const free = slots[Math.floor(voice.uniform('office slot', String(from), 0) * slots.length)] ?? { slot: items.filter((item) => item.year <= years[0]).length, year: years[0] }
      put({ remark: remark, year: free.year, slot: free.slot })
    }
  })
  return { graves: graves, arcs: arcs, chapters: chapters, voice: voiced, subject: subject, toll: toll }
}
