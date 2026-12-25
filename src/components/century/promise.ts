import type { Book } from '../../model/century/book.ts'
import { inWords, people } from '../../model/century/measure.ts'
import type { Century } from '../../model/century/setup.ts'
import type { BookData } from '../../model/century/telling.ts'
import { glimpseOf } from './ends.ts'
import { bare, marksIn } from './passages.ts'
import { deadOf } from './tolls.ts'

/** What the record holds that the promise of a book may give. */
type Held = { run: Century; data: Pick<BookData, 'world' | 'dead' | 'stops'> }

/** The figures of a promise: what is said, its number and its unit. */
const figures = /(\$?\d+(?:,\d{3})*(?:\.\d+)?)(?: (million|billion))?/g
/**
 * What no longer holds in the promise of a written book (book.ts), each fault with the figure and what the record has instead. The events that the marks
 * of the promise name are where its counts of the dead and its years come from.
 */
export function promiseFaults({ book, run, data }: Held & { book: Book }): string[] {
  if (book.promise === undefined) return ['promise is missing']
  const text = bare(book.promise), events = marksIn(book.promise).map((n) => run.events[n]), at = data.stops === null ? 75 : data.stops - 2025
  if (events.some((event) => event === undefined)) return ['promise: it marks an event that the record does not have']
  const dead = events.map((event) => deadOf({ event: event, run: run, book: book })), living = (k: number): number => run.world[k].pop
  const counts = [...dead, dead.reduce((sum, count) => sum + count, 0), data.dead, living(at), living(at - 1)].map(people)
  const years = [2100, data.stops, ...events.map((event) => event.year)], income = `$${Math.round(data.world.income[at] / 365).toLocaleString('en-US')}`
  const own = bare([book.opening, ...book.chapters.flatMap((chapter) => [...chapter.paragraphs, ...chapter.elsewhere]), ...book.closing].join(' ')).split(/[\s“”‘’().,;:?!]+/)
  const faults = [...text.matchAll(figures)].flatMap(([said, figure, unit]): string[] => {
    if (figure.startsWith('$')) return figure === income ? [] : [`promise: “${figure}”, and the record ends on ${income} a day each`]
    if (unit === undefined && /^(20[2-9]\d|2100)$/.test(figure)) return years.includes(Number(figure)) ? [] : [`promise: “${figure}” is not the year of an event it marks (${events.map((event) => event.year).join(', ')})`]
    // Any other number is one of the book's own, such as how many telephones it rings.
    if (unit === undefined && !figure.includes(',')) return own.includes(figure) ? [] : [`promise: “${figure}” does not stand in the book`]
    return counts.includes(said) ? [] : [`promise: “${said}” is not in the record, which has ${[...new Set(counts)].join(', ')}`]
  })
  const words = text.split(/\s+/).length, expect = ({ found, is, of }: { found: RegExp; is: string; of: string }): void => { const said = found.exec(text)?.[1].toLowerCase(); if (said !== undefined && said !== is) faults.push(`promise: “${said}” ${of}, and in the record it is ${is}`) }
  if (words < 15 || words > 36) faults.push(`promise: ${words} words, 15 to 36 wanted`)
  expect({ found: /one person in ([\w-]+)/, is: inWords(Math.round(living(at - 1) / living(at))), of: 'for one person left' })
  expect({ found: /by (\w+) degrees/, is: inWords(Math.round(data.world.warming[at])), of: 'degrees' })
  expect({ found: /\b(two|three|four|five|six) pandemics/i, is: inWords(events.filter((event) => event.type === 'pandemic').length), of: 'pandemics' })
  for (const { said, type } of [{ said: 'No pandemic', type: 'pandemic' }, { said: 'no nuclear weapon', type: 'nuclear-use' }]) {
    const event = run.events.find((entry) => entry.type === type)
    if (text.includes(said) && event !== undefined) faults.push(`promise: “${said}”, and there is one in ${event.year}`)
  }
  return faults
}
/** Which endings of a book have no glimpse, or one that names words its page does not have. */
export function glimpseFaults({ book }: { book: Book }): string[] {
  const pages: Record<string, string[]> = { own: book.closing, ...book.endings }, glimpses = book.glimpses ?? {}
  return [
    ...Object.entries(pages).flatMap(([n, page]) => (glimpses[n] === undefined ? [`glimpse ${n} is missing`] : glimpses[n].filter((cue) => glimpseOf({ page: page, cues: [cue] }) === null).map((cue) => `glimpse ${n}: its page does not have “${cue}”`))),
    ...Object.keys(glimpses).filter((n) => pages[n] === undefined).map((n) => `glimpse ${n}: the book has no such ending`),
  ]
}
