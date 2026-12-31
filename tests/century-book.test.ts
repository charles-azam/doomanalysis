import assert from 'node:assert/strict'
import { test } from 'node:test'
import marks from '../src/data/century/book-marks.json' with { type: 'json' }
import futures from '../src/data/century/futures.json' with { type: 'json' }
import shelf from '../src/data/century/shelf.json' with { type: 'json' }
import { again, decadesOf, owedTo, retell, write, type Book } from '../src/model/century/book.ts'
import { bookFaults, type Kept } from '../src/model/century/book-check.ts'
import { century } from '../src/model/century/engine.ts'
import { generalFaults } from '../src/model/century/local.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { canCut } from '../src/model/century/notes.ts'
import { frameOf, frames } from '../src/model/century/offices.ts'
import { writtenBooks } from '../src/model/century/published.ts'
import type { Century } from '../src/model/century/setup.ts'
import { cited, tell, unpack } from '../src/model/century/telling.ts'
import { faultsOf } from './century-text-reader.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords()
const run = ({ seed, without, whole }: { seed: number; without?: string; whole?: Century }): Century => century({ setup: setup, seed: seed, to: 2100, ...(without && whole ? { removed: new Set([without]), scales: whole.scales } : {}) })
const textsOf = (book: Book): string[] => [book.opening, ...book.chapters.flatMap((chapter) => [chapter.title, chapter.inWhich, ...chapter.paragraphs, ...chapter.elsewhere]), ...book.closing]

