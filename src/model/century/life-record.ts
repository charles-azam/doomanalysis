import { drawsOf } from './draws.ts'
import { hungerOf } from './measure.ts'
import { endingOf } from './notes.ts'
import type { Cast, Century, Happening, Pairs, Setup } from './setup.ts'

/** What the record holds for one country, read as somebody who lived there would need it: its fights from first to last, its worst years, and what moved its figures. */

/** What is asked about the fights between states: their quarrels, who lies beside whom, and who was shooting when the record opens. A whole `Setup` is one. */
export type Strife = { casts: Record<string, Pick<Cast, 'rivals'>>; pairs: Pick<Pairs, 'near' | 'land' | 'fighting'> }

/** A fight from its first year to its last: inside the country, or with one other state. */
export type Fight = {
  /** The other state, or null for a fight inside the country. */
  foe: string | null
  about?: string
  /** The year it began, or null when the record opens with it. */
  began: number | null
  /** Everything the record says of it, and the events at which it became a war. One that rises, cools and rises again is still one war. */
  events: Happening[]; wars: Happening[]
  /** Already a war when the record opens. */
  open: boolean
  end: Happening | null; over: number | null
}
const inside = new Set<Happening['type']>(['conflict-start', 'war-start', 'conflict-rise', 'conflict-cool', 'conflict-end'])
const between = new Set<Happening['type']>(['clash', 'interstate-war', 'interstate-rise', 'interstate-end', 'nuclear-use'])
/** The five that fight worldwide, and so mostly far from their own homes. The same five as in the engine. */
const reach = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA'])
const pairOf = (a: string, b: string): string => [a, b].sort().join('-')

export const isWar = (fight: Fight): boolean => fight.open || fight.wars.length > 0
/** Whether it had been a war by the end of a year. Small fighting can become one long after somebody's life. */
export const wasWar = ({ fight, year }: { fight: Fight; year: number }): boolean => fight.open || fight.wars.some((war) => war.year <= year)
/** How far the fighting inside a country went in a year: 0 none, 1 in part of the country, 2 a war. */
export const civilIn = ({ century, iso3, year }: { century: Century; iso3: string; year: number }): number => century.series.civil[(year - century.from) * century.ids.length + century.ids.indexOf(iso3)]
/** Whether two states can shoot at each other across a border or a strait. */
export const besideEachOther = ({ setup, a, b }: { setup: Strife; a: string; b: string }): boolean => setup.pairs.near.includes(pairOf(a, b))
/** Whether a war with another state is fought where people of this country live. */
export function atHome({ setup, iso3, foe }: { setup: Strife; iso3: string; foe: string }): boolean {
  return !reach.has(iso3) || setup.pairs.near.includes(pairOf(iso3, foe))
}

/** What a life looks up again and again, sorted once for each century: the events that name a country, those that reach everyone, the allies that came in, the bombs, and the famines with their years. */
type Index = { of: Map<string, Happening[]>; everyone: Happening[]; allies: Map<number, Happening[]>; alarmed: Set<number>; bombs: Happening[]; plagues: Happening[]; famines: Famine[]; /** How many a famine killed in one country in one year, by both. */ starved: Map<string, number> }
/** Whether a war with another state is fought in a year where people of this country live. */
export const attackedIn = ({ century, setup, iso3, fights, year }: { century: Century; setup: Strife; iso3: string; /** All the fights of the country. */ fights: Fight[]; year: number }): boolean => century.series.interstate[(year - century.from) * century.ids.length + century.ids.indexOf(iso3)] === 2
  && fights.some((fight) => fight.foe !== null && isWar(fight) && atHome({ setup: setup, iso3: iso3, foe: fight.foe }) && (fight.wars[0]?.year ?? century.from) <= year && (fight.over ?? century.to + 1) > year)
