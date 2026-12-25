import assert from 'node:assert/strict'
import test from 'node:test'
import { clockOf, momentAt, readingTime, reelOf } from '../src/components/century/cinema/reel.ts'
import { byHand, lastOf, longest, longestChosen, scriptOf, without, type Chosen, type Script } from '../src/components/century/cinema/script.ts'
import { aliveAt, knownOf } from '../src/components/century/cinema/stage.ts'
import { shownAt, volumeOf } from '../src/components/century/film.ts'
import { openedOf } from '../src/components/century/opened.ts'
import filmStops from '../src/data/century/film-stops.json' with { type: 'json' }
import { placeOf } from '../src/data/places.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { writtenBooks } from '../src/model/century/published.ts'
import { revise } from '../src/model/century/revise.ts'
import type { Century } from '../src/model/century/setup.ts'
import { tell, type BookData } from '../src/model/century/telling.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords(), files = filmStops as Record<string, { stops: Chosen[]; without: { year: number; says: string }[] }>
const spots = Object.fromEntries(setup.start.countries.flatMap(({ iso3 }) => { const place = placeOf({ iso3: iso3 }); return place ? [[iso3, { numeric: place.numeric, name: place.name, point: place.point }]] : [] }))
/** All that a book says, in one line and without its marks. */
const textOf = ({ book }: Pick<BookData, 'book'>): string => [book.opening, ...book.chapters.flatMap((chapter) => [...chapter.paragraphs, ...(chapter.elsewhere ?? [])]), ...book.closing].join(' ').replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ')
const inside = (says: string): string => says.replace(/^…\s*|…$/g, '')

/** What every film must keep to, whoever chose its stops: nothing is told that the record does not hold. */
function truth({ script, run, whole }: { script: Script; run: Century; /** The century before anything was taken out. */ whole: Century }): void {
  const { seed, shots } = script, name = `${seed} ${script.title}`
  shots.forEach((shot, k) => {
    const where = `${name}, ${shot.year}: “${shot.says}”`
    assert.ok(k === 0 || shot.year >= shots[k - 1].year, `${where} comes after a later year`)
    assert.ok(shot.places.every((iso3) => run.ids.includes(iso3)), `${where} is nowhere on the globe`)
    if (shot.key === null) { assert.equal(shot.places.length, 1, `${where} is told by nobody`); return }
    const event = (shot.struck ? whole : run).events.find(({ key }) => key === shot.key)
    assert.ok(event !== undefined, `${where} stands on an event that the record does not hold`)
    assert.equal(event.year, shot.year, where)
    // Only what the record puts nowhere, like the dust of a volcano, leaves the globe where it was.
    assert.ok(shot.places.length > 0 || shownAt({ event: event, run: run }).length === 0, `${where} has lost its place`)
    if (shot.dead !== '') assert.ok((event.size ?? 0) >= 1000 || shownAt({ event: event, run: run }).length > 0, `${where} counts dead that the record does not`)
    if (shot.great !== null) assert.ok(shot.great.dead >= 1e7 && !shot.struck, `${where} stands still for fewer than ten million`)
  })
  // A great death is counted once, however many lines are said over it.
  const counted = shots.filter(({ great, key }) => great !== null && key !== null).map(({ key }) => key)
  assert.equal(new Set(counted).size, counted.length, `${name} counts a great death twice`)
  // One sentence may be as long as its author made it, and still has to fit a telephone.
  assert.ok(script.last.length >= 20 && script.last.length <= 170, `${name} ends on ${script.last.length} letters: “${script.last}”`)
}

