import assert from 'node:assert/strict'
import { test } from 'node:test'
import { write, type Book } from '../src/model/century/book.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { seats, wordings } from '../src/model/century/offices.ts'
import { chiefOf, planOf } from '../src/model/century/plan.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { whyAtFirst } from '../src/model/century/steps.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords()
const run = (seed: number): Century => century({ setup: setup, seed: seed, to: 2100 })
const sample = Array.from({ length: Number(process.env.CENTURY_TOLD ?? 60) }, (_, k) => run(1 + 89 * k))
const bare = (text: string): string => text.replace(/\{\d+\}/g, '')
const marksIn = (text: string): number[] => [...text.matchAll(/\{(\d+)\}/g)].map((found) => Number(found[1]))
/** The passages of a book, each with all its paragraphs. */
const passagesOf = (book: Book): Map<string, string> => { const all = new Map<string, string>(); for (const chapter of book.chapters) chapter.paragraphs.forEach((text, k) => { const { id } = chapter.set![k]; all.set(id, [all.get(id), text].filter(Boolean).join(' ')) }); return all }
const lengthOf = (text: string): number => bare(text).split(/\s+/).length

test('the event of the title has the longest passage, and the three deadliest events have one each', () => {
  let longest = 0
  for (const record of sample) {
    const plan = planOf({ century: record, words: words }), book = write({ century: record, words: words }), passages = passagesOf(book), chief = chiefOf({ plan: plan }), what = `future ${record.seed}`
    assert.ok(chief !== undefined && passages.has(chief.id), `${what}: the event of the title is not told`)
    const own = lengthOf(passages.get(chief.id)!), others = [...passages].filter(([id]) => id !== chief.id).map(([, text]) => lengthOf(text))
    longest += Number(own >= Math.max(...others))
    assert.ok(own >= 45, `${what}: ${own} words on ${chief.id}`)
    // A great death that no passage tells is never heavier than the third of those that are told.
    const items = plan.chapters.flatMap((chapter) => chapter.items).filter(({ role }) => role !== 'line' && role !== 'office'), third = [...items].sort((a, b) => b.dead - a.dead)[2]?.dead ?? 0, told = new Set([...passages.values()].flatMap(marksIn))
    // A lesser strike in the war that a passage tells may stand in the list of the chapter instead.
    const listed = new Set(book.chapters.flatMap((chapter) => chapter.elsewhere).flatMap(marksIn)), counted = new Set(items.flatMap(({ arc }) => (arc ? [arc, ...arc.allies] : [])).flatMap(({ struck }) => (struck && listed.has(struck.n) ? [struck.n] : [])))
    const single = record.events.filter((event) => ['pandemic', 'nuclear-use', 'hazard'].includes(event.type) && event.year <= (record.stopped ?? record.to) && (event.size ?? 0) >= 2e5)
    for (const event of single) assert.ok(told.has(event.n) || counted.has(event.n) || (event.size ?? 0) <= third * 1.001, `${what}: ${event.key} killed ${event.size} and is not told`)
  }
  assert.ok(longest >= 0.8 * sample.length, `${longest} of ${sample.length}`)
})

test('no war between two states is told or listed without the reason that the record gives', () => {
  const plainly = (text: string): string => bare(text).replace(/,? ?(?:in |since |before |until )?\b20\d\d\b/g, '')
  let wars = 0
  for (const record of sample) {
    const book = write({ century: record, words: words }), passages = passagesOf(book)
    const why = (event: Happening): string | null => whyAtFirst({ century: record, event: event, words: words })?.text ?? null
    for (const line of book.chapters.flatMap((chapter) => chapter.elsewhere)) {
      const [first] = marksIn(line).map((n) => record.events[n])
      if (!/\bwar between\b/.test(line) || first === undefined || !['interstate-war', 'interstate-rise'].includes(first.type)) continue
      const reason = why(first)
      wars++
      if (reason !== null) assert.ok(plainly(line).includes(plainly(reason).slice(0, 40)), `future ${record.seed}: ${line} / ${reason}`)
    }
    for (const [id, text] of passages) if (/^war:pair/.test(id)) { wars++; assert.ok(lengthOf(text) > 20, `future ${record.seed}: ${text}`) }
  }
  assert.ok(wars > sample.length / 2, `${wars} wars`)
})

test('every teller can tell every century: one that stops in 2030, one of a great death, and one that reaches the end', () => {
  assert.equal(seats.length % wordings, 0)
  assert.ok(seats.filter(({ speaks }) => speaks).length >= 14)
  const records = [623, 20, 3, 32, 66].map(run)
  assert.deepEqual(records.map(({ stopped }) => stopped !== null), [true, true, true, true, false])
  for (const record of records) for (const { iso3 } of seats) {
    const book = write({ century: record, words: words, telling: { seat: iso3, turn: 0, without: new Set<string>() } }), text = [book.opening, ...passagesOf(book).values(), ...book.closing].map(bare).join('\n'), what = `future ${record.seed} told by ${iso3}`
    assert.doesNotMatch(text, /undefined|NaN|\{[a-z]/, what)
    assert.ok(book.opening !== '' && book.closing.length === 1 && book.closing[0] !== '', what)
    // What a teller claims of the length of the time holds in a record that stops, and nobody speaks of a year after it.
    if (record.stopped === null) continue
    assert.doesNotMatch(text, /seventy-five years|(?:the whole of the|a whole|for a) century|end of the century/i, what)
    for (const [year] of text.matchAll(/\b2[01]\d\d\b/g)) assert.ok(Number(year) <= record.stopped, `${what}: ${year}`)
  }
})

