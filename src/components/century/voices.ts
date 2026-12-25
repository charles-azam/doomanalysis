import type { Book } from '../../model/century/book.ts'
import { linesOf } from '../../model/century/lines.ts'
import { passagesIn } from './shelf.ts'

/** The words of a line without what the page or an event taken out has put into them. */
const words = (line: string): string => line.replace(/\{~?\d+\}|\[[-+]|[-+]\]/g, '').trim()
const repliesIn = (texts: string[]): string[] => texts.flatMap((content) => linesOf({ content: content }).filter(({ voice }) => voice === 'other').map(({ text }) => words(text)))
/** The replies that one entry of `speakers` names: those of a passage, of the closing (`end`) or of another ending, by the number of its event. */
const repliesOf = ({ book, id }: { book: Book; id: string }): string[] => repliesIn(id === 'end' ? book.closing : (book.endings?.[id] ?? [passagesIn({ book: book }).get(id) ?? '']))

/** Who says each reply of a book that more than one person answers in, by the words of the line: the same on its pages, on a new last page and in a glance at one. */
export function speakersOf({ book }: { book: Book }): Map<string, string> {
  return new Map(Object.entries(book.speakers ?? {}).flatMap(([id, names]) => repliesOf({ book: book, id: id }).map((line, k): [string, string] => [line, names[k] ?? names[names.length - 1]])))
}
/** The name to print before each line of one scene: where somebody speaks for the first time, or after somebody else. */
export function namedIn({ lines, speakers }: { lines: { voice: string; text: string }[]; speakers: Map<string, string> }): (string | null)[] {
  let last: string | null = null
  return lines.map(({ voice, text }) => {
    const name: string | null = voice === 'other' ? (speakers.get(words(text).replace(/^… /, '')) ?? null) : null
    if (name === null || name === last) return null
    last = name
    return name
  })
}
/** Which replies have no name, or more names than there are replies, in a book that names them. */
export function speakerFaults({ book }: { book: Book }): string[] {
  if (book.speakers === undefined) return []
  const own = [...passagesIn({ book: book })].filter(([id]) => !id.startsWith('end-')).map(([id]) => id), all = ['end', ...Object.keys(book.endings ?? {}), ...own]
  return [
    ...all.flatMap((id) => { const replies = repliesOf({ book: book, id: id }).length, names = book.speakers![id]?.length ?? 0; return replies === names ? [] : [`speakers ${id}: ${names} names for ${replies} replies`] }),
    ...Object.keys(book.speakers).filter((id) => !all.includes(id)).map((id) => `speakers ${id}: the book has no such passage`),
  ]
}
