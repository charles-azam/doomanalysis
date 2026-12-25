import { drawsOf } from './draws.ts'
import { decadesOf, hungerOf, lossOf, people, weigh } from './measure.ts'
import { planOf, type Item, type Kind, type Plan } from './plan.ts'
import { restOf } from './rest.ts'
import type { Century, Happening } from './setup.ts'
import { tellerOf } from './teller.ts'
import { firstTelling, tellingOf, type Telling } from './telling-code.ts'
import type { Words } from './words.ts'

export { decades, decadesOf, people, sharesIn, weigh } from './measure.ts'

/** The history of one century, told in 2100. In a paragraph, {12} marks the sentence that event 12 of the record stands behind. */
export type Chapter = {
  from: number; to: number; title: string; inWhich: string; paragraphs: string[]
  /**
   * What a book leaves to the end. In one written by hand, small things told after the rest of their chapter. In one told by the program, what else happened in the decade,
   * a line each with its years and its dead (rest.ts): all these lines together make the list that stands after the last page.
   */
  elsewhere: string[]
  /** In a book written by hand, the order in which the two are read where the years alone would not give it: "0", "1", "e0", "2" (order.ts). */
  order?: string[]
  /** What each paragraph is and where it stands. A paragraph that remembers an older event cites that event and stands in a later year. */
  set?: { id: string; year: number; places: string[]; kind: Kind; fate?: Fate }[]
}
/** What an event taken out does to a passage of a written book: it no longer holds, the program put it there, the narrator wrote it for this change, or it is the narrator's last line before the program's ending. */
export type Fate = 'gone' | 'added' | 'written' | 'off'
/** What the narrator says of a decade that only exists without the event: its title, the words it opens with in place of the program's, and those it closes with. */
export type After = { from: number; title?: string; inWhich?: string; opens?: string; closes?: string }
/** In a written book, {~12} marks a sentence that presupposes event 12 without telling it (research/century/books.md). It prints nothing. */
export type Book = {
  seed: number; title: string;
  /** The event that this future is known by, in one line for under the title (subject.ts), in how many of a hundred futures the same comes about, and the share of all futures behind that sentence. Told histories have it. */
  subject?: { text: string; odds: string; share: number }
  /** In a told history: the code by which this telling is found again, and the short names of the sentences it took from the files (telling-code.ts). */
  telling?: string; taken?: string[]
  opening: string; chapters: Chapter[]; closing: string[]; author: 'engine' | 'claude'
  /** The fictional office that signs it. */
  by?: string
  /** Two or three sentences of a written book, word for word, that make a stranger want the rest. The cards of the first page show them. */
  lead?: string
  /** What happens to the world in a written book and who tells it, in one or two plain sentences, for whoever has still to choose. The marks at its end name the events its figures come from (promise.ts). */
  promise?: string
  /** Where a written book has more than four people: who they are, for under its title, and how the page tells their words apart. It gives nothing away that the book keeps for later. */
  people?: { who: string; is: string }[]; voices?: string
  /** The passages of a written book that make a reading of about five minutes, beside its opening: "2030-4", "2030-e1", and "end-0" for a paragraph of the closing. */
  short?: string[]
  /** The chapters, by their first year, whose titles the short reading keeps, because its passages bear them out. Elsewhere it gives the years alone. */
  titled?: number[]
  /** Words of a passage that the short reading puts otherwise, because they count from a passage it leaves out: "the same evening", "New Year’s Eve, 2100". */
  joins?: Record<string, [from: string, to: string]>
  /** Closings written for the case that one event is taken out, by the number of that event. */
  endings?: Record<string, string[]>
  /**
   * What the page shows of an ending beside the panel: the sentences that make sense of it to somebody who has not read the book. Each cue is a stretch of the ending, by its first and
   * its last words ("The harbour light is still lit. … how to stop it.") or whole. Under "own" stand those of the closing. Only the words of the page itself are shown (ends.ts).
   */
  glimpses?: Record<string, string[]>
  /** Who says each reply, in a book where more than one person answers: by passage, under "end" for the closing, and under the number of its event for an ending. The page prints the name where a voice comes in. */
  speakers?: Record<string, string[]>
  /** The narrator's own pages for the decades that open once an event is taken out, by the number of that event. */
  after?: Record<string, After[]>
  /** The narrator's one line for every other event whose absence strikes something in the closing. */
  breaksOff?: string
  /** What each paragraph of the closing is, once an event is taken out. */
  ends?: (Fate | null)[]
}

