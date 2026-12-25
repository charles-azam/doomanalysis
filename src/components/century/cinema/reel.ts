import { along, apart, type Point, type View } from './globe.ts'
import type { Script, Shot } from './script.ts'

/** A page of words: the title, a stop, or the last sentence. */
export type Card = { kind: 'title' } | { kind: 'shot'; shot: Shot } | { kind: 'last' }
/**
 * A stretch of the film. Between two cards the years run and the globe turns. On a card it stands still, but for the great deaths: there the words wait until the dead have fallen.
 * `silence` is the time from its beginning until its line is seen.
 */
export type Leg = { at: number; long: number; card: number | null; years: [from: number, to: number]; views: [from: View, to: View]; silence: number; /** The years run back, from the end of a film to the event that is taken out. */ back?: true }
export type Reel = { cards: Card[]; legs: Leg[]; long: number }

/** Letters read in a second, the least time a line stands, and the time it takes to come up. */
const pace = 15, least = 2.5, rise = 0.4
export const readingTime = (text: string): number => Math.max(least, text.length / pace)
/** The silence of a great death, and that of the end of a civilisation: how long the globe is seen before it, how long the dark takes to go round the Earth, and how long it is then dark. */
export const fall = { great: 2.6, seen: 2, spread: 8, still: 1.2 } as const
const smooth = (part: number): number => { const p = Math.max(0, Math.min(1, part)); return p * p * (3 - 2 * p) }

type Spots = Record<string, { point: Point }>
/** What the globe shows of a stop: the country, or both sides of a war with as much of the globe as they need. A thing of the whole world is seen from further away. */
function viewOf({ shot, script, spots }: { shot: Shot; script: Script; spots: Spots }): View {
  const [a, b] = shot.places.map((iso3) => (iso3 === script.iso3 && script.point !== null ? script.point : spots[iso3]?.point)).filter((point) => point !== undefined)
  if (a === undefined) return { at: script.point ?? [10, 15], near: 1 }
  const at: Point = b === undefined ? a : along({ from: a, to: b, part: 0.5 }), wide = b === undefined ? 0 : apart({ from: a, to: b })
  const world = shot.great !== null || /^(A pandemic|Machines|A billion|A machine)/.test(shot.label) || shot.label === ''
  return { at: [at[0], at[1] * 0.86], near: shot.great?.end ? 0.94 : world ? 1 : wide > 1.1 ? 1.02 : wide > 0.5 ? 1.16 : 1.34 }
}
/** The film of a script. With `back` it begins at the end of the film before it, and the years run back to the event that is taken out. */
export function reelOf({ script, spots, back = null }: { script: Script; spots: Spots; back?: { year: number; view: View } | null }): Reel {
  const home: View = { at: script.point ?? spots[script.iso3]?.point ?? [10, 15], near: 1 }, end = script.stops ?? 2100
  const cards: Card[] = [{ kind: 'title' }, ...script.shots.map((shot): Card => ({ kind: 'shot', shot: shot })), { kind: 'last' }], legs: Leg[] = []
  let at = 0, year = 2025, view = home
  const add = ({ long, ...leg }: Omit<Leg, 'at'>): void => { legs.push({ ...leg, long: long, at: at }); at += long; [, year] = leg.years; [, view] = leg.views }
  const first = back === null ? -1 : script.shots.findIndex((shot) => shot.struck)
  if (back === null) add({ long: 1.8 + readingTime(`${script.title} ${script.says}`), card: 0, years: [2025, 2025], views: [home, { ...home, near: 1.03 }], silence: 0 })
  for (const [k, shot] of script.shots.entries()) {
    if (k < first) continue
    const to = viewOf({ shot: shot, script: script, spots: spots }), ends = shot.great?.end === true
    if (k === first) add({ long: 3.2, card: null, years: [back!.year, shot.year - 1], views: [back!.view, to], silence: 0, back: true })
    else {
      const years = shot.year - year, far = apart({ from: view.at, to: to.at })
      add({ long: years === 0 && far < 0.01 ? 0.4 : Math.min(years > 30 ? 5 : 2.6, Math.max(1.1, 0.7 + 0.08 * years, 0.8 + 0.8 * far)), card: null, years: [year, shot.year], views: [view, to], silence: 0 })
    }
    const silence = ends ? fall.seen + fall.spread + fall.still : shot.great !== null ? fall.great : shot.says === '' ? 0 : 0.5
    // While the dark goes round the Earth, the globe turns with it.
    const after: View = ends ? { at: [to.at[0] + 190, 12], near: 1 } : { at: to.at, near: to.near * 1.035 }
    add({ long: silence + rise + readingTime(shot.says === '' ? shot.label : shot.says) + (ends ? 1.4 : 0), card: k + 1, years: [shot.year, shot.year], views: [to, after], silence: silence })
  }
  const last: View = { ...home, near: 1 }
  add({ long: script.stops === null ? Math.max(1.4, Math.min(end - year > 30 ? 5 : 2.6, 0.8 + 0.08 * (end - year))) : 3, card: null, years: [year, end], views: [view, last], silence: 0 })
  add({ long: rise + readingTime(script.last) + 2, card: cards.length - 1, years: [end, end], views: [last, last], silence: 0.3 })
  return { cards: cards, legs: legs, long: at }
}