/** Whether a year is one of war at home, with another state or inside the country. */
export const warIn = (asked: { century: Century; setup: Strife; iso3: string; fights: Fight[]; year: number }): boolean => civilIn(asked) === 2 || attackedIn(asked)
/** A famine, the years it lasted and how many it killed in each of them. */
export type Famine = { event: Happening } & ReturnType<typeof hungerOf>
const indexes = new WeakMap<Century, Index>()
const wide = new Set<Happening['type']>(['technology', 'ai', 'ruin', 'nuclear-use', 'takeover', 'pandemic', 'warming', 'interstate-war', 'interstate-rise'])
export function indexOf({ century }: { century: Century }): Index {
  const known = indexes.get(century)
  if (known) return known
  const index: Index = { of: new Map(), everyone: [], allies: new Map(), alarmed: new Set(), bombs: [], plagues: [], famines: [], starved: new Map() }
  for (const event of century.events) {
    for (const id of new Set(event.places)) { const list = index.of.get(id); if (list) list.push(event); else index.of.set(id, [event]) }
    if (event.places.length === 0 || wide.has(event.type) || endingOf({ event: event })?.how === 'taken') index.everyone.push(event)
    // The powers that came in on the side of a country attacked, by the event that began the war.
    if (event.detail === 'ally') index.allies.set(event.because[0], [...(index.allies.get(event.because[0]) ?? []), event])
    if (event.type === 'nuclear-use') { index.bombs.push(event); for (const n of event.because) if (century.events[n]?.detail === 'alarm') index.alarmed.add(n) }
    if (event.type === 'pandemic') index.plagues.push(event)
    if (event.type === 'famine') {
      const famine = { event: event, ...hungerOf({ century: century, event: event }) }
      index.famines.push(famine)
      for (let year = famine.from; year <= famine.to; year++) index.starved.set(`${event.places[0]}:${year}`, famine.yearly)
    }
  }
  indexes.set(century, index)
  return index
}
/** How far a quarrel between two states had gone by the end of the second year, by the country files, as the engine reads them. Null where one has no file. */
function readIn({ setup, pair }: { setup: Strife; pair: string }): number | null {
  const [a, b] = pair.split('-')
  if (!setup.casts[a] || !setup.casts[b]) return null
  const rivals = [...setup.casts[a].rivals.filter((rival) => rival.iso3 === b), ...setup.casts[b].rivals.filter((rival) => rival.iso3 === a)].sort((x, y) => y.rung - x.rung || y.trend - x.trend)
  const rung = rivals[0] ? rivals[0].rung - Number(rivals[0].trend < 0) : 0
  return rung >= 5 ? 2 : rung === 4 ? 1 : 0
}

