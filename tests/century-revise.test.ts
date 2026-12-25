import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Book } from '../src/model/century/book.ts'
import { bookFaults } from '../src/model/century/book-check.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { sharesIn } from '../src/model/century/measure.ts'
import { canCut } from '../src/model/century/notes.ts'
import { orderOf } from '../src/model/century/order.ts'
import { writtenBooks } from '../src/model/century/published.ts'
import { fitted, plain, revise, sentencesOf, settled } from '../src/model/century/revise.ts'
import type { Century } from '../src/model/century/setup.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords()
const textsOf = (book: Book): string[] => [book.opening, ...book.chapters.flatMap((chapter) => [chapter.title, chapter.inWhich, ...chapter.paragraphs]), ...book.closing]

/** Tests of what a hand has written wait for the next history: the twenty of the engine before 26 December 2026 told other futures. */
const skip = writtenBooks().length === 0 ? 'no history is written by hand for the futures of today' : false

test('a passage that joins a changed century takes its years and its counts from it', () => {
  const was = century({ setup: setup, seed: 1, to: 2060 }), sick = { ...was.events[0], n: 1, year: 2044, type: 'pandemic' as const, key: 'p', places: [], size: 5e6 }, war = { ...sick, n: 2, year: 2057, type: 'war-start' as const, key: 'w', places: ['TCD'] }
  const now: Century = { ...was, events: [was.events[0], sick, war], world: was.world.map((row, k) => ({ ...row, pop: (8 + k / 10) * 1e9, warming: 1.4 + k / 50 })) }
  const fit = (text: string): string => fitted({ text: text, now: now, from: 2040, to: 2049, names: words.names })
  assert.equal(fit('The sickness came in 2042. It was noted.'), 'The sickness came in 2044. It was noted.', 'a year beside an event is the year of that event')
  assert.equal(fit('There were 12.3 billion people in 2045.'), 'There were 10.0 billion people in 2045.')
  assert.equal(fit('10.0 billion people, the radio says.'), '10.0 billion people, the radio says.', 'a count that some year of the chapter has is left')
  assert.equal(fit('The machines had killed 1.3 billion people.'), 'The machines had killed 1.3 billion people.', 'the dead are not the living')
  assert.equal(fit('Chad made 9,999 dollars a day for each person.'), 'Chad made 9,999 dollars a day for each person.', 'a country’s figure is its own')
  assert.equal(fit('In 2042 a bell was hung.'), 'In 2042 a bell was hung.', 'a year of the narrator’s own is left')
  assert.equal(fitted({ text: 'War came to Chad in 2055.', now: now, from: 2050, to: 2059, names: words.names }), 'War came to Chad in 2057.')
})

