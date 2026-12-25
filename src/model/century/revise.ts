import { again, placesOf, retell, type Again, type Book, type Chapter } from './book.ts'
import { capital, inWords, people, sharesIn } from './measure.ts'
import { marksIn, orderOf, type Entry } from './order.ts'
import type { Century, EventType, Happening } from './setup.ts'
import type { Words } from './words.ts'

/**
 * A book written by hand, once an event is taken out of its century (research/century/books.md). The narrator's words stay where they are. What
 * presupposes an event that no longer happens is struck out, a date or a figure of the record that came out another way is corrected, and what
 * happens instead is told by the program between them. In a text, `[-…-]` holds what no longer holds and `[+…+]` what stands in its place.
 * The narrator says once that another hand goes on: in front of the first passage that the program tells, or of its ending.
 */
type Runs = { was: Century; now: Century }
type Look = Runs & { there: Map<string, Happening> }

export const plain = (text: string): string => text.replace(/\{~?\d+\}/g, '')
const presupposed = (text: string): number[] => [...text.matchAll(/\{~(\d+)\}/g)].map((found) => Number(found[1]))
const strike = (text: string): string => {
  const [, before, inner, after] = /^(\s*)([^]*?)(\s*)$/.exec(plain(text))!
  return inner === '' ? text : `${before}[-${inner}-]${after}`
}
/** A text as it stands once the struck parts are out and the corrections in. A line that is struck whole leaves no empty line, which would set the one above it apart (lines.ts). */
export const settled = (text: string): string => text.replace(/\n[\t ]*\[-(?:(?!-\])[^])*-\][\t ]*(?=\n|$)/g, '').replace(/\[-[^]*?-\]/g, '').replace(/\[\+([^]*?)\+\]/g, '$1').replace(/ {2,}/g, ' ')
/** The sentences of a text, each with the marks and the space behind it. */
export function sentencesOf(text: string): string[] {
  const parts = text.match(/[^]+?(?:[.!?][”’")]*(?:-\])?(?:\{~?\d+\})*(?:\s+|$)|$)/g) ?? []
  return parts.reduce<string[]>((all, part) => (/\b(No|St|Mt|Dr|Mr|Mrs)\.\s+$/.test(all[all.length - 1] ?? '') ? [...all.slice(0, -1), all[all.length - 1] + part] : [...all, part]), [])
}
const long = (text: string): number => plain(text).split(/\s+/).filter(Boolean).length

const deadly = new Set<EventType>(['interstate-end', 'nuclear-use', 'pandemic', 'hazard', 'famine', 'ai', 'ruin'])
const deep = new Set<EventType>(['slump', 'shortage'])
/** How far a year may move before its paragraph is no longer the same story. */
const near = 3
/** What became of an event: it happens as before, it can be corrected, or its sentence no longer holds. */
function fateOf({ n, look }: { n: number; look: Look }): 'same' | 'moved' | 'gone' {
  const before = look.was.events[n], after = before && look.there.get(before.key)
  // Two wars in one country, or two sides that take power there in the same year, can carry one key: they are the same only if they are about the same.
  if (!before || !after || before.type !== after.type || before.about !== after.about || before.places[0] !== after.places[0]) return 'gone'
  // The same side can win and go home, or put a government in the other's capital.
  if (before.type === 'interstate-end' && before.about !== undefined && before.detail !== after.detail) return 'gone'
  // Only the dead, and the depth of a slump or a shortage, are in a narrator's sentences. Votes and scores of democracy are not.
  const a = before.size ?? 0, b = after.size ?? 0, alike = deadly.has(before.type) ? Math.abs(a - b) <= 0.05 * Math.abs(a) : !deep.has(before.type) || Math.abs(a - b) <= 0.25 * Math.abs(a)
  if (before.year === after.year && alike) return 'same'
  const decade = (year: number): number => Math.floor(Math.min(2099, year) / 10), shift = Math.abs(before.year - after.year)
  if (shift > near || (shift > 1 && decade(before.year) !== decade(after.year))) return 'gone'
  return alike || (deadly.has(before.type) && b > a / 2 && b < a * 2) ? 'moved' : 'gone'
}

const units: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9 }
const spelled = new Map(Array.from({ length: 100 }, (_, value) => [inWords(value), value]))
const amount = /(?<![\d,.$-])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|[A-Za-z]+(?:-[a-z]+)?)( (?:thousand|million|billion)(?: people)?)?(?![\d,]*\d)/g
/** Puts a new count of people in the place of an old one, wherever a text gives it. Null when it gives none. */
function recount({ text, from, to }: { text: string; from: number; to: number }): string | null {
  let found = false
  const next = text.replace(amount, (whole: string, number: string, unit: string | undefined) => {
    const value = /^\d/.test(number) ? Number(number.replaceAll(',', '')) : spelled.get(number.toLowerCase())
    if (value === undefined || (unit === undefined && value < 1000)) return whole
    const all = value * (unit === undefined ? 1 : units[unit.trim().split(' ')[0]])
    if (Math.abs(all - from) > 0.06 * from) return whole
    found = true
    // A number in words stays in words where it can.
    const scale = unit === undefined ? 1 : units[unit.trim().split(' ')[0]], round = to / scale, words = !/^\d/.test(number) && round >= 1.95 && round < 100 && Math.abs(Math.round(round) - round) < 0.06 * round
    const next = words ? `${inWords(Math.round(round))} ${unit!.trim().split(' ')[0]}` : people(to)
    return `[-${whole.replace(/ people$/, '')}-][+${/^[A-Z]/.test(whole) ? capital(next) : next}+]${whole.endsWith(' people') ? ' people' : ''}`
  })
  return found ? next : null
}

const measures = [['safety', /safe/], ['health', /\bseventy\b(?!-)/], ['comfort', /dollars|more than twenty/], ['surroundings', /\bair\b|\bheat\b/]] as const
/** The world's figures in a text that no event stands behind: people, income, warming, the four shares and all the dead, each corrected where the record of that year gives another. */
function refigure({ text, look, years }: { text: string; look: Look; years: number[] }): string {
  const { was, now } = look, row = (run: Century, year: number): Century['world'][number] => run.world[year - run.from]
  const change = ({ whole, said, of, put }: { whole: string; said: string; of: (run: Century, year: number) => string; put: string }): string => {
    const year = years.find((entry) => entry <= was.to && of(was, entry) === said)
    const next = year === undefined ? said : of(now, year)
    return next === said ? whole : whole.replace(put, `[-${put}-][+${/^[A-Z]/.test(put) ? capital(next) : next}+]`)
  }
  return text
    .replace(/(?<![$\d.])(\d+(?:\.\d+)?) billion(?! (?:dollars|tonnes))/g, (whole: string, said: string) => change({ whole: whole, said: said, put: said, of: (run, year) => (row(run, year).pop / 1e9).toFixed(said.split('.')[1]?.length ?? 0) }))
    .replace(/(\d[\d,]*|[A-Za-z]+(?:-[a-z]+)?) dollars a day/g, (whole: string, said: string) => {
      const spoken = spelled.has(said.toLowerCase()), daily = (run: Century, year: number): number => Math.round(row(run, year).gdp / row(run, year).pop / 365)
      return /^\d/.test(said) || spoken ? change({ whole: whole, said: said.toLowerCase(), put: said, of: (run, year) => (spoken ? inWords(daily(run, year)) : daily(run, year).toLocaleString('en-US')) }) : whole
    })
    .replace(/(\d\.\d) degrees/g, (whole: string, said: string) => change({ whole: whole, said: said, put: said, of: (run, year) => row(run, year).warming.toFixed(1) }))
    .replace(/\b([A-Za-z]+(?:-[a-z]+)?|\d+)((?: people)? in (?:every|a) hundred)([^.;]*)/g, (whole: string, number: string, unit: string, rest: string) => {
      const value = /^\d/.test(number) ? Number(number) : spelled.get(number.toLowerCase())
      const kind = measures.map(([key, word]) => ({ key: key, at: rest.search(word) })).filter(({ at }) => at >= 0).sort((a, b) => a.at - b.at)[0]?.key
      if (value === undefined || kind === undefined) return whole
      const of = (run: Century, year: number): string => { const share = Math.round(100 * sharesIn({ century: run, year: year })[kind]); return /^\d/.test(number) ? String(share) : inWords(share) }
      return `${change({ whole: `${number}${unit}`, said: number.toLowerCase(), put: number, of: of })}${rest}`
    })
}

/** One text of the narrator's, with what no longer holds struck out. `all` when the whole of it goes. */
function reviseText({ text, look, years, figures }: { text: string; look: Look; /** The years whose figures it may give, the likeliest first. */ years: number[]; figures: boolean }): { text: string; all: boolean; struck: boolean } {
  const whole = { text: strike(text), all: true, struck: true }, marks = marksIn(text)
  if (marks.length > 0 && fateOf({ n: marks[0], look: look }) === 'gone') return whole
  let lost = 0
  /** The sentences since the last mark: a date in them may be that of the next one. */
  let open: string[] = []
  const done: string[] = []
  const close = (): void => { done.push(...open); open = [] }
  for (const sentence of sentencesOf(text)) {
    const own = marksIn(sentence), needs = presupposed(sentence)
    const gone = [...needs, ...own].some((n) => fateOf({ n: n, look: look }) === 'gone')
    if (gone) { lost += long(sentence); close(); done.push(strike(sentence)); continue }
    open.push(sentence.replace(/\{~\d+\}/g, ''))
    if (own.length === 0) continue
    for (const n of own) {
      const before = look.was.events[n], after = look.there.get(before.key)!
      if (before.year !== after.year) open = open.map((part) => part.replace(new RegExp(`(?<![\\d-])${before.year}(?!\\d|-\\])`, 'g'), `[-${before.year}-][+${after.year}+]`))
      if (deadly.has(before.type) && fateOf({ n: n, look: look }) === 'moved' && before.size && after.size) open = open.map((part) => recount({ text: part, from: before.size!, to: after.size! }) ?? part)
    }
    close()
  }
  close()
  // What is left of a paragraph that loses most of itself says nothing any more, unless it still tells an event.
  if (lost > 0.6 * long(text) && !done.some((part) => marksIn(part).length > 0)) return whole
  const kept = done.join('').replace(/\{(\d+)\}/g, (_, n: string) => `{${look.there.get(look.was.events[Number(n)].key)!.n}}`)
  const said = [...plain(text).matchAll(/\b(20[2-9]\d|2100)\b/g)].map((found) => Number(found[1])).reverse()
  return { text: figures ? sentencesOf(kept).map((sentence) => {
    if (sentence.startsWith('[-')) return sentence
    const near = [...plain(sentence).matchAll(/\b(20[2-9]\d|2100)\b/g)].map((found) => Number(found[1])).reverse()
    return refigure({ text: sentence, look: look, years: [...near, ...years, ...said] })
  }).join('') : kept, all: false, struck: lost > 0 }
}

/** The dead of the whole century, where a closing counts them. */
const deadIn = ({ text, look }: { text: string; look: Look }): string => {
  const last = (run: Century): number => run.world[run.world.length - 1].dead
  return Math.abs(last(look.was) - last(look.now)) <= 0.03 * last(look.was) ? text : sentencesOf(text).map((sentence) => (/^\[-|\[-/.test(sentence) || !/killed|died|dead/.test(sentence) ? sentence : (recount({ text: sentence, from: last(look.was), to: last(look.now) }) ?? sentence))).join('')
}

/** Said in front of the first passage of the program where the narrator goes on as well. */
const beside = 'The lines beside a stroke are not in this hand. They were filled in by the machine that keeps the record.'
/** What a sentence with a year in it can speak of. */
const speaks: [RegExp, EventType[]][] = [
  [/\bwar\b[^.]*\b(ended|over)\b|\bpeace\b|\bwon\b|\bceasefire\b/i, ['conflict-end', 'interstate-end', 'conflict-cool']], [/\bwar\b|\bfighting\b/i, ['war-start', 'conflict-rise', 'interstate-war']], [/\bfamine\b|\bhunger\b/i, ['famine']],
  [/\bsickness\b|\bepidemic\b|\bpandemic\b|\billness\b/i, ['pandemic']], [/\bcoup\b/i, ['coup']], [/\bslump\b/i, ['slump']], [/\bharvests? failed\b|\bshortage\b/i, ['shortage']], [/\bdegrees\b/i, ['warming']],
]
/**
 * What the narrator wrote for a change, once more against the record of that change: a year that belongs to an event is the event's own, and a count is
 * that of the year its sentence names, or of the end of its decade. Nobody has read it otherwise, so nothing is struck.
 */
export function fitted({ text, now, from, to, names }: { text: string; now: Century; from: number; to: number; names: Record<string, string> }): string {
  const year = /\b(20[2-9]\d|2100)\b/g, last = Math.min(to, now.stopped ?? now.to), around = Object.entries(names).filter(([, name]) => text.includes(name.replace(/^the /, ''))).map(([iso3]) => iso3)
  return sentencesOf(text).map((sentence) => {
    const types = speaks.find(([about]) => about.test(sentence))?.[1]
    const dated = sentence.replace(year, (said) => {
      if (!types || /billion|dollars/.test(sentence) || Number(said) < from || Number(said) > to) return said
      const found = now.events.filter((event) => types.includes(event.type) && Math.abs(event.year - Number(said)) <= near && (event.places.length === 0 || event.places.some((iso3) => around.includes(iso3)))).sort((a, b) => Math.abs(a.year - Number(said)) - Math.abs(b.year - Number(said)))[0]
      return found ? String(found.year) : said
    })
    /** A count that is true of a year of these pages stays. */
    const holds = (is: (world: Century['world'][number]) => boolean): boolean => now.world.slice(Math.max(0, from - now.from), last - now.from + 1).some(is)
    const at = [...dated.matchAll(year)].map((found) => Number(found[1])).find((entry) => entry >= now.from && entry <= last) ?? last, world = now.world[at - now.from]
    const daily = (entry: Century['world'][number]): number => Math.round(entry.gdp / entry.pop / 365)
    // A sentence on the dead or on one country does not give the figures of the world.
    if (/\b(killed|dead|died|dies|deaths?)\b/.test(dated) || Object.values(names).some((name) => new RegExp(`\\b${name.replace(/^the /, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(dated))) return dated
    return dated
      .replace(/(?<![$\d.])(\d+\.\d) billion(?! (?:dollars|tonnes))/g, (whole: string, said: string) => (holds((entry) => (entry.pop / 1e9).toFixed(1) === said) ? whole : `${(world.pop / 1e9).toFixed(1)} billion`))
      .replace(/(\d[\d,]*|[A-Za-z]+(?:-[a-z]+)?) dollars a day/g, (whole: string, said: string) => (holds((entry) => said.replaceAll(',', '') === String(daily(entry)) || said.toLowerCase() === inWords(daily(entry))) ? whole : /^\d/.test(said) ? `${daily(world).toLocaleString('en-US')} dollars a day` : spelled.has(said.toLowerCase()) ? `${/^[A-Z]/.test(said) ? capital(inWords(daily(world))) : inWords(daily(world))} dollars a day` : whole))
      .replace(/(\d\.\d) degrees/g, (whole: string, said: string) => (holds((entry) => entry.warming.toFixed(1) === said) ? whole : `${world.warming.toFixed(1)} degrees`))
  }).join('')
}

/** What the narrator wrote for this change: that of the event itself, or of one that goes in the same year because it goes. */
function writtenFor<Written>({ all, was, there, cut }: { all: Record<string, Written> | undefined; was: Century; there: Map<string, Happening>; cut: Happening }): Written | null {
  const own = all?.[cut.n]
  if (own) return own
  return Object.entries(all ?? {}).find(([n]) => { const event = was.events[Number(n)]; return event && event.year === cut.year && event.n > cut.n && !there.has(event.key) })?.[1] ?? null
}

/** What the program would tell of the altered century. What the narrator can go on telling with a corrected date is told already: it must not be told again. */
function planned({ book, was, now, words, look }: { book: Book; was: Century; now: Century; words: Words; look: Look }): Again[] {
  const eased: Century = { ...was, events: was.events.map((event) => (event && fateOf({ n: event.n, look: look }) === 'moved' ? { ...event, year: look.there.get(event.key)!.year, size: look.there.get(event.key)!.size } : event)) }
  return again({ before: book, was: eased, century: now, words: words })
}
/** The countries whose own sentences the altered book needs. */
export const placesFor = ({ book, was, now, words }: { book: Book; was: Century; now: Century; words: Words }): string[] =>
  placesOf({ choices: planned({ book: book, was: was, now: now, words: words, look: { was: was, now: now, there: new Map(now.events.map((event) => [event.key, event])) } }) })

export function revise({ book, was, now, words, cut }: { book: Book; was: Century; now: Century; words: Words; /** The key of the event taken out. */ cut: string }): Book {
  const there = new Map(now.events.map((event) => [event.key, event])), look: Look = { was: was, now: now, there: there }
  const taken = was.events.find((event) => event.key === cut)!
  const plan = planned({ book: book, was: was, now: now, words: words, look: look })
  const told = retell({ before: book, plan: plan, century: now, words: words, year: taken.year })
  const own = book.chapters.map((chapter) => {
    const years = [chapter.to, ...Array.from({ length: chapter.to - chapter.from + 1 }, (_, k) => chapter.from + k)]
    const entries = orderOf({ chapter: chapter, eventOf: (n) => was.events[n] }).map((entry): Entry => {
      const next = reviseText({ text: entry.content, look: look, years: years, figures: entry.kind === 'decade' && chapter.to >= taken.year })
      const first = was.events[marksIn(entry.content)[0]], after = next.all || !first ? undefined : there.get(first.key)
      return { ...entry, content: next.text, year: after?.year ?? entry.year, ...(next.all ? { fate: 'gone' as const } : {}) }
    })
    return { chapter: chapter, entries: entries }
  })
  const pages = writtenFor({ all: book.after, was: was, there: there, cut: taken }) ?? []
  const cited = new Set(own.flatMap(({ entries }) => entries.flatMap((entry) => marksIn(entry.content))))
  const chapters = told.chapters.map((next, k): Chapter => {
    const mine = own.find(({ chapter }) => chapter.from === next.from)
    const kept = new Set(plan[k].items.flatMap(({ texts }) => texts ?? []))
    const added = next.paragraphs.flatMap((content, at): Entry[] => (kept.has(content) ? [] : [{ ...next.set![at], id: `${next.from}-a${at}`, fate: 'added', content: content }]))
    const page = pages.find(({ from }) => from === next.from)
    /** The narrator's own words for this change. The margin has the year they name, and none where they name none. */
    const said = (written: string | undefined, id: string, year: number): Entry[] => {
      if (written === undefined) return []
      const text = fitted({ text: written, now: now, from: next.from, to: next.to, names: words.names }), named = [...text.matchAll(/\b(20[2-9]\d|2100)\b/g)].map((found) => Number(found[1])).find((entry) => entry >= next.from && entry <= next.to)
      return [{ id: `${next.from}-${id}`, year: named ?? year, places: [], kind: named === undefined ? 'decade' : 'event', fate: 'written', content: text }]
    }
    const opens = said(page?.opens, 'o', next.from), closes = said(page?.closes, 'c', next.to)
    /** What comes after the year of the narrator's last words is told after them. */
    const late = ({ year }: Entry): boolean => closes.some((entry) => entry.kind === 'event' && year > entry.year)
    if (!mine) return chapterOf({ from: next.from, to: next.to, title: page?.title ?? next.title, inWhich: page?.inWhich ?? next.inWhich, entries: [...opens, ...added.filter((entry) => !late(entry)), ...closes, ...added.filter(late)] })
    const [lead, ...rest] = mine.entries
    const fresh = added.filter((entry) => !marksIn(entry.content).slice(0, 1).some((n) => cited.has(n)))
    const all = rest.concat()
    for (const entry of fresh.filter((each) => !late(each))) {
      const at = all.findIndex((other) => other.kind !== 'small' && other.fate !== 'added' && other.year > entry.year)
      all.splice(at < 0 ? all.length : at, 0, entry)
    }
    /** A title or a subtitle. A mark at its very end is of the whole. Where one stands before that, behind a comma or before the full stop, every mark is of its own clause, and only that clause goes with it. */
    const heading = (text: string): string => {
      const clauses = /\{~?\d+\}[^{]/.test(text) ? text.match(/(?:[^,]|,(?![\s{]))+(?:,(?:\{~?\d+\})*\s*|$)/g)! : [text]
      const gone = clauses.map((clause) => presupposed(clause).some((n) => fateOf({ n: n, look: look }) === 'gone'))
      return !gone.includes(true) ? plain(text) : !gone.includes(false) ? strike(text) : clauses.map((clause, at) => { const [, lead, rest] = /^(In which )?([^]*)$/.exec(clause)!; return gone[at] ? `${lead ?? ''}${strike(rest)}` : plain(clause) }).join('')
    }
    return chapterOf({ from: next.from, to: Math.max(next.to, mine.chapter.to), title: heading(mine.chapter.title), inWhich: heading(mine.chapter.inWhich), entries: [lead, ...all, ...closes, ...fresh.filter(late)] })
  })
  // A record that now stops earlier leaves decades that nobody lived to tell.
  for (const { chapter, entries } of own) {
    if (told.chapters.some((next) => next.from === chapter.from)) continue
    const lost = entries.map((entry): Entry => (entry.fate === 'gone' ? entry : { ...entry, content: strike(settled(entry.content)), fate: 'gone' }))
    chapters.push(chapterOf({ from: chapter.from, to: chapter.to, title: strike(chapter.title), inWhich: strike(chapter.inWhich), entries: lost }))
  }
  // Where the program first goes on, that is said once: by the narrator who stops there, or for one who wrote on for this change as well.
  const turn = chapters.findIndex((chapter) => chapter.set!.some((entry) => entry.fate === 'added')), hands = turn >= 0, line = pages.length > 0 ? beside : (book.breaksOff ?? beside)
  if (hands) {
    const chapter = chapters[turn], at = chapter.set!.findIndex((entry) => entry.fate === 'added')
    chapters[turn] = { ...chapter, paragraphs: chapter.paragraphs.toSpliced(at, 0, line), set: chapter.set!.toSpliced(at, 0, { id: `${chapter.from}-t`, year: chapter.set![at].year, places: [], kind: 'decade', fate: 'written' }) }
  }
  // The first page is read before anything has happened. What gives away there an event that no longer comes is left out.
  const opening = settled(reviseText({ text: book.opening, look: look, years: [2025], figures: false }).text).trim()
  const { endings: _, breaksOff: __, after: ___, ...rest } = book
  const base: Book = { ...rest, author: 'engine', opening: opening, chapters: chapters }
  const ending = writtenFor({ all: book.endings, was: was, there: there, cut: taken })
  if (ending) {
    // An ending was written for this change: what does not fit a neighbouring one is left out, not struck.
    const closing = ending.map((text) => fitted({ text: settled(reviseText({ text: text, look: look, years: [], figures: false }).text).trim(), now: now, from: Math.max(2090, now.from), to: now.to, names: words.names })).filter(Boolean)
    return { ...base, closing: closing, ends: closing.map(() => null) }
  }
  const over = was.stopped !== now.stopped
  const last = book.closing.map((text) => { const next = over ? { text: strike(text), all: true, struck: true } : reviseText({ text: text, look: look, years: [2100], figures: true }); return { ...next, text: next.all ? next.text : deadIn({ text: next.text, look: look }) } })
  if (!last.some((entry) => entry.struck)) return { ...base, closing: last.map((entry) => entry.text), ends: last.map(() => null) }
  const off = hands ? [] : [line]
  return { ...base, closing: [...last.map((entry) => entry.text), ...off, ...told.closing], ends: [...last.map((entry) => (entry.all ? 'gone' as const : null)), ...off.map(() => 'off' as const), ...told.closing.map(() => 'added' as const)] }
}
function chapterOf({ from, to, title, inWhich, entries }: { from: number; to: number; title: string; inWhich: string; entries: Entry[] }): Chapter {
  return { from: from, to: to, title: title, inWhich: inWhich, paragraphs: entries.map((entry) => entry.content), elsewhere: [], set: entries.map(({ content: _, ...entry }) => entry) }
}
