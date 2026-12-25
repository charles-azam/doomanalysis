import assert from 'node:assert/strict'
import { test } from 'node:test'
import { consequencesOf } from '../src/components/century/consequences.ts'
import { twoOf } from '../src/components/century/ends.ts'
import { reelOf, tourOf, volumeOf, type Beat } from '../src/components/century/film.ts'
import { openedOf } from '../src/components/century/opened.ts'
import { crowdsOf } from '../src/components/century/pictures/tones.ts'
import { previewOf } from '../src/components/century/preview.ts'
import { clothOf, inkOn, passagesIn, tallOf, type Spine } from '../src/components/century/shelf.ts'
import { coloursIn, reachOf, struckIn } from '../src/components/century/tolls.ts'
import { century } from '../src/model/century/engine.ts'
import { blank, grades } from '../src/model/century/grades.ts'
import { joining, joinsIn } from '../src/model/century/joins.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { writtenBooks } from '../src/model/century/published.ts'
import { tell, unpack } from '../src/model/century/telling.ts'

test('the pictures of a century show its people, its dead and its colours as the record has them', () => {
  // Two countries, three years: 80 points, then 60, then the record stops. The second one is at war all along and has 20.
  const bytes = Uint8Array.from([80, 128 + 20, 60, 128 + 20, 127, 127]), pop = [1e9, 2e9, 1.5e9, 2e9, 1e8, 2e8]
  assert.deepEqual(crowdsOf({ bytes: bytes, pop: pop, count: 2, stops: 2027 }), [[1, 0, 0], [0, 0, 0], [0, 1.5, 0.1], [0, 0, 0], [2, 2, 0.2]], 'whoever is left stands where the country stood')
  const at = (year: number, struck: [number, number, number][] = []): string[] => coloursIn({ shades: Uint8Array.from([...bytes.slice(0, 4), 60, 20]), struck: struck, count: 2, year: year, stops: 2028 }).map(({ color }) => color)
  assert.deepEqual(at(2025), [grades[0].color, grades[4].color])
  assert.deepEqual(coloursIn({ shades: bytes, struck: [], count: 2, year: 2025, stops: 2027 }).map(({ war }) => war), [false, true])
  const dark = at(2026, [[1, 0, 400]]), after = at(2027, [[1, 0, 400]])
  assert.ok(dark[0] !== grades[2].color && dark[1] === grades[4].color, 'only the country that is struck goes dark')
  assert.ok(after[0] !== dark[0] && after[0] !== grades[2].color, 'and it lifts over the years after')
  assert.deepEqual(coloursIn({ shades: bytes, struck: [[1, 0, 400]], count: 2, year: 2027, stops: 2027 }).map(({ color, war }) => [color, war]), [[blank, false], [blank, false]], 'from the year in which civilisation ends, every country is black')
  const whole = Uint8Array.from([127, 40])
  assert.equal(coloursIn({ shades: whole, struck: [], count: 2, year: 2025, stops: null })[0].color, blank)
  // Four times the dead, twice the ring; and no ring is wider than the world.
  assert.ok(Math.abs(reachOf({ dead: 4e7 }) / reachOf({ dead: 1e7 }) - 2) < 1e-9 && reachOf({ dead: 9e9 }) < 1)

  const run = century({ setup: loadSetup({ from: 2025 }), seed: 1093, to: 2100 }), volume = volumeOf({ run: run, data: tell({ century: run, words: loadWords() }), words: loadWords() })
  volume.crowds[0].forEach((_, k) => {
    const alive = volume.crowds.reduce((sum, row) => sum + row[k], 0)
    assert.ok(Math.abs(alive - run.world[k].pop / 1e9) < 0.04, `${2025 + k}: ${alive} of ${run.world[k].pop / 1e9} billion`)
  })
  assert.equal(volume.crowds[0].length, (run.stopped ?? 2100) - 2024)
  for (const [, i, lost] of struckIn({ run: run })) assert.ok(i < run.ids.length && lost >= 2 && lost <= 1000)
})

test('the film of the first page opens on an event and has passed 2050 within ten seconds', () => {
  const beat = (year: number, rank: number): Beat => ({ n: rank, year: year, places: ['FRA'], line: '', heavy: rank < 3, rank: rank, says: '', told: null, weight: 100 - rank })
  const beats = [2027, 2031, 2036, 2041, 2048, 2052, 2063, 2066, 2071, 2084, 2095].map((year, k) => beat(year, (k * 7) % 11)), tour = tourOf({ beats: beats, stops: null })
  assert.ok(tour[0].at === 0 && tour[0].beat !== null)
  assert.ok(tour.find((stop) => stop.year > 2050)!.at <= 10)
  assert.deepEqual(tour.map((stop) => stop.year), [...tour].map((stop) => stop.year).sort((a, b) => a - b))
  assert.equal(tour.at(-1)!.year, 2100)
  assert.equal(tourOf({ beats: beats.filter(({ year }) => year < 2040), stops: 2044 }).at(-1)!.year, 2044, 'a record that stops ends the film')
  assert.equal(tourOf({ beats: [], stops: null }).length, 2)
  const reel = reelOf({ beats: beats, home: [], stops: null })
  assert.equal(reel[0].beat, null, 'the film a reader asks for begins at home')
  assert.ok(reel.slice(1).every((stop, k) => { const way = stop.at - reel[k].at - reel[k].hold; return way >= 0.59 && way <= 1.11 }), 'quiet years pass in about a second, however many they are')
  const spoken = reelOf({ beats: beats.map((entry) => ({ ...entry, told: 'She put the kettle on for all of us.' })), home: [], stops: null })
  assert.ok(spoken.every((stop, k) => stop.beat === null || stop.hold > reel[k].hold), 'and a year with a sentence of the book stays longer')
})

