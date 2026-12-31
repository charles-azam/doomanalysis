import type { Century, EventType, Happening } from './setup.ts'
import type { Words } from './words.ts'

/** What stands behind a sentence of the history: what happened, what fed it in this century, and where the fact of today it grows from is kept. */
export type Note = {
  n: number; key: string; year: number; type: EventType; places: string[]; label: string
  /** What fed it in this century. A number below zero is no event of the record: it is what the model drew or added up. */
  because: { n: number; year: number; label: string }[]
  /** Earlier fights of the same two states in this century that are no cause of it. */
  before?: { n: number; year: number; label: string }[]
  /** For a war between two states, the stronger of the two that year and by how many times: output times income per person, which decides who is likelier to win. */
  stronger?: { iso3: string; times: number }
  /** A state that came to the defence of another. */
  ally?: true
  /** The entry whose fact of today it grows from, and the file that holds it. */
  fact: { id: string; file: string } | null
  /** Whether a history without it can be played: what was already so in 2026, and what moves nothing else, stays. */
  cut: boolean
}
const goods: Record<string, string> = { oil: 'oil', gas: 'gas', grain: 'grain', fertilizer: 'fertiliser', chips: 'chips', copper: 'copper', magnets: 'rare earth magnets', batteries: 'batteries', medicine: 'medicines' }
const did: Record<string, string> = { protest: 'Protests by', repress: 'Crackdown by', arm: 'Weapons bought by', split: 'Split in', fight: 'Attack by', campaign: 'Campaign by', bargain: 'Talks with', settle: 'Settlement signed by' }
/** Why a date was not kept. */
const offFor: Record<string, string> = { dark: ' after the deaths of those years', war: ' because of the war', slump: ' for want of money', debt: ' for want of money', poor: ' for want of money', protest: ' after protests', coup: ' after the coup', settlement: ' by agreement', warming3: ' because of the heat' }
const capital = (text: string): string => (text ? text[0].toUpperCase() + text.slice(1) : text)

/**
 * How a fight between two states ended: with no winner, along a line of ceasefire, with one that won, with one that put its own government in the capital of the other,
 * or with Beijing in Taiwan. A way it does not know counts as an end without a winner.
 */
export type Ending = { how: 'end' | 'line'; winner: null; loser: null } | { how: 'won' | 'ousted' | 'taken'; winner: string; loser: string }
export function endingOf({ event }: { event: Pick<Happening, 'type' | 'detail' | 'about' | 'places'> }): Ending | null {
  if (event.type !== 'interstate-end') return null
  const winner = event.places.find((iso3) => iso3 === event.about), loser = event.places.find((iso3) => iso3 !== event.about)
  if ((event.detail === 'won' || event.detail === 'ousted' || event.detail === 'taken') && winner !== undefined && loser !== undefined) return { how: event.detail, winner: winner, loser: loser }
  return { how: event.detail === 'ceasefire line' ? 'line' : 'end', winner: null, loser: null }
}
/** The same as part of a sentence: "the United States brings down the government of Yemen". */
export function endingSaid({ event, words }: { event: Happening; words: Words }): string {
  const ending = endingOf({ event: event }), name = (iso3: string): string => words.names[iso3] ?? iso3
  if (ending === null || ending.winner === null) return `${ending?.how === 'line' ? 'a ceasefire' : 'peace'} between ${event.places.map(name).join(' and ')}`
  return ending.how === 'taken' ? 'Beijing takes Taiwan' : ending.how === 'ousted' ? `${name(ending.winner)} brings down the government of ${name(ending.loser)}` : `${name(ending.winner)} wins its war with ${name(ending.loser)}`
}