export function fightsOf({ century, setup, iso3 }: { century: Century; setup: Strife; iso3: string }): Fight[] {
  const i = century.ids.indexOf(iso3), n = century.ids.length
  const civil = (year: number): number => century.series.civil[(year - century.from) * n + i]
  const fights: Fight[] = []
  const fresh = ({ foe, began, open }: { foe: string | null; began: number | null; open: boolean }): Fight => {
    const fight: Fight = { foe: foe, began: began, events: [], wars: [], open: open, end: null, over: null }
    fights.push(fight)
    return fight
  }
  // Inside the country. The files of the second year can open or close a fight without an event.
  let now: Fight | null = civil(century.from) > 0 ? fresh({ foe: null, began: null, open: civil(century.from) === 2 }) : null
  const second = century.from + 1
  if (second <= century.to) {
    if (now === null && civil(second) > 0) now = fresh({ foe: null, began: second, open: false })
    else if (now !== null && civil(second) === 0) { now.over = second; now = null }
  }
  const mine = indexOf({ century: century }).of.get(iso3) ?? []
  for (const event of mine) {
    if (!inside.has(event.type) || event.places[0] !== iso3) continue
    if (event.type === 'conflict-start' || event.type === 'war-start') now = fresh({ foe: null, began: event.year, open: false })
    now ??= fresh({ foe: null, began: null, open: false })
    now.events.push(event)
    now.about ??= event.about
    if (event.type === 'war-start' || event.type === 'conflict-rise') now.wars.push(event)
    if (event.type === 'conflict-end') { now.end = event; now.over = event.year; now = null }
  }
  // With other states. A border fight that dies down leaves no event: the next one opens a new fight.
  const held = new Map<string, Fight>()
  for (const [pair, level] of Object.entries(setup.pairs.fighting[String(century.from)] ?? {})) {
    const [a, b] = pair.split('-')
    if (a !== iso3 && b !== iso3) continue
    const foe = a === iso3 ? b : a, fight = fresh({ foe: foe, began: null, open: level === 2 }), then = readIn({ setup: setup, pair: pair }) ?? level
    if (then >= level) { held.set(foe, fight); continue }
    // The files of the second year can close a war without an event, or leave shooting on the border.
    fight.over = second
    if (then > 0) held.set(foe, fresh({ foe: foe, began: second, open: false }))
  }
  for (const event of mine) {
    if (!between.has(event.type)) continue
    const foe = event.places.find((id) => id !== iso3)
    if (foe === undefined) continue
    const known = event.detail === 'known'
    let fight = held.get(foe)
    // The end that follows a nuclear use belongs to the war it stopped.
    if (event.type === 'interstate-end' && !fight) { const struck = fights.findLast((other) => other.foe === foe && other.end?.type === 'nuclear-use' && event.because.includes(other.end.n)); if (struck) { struck.events.push(event); continue } }
    if (event.type === 'clash' || event.type === 'interstate-war') {
      if (!fight || !known) { fight = fresh({ foe: foe, began: event.year, open: false }); held.set(foe, fight) }
    }
    if (!fight) { fight = fresh({ foe: foe, began: event.type === 'interstate-end' ? null : event.year, open: event.type === 'interstate-end' }); held.set(foe, fight) }
    fight.events.push(event)
    if (event.type === 'interstate-war' || event.type === 'interstate-rise') fight.wars.push(event)
    // After a ceasefire line the two can go to war again, and that is another war.
    if (event.type === 'interstate-end' || event.type === 'nuclear-use') { fight.end = event; fight.over = event.year; held.delete(foe) }
  }
  return fights.filter((fight) => fight.events.length > 0 || fight.began !== null || fight.open || fight.foe === null)
}

/** The share of a country's people who lived through a year. */
export function livedThrough({ century, iso3, year }: { century: Century; iso3: string; year: number }): number {
  const at = (year - century.from) * century.ids.length + century.ids.indexOf(iso3)
  return century.series.pop[at] / (century.series.pop[at] + century.series.killed[at])
}
/** The famines of a country, from first to last. */
export const faminesOf = ({ century, iso3 }: { century: Century; iso3: string }): Famine[] => indexOf({ century: century }).famines.filter(({ event }) => event.places[0] === iso3)
/** The share of a country's people who lived through a famine, or through those of its years that somebody knew. Nobody else who died in those years is counted. */
export function outlived({ century, famine, from, to }: { century: Century; famine: Famine; from: number; to: number }): number {
  const home = century.ids.indexOf(famine.event.places[0] ?? '')
  let share = 1
  for (let year = Math.max(from, famine.from); year <= Math.min(to, famine.to); year++) { const at = (year - century.from) * century.ids.length + home; share *= 1 - famine.yearly / (century.series.pop[at] + century.series.killed[at]) }
  return share
}
/** People killed in the world in one year. */
export const deadIn = ({ century, year }: { century: Century; year: number }): number => (year <= century.from ? 0 : century.world[year - century.from].dead - century.world[year - century.from - 1].dead)

