import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { figure, unused } from './guide-figures.ts'
import { uncovered } from './typed.ts'

/**
 * Writes into research/century/engine.md and next.md, into the texts of the method page (src/data/century/method.ts) and into the limits of the past starts (src/model/century/limits.ts) every number that comes from a file the engine reads or from its code.
 * A number stands between two HTML comments, which no reader sees: <!--=rates.growth.world.carry:3-->0.196<!--/-->. The key is a path into a file
 * or a name of guide-figures.ts, then the form: digits after the point, % for a share, p for a share in points. A table or a formula has its two marks on lines of their own.
 * Add a number by typing an empty pair of marks and running the script.
 *
 * node --experimental-strip-types scripts/century/guide.ts            after any new result file; then replay.ts --words, which prints the limits in replay.md
 * node --experimental-strip-types scripts/century/guide.ts --check    writes nothing, lists what is out of date and fails (also tests/century-guide.test.ts)
 */
/** The two that a reader opens as Markdown. */
const notes = ['research/century/engine.md', 'research/century/next.md'], files = [...notes, 'src/data/century/method.ts', 'src/model/century/limits.ts']
const marks = /<!--=(.+?)-->([\s\S]*?)<!--\/-->/g
/** Stands where a result file does not hold the figure yet. */
const waiting = '…'

type Stale = { key: string; line: number; had: string; now: string }
export type Filled = { text: string; stale: Stale[]; missing: string[]; keys: ReadonlySet<string> }

/** The text with every marked figure as `figureOf` gives it, what changed, and what no file holds yet. */
export function fill({ text, figureOf }: { text: string; figureOf: (entry: { key: string }) => string | null }): Filled {
  const stale: Stale[] = [], missing: string[] = [], keys = new Set<string>(), known = new Map<string, string | null>()
  const filled = text.replace(marks, (mark: string, key: string, had: string, at: number) => {
    if (!known.has(key)) known.set(key, figureOf({ key: key }))
    const value = known.get(key) ?? null
    keys.add(key)
    if (value === null) missing.push(key)
    const now = value ?? waiting, body = had.startsWith('\n') ? `\n\n${now}\n\n` : now
    if (body !== had) stale.push({ key: key, line: text.slice(0, at).split('\n').length, had: had.trim(), now: now })
    return `<!--=${key}-->${body}<!--/-->`
  })
  return { text: filled, stale: stale, missing: missing, keys: keys }
}

/** Places where Markdown would show a mark, or take the line after it for HTML. */
export function misplaced({ text }: { text: string }): string[] {
  const found: string[] = []
  let block = false, fence = false
  for (const [k, line] of text.split('\n').entries()) {
    const say = (what: string): void => { found.push(`line ${k + 1}: ${what}`) }
    if (line.startsWith('```')) fence = !fence
    const alone = /^<!--=.+?-->$/.test(line), end = line === '<!--/-->'
    if (alone || end) {
      if (alone === block) say(alone ? 'a block starts inside another' : 'a block ends that never started')
      block = alone
      continue
    }
    if (!line.includes('<!--')) continue
    if (fence || /^ {4}/.test(line)) say('a mark inside code is shown to the reader')
    if (block) say('a mark inside a block is lost at the next run')
    if (/^\s*(?:[-*] |\d+\. )?<!--/.test(line)) say('a mark that starts a line or an item turns the line into HTML')
    if ((line.match(/<!--=/g) ?? []).length !== (line.match(/<!--\/-->/g) ?? []).length) say('a mark without its end')
    // A figure may carry its own backticks: those are taken out with the mark before the pairs are read.
    const spans = line.replace(/<!--=.+?-->.*?<!--\/-->/g, (mark) => (mark.includes('`') ? '' : mark)).match(/`[^`]*`/g) ?? []
    if (spans.some((span) => span.includes('<!--'))) say('a mark between backticks is shown to the reader')
  }
  if (block) found.push('the last block has no end')
  return found
}
/** Everything that keeps the guide and the texts of the pages from being true and complete. */
export function wrong(): string[] {
  const read = files.map((file) => ({ file: file, text: readFileSync(file, 'utf8') })), filled = read.map(({ file, text }) => ({ file: file, ...fill({ text: text, figureOf: figure }) }))
  const keys = new Set(filled.flatMap((entry) => [...entry.keys]))
  return [
    ...filled.flatMap(({ file, stale }) => stale.map(({ key, line, had, now }) => `${file} line ${line}, ${key}: ${now.includes('\n') || had.includes('\n') ? 'the table is out of date' : `${had || 'nothing'} should be ${now}`}`)),
    // The pages take the marks out, so only the notes show a mark that stands in the wrong place.
    ...read.filter(({ file }) => notes.includes(file)).flatMap(({ file, text }) => misplaced({ text: text }).map((what) => `${file} ${what}`)), ...uncovered().map(({ line, number, text: code }) => `engine.ts line ${line}: ${number} is in no row of scripts/century/typed.ts: ${code}`),
    ...filled.flatMap(({ file, missing }) => [...new Set(missing)].map((key) => `${file}: no file holds ${key} yet. Run ensemble.ts and replay.ts first`)),
    ...unused({ keys: keys }).map((key) => `guide-figures.ts makes ${key}, which none of them shows`),
  ]
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const problems = wrong()
    if (problems.length > 0) {
      console.error(`Out of date. Run scripts/century/guide.ts.\n${problems.join('\n')}`)
      process.exit(1)
    }
    console.log(`${files.join(', ')} agree with the files and the code.`)
  } else {
    for (const file of files) {
      const { text, stale, missing } = fill({ text: readFileSync(file, 'utf8'), figureOf: figure })
      writeFileSync(file, text)
      console.log(`${file}: ${stale.length} figures changed.${missing.length > 0 ? ` Not in the files yet, run ensemble.ts and replay.ts first: ${missing.join(', ')}.` : ''}`)
    }
    const left = wrong()
    if (left.length > 0) {
      console.error(left.join('\n'))
      process.exit(1)
    }
  }
}
