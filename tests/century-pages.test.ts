import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filmOf } from '../src/components/century/film.ts'
import { passagesOf } from '../src/components/century/passages.ts'
import { futureOf, turnsOf } from '../src/components/century/today.ts'
import { deadOf, tollOf } from '../src/components/century/tolls.ts'
import type { Book } from '../src/model/century/book.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { endingOf, labelOf } from '../src/model/century/notes.ts'
import { orderOf } from '../src/model/century/order.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { tell } from '../src/model/century/telling.ts'
import type { Words } from '../src/model/century/words.ts'

/** A made-up century of four states, in which nothing changes but what `events` says. */
function made({ events }: { events: Partial<Happening>[] }): Century {
  const ids = ['CHN', 'TWN', 'USA', 'IRN'], years = 76, flat = (value: number): Float64Array => new Float64Array(years * ids.length).fill(value)
  const names = ['pop', 'gdp', 'life', 'child', 'fertility', 'libdem', 'civil', 'interstate', 'co2', 'killed', 'slow', 'health', 'safety', 'comfort', 'surroundings', 'law', 'liberty', 'score', 'living']
  return {
    seed: 7, from: 2025, to: 2100, ids: ids, stopped: null, scales: {}, series: Object.fromEntries(names.map((name) => [name, flat(name === 'pop' ? 5e7 : ['killed', 'slow', 'civil', 'interstate'].includes(name) ? 0 : 0.5)])),
    world: Array.from({ length: years }, (_, k) => ({ year: 2025 + k, pop: 2e8, dead: 0, gdp: 2e4, life: 70, warming: 1.4, living: 50 })),
    events: events.map((event, n) => ({ n: n, key: `${event.type}:${event.places?.join('-')}:${event.year}`, because: [], ...event })),
  } as unknown as Century
}
const words: Words = { ...loadWords(), local: {} }

test('how a war ends reaches the notes, the film and the globe', () => {
  const war = { type: 'interstate-war', year: 2034, places: ['CHN', 'TWN'] } as const
  const cases = [
    { event: { places: ['CHN', 'TWN'], detail: 'taken', about: 'CHN' }, winner: 'CHN', label: 'Beijing takes Taiwan', film: 'Beijing takes Taiwan.', first: 'TWN' },
    { event: { places: ['IRN', 'USA'], detail: 'ousted', about: 'USA' }, winner: 'USA', label: 'The United States brings down the government of Iran', film: 'The United States topples the government of Iran.', first: 'IRN' },
    { event: { places: ['IRN', 'USA'], detail: 'won', about: 'IRN' }, winner: 'IRN', label: 'Iran wins its war with the United States', film: 'Iran beats the United States.', first: 'USA' },
    { event: { places: ['IRN', 'USA'], detail: 'ceasefire line' }, winner: null, label: 'Ceasefire between Iran and the United States', film: null, first: null },
    { event: { places: ['IRN', 'USA'], detail: 'end' }, winner: null, label: 'Peace between Iran and the United States', film: null, first: null },
    // What the pages do not know counts as an end without a winner, whoever it names.
    { event: { places: ['IRN', 'USA'], detail: 'unheard of', about: 'USA' }, winner: null, label: 'Peace between Iran and the United States', film: null, first: null },
  ]
  for (const { event: ending, winner, label, film, first } of cases) {
    const places = ending.places, end = { type: 'interstate-end', year: 2036, size: 40, ...ending } as Partial<Happening>
    const slump: Partial<Happening> = { type: 'slump', year: 2030, places: ['USA'] }
    const was = made({ events: [slump, { type: 'clash', year: 2035, places: [...places] }, end] }), event = was.events[2]
    assert.equal(endingOf({ event: event })?.winner, winner)
    assert.equal(labelOf({ event: event, words: words }), label)

    const book: Book = { seed: 7, title: 'A test', author: 'claude', opening: '', closing: [], chapters: [{ from: 2030, to: 2039, title: '', inWhich: '', paragraphs: ['It ended that year.{2}'], elsewhere: [] }] }
    const data = tell({ century: was, words: words, book: book })
    assert.deepEqual(data.scenes.map((scene) => [scene.label, scene.places[0]]), first === null ? [] : [[label, first]], 'the globe turns to where the war was lost')
    assert.deepEqual(filmOf({ run: was, data: data, words: words }).map((beat) => [beat.line, beat.places[0]]), first === null ? [] : [[film, first]])
  }

  // The dead of a war are in its own end, not in that of a later fight of the same two, which was no war.
  const twice = made({ events: [{ ...war, places: ['IRN', 'USA'] }, { type: 'interstate-end', year: 2036, places: ['IRN', 'USA'], detail: 'won', about: 'USA', size: 90000, because: [0] }, { type: 'clash', year: 2050, places: ['IRN', 'USA'] }, { type: 'interstate-end', year: 2050, places: ['IRN', 'USA'], detail: 'ousted', about: 'USA', size: 40, because: [2] }] })
  assert.deepEqual(twice.events.map((event) => deadOf({ event: event, run: twice })), [90000, 0, 0, 0])
  const open = made({ events: [{ ...war, places: ['IRN', 'USA'] }, { type: 'interstate-end', year: 2050, places: ['IRN', 'USA'], detail: 'ousted', about: 'USA', size: 40, because: [7] }] })
  assert.equal(deadOf({ event: open.events[0], run: open }), 0)
})