/** A few words for any event of the record. */
export function labelOf({ event, words, full = false }: { event: Happening; words: Words; /** The whole name of a group, for a reader who has not met its initials. */ full?: boolean }): string {
  const place = event.places.map((iso3) => words.names[iso3] ?? iso3)
  const actor = (id: string | undefined): string => (id === undefined ? '' : ((full ? words.actors[id]?.name : words.actors[id]?.short) ?? words.actors[id]?.name ?? ''))
  switch (event.type) {
    case 'conflict-start': return `Fighting starts in ${place[0]}`
    case 'war-start': return `Civil war in ${place[0]}`
    case 'conflict-rise': return event.detail === 'known' ? `Civil war in ${place[0]}` : `Fighting becomes a civil war in ${place[0]}`
    case 'conflict-cool': return `The war in ${place[0]} cools`
    case 'conflict-end': return `Fighting ends in ${place[0]}`
    case 'coup': return `Coup in ${place[0]}`
    case 'coup-failed': return `Failed coup in ${place[0]}`
    case 'move': return `${did[event.detail ?? ''] ?? 'Move by'} ${actor(event.actors?.[0]) || place[0]}`
    case 'election': return `Election in ${place[0]}, won again by ${actor(event.actors?.[0])}`
    case 'power-changes': return `Power in ${place[0]} passes to ${actor(event.actors?.[0])}`
    case 'democracy-falls': return `${capital(place[0])} becomes less free`
    case 'democracy-rises': return `${capital(place[0])} becomes freer`
    case 'uprising': return `Uprising in ${place[0]}`
    case 'clash': return `Fighting between ${place.join(' and ')}`
    case 'interstate-war': return event.detail === 'ally' ? `${capital(place[0])} goes to war with ${place[1]} to defend ${words.names[event.about ?? ''] ?? 'an ally'}` : `${event.detail === 'alarm' ? (event.reason?.kind === 'crisis' ? 'Nuclear crisis' : 'Nuclear alarm') : 'War'} between ${place.join(' and ')}`
    case 'interstate-rise': return `The fighting between ${place.join(' and ')} becomes a war`
    case 'interstate-end': return capital(endingSaid({ event: event, words: words })).replace(/^A ceasefire/, 'Ceasefire')
    case 'nuclear-use': return `Nuclear weapons used between ${place.join(' and ')}`
    case 'famine': return `Famine in ${place[0]}`
    case 'shortage': return event.detail === 'harvest' ? 'Harvests fail around the world' : `Shortage of ${goods[event.about ?? ''] ?? 'goods'}`
    case 'slump': return place.length === 0 ? 'World slump' : `Slump in ${place[0]}`
    case 'thread': return words.threads[event.about ?? '']?.title ?? capital(place[0] ?? '')
    case 'technology': return words.technologies[event.about ?? '']?.title ?? 'A technology arrives'
    case 'hazard': return `${words.hazards[event.about ?? '']?.title ?? 'A disaster'}${/^great-/.test(event.about ?? '') ? ` in ${place[0]}` : ''}`
    case 'pandemic': return event.about === 'engineered' ? 'A pandemic made by people' : (words.hazards[event.about ?? '']?.title ?? 'A pandemic')
    case 'epidemic': return 'A slow epidemic begins'
    case 'scheduled': return words.scheduled[event.about ?? '']?.title ?? 'A date in the calendar'
    case 'scheduled-off': return `${event.detail === 'late' ? 'Not on time' : `Called off${offFor[event.detail ?? ''] ?? ''}`}: ${words.scheduled[event.about ?? '']?.title ?? 'a date in the calendar'}`
    case 'ai': return event.about === 'remote-work' ? 'AI can do nine tenths of desk work' : event.about === 'robots' ? 'A billion general-purpose robots' : 'An AI system escapes control'
    case 'warming': return `${event.size} °C of warming`
    case 'takeover': return `${capital(place[0])} is taken over with the help of AI`
    case 'ruin': return 'AI escapes human control and civilisation ends'
    default: return capital(place[0] ?? event.type)
  }
}

/** Events that change nothing after them, so that a history without them is the same history. */
const inert = new Set<EventType>(['election', 'power-changes', 'thread', 'milestone', 'warming', 'scheduled', 'scheduled-off'])
export const canCut = ({ event }: { event: Happening }): boolean => event.detail !== 'known' && !inert.has(event.type) && !(event.type === 'ai' && (event.about === 'remote-work' || event.about === 'robots'))
/** The countries at war have a rivalry in one of the two files; everything else has an entry of its own. */
function factOf({ event }: { event: Happening }): Note['fact'] {
  if (event.places.length === 2 && (event.type === 'clash' || event.type.startsWith('interstate'))) return { id: `with:${event.places[1]}`, file: event.places[0] }
  const model = event.type === 'famine' ? 'famine' : event.type === 'shortage' && event.detail === 'harvest' ? 'harvest' : event.type === 'nuclear-use' ? (event.detail === 'few' ? 'nuclear few' : 'nuclear') : event.about === 'engineered' ? 'made' : event.type === 'ruin' || event.about === 'escape' ? 'escape'
    : event.type === 'ai' ? (event.about === 'robots' ? 'robots' : 'desks') : event.type === 'takeover' ? 'takeover' : event.type === 'warming' ? 'warming' : event.type === 'slump' && event.places.length === 0 ? 'slump' : null
  if (model !== null) return { id: `model:${model}`, file: 'world' }
  if (event.about === undefined || event.type === 'shortage') return null
  return { id: event.about, file: /^[A-Z]{3}:/.test(event.about) ? event.about.slice(0, 3) : 'world' }
}