/** What the window shows at one moment of the film. */
export type Moment = {
  leg: number; /** The year in figures, and the one of the map, which stands between two years while they run. */ year: number; map: number; view: View
  /** The page of words, how much of its line and of the few words over it is seen. */ card: number | null; line: number; label: number
  /** How far the dark has gone round the Earth, from 0 to 1, and how much of a great death has come to pass. */ dark: number; fallen: number
}
export function momentAt({ reel, clock, script }: { reel: Reel; clock: number; script: Script }): Moment {
  const found = reel.legs.findLastIndex((leg) => leg.at <= clock), at = Math.max(0, found), leg = reel.legs[at], spent = Math.min(leg.long, Math.max(0, clock - leg.at)), part = leg.long === 0 ? 1 : spent / leg.long, last = at === reel.legs.length - 1
  const [from, to] = leg.years, stopped = script.stops, card = leg.card === null ? null : reel.cards[leg.card]
  if (card === null) {
    const eased = smooth(part), [a, b] = leg.views, far = apart({ from: a.at, to: b.at }), next = reel.cards[reel.legs[at + 1]?.card ?? 0]
    // The way from one place to the next goes a little further out.
    const view: View = { at: along({ from: a.at, to: b.at, part: eased }), near: a.near + (b.near - a.near) * eased - 0.1 * Math.sin(Math.PI * eased) * Math.min(1, far) }
    const exact = from + (to - from) * eased, held = next?.kind === 'shot' && (next.shot.great !== null || next.shot.struck === true)
    const dark = stopped !== null && from >= stopped ? (leg.back ? 1 - smooth(part * 1.6) : 1) : 0
    // The year of a great death comes in figures first. Its dead wait for the stop.
    return { leg: at, year: Math.round(exact), map: Math.min(exact, held && !leg.back ? to - 1 : exact, stopped === null ? Infinity : stopped - 1), view: view, card: null, line: 0, label: 0, dark: dark, fallen: dark }
  }
  const out = last ? 1 : 1 - smooth((spent - (leg.long - 0.35)) / 0.35), shot = card.kind === 'shot' ? card.shot : null, [a, b] = leg.views
  const spread = shot?.great?.end ? Math.max(0, Math.min(1, (spent - fall.seen) / fall.spread)) : 0
  const grown = shot === null ? 1 : shot.great?.end ? spread : shot.great !== null || shot.struck ? smooth(spent / (fall.great - 0.4)) : 1
  const over = stopped !== null && from >= stopped && !shot?.great?.end
  const turn = shot?.great?.end ? smooth(spread) : part
  return {
    leg: at, year: from, map: over || shot?.great?.end ? stopped! - 1 : from - 1 + grown, view: { at: shot?.great?.end ? [a.at[0] + (b.at[0] - a.at[0]) * turn, a.at[1] + (b.at[1] - a.at[1]) * turn] : a.at, near: a.near + (b.near - a.near) * turn },
    card: leg.card, line: smooth((spent - leg.silence) / rise) * out, label: leg.card === 0 ? out : shot?.great?.end ? smooth(spent / rise) * (1 - smooth((spent - fall.seen) / 0.8)) : smooth((spent + 0.15) / rise) * out,
    dark: over ? 1 : spread, fallen: over ? 1 : grown,
  }
}
/** The moment at which a card is wholly there: where a key goes, and what somebody sees who wants nothing to move. */
export const settledAt = ({ reel, card }: { reel: Reel; card: number }): number => { const leg = reel.legs.find((entry) => entry.card === card)!; return leg.at + Math.min(leg.long - 0.4, leg.silence + (card === 0 ? 2.6 : rise + 0.2)) }
/** The moment of a year. A year that a stop stands on is the beginning of that stop. */
export function clockOf({ reel, year }: { reel: Reel; year: number }): number {
  const stop = reel.legs.find((leg) => leg.card !== null && leg.years[0] === year)
  if (stop) return stop.at
  const run = reel.legs.find((leg) => leg.card === null && !leg.back && leg.years[0] <= year && leg.years[1] >= year) ?? reel.legs[0], [from, to] = run.years
  let low = 0, high = 1
  for (let k = 0; k < 20; k++) { const middle = (low + high) / 2; if (from + (to - from) * smooth(middle) < year) low = middle; else high = middle }
  return run.at + run.long * high
}