test('every stop of the films of the written histories is true to its record and stands in its book', () => {
  assert.deepEqual(Object.keys(files).sort(), writtenBooks().map(({ seed }) => String(seed)).sort(), 'a film for every written history')
  const broken: string[] = []
  for (const { seed } of writtenBooks()) {
    const run = century({ setup: setup, seed: seed, to: 2100 }), opened = openedOf({ seed: seed }), script = scriptOf({ run: run, opened: opened, words: words }), text = textOf(opened.volume.data)
    // Every stop that no longer holds, by its sentence, so that whoever changed the book or the engine can mend it.
    broken.push(...byHand({ run: run, volume: opened.volume, words: words }).broken.map((fault) => `${seed}: ${fault}`))
    for (const { of, says } of files[seed].stops) {
      assert.match(of, /^(opening|closing|[a-z-]+( [A-Z]{3})?)$/, `${seed}: ${of}`)
      assert.ok(says.length <= longestChosen, `${seed}: “${says}” has ${says.length} letters`)
      if (!text.includes(inside(says))) broken.push(`${seed}: “${says}” is not in the text`)
    }
    truth({ script: script, run: run, whole: run })
    const reel = reelOf({ script: script, spots: spots }), said = `${seed} ${script.title}`
    // The last sentence is a stop as well.
    assert.ok(script.shots.length >= 8 && script.shots.length <= 13, `${said}: ${script.shots.length + 1} stops`)
    assert.ok(reel.long >= 70 && reel.long <= 110, `${said}: ${reel.long.toFixed(1)} seconds`)
    // Each line stays long enough to be read twice as slowly as a page is, and nothing comes over it.
    for (const leg of reel.legs) { const card = leg.card === null ? null : reel.cards[leg.card]; if (card?.kind === 'shot') assert.ok(leg.long - leg.silence >= readingTime(card.shot.says), `${said}: “${card.shot.says}” goes too soon`) }
    // In the year in which civilisation ends the count falls to those who are left.
    if (run.stopped !== null) {
      const known = knownOf({ script: script, spots: spots }), end = momentAt({ reel: reel, clock: reel.long, script: script })
      assert.equal(end.dark, 1, `${said}: the world is not dark at the end`)
      assert.ok(Math.abs(aliveAt({ known: known, moment: end }) - run.world[run.stopped - run.from].pop / 1e6) < 1, said)
    }
  }
  assert.deepEqual(broken, [], 'stops of film-stops.json that no longer hold')
})

test('a film plays again without the event that changes it most, and tells only what is left', () => {
  for (const { seed } of writtenBooks()) {
    const run = century({ setup: setup, seed: seed, to: 2100 }), opened = openedOf({ seed: seed }), script = scriptOf({ run: run, opened: opened, words: words }), cut = script.cut!
    const now = century({ setup: setup, seed: seed, to: 2100, removed: new Set([cut.key]), scales: run.scales })
    const data = tell({ century: now, words: words, book: revise({ book: opened.volume.data.book, was: run, now: now, words: words, cut: cut.key }) })
    const other = without({ script: script, whole: run, run: now, volume: volumeOf({ run: now, data: data, words: words }), words: words }), text = textOf(data), name = `${seed} without ${cut.key}`
    truth({ script: other, run: now, whole: run })
    const at = other.shots.findIndex((shot) => shot.struck)
    assert.ok(at >= 0 && other.shots[at].key === cut.key, `${name}: nothing is struck out`)
    assert.deepEqual(other.shots.slice(0, at).filter(({ year }) => year < cut.year), script.shots.filter(({ year }) => year < cut.year), `${name}: what came before has changed`)
    for (const shot of other.shots.slice(at + 1)) assert.ok(text.includes(inside(shot.says)), `${name}: “${shot.says}” is not in the book without it`)
    for (const { says } of files[seed].without) assert.ok(text.includes(inside(says)), `${name}: “${says}”, chosen for it, is not in the book without it`)
    const reel = reelOf({ script: other, spots: spots, back: { year: run.stopped ?? run.to, view: { at: [0, 0], near: 1 } } })
    assert.ok(reel.long >= 18 && reel.long <= 90, `${name}: ${reel.long.toFixed(1)} seconds`)
    assert.equal(reel.legs.filter((leg) => leg.back).length, 1, `${name}: the years do not run back`)
  }
})

test('the program finds the stops of a history that nobody wrote', () => {
  for (const seed of [11, 48, 1200]) {
    const run = century({ setup: setup, seed: seed, to: 2100 }), data = tell({ century: run, words: words }), volume = volumeOf({ run: run, data: data, words: words }), script = scriptOf({ run: run, opened: { volume: volume, hinges: [], lucks: {} }, words: words })
    truth({ script: script, run: run, whole: run })
    const reel = reelOf({ script: script, spots: spots })
    assert.ok(script.shots.length >= 3 && script.shots.length <= 14 && reel.long <= 125, `${seed}: ${script.shots.length} stops, ${reel.long.toFixed(1)} seconds`)
    for (const shot of script.shots) assert.ok(shot.says.length <= longest, shot.says)
    // The line of the years and the clock agree.
    const moments = Array.from({ length: 40 }, (_, k) => momentAt({ reel: reel, clock: (reel.long * k) / 39, script: script }))
    assert.ok(moments.every((moment, k) => k === 0 || moment.year >= moments[k - 1].year), `${seed}: the years run back`)
    for (const year of [2030, 2060, 2090]) if (run.stopped === null || year < run.stopped) assert.ok(Math.abs(momentAt({ reel: reel, clock: clockOf({ reel: reel, year: year }), script: script }).year - year) <= 1, `${seed}: ${year}`)
  }
  assert.equal(lastOf({ closing: ['Something else.', 'Put that in!\n“Liar!” says the whole queue.'] }), 'Put that in! “Liar!” says the whole queue.')
})
