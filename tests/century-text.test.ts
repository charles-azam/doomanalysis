import assert from 'node:assert/strict'
import { availableParallelism } from 'node:os'
import { test } from 'node:test'
import { Worker } from 'node:worker_threads'
import { chosen, placesOf, write } from '../src/model/century/book.ts'
import { hadNothing, haveRead, toldTo } from '../src/model/century/deal.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { list } from '../src/model/century/measure.ts'
import { sizeOf, staying } from '../src/model/century/local.ts'
import { endingOf } from '../src/model/century/notes.ts'
import { seatOf, wordingOf, wordings } from '../src/model/century/offices.ts'
import { arcsOf, planOf } from '../src/model/century/plan.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { sentencesOf } from '../src/model/century/teller.ts'
import { tellingOf } from '../src/model/century/telling-code.ts'
import { faultsOf, fromMark, type Report } from './century-text-reader.ts'

const books = Number(process.env.CENTURY_BOOKS ?? 1000)
const setup = loadSetup({ from: 2025 }), words = loadWords()
const office = ({ iso3 }: { iso3: string }): NonNullable<(typeof words.local)[string]['office']> => words.local[iso3].office!
/** The step has no factor in common with the number of tellers, so that each of them comes. */
const sample = Array.from({ length: 120 }, (_, k) => century({ setup: setup, seed: 3000 + 11 * k, to: 2100 }))

test(`${books} histories say nothing false about their own world, and nothing twice`, async () => {
  const step = Math.max(1, Math.min(Number(process.env.CENTURY_WORKERS ?? 6), availableParallelism() - 2)), reports: Report[] = []
  await Promise.all(Array.from({ length: step }, (_, k) => new Promise<void>((done, failed) => {
    const reader = new Worker(new URL('./century-text-reader.ts', import.meta.url), { workerData: { from: k + 1, step: step, books: books } })
    reader.on('message', (report: Report) => reports.push(report)).on('error', failed).on('exit', () => done())
  })))
  reports.sort((a, b) => a.seed - b.seed)
  assert.equal(reports.length, books)
  const faults = reports.flatMap((report) => report.faults)
  assert.deepEqual(faults.slice(0, 20), [], `${faults.length} faults`)
  // Two readers who compare their books find few sentences in common.
  const sets = reports.map((report) => new Set(report.sentences)), shared = sets.slice(1).map((set, k) => [...set].filter((sentence) => sets[k].has(sentence)).length), mean = shared.reduce((sum, value) => sum + value, 0) / shared.length
  assert.ok(mean < 3, `neighbouring books share ${mean.toFixed(1)} sentences`)
  // A told history is short, about half of the 2,800 words that such books had, and none is a pamphlet unless its record stops.
  const words = reports.map((report) => report.words), middle = [...words].sort((a, b) => a - b)[Math.floor(words.length / 2)]
  assert.ok(middle > 900 && middle < 1400, `half of the histories have more than ${middle} words`)
  // The mould: sixty books, years, numbers and countries taken out. A book has about 90 sentences, so two of different wording classes
  // may have two or three in common, and two of the same class and office a few more. Two that hold a nuclear weapon between the same two countries may have the
  // same account of it, which is ten sentences: a tenth of a book. Of its sixteen headings one may be met again.
  // The class and the office of a book follow from its number, so the step from book to book has no factor in common with them:
  // every class is met equally often, as by a reader who opens futures at random.
  const widest = Math.max(1, Math.floor(books / 60)), stride = Array.from({ length: widest }, (_, k) => widest - k).find((value) => value % 2 !== 0 && value % 3 !== 0)!
  const spread = reports.filter((_, k) => k % stride === 0).slice(0, 60), pairs = spread.flatMap((a, k) => spread.slice(k + 1).map((b) => ({ a: a, b: b })))
  const common = ({ a, b, of }: { a: Report; b: Report; of: 'shapes' | 'heads' }): number => { const own = new Set(a[of]), other = new Set(b[of]); return [...own].filter((shape) => other.has(shape)).length / Math.min(own.size, other.size) }
  if (books >= 60) assert.equal(new Set(spread.map(({ seed }) => wordingOf({ seed: seed }))).size, wordings)
  const average = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
  const apart = pairs.filter(({ a, b }) => wordingOf({ seed: a.seed }) !== wordingOf({ seed: b.seed })), strange = apart.map((pair) => common({ ...pair, of: 'shapes' }))
  const limits: [string, number, number][] = [
    ['two books of different classes', average(strange), 0.012], ['the most alike of different classes', Math.max(...strange), 0.15], ['the headings of different classes', average(apart.map((pair) => common({ ...pair, of: 'heads' }))), 0.08],
    ['any two books', average(pairs.map((pair) => common({ ...pair, of: 'shapes' }))), 0.035],
  ]
  if (process.env.CENTURY_PRINT) console.log(middle, limits)
  for (const [what, share, limit] of limits) assert.ok(share < limit, `${what} share ${(share * 100).toFixed(2)} per cent of their sentences`)
  // No sentence comes back in more than one book of four.
  const times = new Map<string, number>()
  for (const { shapes } of spread) for (const shape of new Set(shapes)) times.set(shape, (times.get(shape) ?? 0) + 1)
  assert.deepEqual([...times].filter(([, count]) => count > spread.length / 4), [])
  // No title comes twice among two hundred neighbours.
  const twice = reports.flatMap((report, k) => reports.slice(k + 1, k + 200).filter((other) => other.title === report.title).map((other) => `${report.seed} and ${other.seed}: ${report.title}`))
  assert.deepEqual(twice, [])
})

