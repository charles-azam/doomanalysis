import type { Draws } from './draws.ts'
import { sizeOf, type Bomb, type Occasion } from './local.ts'
import { background, ordinary } from './first-words.ts'
import { beganIn, capital, hungerOf, inWords, list, lossOf, numberOf, people, weigh } from './measure.ts'
import { ofHundred } from './odds.ts'
import { daily } from './subject.ts'
import { endingOf, type Ending } from './notes.ts'
import { belongs, frames, seatOf, seats, wordingOf, wordings, type Part, type Said, type When } from './offices.ts'
import { codeOf, firstTelling, nameOf, type Telling } from './telling-code.ts'
import { formsOf, ownWords, townOf, withoutTown, withoutYear } from './pare.ts'
import { broughtDown as unfought, chiefOf, greatFrom, type Arc, type Grave, type Item, type Plan } from './plan.ts'
import type { Century, Happening } from './setup.ts'
import { clauseOf, ledTo } from './steps.ts'
import { holds, rustic, type Facts } from './truth.ts'
import { whyFight, type Why } from './why-fight.ts'
import { dealt, fitting, quarrelsOf, toldOf, type Words } from './words.ts'

/**
 * Turns the entries of a plan into sentences. Every version is used once in a book, and what has no words left is not told.
 * A sentence that claims something about the record or about a country is only taken where `truth.ts` finds it so. The dead of an event are counted once, in its own passage.
 */

const goods: Record<string, string> = { oil: 'oil', gas: 'gas', grain: 'grain', fertilizer: 'fertiliser', chips: 'chips', copper: 'copper', magnets: 'rare earths', batteries: 'batteries', medicine: 'medicines' }
/** A war between two states. The types are named one by one, so that a kind of event that this file does not know is left out and never told as a fight. */
const states = new Set<Happening['type']>(['interstate-war', 'interstate-rise', 'interstate-end'])
type Key = { key: string; year: number }
type Gaps = Record<string, string>