/** A year, or the years of one war or one famine, that nobody who lived through them forgets: more than ten million dead in the world, or one in a hundred at home. */
export type Catastrophe = {
  kind: 'plague' | 'bomb' | 'machine' | 'disaster' | 'war' | 'famine'
  /** The event it is told with, or null where a war had begun before this life and outlasts it, or a famine had. The fight is the reader's own country's, if it is one. */
  event: Happening | null; fight: Fight | null
  from: number; to: number
  /** The dead, and the share of the reader's country that lived through those years. */
  dead: number; lived: number
  /** Whether the record of the world stops in that year, and whether this is the event that says how many lived: one for each year. */
  last: boolean; counts: boolean
}
const kindOf: Partial<Record<Happening['type'], Catastrophe['kind']>> = { pandemic: 'plague', 'nuclear-use': 'bomb', ai: 'machine', ruin: 'machine', hazard: 'disaster' }
export const manyDead = 1e7, oneInHundred = 0.01

/** The event with which the record of the world stops, in a century that does not reach 2100. */
export function lastEvent({ century }: { century: Century }): Happening | null {
  if (century.stopped === null) return null
  return century.events.filter((event) => event.year === century.stopped && ['nuclear-use', 'pandemic', 'ruin'].includes(event.type)).at(-1) ?? null
}

export function catastrophesOf({ century, iso3, from, to, fights }: { century: Century; iso3: string; from: number; to: number; fights: Fight[] }): Catastrophe[] {
  const found: Catastrophe[] = [], wars = new Map<Fight | Happening, Catastrophe>()
  const final = lastEvent({ century: century })
  const starved = indexOf({ century: century }).starved, row = (year: number, id: string): number => (year - century.from) * century.ids.length + century.ids.indexOf(id)
  /** The dead of a year without those of a famine, which has an entry of its own. */
  const killed = (year: number, id: string): number => Math.max(0, century.series.killed[row(year, id)] - (starved.get(`${id}:${year}`) ?? 0))
  const spared = (year: number): number => 1 - killed(year, iso3) / (century.series.pop[row(year, iso3)] + century.series.killed[row(year, iso3)])
  const within = (event: Happening | null | undefined): event is Happening => !!event && event.year >= from && event.year <= to && event.type !== 'nuclear-use'
  // A famine counts with all its years, or with one that nothing else explains.
  for (const famine of faminesOf({ century: century, iso3: iso3 })) {
    const last = Math.min(famine.to, to, (century.stopped ?? Infinity) - 1), lived = outlived({ century: century, famine: famine, from: from, to: last })
    const years = Array.from({ length: Math.max(0, last - Math.max(from, famine.from) + 1) }, (_, k) => Math.max(from, famine.from) + k)
    if (1 - lived < oneInHundred && !years.some((year) => 1 - livedThrough({ century: century, iso3: iso3, year: year }) >= oneInHundred && 1 - spared(year) < oneInHundred)) continue
    if (years.length > 0) found.push({ kind: 'famine', event: within(famine.event) ? famine.event : null, fight: null, from: famine.from, to: last, dead: famine.dead, lived: lived, last: false, counts: true })
  }
  for (let year = from; year <= to; year++) {
    const dead = deadIn({ century: century, year: year }), lived = spared(year)
    if (dead <= manyDead && 1 - lived < oneInHundred) continue
    const sudden = century.events
      .filter((event) => event.year === year && (event.type === 'pandemic' || event.type === 'nuclear-use' || event.type === 'ruin' || (event.type === 'ai' && event.about === 'escape') || event.type === 'hazard') && (final === null || event.n <= final.n))
      .sort((a, b) => (b.size ?? 0) - (a.size ?? 0))
    const great = sudden.filter((event, k) => event === final || (event.size ?? 0) > manyDead || (k === 0 && dead > manyDead && (event.size ?? 0) > 0.5 * dead))
    const own = 1 - lived >= oneInHundred ? sudden.filter((event) => event.places[0] === iso3 && (event.size ?? 0) > 0.5 * killed(year, iso3)) : []
    const told = [...new Set([...great, ...own])].sort((a, b) => a.n - b.n)
    told.forEach((event, k) => found.push({ kind: kindOf[event.type] ?? 'disaster', event: event, fight: null, from: year, to: year, dead: event.size ?? dead, lived: lived, last: year === century.stopped, counts: k === told.length - 1 }))
    if (told.length > 0) continue
    // No single blow explains it: the dead are those of a war, at home first.
    const home = 1 - lived >= oneInHundred ? fights.filter((fight) => isWar(fight) && (fight.over ?? century.to) >= year && (fight.open || fight.wars[0].year <= year)) : []
    const fight = home.find((entry) => entry.foe !== null) ?? home[0] ?? null
    const abroad = fight === null ? worstWar({ century: century, year: year, killed: killed }) : null
    const key = fight ?? abroad?.start ?? null, known = key ? wars.get(key) : undefined
    if (known) { known.to = year; if (abroad) known.dead += abroad.dead; continue }
    if (fight) {
      const first = Math.max(from, fight.wars[0]?.year ?? from), last = Math.min(to, fight.over ?? to)
      const years = Array.from({ length: last - first + 1 }, (_, k) => first + k)
      const entry: Catastrophe = {
        kind: 'war', fight: fight, event: within(fight.end) ? fight.end : (fight.wars.filter(within)[0] ?? null), from: year, to: year, dead: years.reduce((sum, when) => sum + killed(when, iso3), 0),
        lived: years.reduce((share, when) => share * spared(when), 1), last: false, counts: true,
      }
      found.push(entry)
      wars.set(fight, entry)
    } else if (abroad) {
      const entry: Catastrophe = { kind: 'war', fight: null, event: [abroad.start, abroad.end].find(within) ?? null, from: year, to: year, dead: abroad.dead, lived: lived, last: false, counts: true }
      found.push(entry)
      wars.set(abroad.start, entry)
    }
  }
  return found.sort((a, b) => a.from - b.from)
}
/** The war that killed most in a year, found by the country that lost most people. */
function worstWar({ century, year, killed }: { century: Century; year: number; killed: (year: number, id: string) => number }): { start: Happening; end: Happening | null; dead: number } | null {
  const open = new Map<string, Happening>()
  for (const event of century.events) {
    if (event.year > year) break
    const war = event.places.join()
    if (event.type === 'interstate-war' || event.type === 'interstate-rise' || event.type === 'war-start' || event.type === 'conflict-rise') open.set(war, event)
    if (event.year < year && (event.type === 'interstate-end' || event.type === 'nuclear-use' || event.type === 'conflict-end' || event.type === 'conflict-cool')) open.delete(war)
  }
  const dead = (event: Happening): number => event.places.reduce((sum, id) => sum + killed(year, id), 0)
  const start = [...open.values()].sort((a, b) => dead(b) - dead(a) || Number(a.detail === 'ally') - Number(b.detail === 'ally'))[0]
  if (!start) return null
  const ends = start.places.length > 1 ? 'interstate-end' : 'conflict-end'
  return { start: start, end: century.events.find((event) => event.n > start.n && event.type === ends && event.places.join() === start.places.join()) ?? null, dead: dead(start) }
}
/** For how many years after it nothing light is told. */
export const hush = (entry: Catastrophe): number => (entry.lived < 0.9 ? 6 : entry.lived < 0.97 ? 4 : 2)