test('a war between states that somebody won is told as won, by whom, and what became of the loser', () => {
  /** The same century with its wars decided: one in three won, one in three with a new government in the other capital, and Taiwan under Beijing. */
  const decidedIn = (record: Century): Century => ({
    ...record,
    events: record.events.map((event) => {
      // Nobody wins a war that a nuclear weapon ended.
      if (event.type !== 'interstate-end' || event.because.some((n) => record.events[n]?.type === 'nuclear-use')) return event
      if (event.places.includes('CHN') && event.places.includes('TWN')) return { ...event, detail: 'taken', about: 'CHN' }
      // Whom the real defeat broke is not known of this one.
      return event.n % 3 === 2 ? event : { ...event, detail: event.n % 3 === 0 ? 'won' : 'ousted', about: event.places[event.n % 2], actors: undefined }
    }),
  })
  const strait = (record: Century): boolean => record.events.some((event) => event.type === 'interstate-war' && event.places.includes('CHN') && event.places.includes('TWN'))
  const seen = { won: 0, ousted: 0, taken: 0, end: 0, line: 0 }
  for (const record of [...sample.filter(strait), ...sample.filter((entry) => !strait(entry)).slice(0, 120)].map(decidedIn)) {
    // An island that is governed from Beijing goes to war with it once.
    const held = record.events.find((event) => endingOf({ event: event })?.how === 'taken')
    if (held && record.events.some((event) => event.n > held.n && event.places.join() === held.places.join())) continue
    const book = write({ century: record, words: words }), text = book.chapters.flatMap((chapter) => chapter.paragraphs)
    assert.deepEqual(faultsOf({ book: book, record: record }), [])
    const citing = Map.groupBy(text.flatMap((paragraph) => [...paragraph.matchAll(/\{(\d+)\}/g)].map((found) => ({ n: Number(found[1]), paragraph: paragraph }))), ({ n }) => n)
    for (const [n, places] of citing) {
      const ending = endingOf({ event: record.events[n] })
      if (!ending) continue
      seen[ending.how]++
      // Later lines go on from it, about a ferry or a school. One passage says who won or lost.
      if (ending.winner !== null) assert.ok(places.some(({ paragraph }) => [ending.winner, ending.loser].some((iso3) => paragraph.includes(words.names[iso3])) || /Beijing|Taipei|Kabul|Tehran/.test(paragraph)), `future ${record.seed}: ${places.map(({ paragraph }) => paragraph).join(' / ')}`)
    }
  }
  assert.ok(seen.won >= 5 && seen.ousted > 10 && seen.taken > 3, JSON.stringify(seen))
})

