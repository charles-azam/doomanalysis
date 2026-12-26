import { endingOf } from './notes.ts'
import type { Century, Happening } from './setup.ts'
import { whyFight, type Why } from './why-fight.ts'
import type { Words } from './words.ts'

/**
 * An event as a part of a sentence, for whoever tells what led to what: “soldiers took power in Mali”, “the war in Yemen ended by agreement”.
 * It names the place and says neither the year nor the dead. Null for what nobody would give as a reason.
 */
const goods: Record<string, string> = { oil: 'oil', gas: 'gas', grain: 'grain', fertilizer: 'fertiliser', chips: 'chips', copper: 'copper', magnets: 'rare earths', batteries: 'batteries', medicine: 'medicines' }
const overBy: Record<string, string> = { agreement: 'ended by agreement', ceasefire: 'stopped at a ceasefire', 'government victory': 'was won by its government', 'rebel victory': 'was won by the rebels', 'self-rule': 'ended with a region governing itself', 'low activity': 'died down' }
const degrees: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five' }

export function clauseOf({ event, words }: { event: Happening; words: Words }): string | null {
  const name = (iso3: string | undefined): string => (iso3 === undefined ? 'the world' : (words.names[iso3] ?? iso3)), [a, b] = event.places.map(name)
  const actor = event.actors?.[0] === undefined ? undefined : words.actors[event.actors[0]]?.short
  switch (event.type) {
    case 'conflict-start': return `fighting began inside ${a}`
    case 'war-start': return `a civil war began in ${a}`
    case 'conflict-rise': return event.detail === 'known' ? `there was a civil war in ${a}` : `the fighting inside ${a} became a civil war`
    case 'conflict-cool': return `the war in ${a} came down to raids`
    case 'conflict-end': return `the fighting inside ${a} ${overBy[event.detail ?? ''] ?? 'ended'}`
    case 'coup': return `soldiers took power in ${a}`
    case 'coup-failed': return `soldiers tried to take power in ${a}`
    case 'move': return actor === undefined ? null : ({ protest: `${actor} called people into the streets in ${a}`, repress: `${actor} cracked down on its opponents in ${a}`, split: `${actor} split`, fight: `${actor} attacked in ${a}`, settle: `${actor} signed a settlement in ${a}` } as Record<string, string>)[event.detail ?? ''] ?? null
    case 'power-changes': return actor === undefined ? `power changed hands in ${a}` : `power in ${a} passed to ${actor}`
    case 'democracy-falls': return `${a} became less free`
    case 'democracy-rises': return `${a} became freer`
    case 'uprising': return `an uprising brought down the government of ${a}`
    case 'takeover': return `a few people took ${a} with the machines that ran it`
    case 'clash': return `soldiers of ${a} and ${b} fired on each other`
    case 'interstate-war': return event.detail === 'ally' ? `${a} went to war with ${b} to defend ${name(event.about)}` : event.detail === 'alarm' ? (event.reason?.kind === 'crisis' ? `a crisis between ${a} and ${b} ran out of control` : `a false alarm brought ${a} and ${b} to war`) : `${a} and ${b} went to war`
    case 'interstate-rise': return `the shooting between ${a} and ${b} became a war`
    case 'interstate-end': {
      const ending = endingOf({ event: event })
      return ending === null || ending.winner === null ? `the war between ${a} and ${b} ended` : ending.how === 'taken' ? 'Beijing took Taiwan' : ending.how === 'ousted' ? `${name(ending.winner)} brought down the government of ${name(ending.loser)}` : `${name(ending.winner)} won its war with ${name(ending.loser)}`
    }
    case 'nuclear-use': return `a nuclear weapon was used in the war between ${a} and ${b}`
    case 'famine': return `famine came to ${a}`
    case 'shortage': return event.detail === 'harvest' ? 'harvests failed around the world' : `the world ran short of ${goods[event.about ?? ''] ?? 'goods'}`
    case 'slump': return event.places.length === 0 ? 'the world economy shrank' : `the economy of ${a} shrank`
    case 'pandemic': return event.about === 'engineered' ? 'a disease that somebody had made went round the world' : 'an epidemic went round the world'
    case 'epidemic': return 'a disease began that would kill for decades'
    case 'ai': return event.about === 'robots' ? 'the billionth robot went to work' : event.about === 'escape' ? 'a machine got out of the hands of its makers' : 'machines learned the work of a desk'
    case 'ruin': return 'machines got out of the hands of their makers, and civilisation ended'
    case 'warming': return `the world was ${degrees[event.size ?? 2] ?? 'two'} degrees warmer than before industry`
    case 'hazard': { const kind = words.hazards[event.about ?? '']?.kind ?? 'disaster', what = ({ volcano: 'a volcano erupted', impact: 'an asteroid fell' } as Record<string, string>)[kind] ?? `there was a great ${kind}`; return `${what}${event.places[0] !== undefined && /^great-/.test(event.about ?? '') ? ` in ${a}` : ''}` }
    default: return null
  }
}
const inYears = ({ a, b }: { a: Happening; b: Happening }): number => a.year - b.year || a.n - b.n
/** What an event led to by the record of its century: the events that name it among their causes, in the order of their years. */
export const ledTo = ({ century, event }: { century: Century; event: Happening }): Happening[] => century.events.filter((other) => other.n > event.n && other.because.includes(event.n)).sort((a, b) => inYears({ a: a, b: b }))
/** Why two states fight, by the record, and for a fight that goes back to an earlier one of the two the old quarrel behind both. */
export function whyAtFirst({ century, event, words }: { century: Century; event: Happening; words: Words }): Why | null {
  const found = words.strife ? whyFight({ run: century, event: event, setup: words.strife, words: words }) : null, first = found?.kind === 'again' && found.of !== undefined ? century.events[found.of] : undefined
  const root = first && whyAtFirst({ century: century, event: first, words: words })
  // An old quarrel is still what it is about. A treaty or a coup of long ago is not, and there the earlier war is the reason.
  return root && (root.kind === 'quarrel' || root.kind === 'border') ? root : found
}
