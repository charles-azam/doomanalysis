import { decadesOf, type Book } from './book.ts'
import { inOneLine, linesOf } from './lines.ts'
import { canCut } from './notes.ts'
import type { Century } from './setup.ts'
import type { Words } from './words.ts'
import { joinsIn } from './joins.ts'

/** A text without its marks: `{12}` stands behind an event, `{~12}` says that the sentence presupposes one. */
const bare = (text: string): string => text.replace(/\{~?\d+\}/g, '')
const wordsIn = (text: string): number => bare(text).split(/\s+/).filter(Boolean).length
const marksIn = (text: string): number[] => [...text.matchAll(/\{(\d+)\}/g)].map((found) => Number(found[1]))
const sentences = (text: string): string[] => bare(text).split(/(?<=[.!?][”’"]?)\s+/).map((part) => part.trim()).filter((part) => wordsIn(part) >= 7)
const banned = [/\bironically\b/i, /testament to/i, /little did/i, /not only\b/i, /\bsimulat/i, /\bthe engine\b/i, / [–—-] /, /—/, /\bin the end\b/i, /\bneedless to say\b/i, /\bit turned out\b/i]

/** What each mark of a book stood for when the book was last read: the key of its event, its kind, its year, and what it was about, such as which divide broke into war. */
export type Kept = Record<string, [key: string, type: string, year: number, about: string]>
const numbered = (text: string): number[] => [...new Set([...[...text.matchAll(/\{~?(\d+)\}/g)].map((found) => Number(found[1])), ...Object.keys((JSON.parse(text) as Book).endings ?? {}).map(Number)])].sort((a, b) => a - b)
export function keptOf({ text, century }: { text: string; century: Century }): Kept {
  return Object.fromEntries(numbered(text).flatMap((n) => { const event = century.events[n]; return event ? [[String(n), [event.key, event.type, event.year, event.about ?? '']]] : [] }))
}
/** The same book with every mark on the event it stood for. A mark whose event no longer happens gets a number above 900,000, which no record holds. */
export function shifted({ text, kept, century }: { text: string; kept: Kept; century: Century }): { text: string; gone: string[] } {
  const now = new Map(century.events.map((event) => [`${event.type}|${event.key}`, event.n]))
  const turn = new Map(Object.entries(kept).map(([n, [key, type]]) => [n, now.get(`${type}|${key}`) ?? 900_000 + Number(n)]))
  const moved = text.replace(/\{(~?)(\d+)\}/g, (_, tilde: string, n: string) => `{${tilde}${turn.get(n) ?? 900_000 + Number(n)}}`)
    .replace(/"(\d+)"(\s*:\s*\[)/g, (whole, n: string, rest: string) => (turn.has(n) ? `"${turn.get(n)}"${rest}` : whole))
  return { text: moved, gone: [...turn].filter(([, to]) => to >= 900_000).map(([n, to]) => `{${to}} ${kept[n].join(' ')}`) }
}

/** Every run of nine words in a text, in small letters and without signs. */
const runs = (text: string): string[] => {
  const all = bare(text.toLowerCase()).replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean)
  return all.slice(8).map((_, at) => all.slice(at, at + 9).join(' '))
}

/** What is wrong with a written history, against the record it tells (research/century/books.md). */
export function bookFaults({ book, century, words, kept }: { book: Book; century: Century; words: Words; kept?: Kept }): string[] {
  const faults: string[] = [], decades = decadesOf({ century: century })
  const say = (condition: boolean, fault: string): void => { if (condition) faults.push(fault) }
  const length = (text: string, low: number, high: number, where: string): void => { const count = wordsIn(text); say(count < low || count > high, `${where}: ${count} words, ${low} to ${high} wanted`) }
  for (const [n, [key, type, year, about]] of Object.entries(kept ?? {})) {
    const event = century.events[Number(n)], same = event?.key === key && event.type === type
    say(!same, `{${n}} stood for ${type} ${key} of ${year} when the book was last read, and does not now`)
    say(same && (event.about ?? '') !== about, `{${n}} was about ${about} when the book was last read, and is about ${event?.about} now`)
  }
  say(book.seed !== century.seed, `the book tells future ${book.seed}, the record is ${century.seed}`)
  say(book.author !== 'claude', 'author must be "claude"')
  say(!book.by, 'by is missing')
  say(wordsIn(book.title) > 7 || book.title.includes(':'), 'title: seven words at most, no colon')
  length(book.opening, 60, 110, 'opening')
  say(marksIn(book.opening).length > 0, 'opening: no marks here')
  say(book.chapters.length !== decades.length, `${book.chapters.length} chapters, ${decades.length} wanted`)
  book.chapters.forEach((chapter, at) => {
    const name = `${chapter.from}–${chapter.to}`
    say(chapter.from !== decades[at]?.[0] || chapter.to !== decades[at]?.[1], `chapter ${at + 1}: wrong years ${name}`)
    say(!chapter.inWhich.startsWith('In which '), `${name}: inWhich must begin with “In which ”`)
    // The decade of a catastrophe may take the room it needs.
    const most = century.events.some((event) => event.year >= chapter.from && event.year <= chapter.to && (event.size ?? 0) > 1e7 && ['pandemic', 'nuclear-use', 'ai', 'ruin', 'interstate-end'].includes(event.type)) ? 10 : 7
    say(chapter.paragraphs.length < 4 || chapter.paragraphs.length > most, `${name}: ${chapter.paragraphs.length} paragraphs, 4 to ${most} wanted`)
    say(chapter.elsewhere.length > 5, `${name}: ${chapter.elsewhere.length} small things, 5 at most`)
    say(marksIn(chapter.paragraphs[0] ?? '').length > 0, `${name}: the first paragraph carries no mark`)
    let before = 0
    const shortest = chapter.paragraphs.slice(1).reduce((least, text) => (wordsIn(text) < wordsIn(least) ? text : least), chapter.paragraphs[1] ?? '')
    chapter.paragraphs.forEach((text, k) => {
      const where = `${name}, paragraph ${k + 1}`
      // One paragraph of a chapter may be very short.
      length(text, k === 0 ? 20 : text === shortest ? 8 : 40, 120, where)
      if (k === 0) return
      const first = century.events[marksIn(text)[0] ?? -1]
      say(!first, `${where}: no mark of an event`)
      if (!first) return
      say(first.year < chapter.from || first.year > chapter.to, `${where}: its first mark is an event of ${first.year}`)
      say(first.year < before, `${where}: ${first.year} comes after ${before}`)
      before = first.year
    })
    chapter.elsewhere.forEach((text, k) => {
      const where = `${name}, small thing ${k + 1}`
      length(text, 10, 60, where)
      const first = century.events[marksIn(text)[0] ?? -1]
      say(!first || first.year < chapter.from || first.year > chapter.to, `${where}: ${first ? `its mark is an event of ${first.year}` : 'no mark of an event'}`)
    })
  })
  say(book.closing.length < 3 || book.closing.length > 4, `closing: ${book.closing.length} paragraphs, 3 or 4 wanted`)
  // The endings for a century without one of its events, and the line that hands the closing over.
  const endings = Object.entries(book.endings ?? {})
  for (const [n, paragraphs] of endings) {
    const event = century.events[Number(n)]
    say(!event, `ending ${n}: the record has no event ${n}`)
    say(event !== undefined && !canCut({ event: event }), `ending ${n}: this event cannot be taken out`)
    say(paragraphs.length < 3 || paragraphs.length > 4, `ending ${n}: ${paragraphs.length} paragraphs, 3 or 4 wanted`)
    say(paragraphs.some((text) => new RegExp(`\\{~?${n}\\}`).test(text)), `ending ${n}: it cannot rest on the event that is gone`)
  }
  // The narrator's own pages for decades that only exist without an event.
  const pages = Object.entries(book.after ?? {}).flatMap(([n, all]) => all.map((page) => ({ n: n, page: page })))
  for (const { n, page } of pages) {
    const where = `after ${n}, ${page.from}`, event = century.events[Number(n)]
    say(!event || !canCut({ event: event }) || page.from + 9 < event.year, `${where}: no decade that event ${n} closes`)
    for (const text of [page.opens, page.closes]) if (text !== undefined) length(text, 30, 130, where)
  }
  // The lead is the book's own, and the short reading a reading.
  const all = [book.opening, ...book.chapters.flatMap((chapter) => [...chapter.paragraphs, ...chapter.elsewhere]), ...book.closing].map((text) => inOneLine(bare(text)))
  say(!book.lead, 'lead is missing')
  if (book.lead) { length(book.lead, 15, 65, 'lead'); say(!all.some((text) => text.includes(book.lead!)), 'lead: these words do not stand together in the book') }
  if (book.people) {
    const text = [book.by ?? '', ...all].join(' ').toLowerCase()
    length([...book.people.flatMap(({ who, is }) => [who, is]), book.voices ?? ''].join(' '), 15, 65, 'people')
    for (const { who } of book.people) for (const name of who.replace(/’s\b/g, '').split(/, | and /)) say(name.split(' ').some((word) => !text.includes(word.toLowerCase())), `people: the book has no ${name}`)
  }
  const passages = new Map([...book.chapters.flatMap((chapter) => [...chapter.paragraphs.map((text, k): [string, string] => [`${chapter.from}-${k}`, text]), ...chapter.elsewhere.map((text, k): [string, string] => [`${chapter.from}-e${k}`, text])]), ...book.closing.map((text, k): [string, string] => [`end-${k}`, text])])
  say(!book.short, 'short is missing')
  if (book.short) {
    const count = book.short.reduce((sum, id) => sum + wordsIn(passages.get(id) ?? ''), wordsIn(book.opening))
    for (const id of book.short) say(!passages.has(id), `short: the book has no passage ${id}`)
    say(count < 850 || count > 1650, `short: ${count} words, 850 to 1650 wanted`)
    say(!book.short.some((id) => id.startsWith('end-')), 'short: it must hold a part of the closing')
    for (const from of book.titled ?? []) say(!book.short.some((id) => id.startsWith(`${from}-`)), `titled: the short reading holds nothing of ${from}`)
    for (const [id, [from]] of Object.entries(book.joins ?? {})) say(!book.short.includes(id) || joinsIn({ content: passages.get(id) ?? '', from: from }) !== 1 || /[{}]/.test(from), `joins: “${from}” does not stand once in ${id}, holds a mark, or the short reading leaves it out`)
  }
  for (const chapter of book.chapters) if (chapter.order) {
    const own = [...chapter.paragraphs.map((_, k) => String(k)), ...chapter.elsewhere.map((_, k) => `e${k}`)]
    say([...chapter.order].sort().join() !== own.sort().join(), `${chapter.from}: order must name every passage of the chapter once`)
  }
  // A line that is set apart is the head of a letter, not a paragraph.
  for (const text of [...book.chapters.flatMap((chapter) => [...chapter.paragraphs, ...chapter.elsewhere]), ...book.closing]) for (const line of linesOf({ content: text })) say(line.voice === 'head' && wordsIn(line.text) > 24, `“${text.slice(0, 50)}…”: a head of ${wordsIn(line.text)} words`)
  if (book.breaksOff !== undefined) say(sentences(book.breaksOff).length !== 1 || wordsIn(book.breaksOff) > 40 || bare(book.breaksOff) !== book.breaksOff, 'breaksOff: one sentence of at most 40 words, without a mark')
  const main = [book.opening, ...book.chapters.flatMap((chapter) => [chapter.title, chapter.inWhich, ...chapter.paragraphs, ...chapter.elsewhere]), ...book.closing]
  const texts = [...main, ...endings.flatMap(([, paragraphs]) => paragraphs), ...pages.flatMap(({ page }) => [page.opens, page.closes].filter((text) => text !== undefined)), ...(book.breaksOff === undefined ? [] : [book.breaksOff])]
  const given = new Set([...Object.values(words.local).flatMap((telling) => [...Object.values(telling.divides).flatMap((divide) => [...divide.war, divide.fight, divide.peace, divide.fades]), ...telling.coup, ...telling.uprising, ...telling.falls, ...telling.rises, ...telling.slump, ...Object.values(telling.threads)]), ...[words.technologies, words.hazards, words.scheduled].flatMap((told) => Object.values(told).flatMap((entry) => [entry.headline, entry.aside]))].filter((text): text is string => typeof text === 'string').flatMap(sentences))
  const taken = new Set([...given].flatMap(runs))
  const seen = new Set<string>(), titles = new Set(book.chapters.map((chapter) => chapter.title)), subtitles = new Set(book.chapters.map((chapter) => chapter.inWhich))
  texts.forEach((text, at) => {
    const short = `“${text.slice(0, 50)}…”`
    for (const mark of marksIn(text)) say(!century.events[mark], `${short}: the record has no event ${mark}`)
    for (const found of text.matchAll(/\{~(\d+)\}/g)) say(!century.events[Number(found[1])], `${short}: the record has no event ${found[1]}`)
    // A title has no full stop, and may still presuppose an event. In a subtitle each clause may, the last before the full stop (revise.ts).
    for (const loose of text.matchAll(/(^|[^.!?”’"}])\{(~?\d+)\}/g)) say(!((titles.has(text) || (subtitles.has(text) && (loose[1] === ',' || /\}\.$/.test(text)))) && loose[2].startsWith('~')), `${short}: mark ${loose[2]} does not follow the end of a sentence`)
    for (const pattern of banned) say(pattern.test(text), `${short}: ${pattern.source}`)
    const years = new Set(marksIn(text).map((mark) => century.events[mark]?.year))
    if (years.size > 0) for (const found of bare(text).matchAll(/\b(20[2-9]\d|2100)\b/g)) say(Number(found[1]) > 2026 && !years.has(Number(found[1])), `${short}: ${found[1]} is not the year of an event it marks`)
    for (const sentence of sentences(text)) {
      // An ending takes the place of the closing, and may keep sentences of it.
      say(at < main.length && seen.has(sentence), `said twice: “${sentence}”`)
      say(given.has(sentence), `copied from the material: “${sentence}”`)
      seen.add(sentence)
    }
    const copied = runs(text).find((run) => taken.has(run))
    say(copied !== undefined, `${short}: nine words in a row from the material: “${copied}”`)
  })
  return faults
}