test('where a defeat broke an organisation of the loser, nobody is left in office', () => {
  /** Whose file says that the other side lost and still governs. */
  const winner = (places: string[]): string | undefined => places.find((iso3, k) => places.length === 2 && words.local[iso3]?.rivals[places[1 - k]]?.ends?.wonStays)
  /** Afghanistan and Pakistan fight often, Saudi Arabia and Yemen seldom: they change places, so that both files are read. */
  const swapped: Record<string, string[]> = { 'AFG,PAK': ['SAU', 'YEM'], 'SAU,YEM': ['AFG', 'PAK'] }
  /** The same century with every such war won, and what its history says from the sentence of the victory on. */
  const told = ({ record, actors, swap }: { record: Century; actors: string[]; swap: boolean }): { places: string; text: string }[] => {
    const events = record.events.map((event) => (swap && swapped[event.places.join()] ? { ...event, places: swapped[event.places.join()] } : event))
      .map((event): Happening => (event.type === 'interstate-end' && winner(event.places) !== undefined ? { ...event, detail: 'won', about: winner(event.places), actors: actors } : event))
    const paragraphs = write({ century: { ...record, events: events }, words: words }).chapters.flatMap((chapter) => chapter.paragraphs)
    return events.filter((event) => event.type === 'interstate-end' && winner(event.places) !== undefined).flatMap((event) => paragraphs.filter((text) => text.includes(`{${event.n}}`)).map((text) => ({ places: event.places.join(), text: fromMark({ text: text, n: event.n }) })))
  }
  const many = [...sample, ...Array.from({ length: 60 }, (_, k) => century({ setup: setup, seed: 20 + k, to: 2100 }))]
  const all = (actors: string[]): { places: string; text: string }[] => many.flatMap((record, k) => told({ record: record, actors: actors, swap: k % 2 === 0 }))
  const kept = all([]).filter(({ text }) => staying.test(text)), broken = all(['mock'])
  assert.ok(kept.length >= 2 && new Set(kept.map(({ places }) => places)).size >= 2, `an unbroken loser is often said to stay: ${kept.map(({ places }) => places).join(' ')}`)
  assert.ok(new Set(broken.map(({ places }) => places)).size >= 2)
  assert.deepEqual(broken.filter(({ text }) => staying.test(text)), [])
})

test('a history says what became of ordinary life, keeps the promise of its first line and ends on an image', () => {
  const kinds = new Map<string, number>(), subjects = new Map<string, number>(), titles = new Set<string>(), named = new Set<string>()
  let better = 0, silent = 0
  for (const record of sample) {
    const book = write({ century: record, words: words }), plan = planOf({ century: record, words: words }), items = plan.chapters.flatMap((chapter) => chapter.items), seat = seatOf({ seed: record.seed }), what = `future ${record.seed}`
    const at = (year: number): number => (year - record.from) * record.ids.length + record.ids.indexOf(seat.iso3), end = at(record.stopped ?? record.to), spoken = items.map((item) => item.said?.moment)
    // A country that fights in fifty of the years may have none left for it, and no more than one history in ten is silent.
    if (record.stopped === null && (record.series.gdp[end] >= 2 * record.series.gdp[at(record.from)] || record.series.life[end] >= record.series.life[at(record.from)] + 6)) {
      const fought = Array.from({ length: record.to - record.from + 1 }, (_, k) => record.series.civil[at(record.from + k)]).filter((state) => state > 0).length
      better++
      silent += Number(!spoken.includes('richer') && !spoken.includes('healthier'))
      assert.ok(fought > 50 || (['richer', 'healthier', 'poorer'] as const).some((moment) => spoken.includes(moment)), what)
    }
    // The line under the title names an event that a passage tells, with its year, and a whole sentence gives its odds.
    const subject = plan.subject!, told = book.chapters.flatMap((chapter) => chapter.paragraphs), text = [...told, ...book.closing].join(' ')
    assert.ok(book.subject && /^\p{Lu}.*[.]$/u.test(book.subject.text) && !/[{}]|undefined/.test(`${book.subject.text}${book.subject.odds}`), `${what}: ${book.subject?.text}`)
    assert.match(book.subject.odds, /^\p{Lu}.* in (?:fewer than )?\d+ of 100 futures\.$/u, what)
    subjects.set(subject.id, (subjects.get(subject.id) ?? 0) + 1)
    titles.add(book.title)
    named.add(book.subject.text)
    assert.ok(told.some((paragraph) => paragraph.includes(`{${subject.event.n}}`)), `${what}: ${book.subject.text}`)
    assert.ok(!/\$\d/.test(book.subject.text), `${what}: ${book.subject.text}`)
    // The office has the last word. The figures stand in the maps below it.
    assert.equal(book.closing.length, 1, what)
    assert.doesNotMatch(text, /\$\d[^.]* a day/, `${what}: a figure in a scene`)
    const last = book.closing.at(-1)!, ending = office({ iso3: seat.iso3 }).lines['end good']?.find((line) => last.slice(0, 25) === line.text.replace('{last}', String(record.to)).slice(0, 25))
    if (ending?.kind) kinds.set(ending.kind, (kinds.get(ending.kind) ?? 0) + 1)
  }
  assert.ok(better > 80 && silent <= better / 10, `${silent} of ${better} say nothing of a better life`)
  assert.ok(kinds.size >= 5 && Math.max(...kinds.values()) <= 0.35 * [...kinds.values()].reduce((sum, count) => sum + count, 0), JSON.stringify([...kinds]))
  // Each of the ten thousand futures has a title and a line of its own (scripts/century/titles.ts).
  assert.deepEqual([words.titled?.titles.length, words.titled?.subjects.length, titles.size, named.size], [10000, 10000, sample.length, sample.length])
  assert.ok(subjects.size >= 20 && Math.max(...subjects.values()) <= sample.length / 6, JSON.stringify([...subjects]))
})

