import { write } from '../../src/model/century/book.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'

/** Prints the book of one future: node --experimental-strip-types scripts/century/read.ts 7 */
const book = write({ century: century({ setup: loadSetup({ from: 2025 }), seed: Number(process.argv[2] ?? 1), to: 2100 }), words: loadWords() })
console.log(`# ${book.title}\n\n${book.opening}\n`)
for (const chapter of book.chapters) console.log(`## ${chapter.from}–${chapter.to} · ${chapter.title}\n*${chapter.inWhich}*\n\n${chapter.paragraphs.join('\n\n')}\n\n${chapter.elsewhere.map((line) => `- ${line}`).join('\n')}\n`)
console.log(book.closing.join('\n'))
