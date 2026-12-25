import type { Counted } from '../../model/century/behind-file.ts'
import { clamp, inverseNormal } from '../../model/century/draws.ts'
import { people } from '../../model/century/measure.ts'
import type { Note } from '../../model/century/notes.ts'
import type { Setup } from '../../model/century/setup.ts'

/** How many of a hundred draws are as deadly as this one, or deadlier. */
export const asDeadly = (share: number): string => (share < 0.01 ? 'fewer than 1 in 100 draws are' : `${Math.round(100 * share)} in 100 draws ${Math.round(100 * share) === 1 ? 'is' : 'are'}`)
/** The share of a bell curve above a value, by halving. */
function above({ z }: { z: number }): number {
  let low = 1e-9, high = 1 - 1e-9
  for (let step = 0; step < 40; step++) { const middle = (low + high) / 2; if (inverseNormal(middle) < z) low = middle; else high = middle }
  return 1 - low
}
/** The share of draws from a range that lie above a number of dead: a tenth lies under the low end, a tenth over the high one (fromQuantiles). */
export function shareAbove({ dead, range }: { dead: number; range: { low: number; middle: number; high: number } }): number {
  const [low, middle, high, at] = [range.low, range.middle, range.high, dead].map((value) => Math.log(Math.max(1, value))), side = at < middle ? middle - low : high - middle
  return side === 0 ? 0.5 : above({ z: (1.2815515655446 * (at - middle)) / side })
}
/** The storms, floods and earthquakes without a name, as the record of disasters calls them. */
const greats: Record<string, { one: string; many: string }> = { storm: { one: 'a storm', many: 'storms' }, flood: { one: 'a flood', many: 'floods' }, earthquake: { one: 'an earthquake', many: 'earthquakes' } }
export const greatOf = ({ note }: { note: Note }): (typeof greats)[string] & { kind: 'storm' | 'flood' | 'earthquake' } | null => {
  const kind = /^great-(storm|flood|earthquake)$/.exec(note.key.split(':')[1] ?? '')?.[1] as 'storm' | 'flood' | 'earthquake' | undefined
  return kind === undefined ? null : { kind: kind, ...greats[kind] }
}

