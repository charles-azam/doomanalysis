import type { Book } from '../../model/century/book.ts'
import { inOneLine, linesOf } from '../../model/century/lines.ts'
import { sentencesOf } from '../../model/century/revise.ts'
import { homes } from './homes.ts'
import { bare } from './passages.ts'

/** The letters of a description that the preview of a link still shows. */
const room = 150
/** A first sentence shorter than this takes the next one with it, however long. */
const thin = 60
/** The longest description a page may have (src/integrations/page-heads.ts). */
const most = 159
/** What a shared link shows of a history: its own first sentences, as the first page prints them, whole. A book without a lead gives those of its opening, after the line that says where and when it was written. Where the first sentence alone is too long, the line that says who speaks and of what. */
export function previewOf({ book }: { book: Pick<Book, 'seed' | 'lead' | 'opening'> }): string {
  const text = book.lead ?? linesOf({ content: book.opening }).filter(({ voice }) => voice !== 'head').map((line) => line.text).join(' ')
  const sentences = sentencesOf(inOneLine(bare(text))).map((sentence) => sentence.trim()).filter(Boolean)
  const said = sentences.reduce((all, sentence) => (all.length >= thin && all.length + 1 + sentence.length > room ? all : `${all} ${sentence}`.trim()), '')
  return said.length > most && homes[book.seed] ? homes[book.seed].says : said
}
