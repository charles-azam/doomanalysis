import { capital, inWords, people, weigh } from '../../model/century/measure.ts'
import { endingOf, endingSaid, labelOf, noteOf, type Note } from '../../model/century/notes.ts'
import type { Century, EventType, Happening } from '../../model/century/setup.ts'
import type { Words } from '../../model/century/words.ts'
import { eventOf, isOpen } from '../../model/century/without.ts'
import { disasterNamed } from '../../model/century/life-ask.ts'
import { bare, marksIn, type Passage } from './passages.ts'
import { deadOf, sparedBy, tollOf } from './tolls.ts'

/** One thing that happens in only one of two histories, as a sentence, where the globe finds it, and the passage that tells it. */
export type Consequence = { text: string; year: number; places: string[]; comes: boolean; at: string }
/** What taking an event out did: up to three things the new text tells, and how many events go and come in all. */
export type Consequences = {
  named: Consequence[]; gone: number; fresh: number
  /** How many fewer people are killed, and how many more are alive in 2100: below zero when it is the other way round. When almost nothing else kills more or fewer, the first is the event's own dead. */
  spared: number; alive: number
  /** The people killed by the event itself and by what it led to at once (tollOf). */
  own: number
  /** What comes in its place within ten years: the same thing later, or another of its kind in the same country. */
  returns: string | null
  /** The countries the event touches: those it happens in, their neighbours, their rivals, and those of the events named. Another one that moves does so by chance. */
  tied: string[]
}

/** The kind of news an event is, or nothing where it is none. */
export const kindOf = (event: Happening): string => {
  const kinds: Partial<Record<EventType, string>> = { 'war-start': 'civil war', 'conflict-rise': 'civil war', 'conflict-start': 'fighting', 'interstate-war': 'war', 'interstate-rise': 'war', 'nuclear-use': 'nuclear', pandemic: 'pandemic', epidemic: 'epidemic', ruin: 'machines', ai: 'machines', takeover: 'takeover', coup: 'coup', uprising: 'uprising', 'democracy-falls': 'falls', slump: 'slump', shortage: 'shortage', warming: 'warming', famine: 'famine' }
  const ending = endingOf({ event: event })
  // A war that ends with no winner is no news of its own.
  if (ending !== null) return ending.winner === null ? '' : ending.how
  return event.type === 'ai' && event.about !== 'escape' ? '' : (kinds[event.type] ?? '')
}
const endings = new Set<string>(['won', 'ousted', 'taken'])
const goods: Record<string, string> = { oil: 'oil', gas: 'gas', grain: 'grain', fertilizer: 'fertiliser', chips: 'chips', copper: 'copper', magnets: 'rare earth magnets', batteries: 'batteries', medicine: 'medicine' }