test('the first page: one future a day for everybody', () => {
  const written = [152, 194, 242, 366, 377, 379, 486, 585, 757, 887, 1051, 1093, 1226, 1256, 1270, 1424, 1483, 1968, 6873, 9694]
  const spines = written.map((seed, k) => ({ seed: seed, worth: k, stops: seed === 1968 || seed === 1093 ? 2064 : null, title: '', line: '' }))
  const turns = turnsOf({ spines: spines })
  assert.deepEqual([...turns].sort((a, b) => a - b), written.filter((seed) => seed !== 1968 && seed !== 1093).sort((a, b) => a - b), 'every future that reaches 2100 has its day')
  // The same day gives the same future at any hour, the next day another, and the turn begins again.
  const on = (day: number, hour = 12): number => futureOf({ turns: turns, date: new Date(2026, 11, day, hour, 30) })
  assert.equal(on(24, 0), on(24, 23))
  assert.deepEqual(turns.map((_, k) => on(24 + k)), turns)
  assert.equal(on(24 + turns.length), turns[0])
  assert.equal(on(23), turns.at(-1))
})

test('the bombs of a war count with it, and what a change adds to a book is marked once', () => {
  // The bombs of a war are an event of their own, and fall with the war: they count with it.
  const run = century({ setup: loadSetup({ from: 2025 }), seed: 1256, to: 2100 }), bombs = run.events.find((event) => event.type === 'nuclear-use' && (event.size ?? 0) >= 1e6)!, begun = run.events[bombs.because[0]]
  assert.deepEqual([deadOf({ event: begun, run: run }), tollOf({ event: begun, run: run })], [0, deadOf({ event: bombs, run: run })])
  // The words the narrator adds keep names of their own beside the passages that were there.
  const entry = (id: string, year: number, fate?: 'added' | 'written') => ({ id: id, year: year, places: [], kind: 'event' as const, ...(fate ? { fate: fate } : {}) })
  const set = [entry('2060-0', 2060), entry('2060-t', 2061, 'written'), entry('2060-a1', 2061, 'added'), entry('2060-3', 2064), entry('2060-c', 2069, 'written')]
  const all = passagesOf({ chapter: { from: 2060, to: 2069, title: '', inWhich: '', paragraphs: set.map(({ id }) => id), elsewhere: [], set: set }, notes: {} })
  assert.deepEqual(all.map((passage) => passage.id), set.map(({ id }) => id))
})

test('the letters stand in the order of their years, unless the chapter says otherwise', () => {
  const book = { from: 2070, to: 2079, title: '', inWhich: '', paragraphs: ['First.{1}', 'A letter of 2078.{2}', 'Another of 2078.{3}'], elsewhere: ['A letter of 2079.{4}', 'A card of 2071.{5}'] }
  const years = [0, 2070, 2078, 2078, 2079, 2071], eventOf = (n: number): { year: number; type: 'technology'; places: string[] } => ({ year: years[n], type: 'technology', places: [] })
  assert.deepEqual(orderOf({ chapter: book, eventOf: eventOf }).map((entry) => entry.id), ['2070-0', '2070-e1', '2070-1', '2070-2', '2070-e0'])
  assert.deepEqual(orderOf({ chapter: { ...book, order: ['0', '1', 'e1', '2', 'e0'] }, eventOf: eventOf }).map((entry) => entry.id), ['2070-0', '2070-1', '2070-e1', '2070-2', '2070-e0'])
})