test('two last pages stand side by side with nothing lost, and the marks are on what is worth marking', () => {
  const words = (page: ReturnType<typeof twoOf>['was']): string => page.map((lines) => lines.map(({ parts }) => parts.map(({ text }) => text).join('')).join('')).join('').replace(/\s/g, '')
  const was = ['Rotterdam, May 2100.\n\nThe sea came in and stayed for good.{4} We moved the trams to the hill.'], now = ['Rotterdam, May 2100.\n\nThe sea stayed where it was.{4} We moved the trams to the hill.']
  const anew = twoOf({ was: was, now: ['Nobody moved the trams.', 'We moved the trams to the hill.', 'And then we moved them back.', 'It was a quiet year.'] })
  const marked = (page: ReturnType<typeof twoOf>['was']): string[] => page.flatMap((lines) => lines.flatMap(({ parts }) => parts.filter((part) => part.marked).map(({ text }) => text.trim())))
  assert.equal(anew.marked, 'same')
  assert.deepEqual([marked(anew.was), marked(anew.now)], [['We moved the trams to the hill.'], ['We moved the trams to the hill.']])
  const edited = twoOf({ was: [...was, 'The bell rings two times for each tram.'], now: [...now, 'The bell rings two times for each tram.'] })
  assert.equal(edited.marked, 'new')
  assert.deepEqual([marked(edited.was), marked(edited.now)], [['The sea came in and stayed for good.'], ['The sea stayed where it was.']])
  for (const book of writtenBooks()) for (const closing of Object.values(book.endings ?? {})) {
    const two = twoOf({ was: book.closing, now: closing })
    assert.equal(words(two.now), closing.join('').replace(/\{~?\d+\}|\s/g, ''))
    assert.ok(!/[{}[\]]/.test(words(two.was)))
  }
})

test('the shelf has the colours of the globe, letters that can be read on them, and one meaning of height', () => {
  const spine = (worth: number, stops: number | null = null): Spine => ({ seed: 7, worth: worth, stops: stops, title: '', line: '' })
  assert.deepEqual([90, 70, 55, 40, 10, -30].map((worth) => clothOf({ spine: spine(worth) })), [0, 1, 2, 3, 4, 4].map((grade) => grades[grade].color))
  const light = (color: string): number => [1, 3, 5].map((at) => { const value = Number.parseInt(color.slice(at, at + 2), 16) / 255; return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4 }).reduce((sum, value, k) => sum + value * [0.2126, 0.7152, 0.0722][k], 0)
  for (const { color } of grades) { const ink = inkOn({ cloth: color }) === '#fff' ? 1 : light('#111111'), [low, high] = [ink, light(color)].sort((a, b) => a - b); assert.ok((high + 0.05) / (low + 0.05) >= 4.5, color) }
  assert.deepEqual([spine(60), spine(20), spine(-961, 2064), spine(-1000, 2025)].map((entry) => tallOf({ spine: entry })), [100, 100, 52, 8])
})

test('a shared link shows whole sentences of the history, and the short reading holds what its titles and joins need', () => {
  for (const book of writtenBooks()) {
    const said = previewOf({ book: book })
    assert.ok(said.length >= 40 && said.length <= 230 && /^[A-Z“‘]/.test(said) && /[.!?”’]$/.test(said) && !/[{}\n]/.test(said), `${book.title}: ${said}`)
    const passages = passagesIn({ book: book })
    assert.ok(book.titled !== undefined, `${book.title} says which titles its short reading keeps`)
    for (const from of book.titled ?? []) assert.ok(book.short!.some((id) => id.startsWith(`${from}-`)), `${book.title}: ${from}`)
    for (const [id, [from, to]] of Object.entries(book.joins ?? {})) assert.ok(book.short!.includes(id) && joinsIn({ content: passages.get(id)!, from: from }) === 1 && !/[{}]/.test(from + to), `${book.title}: ${id}`)
  }
  assert.equal(joining({ content: 'He hit the bar.{~2991}{12} My daughter is back.{3}', join: ['He hit the bar. My daughter', 'My daughter'] }), 'My daughter is back.{3}')
  assert.equal(previewOf({ book: { seed: 0, opening: 'Kaş, 29 June 2026.\n\nYou pulled me out.{3} I make teeth.' } }), 'You pulled me out. I make teeth.')
})

test('the panel names only countries that the event touches', () => {
  const { volume } = openedOf({ seed: 1093 }), words = loadWords(), was = century({ setup: loadSetup({ from: 2025 }), seed: 1093, to: 2100 }), famine = was.events.find((event) => event.type === 'famine')!
  assert.equal(unpack({ text: volume.data.shades }).length % was.ids.length, 0)
  const now = century({ setup: loadSetup({ from: 2025 }), seed: 1093, to: 2100, removed: new Set([famine.key]), scales: was.scales })
  const { tied } = consequencesOf({ was: was, now: now, cut: famine, words: words }), [place] = famine.places
  assert.ok(tied.includes(place) && words.borders[place].every((iso3) => tied.includes(iso3)))
  assert.ok(tied.length < 40, `${tied.length} countries`)
})
