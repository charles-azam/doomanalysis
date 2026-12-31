import { lossOf } from './measure.ts'
import type { Century, Happening } from './setup.ts'

/** The wars of a century from their first year to their last, and its catastrophes: what a history chooses from. */

/** How many died: a few million at most from single weapons; tens of millions; hundreds; a billion or more; so many that the record stops. */
export type Tier = 'few' | 'ten' | 'hundred' | 'billion' | 'end'
export type Grave = { event: Happening; tier: Tier; cause: 'plague' | 'made' | 'nuclear' | 'escape' | 'hunger' | 'war'; dead: number }
/** A war from its first year to its last. `struck` is the nuclear weapon that ended it. */
export type Arc = { places: string[]; between: boolean; about?: string; war: Happening; cool: Happening | null; end: Happening | null; struck: Happening | null; allies: Arc[]; known: boolean }

/** From this many dead on, an event is told before any that killed fewer, and gives its chapter a sober title. */
export const greatFrom = 1e6
/** From this many dead on, an event is always told: the chart gives such a year or such a war a figure of its own. */
export const labelledFrom = 1e7

const tierOf = (dead: number): Tier => (dead >= 1e9 ? 'billion' : dead >= 1e8 ? 'hundred' : 'ten')
/** From this many dead on, a disease is a catastrophe. */
const many = 3e6

export function gravesOf({ century, events }: { century: Century; events: Happening[] }): Grave[] {
  return events.flatMap((event): Grave[] => {
    const size = event.size ?? 0
    const dead = event.type === 'interstate-end' ? size : lossOf({ century: century, event: event })
    const tier: Tier = event.year === century.stopped ? 'end' : tierOf(dead)
    switch (event.type) {
      case 'nuclear-use': return [{ event: event, tier: tier !== 'end' && event.detail === 'few' && size < 1e7 ? 'few' : tier, cause: 'nuclear', dead: event.detail === 'few' ? size : dead }]
      case 'pandemic': return dead < many && tier !== 'end' ? [] : [{ event: event, tier: tier, cause: event.about === 'engineered' ? 'made' : 'plague', dead: dead }]
      case 'hazard': return dead < 1e7 ? [] : [{ event: event, tier: tier, cause: 'hunger', dead: dead }]
      case 'ruin': return [{ event: event, tier: 'end', cause: 'escape', dead: dead }]
      case 'ai': return event.about === 'escape' ? [{ event: event, tier: tier, cause: 'escape', dead: dead }] : []
      case 'interstate-end': return size < 1e7 ? [] : [{ event: event, tier: 'ten', cause: 'war', dead: size }]
      default: return []
    }
  }).filter((grave, _, all) => grave.tier !== 'end' || grave.event === all.filter((other) => other.tier === 'end').at(-1)!.event)
}

/** Civil wars that were being fought in the first year have no event in the record, which tells what begins. Each gets a beginning here, so that its end is joined to it and what flares up in it is no new war. */
export const underWay = ({ run }: { run: Pick<Century, 'ids' | 'from'> & { series: Pick<Century['series'], 'civil'> } }): Happening[] =>
  run.ids.flatMap((iso3, at) => (run.series.civil[run.ids.length + at] === 2 ? [{ n: -1000 - at, year: run.from, type: 'conflict-rise', key: `known:${iso3}`, places: [iso3], detail: 'known', because: [] } satisfies Happening] : []))
/** The year in which a war is over: a civil war as soon as it kills fewer than a thousand people a year in battle, whenever it is settled. */
export const overIn = ({ arc }: { arc: Arc }): number | null => (arc.cool ?? arc.struck ?? arc.end)?.year ?? null

/** Every war of a century, inside countries and between them, joined to its end. In the year in which the record stops no war ends: everything does. */
export function arcsOf({ events, stopped = null }: { events: Happening[]; stopped?: number | null }): Arc[] {
  const arcs: Arc[] = [], inside = new Map<string, Arc | null>(), between = new Map<string, Arc>()
  const pairOf = (event: Happening): string => [...event.places].sort().join('-')
  const open = (event: Happening, across: boolean): Arc => ({ places: event.places, between: across, about: across ? undefined : event.about, war: event, cool: null, end: null, struck: null, allies: [], known: event.detail === 'known' })
  for (const event of events) {
    if (event.year === stopped && ['conflict-cool', 'conflict-end', 'interstate-end'].includes(event.type)) continue
    const place = event.places[0] ?? ''
    switch (event.type) {
      case 'war-start': case 'conflict-rise': {
        const now = inside.get(place)
        // Fighting that flares up again within a few years is the same war. After a longer quiet it is another one.
        if (now && !(now.cool && event.year - now.cool.year >= 4)) { now.cool = null; break }
        const arc = open(event, false)
        inside.set(place, arc)
        arcs.push(arc)
        break
      }
      case 'conflict-cool': { const now = inside.get(place); if (now) now.cool = event; break }
      case 'conflict-end': { const now = inside.get(place); if (now) now.end = event; inside.set(place, null); break }
      case 'interstate-war': case 'interstate-rise': {
        const arc = open(event, true), id = pairOf(event)
        between.set(id, arc)
        const parent = event.detail === 'ally' ? arcs.find((other) => other.war.n === event.because[0]) : undefined
        if (parent) parent.allies.push(arc)
        else arcs.push(arc)
        break
      }
      case 'interstate-end': { const now = between.get(pairOf(event)); if (now) now.end = event; between.delete(pairOf(event)); break }
      case 'nuclear-use': { const now = between.get(pairOf(event)); if (now) now.struck = event; between.delete(pairOf(event)); break }
      default: break
    }
  }
  return arcs
}

/** Whether another state brought down a government without a war that has its own entry: after a clash, or after a ceasefire. */
export const broughtDown = ({ event, arcs }: { event: Happening; arcs: Arc[] }): boolean => event.type === 'interstate-end' && event.detail === 'ousted' && !arcs.some((arc) => [arc, ...arc.allies].some((side) => side.end === event))
/** The ends of a war that put another government in a capital, those of its allies among them. */
export const falls = ({ arc }: { arc: Arc }): Happening[] => [arc, ...arc.allies].flatMap(({ end }) => (end && (end.detail === 'ousted' || end.detail === 'taken') ? [end] : []))
/** The last year in which a war was fought as one: the year of its end, or that in which it came down to raids. */
export const lastYear = ({ arc, until }: { arc: Arc; until: number }): number => arc.end?.year ?? arc.cool?.year ?? until
