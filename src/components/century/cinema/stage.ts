import { unpack } from '../../../model/century/telling.ts'
import { coloursIn, crowd, reachOf } from '../tolls.ts'
import { apart, blend, painter, rgbOf, type Point, type Rgb } from './globe.ts'
import type { Land } from './land.ts'
import type { Moment } from './reel.ts'
import type { Script } from './script.ts'

export type Spots = Record<string, { numeric: string; name: string; point: Point }>
/** The size of the window, and where the globe stands in it. */
export type Room = { width: number; height: number; place: { x: number; y: number; radius: number } }
/** Beside the words where the window is wide, over them where it is tall. A little larger than the window, so that it fills it. */
export function roomOf({ width, height }: { width: number; height: number }): Room {
  return { width: width, height: height, place: width > height ? { x: width * 0.655, y: height * 0.5, radius: Math.min(height * 0.54, width * 0.4) } : { x: width * 0.5, y: height * 0.3, radius: Math.min(width * 0.56, height * 0.29) } }
}

/** What the globe needs of one century, worked out once: the colour of every country in every year, and the point and the code of each. */
type Known = { script: Script; colours: Rgb[][]; at: (Point | null)[]; codes: (string | null)[]; fights: boolean[][]; /** When the dark reaches each country, from 0 to 1. */ order: number[] }
const front = 0.1
export function knownOf({ script, spots }: { script: Script; spots: Spots }): Known {
  const shades = unpack({ text: script.shades }), count = script.ids.length, last = (script.stops ?? 2101) - 1
  const years = Array.from({ length: last - 2024 }, (_, k) => coloursIn({ shades: shades, struck: script.struck, count: count, year: 2025 + k, stops: null }))
  const at = script.ids.map((iso3) => spots[iso3]?.point ?? null), from = script.shots.find((shot) => shot.great?.end)?.places[0], origin = from === undefined ? null : spots[from]?.point ?? null
  return {
    script: script, colours: years.map((year) => year.map(({ color }) => rgbOf(color))), at: at, codes: script.ids.map((iso3) => spots[iso3]?.numeric ?? null), fights: years.map((year) => year.map(({ war }) => war)),
    // It goes round the Earth from where it began, and never as a clean line.
    order: at.map((point, i) => (origin === null || point === null ? 0 : Math.min(1, (apart({ from: origin, to: point }) / Math.PI) * 0.93 + ((i * 37) % 11) / 150))),
  }
}

const black: Rgb = [12, 12, 11]
const clamp = (value: number): number => Math.max(0, Math.min(1, value))
/** How far a country has gone dark. */
const darkOf = ({ known, i, dark }: { known: Known; i: number; dark: number }): number => clamp((dark * (1 + front) - known.order[i]) / front)
/** Everyone alive at a moment, in millions. */
export function aliveAt({ known, moment }: { known: Known; moment: Moment }): number {
  const { people, lived, stops } = known.script
  if (moment.dark > 0 && stops !== null) { const before = people[stops - 1 - 2025], left = people[stops - 2025] ?? 0; return before - (before - left) * lived.reduce((sum, share, i) => sum + share * darkOf({ known: known, i: i, dark: moment.dark }), 0) }
  const row = Math.max(0, moment.map - 2025), a = Math.floor(row), b = Math.min(people.length - 1, a + 1)
  return people[a] + (people[b] - people[a]) * (row - a)
}
/** Night on the page, once most of the Earth is dark. */
export const nightAt = ({ dark }: Pick<Moment, 'dark'>): number => { const part = clamp((dark - 0.25) / 0.65); return part * part * (3 - 2 * part) }
export const aliveSaid = (millions: number): string => (millions >= 1000 ? `${(millions / 1000).toFixed(millions < 9995 ? 2 : 1)} billion` : `${Math.round(millions)} million`)
export const deadSaid = (dead: number): string => crowd({ count: dead })

/** Draws moments on a canvas. */
export function stage({ context, land, spots }: { context: CanvasRenderingContext2D; land: Land; spots: Spots }): (asked: { known: Known; moment: Moment; room: Room; /** How much of the town of the teller is seen. */ town: number }) => void {
  const paint = painter({ context: context, land: land })
  return ({ known, moment, room, town }) => {
    const { script, colours, at, codes, fights } = known, row = Math.max(0, Math.min(colours.length - 1, moment.map - 2025)), a = Math.floor(row), b = Math.min(colours.length - 1, a + 1), part = row - a, year = Math.round(moment.map)
    const painted = new Map<string, Rgb>()
    codes.forEach((code, i) => {
      if (code === null) return
      const own = blend({ from: colours[a][i], to: colours[b][i], part: part })
      painted.set(code, moment.dark > 0 ? blend({ from: own, to: black, part: darkOf({ known: known, i: i, dark: moment.dark }) }) : own)
    })
    const rings = moment.dark > 0 ? [] : script.killed.flatMap(([k, i, thousands]) => {
      const off = moment.map - 2025 - k, seen = off < 0 ? clamp(1 + off) : clamp(1 - off / 1.1), point = at[i]
      return seen <= 0 || point === null ? [] : [{ at: point, reach: reachOf({ dead: thousands * 1000 }) * Math.sqrt(off < 0 ? seen : 1), seen: seen }]
    }).sort((one, other) => other.reach - one.reach)
    const wars = moment.dark > 0 ? [] : script.wars.filter((war) => moment.map >= war.from - 0.6 && moment.map <= war.to + 0.4), pointOf = (iso3: string): Point | null => spots[iso3]?.point ?? null
    paint({
      view: moment.view, place: room.place, colours: painted, rings: rings, night: nightAt(moment),
      arcs: wars.flatMap(({ places: [one, other] }) => { const from = pointOf(one), to = pointOf(other); return from === null || to === null ? [] : [{ from: from, to: to, seen: 1 }] }),
      fighting: moment.dark > 0 ? [] : [...new Set([...codes.filter((_, i) => fights[year - 2025]?.[i]), ...wars.flatMap((war) => war.places.map((iso3) => spots[iso3]?.numeric))])].filter((code): code is string => code !== null && code !== undefined),
      held: script.held.filter(({ from }) => moment.map >= from - 0.3).flatMap(({ places }) => places.flatMap((iso3) => (spots[iso3] ? [spots[iso3].numeric] : []))),
      town: script.point === null || town <= 0 ? null : { at: script.point, name: script.town, seen: town },
    })
  }
}