/** An ending turned round: "Beijing does not take Taiwan", or "had not taken". */
const verbs: [present: string, plain: string, past: string][] = [['wins its war with', 'win its war with', 'won its war with'], ['brings down the government of', 'bring down the government of', 'brought down the government of'], ['takes Taiwan', 'take Taiwan', 'taken Taiwan']]
const negated = ({ said, by }: { said: string; by: 'does not' | 'had not' }): string => verbs.reduce((text, [present, base, past]) => text.replace(present, `${by} ${by === 'does not' ? base : past}`), said)
/** What does not happen now, in a sentence a stranger can read. */
export function never({ event, words }: { event: Happening; words: Words }): string {
  const [a, b] = event.places.map((iso3) => words.names[iso3] ?? iso3), year = event.year
  switch (kindOf(event)) {
    case 'civil war': return `The civil war in ${a} in ${year} never comes.`
    case 'fighting': return `No fighting starts in ${a} in ${year}.`
    case 'war': return `${capital(a)} and ${b} never go to war in ${year}.`
    case 'nuclear': return `No nuclear weapons are used between ${a} and ${b} in ${year}.`
    case 'pandemic': return `The pandemic of ${year} never comes.`
    case 'epidemic': return `The slow epidemic of ${year} never comes.`
    case 'machines': return `No machine escapes control in ${year}.`
    case 'takeover': return `Nobody seizes ${a} with the help of AI in ${year}.`
    case 'coup': return `The coup in ${a} in ${year} never comes.`
    case 'uprising': return `The uprising in ${a} in ${year} never comes.`
    case 'falls': return `${capital(a)} does not become less free in ${year}.`
    case 'slump': return a === undefined ? `The world slump of ${year} never comes.` : `The slump in ${a} in ${year} never comes.`
    case 'famine': return `There is no famine in ${a} in ${year}.`
    case 'won': case 'ousted': case 'taken': return `${capital(negated({ said: endingSaid({ event: event, words: words }), by: 'does not' }))} in ${year}.`
    default: return event.detail === 'harvest' ? `The harvest of ${year} does not fail.` : `The shortage of ${goods[event.about ?? ''] ?? 'goods'} in ${year} never comes.`
  }
}
/** What happens now and did not before. */
export function instead({ event, run, words }: { event: Happening; run: Century; words: Words }): string {
  const [a, b] = event.places.map((iso3) => words.names[iso3] ?? iso3), year = event.year, dead = deadOf({ event: event, run: run }), killed = dead >= 1000 ? `, and ${people(dead)} die` : ''
  switch (kindOf(event)) {
    case 'civil war': return `${capital(a)} has a civil war in ${year}.`
    case 'fighting': return `Fighting starts in ${a} in ${year}.`
    case 'war': return `${capital(a)} and ${b} go to war in ${year}${dead >= 1e5 ? killed : ''}.`
    case 'nuclear': return `${capital(a)} and ${b} use nuclear weapons in ${year}${killed}.`
    case 'pandemic': return `A pandemic comes in ${year}${killed}.`
    case 'epidemic': return `A slow epidemic begins in ${year}.`
    case 'machines': return `A machine escapes control in ${year}${killed}.`
    case 'takeover': return `A small group seizes ${a} with the help of AI in ${year}.`
    case 'coup': return `${capital(a)} has a coup in ${year}.`
    case 'uprising': return `There is an uprising in ${a} in ${year}.`
    case 'falls': return `${capital(a)} becomes less free in ${year}.`
    case 'slump': return a === undefined ? `A world slump comes in ${year}.` : `A slump comes to ${a} in ${year}.`
    case 'famine': return `A famine begins in ${a} in ${year}${killed}.`
    case 'won': case 'ousted': case 'taken': return `${capital(endingSaid({ event: event, words: words }))} in ${year}.`
    default: return event.detail === 'harvest' ? `The harvest fails in ${year}, and grain grows dear everywhere.` : `${capital(goods[event.about ?? ''] ?? 'goods')} runs short in ${year}.`.replace(/^(Chips|Batteries|Rare earth magnets) runs/, '$1 run')
  }
}