/** What stood behind the fall of a figure between two years, the closest first. */
export type Reason =
  | { kind: 'civil war' | 'fighting'; fight: Fight | null }
  | { kind: 'war'; fight: Fight }
  | { kind: 'catastrophe'; entry: Catastrophe }
  | { kind: 'slump' | 'blow'; event: Happening }
  | { kind: 'famine'; famine: Famine }
  | { kind: 'heat' } | { kind: 'poorer' }
  /** Nothing stands out. `every` says whether the figure went the same way in each of the years. */
  | { kind: 'slowly'; every: boolean }
export function reasonFor({ figure, century, iso3, fights, catastrophes, after, year }: { figure: 'safe' | 'air' | 'income' | 'life'; century: Century; iso3: string; fights: Fight[]; catastrophes: Catastrophe[]; after: number; year: number }): Reason {
  const civil = (when: number): number => civilIn({ century: century, iso3: iso3, year: when })
  const slowly = (): Reason => ({ kind: 'slowly', every: everyYear({ century: century, iso3: iso3, figure: figure, after: after, year: year, way: -1 }) })
  const during = (fight: Fight, when: number): boolean => (fight.began ?? century.from) <= when && (fight.over ?? century.to + 1) > when
  /** The year of the last shots has its dead too. */
  const through = (fight: Fight, when: number): boolean => (fight.began ?? century.from) <= when && (fight.over ?? century.to + 1) >= when
  const own = (when: number): Fight | null => fights.find((fight) => fight.foe === null && during(fight, when)) ?? null
  /** The years since the figure stood higher, the last first, and a fight that went on in one of them. */
  const spell = Array.from({ length: Math.max(1, year - after) }, (_, k) => year - k)
  const lately = (test: (fight: Fight, when: number) => boolean): Fight | undefined => fights.find((fight) => spell.some((when) => test(fight, when)))
  const sudden = catastrophes.filter((entry) => entry.kind !== 'war' && entry.kind !== 'famine' && entry.to > after - 2 && entry.from <= year)
  const struck = sudden.filter((entry) => 1 - entry.lived >= 0.005).at(-1), now = sudden.filter((entry) => entry.from === year).at(-1)
  // In its own year a catastrophe comes before any war that went on beside it.
  if (now && (figure === 'life' || 1 - now.lived >= 0.01)) return { kind: 'catastrophe', entry: now }
  // The dead of a year breathe no air, which the figure counts against that year alone.
  if (figure === 'air') return struck && struck.to >= year ? { kind: 'catastrophe', entry: struck } : { kind: 'heat' }
  if (figure === 'life') {
    // An epidemic, bombs or an earthquake too small to be remembered as one of the great ones.
    const blow = century.events.filter((event) => event.year > after && event.year <= year && (event.type === 'pandemic' || event.type === 'nuclear-use' || (event.type === 'hazard' && event.places[0] === iso3)) && (event.size ?? 0) > 0).sort((a, b) => (b.size ?? 0) - (a.size ?? 0))[0]
    const abroad = lately((fight, when) => fight.foe !== null && wasWar({ fight: fight, year: when }) && through(fight, when)), home = spell.find((when) => civil(when) === 2), small = spell.find((when) => civil(when) === 1)
    // A famine kills more than shells do, and is the reason where it took most of the dead of the year.
    const hungry = faminesOf({ century: century, iso3: iso3 }).filter((famine) => famine.from <= year && famine.to > after).at(-1), raging = hungry !== undefined && hungry.to >= year && hungry.yearly * 2 >= century.series.killed[(year - century.from) * century.ids.length + century.ids.indexOf(iso3)]
    if (hungry && raging) return { kind: 'famine', famine: hungry }
    return struck ? { kind: 'catastrophe', entry: struck } : abroad ? { kind: 'war', fight: abroad } : home !== undefined ? { kind: 'civil war', fight: own(home) } : hungry ? { kind: 'famine', famine: hungry } : blow ? { kind: 'blow', event: blow } : small !== undefined ? { kind: 'fighting', fight: own(small) } : slowly()
  }
  if (figure === 'safe') {
    if (civil(year) === 2) return { kind: 'civil war', fight: own(year) }
    const abroad = fights.find((fight) => fight.foe !== null && wasWar({ fight: fight, year: year }) && during(fight, year))
    if (abroad && century.series.interstate[(year - century.from) * century.ids.length + century.ids.indexOf(iso3)] === 2) return { kind: 'war', fight: abroad }
    if (struck) return { kind: 'catastrophe', entry: struck }
    if (civil(year) === 1) return { kind: 'fighting', fight: own(year) }
    // Fear outlasts the shots by some years, so a war that is over can still be what people listen for.
    const past = lately((fight, when) => fight.foe !== null && wasWar({ fight: fight, year: when }) && through(fight, when) && century.series.interstate[(Math.min(when, (fight.over ?? when) - 1) - century.from) * century.ids.length + century.ids.indexOf(iso3)] === 2), torn = spell.find((when) => civil(when) === 2)
    if (past) return { kind: 'war', fight: past }
    if (torn !== undefined) return { kind: 'civil war', fight: own(torn) }
    const output = (when: number): number => century.series.gdp[(when - century.from) * century.ids.length + century.ids.indexOf(iso3)]
    return output(year) < output(after) * 0.98 ? { kind: 'poorer' } : slowly()
  }
  if (struck) return { kind: 'catastrophe', entry: struck }
  const abroad = lately((fight, when) => fight.foe !== null && wasWar({ fight: fight, year: when }) && during(fight, when))
  if (abroad) return { kind: 'war', fight: abroad }
  const war = spell.find((when) => civil(when) === 2)
  if (war !== undefined) return { kind: 'civil war', fight: own(war) }
  const slumps = century.events.filter((event) => event.type === 'slump' && event.year > after && event.year <= year && (event.places.length === 0 || event.places[0] === iso3))
  // A slump that has been made good since is not what the fall comes from.
  const output = (when: number): number => century.series.gdp[(when - century.from) * century.ids.length + century.ids.indexOf(iso3)], open = slumps.filter((event) => output(year) < output(event.year - 1))
  const slump = open.filter((event) => event.places[0] === iso3).at(-1) ?? open.at(-1)
  return slump ? { kind: 'slump', event: slump } : slowly()
}