test('a visitor who opens fifteen futures meets no office twice and no paragraph twice, and a link gives the same text to everybody', () => {
  const places = { ...words, local: {} }
  for (const first of [17, 4211]) {
    let had = hadNothing()
    const paragraphs = new Set<string>(), offices = new Set<string>(), titles = new Set<string>(), sentences: string[] = []
    for (let k = 0; k < 15; k++) {
      const record = century({ setup: setup, seed: 1 + (first + 613 * k) % 10000, to: 2100 }), book = toldTo({ century: record, words: words, had: had }), what = `future ${record.seed} told as ${book.telling}`
      const own = [book.opening, ...book.chapters.flatMap((chapter) => chapter.paragraphs), ...book.closing].map((text) => text.replace(/\{\d+\}/g, ''))
      assert.deepEqual(own.filter((text) => paragraphs.has(text)), [], what)
      assert.ok(!offices.has(book.by!) && !titles.has(book.title), what)
      for (const text of own) paragraphs.add(text)
      offices.add(book.by!); titles.add(book.title); sentences.push(...own.flatMap((text) => sentencesOf({ text: text }).filter((sentence) => sentence.split(' ').length > 6)))
      assert.deepEqual(faultsOf({ book: book, record: record }), [], what)
      // The address holds what a browser needs that knows nothing of this reader, and has only the files of the countries that the history names.
      const telling = tellingOf({ code: book.telling }), files = placesOf({ choices: chosen({ century: record, words: places, telling: telling }) })
      assert.deepEqual(write({ century: record, words: { ...words, local: Object.fromEntries(files.flatMap((iso3) => (words.local[iso3] ? [[iso3, words.local[iso3]]] : []))) }, telling: telling }), book, what)
      assert.ok(book.telling!.length < 160, what)
      had = haveRead({ had: had, book: book })
    }
    assert.ok(sentences.length - new Set(sentences).size <= 6, `${sentences.length - new Set(sentences).size} sentences came back`)
  }
})