/** What a history tells of one decade, before a word is written. `texts` holds paragraphs of an earlier version that still stand. */
export type Choice = { from: number; to: number; items: { item: Item; texts: string[] | null }[]; /** The country of the office that tells it. */ home?: string }
export type Again = Choice & {
  /** Whether nothing in the chapter changes. */
  same: boolean
}
export function chosen({ century, words, telling = firstTelling }: { century: Century; words: Words; telling?: Telling }): Choice[] {
  const plan = planOf({ century: century, words: words, telling: telling })
  return plan.chapters.map(({ from, to, items }) => ({ from: from, to: to, home: plan.voice?.home, items: items.map((item) => ({ item: item, texts: null })) }))
}
/** Every event that an entry speaks of. */
const eventsOf = (item: Item): Happening[] => [...item.events, ...(item.near ?? []), ...(item.bombs ?? []).map(({ event }) => event), ...(item.arc ? [item.arc, ...item.arc.allies].map((side) => side.war) : []), ...(item.since ? [item.since.war] : [])]
/** The countries whose own sentences a history needs, that of its office first. */
export const placesOf = ({ choices }: { choices: Choice[] }): string[] => [...new Set(choices.flatMap((choice) => [...(choice.home ? [choice.home] : []), ...choice.items.flatMap(({ item }) => eventsOf(item).flatMap((event) => event.places))]))]

/**
 * How many more people a century without an event has, or how many fewer it kills, as far as the event is the reason. In one replay the luck of every later
 * year moves the count of the living by millions either way: that taking out a civil war leaves eight million fewer alive is such luck. A page may give
 * the change only where the event itself killed a million or more, and the change goes the way of those lives and is about as large.
 */
export const owedTo = ({ own, change }: { /** The people whom the event killed. */ own: number; /** More alive or fewer killed without it, below zero the other way round. */ change: number }): number | null => (own >= 1e6 && change >= 0.5 * own && change <= 3 * own ? change : null)