/** Whether a figure went one way, 1 for up and -1 for down, in each year between two. */
function everyYear({ century, iso3, figure, after, year, way }: { century: Century; iso3: string; figure: 'safe' | 'air' | 'income' | 'life'; after: number; year: number; way: 1 | -1 }): boolean {
  const series = { safe: century.series.safety, air: century.series.surroundings, income: century.series.gdp, life: century.series.life }[figure], at = (when: number): number => series[(when - century.from) * century.ids.length + century.ids.indexOf(iso3)]
  return year - after >= 2 && Array.from({ length: year - after }, (_, k) => after + k).every((when) => (at(when + 1) - at(when)) * way > 0)
}

/** How many years after the last shots a rise is still the fear of them leaving. */
const wearsOff = 12
/** What stood behind the rise of the share who feel safe: a war that ended or drew back comes first, then the fear that such a war left behind, which goes year by year. */
export type Relief =
  | { kind: 'war smaller' | 'war over' | 'fighting over' | 'richer' }
  | { kind: 'slowly'; every: boolean }
  | { kind: 'war abroad over'; foe: string }
  /** `most` where at least half of the fall has been made good, `soon` in the two years after it. */
  | { kind: 'mended'; entry: Catastrophe; most: boolean; soon: boolean }
  /** `over` is the year in which the last fighting at home ended, as the life prints it. */
  | { kind: 'fading'; over: number }
  /** `cooled` is the first year in which a war at home was no more than fighting in part of the country. */
  | { kind: 'cooling'; cooled: number }
