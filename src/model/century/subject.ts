import reference from '../../data/century/telling/shares.json' with { type: 'json' }
import { arcsOf, gravesOf, type Arc } from './arcs.ts'
import { hungerOf, lastOf, weigh } from './measure.ts'
import { endingOf } from './notes.ts'
import type { Century, Happening } from './setup.ts'

/**
 * What a century is, said in the line under its title: one event of it, with its year. After a catastrophe that is the catastrophe. Otherwise it is an event that weighs much, comes in few
 * futures or happened to the country of the office. The history always tells it. `scripts/century/marks.ts` counts in how many centuries each of these claims holds.
 */
export const kinds = ['stops', 'plague', 'nuclear', 'escape', 'disaster', 'bomb', 'island', 'war', 'civil', 'ousted', 'taken', 'coup', 'uprising', 'falls', 'rises', 'famine', 'thread'] as const
export type Kind = (typeof kinds)[number]
export type Claim = {
  /** What is counted: “war EGY,ETH”, or “plague 1000000000” for an epidemic that killed at least so many. */
  id: string
  kind: Kind; event: Happening
}
export type Subject = Claim & { /** In what part of all futures the claim holds. */ share: number; /** The least number of dead that the claim names. */ least?: number }
/** What an economy produces in a year for each person, said for a day. It is not what a person has: households get about half of it. */
export const daily = (output: number): string => `$${output < 3650 ? (Math.round(output / 36.5) / 10).toFixed(2) : Math.round(output / 365).toLocaleString('en-US')}`

/** Numbers of dead that a claim can name. */
const steps = [1e7, 2e7, 5e7, 1e8, 2e8, 5e8, 1e9, 2e9, 3e9, 4e9, 5e9, 6e9]
/** A famine is a claim from this many dead on. */
const starved = 1e6
/** Everything in a century that the line under its title could name. Of a catastrophe there is one claim for each number of dead that it reached. */
export function claimsOf({ century }: { century: Century }): Claim[] {
  const last = lastOf({ century: century }), all = century.events.filter((event) => event.n <= last), events = all.filter((event) => event.detail !== 'known')
  const arcs = arcsOf({ events: all, stopped: century.stopped }), graves = gravesOf({ century: century, events: events }), found: Claim[] = []
  const claim = (kind: Kind, event: Happening, ...of: (string | number)[]): void => void found.push({ id: [kind, ...of].join(' '), kind: kind, event: event })
  const causes = { plague: 'plague', made: 'plague', nuclear: 'nuclear', escape: 'escape', hunger: 'disaster', war: null } as const
  for (const { cause, tier, event, dead } of graves) {
    const kind = causes[cause]
    if (tier === 'end') claim('stops', event, kind ?? 'nuclear')
    else if (kind !== null) for (const least of steps) if (dead >= least) claim(kind, event, least)
  }
  for (const arc of arcs) {
    if (arc.known || arc.war.detail === 'alarm') continue
    if (arc.between) claim('war', arc.war, [...arc.places].sort().join())
    else claim('civil', arc.war, arc.places[0])
  }
  for (const event of events) {
    const [place] = event.places
    switch (event.type) {
      case 'nuclear-use': claim('bomb', event, [...event.places].sort().join()); break
      case 'coup': case 'uprising': claim(event.type, event, place); break
      case 'democracy-falls': claim('falls', event, place); break
      case 'democracy-rises': claim('rises', event, place); break
      case 'takeover': claim('taken', event, place); break
      case 'famine': if (hungerOf({ century: century, event: event }).dead >= starved) claim('famine', event, place); break
      case 'thread': claim('thread', event, event.about ?? ''); break
      case 'interstate-end': {
        const ending = endingOf({ event: event })
        if (ending?.how === 'taken') claim('island', event)
        if (ending?.how === 'ousted') claim('ousted', event, ending.loser ?? '')
        break
      }
      default: break
    }
  }
  return found
}
const shares: { futures: number; claims: Record<string, number> } = reference
/** In what part of the futures a claim holds. The counts leave out what came in fewer than one future in two hundred. */
export const shareOf = ({ id }: { id: string }): number => shares.claims[id] ?? 0.0025

/** What a kind weighs beside the others. A freed country or an uprising weighs as much as a war, since a century is more than its dead. */
const worth: Record<Kind, number> = { stops: 1e4, plague: 150, nuclear: 220, escape: 230, disaster: 200, bomb: 150, island: 210, war: 60, civil: 34, ousted: 95, taken: 85, coup: 24, uprising: 60, falls: 48, rises: 80, famine: 45, thread: 90 }
/** What happens in many countries, and is news in a large one. */
const wide = new Set<Kind>(['coup', 'uprising', 'falls', 'rises', 'taken', 'ousted'])
/** The event that the line under the title names. */
export function subjectOf({ century, home, borders, treaty, toll, arcs, luck }: {
  century: Century; home: string; borders: Record<string, string[]>; /** The thread that the country of the office waits for. No other thread is a subject. */ treaty?: string
  arcs: Arc[]; toll: (arc: Arc) => number; /** Between 0 and 1, for each claim. */ luck: (id: string) => number
}): Subject | null {
  const claims = claimsOf({ century: century }).filter(({ kind, event }) => kind !== 'thread' || (treaty !== undefined && event.about === `${home}:${treaty}`))
  const peopleOf = ({ places: [place], year }: Happening): number => century.series.pop[(year - century.from) * century.ids.length + century.ids.indexOf(place)] / 1e6
  const leastOf = ({ id, kind }: Claim): number | undefined => (['plague', 'nuclear', 'escape', 'disaster'].includes(kind) ? Number(id.split(' ')[1]) : undefined)
  const weight = (claim: Claim): number => {
    const { id, kind, event } = claim, least = leastOf(claim), arc = kind === 'war' || kind === 'civil' ? arcs.find((entry) => entry.war === event) : undefined
    const dead = arc ? toll(arc) : kind === 'famine' ? hungerOf({ century: century, event: event }).dead : 0
    const near = event.places.includes(home) ? 2.4 : event.places.some((iso3) => borders[home]?.includes(iso3)) ? 1.3 : 1
    const heavy = (least === undefined ? 0 : 45 * Math.log10(least / 1e7)) + 34 * Math.max(0, Math.log10(Math.max(1, dead) / 1e5)), rare = 0.7 + 0.25 * Math.min(2.4, -Math.log10(shareOf(claim)))
    return (worth[kind] * (wide.has(kind) ? Math.min(2, 0.55 + 0.09 * Math.sqrt(peopleOf(event))) : 1) + 0.5 * weigh({ event: event, century: century }) + heavy) * near * rare * (0.75 + 0.5 * luck(id))
  }
  const [best] = claims.map((claim) => ({ claim: claim, weight: weight(claim) })).sort((a, b) => b.weight - a.weight)
  if (best === undefined) return null
  const least = leastOf(best.claim)
  return { ...best.claim, share: shareOf(best.claim), ...(least === undefined ? {} : { least: least }) }
}