/** Puts the values in the gaps of a sentence. A value that begins a sentence takes a capital, in a phrase it does not. */
function fill({ text, gaps, phrase = false }: { text: string; gaps: Gaps; phrase?: boolean }): string {
  return text.replace(/\{([a-z]+)\}/g, (whole, gap: string, at: number) => {
    const value = gaps[gap]
    return value === undefined ? whole : !phrase && (at === 0 || /(?:[.!?][”’]? |\n\t?)$/.test(text.slice(0, at))) ? capital(value) : value
  })
}
const ends = /[.!?][”’"]?(?=\s+[\p{Lu}“‘\d$])/gu
/** Where the sentences of a text end. */
function stops(text: string): number[] {
  return [...text.matchAll(ends)].flatMap((end) => {
    const last = /(\p{L}+)$/u.exec(text.slice(0, end.index))?.[1] ?? ''
    return /^(St|Mr|Dr|Gen|No|vs)$/.test(last) || (last.length === 1 && last !== 'I' && last !== 'a') ? [] : [end.index + end[0].length]
  })
}
/** Puts the mark of an event behind the first sentence of a text. */
function cite({ text, event }: { text: string; event: Happening | undefined }): string {
  if (!event || !text) return text
  const at = stops(text)[0] ?? text.length
  return `${text.slice(0, at)}{${event.n}}${text.slice(at)}`
}
/** The sentences of a text without the numbers of its notes. */
export function sentencesOf({ text }: { text: string }): string[] {
  const bare = text.replace(/\{\d+\}/g, ''), at = [0, ...stops(bare), bare.length]
  return at.slice(1).map((end, k) => bare.slice(at[k], end).trim()).filter(Boolean)
}
/** A title with its capitals, as the titles in the country files have them. */
const headed = (text: string): string => capital(text.replace(/(?<=[\s-])\p{Ll}[\p{L}’]*/gu, (word, at: number) => (at + word.length < text.length && /^(a|an|the|and|or|but|of|in|on|at|to|for|from|by|with|per)$/.test(word) ? word : capital(word))))
const join = (...parts: (string | null | undefined | false)[]): string => parts.filter(Boolean).join(' ')
/** A sentence as it goes on after a comma or a date: an ordinary first word loses its capital, a name keeps it. */
function lower(text: string): string {
  const [first, next = ''] = text.split(' ')
  return ordinary.has(first.toLowerCase().replace(/[,:]$/, '')) && !(first.length > 1 && first === first.toUpperCase()) && (small.has(first.toLowerCase()) || !/^\p{Lu}/u.test(next)) ? text[0].toLowerCase() + text.slice(1) : text
}
const small = new Set('a an the in on at to for of from by with after before under over during without through until since when while where both no one two three four five six seven eight nine ten every each all most more fewer some many several half neither nobody somebody everyone everybody those these it its they there what whoever'.split(' '))
const adverbial = /^(late one|early one|in|on|at|after|before|under|during|without|through|until|since|when|while|where|for|from|by|with|over|all (?:morning|day|night|week)) /
/** “At Moundou the state cotton company”: a place by its name, with a clause behind it and no comma between. */
const spotted = /^((?:In|At|On) (?:the )?\p{Lu}[\p{L}’-]*(?: (?:of (?:the )?)?\p{Lu}[\p{L}’-]*)*) (?=(?:the|a|an|it|there|they|people|nobody|somebody|everybody|some|no|every|both|one|two|three|four|five|six|seven|eight|nine|ten) )/u

/** A war between two states that one of them won. */
type Decided = Extract<Ending, { winner: string }>
type How = 'agreement' | 'ceasefire' | 'government victory' | 'rebel victory' | 'self-rule' | 'low activity'
/** What says a fact and nothing else, with its place, its year or its dead. A reader may meet its form again; every other sentence of the files a reader meets once. */
const factual = /^(lead |ended$|how |toll( so far)?$|won$|ousted$|ally |known |since |war over$|hazard toll|plague (near|before)$|plagues near|nuclear few)/
/** Plain sentences of which there are a dozen or two: a reader who has had them all has them again. No more than so many are passed over at one place, and the address of a telling stays short. */
const scarce = /^(line |title |truce$|famine|(plague|nuclear) toll$|goes on|war long$|why (clash|war|fell|ousted|shortage|hazard|warming))/, passes = 3
export type Teller = ReturnType<typeof tellerOf>
export function tellerOf({ century, words, voice, plan, telling = firstTelling }: { century: Century; words: Words; voice: Draws; plan: Plan; telling?: Telling }) {
  const wording = wordingOf({ seed: century.seed })
  const until = century.stopped ?? century.to
  const items = plan.chapters.flatMap((chapter) => chapter.items)
  const used = new Set<string>(), said = new Set<string>()
  /** The passage on the event that the line under the title names. */
  const chief = chiefOf({ plan: plan })
  /** The short names of the sentences that this telling took from the files, and of those it passed over because the reader has had them. */
  const taken = new Set<string>(), passed = new Set<string>()
  /** Whether this reader has had a sentence. It is asked only of one that would stand here otherwise, so that `passed` is all that a link has to carry. */
  const had = (text: string): boolean => { const name = nameOf(text), known = telling.without.has(name); if (known) passed.add(name); return known }
  /** The same at one place of the text, for the sentences that are scarce. Read again from its code, a telling passes over the same ones: those that stood in spite of it are not in the code. */
  const hadHere = (salt: string): ((text: string) => boolean) => { let left = scarce.test(salt) ? passes : Infinity; return (text) => { if (factual.test(salt) || (left === 0 && !passed.has(nameOf(text)))) return false; const known = had(text); left -= Number(known); return known } }
  /** The year that stands in the margin of the passage being written. A history that an office tells does not say it again; a book written by hand does. */
  let margin: number | null = null
  const bare = (text: string, year: number): string => (year === margin ? withoutYear(text) : text)
  /** Keeps every sentence that stands in the book, so that none is said again. */
  const keep = (text: string): string => { for (const sentence of sentencesOf({ text: text })) if (sentence.split(' ').length > 3) said.add(sentence); return text }
  const fresh = (text: string): boolean => sentencesOf({ text: text }).every((sentence) => !said.has(sentence))
  /** What is so in the world of a year, whatever the sentence is about. */
  const worldOf = (year: number): Facts => ({ year: year, left: until - year, stopped: century.stopped !== null, people: total(year).pop, island: century.events.some((event) => event.type === 'interstate-end' && event.detail === 'taken' && event.year <= year) })
  /**
   * One of several versions, never one that this book has used. Those that belong to the wording of the book come first, and a sentence is borrowed from another
   * wording when its own has none left, unless something else can be said in its place (`strict`).
   */
  const choose = ({ versions, salt, key, gaps = {}, fits = () => true, phrase = false, facts = {}, strict = false }: { versions: readonly string[]; salt: string; key: Key; gaps?: Gaps; fits?: (text: string) => boolean; phrase?: boolean; facts?: Partial<Facts>; strict?: boolean }): string | null => {
    // The offices of a wording begin at different sentences of its share, so that two of them say the same thing only where there are too few.
    const start = Math.floor(voice.uniform(salt, key.key, key.year) * versions.length), all = versions.map((_, at) => (start + at) % versions.length)
    const share = versions.map((_, at) => at).filter((at) => belongs({ at: at, salt: salt, wording: wording })), first = plan.voice && share.length > 0 ? (Math.floor(century.seed / wordings) * Math.max(1, Math.floor(share.length / (frames / wordings))) + telling.turn) % share.length : null
    const order = [...(first === null ? all.filter((at) => share.includes(at)) : share.map((_, k) => share[(first + k) % share.length])), ...(strict ? [] : all.filter((at) => !share.includes(at)))]
    const about: Facts = { ...worldOf(key.year), ...facts }, met = hadHere(salt)
    for (const at of order) {
      const text = versions[at]
      if (used.has(`${salt}|${text}`) || !fits(text)) continue
      // What a war was over is often a clause with a comma in it, which must end the sentence it stands in.
      if (gaps.over?.includes(',') && (phrase ? text.includes('{over}') : /\{over\}(?![.,])/.test(text))) continue
      if (!holds({ text: text, facts: about })) continue
      const filled = fill({ text: phrase || (gaps.year ?? String(key.year)) !== String(key.year) ? text : bare(text, key.year), gaps: { year: String(key.year), ...gaps }, phrase: phrase })
      if ((!phrase && !fresh(filled)) || met(text)) continue
      used.add(`${salt}|${text}`)
      if (!factual.test(salt)) taken.add(nameOf(text))
      return filled
    }
    return null
  }
  const general = (occasion: Occasion, key: Key, gaps: Gaps = {}, facts?: Partial<Facts>, fits?: (text: string) => boolean): string | null => choose({ versions: words.general[occasion], salt: occasion, key: key, gaps: gaps, fits: fits, facts: facts })
  /** The same for a sentence that a passage cannot do without: when every version has been used, one is used again. */
  const plain = (occasion: Occasion, key: Key, gaps: Gaps = {}, facts: Partial<Facts> = {}): string => {
    const found = general(occasion, key, gaps, facts)
    if (found) return found
    const all = words.general[occasion].filter((text) => holds({ text: text, facts: { ...worldOf(key.year), ...facts } }) && !(gaps.over?.includes(',') && /\{over\}(?![.,])/.test(text))), other = all.filter((text) => fresh(fill({ text: bare(text, key.year), gaps: { year: String(key.year), ...gaps } }))), open = other.length > 0 ? other : all
    return open.length === 0 ? '' : fill({ text: bare(open[Math.floor(voice.uniform(`again ${occasion}`, key.key, key.year) * open.length)], key.year), gaps: { year: String(key.year), ...gaps } })
  }
  const name = (iso3: string | undefined): string => (iso3 === undefined ? 'the world' : (words.names[iso3] ?? iso3))
  const actor = (id: string | undefined): string | null => (id === undefined ? null : (words.actors[id]?.short ?? null))
  const coin = (what: string, key: Key, share: number): boolean => voice.uniform(what, key.key, key.year) < share
  const count = century.ids.length, row = (year: number): number => (year - century.from) * count
  const value = ({ series, iso3, year }: { series: 'life' | 'libdem' | 'civil' | 'gdp'; iso3: string; year: number }): number => century.series[series][row(year) + century.ids.indexOf(iso3)]
  const total = (year: number): (typeof century.world)[number] => century.world[Math.min(century.world.length - 1, Math.max(0, year - century.from))]
  const farApart = (places: string[]): boolean => places.length === 2 && !words.borders[places[0]]?.includes(places[1])
  const pairGaps = (places: string[]): Gaps => ({ a: name(places[0]), b: name(places[1]) })
  /** The end of something beside its beginning: “before the year was out”, “the next year”, “in 2041”. */
  const whenOf = ({ from, to }: { from: number; to: number }): string => (to === from ? 'before the year was out' : to === from + 1 ? 'the next year' : `in ${to}`)

  /** “For a whole year nobody” with a year in front of it: the phrase ends in a comma. */
  const paused = (text: string): string => text.replace(/^(For (?:a|the) (?:[\w-]+ ){0,2}?(?:time|year|summer|season|winter|week|day)(?: running| in a row| in living memory)?|Before dawn(?: each day)?) (?!on |of |in |that |or |and |running|once )/, '$1, ')
  /** A sentence with its year in front, unless it says it. */
  const dated = (told: string, year: number): string => {
    if (year === margin) return paused(told).replace(/^That year,? /, '').replace(/^./, (first) => first.toUpperCase())
    const text = told.includes(String(year)) ? told : paused(told)
    if (text.includes(String(year))) return text
    const season = /^That (spring|summer|autumn|winter) /.exec(text)
    if (season) return `In the ${season[1]} of ${year} ${text.slice(season[0].length)}`
    if (/^(That year,?|This time|Now|Then) /.test(text)) return text.replace(/^(That year,?|This time|Now|Then) /, `In ${year} `)
    const day = /^(One|That|Late one|Early one) (morning|evening|night|day|afternoon|\w+day)( (?:morning|evening|night|afternoon))?,? /.exec(text)
    if (day) return `${day[1].replace('That', 'One')} ${day[2]}${day[3] ?? ''} in ${year} ${text.slice(day[0].length)}`
    const spot = spotted.exec(text)
    if (spot) return /^In (January|February|March|April|May|June|July|August|September|October|November|December)$/.test(spot[1]) ? `${spot[1]} ${year} ${text.slice(spot[0].length)}` : `${spot[1]} in ${year} ${text.slice(spot[0].length)}`
    const rest = lower(text)
    return `In ${year}${adverbial.test(rest) ? ',' : ''} ${rest}`
  }
  /** A sentence from a country's file, which often says neither when nor where: both are put in front of it if they are missing. */
  const placed = (text: string, event: Happening): string => {
    const place = name(event.places[0]), short = place.replace(/^the /, ''), stem = short.slice(0, Math.max(4, short.length - 2))
    if (event.year === margin) {
      const all = sentencesOf({ text: text }), first = dated(text, event.year)
      return text.includes(stem) || text.includes(String(event.year)) ? first : `In ${place}${adverbial.test(lower(all[0])) ? ',' : ''} ${lower(first.replace(spotted, '$1, '))}`
    }
    if (!text.includes(String(event.year))) {
      // How things stand there comes first, and the year with what happened.
      const all = sentencesOf({ text: text }), kind = background(all[0]), at = all.findIndex((sentence) => background(sentence) === null)
      if (kind === 'before' && event.type === 'thread' && !/^(For|Until|Once|In|Since) /.test(all[0])) return `By ${event.year} ${text.includes(stem) ? '' : `in ${place} `}${lower(text)}`
      if (kind !== null && at > 0) return [all[0].includes(stem) ? all[0] : `In ${place} ${lower(all[0])}`, ...all.slice(1, at), dated(all[at], event.year), ...all.slice(at + 1)].join(' ')
    }
    if (text.includes(stem)) return dated(text, event.year)
    if (text.includes(String(event.year))) return text.startsWith(`In ${event.year} `) ? `In ${place} in ${event.year} ${text.slice(8)}` : `In ${place} ${lower(text)}`
    const rest = lower(paused(text).replace(spotted, '$1, ').replace(/^That (year|spring|summer|autumn|winter),? /, '')), comma = adverbial.test(rest) ? ',' : ''
    return coin('placed', event, 0.6) ? `In ${place} in ${event.year}${comma} ${rest}` : `In ${event.year}, in ${place}, ${rest}`
  }

  /** What a civil war was over. The quarrels of an island that Beijing governs are no longer those of its file. */
  const divideOf = (arc: Arc): Words['local'][string]['divides'][string] | undefined => (heldIn(arc.places[0], arc.war.year) ? undefined : words.local[arc.places[0]]?.divides[arc.about ?? ''])
  /** Who won a war between two states and how, if anybody did. */
  const decidedIn = (event: Happening | null | undefined): Decided | null => { const found = event ? endingOf({ event: event }) : null; return found !== null && found.winner !== null ? found : null }
  const sidesOf = ({ winner, loser }: Decided): Gaps => ({ winner: name(winner), loser: name(loser), next: name(winner) })
  /** Whether a defeat broke an organisation of the side that lost, which the record then names. */
  const brokenIn = (end: Happening): boolean => (end.actors?.length ?? 0) > 0
  /** What the two country files say of such an end, each from its own side. Where an organisation was broken, no line says that those who lost still govern. */
  const endsOf = (end: Happening, { how, winner, loser }: Decided): string[] => {
    const won = words.local[winner]?.rivals[loser]?.ends ?? {}, lost = words.local[loser]?.rivals[winner]?.ends ?? {}, stays = !brokenIn(end)
    const parts = how === 'taken' ? [won.taken, lost.taken] : how === 'ousted' ? [won.ousts, lost.ousted] : [won.won, stays ? won.wonStays : [], lost.lost, stays ? lost.lostStays : []]
    return parts.flatMap((lines) => lines ?? [])
  }
  /** The end of the war after which another state governed a place. */
  const heldIn = (iso3: string | undefined, year: number): Happening | undefined => century.events.find((event) => event.type === 'interstate-end' && event.detail === 'taken' && event.year <= year && decidedIn(event)?.loser === iso3)
  /** Whose troops brought the government that a turn of a country is about, if nothing in the record has removed it since. */
  const installed = (event: Happening, occasion: 'installed gone' | 'installed still'): string | null => {
    const iso3 = event.places[0], last = century.events.findLast((other) => other.n < event.n && other.type === 'interstate-end' && other.detail === 'ousted' && decidedIn(other)?.loser === iso3)
    const gone = new Set<Happening['type']>(['power-changes', 'coup', 'uprising', 'takeover', 'interstate-end'])
    if (!last || event.year - last.year > 15 || century.events.some((other) => other.n > last.n && other.n < event.n && ((gone.has(other.type) && (other.type === 'interstate-end' ? decidedIn(other)?.loser === iso3 : other.places[0] === iso3)) || (other.type === 'conflict-end' && other.places[0] === iso3 && other.detail === 'rebel victory')))) return null
    return event.year > last.year ? cite({ text: plain(occasion, last, { ...sidesOf(decidedIn(last)!), then: String(last.year) }), event: last }) : null
  }

  // Causes, as a person would say them. Most are left to the note.
  const why = (event: Happening, about: Partial<Facts> = {}): string | null => {
    const effect = event.type === 'coup' ? 'coup' : event.type === 'war-start' || event.type === 'conflict-rise' ? 'war' : states.has(event.type) ? 'between' : event.type === 'shortage' ? (event.detail === 'harvest' ? 'harvest' : 'shortage') : event.type === 'slump' ? 'slump' : event.type === 'famine' ? 'famine' : 'other'
    // A war feeds a famine for as long as it lasts, and what the planet has warmed by stays.
    const lasting = effect === 'famine' || effect === 'harvest'
    for (const cause of event.because.map((n) => century.events[n]).filter((entry) => entry !== undefined && (lasting || event.year - entry.year <= 7)).sort((a, b) => weigh({ event: b, century: century }) - weigh({ event: a, century: century }))) {
      // A war that flared up again is as old as its first year.
      const arc = lasting ? plan.arcs.find((entry) => !entry.between && entry.places[0] === cause.places[0] && ['war-start', 'conflict-rise'].includes(cause.type) && entry.war.n <= cause.n && (entry.end === null || entry.end.n > cause.n)) : undefined
      const then: Gaps = { then: String((arc?.war ?? cause).year), good: goods[cause.about ?? ''] ?? 'goods', degrees: inWords(cause.size ?? 2) }, home = cause.places[0] === event.places[0]
      const brought = decidedIn(cause), fell = unfought({ event: cause, arcs: plan.arcs })
      const occasion = ((): Occasion | null => {
        if (brought) return effect === 'war' && brought.how === 'ousted' && brought.loser === event.places[0] && !fell ? 'why ousted war' : null
        const war = cause.type === 'war-start' || cause.type === 'conflict-rise' || states.has(cause.type)
        if (effect === 'between') return cause.type === 'clash' && cause.places.join() === event.places.join() ? 'why clash' : null
        if (effect === 'shortage') return null
        if (effect === 'slump') return cause.type === 'shortage' ? 'why shortage slump' : null
        if (effect === 'harvest') return cause.type === 'warming' ? 'why warming harvest' : null
        if (effect === 'famine') return war && home ? 'why war famine' : cause.type === 'shortage' ? 'why shortage famine' : cause.type === 'hazard' ? 'why hazard famine' : null
        if (cause.type === 'slump') return effect === 'war' ? 'why slump war' : effect === 'coup' ? 'why slump coup' : 'why slump other'
        if (cause.type === 'shortage') return effect === 'war' ? 'why shortage war' : 'why shortage other'
        if (cause.type === 'pandemic') return 'why plague'
        if (cause.type === 'coup' && effect === 'war' && home) return 'why coup war'
        if (war && !home && effect === 'war' && !states.has(cause.type)) return 'why war next door'
        if (cause.type === 'democracy-falls' && home && (effect === 'war' || event.type === 'uprising')) return 'why falls'
        if (cause.type === 'move' && home && actor(cause.actors?.[0])) return cause.detail === 'protest' && !words.actors[cause.actors?.[0] ?? '']?.state && effect === 'other' && event.type !== 'democracy-falls' ? 'why protest' : cause.detail === 'repress' && !words.actors[cause.actors?.[0] ?? '']?.outside && (effect === 'war' || event.type === 'uprising') ? 'why repress' : null
        return null
      })()
      // A war that began that same year, or before the first page, has gone on since no year that can be named.
      const nameless = cause.detail === 'known' || arc?.known === true || (arc?.war ?? cause).year >= event.year
      const at = century.ids.indexOf(event.places[0])
      const text = occasion && general(occasion, cause, { ...then, next: name(brought ? brought.winner : cause.places[0]), who: actor(cause.actors?.[0]) ?? '' }, { since: event.year - Number(then.then), share: at < 0 ? 0 : century.series.killed[row(cause.year) + at] / Math.max(1, century.series.pop[row(cause.year) + at]), far: effect === 'between' ? farApart(event.places) : !home && farApart([event.places[0] ?? '', cause.places[0] ?? '']), ...about }, (version) => !(nameless && version.includes('{then}') && occasion === 'why war famine') && !(cause.about === 'grain' && /factories/i.test(version)))
      if (text) return cite({ text: then.then === String(event.year) && (about.hungry ?? 0) < 2 ? text.replace(new RegExp(`^In ${event.year},? `), 'That year ') : text, event: cause })
    }
    return null
  }

  /** The reasons that the history has given, so that the next war of the same two gets another sentence. */
  const reasonsSaid = new Set<string>()
  /** Why two states fight, by the record, with the mark of the event that it rests on. */
  const grounds = (event: Happening): (Why & { plain: string }) | null => {
    const found = words.strife ? whyFight({ run: century, event: event, setup: words.strife, words: words, said: reasonsSaid }) : null
    return found && { ...found, plain: found.text, text: cite({ text: bare(found.text, event.year), event: found.of === undefined ? undefined : century.events[found.of] }) }
  }
  /** The same for a fight that goes back to an earlier one of the two: what that one had been about. */
  const rootOf = (event: Happening): ReturnType<typeof grounds> => { const found = grounds(event), first = found?.kind === 'again' && found.of !== undefined ? century.events[found.of] : undefined; return first === undefined ? found : rootOf(first) }
  /** The sentence of a reason, which has been said from now on. */
  const giving = (why: ReturnType<typeof grounds>): string | undefined => { if (why) reasonsSaid.add(why.plain); return why?.text }

  // The passage on the event that the line under the title names has more than the others: a scene, what lay behind it, what it led to and how long it lasted. All of it is in the record.
  const cited = (texts: (string | null | false)[]): Set<number> => new Set(texts.flatMap((text) => [...(text || '').matchAll(/\{(\d+)\}/g)].map((mark) => Number(mark[1]))))
  const heaviest = (events: Happening[]): Happening[] => events.filter((event) => event !== undefined && event.detail !== 'known' && event.year > century.from && clauseOf({ event: event, words: words }) !== null).sort((a, b) => weigh({ event: b, century: century }) - weigh({ event: a, century: century }))
  /** Whether another passage of the book is on a nuclear weapon, a war or a famine, which take more words than a turn at home. The chief one then has a second scene. */
  const crowded = items.some((item) => item !== chief && (item.grave?.cause === 'nuclear' || (item.role === 'war' && !item.arc!.known) || item.events[0]?.type === 'famine'))
  const scenes = (occasion: Occasion, event: Happening, gaps: Gaps, facts: Partial<Facts>, two = crowded): (string | null)[] => [general(occasion, event, gaps, facts), two ? general(occasion, event, gaps, facts) : null]
  /** A cause that the passage has not named, with the years that lay between. What is older than eight years explains nothing to a reader, and is left to the note. */
  const behind = (event: Happening, texts: (string | null | false)[]): string => {
    const known = cited(texts), fights = (event: Happening): string | null => (/^(conflict|war)-/.test(event.type) ? event.places[0] : null)
    // One war inside a country is one cause, however many turns of it the record holds.
    const heard = new Set([...known].flatMap((n) => fights(century.events[n]) ?? []))
    const cause = heaviest(event.because.map((n) => century.events[n])).find((entry) => !known.has(entry.n) && entry.year < event.year && event.year - entry.year <= 8 && !heard.has(fights(entry) ?? '')), years = cause === undefined ? 0 : event.year - cause.year
    return cause === undefined ? '' : cite({ text: general('led', cause, { long: years === 1 ? 'one year' : `${inWords(years)} years`, what: clauseOf({ event: cause, words: words })! }) ?? '', event: cause })
  }
  /** “The grain of Ukraine and the chips of Taiwan”: what ran short and whose exports had stopped, each with its mark. Of several countries one thing each. */
  const wares = (events: Happening[]): string => {
    const own = Map.groupBy(events, ({ places }) => places[0]), one = own.size === 1
    return list([...own].slice(0, 3).map(([iso3, things]) => { const said = one ? things.slice(0, 3) : things.slice(0, 1); return `the ${list(said.map(({ about }) => goods[about ?? '']))} of ${name(iso3)}${said.map(({ n }) => `{${n}}`).join('')}` }))
  }
  /** What it led to by the record, two things at most, each said by what it is: what ran short and whose it was, the two who fought again, fighting inside a country that the war had left weak. `own`: the events that are the same thing. */
  const cameOf = (own: Happening[], texts: (string | null | false)[]): string => {
    const known = cited(texts), last = Math.max(...own.map(({ year }) => year)), all = [...new Set(own.flatMap((event) => ledTo({ century: century, event: event })))].filter((event) => event.year <= until && event.year > last && !own.includes(event) && !known.has(event.n))
    const war = own.find(({ type }) => states.has(type) || type === 'nuclear-use'), pair = war?.places.toSorted().join(), at = (event: Happening): boolean => event.places.length === 0 || own.some(({ places }) => places.includes(event.places[0]))
    const missing = all.filter(({ type, detail, about, places }) => type === 'shortage' && detail !== 'harvest' && places.length > 0 && goods[about ?? ''] !== undefined), first = missing.filter(({ year }) => year === missing[0].year).filter((event, k, those) => those.findIndex(({ about, places }) => about === event.about && places[0] === event.places[0]) === k)
    // An economy that shrank somewhere else is no news of what this passage is about.
    const [other] = heaviest(all.filter((event) => event.type !== 'shortage' && (event.type !== 'slump' || at(event))))
    const say = (event: Happening, when: string): string => {
      if (event === first[0]) return general('came short', event, { when: when, what: wares(first) }) ?? ''
      const gaps: Gaps = { ...pairGaps(event.places), place: name(event.places[0]), when: when }, same = event.places.toSorted().join() === pair, inside = event.type === 'conflict-start' ? 'fighting' : event.type === 'war-start' ? 'a civil war' : null, home = war?.places.includes(event.places[0]) === true
      const text = same && event.type === 'clash' ? general('came shots', event, gaps, { far: farApart(event.places) }) : same && event.type === 'interstate-war' ? general('came again', event, gaps) : home && inside !== null ? general('came inside', event, { ...gaps, what: inside }) : home && event.type === 'slump' ? general('came slump', event, gaps) : null
      return cite({ text: text ?? `${capital(when)} ${clauseOf({ event: event, words: words })!}.`, event: event })
    }
    const told = [first[0], other].filter((event) => event !== undefined).sort((a, b) => a.n - b.n)
    return join(...told.map((event, k) => say(event, event.year === told[k - 1]?.year ? 'that same year' : event.year === last + 1 ? 'the next year' : `in ${event.year}`)))
  }
  /** How long a turn in the government of a country lasted: what undid it, or that nothing has. */
  const lasted = (event: Happening): string | null => {
    const ending = decidedIn(event), turn = ending?.how === 'ousted' ? 'ousted' : turns[event.type], iso3 = ending?.loser ?? event.places[0]
    if (turn === undefined) return null
    const undoing: Record<typeof turn, Happening['type'][]> = { coup: ['uprising', 'democracy-rises', 'takeover', 'coup'], uprising: ['coup', 'democracy-falls', 'takeover'], falls: ['uprising', 'democracy-rises', 'takeover', 'coup'], rises: ['democracy-falls', 'coup', 'takeover'], ousted: ['coup', 'uprising', 'democracy-rises', 'takeover'] }
    const after = century.events.find((other) => other.n > event.n && other.year <= until && (other.type === 'interstate-end' ? decidedIn(other)?.how === 'ousted' && decidedIn(other)?.loser === iso3 : other.places[0] === iso3 && (undoing[turn].includes(other.type) || (other.type === 'conflict-end' && other.detail === 'rebel victory'))))
    const gaps: Gaps = { last: String(until), place: name(iso3), ...(ending ? sidesOf(ending) : {}) }
    if (after) return after.year === event.year ? null : cite({ text: general(`over ${turn}`, after, { ...gaps, end: String(after.year), what: clauseOf({ event: after, words: words })! }, { since: after.year - event.year }) ?? '', event: after })
    if (century.stopped !== null || until - event.year < 5 || turn === 'uprising') return null
    const free = value({ series: 'libdem', iso3: iso3, year: until }), size = event.size ?? 0.35
    return (turn === 'coup' && free > 0.3) || (turn === 'falls' && free > size + 0.05) || (turn === 'rises' && free < size - 0.05) ? null : general(`still ${turn}`, event, gaps, { since: until - event.year })
  }
  /** The country that lost the largest part of its people in the year of a catastrophe, where neither a war nor a famine took them, and what the year cost the world. */
  const costOf = (grave: Grave): string => {
    const at = row(grave.event.year), { pop, killed, civil, interstate } = century.series, share = (k: number): number => killed[at + k] / Math.max(1, pop[at - count + k]), made = (year: number): number => total(year).gdp
    const worst = century.ids.map((_, k) => k).filter((k) => pop[at + k] > 2e6).sort((a, b) => share(b) - share(a))[0], drop = Math.round(100 * (1 - made(grave.event.year) / made(grave.event.year - 1)))
    const starving = century.events.some((event) => { if (event.type !== 'famine' || event.places[0] !== century.ids[worst]) return false; const { from, to } = hungerOf({ century: century, event: event }); return from <= grave.event.year && grave.event.year <= to })
    const where = grave.event.year > century.from && civil[at + worst] !== 2 && interstate[at + worst] !== 2 && !starving && killed[at + worst] >= 1e4 && killed[at + worst] <= grave.dead ? general('plague where', grave.event, { place: name(century.ids[worst]), dead: people(killed[at + worst]), one: partOf(share(worst)) }) : null
    return join(where, drop >= 1 && drop < 60 && general('plague cost', grave.event, { price: inWords(drop) }))
  }

  // Wars.
  const tollOf = (arc: Arc, open = false): string | null => { const dead = plan.toll(arc); return dead >= 1e4 ? plain(open ? 'toll so far' : 'toll', arc.end ?? arc.war, { dead: people(dead) }) : null }
  /** What a war between states changed, in one short sentence with its year. */
  const outcome = (end: Happening, how: Decided): string => cite({ text: how.how === 'taken' ? `From ${end.year} Beijing governed Taiwan.` : plain(how.how === 'ousted' ? 'line ousted' : 'line won', end, sidesOf(how)), event: end })
  /** The wars told so far, by who fought them and over what. The next one over the same thing begins again. */
  const fought = new Set<string>(), quarrelOf = (arc: Arc): string => (arc.between ? [...arc.places].sort().join() : `${arc.places[0]} ${arc.about ?? ''}`)
  /** A country that touches one of those at war and has no part in it, and that has no war of its own: what happens next door is seen from there. */
  const neighbour = ({ places, from, to = from }: { places: string[]; from: number; to?: number }): string | null => {
    const quiet = (iso3: string): boolean => { const at = century.ids.indexOf(iso3); return Array.from({ length: Math.min(to, until) - from + 1 }, (_, k) => row(from + k) + at).every((k) => century.series.interstate[k] !== 2 && century.series.civil[k] === 0) }
    const near = [...new Set(places.flatMap((iso3) => words.borders[iso3] ?? []))].filter((iso3) => century.ids.includes(iso3) && !places.includes(iso3) && iso3 !== plan.voice?.home && !heldIn(iso3, from) && quiet(iso3)).sort((a, b) => century.series.pop[row(from) + century.ids.indexOf(b)] - century.series.pop[row(from) + century.ids.indexOf(a)]).slice(0, 4)
    return near[Math.floor(voice.uniform('neighbour', places.join(), from) * near.length)] ?? null
  }
  /** What a country next door had of a war in which a million people died. */
  const seen = (arc: Arc): string | null => {
    const next = plan.toll(arc) < greatFrom ? null : neighbour({ places: [...arc.places, ...arc.allies.flatMap((side) => side.places)], from: arc.war.year, to: arc.end?.year ?? arc.cool?.year ?? until })
    return next && general('war seen', arc.war, { c: name(next) }, { far: farApart(arc.places) }, (version) => (arc.end?.year ?? until) - arc.war.year >= 2 || !/second year|for years/.test(version))
  }
  /** From so many years on a war ends in a paragraph of its own, which first says how long it was: a reader who has been told of its first weeks does not leap over forty years in the next sentence. */
  const lengthy = 8
  const drawn = (arc: Arc): number => (arc.end?.year ?? arc.cool?.year ?? until) - arc.war.year
  const length = (arc: Arc): string | null => (arc.end === null || drawn(arc) < lengthy ? null : general('war long', arc.end, { war: arc.between ? `the war between ${name(arc.places[0])} and ${name(arc.places[1])}` : `the war in ${name(arc.places[0])}`, years: inWords(drawn(arc)) }, { lasted: drawn(arc) }))
  /** The beginning and the end of a war, in one paragraph or in two. */
  const parted = (arc: Arc, opens: string, last: string): string[] => (drawn(arc) < lengthy || last === '' ? [join(opens, last)] : [opens, /\{\d+\}/.test(last) ? last : cite({ text: last, event: arc.war })])
  const civil = (arc: Arc, long = false): string[] => {
    const event = arc.war, place = name(arc.places[0]), divide = divideOf(arc), end = arc.end, over = divide?.over
    const text = divide ? choose({ versions: divide.war, salt: `war ${arc.about}`, key: event, facts: { opening: true } }) : null, once = text?.includes(String(event.year)) ?? false
    const lead = (fought.has(quarrelOf(arc)) ? general('lead war again', event, { place: place }) : over ? general('lead war', event, { place: place, over: over }, {}, (version) => version.includes('{year}') !== once) : null) ?? plain('lead war bare', event, { place: place })
    const when = end ? whenOf({ from: event.year, to: end.year }) : '', how = (end?.detail ?? 'low activity') as How
    const own = !end || !divide ? null : how === 'agreement' ? divide.peace : how === 'low activity' ? divide.fades : null
    const closes = ((): string | null => {
      if (!end) return arc.cool && arc.cool.year < until - 3 ? cite({ text: general('cooled', arc.cool, { cool: String(arc.cool.year) }) ?? '', event: arc.cool }) : century.stopped === null ? general('goes on', event, { last: String(until) }) : null
      const signed = own && choose({ versions: [own], salt: `end ${arc.about}`, key: end })
      return signed ? join(cite({ text: general('ended', end, { when: when }) ?? `It ended ${when}.`, event: end }), signed) : cite({ text: general(`how ${how}`, end, { when: when }) ?? general('ended', end, { when: when }) ?? '', event: end })
    })()
    const reason = why(event)
    const brought = reason !== null && event.because.some((n) => century.events[n]?.type === 'interstate-end') ? null : installed(event, 'installed still')
    const opens = join(cite({ text: lead, event: event }), brought, reason, text ?? (reason === null && brought === null && !over ? general('why silent', event) : null)), last = join(length(arc), closes, tollOf(arc, !end && !arc.cool))
    return long ? [join(opens, behind(event, [opens])), join(...scenes('scene war', event, { place: place }, {}, items.some((item) => item !== chief && item.grave?.cause === 'nuclear')), seen(arc)), join(last, cameOf(end ? [event, end] : [event], [opens, last]))] : parted(arc, join(opens, seen(arc)), last)
  }
  const armed = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA', 'IND', 'PAK', 'ISR', 'PRK'])
  /** What the files of two countries say of a war between them, under the same name whichever comes first. */
  const warOf = (places: string[]): string => `war ${[...places].sort().join()}`, quarrels = (places: string[]): { war: string; peace: string }[] => quarrelsOf({ words: words, places: places })
  /** How a war between two states began, what it was about, and who came in. `brief`: the reader has heard what the two quarrel about. */
  const begins = (arc: Arc, brief = false): string => {
    const event = arc.war, gaps = pairGaps(arc.places), far = farApart(arc.places)
    const text = brief ? null : choose({ versions: quarrels(arc.places).map((entry) => entry.war), salt: warOf(arc.places), key: event }), once = text?.includes(String(event.year)) ?? false
    // The shots that came before it are told before it, in one sentence with it.
    const clash = event.because.map((n) => century.events[n]).find((cause) => cause?.type === 'clash' && event.year - cause.year <= 7 && cause.places.join() === event.places.join())
    const opens = margin !== event.year || clash === undefined || fought.has(quarrelOf(arc)) ? null : clash.year === event.year ? general('lead between shots', event, gaps) : general('lead between clash', event, { ...gaps, then: String(clash.year) }, { since: event.year - clash.year })
    const lead = opens ?? (fought.has(quarrelOf(arc)) ? general('lead between again', event, gaps) : general('lead between', event, gaps, { far: far }, (version) => version.includes('{year}') !== once)) ?? (event.year === margin ? `${gaps.a} and ${gaps.b} went to war.` : `In ${event.year} ${gaps.a} and ${gaps.b} went to war.`)
    const defended = [...new Set(arc.allies.map((ally) => `${ally.war.about ?? ''}|${ally.places[1]}`))].map((side) => arc.allies.filter((ally) => `${ally.war.about ?? ''}|${ally.places[1]}` === side))
    const joins = defended.map((allies) => {
      const [first] = allies, text = general(first.war.about === 'TWN' ? 'ally joins Taiwan' : 'ally joins', first.war, { a: list(allies.map((ally) => name(ally.places[0]))), b: name(first.places[1]), c: name(first.war.about) })
      return text && cite({ text: text, event: first.war })
    })
    // Only for a war that nobody could leave out, between two countries whose files hold no quarrel.
    const reason = opens ? null : why(event)
    // Where the files hold no quarrel, the record says why the two fight, and an old fight of theirs what it had been about.
    const own = text !== null || brief ? null : grounds(event), root = own?.kind === 'again' ? rootOf(event) : null
    const ground = join(own?.kind === 'again' && (opens || reason) ? null : giving(own), root?.kind === 'again' ? null : giving(root))
    return join(cite({ text: cite({ text: lead, event: opens ? clash : undefined }), event: event }), reason, text ?? (ground || (reason === null && !brief ? general('why nobody knows', event) : null)), ...joins)
  }
  /** The governments that fell on the side of the allies, the first two in a sentence each. */
  const alsoFell = (arc: Arc): string => {
    const lost = arc.allies.flatMap((ally) => { const own = decidedIn(ally.end); return own?.how === 'ousted' ? [{ end: ally.end!, own: own }] : [] }), few = lost.length > 2 ? 1 : 2
    const each = lost.slice(0, few).map((ally) => cite({ text: general('ally ousted', ally.end, { ...sidesOf(ally.own), when: `in ${ally.end.year}`, end: String(ally.end.year) }) ?? plain('line brought down', ally.end, sidesOf(ally.own)), event: ally.end }))
    return join(...each, lost.length > few && `The governments of ${list(lost.slice(few).map(({ own, end }) => `${name(own.loser)}{${end.n}}`))} fell in the same war.`)
  }
  const between = (arc: Arc, long = false): string[] => {
    const event = arc.war, end = arc.end, decided = decidedIn(end), when = end ? whenOf({ from: event.year, to: end.year }) : ''
    const closes = ((): string | null => {
      if (!end) return century.stopped === null ? general('goes on', event, { last: String(until) }) : null
      if (decided) {
        const written = choose({ versions: [...endsOf(end, decided), ...(decided.how === 'taken' ? (words.local[decided.loser]?.held?.plainly ?? []) : [])], salt: `ends ${decided.how} ${arc.places.join()}`, key: end, facts: { island: false } })
        const text = written ?? general(decided.how === 'ousted' ? 'ousted' : 'won', end, { ...sidesOf(decided), when: when }, { broken: brokenIn(end) })
        return text === null ? outcome(end, decided) : cite({ text: text, event: end })
      }
      // The peace that the same file has for the beginning told above.
      const mine = quarrels(arc.places).find((entry) => used.has(`${warOf(arc.places)}|${entry.war}`)), signed = mine && choose({ versions: [mine.peace], salt: `peace ${arc.places.join()}`, key: end })
      return signed ? join(cite({ text: general('ended', end, { when: when }) ?? `It ended ${when}.`, event: end }), signed) : cite({ text: general('truce', end, { when: when }) ?? '', event: end })
    })()
    const opens = begins(arc), next = seen(arc), last = join(length(arc), closes, alsoFell(arc), tollOf(arc, !end)), all = [arc, ...arc.allies].flatMap((side) => (side.end ? [side.war, side.end] : [side.war]))
    return long ? [join(opens, behind(event, [opens])), join(...scenes('scene between', event, pairGaps(arc.places), { far: farApart(arc.places) }), next), join(last, decided?.how === 'taken' && islandAfter(end!), end && lasted(end), cameOf(all, [opens, last]))] : parted(arc, join(opens, next), last)
  }
  /** What became of Taiwan under Beijing, some years on, and that it was so to the end. */
  const islandAfter = (end: Happening): string => {
    const held = words.local[decidedIn(end)!.loser]?.held, year = Math.min(until, end.year + 9), gaps = { year: String(year), years: inWords(year - end.year), age: inWords(18 + year - end.year), end: String(end.year), last: String(until) }
    return held === undefined || year - end.year < 4 ? '' : join(choose({ versions: held.after, salt: 'held after', key: { key: end.key, year: year }, gaps: gaps }), century.stopped === null && choose({ versions: held.last, salt: 'held last', key: end, gaps: gaps }))
  }

  // Catastrophes.
  const oneOf = (grave: Grave): string => partOf(grave.dead / total(grave.event.year - 1).pop)
  /** A part of a people, in words. */
  const partOf = (share: number): string => {
    return share >= 0.9 ? 'more than nine people in every ten' : share >= 0.75 ? 'three people in every four' : share >= 0.65 ? 'two people in every three' : share >= 0.52 ? 'more than half of everyone alive' : share >= 0.45 ? 'nearly half of everyone alive' : share >= 0.36 ? 'two people in every five' : `one person in ${inWords(Math.round(1 / Math.max(0.0101, share)))}`
  }
  /** The two countries that lost the most people that year. */
  const worstOf = (grave: Grave): string => list(century.ids.map((iso3, i) => ({ iso3: iso3, dead: century.series.killed[row(grave.event.year) + i] })).sort((a, b) => b.dead - a.dead).slice(0, 2).map(({ iso3 }) => name(iso3)))
  /** The epidemics of the years before one, or after it, in one sentence, each with its own dead. */
  const nearby = (near: Happening[], before = false): string => {
    if (near.length === 0) return ''
    const [first] = near, dead = (event: Happening): string => people(lossOf({ century: century, event: event }))
    if (near.length === 1) return cite({ text: (first.about === 'engineered' ? null : general(before ? 'plague before' : 'plague near', first, { then: String(first.year), dead: dead(first) })) ?? `${before ? 'One before it' : 'Another epidemic'}, in ${first.year}, ${first.about === 'engineered' ? 'was made by people and ' : ''}killed about ${dead(first)} people.`, event: first })
    return general('plagues near', first, { spans: list(near.map((event) => `in ${event.year}, ${event.about === 'engineered' ? 'made by people, ' : ''}with about ${dead(event)} dead{${event.n}}`)) }) ?? ''
  }
  /** What two states with nuclear weapons had quarrelled about when nothing had yet been called a war. */
  const quarrel = (event: Happening): string | null => {
    const text = choose({ versions: quarrels(event.places).map((entry) => entry.war), salt: warOf(event.places), key: event })
    const lead = general('lead between', event, pairGaps(event.places), { far: farApart(event.places) }, (version) => version.includes('{year}') !== (text?.includes(String(event.year)) ?? false)) ?? `${event.year === margin ? '' : `In ${event.year} `}${name(event.places[0])} and ${name(event.places[1])} went to war.`
    return join(cite({ text: lead, event: event }), text ?? giving(rootOf(event)) ?? general('why nobody knows', event))
  }
  /** How long a war went on in which a nuclear weapon was used on one of several sides. */
  const goesOn = (arc: Arc, event: Happening): string => { const end = arc.end!.year; return end === event.year ? 'The war ended that year.' : (['The war went on until {end}.', 'It was fought to its end all the same, in {end}.', 'The others fought on until {end}.', 'That did not end it. The end came in {end}.'].map((text) => text.replace('{end}', String(end))).filter(fresh)[0] ?? '') }
  /**
   * How a few nuclear weapons were used, whole and from the files of the two countries. The number of the future says which of the accounts that fit so many dead, so that the
   * next number has another. A book never has one twice, and a pair for which none is left is told from the general sentences.
   */
  const accountOf = ({ event, dead, from, tense = false }: { event: Happening; dead: number; from: Bomb['from']; /** Out of a crisis between the two. */ tense?: boolean }): string[] | null => {
    const [a, b] = event.places, all = [...(words.local[a]?.rivals[b]?.bombs ?? []), ...(words.local[b]?.rivals[a]?.bombs ?? [])].filter((bomb) => bomb.from === from && !(tense && bomb.calm) && bomb.sizes.includes(sizeOf({ dead: dead })) && !used.has(`bomb|${bomb.text[0]}`)), start = numberOf(`${century.seed} ${event.places.join()}`) + telling.turn
    const mine = all.map((_, k) => all[(start + k) % all.length]).find((bomb) => !had(bomb.text[0]))
    if (mine === undefined) return null
    used.add(`bomb|${mine.text[0]}`)
    taken.add(nameOf(mine.text[0]))
    return mine.text.map((text) => fill({ text: bare(text, event.year), gaps: { year: String(event.year), dead: people(dead) } }))
  }
  const grave = (item: Item, now: Grave): string[] => {
    const event = now.event, arc = item.arc, earlier = nearby((item.near ?? []).filter((other) => other.year < event.year), true), near = nearby((item.near ?? []).filter((other) => other.year >= event.year)), sided = (arc?.allies.length ?? 0) > 0
    // Of two states at war, the one that had such weapons used them.
    const owner = event.places.length === 2 ? event.places.filter((iso3) => armed.has(iso3)) : [], alone = owner.length === 1 && !sided
    const gaps = { ...(alone ? { a: name(owner[0]), b: name(event.places.find((iso3) => iso3 !== owner[0])) } : pairGaps(event.places)), dead: people(now.dead), one: oneOf(now), worst: worstOf(now) }
    const part = (occasion: Occasion, fits?: (text: string) => boolean): string | null => general(occasion, event, gaps, { dead: now.dead, armed: sided ? 2 : owner.length, gone: now.dead / total(event.year - 1).pop }, fits)
    const follows = items[items.indexOf(item) + 1]?.role === 'office' && items[items.indexOf(item) + 1].year < event.year + 10
    // What was so ten years later is not said in front of what the office saw that same year.
    const later = (occasion: Occasion): string | null => (event.year + 11 < until && !follows ? part(occasion, (version) => (near === '' && earlier === '') || version.startsWith('Ten years')) : null)
    const paragraphs = ((): (string | null)[] => {
      const others = [...(item.bombs ?? [])].sort((a, b) => a.event.n - b.event.n), earlierOnes = others.filter((bomb) => bomb.event.n < event.n), laterOnes = others.filter((bomb) => bomb.event.n > event.n)
      /** The other nuclear weapons of the same war: who, when and how many died. */
      const again = (bombs: Grave[]): string => join(...bombs.map((bomb) => cite({ text: plain(bomb.event.n < event.n ? 'nuclear few before' : 'nuclear few again', bomb.event, { ...pairGaps(bomb.event.places), dead: people(bomb.dead), then: String(bomb.event.year) }), event: bomb.event })))
      const war = now.cause !== 'nuclear' ? null : arc && arc.war.detail !== 'alarm' ? join(begins(arc), earlierOnes.length > 0 ? again(earlierOnes) : event.year - arc.war.year >= 2 && `It had gone on for ${inWords(event.year - arc.war.year)} years when a nuclear weapon was used in it.`) : quarrel(event)
      // The war in which an ally was struck went on, and somebody may have won it.
      const how = decidedIn(arc?.end), fell = arc && now.tier !== 'end' ? alsoFell(arc) : '', after = now.tier === 'end' ? '' : again(laterOnes), won = now.tier === 'end' || (!how && fell === '' && after === '') ? null : !how ? join(after, fell) : join(after, how.how === 'taken' ? cite({ text: `The war went on until ${arc!.end!.year}, and from then on Beijing governed Taiwan.`, event: arc!.end! }) : join(goesOn(arc!, event), outcome(arc!.end!, how)), fell)
      if (now.tier === 'end') { const kind = now.cause === 'nuclear' ? 'end war' : now.cause === 'escape' ? 'end machines' : 'end plague'; return [war, earlier, join(part(kind), near), part(`${kind} months`), item === chief && part(`${kind} months`), part('end last')].map((text) => text || null) }
      if (now.cause === 'nuclear') {
        // In the order of time: what was feared, the weapon, what it hit, how the war stopped, and what a country did that had no part in it.
        const over = arc === undefined || arc.struck === event, next = neighbour({ places: arc ? [...arc.places, ...arc.allies.flatMap((side) => side.places)] : event.places, from: event.year })
        const before = coin('fear', event, 0.5), fear = before ? part(alone ? 'nuclear fear alone' : 'nuclear fear') : null, reason = before ? null : part(alone ? 'nuclear why alone' : 'nuclear why'), answer = next && general('nuclear answers', event, { c: name(next) }, { was: value({ series: 'libdem', iso3: next, year: event.year }) })
        if (now.tier === 'few') {
          const quiet = arc?.war.detail === 'alarm', brought: string | undefined = arc?.war.reason?.kind, told = accountOf({ event: event, dead: now.dead, from: quiet ? 'peace' : 'war', tense: brought === 'crisis' })
          if (told) return [quiet ? null : war, ...told.map((text, k) => (k === 0 ? cite({ text: quiet ? cite({ text: text, event: arc?.war }) : text, event: event }) : text)), won]
          return [war, join(fear, part(alone ? 'nuclear few alone' : 'nuclear few')), join(reason, won, over && !won ? part('nuclear stops') : null, answer ?? part('nuclear few after'))]
        }
        return [war, join(fear, part(alone ? 'nuclear begins alone' : 'nuclear begins'), reason, part('nuclear winter'), part('nuclear toll')), join(won, won && (arc?.end?.year ?? event.year) > event.year ? null : later('nuclear later'))]
      }
      if (now.cause === 'escape') return [join(part('escape begins'), part('escape months'), part('escape toll')), later('escape later')]
      const first = now.cause === 'made' ? part('made begins') : now.cause === 'hunger' ? opened({ event: event, most: 60 }) : part('plague begins')
      const made = now.cause === 'made' ? part('made question') : null
      if (now.cause === 'hunger') return [join(first, part('hunger months'), now.tier === 'ten' ? part('plague toll') : part('toll hundred'))]
      if (now.tier === 'ten') { const long = item === chief, after = made === null && near === '' && earlier === '' && (long || coin('later', event, 0.5)) ? later('plague later') : null; return [earlier, join(first, after && !long ? null : part('plague months'), part('plague toll')), join(made, near, after)] }
      if (now.tier === 'hundred') return [earlier, join(first, part('months hundred'), part('toll hundred')), join(made, later('later hundred'), near)]
      return [earlier, join(first, part('months hundred')), join(part('months billion'), part('toll billion')), join(made, later('later billion'), near)]
    })()
    if (item === chief && now.tier !== 'end') paragraphs.push(join(costOf(now), cameOf([event, ...(arc?.end ? [arc.end] : [])], paragraphs)))
    return paragraphs.filter((text): text is string => Boolean(text)).map((text) => (/\{\d+\}/.test(text) ? text : cite({ text: text, event: event })))
  }

  /** A text of the world files as a sentence that begins with its year, cut to so many words. */
  const opened = ({ event, most }: { event: Happening; most: number }): string => {
    const told = toldOf({ words: words, event: event })
    if (!told) return ''
    const own = plan.voice && (event.type === 'technology' || event.type === 'scheduled') ? dealt({ told: toldOf({ words: words, event: event, plain: true })!, event: event, office: seats.findIndex(({ iso3 }) => iso3 === plan.voice!.home) }) : null
    const headline = own ? (own[0] ?? told.headline) : (told.others || told.again ? choose({ versions: fitting({ told: told, event: event }), salt: `world ${event.about}`, key: event }) : null) ?? told.headline
    const then = century.events.find((other) => other.type === event.type && other.about === event.about)?.year ?? event.year
    const text = [fill({ text: headline, gaps: { year: String(event.year), then: String(then), years: inWords(event.year - then), place: name(event.places[0] ?? '') } }), told.aside].filter(Boolean).map((part) => (/[.!?][”’"]?$/.test(part) ? part : `${part}.`)).join(' ')
    const all = sentencesOf({ text: text }), whole = capital(all.filter((_, k) => k === 0 || all.slice(0, k + 1).join(' ').split(' ').length <= most).join(' '))
    // What had already come about by then is dated so.
    return background(sentencesOf({ text: whole })[0]) === 'before' && !whole.includes(String(event.year)) ? `By ${event.year} ${lower(whole)}` : dated(whole, event.year)
  }
  /** How free a country is after a turn, and how free it had been. */
  const freedom = (event: Happening): Partial<Facts> => ({ ...(/^(democracy|uprising)/.test(event.type) && event.size !== undefined ? { free: event.size } : {}), was: value({ series: 'libdem', iso3: event.places[0], year: Math.max(century.from, event.year - 1) }) })
  const turns: Partial<Record<Happening['type'], 'coup' | 'uprising' | 'falls' | 'rises'>> = { coup: 'coup', uprising: 'uprising', 'democracy-falls': 'falls', 'democracy-rises': 'rises' }
  /** The same where the file of the country has no words of its own left. */
  const turned = (event: Happening): string => { const facts = freedom(event); return cite({ text: plain(`line ${turns[event.type]!}`, event, { place: name(event.places[0]) }, facts), event: event }) }
  const country = (event: Happening): string => {
    const turn = turns[event.type]!, local = words.local[event.places[0]], facts = freedom(event)
    const own = heldIn(event.places[0], event.year) ? null : choose({ versions: local?.[turn] ?? [], salt: `${turn} ${event.places[0]}`, key: event, facts: facts })
    return join(own ? cite({ text: placed(own, event), event: event }) : turned(event), installed(event, turn === 'coup' || turn === 'uprising' ? 'installed gone' : 'installed still') ?? why(event))
  }
  /** A government that another state brought down where nothing had been called a war. */
  const broughtDown = (event: Happening): string => {
    const ending = decidedIn(event)
    if (ending === null) return ''
    const own = choose({ versions: endsOf(event, ending), salt: `ends ousted ${event.places.join()}`, key: event })
    const cause = event.because.map((n) => century.events[n]).find((other) => other?.type === 'clash' || other?.type === 'interstate-end'), of = cause && { then: String(cause.year) }
    const shots = cause === undefined || cause.year === event.year ? null : cite({ text: general(cause.type === 'clash' ? 'why fell shots' : 'why fell truce', event, of) ?? '', event: cause }), ground = rootOf(cause ?? event)
    return join(cite({ text: own ?? plain('line brought down', event, sidesOf(ending)), event: event }), shots, ground?.kind === 'again' ? null : giving(ground), shots === null && ground === null && general('why silent', event))
  }
  /** What a sentence about a famine can claim. */
  const hungry = (event: Happening): Partial<Facts> => {
    const { from, to, dead } = hungerOf({ century: century, event: event }), at = century.ids.indexOf(event.places[0]), years = Array.from({ length: to - from + 1 }, (_, k) => row(from + k) + at), { gdp, pop, civil, interstate } = century.series
    return { hungry: years.length, income: gdp[years[0]], fighting: Math.max(...years.map((k) => civil[k])), attacked: years.some((k) => interstate[k] === 2), dead: dead, share: dead / pop[row(from - 1) + at], ...freedom(event) }
  }
  /** The title that goes with the account of a famine, by the number of its event. */
  const accountTitles = new Map<number, string>()
  /** A famine: the place, the dead and the years first, then what brought it and what it was like there. */
  const famine = (event: Happening): string => {
    const { from, to, dead, over } = hungerOf({ century: century, event: event }), facts = hungry(event)
    const gaps = { place: name(event.places[0]), dead: people(dead), end: String(to), last: String(until), years: inWords(to - from + 1), by: !over ? `by the end of ${until}` : to === from ? 'before the year was out' : `by the end of ${to}` }
    // The file of the country has its rivers, its roads and its markets, and a title for each account. Where it has none left, a plain sentence gives the place, the dead and the years.
    const { famine: accounts = [], hunger = [] } = words.local[event.places[0]] ?? {}, told = choose({ versions: accounts.map(({ text }) => text), salt: `account ${event.places[0]}`, key: event, gaps: gaps, facts: facts, fits: (text) => (facts.income ?? 0) < 6000 || !rustic.test(text) }), account = accounts.find(({ text }) => told === fill({ text: text, gaps: gaps }))
    if (account) accountTitles.set(event.n, account.title)
    const lead = cite({ text: told === null ? plain(!over ? 'famine open' : to === from ? 'famine year' : 'famine', event, gaps, facts) : join(told, !over && plain('famine unended', event)), event: event })
    // What it was like there comes from the file of that country and from nowhere else. Where it has nothing left, the fact stands alone. A long account needs no second scene, but in the passage of the title.
    const body = join(lead, installed(event, 'installed still'), why(event, facts)), own = event === chief?.events[0] || body.split(' ').length < 62 ? choose({ versions: hunger, salt: `hunger ${event.places[0]}`, key: event, facts: facts }) : null
    return join(body, own)
  }
  const next = (event: Happening): string | null => { const seenFrom = neighbour({ places: event.places, from: event.year }); return seenFrom && general('seized seen', event, { c: name(seenFrom) }) }
  /** What became of a country that a few had taken with machines: the turn that ended it, or that nobody had ended it. */
  const undone = (event: Happening): string | null => {
    const iso3 = event.places[0], kinds = { uprising: 'seized uprising', 'democracy-rises': 'seized rises', coup: 'seized coup', 'interstate-end': 'seized ousted' } as const
    const after = century.events.find((other) => other.n > event.n && other.year <= until && (other.type === 'interstate-end' ? other.detail === 'ousted' && decidedIn(other)?.loser === iso3 : other.type in kinds && other.places[0] === iso3))
    if (after) return cite({ text: general(kinds[after.type as keyof typeof kinds], after, { end: String(after.year), winner: name(decidedIn(after)?.winner) }) ?? '', event: after })
    return century.stopped === null && until - event.year >= 5 ? general('seized still', event, { last: String(until) }, { since: until - event.year }) : null
  }
  /** `long`: a passage in several paragraphs, which says at its end how it ended. */
  const happened = (item: Item, long = false): string | null => {
    const event = item.events[0], key = event, place = name(event.places[0])
    switch (event.type) {
      case 'coup': case 'uprising': case 'democracy-falls': case 'democracy-rises': return country(event)
      case 'interstate-end': return broughtDown(event)
      // The treaty that the country of the office had waited for.
      case 'thread': { const text = words.local[event.places[0]]?.threads[event.about ?? '']; return text ? cite({ text: placed(fill({ text: text, gaps: { year: String(event.year) } }), event), event: event }) : null }
      case 'technology': case 'scheduled': { const text = opened({ event: event, most: 60 }); return text && holds({ text: text, facts: worldOf(event.year) }) ? cite({ text: text, event: event }) : null }
      case 'slump': return join(cite({ text: general('world slump', key) ?? plain('line slump', key), event: event }), why(event))
      case 'shortage': {
        const size = event.size ?? 1, price = size >= 2 ? `to ${size.toFixed(1)} times what it had been` : `by ${Math.round((size - 1) * 100)} per cent`
        const text = event.detail === 'harvest' ? general('harvest', key, { place: place, price: price }, {}, (version) => event.places.length > 0 || !version.includes('{place}')) : general('line shortage', key, { good: goods[event.about ?? ''] ?? 'goods', place: place, price: price })
        return text && join(cite({ text: text, event: event }), why(event))
      }
      case 'famine': return famine(event)
      case 'pandemic': { const near = item.near ?? []; return join(nearby(near.filter((other) => other.year < event.year), true), cite({ text: plain('line epidemic', key, { dead: people(lossOf({ century: century, event: event })) }), event: event }), nearby(near.filter((other) => other.year >= event.year))) }
      case 'hazard': { const dead = lossOf({ century: century, event: event }); return cite({ text: join(opened({ event: event, most: 60 }), dead >= 1000 && general('hazard toll', key, { dead: people(dead) })), event: event }) }
      case 'takeover': { const text = general('takeover', key, { place: place }, freedom(event)); return text && join(cite({ text: text, event: event }), !long && !coin('seized', event, 0.5) && next(event), !long && undone(event)) }
      case 'warming': { const text = general(event.size === 2 ? 'warming 2' : event.size === 3 ? 'warming 3' : 'warming 4', key); return text && cite({ text: text, event: event }) }
      case 'ai': { const text = general(event.about === 'robots' ? 'robots' : 'desks', key); return text && cite({ text: text, event: event }) }
      default: return null
    }
  }

  /** The passage on the event that the line under the title names, where it is no war and no catastrophe. */
  const longer = (item: Item): (string | null)[] => {
    const event = item.events[0], opens = happened(item, true), ending = decidedIn(event), turn = turns[event.type], gaps = { ...pairGaps(event.places), ...(ending ? sidesOf(ending) : {}), place: name(event.places[0]) }
    if (!opens) return [opens]
    const scene = ending?.how === 'ousted' ? 'scene ousted' : ending?.how === 'taken' ? null : turn ? (`scene ${turn}` as const) : event.type === 'famine' ? 'scene famine' : event.type === 'takeover' ? 'scene takeover' : event.type === 'thread' ? 'scene treaty' : null
    const middle = event.type === 'pandemic' ? join(general('plague months', event), costOf({ event: event, dead: item.dead, cause: 'plague', tier: 'few' })) : join(...(scene ? scenes(scene, event, gaps, freedom(event), crowded || scene === 'scene rises' || scene === 'scene takeover') : []), event.type === 'takeover' && next(event))
    const lead = join(opens, behind(event, [opens])), end = join(ending?.how === 'taken' && islandAfter(event), event.type === 'takeover' && undone(event), lasted(event))
    return [lead, middle, join(end, cameOf([event], [lead, end]))]
  }

  /** A war at home that has no passage: how it began and over what, in the year it began, or the end of the one that was being fought in 2025. Its dead stand in the list. */
  const closed = (arc: Arc, event: Happening): string => { const how = decidedIn(event); return join(cite({ text: plain(arc.between ? 'known war' : 'known civil', event, { ...pairGaps(arc.places), place: name(arc.places[0]) }), event: event }), how && how.how !== 'taken' && plain(how.how === 'ousted' ? 'line ousted' : 'line won', event, sidesOf(how))) }
  /** How such a war ended, where the office does not tell of the peace. */
  const overBy = (arc: Arc): string | null => {
    const end = arc.end
    if (!end || items.some((other) => other.role === 'office' && other.said?.moment === 'peace' && other.year >= end.year && other.year <= end.year + 10)) return null
    const how = decidedIn(end), when = whenOf({ from: arc.war.year, to: end.year })
    if (how?.how === 'taken') return outcome(end, how)
    return cite({ text: arc.between ? (how ? plain(how.how === 'ousted' ? 'ousted' : 'won', end, { ...sidesOf(how), when: when }, { broken: brokenIn(end) }) : plain('truce', end, { when: when })) : plain(`how ${(end.detail ?? 'low activity') as How}`, end, { when: when }), event: end })
  }
  const line = (item: Item): string | null => {
    const event = item.events[0], arc = item.arc
    if (!arc) return null
    if (arc.known) return closed(arc, event)
    if (arc.between) return join(begins(arc, fought.has(quarrelOf(arc))), overBy(arc))
    const over = divideOf(arc)?.over, gaps = { place: name(arc.places[0]), ...(over ? { over: over } : {}) }
    return join(cite({ text: (fought.has(quarrelOf(arc)) ? general('lead war again', event, gaps) : over ? general('lead war', event, gaps, {}, (version) => version.includes('{year}')) : null) ?? plain('lead war bare', event, gaps), event: event }), why(event), overBy(arc))
  }

  /** The same for one that has been going on since an earlier chapter, in front of what the office says of it. */
  const since = (arc: Arc | null, year: number): string => {
    if (!arc) return plain('since known', { key: `since:${plan.voice!.home}`, year: year }, { place: name(plan.voice!.home) })
    const event = arc.war, gaps = { ...pairGaps(arc.places), place: name(arc.places[0]) }, over = divideOf(arc)?.over, before = fought.has(quarrelOf(arc))
    fought.add(quarrelOf(arc))
    if (arc.known) return cite({ text: plain(arc.between ? 'since known between' : 'since known', event, gaps), event: event })
    if (arc.between) return join(cite({ text: plain('since between', event, gaps), event: event }), why(event), before ? null : (choose({ versions: quarrels(arc.places).map((entry) => entry.war), salt: warOf(arc.places), key: event }) ?? giving(rootOf(event))))
    return join(cite({ text: (!before && over ? general('since war', event, { ...gaps, over: over }) : null) ?? plain('since war again', event, gaps), event: event }), why(event))
  }

  // The office that tells it.
  const office = plan.voice ? words.local[plan.voice.home]?.office : undefined, seat = plan.voice ? seatOf({ seed: century.seed, telling: telling }) : undefined, heir = seat?.heir
  /** The books whose numbers lie close enough to share an office have titles of different classes, so that no title comes back among two hundred neighbours. */
  const classes = 6, turn = Math.floor(century.seed / frames) % classes, classOf = (title: string): number => numberOf(title) % classes
  const spoken: { titles: string[]; year: number; weight: number; part: Part }[] = []
  /** What an office says of mass death lends no title to a chapter and none to a book: “He Had Missed His Lunch” is not the name of a hundred thousand dead. */
  const mourning = new Set<string>(['strike', 'dark', 'epidemic', 'lean', 'hungry', 'after'])
  const weights: Record<Part, number> = { 'end broken': 9, dark: 9, epidemic: 8, war: 8, again: 7.5, peace: 7, coup: 7.8, shut: 7.4, open: 7.6, abroad: 6, desks: 5, robots: 5, heat: 5, after: 4.5, 'thread more': 6, 'stake more': 5.5, still: 4, slump: 4, more: 3.5, fewer: 3.5, richer: 5.8, healthier: 5.8, poorer: 5, plain: 2.5, thread: 6, opening: 1, stake: 5.5, 'end good': 1, 'end war': 1, 'end grave': 1, far: 6.5, hungry: 6.5, strike: 8.5, seized: 6.5, lean: 8, uprising: 9, coups: 7, ousted: 8.8, taken: 9, treaty: 8.6 }
  const lineOf = (text: string): RegExp => new RegExp(text.split(/\{\w+\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+?'))
  /** The steps told so far of what the office follows, and the year of each. They stand in their order, whatever is told between them. */
  const steps = new Map<number, number>()
  /** What the office says of a moment, and the titles it lends the book. */
  const town = office ? { town: townOf(office.name), own: ownWords({ lines: Object.values(office.lines).flatMap((lines) => lines.map(({ text }) => text)), town: townOf(office.name) }) } : null
  /** Whoever keeps the office in a year, where a woman takes it over from a man on the way. */
  const keeper = (year: number): Gaps => { const step = heir === undefined || followed !== 'thread' ? undefined : steps.get(heir - 1); return step !== undefined && step <= year ? { he: 'she', his: 'her', him: 'her' } : { he: 'he', his: 'his', him: 'him' } }
  /** An office follows one thing through a book, and has two of them. The number of the future says which, and a reader who has read the one gets the other. */
  const threads: Part[] = ['thread', 'thread more'], followed = ((): Part => {
    const [one, two] = Math.floor(century.seed / frames) % 2 === 0 ? threads : [...threads].reverse(), begun = (part: Part): boolean => { const first = office?.lines[part]?.[0]; return first === undefined || had(first.text) }
    return begun(one) && !begun(two) ? two : (office?.lines[one] ?? []).length > 0 ? one : 'thread'
  })()
  /** People grow old: whether a step can be told in a year. */
  const inTime = (when: When | undefined, year: number): boolean => {
    const { from = -Infinity, to = Infinity, since } = when ?? {}, then = since && steps.get(since[0] - 1)
    return year >= from && year <= to && (since === undefined || (then !== undefined && year - then >= since[1] && year - then <= since[2]))
  }
  const speak = ({ part: asked, year, gaps, said }: { part: Part; year: number; gaps: Gaps; /** The moment of the plan that it stands for. The first page and the last have none. */ said?: Said['moment'] }): string | null => {
    const part = asked === 'thread' ? followed : asked === 'stake' && followed === 'thread more' ? 'stake more' : asked
    const all = office?.lines[part] ?? [], sides = gaps.war?.split('-') ?? [], known: Gaps = { year: String(year), ...keeper(year), ...gaps, ...(gaps.other === undefined ? {} : { other: name(gaps.other) }), ...(gaps.place === undefined ? {} : { place: name(gaps.place) }), ...(sides.length === 0 ? {} : { war: sides.length > 1 ? `the war between ${name(sides[0])} and ${name(sides[1])}` : `the war in ${name(sides[0])}` }) }
    const start = Math.floor(voice.uniform(`office ${part}`, century.seed, 0) * Math.max(1, all.length)) + telling.turn
    // The first word of an office on the years after a catastrophe is of a place that has emptied, and is kept for one that took more than a person in eight.
    /** A line that goes on from another is said only where that one was, and then before the rest. */
    const heard = (after: string): boolean => { const at = after.lastIndexOf(' '), first = office?.lines[after.slice(0, at) as Part]?.[Number(after.slice(at + 1)) - 1]; return first !== undefined && used.has(`office|${first.text}`) }
    const open = all.map((_, k) => all[(start + k) % all.length]).filter((line) => !used.has(`office|${line.text}`) && (!line.after || heard(line.after)) && [...line.text.matchAll(/\{(\w+)\}/g)].every((gap) => known[gap[1]] !== undefined) && (part !== 'after' || known.thin !== undefined || !line.text.startsWith('{long}')) && holds({ text: line.text, facts: { ...worldOf(year), ...(known.then === undefined ? {} : { since: year - Number(known.then) }) } })).filter((line) => !had(line.text))
    const score = (line: (typeof all)[number]): number => 2 * Number(line.after !== undefined) + Number(line.titles.some((title) => classOf(title) === turn))
    const next = asked === 'thread' ? all.findIndex(({ when }, k) => !steps.has(k) && inTime(when, year) && [...steps].every(([step, then]) => (then < year ? step < k : step > k))) : -1
    const line = asked === 'thread' ? all[next] : part === 'richer' ? open.find((entry) => entry === all[Number(gaps.step) - 1]) : open.sort((a, b) => score(b) - score(a))[0]
    if (!line) return null
    if (next >= 0) steps.set(next, year)
    used.add(`office|${line.text}`)
    taken.add(nameOf(line.text))
    spoken.push({ titles: mourning.has(part) ? [] : line.titles, year: year, weight: weights[part], part: part })
    // The first page says where it is. After that “the school” is known.
    const text = plan.voice !== null && said !== undefined && town !== null ? withoutTown({ text: line.text, ...town }) : line.text
    // The war that the passage before it has just named is “that war”, unless the sentence quotes its name.
    const before = items[items.findIndex((item) => item.said?.year === year && item.said.moment === said) - 1], just = said !== undefined && before?.arc !== undefined && sides.every((iso3) => before.arc!.places.includes(iso3)) && !/[“:(][^.”]{0,40}\{war\}|\{war\}(?:[:”)]| had set)/.test(text)
    return fill({ text: bare(text, year), gaps: { ...known, ...(just && known.war ? { war: 'that war' } : {}) } })
  }
  /** A moment for which the office has no words left is told by the next thing to it: an ordinary day after a peace, another word on a war for a war fought again. */
  const instead: Partial<Record<Part, Part[]>> = { thread: ['plain'], after: ['plain'], again: ['war', 'still'], war: ['again', 'still'], peace: ['plain'], more: ['plain'], fewer: ['plain'], open: ['plain'], desks: ['plain'], robots: ['plain'], heat: ['plain'] }
  /** Where the country is at war, no ordinary day stands in for what the office has no words for. */
  const atWar = (year: number): boolean => { const at = row(year) + century.ids.indexOf(plan.voice!.home); return century.series.civil[at] === 2 || century.series.interstate[at] === 2 }
  const remark = (said: Said): string | null => [said.moment, ...(instead[said.moment] ?? []).filter((part) => part !== 'plain' || !atWar(said.year))].reduce<string | null>((found, part) => found ?? speak({ part: part, year: said.year, gaps: said.gaps, said: said.moment }), null)

  /** Somebody who speaks begins on a line of their own. The log of an office goes on in the same one. */
  const under = (before: string | null, text: string | null): string => [before, text].filter(Boolean).join(seat?.speaks ? '\n' : ' ')
  /** Which war is over, where another one has been told since: “the war” is the last that the reader heard of. */
  const ended = (item: Item): string | null => {
    const home = plan.voice!.home, before = items.slice(0, items.indexOf(item)).findLast((other) => other.arc !== undefined || other.since !== undefined)
    return before?.arc && !before.arc.places.includes(home) ? general('war over', { key: 'war over', year: item.year }, { place: name(home) }) : null
  }
  /** The paragraphs of one entry of the plan. */
  const tell = (item: Item): string[] => {
    margin = plan.voice === null ? null : item.year
    const told = ((): (string | null)[] => {
      switch (item.role) {
        case 'grave': return grave(item, item.grave!)
        case 'war': return item.arc!.known ? [ join(closed(item.arc!, item.events[0]), seen(item.arc!), tollOf(item.arc!))] : item.arc!.between ? between(item.arc!, item === chief) : civil(item.arc!, item === chief)
        case 'event': return item === chief ? longer(item) : [happened(item)]
        case 'line': return [line(item)]
        case 'office': { const text = remark(item.said!); return [text && under(item.since !== undefined ? since(item.since, item.year) : item.said!.moment === 'peace' ? ended(item) : null, text)] }
        default: return []
      }
    })()
    if (item.arc) fought.add(quarrelOf(item.arc))
    margin = null
    return told.filter((text): text is string => Boolean(text)).map(keep)
  }

  // Titles.
  const occasion = (event: Happening): string => {
    switch (event.type) {
      case 'war-start': case 'conflict-rise': return 'war'
      case 'interstate-war': case 'interstate-rise': return 'interstate'
      case 'nuclear-use': return 'nuclear'
      case 'ai': return event.about === 'remote-work' ? 'desks' : event.about === 'robots' ? 'robots' : 'escape'
      case 'democracy-falls': return 'falls'
      case 'democracy-rises': return 'rises'
      case 'interstate-end': return event.detail === 'taken' ? 'taken' : event.detail === 'ousted' ? 'ousted' : 'interstate'
      case 'shortage': return event.detail === 'harvest' ? 'harvest' : 'shortage'
      case 'technology': case 'scheduled': return 'news'
      default: return event.type
    }
  }
  const gapsOf = (event: Happening): Gaps => ({ ...pairGaps(event.places), ...(decidedIn(event) ? sidesOf(decidedIn(event)!) : {}), place: name(event.places[0]), good: goods[event.about ?? ''] ?? 'goods', year: String(event.year) })
  /** What a disaster is called. One that reached many countries is named without them, or by the place where it began. */
  const disaster = (event: Happening): string => {
    const kind = words.hazards[event.about ?? '']?.kind ?? '', place = beganIn({ event: event })
    const label = ({ volcano: 'the eruption', impact: 'the asteroid' } as Record<string, string>)[kind] ?? `the ${kind || 'disaster'}`
    return place === undefined || kind === 'solar storm' ? label : `${label} in ${name(place)}`
  }
  /** An event by its plain name. What is news to nobody else has none. */
  const labelled = (event: Happening): string => ({
    war: `the war in ${name(event.places[0])}`, interstate: `the war between ${name(event.places[0])} and ${name(event.places[1])}`, nuclear: `the nuclear weapons of ${event.year}`, desks: 'the end of office work', robots: 'the billionth robot', escape: 'the machine that got out', ruin: 'the machine that got out',
    falls: `the end of free elections in ${name(event.places[0])}`, rises: `a freer ${name(event.places[0]).replace(/^the /, '')}`, takeover: `the seizure of ${name(event.places[0])}`, pandemic: `the epidemic of ${event.year}`, shortage: `the shortage of ${goods[event.about ?? ''] ?? 'goods'}`, warming: `${inWords(event.size ?? 2)} degrees of warming`,
    coup: `the coup in ${name(event.places[0])}`, uprising: `the uprising in ${name(event.places[0])}`, slump: 'the world slump', famine: `the famine in ${name(event.places[0])}`, harvest: 'the failed harvest', hazard: disaster(event), ousted: `the fall of the government of ${gapsOf(event).loser ?? ''}`, thread: `the treaty of ${event.year}`, taken: 'the fall of Taipei',
  } as Record<string, string>)[occasion(event)] ?? ''
  /** The events that a chapter tells, the deadliest first. */
  const passages = (all: Item[]): Item[] => all.filter((item) => item.role === 'grave' || item.role === 'war' || item.role === 'event').sort((a, b) => Number(b.grave?.tier === 'end') - Number(a.grave?.tier === 'end') || b.dead - a.dead)
  /** What an entry is to its chapter: a war that changed a government is known by that. */
  const newsOf = (item: Item): Happening => (item.arc?.between && item.arc.end && ['ousted', 'taken'].includes(item.arc.end.detail ?? '') && item.role === 'war' ? item.arc.end : item.events[0])
  /** The words of an office that stand beside the dead lend a sober chapter its title. */
  const beside = new Set<string>(['war', 'again', 'abroad', 'far', 'seized', 'uprising', 'ousted', 'taken', 'treaty'])
  const headings = new Set<string>()
  /** The title of a chapter comes from a passage that is printed in it: from the words of the office, or else from the event it tells. */
  const title = ({ items: all, from, avoid = [] }: { items: Item[]; from: number; /** The titles that stand elsewhere in the book. */ avoid?: string[] }): string => {
    const key = { key: `title ${from}`, year: from }, free = (text: string): boolean => !headings.has(text.toLowerCase()) && !avoid.some((other) => other.toLowerCase() === text.toLowerCase())
    const phrase = (kind: string, about: Key, gaps: Gaps = {}): string | null => choose({ versions: words.general[`title ${kind}` as Occasion] ?? [], salt: `title ${kind}`, key: about, gaps: gaps, phrase: true, fits: (text) => free(headed(fill({ text: text, gaps: gaps, phrase: true }))) })
    const of = (item: Item): string | null => { const event = newsOf(item), written = words.local[event.places[0]]?.divides[event.about ?? '']?.title, account = accountTitles.get(event.n); return account !== undefined && free(account) ? account : item.role === 'war' && !item.arc!.between && item.dead < greatFrom && written && free(written) ? written : phrase(occasion(event), event, gapsOf(event)) }
    const grim = passages(all).some((item) => item.dead >= greatFrom || item.grave !== undefined), spokenIn = all.filter((item) => item.role === 'office' && (!grim || beside.has(item.said!.moment)))
    const says = spokenIn.flatMap((item) => spoken.filter((entry) => entry.year === item.year && entry.weight > 1)).sort((a, b) => b.weight - a.weight).flatMap((entry) => entry.titles).find(free)
    const past = plan.graves.some((entry) => (entry.tier === 'hundred' || entry.tier === 'billion') && entry.event.year < from && from - entry.event.year <= 14)
    const text = says ?? passages(all).map(of).find(Boolean) ?? (past ? phrase('after', key) : null) ?? phrase('quiet', key) ?? 'What Was Kept'
    const found = headed(text)
    headings.add(found.toLowerCase())
    return found
  }
  /** The line under a title names the events that the chapter tells, those of a kind together. A chapter that tells none, or bears the name of its only one, has no such line. */
  const inWhich = ({ items: all, title: above }: { items: Item[]; title: string }): string => {
    // “Mozambique Without Bread” needs no famine in Mozambique under it.
    const said = (item: Item): boolean => item.events[0].type === 'famine' && above.includes(name(item.events[0].places[0]).replace(/^the /, ''))
    const names = [...new Set(all.filter((item) => item.role === 'grave' || item.role === 'war' || (item.role === 'event' && !said(item))).map((item) => labelled(item.role === 'grave' && item.arc && item.arc.war.detail !== 'alarm' ? item.arc.war : item.events[0])))].filter((text) => text !== '' && headed(text).toLowerCase() !== above.toLowerCase())
    // “The famines in Mozambique and Mali”, and not the famine in the one and the famine in the other.
    const joined = [/^the famine in /, /^the war in /, /^the coup in /, /^the uprising in /, /^the end of free elections in /].reduce((left, start) => {
      const same = left.filter((text) => start.test(text))
      if (same.length < 2) return left
      const [head] = start.exec(same[0])!, many = head.replace(/^the (famine|war|coup|uprising) in $/, 'the $1s in ')
      return left.flatMap((text) => (text === same[0] ? [`${many}${list(same.map((other) => other.replace(start, '')))}`] : same.includes(text) ? [] : [text]))
    }, names)
    // “The war and the famine in Mozambique”: what one country went through is said together.
    const placed = joined.map((text) => /^(the (?:war|famine|coup|uprising|end of free elections)) in (.+)$/.exec(text)), whole = joined.flatMap((text, k) => {
      const at = placed[k]?.[2], same = at === undefined ? [] : placed.filter((other) => other?.[2] === at)
      return same.length < 2 ? [text] : placed.findIndex((other) => other?.[2] === at) === k ? [`${list(same.map((other) => other![1]))} in ${at}`] : []
    })
    return whole.length === 0 ? '' : `${capital(list(whole))}.`
  }

  // The first page and the last.
  const first = century.world[0], last = total(until)
  /** The line under the title: the event that this century is known by, with its year, and in how many futures the same comes about. */
  type Line = { text: string; odds: string; share: number }
  const subjects = (): { form: string; line: Line }[] => {
    const about = plan.subject
    if (about === null) return []
    const { kind, event, least, share } = about, all = words.subjects
    /** A country that has had free elections gets them back, and in one that holds some they become fair. */
    const risen = (): string => { const at = century.ids.indexOf(event.places[0]), free = century.series.libdem[at]; return free >= 0.5 || century.events.some((other) => other.type === 'democracy-falls' && other.places[0] === event.places[0] && other.year < event.year) ? 'rises back' : free >= 0.2 ? 'rises fair' : 'rises' }
    const own = all[kind === 'thread' ? `thread ${event.about}` : kind === 'stops' ? about.id : kind === 'rises' ? risen() : kind]
    const arc = plan.arcs.find((entry) => entry.war === event || (kind === 'island' && entry.end === event)), end = arc?.end, decided = decidedIn(kind === 'ousted' || kind === 'island' ? event : end), grave = plan.graves.find((entry) => entry.event === event), hunger = event.type === 'famine' ? hungerOf({ century: century, event: event }) : null
    const dead = arc ? plan.toll(arc) : grave ? grave.dead : (hunger?.dead ?? 0), over = arc && !arc.between ? divideOf(arc)?.over : undefined
    const gaps: Gaps = {
      year: String(event.year), place: name(event.places[0]), ...(event.places.length > 1 ? pairGaps(event.places) : {}), ...(decided ? sidesOf(decided) : {}), ...(dead >= 1e4 ? { dead: people(dead) } : {}), ...(over ? { over: over } : {}), ...(grave && grave.dead >= 0.012 * total(event.year - 1).pop ? { one: oneOf(grave) } : {}),
      ...(end && end.year > event.year ? { end: String(end.year), years: inWords(end.year - event.year + 1) } : {}), ...(kind === 'island' && arc && !arc.known && arc.war.year < event.year ? { began: String(arc.war.year) } : {}), ...(hunger && hunger.over && hunger.to > hunger.from ? { end: String(hunger.to), years: inWords(hunger.to - hunger.from + 1) } : {}), left: people(last.pop), ...(least === undefined ? {} : { least: people(least) }),
    }
    const open = own.lines.filter((text) => [...text.matchAll(/\{(\w+)\}/g)].every((gap) => gaps[gap[1]] !== undefined) && !(gaps.over?.includes(',') && /\{over\}(?![.,])/.test(text)) && holds({ text: text, facts: { ...worldOf(event.year), armed: event.places.filter((iso3) => armed.has(iso3)).length, ...(kind === 'island' ? { island: false } : {}) } })), rank = (text: string): number => numberOf(`${century.seed} ${text}`)
    // The more of the event a line says, the less another future can have the same.
    const says = (text: string): number => Number(/\{(dead|end|years|over|left|one)\}/.test(text)), odds = fill({ text: `${own.odds} in {n}.`, gaps: { ...gaps, n: ofHundred({ share: share }) } })
    return open.sort((x, y) => says(y) - says(x) || rank(x) - rank(y)).map((text) => ({ form: text, line: { text: fill({ text: text, gaps: gaps }), odds: odds, share: share } }))
  }
  /** The same lines, each with a second sentence that sets the event beside another one that the book tells. For a future whose own lines all belong to others. */
  const further = (): { form: string; line: Line }[] => {
    const about = plan.subject?.event
    if (about === undefined) return []
    const told = passages(items).filter((item) => !item.arc?.known && !(item.arc && [item.arc.war, item.arc.end].includes(about))).map((item) => (item.role === 'war' ? item.arc!.war : item.events[0])).filter((event) => event !== about && !['rises', ''].includes(occasion(event)) && labelled(event) !== '')
    const second = (event: Happening): string => {
      const label = labelled(event), lasts = ['war', 'interstate', 'famine'].includes(occasion(event)), years = about.year - event.year, long = Math.abs(years) === 1 ? 'one year' : `${inWords(Math.abs(years))} years`
      return years === 0 ? `That year ${label} ${lasts ? 'began' : 'came'} too.` : years > 0 ? `That was ${long} after ${label}${lasts ? ' had begun' : ''}.` : `${capital(label)} ${lasts ? 'began' : 'came'} ${long} later.`
    }
    return subjects().slice(0, 4).flatMap(({ form, line }) => told.slice(0, 5).map((event) => ({ form: `${form} ${occasion(event)}`, line: { ...line, text: `${line.text} ${second(event)}` } })))
  }
  /**
   * Which of its titles and of its lines a future takes, so that no two of the ten thousand have the same: a list made over all of them (scripts/century/titles.ts).
   * A telling made for one reader takes the first that this reader has not had.
   */
  /** Whether this is the first telling: also that of a reader who has read others, and none of whose sentences would have stood here. It is asked once the book is told. */
  const given = (): boolean => telling.seat === null && telling.turn === 0 && passed.size === 0
  const placeIn = (list: 'titles' | 'subjects'): number => (given() ? parseInt(words.titled?.[list][century.seed - 1] ?? '0', 36) || 0 : 0)
  const subject = (): Line | null => {
    const all = [...subjects(), ...further()], chosen = given() ? (all[placeIn('subjects')] ?? all[0]) : (all.find(({ form }) => !had(form)) ?? all[0])
    if (chosen) taken.add(nameOf(chosen.form))
    return chosen?.line ?? null
  }
  const dates = /, (20\d\d|2100)$/
  /** The titles that the book can have: those that go with what the office said, the weightiest first, then the same with their years. */
  const names = ({ avoid = [] }: { /** The titles that stand elsewhere in the book. */ avoid?: string[] } = {}): { bare: string[]; dated: string[] } => {
    const off = new Set(avoid.map((other) => other.toLowerCase())), lines = [...spoken].sort((a, b) => b.weight - a.weight || a.year - b.year).map(({ titles, year }) => ({ year: year, titles: titles.filter((text) => !off.has(text.toLowerCase())) }))
    return { bare: [...new Set(lines.flatMap(({ titles }) => titles))], dated: [...new Set(lines.filter(({ year }) => year > century.from).flatMap(({ titles, year }) => titles.filter((title) => title.length <= 38).map((title) => `${title}, ${year}`)))] }
  }
  /** The title of the book. That of a telling made for one reader has its year, since the bare one is the title of another future. */
  const bookName = ({ avoid = [] }: { avoid?: string[] } = {}): string => {
    const { bare, dated } = names({ avoid: avoid }), all = [...bare, ...dated], known = (title: string): string => `title ${title.replace(dates, '')}`
    const found = (given() ? (all[placeIn('titles')] ?? all[0]) : ([...dated, ...bare].find((title) => !had(known(title))) ?? dated[0])) ?? `The Century Numbered ${century.seed.toLocaleString('en-US')}`
    taken.add(nameOf(known(found)))
    return found
  }
  /** Who writes, where, on what, and what is at stake there. It says nothing of what is to come, so that it holds whatever is taken out. */
  const opening = (): string => keep(under(plan.voice && speak({ part: 'opening', year: century.from, gaps: plan.voice.opening }), speak({ part: 'stake', year: century.from, gaps: {} })))
  /** The last words belong to the office: the figures stand in the maps and charts below them. Where a narrator wrote the book by hand, the program closes it with what the world had come to. */
  const closing = (): string[] => {
    const signs = plan.voice && (speak({ part: plan.voice.end.part, year: until, gaps: plan.voice.end.gaps }) ?? speak({ part: 'end good', year: until, gaps: plan.voice.end.gaps }))
    if (signs) return [keep(signs)]
    const gaps = { from: String(century.from), people: people(last.pop), were: people(first.pop), output: daily(last.gdp / last.pop), was: daily(first.gdp / first.pop), warmer: last.warming.toFixed(1) }
    // Under the smoke of a nuclear war nobody speaks of warming.
    return [general(century.stopped !== null ? 'closing broken' : last.chill > 0.2 ? 'closing cold' : 'closing end', { key: 'closing', year: until }, gaps, { richer: last.gdp / last.pop > first.gdp / first.pop }) ?? ''].filter(Boolean).map(keep)
  }
  /** Takes in paragraphs written before, so that nothing in them is said again, and what the office had said in its year. */
  const hold = ({ texts, year, events = [] }: { texts: string[]; year?: number; /** What the paragraphs tell. */ events?: Happening[] }): void => {
    for (const text of texts) keep(text)
    // A version of the general file is known by the longest part of it that never changes.
    const bare = texts.map((text) => text.replace(/\{\d+\}/g, ''))
    const stands = (version: string): boolean => { const part = version.split(/\{\w+\}/).reduce((best, other) => (other.length > best.length ? other : best), ''); return part.length > 12 && bare.some((text) => text.includes(part)) }
    for (const [occasion, versions] of Object.entries(words.general)) for (const version of versions) if (stands(version)) used.add(`${occasion}|${version}`)
    // The account of a famine keeps its title, which a chapter may take.
    for (const event of events) for (const { text, title } of words.local[event.places[0]]?.famine ?? []) if (event.type === 'famine' && stands(text)) {
      used.add(`account ${event.places[0]}|${text}`)
      accountTitles.set(event.n, title)
    }
    for (const { rivals } of Object.values(words.local)) for (const { bombs = [] } of Object.values(rivals)) for (const { text } of bombs) if (bare.some((entry) => entry.includes(text[1]))) used.add(`bomb|${text[0]}`)
    for (const [part, lines] of Object.entries(office?.lines ?? {}) as [Part, { text: string; titles: string[] }[]][]) for (const [step, line] of lines.entries()) if (texts.some((text) => (town ? formsOf({ text: line.text, ...town }) : [line.text]).some((form) => lineOf(form).test(text)))) {
      used.add(`office|${line.text}`)
      if (year !== undefined) spoken.push({ titles: mourning.has(part) ? [] : line.titles, year: year, weight: weights[part], part: part })
      if (year !== undefined && part === followed) steps.set(step, year)
    }
  }
  /** Whether something in the book still stands behind its title. */
  const named = (heading: string): boolean => { const base = heading.replace(dates, ''); return spoken.some(({ titles }) => titles.includes(base)) || !plan.voice }
  /** How this telling is found again, and what it took from the files. */
  const record = (): { code: string; taken: string[] } => ({ code: codeOf({ ...telling, without: passed }), taken: [...taken] })
  return { tell: tell, title: title, inWhich: inWhich, name: bookName, named: named, opening: opening, closing: closing, hold: hold, subject: subject, record: record, /** All the titles and lines that the book could have, for the list that keeps the futures apart. */ choices: () => ({ titles: ((all) => [...all.bare, ...all.dated])(names()), subjects: subjects().map(({ line }) => line.text), further: further().map(({ line }) => line.text) }) }
}