test('a history tells only what is in its record, and the page can draw it', () => {
  for (const seed of [1, 2, 3, 12, 40]) {
    const record = run({ seed: seed }), book = write({ century: record, words: words })
    assert.deepEqual(run({ seed: seed }).events, record.events, `future ${seed} is the same twice`)
    assert.deepEqual(book.chapters.map((chapter) => [chapter.from, chapter.to]), decadesOf({ century: record }))
    // A chapter in which nothing large happens has no line under its title.
    for (const text of textsOf(book).filter(Boolean)) assert.ok(text.length > 2 && !/undefined|NaN|null|\{[a-z]/.test(text), `future ${seed}: ${text}`)
    for (const chapter of book.chapters) {
      const set = chapter.set!
      assert.equal(set.length, chapter.paragraphs.length, 'every paragraph says what it is')
      // The passages stand in the order of their years.
      let year = chapter.from
      set.forEach((entry, k) => {
        assert.ok(entry.year >= year && entry.year <= chapter.to, `future ${seed}: ${entry.id} stands out of its order in ${chapter.from}`)
        year = entry.year
        // What no entry of the record stands behind speaks of the place where the book is kept. The scene of a passage stands on what the paragraph before it names.
        const event = chapter.paragraphs.slice(0, k + 1).filter((_, at) => set[at].id === entry.id).map((text) => record.events[Number(/\{(\d+)\}/.exec(text)?.[1] ?? -1)]).find(Boolean)
        assert.ok(event || /^office:/.test(entry.id), `future ${seed}: nothing stands behind ${entry.id}`)
      })
    }
    // What was already so in 2026 has one paragraph at most.
    const subjects = book.chapters[0].paragraphs.slice(1).map((text) => record.events[Number(/\{(\d+)\}/.exec(text)?.[1] ?? -1)])
    assert.ok(subjects.filter((event) => event?.detail === 'known').length <= 1, `future ${seed}`)

    const data = tell({ century: record, words: words }), shades = unpack({ text: data.shades })
    assert.equal(shades.length, 76 * record.ids.length)
    // The life score of the world is that of the average person.
    const row = 25 * record.ids.length, everyone = record.ids.map((_, i) => [record.series.pop[row + i], record.series.score[row + i]])
    if (record.stopped === null) assert.ok(Math.abs(data.world.life[25] - (100 * everyone.reduce((sum, [pop, score]) => sum + pop * score, 0)) / everyone.reduce((sum, [pop]) => sum + pop, 0)) < 0.1)
    else assert.ok(data.world.life[75] === 0 && shades[75 * record.ids.length] === 127 && data.stops === record.stopped)
    // Every note opens on a record entry, and what was already so, or moves nothing, cannot be taken out.
    for (const note of Object.values(data.notes)) assert.equal(note.cut, canCut({ event: record.events[note.n] }))
  }
})

test('a history without an event keeps every sentence that still holds', () => {
  const whole = run({ seed: 2 }), book = write({ century: whole, words: words })
  const event = whole.events[cited({ book: book }).find((n) => canCut({ event: whole.events[n] }) && ['war-start', 'conflict-rise', 'coup', 'interstate-war'].includes(whole.events[n].type) && whole.events[n].year > 2035)!]
  const without = run({ seed: 2, without: event.key, whole: whole })
  assert.ok(!without.events.some((entry) => entry.key === event.key))
  assert.deepEqual(without.events.filter((entry) => entry.year < event.year).map((entry) => entry.key), whole.events.filter((entry) => entry.year < event.year).map((entry) => entry.key), 'nothing before it changes')
  const next = retell({ before: book, plan: again({ before: book, was: whole, century: without, words: words }), century: without, words: words, year: event.year })
  const bare = (text: string): string => text.replace(/\{\d+\}/g, '')
  const kept = new Set(textsOf(next).map(bare)), before = book.chapters.flatMap((chapter) => chapter.paragraphs)
  assert.ok(before.filter((text) => kept.has(bare(text))).length > before.length * 0.5, 'most of the book stays')
  for (const n of cited({ book: next })) assert.ok(without.events[n], `the new book cites event ${n}`)
})

test('when an event is taken out, nothing in the history still speaks of it', () => {
  let read = 0
  for (const seed of [68, 226, 570, 1234, 4321, 6304, 8168, 9002]) {
    const was = run({ seed: seed }), book = write({ century: was, words: words })
    const heaviest = cited({ book: book }).map((n) => was.events[n]).filter((event) => canCut({ event: event }) && ['war-start', 'conflict-rise', 'interstate-war', 'nuclear-use', 'pandemic', 'coup', 'famine'].includes(event.type)).sort((a, b) => (b.size ?? 0) - (a.size ?? 0)).slice(0, 2)
    for (const cut of heaviest) {
      const now = run({ seed: seed, without: cut.key, whole: was }), next = retell({ before: book, plan: again({ before: book, was: was, century: now, words: words }), century: now, words: words })
      // The changed book holds to every rule of an unchanged one: its years, its counts, its titles and what its office remembers are those of the changed century.
      assert.deepEqual(faultsOf({ book: next, record: now }), [], `future ${seed} without ${cut.key}`)
      assert.equal(next.opening, book.opening, 'the first page gives nothing away, so it stands')
      // The home of the office can lose its freedom in that same year: then its words are of that.
      const shut = now.events.some((event) => event.year === cut.year && event.type === 'democracy-falls')
      if (!now.events.some((event) => event.year === cut.year && event.type === cut.type)) for (const chapter of next.chapters) chapter.paragraphs.forEach((text, k) => assert.ok(!chapter.set![k].id.startsWith('office:') || (shut && chapter.set![k].id.endsWith(':shut')) || !new RegExp(`(after|since) ${cut.year}`, 'i').test(text), `future ${seed} without ${cut.key}: ${text}`))
      read++
    }
  }
  assert.equal(read, 16)
})

test('a century that breaks off ends its book there, and goes on without the event that broke it', () => {
  const at = futures.ending.findIndex((ending) => ending === 'war' || ending === 'plague' || ending === 'machines')
  const whole = run({ seed: futures.first + at }), book = write({ century: whole, words: words })
  assert.equal(book.chapters.at(-1)!.to, whole.stopped)
  assert.ok(book.closing.join(' ').includes(String(whole.stopped)) || book.chapters.at(-1)!.paragraphs.join(' ').includes(String(whole.stopped)), 'the book says in which year it breaks off')
  const breaker = whole.events.filter((event) => event.year === whole.stopped && ['nuclear-use', 'pandemic', 'ruin'].includes(event.type)).at(-1)!
  assert.ok(canCut({ event: breaker }))
  const without = run({ seed: whole.seed, without: breaker.key, whole: whole })
  assert.ok(without.stopped === null || without.stopped >= whole.stopped!)
})

test('a change in the number of the living is given only where the event is the reason for it', () => {
  assert.equal(owedTo({ own: 40_000, change: -8e6 }), null, 'a small war whose absence leaves fewer alive')
  assert.equal(owedTo({ own: 40_000, change: 8e6 }), null, 'or more')
  assert.equal(owedTo({ own: 2.1e9, change: -5e7 }), null)
  assert.equal(owedTo({ own: 2.1e9, change: 2.6e9 }), 2.6e9)
})

test('no two told histories on the shelf have the same office, and neighbouring numbers never share one', () => {
  const written = new Set(writtenBooks().map((book) => book.seed)), told = shelf.spines.map((spine) => spine.seed).filter((seed) => !written.has(seed))
  assert.equal(new Set(told.map((seed) => frameOf({ seed: seed }))).size, told.length)
  assert.ok(told.length >= 30 && [...written].every((seed) => shelf.spines.some((spine) => spine.seed === seed)))
  assert.equal(new Set(Array.from({ length: frames }, (_, k) => frameOf({ seed: 500 + k }))).size, frames)
})

test('the committed files come from the committed engine and hold to their rules', () => {
  assert.deepEqual(generalFaults({ general: words.general }), [])
  for (const seed of [1, 2, 3, 40]) {
    const last = run({ seed: seed }).world.at(-1)!
    assert.equal(futures.living[seed - futures.first], Math.round(last.living * 1000), `future ${seed}: run scripts/century/ensemble.ts again`)
    assert.equal(futures.people[seed - futures.first], Math.round(last.pop / 1e6))
  }
  for (const book of writtenBooks()) assert.deepEqual(bookFaults({ book: book, century: run({ seed: book.seed }), words: words, kept: (marks as unknown as Record<string, Kept>)[book.seed] }), [], `the history of future ${book.seed}`)
})