export function reliefFor({ century, iso3, fights, catastrophes, after, year }: { century: Century; iso3: string; fights: Fight[]; catastrophes: Catastrophe[]; after: number; year: number }): Relief {
  const row = (when: number): number => (when - century.from) * century.ids.length + century.ids.indexOf(iso3)
  const then = century.series.civil[row(after)], now = century.series.civil[row(year)]
  if (then === 2 && now < 2) return { kind: now === 1 ? 'war smaller' : 'war over' }
  if (century.series.interstate[row(after)] === 2 && century.series.interstate[row(year)] < 2) {
    const ended = fights.find((fight) => fight.foe !== null && isWar(fight) && fight.over !== null && fight.over > after && fight.over <= year)
    if (ended?.foe) return { kind: 'war abroad over', foe: ended.foe }
  }
  if (then === 1 && now === 0 && century.series.interstate[row(year)] < 2) return { kind: 'fighting over' }
  const mended = catastrophes.filter((entry) => entry.kind !== 'famine' && entry.to <= after + 1 && 1 - entry.lived >= 0.005).at(-1)
  if (mended) {
    const safe = century.series.safety, before = safe[row(Math.max(century.from, mended.from - 1))], least = Math.min(...Array.from({ length: year - mended.from + 1 }, (_, k) => safe[row(mended.from + k)]))
    return { kind: 'mended', entry: mended, most: safe[row(year)] - least >= (before - least) / 2, soon: year - mended.to < 3 }
  }
  // The last shots at home, whichever fight they belong to. Shooting on a border dies down without a date, so nothing is counted from it.
  const known = fights.filter((fight) => (fight.began ?? century.from) <= year), quiet = now === 0 && century.series.interstate[row(year)] === 0 && known.every((fight) => fight.over !== null && fight.over <= year)
  const over = Math.max(...known.map((fight) => fight.over ?? 0), 0)
  const lasted = Array.from({ length: Math.max(0, year - over) }, (_, k) => over + 1 + k).every((when) => when < century.from || century.series.interstate[row(when)] === 0)
  if (quiet && lasted && over >= Math.max(century.from + 1, year - wearsOff)) return { kind: 'fading', over: over }
  let cooled = year
  while (cooled > century.from && century.series.civil[row(cooled)] === 1) cooled--
  if (now === 1 && century.series.civil[row(cooled)] === 2 && cooled + 1 >= year - wearsOff) return { kind: 'cooling', cooled: cooled + 1 }
  return century.series.gdp[row(year)] > century.series.gdp[row(after)] * 1.02 ? { kind: 'richer' } : { kind: 'slowly', every: everyYear({ century: century, iso3: iso3, figure: 'safe', after: after, year: year, way: 1 }) }
}