/** The events of one history, after the one taken out, that the other does not hold. */
function onlyIn({ here, there, from, cut }: { here: Century; there: Century; from: number; cut: string }): Happening[] {
  const known = new Set(there.events.map((event) => event.key))
  return here.events.filter((event) => event.year >= from && event.key !== cut && !known.has(event.key))
}
/** Where the new text tells each event of its century, and where it still shows, struck out, one of the century before: the number of the event, and the passage. */
export type Told = { comes: Map<number, string>; never: Map<number, string> }
const crossed = /\[-([^]*?)-\]/g
export function toldIn({ was, now, before, after }: { was: Century; now: Century; /** The passages of the two texts. */ before: Passage[]; after: Passage[] }): Told {
  /** The passage nearest in years to each event it names. One that names it more than five years off speaks of something else. */
  const nearest = ({ named, run }: { named: { n: number; passage: Passage }[]; run: Century }): Map<number, string> => {
    const kept = new Map<number, { id: string; away: number }>()
    for (const { n, passage } of named) {
      const event = run.events[n], away = event === undefined ? Infinity : Math.abs(passage.year - event.year)
      if (away <= 5 && away < (kept.get(n)?.away ?? Infinity)) kept.set(n, { id: passage.id, away: away })
    }
    return new Map([...kept].map(([n, { id }]) => [n, id]))
  }
  const stands = (content: string): string => content.replace(crossed, '')
  const gone = new Map(after.map((passage) => [passage.id, [...passage.content.matchAll(crossed)].map((found) => bare(found[1])).join(' ')]))
  return {
    comes: nearest({ run: now, named: after.flatMap((passage) => marksIn(stands(passage.content)).map((n) => ({ n: n, passage: passage }))) }),
    // A sentence of the old text, up to the mark of its event, that the new one strikes out.
    never: nearest({ run: was, named: before.flatMap((passage) => (stands(passage.content).match(/[^{}]+(?:\{\d+\})+/g) ?? []).filter((piece) => gone.get(passage.id)?.includes(bare(piece).trim().slice(-40))).flatMap((piece) => marksIn(piece).map((n) => ({ n: n, passage: passage })))) }),
  }
}
/** A war between two states that share no border and that no file calls rivals: chance, and nothing the event led to. */
const outOfNowhere = ({ event, words, run }: { event: Happening; words: Words; run: Century }): boolean => {
  const [a, b] = event.places
  return kindOf(event) === 'war' && a !== undefined && b !== undefined && !words.borders[a]?.includes(b) && !words.local[a]?.rivals[b] && !words.local[b]?.rivals[a] && deadOf({ event: event, run: run }) < 1e6
}
/** What a disaster of nature is made of, and what comes when it does. */
function elementOf(about: string): [rests: string, comes: string] {
  if (about === 'crete-tsunami') return ['The sea', 'wave']
  if (/^(carrington|miyake)/.test(about)) return ['The Sun', 'storm']
  if (/flood|dams|glacial-lake|yangtze|seine/.test(about)) return ['The water', 'flood']
  if (/storm|hurricane|cyclone/.test(about)) return ['The wind', 'storm']
  if (/eruption/.test(disasterNamed(about)) || about === 'rainier-lahar') return ['The mountain', about === 'rainier-lahar' ? 'mud' : 'eruption']
  return about.startsWith('asteroid') ? ['The sky', 'asteroid'] : about === 'lake-kivu' ? ['The lake', 'gas'] : ['The ground', 'earthquake']
}
/** An event that comes in the place of the one taken out, in a line: how long it waits, and whom it kills then. */
function waits({ taken, back, was, now, words }: { taken: Happening; back: Happening; was: Century; now: Century; words: Words }): string {
  const after = back.year - taken.year, long = `${inWords(after)} ${after === 1 ? 'year' : 'years'}`
  if (after === 0) return 'It comes all the same.'
  if (taken.type !== 'hazard') return `It only waits ${long}. ${instead({ event: back, run: now, words: words })}`
  const [rests, comes] = elementOf(back.about ?? ''), dead = deadOf({ event: back, run: now }), before = deadOf({ event: taken, run: was })
  const killed = dead < 1 ? `the ${comes} kills nobody.` : `the ${comes} kills ${people(dead)}${people(before) === people(dead) || before < 1 ? '' : `, not ${people(before)}`}.`
  return `${rests} waits ${long}. In ${back.year} ${killed}`
}
/** Whether two histories tell of the same thing, whenever it comes in each. */
export const same = (a: Happening, b: Happening): boolean => kindOf(a) === kindOf(b) && a.places.join() === b.places.join() && a.about === b.about