/** Whether an office tells a history. One written by hand has a narrator of its own, and its paragraphs carry no plan. */
const official = (book: Book): boolean => book.chapters.some((chapter) => chapter.set !== undefined)
const marksIn = (text: string): number[] => [...text.matchAll(/\{(\d+)\}/g)].map((found) => Number(found[1]))
/** What the history of a century without some events tells: the paragraphs of the book before it that still hold, and what is new or came out another way. */
export function again({ before, was, century, words }: { before: Book; was: Century; century: Century; words: Words }): Again[] {
  const now = new Map(century.events.map((event) => [event.key, event])), old = new Set(was.events.map((event) => event.key))
  const alike = (a: Happening | undefined, b: Happening | undefined): boolean => a !== undefined && b !== undefined && a.year === b.year && Math.abs((a.size ?? 0) - (b.size ?? 0)) <= 0.05 * Math.abs(a.size ?? 0)
  const told = new Set(before.chapters.flatMap((chapter) => [...chapter.paragraphs, ...(chapter.set ? [] : chapter.elsewhere)]).flatMap(marksIn).flatMap((n) => (was.events[n] ? [was.events[n].key] : [])))
  const telling = tellingOf({ code: before.telling }), fresh = planOf({ century: century, words: words, kept: told, office: official(before), telling: telling }), home = fresh.voice?.home, past = planOf({ century: was, words: words, office: official(before), telling: telling })
  /** Everyone who died of what an event began, as a passage gives them. */
  const tollIn = ({ run, plan, event }: { run: Century; plan: Plan; event: Happening }): string[] => {
    const arc = plan.arcs.find((entry) => entry.war === event), grave = plan.graves.find((entry) => entry.event === event)
    return [arc ? plan.toll(arc) : lossOf({ century: run, event: event }), grave?.dead ?? 0].map((dead) => people(dead))
  }
  /** Whether a famine lasted as long as it did. */
  const lasted = (a: Happening, b: Happening): boolean => a.type !== 'famine' || hungerOf({ century: was, event: a }).to === hungerOf({ century: century, event: b }).to
  /** The same paragraph with the numbers of this century, if everything it cites happened again. */
  const carried = (written: string): string | null => {
    if (!marksIn(written).every((n) => { const a = was.events[n], b = now.get(a?.key); return alike(a, b) && lasted(a, b!) })) return null
    const counts = new Map(marksIn(written).flatMap((n) => { const a = tollIn({ run: was, plan: past, event: was.events[n] }), b = tollIn({ run: century, plan: fresh, event: now.get(was.events[n].key)! }); return a.map((said, k) => [said, b[k]] as const) }))
    const text = written.replace(/\d[\d,.]*\d(?: (?:thousand|million|billion))?|\d(?: (?:thousand|million|billion))?/g, (said) => counts.get(said) ?? said)
    return text.replace(/\{(\d+)\}/g, (_, n: string) => `{${now.get(was.events[Number(n)].key)!.n}}`)
  }
  /** The same entry says the same only while everything it speaks of is the same: an epidemic with the same ones beside it, a war with the same allies. */
  const whole = (item: Item, texts: string[]): boolean => { const cited = new Set(texts.flatMap(marksIn)); return item.role === 'office' || eventsOf(item).filter((event) => event.detail !== 'ally' && event.detail !== 'alarm').every((event) => cited.has(event.n)) }
  return decadesOf({ century: century }).map(([from, to], at): Again => {
    const chapter = before.chapters.find((entry) => entry.from === from), { items } = fresh.chapters[at], span = { from: from, to: to, home: home }
    // A decade the first record never reached is chosen from scratch.
    if (!chapter || chapter.to !== to) return { ...span, same: false, items: items.map((item) => ({ item: item, texts: null })) }
    if (chapter.set) {
      const set = chapter.set
      const kept = items.map((item) => {
        const texts = set.flatMap((entry, k) => (entry.id === item.id ? [carried(chapter.paragraphs[k])] : [])), stand = texts.filter((text) => text !== null)
        return { item: item, texts: texts.length > 0 && stand.length === texts.length && whole(item, stand) ? stand : null }
      })
      return { ...span, same: kept.every((entry) => entry.texts !== null) && kept.length === new Set(set.map((entry) => entry.id)).size, items: kept }
    }
    // A book written by hand keeps its paragraphs in their order. What is new comes between them.
    const written = [...chapter.paragraphs.slice(1).map((text) => ({ text: text, small: false })), ...chapter.elsewhere.map((text) => ({ text: text, small: true }))]
    const kept = written.flatMap(({ text, small }, k) => {
      const still = carried(text), event = century.events[marksIn(still ?? '')[0] ?? -1]
      const item: Item = { id: `kept:${from}:${k}`, year: event?.year ?? from, kind: small ? 'small' : 'event', role: 'kept', events: event ? [event] : [], dead: 0 }
      return still && event ? [{ item: item, texts: [still] }] : []
    })
    const cited = new Set(kept.flatMap((entry) => entry.texts.flatMap(marksIn)))
    const add = items.filter((item) => item.events[0] && !cited.has(item.events[0].n) && item.kind !== 'small' && (!old.has(item.events[0].key) || !alike(was.events.find((event) => event.key === item.events[0].key), item.events[0])))
      .sort((a, b) => weigh({ event: b.events[0], century: century }) - weigh({ event: a.events[0], century: century })).slice(0, 3)
    return { ...span, same: kept.length === written.length && add.length === 0, items: [...kept, ...add.map((item) => ({ item: item, texts: null }))].sort((a, b) => Number(a.item.kind === 'small') - Number(b.item.kind === 'small') || a.item.year - b.item.year) }
  })
}

type Part = { item: Item; texts: string[] }
/** Writes the paragraphs of a chapter down in their order, with what each of them is. */
const chapterOf = ({ from, to, title, inWhich, parts, rest, names }: { from: number; to: number; title: string; inWhich: string; parts: Part[]; rest: string[]; names: Record<string, string> }): Chapter => ({
  from: from, to: to, title: title, inWhich: inWhich, elsewhere: rest, paragraphs: parts.flatMap(({ texts }) => texts),
  set: parts.flatMap(({ item, texts }) => texts.map((text) => ({ id: item.id, year: item.year, places: (item.places ?? (item.events[0]?.places ?? []).filter((iso3) => named({ text: text, name: names[iso3] ?? iso3 }))).slice(0, 2), kind: item.kind }))),
})
/** Whether a passage speaks of a country: the margin names one only then, and the globe turns only then. */
const named = ({ text, name }: { text: string; name: string }): boolean => { const short = name.replace(/^the /, ''); return text.includes(short.slice(0, Math.max(4, short.length - 2))) }
const tellerFor = ({ century, words, plan, telling }: { century: Century; words: Words; plan: Plan; telling: Telling }): ReturnType<typeof tellerOf> => tellerOf({ century: century, words: words, voice: drawsOf({ seed: century.seed + 900001 }), plan: plan, telling: telling })

