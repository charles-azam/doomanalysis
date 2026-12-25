import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { glimpseFaults, promiseFaults } from '../../src/components/century/promise.ts'
import { speakerFaults } from '../../src/components/century/voices.ts'
import { bookFaults, keptOf, shifted, type Kept } from '../../src/model/century/book-check.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import { writtenBooks } from '../../src/model/century/published.ts'
import { tell } from '../../src/model/century/telling.ts'

/**
 * Reads the written histories against the record they tell: node --experimental-strip-types scripts/century/check-book.ts [future…]
 * A change of the engine moves the numbers of events. `book-marks.json` holds what every mark of a book stood for when the book was last read:
 * `--carry` gives each mark the new number of the same event and lists those that are gone, `--keep` stores the marks of books that have been read again.
 */
const { values: options, positionals } = parseArgs({ options: { carry: { type: 'boolean' }, keep: { type: 'boolean' } }, allowPositionals: true })
const file = 'src/data/century/book-marks.json'
const kept: Record<string, Kept> = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, Kept>) : {}
const asked = positionals.map(Number)
const setup = loadSetup({ from: 2025 }), words = loadWords()
const books = writtenBooks().filter((book) => asked.length === 0 || asked.includes(book.seed))
if (books.length < Math.max(1, asked.length)) { console.log('No such book in src/data/century/books/'); process.exitCode = 1 }
for (const book of books) {
  const run = century({ setup: setup, seed: book.seed, to: 2100 })
  if (options.carry) {
    const path = `src/data/century/books/${book.seed}.json`
    const { text, gone } = shifted({ text: readFileSync(path, 'utf8'), kept: kept[book.seed] ?? {}, century: run })
    writeFileSync(path, text)
    console.log(`${book.seed} ${book.title}: ${gone.length} marks gone${gone.map((line) => `\n  ${line}`).join('')}`)
    continue
  }
  if (options.keep) kept[book.seed] = keptOf({ text: readFileSync(`src/data/century/books/${book.seed}.json`, 'utf8'), century: run })
  const faults = [...bookFaults({ book: book, century: run, words: words, kept: kept[book.seed] }), ...promiseFaults({ book: book, run: run, data: tell({ century: run, words: words, book: book }) }), ...glimpseFaults({ book: book }), ...speakerFaults({ book: book })]
  console.log(`${book.seed} ${book.title}: ${faults.length === 0 ? 'clean' : `${faults.length} faults\n  ${faults.join('\n  ')}`}`)
  if (faults.length > 0) process.exitCode = 1
}
if (options.keep) writeFileSync(file, `${JSON.stringify(kept)}\n`)
