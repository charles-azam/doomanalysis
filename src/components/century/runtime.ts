import type { Setup } from '../../model/century/setup.ts'
import type { Words } from '../../model/century/words.ts'

/** The engine in the reader's browser: its data is fetched once, when somebody first asks for another future. */
let setup: Promise<Setup> | null = null
let words: Promise<Words> | null = null
export function engineData(): Promise<Setup> {
  setup ??= fetch('/century/engine.json').then((answer) => answer.json() as Promise<Setup>)
  return setup
}
export function wordData(): Promise<Words> {
  words ??= fetch('/century/words.json').then((answer) => answer.json() as Promise<Words>)
  return words
}