export function consequencesOf({ was, now, cut, words, told }: { was: Century; now: Century; cut: { key: string; year: number }; words: Words; /** What the text tells. Without it nothing is named. */ told?: Told }): Consequences {
  const gone = onlyIn({ here: was, there: now, from: cut.year, cut: cut.key }), fresh = onlyIn({ here: now, there: was, from: cut.year, cut: cut.key })
  const taken = eventOf({ run: was, key: cut.key })!
  const back = fresh.find((event) => event.year - taken.year <= 10 && event.places.join() === taken.places.join() && (kindOf(event) === '' ? event.type === 'hazard' && taken.type === 'hazard' && event.about === taken.about && event.year > taken.year : kindOf(event) === kindOf(taken)))
  const comeback = back === undefined ? null : isOpen(cut.key) ? (back.type === 'conflict-start' ? `Fighting starts again in ${back.year}, short of a war.` : `It starts again in ${back.year}.`) : back.about === taken.about ? waits({ taken: taken, back: back, was: was, now: now, words: words }) : endings.has(kindOf(back)) ? instead({ event: back, run: now, words: words }) : `${instead({ event: back, run: now, words: words }).slice(0, -1)} instead, over another quarrel.`
  const quiet = new Set(['', 'warming'])
  /** The heaviest first. What only moved by a few years is no news. */
  const ranked = ({ of, other, run }: { of: Happening[]; other: Happening[]; run: Century }): Happening[] => of
    .filter((event) => !quiet.has(kindOf(event)) && !other.some((entry) => same(entry, event) && Math.abs(entry.year - event.year) <= 6))
    .map((event) => ({ event: event, weight: (event.size ?? 0) >= 1e5 && kindOf(event) !== 'slump' ? 400 + weigh({ event: event, century: run }) : weigh({ event: event, century: run }) * (kindOf(event) === 'falls' ? 0.35 : kindOf(event) === 'fighting' || kindOf(event) === 'shortage' ? 0.5 : 1) }))
    .sort((a, b) => b.weight - a.weight).map(({ event }) => event)
  const tellable = ({ of, run, by }: { of: Happening[]; run: Century; by: Map<number, string> | undefined }): Happening[] => of.filter((event) => by?.has(event.n) === true && !outOfNowhere({ event: event, words: words, run: run }))
  const less = ranked({ of: gone, other: fresh, run: was }), more = ranked({ of: fresh, other: gone, run: now })
  const lost = tellable({ of: less, run: was, by: told?.never }), won = tellable({ of: more, run: now, by: told?.comes })
  const picked: { event: Happening; comes: boolean }[] = []
  const add = ({ from, comes }: { from: Happening[]; comes: boolean }): void => {
    // Another country and another passage each time; a second thing of one kind only beside the first.
    const passage = (event: Happening): string | undefined => (comes ? told?.comes : told?.never)?.get(event.n)
    const free = from.filter((event) => !picked.some((entry) => entry.event.places.some((iso3) => event.places.includes(iso3)) || entry.event === event || (entry.comes === comes && passage(entry.event) === passage(event))))
    const next = free.find((event) => !picked.some((entry) => entry.comes === comes && kindOf(entry.event) === kindOf(event))) ?? free[0]
    if (next && picked.length < 3) picked.push({ event: next, comes: comes })
  }
  // Where the record used to stop, the news is what the years after it hold.
  if (was.stopped !== null && now.stopped === null) for (let k = 0; k < 3; k++) add({ from: won, comes: true })
  add({ from: lost, comes: false }); add({ from: won, comes: true }); add({ from: lost, comes: false }); add({ from: won, comes: true }); add({ from: won, comes: true }); add({ from: lost, comes: false })
  const order = picked.sort((a, b) => Number(a.comes) - Number(b.comes) || a.event.year - b.event.year)
  // The pair of a kind stands together.
  const pair = order.findIndex((entry) => entry.comes), before = order[pair - 1]
  const at = before ? order.findIndex((entry) => entry.comes && kindOf(entry.event) === kindOf(before.event)) : -1
  if (at > pair) order.splice(pair, 0, ...order.splice(at, 1))
  const last = { was: was.world[was.world.length - 1], now: now.world[now.world.length - 1] }, own = tollOf({ event: taken, run: was })
  return {
    gone: gone.length, fresh: fresh.length, spared: sparedBy({ spared: last.was.dead - last.now.dead, own: own }), alive: last.now.pop - last.was.pop, own: own, returns: comeback,
    tied: [...new Set([...taken.places.flatMap((iso3) => [iso3, ...(words.borders[iso3] ?? []), ...Object.keys(words.local[iso3]?.rivals ?? {})]), ...order.flatMap(({ event }) => event.places)])],
    named: order.map(({ event, comes }) => ({
      text: comes ? instead({ event: event, run: now, words: words }) : never({ event: event, words: words }), year: event.year, places: event.places.slice(0, 2), comes: comes, at: (comes ? told!.comes : told!.never).get(event.n)!,
    })),
  }
}

