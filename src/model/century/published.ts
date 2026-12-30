import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import type { Book } from './book.ts'
import { century } from './engine.ts'
import { idleOf, type Idle } from './idle.ts'
import { loadSetup, loadWords } from './load.ts'
import type { Century, Setup } from './setup.ts'
import { tell, type BookData } from './telling.ts'
import type { Words } from './words.ts'

/** The histories written out in full: one file for each, named by the number of its future. */
const folder = pathToFileURL(`${process.cwd()}/src/data/century/books/`)
export function writtenBooks(): Book[] {
  return existsSync(folder) ? readdirSync(folder).filter((file) => /^\d+\.json$/.test(file)).map((file) => JSON.parse(readFileSync(new URL(file, folder), 'utf8')) as Book) : []
}
let known: { setup: Setup; words: Words } | null = null
/** Plays the future a book tells, from the committed data, and joins the two. */
export function published({ seed }: { seed: number }): { data: BookData; run: Century; idle: Idle[]; setup: Setup } {
  known ??= { setup: loadSetup({ from: 2025 }), words: loadWords() }
  const { idle, watch } = idleOf({ setup: known.setup }), run = century({ setup: known.setup, seed: seed, to: 2100, watch: watch })
  return { data: tell({ century: run, words: known.words, book: writtenBooks().find((book) => book.seed === seed) }), run: run, idle: idle, setup: known.setup }
}