test('a written book without one of its events strikes what rests on it, keeps the rest and closes', () => {
  for (const book of writtenBooks()) {
    const was = century({ setup: setup, seed: book.seed, to: 2100 })
    assert.deepEqual(bookFaults({ book: book, century: was, words: words }), [], `book ${book.seed}`)
    const heaviest = was.events.filter((event) => canCut({ event: event }) && textsOf(book).some((text) => text.includes(`{${event.n}}`))).sort((a, b) => (b.size ?? 0) - (a.size ?? 0)).slice(0, 2)
    const cuts = [...new Set([...Object.keys(book.endings ?? {}).map((n) => was.events[Number(n)]), ...heaviest])]
    for (const cut of cuts) {
      const now = century({ setup: setup, seed: book.seed, to: 2100, removed: new Set([cut.key]), scales: was.scales })
      const next = revise({ book: book, was: was, now: now, words: words, cut: cut.key }), name = `book ${book.seed} without ${cut.n}`
      assert.ok(!textsOf(next).some((text) => /\{~|undefined|NaN/.test(text)), `${name}: nothing of the marks reaches the page`)
      for (const text of textsOf(next)) for (const [, n] of settled(text).matchAll(/\{(\d+)\}/g)) assert.ok(now.events[Number(n)], `${name}: it cites event ${n}`)
      next.chapters.forEach((chapter) => assert.equal(chapter.set!.length, chapter.paragraphs.length, `${name}: every passage says what it is`))
      assert.equal(next.ends!.length, next.closing.length)
      // What was told before the event stands word for word, and every passage of the narrator's is still there, whole or struck.
      const told = book.chapters.flatMap((chapter) => orderOf({ chapter: chapter, eventOf: (n) => was.events[n] })), kept = next.chapters.flatMap((chapter) => chapter.set!.filter((entry) => entry.fate !== 'added' && entry.fate !== 'written'))
      if (now.stopped === was.stopped) assert.deepEqual(kept.map((entry) => entry.id), told.map((entry) => entry.id), name)
      const ending = book.endings?.[cut.n]
      if (ending) assert.deepEqual([next.closing.length, next.ends!.some((fate) => fate !== null)], [ending.length, false], `${name}: its own ending, whole`)
      // That another hand goes on is said once, in front of its first passage or of its ending.
      const heads = next.chapters.flatMap((chapter) => chapter.set!.filter((entry) => entry.id.endsWith('-t'))).length + next.ends!.filter((fate) => fate === 'off').length, first = next.chapters.flatMap((chapter) => chapter.set!).find((entry) => entry.fate === 'added' || entry.id.endsWith('-t'))
      if (first || next.ends!.includes('added')) assert.equal(heads, 1, `${name}: the narrator hands over ${heads} times`)
      assert.ok(!first || first.id.endsWith('-t'), `${name}: ${first?.id} comes before it is said whose it is`)
      // The first page gives nothing away that no longer comes.
      assert.ok(!next.opening.includes('[-'), `${name}: ${next.opening}`)
      for (const sentence of sentencesOf(book.opening)) if ([...sentence.matchAll(/\{~(\d+)\}/g)].some(([, n]) => !now.events.some((event) => event.key === was.events[Number(n)].key))) assert.ok(!next.opening.includes(plain(sentence).trim()), `${name}: the first page still says “${plain(sentence).trim()}”`)
      // What the narrator wrote for this change counts the people of the changed century, in the years of its chapter.
      // The narrator's words for a change stand in their year: nothing of a later year is told before them, but for what opens a decade.
      for (const chapter of next.chapters) chapter.set!.forEach((entry, k, set) => { if (entry.fate === 'written' && entry.kind === 'event') assert.ok(!set.slice(0, k).some((other) => other.fate === 'added' && other.year > entry.year), `${name}: ${chapter.from}s, ${entry.year} is told late`) })
      for (const chapter of next.chapters) chapter.paragraphs.forEach((text, k) => {
        if (chapter.set![k].fate !== 'written') return
        const rows = now.world.slice(chapter.from - now.from, chapter.to - now.from + 1)
        for (const [, said] of text.matchAll(/(?<![$\d.])(\d+\.\d) billion(?! (?:dollars|tonnes))/g)) assert.ok(rows.some((row) => (row.pop / 1e9).toFixed(1) === said), `${name}: ${said} billion people in the ${chapter.from}s`)
        for (const [, said] of text.matchAll(/(\d\.\d) degrees/g)) assert.ok(rows.some((row) => row.warming.toFixed(1) === said), `${name}: ${said} degrees in the ${chapter.from}s`)
      })
    }
  }
})

test('a struck line goes with its place, and of a subtitle only the clause that falls', { skip: skip }, () => {
  assert.equal(settled('Dear Hanne,\n[-The war is on.-]\nYours'), 'Dear Hanne,\nYours')
  assert.equal(settled('[-Old.-] [+New.+]\n\t[-No.-]'), ' New.')
  const book = writtenBooks().find((entry) => entry.seed === 887)!, was = century({ setup: setup, seed: 887, to: 2100 })
  const headed = (n: number, from: number): string => {
    const cut = was.events[n].key, now = century({ setup: setup, seed: 887, to: 2100, removed: new Set([cut]), scales: was.scales })
    return revise({ book: book, was: was, now: now, words: words, cut: cut }).chapters.find((chapter) => chapter.from === from)!.inWhich
  }
  // The author's own cuts: the peace that let a lady make her mistake, and the event behind the card from Melbourne.
  assert.match(headed(13, 2026), /^In which a gentleman .+, a mother .+, \[-and a lady .+-\]$/)
  assert.match(headed(2894, 2030), /^In which a hat .+, \[-and a card from Melbourne .+-\]$/)
})

test('an ending says what the century without its event says', { skip: skip }, () => {
  const checked: { seed: number; key: string; said: [string, (now: Century) => boolean][] }[] = [
    { seed: 1226, key: 'conflict:YEM:2046', said: [
      ['some twenty-nine million', (now) => Math.round(now.world.at(-1)!.dead / 1e6) === 29],
      ['seventy-six', (now) => Math.round(now.series.life[75 * now.ids.length + now.ids.indexOf('YEM')]) === 76],
      ['For thirty-four years after that there was no war anywhere in Yemen', (now) => Array.from({ length: 34 }, (_, k) => now.series.civil[(21 + k) * now.ids.length + now.ids.indexOf('YEM')]).every((state) => state === 0)],
    ] },
    { seed: 1226, key: 'hazard:pandemic-covid-size:2038', said: [['some ten million', (now) => Math.round(now.world.at(-1)!.dead / 1e6) === 10]] },
    { seed: 1256, key: 'nuclear:IND-PAK:2044', said: [
      ['8.3 billion', (now) => (now.world.at(-1)!.pop / 1e9).toFixed(1) === '8.3'],
      ['eighty-seven in every hundred', (now) => Math.round(sharesIn({ century: now, year: 2100 }).health * 100) === 87],
      ['a little over eight million', (now) => (now.world.at(-1)!.dead / 1e6).toFixed(1) === '8.1'],
    ] },
  ]
  for (const { seed, key, said } of checked) {
    const book = writtenBooks().find((entry) => entry.seed === seed)!, was = century({ setup: setup, seed: seed, to: 2100 })
    const now = century({ setup: setup, seed: seed, to: 2100, removed: new Set([key]), scales: was.scales })
    const text = book.endings![was.events.find((event) => event.key === key)!.n].join(' ')
    for (const [part, holds] of said) assert.ok(text.includes(part) && holds(now), `book ${seed}: ${part}`)
  }
})
