import { hungerOf } from './measure.ts'
import { endingOf } from './notes.ts'
import type { Cast, Century, Happening, Pairs } from './setup.ts'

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

export const isWar = (fight: Fight): boolean => fight.open || fight.wars.length > 0
/** Whether it had been a war by the end of a year. Small fighting can become one long after somebody's life. */
export const wasWar = ({ fight, year }: { fight: Fight; year: number }): boolean => fight.open || fight.wars.some((war) => war.year <= year)

/** What a life looks up again and again, sorted once for each century: the events that name a country, those that reach everyone, the allies that came in, the bombs, and the famines with their years. */
type Index = { of: Map<string, Happening[]>; everyone: Happening[]; allies: Map<number, Happening[]>; alarmed: Set<number>; bombs: Happening[]; plagues: Happening[]; famines: Famine[]; /** How many a famine killed in one country in one year, by both. */ starved: Map<string, number> }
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
/** The share of a country's people who lived through a famine, or through those of its years that somebody knew. Nobody else who died in those years is counted. */
export function outlived({ century, famine, from, to }: { century: Century; famine: Famine; from: number; to: number }): number {
  const home = century.ids.indexOf(famine.event.places[0] ?? '')
  let share = 1
  for (let year = Math.max(from, famine.from); year <= Math.min(to, famine.to); year++) { const at = (year - century.from) * century.ids.length + home; share *= 1 - famine.yearly / (century.series.pop[at] + century.series.killed[at]) }
  return share
}
/** People killed in the world in one year. */
export const deadIn = ({ century, year }: { century: Century; year: number }): number => (year <= century.from ? 0 : century.world[year - century.from].dead - century.world[year - century.from - 1].dead)
export const manyDead = 1e7, oneInHundred = 0.01