/** What two states were in when nuclear weapons were used: a war, shooting that was none, a ceasefire line, or nothing but an alarm or a crisis. A war already under way at the start has no event. */
export function beforeBomb({ century, event }: { century: Century; event: Happening }): { kind: 'war' | 'shooting' | 'line' | 'crisis'; cause: Happening | undefined } {
  const cause = event.because.map((n) => century.events[n]).find((other) => other !== undefined && other.places.length === 2)
  return { cause: cause, kind: cause?.detail === 'alarm' ? 'crisis' : cause?.type === 'clash' ? 'shooting' : cause?.type === 'interstate-end' ? 'line' : 'war' }
}
/** Who used nuclear weapons in a war, and how many were fired. A side that has none used none. */
export type Strike = { by: string[]; count: number }
/** The military stockpiles of 2026, as in the engine (Federation of American Scientists): nobody fires more than it has, and the other side answers in kind. */
const stockpiles: Record<string, number> = { RUS: 4400, USA: 3700, CHN: 620, FRA: 290, GBR: 225, IND: 190, PAK: 170, ISR: 90, PRK: 60 }
/** The event keeps its dead and not its weapons, so the number is drawn again as the engine drew it: the same seed, the same two states and the same year give the same weapons. */
export function strikeOf({ century, setup, event }: { century: Century; setup: Setup; event: Happening }): Strike {
  const sides = event.places.slice(0, 2), by = sides.filter((iso3) => setup.start.countries.some((country) => country.iso3 === iso3 && country.nuclear))
  const draws = drawsOf({ seed: century.seed }), pair = event.key.split(':')[1] ?? '', readings = setup.readings ?? []
  const judged = readings[Math.floor(draws.uniform('reading', 0, 0) * readings.length)] ?? setup.judgement
  const v = draws.uniform('nuclear dead', pair, event.year), scale = draws.uniform('nuclear scale', pair, event.year), { few, regional } = judged?.nuclearScale ?? { few: 1, regional: 0 }
  if (by.length < 2 || scale < few) return { by: by, count: 1 + Math.floor(3 * v) }
  return { by: by, count: Math.round(Math.min(2 * Math.min(...by.map((iso3) => stockpiles[iso3] ?? 0)), scale < few + regional ? 60 + 190 * v : 1000 + 3400 * v)) }
}