/** What led to the greatest events when no single event did: the course the model drew, or what added up over the years. */
function groundsOf({ event, century, words }: { event: Happening; century: Century; words: Words }): Note['because'] {
  const at = century.world[event.year - century.from], from = century.from + 1
  let below = 0
  const entry = (year: number, label: string): Note['because'][number] => ({ n: -1 - 8 * event.n - below++, year: year, label: label })
  switch (event.type) {
    case 'ai': case 'ruin': case 'takeover': return century.path === 'none' ? [] : [entry(from, century.spread === null ? `${capital(century.path)} progress of AI, drawn at the start of this future` : 'AI that can do most office work by the end of 2027, assumed in every future')]
    case 'pandemic': return [event.about === 'engineered' ? entry(from, 'Tools that grow easier to use: its chance rises with the years, whatever else happens') : entry(event.year, 'A disease from nature, as likely in one year as in another')]
    case 'epidemic': return [entry(event.year, 'A disease from nature that spreads slowly. One like it, HIV, came in the 105 years to 2025')]
    // A war that was under way before the record begins is no entry of it.
    case 'nuclear-use': return event.because.some((n) => century.events[n]) ? [] : [entry(from, `The war between ${event.places.map((iso3) => words.names[iso3] ?? iso3).join(' and ')}, under way when this future begins`)]
    // Fighting inside one of the two that was under way before the record begins is no entry of it either.
    case 'clash': case 'interstate-war': {
      const row = (Math.max(century.from, event.year - 1) - century.from) * century.ids.length
      return event.detail === 'known' || event.because.some((n) => century.events[n]) ? [] : event.places.filter((iso3) => century.series.civil[row + century.ids.indexOf(iso3)] > 0).map((iso3) => entry(from, `The fighting inside ${words.names[iso3] ?? iso3}, under way when this future begins`))
    }
    case 'warming': return [entry(event.year, `${Math.round(century.world.slice(1, event.year - century.from + 1).reduce((sum, year) => sum + year.co2 + year.ships, 0)).toLocaleString('en-US')} billion tonnes of carbon dioxide emitted since ${century.from}`), ...(at ? [entry(event.year, `${Math.round(at.cleanEnergy * 100)} per cent of energy clean by then`)] : [])]
    // A war or dear grain is named where there was one. Without them it is the chance that every country has by its income, its size and its freedom.
    case 'famine': {
      if (event.because.some((n) => century.events[n])) return []
      // A war of today has no entry in the record.
      const at = century.ids.indexOf(event.places[0]), fought = [event.year - 1, event.year].some((year) => century.series.civil[(Math.max(century.from, year) - century.from) * century.ids.length + at] > 0)
      if (fought) return [entry(event.year, `The fighting inside ${words.names[event.places[0]] ?? event.places[0]}, which was going on that year`)]
      return [entry(event.year, 'No civil war and no shortage of grain that year: the chance a country has by its income, its size and how free it is')]
    }
    case 'shortage': return event.detail !== 'harvest' || event.because.length > 0 ? [] : [entry(event.year, 'The weather of one year')]
    case 'slump': return event.places.length > 0 ? [] : [entry(event.year, `A shock of ${Math.abs((event.size ?? 0) * 100).toFixed(1)} per cent to every country at once`)]
    default: return []
  }
}

const between = new Set<EventType>(['clash', 'interstate-war', 'interstate-rise'])
/** Two states of a war: what they fought before, and which of them is the stronger. */
function pairIn({ event, century, words, because }: { event: Happening; century: Century; words: Words; because: number[] }): Pick<Note, 'before' | 'stronger' | 'ally'> {
  if (event.places.length !== 2 || !(between.has(event.type) || event.type === 'interstate-end')) return {}
  const pair = [...event.places].sort().join(), row = (Math.max(century.from, event.year - 1) - century.from) * century.ids.length
  const before = event.type === 'clash' || event.type === 'interstate-war' ? century.events.slice(0, event.n).filter((other) => between.has(other.type) && [...other.places].sort().join() === pair && !because.includes(other.n)) : []
  const [a, b] = event.places.map((iso3) => { const at = row + century.ids.indexOf(iso3); return century.series.pop[at] * century.series.gdp[at] ** 2 }), times = Math.max(a / b, b / a)
  return {
    ...(event.detail === 'ally' ? { ally: true } : {}),
    ...(before.length === 0 ? {} : { before: before.map((other) => ({ n: other.n, year: other.year, label: labelOf({ event: other, words: words }) })) }),
    ...(Number.isFinite(times) ? { stronger: { iso3: event.places[a >= b ? 0 : 1], times: Number(times.toPrecision(2)) } } : {}),
  }
}
export function noteOf({ event, century, words }: { event: Happening; century: Century; words: Words }): Note {
  // An escape or a seizure needs machines that can do the work of an office.
  const desks = event.type === 'ruin' || event.type === 'takeover' || event.about === 'escape' ? century.events.find((other) => other.key === 'ai:remote-work' && other.n < event.n) : undefined
  const because = [...event.because.map((n) => century.events[n]), desks].filter((cause): cause is Happening => cause !== undefined)
  return {
    n: event.n, key: event.key, year: event.year, type: event.type, places: event.places, label: labelOf({ event: event, words: words }),
    because: [...because.map((cause) => ({ n: cause.n, year: cause.year, label: labelOf({ event: cause, words: words }) })), ...groundsOf({ event: event, century: century, words: words })],
    fact: factOf({ event: event }), cut: canCut({ event: event }), ...pairIn({ event: event, century: century, words: words, because: because.map((cause) => cause.n) }),
  }
}