/** The same history without some events. Every passage that still holds stays word for word; the rest is told anew. */
export function retell({ before, plan, century, words }: { before: Book; plan: Again[]; century: Century; words: Words; /** The year of the change. */ year?: number }): Book {
  const telling = tellingOf({ code: before.telling }), whole = planOf({ century: century, words: words, office: official(before), telling: telling, kept: new Set(plan.flatMap((chapter) => chapter.items.flatMap(({ item }) => item.events.map((event) => event.key)))) })
  const teller = tellerFor({ century: century, words: words, telling: telling, plan: { ...whole, chapters: plan.map(({ from, to, items }) => ({ from: from, to: to, items: items.map(({ item }) => item) })) } })
  teller.hold({ texts: [before.opening], year: century.from })
  for (const { item, texts } of plan.flatMap((chapter) => chapter.items)) if (texts) teller.hold({ texts: texts, year: item.year, events: item.events })
  const told = plan.map(({ items }) => items.map(({ item, texts }) => ({ item: item, texts: texts ?? teller.tell(item) })).filter(({ texts }) => texts.length > 0))
  const old = (from: number, to: number): Chapter | undefined => before.chapters.find((entry) => entry.from === from && entry.to === to)
  const closing = teller.closing(), headings = plan.flatMap(({ from, to, same }) => (same ? (old(from, to)?.title ?? []) : [])), title = teller.named(before.title) ? before.title : teller.name({ avoid: headings }), stand = [title, ...headings]
  const rest = official(before) ? restOf({ century: century, words: words, plan: whole, items: told.flat().map(({ item }) => item) }) : []
  return { ...before, title: title, ...(whole.subject ? { subject: teller.subject() ?? undefined } : {}), author: 'engine', closing: closing, chapters: plan.map(({ from, to, same }, at): Chapter => {
    const chapter = old(from, to), parts = told[at], items = parts.map(({ item }) => item), heading = chapter && same ? chapter.title : teller.title({ items: items, from: from, avoid: stand })
    return chapterOf({ from: from, to: to, parts: parts, title: heading, inWhich: chapter && same ? chapter.inWhich : teller.inWhich({ items: items, title: heading }), rest: rest[at] ?? [], names: words.names })
  }) }
}

/** All the titles and all the lines under them that a future could have, for the list that keeps the futures apart (scripts/century/titles.ts). */
export function choicesOf({ century, words }: { century: Century; words: Words }): { titles: string[]; subjects: string[]; /** Lines for a future whose own all belong to others. */ further: string[] } {
  const plan = planOf({ century: century, words: words }), teller = tellerFor({ century: century, words: words, plan: plan, telling: firstTelling })
  teller.opening()
  for (const { items } of plan.chapters) for (const item of items) teller.tell(item)
  teller.closing()
  return teller.choices()
}
/** A history told by the program. `telling`: for a reader who has read others, by an office they have not met and without the sentences that they have had. */
export function write({ century, words, telling = firstTelling }: { century: Century; words: Words; telling?: Telling }): Book {
  const plan = planOf({ century: century, words: words, telling: telling }), teller = tellerFor({ century: century, words: words, plan: plan, telling: telling }), home = plan.voice?.home
  const opening = teller.opening()
  const told = plan.chapters.map(({ items }) => items.map((item) => ({ item: item, texts: teller.tell(item) })).filter(({ texts }) => texts.length > 0))
  const closing = teller.closing(), title = teller.name(), by = home && words.local[home]?.office?.name
  const rest = restOf({ century: century, words: words, plan: plan, items: told.flat().map(({ item }) => item) })
  const chapters = plan.chapters.map(({ from, to }, at): Chapter => { const items = told[at].map(({ item }) => item), heading = teller.title({ items: items, from: from, avoid: [title] }); return chapterOf({ from: from, to: to, parts: told[at], title: heading, inWhich: teller.inWhich({ items: items, title: heading }), rest: rest[at], names: words.names }) })
  const subject = teller.subject(), { code, taken } = teller.record()
  return { seed: century.seed, title: title, telling: code, taken: taken, ...(subject ? { subject: subject } : {}), ...(by ? { by: by } : {}), author: 'engine', chapters: chapters, opening: opening, closing: closing }
}