test('a nuclear weapon is told by an account of its own, which fits the pair, the dead and whether there was a war', () => {
  const accounts = Object.values(words.local).flatMap((telling) => Object.entries(telling.rivals).flatMap(([other, { bombs = [] }]) => bombs.map((bomb) => ({ ...bomb, pair: [telling.iso3, other].sort().join('-'), last: bomb.text[1] }))))
  assert.ok(accounts.length >= 30 && new Set(accounts.map(({ last }) => last)).size === accounts.length)
  const told = Array.from({ length: 360 }, (_, seed) => century({ setup: setup, seed: seed, to: 2100 })).flatMap((record) => {
    const few = record.events.filter((event) => event.type === 'nuclear-use' && event.detail === 'few')
    if (few.length === 0) return []
    const { chapters } = write({ century: record, words: words }), text = chapters.flatMap((chapter) => chapter.paragraphs).map((paragraph) => paragraph.replace(/\{\d+\}/g, '')), ids = new Set(chapters.flatMap((chapter) => chapter.set!.map(({ id }) => id)))
    // The others stand in the list, or in the passage of a larger one of the same war.
    return few.filter((event) => ids.has(`grave:${event.key}`)).map((event) => {
      const pair = [...event.places].sort().join('-'), used = accounts.filter((account) => account.pair === pair && text.includes(account.last))
      for (const account of used) assert.ok(account.sizes.includes(sizeOf({ dead: event.size ?? 0 })) || few.filter((other) => [...other.places].sort().join('-') === pair).length > 1, `future ${record.seed}: ${event.size} dead in “${account.last.slice(0, 60)}”`)
      return { pair: pair, account: used[0]?.last ?? null }
    })
  })
  const whole = told.filter(({ account }) => account !== null), times = [...Map.groupBy(whole, ({ account }) => account).values()].map((all) => all.length)
  // Allies of the two may use one as well, between countries that no file joins.
  const known = new Set(accounts.map(({ pair }) => pair)), paired = told.filter(({ pair }) => known.has(pair))
  assert.ok(told.length > 40 && whole.length >= 0.8 * paired.length && whole.length >= 0.65 * told.length, `${whole.length} of ${told.length} have an account of their own, and ${paired.length} are of a pair that has some`)
  // Of all the bombs that a visitor can meet, no account tells more than one in seven.
  assert.ok(times.length >= 18 && Math.max(...times) <= whole.length / 7, `${times.length} accounts, the commonest told ${Math.max(...times)} times of ${whole.length}`)
})

test('a list whose parts have an “and” of their own is kept apart by semicolons', () => {
  assert.equal(list(['Peru', 'Chile', 'Bolivia']), 'Peru, Chile and Bolivia')
  assert.equal(list(['the war between India and Pakistan', 'the slump']), 'the war between India and Pakistan; and the slump')
  assert.equal(list(['a', 'the war between India and Pakistan', 'b']), 'a; the war between India and Pakistan; and b')
})

test('wars are joined to their ends', () => {
  const record = century({ setup: setup, seed: 12, to: 2100 }), arcs = arcsOf({ events: record.events }).flatMap((arc) => [arc, ...arc.allies])
  assert.ok(arcs.length > 0)
  for (const arc of arcs) assert.ok((arc.end === null || arc.end.year >= arc.war.year) && !(arc.end && arc.struck))
})

test('the sentences of the countries and of the world are told in the past', () => {
  const irregular = 'was were had did came went took gave made said found left lost won held began kept built brought bought sold told became ran sat stood spoke wrote drew grew fell rose broke chose drove ate flew knew saw sang sank swam threw wore cut put set shut hit let read cost sent spent lent met paid led fed bled fled slept felt dealt meant hung stuck struck dug swung rang drank forgot got hid rode shook shot stole tore woke could would might bore caught taught thought sought fought laid lay split quit spread beat bent bound swore withdrew shrank'
  const past = new RegExp(`\\b(${irregular.split(' ').join('|')}|\\p{L}+ed)\\b`, 'iu')
  const written = Object.values(words.local).flatMap((telling) => [...telling.coup, ...telling.uprising, ...telling.falls, ...telling.rises, ...telling.slump, ...Object.values(telling.threads), ...Object.values(telling.divides).flatMap((divide) => [...divide.war, divide.peace, divide.fades]), ...Object.values(telling.rivals).flatMap((rival) => [rival.war, rival.peace])])
  const world = [words.technologies, words.hazards, words.scheduled].flatMap((entries) => Object.values(entries).flatMap((entry) => [entry.headline, ...(entry.off ? [entry.off] : [])]))
  assert.deepEqual([...written, ...world].filter((text) => !past.test(text)), [])
})