/** The great powers of the engine. */
const powers = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA', 'DEU', 'JPN'])
/** What the number of dead of an event was drawn from, where this one falls in it, and why it may pass what a source says. Null where nothing was drawn, or where nobody was counted. */
export function rangeOf({ note, dead, setup }: { note: Note; /** Its own dead, as the page gives them. */ dead: number; setup: Setup }): string | null {
  if (dead < 1) return null
  const id = note.key.split(':')[1] ?? '', great = greatOf({ note: note })
  if (great !== null) {
    const { sizes } = setup.disasters.kinds[great.kind], alive = setup.start.countries.find((country) => country.iso3 === note.places[0])?.ages.reduce((sum, count) => sum + 1000 * count, 0) ?? 0
    const bound = ([share, low, high]: [number, number, number]): number => clamp(share * alive, low, high), least = bound(setup.disasters.least), wanted = bound(setup.disasters.great)
    /** The share of the draws that lie under a number of dead, along a straight line between two of the record. */
    const under = (count: number): number => {
      const next = sizes.findIndex((size) => size * least >= count)
      return next < 0 ? 1 : next === 0 ? 0 : (next - 1 + Math.log(count / (least * sizes[next - 1])) / Math.log(sizes[next] / sizes[next - 1])) / (sizes.length - 1)
    }
    const as = dead >= least * sizes[sizes.length - 1] ? 0 : (1 - under(dead)) / (1 - under(wanted)), large = sizes.filter((size) => size * least >= wanted)
    return `The number was drawn from the ${great.many} on record since 1965, set to the size of the country. Of those that killed ${people(wanted)} or more, half killed fewer than ${people(least * large[Math.floor(large.length / 2)])}, and the worst ${people(least * large[large.length - 1])}. ${capitalised(asDeadly(as))} at least as deadly.`
  }
  switch (note.type) {
    case 'hazard': case 'pandemic': {
      const hazard = setup.hazards.find((entry) => entry.id === id)
      if (note.key.startsWith('pandemic:made')) return `Nobody can know how many such a germ kills. The number was drawn from 10 million up: half the draws pass 32 million, and one in ten passes 460 million. ${capitalised(asDeadly(Math.min(1, (dead / 1e7) ** -0.6)))} at least as deadly.`
      if (hazard === undefined || hazard.general) return null
      const { low, middle, high } = hazard.deaths, share = shareAbove({ dead: dead, range: hazard.deaths })
      return `The number was drawn from a range that Claude set from the studies below: one draw in ten stays under ${people(low)}, half stay under ${people(middle)}, and one in ten passes ${people(high)}. ${capitalised(asDeadly(share))} at least as deadly.${dead > high ? ` The worst case of a study is no limit, so a draw may go up to ${people(3 * high)}.` : ''}`
    }
    case 'famine': {
      const { size, spread } = setup.rates.famine
      return `The number was drawn from the famines on record that killed 100,000 or more: half killed fewer than ${people(Math.exp(size))}, and one in ten more than ${people(Math.exp(size + 1.2816 * spread))}. ${capitalised(asDeadly(above({ z: (Math.log(dead) - size) / spread })))} at least as deadly.`
    }
    case 'interstate-war': case 'interstate-rise': {
      const both = note.places.every((iso3) => powers.has(iso3))
      const share = both ? above({ z: (Math.log(dead) - 11.9) / 2.75 }) : dead < 7061 ? clamp(1 - 0.5 * (Math.log(Math.max(1000, dead) / 1000) / Math.log(7.061)), 0.5, 1) : 0.5 * (dead / 7061) ** -0.53
      return `The number was drawn from the wars on record. ${both ? 'Of those with a great power on each side half killed more than 150,000 in battle, and one in ten more than 5 million.' : 'Half of the wars between states killed fewer than 7,000 in battle, and one in ten more than 150,000.'} ${capitalised(asDeadly(share))} at least as deadly.`
    }
    case 'nuclear-use': {
      const each = setup.numbers['nuclear-deaths-per-weapon'], hungry = (name: string): string => `${Math.round(100 * (setup.numbers[name]?.value ?? 0))}`
      if (each === undefined) return null
      const weapon = `Studies expect ${people(each.low)} to ${people(each.high)} dead for each weapon on a city, and the number was drawn from that range.`
      return note.fact?.id === 'model:nuclear few' ? `Between one and three weapons fall. ${weapon}` : `${weapon} Most die later: smoke hides the sun, harvests fail, and studies expect ${hungry('nuclear-famine-small-war')} in 100 of all people to starve after 100 weapons, ${hungry('nuclear-famine-regional-war')} after 250 and ${hungry('nuclear-famine-great-power-war')} after 4,400.`
    }
    default: return null
  }
}
export const capitalised = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`
/** The largest count of dead in the file that a disaster reached, and in how many futures one that deadly strikes its country. */
export function greatSaid({ note, dead, counted, names }: { note: Note; dead: number; counted: Counted; names: Record<string, string> }): string | null {
  const great = greatOf({ note: note }), at = counted.dead.findLastIndex((least) => least <= dead)
  if (great === null || at < 0) return null
  const count = counted.disasters[`${great.kind}:${note.places[0]}`]?.[at] ?? 0
  return `${capitalised(great.one)} that kills ${people(counted.dead[at])} or more strikes ${names[note.places[0]] ?? note.places[0]} by 2100 in ${futuresOf({ count: count, of: counted.futures })}.`
}
/** So many futures out of all that were counted, as a hundred. */
export const futuresOf = ({ count, of }: { count: number; of: number }): string => { const share = Math.round((100 * count) / of); return share < 1 ? 'fewer than 1 of 100 futures' : share >= 100 ? 'nearly every future' : `${share} of 100 futures` }