/** The question the film ends on: this century without its heaviest event. The label is the event's own (notes.ts). */
export function whatIf({ type, year, label }: { type: EventType; year: number; label: string }): string {
  const lower = (text: string): string => (/^(Marmara|Yangtze|AI|HIV)\b/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1))
  /** The country at the end of a label, and the one at its head as it stands inside a sentence. */
  const place = label.replace(/^.*? in /, ''), who = label.replace(/^The /, 'the ')
  switch (type) {
    case 'pandemic': return `What if the pandemic of ${year} had never come?`
    case 'epidemic': return `What if the slow epidemic of ${year} had never come?`
    case 'nuclear-use': return `What if no nuclear weapon had been used in ${year}?`
    case 'ruin': case 'ai': return `What if no machine had escaped control in ${year}?`
    case 'interstate-war': case 'interstate-rise': return `What if there had been no war in ${year}?`
    case 'interstate-end': return /^(Peace|Ceasefire) /.test(label) ? `What if there had been no ${lower(label)} in ${year}?` : `What if ${negated({ said: who, by: 'had not' })} in ${year}?`
    case 'clash': return `What if there had been no ${lower(label)} in ${year}?`
    case 'famine': return `What if there had been no ${lower(label)} in ${year}?`
    case 'war-start': case 'conflict-rise': return `What if the civil war in ${place} had never come?`
    case 'conflict-start': return `What if no fighting had started in ${place} in ${year}?`
    case 'conflict-end': case 'conflict-cool': return `What if the fighting in ${label.replace(/^.*? in (.*?)( cools)?$/, '$1')} had gone on in ${year}?`
    case 'coup': case 'uprising': case 'slump': return label === 'World slump' ? `What if the world slump of ${year} had never come?` : `What if the ${lower(label)} had never come?`
    case 'coup-failed': return `What if nobody had tried a coup in ${place} in ${year}?`
    case 'democracy-falls': return `What if ${who.replace(/ becomes less free$/, '')} had stayed as free after ${year}?`
    case 'democracy-rises': return `What if ${who.replace(/ becomes freer$/, '')} had not become freer in ${year}?`
    case 'takeover': return `What if nobody had taken over ${who.replace(/ is taken over.*$/, '')} in ${year}?`
    case 'shortage': return label.startsWith('Harvests') ? `What if the harvests of ${year} had not failed?` : `What if the ${lower(label)} of ${year} had never come?`
    default: return `What if the ${lower(label.replace(/^(An?|The) |, .*$/g, ''))} had never come?`
  }
}

/** One thing the record holds of a country, and the notes of what it follows from, with its own. */
export type Own = { n: number; year: number; label: string; notes: Record<string, Note> }
/** The note of an event and those of its causes, three steps back. */
function behindOf({ event, run, words }: { event: Happening; run: Century; words: Words }): Record<string, Note> {
  const notes: Record<string, Note> = {}
  let edge = [event.n]
  for (let depth = 0; depth < 4 && edge.length > 0; depth++) {
    for (const n of edge) if (run.events[n]) notes[n] = noteOf({ event: run.events[n], century: run, words: words })
    edge = edge.flatMap((n) => notes[n]?.because.map((cause) => cause.n) ?? []).filter((n) => !notes[n])
  }
  return notes
}
const loud = new Set<EventType>(['war-start', 'conflict-rise', 'conflict-start', 'coup', 'uprising', 'takeover', 'interstate-war', 'interstate-rise', 'nuclear-use', 'hazard', 'pandemic', 'famine', 'shortage', 'slump', 'democracy-falls', 'democracy-rises', 'thread'])
/** The two or three weightiest events of a country in a century, in the order of years, no kind twice while there is another. */
export function ownEvents({ run, iso3, words, most = 3 }: { run: Century; iso3: string; words: Words; most?: number }): Own[] {
  const all = run.events.filter((event) => event.places.includes(iso3) && (loud.has(event.type) || endings.has(kindOf(event))) && event.detail !== 'known' && event.detail !== 'alarm' && event.places.length < 4)
    .map((event) => ({ event: event, weight: weigh({ event: event, century: run }) + (event.type === 'slump' ? 12 : 0) })).sort((a, b) => b.weight - a.weight).map(({ event }) => event)
  const kept: Happening[] = []
  for (const event of all) if (kept.length < most && !kept.some((other) => other.type === event.type)) kept.push(event)
  for (const event of all) if (kept.length < most && !kept.includes(event)) kept.push(event)
  return kept.sort((a, b) => a.year - b.year).map((event) => ({ n: event.n, year: event.year, label: capital(labelOf({ event: event, words: words })), notes: behindOf({ event: event, run: run, words: words }) }))
}
