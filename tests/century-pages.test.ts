import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { geoContains } from 'd3-geo'
import countries from 'i18n-iso-countries'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { consequencesOf, ownEvents, toldIn, whatIf } from '../src/components/century/consequences.ts'
import { countryOf } from '../src/components/century/finding.ts'
import { alikeOf, glimpseOf, lastOf } from '../src/components/century/ends.ts'
import { filmOf, mostWords, plainOf, quoteOf, reelOf, volumeOf, type Beat } from '../src/components/century/film.ts'
import filmLines from '../src/data/century/film-lines.json' with { type: 'json' }
import { homes, lighter } from '../src/components/century/homes.ts'
import { handSaid, handsIn, inkOf, nightBook, saleList } from '../src/components/century/inks.ts'
import { nearbyOf } from '../src/components/century/nearby.ts'
import { offersOf } from '../src/components/century/offers.ts'
import { passagesOf, tellingOf, type Passage } from '../src/components/century/passages.ts'
import { exampleOf, foughtIn2000, offered, openedOf } from '../src/components/century/opened.ts'
import { glimpseFaults, promiseFaults } from '../src/components/century/promise.ts'
import { opened, reasonOf, withArticles, withSubject } from '../src/components/century/reasons.ts'
import { briefOf, firstOf, letteringOf, opensWhole, pageOf, passagesIn, readingsOf, searchBooks } from '../src/components/century/shelf.ts'
import { livesOf } from '../src/components/century/tolls.ts'
import { anotherFuture, anotherOf, beside, futureOf, nextOf, turnsOf, waysOf } from '../src/components/century/today.ts'
import { namedIn, speakerFaults, speakersOf } from '../src/components/century/voices.ts'
import { deadOf, killedOf, labelled, sparedBy, tollOf } from '../src/components/century/tolls.ts'
import type { Book } from '../src/model/century/book.ts'
import { linesOf } from '../src/model/century/lines.ts'
import { orderOf } from '../src/model/century/order.ts'
import { endingOf, labelOf, noteOf, type Note } from '../src/model/century/notes.ts'
import { loadFacts, loadSetup, loadWords } from '../src/model/century/load.ts'
import { century } from '../src/model/century/engine.ts'
import { published, writtenBooks } from '../src/model/century/published.ts'
import { atStart, lasted, lastsIn } from '../src/model/century/replay-words.ts'
import type { Score } from '../src/model/century/replay.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { tell, unpack } from '../src/model/century/telling.ts'
import type { Fact, Words } from '../src/model/century/words.ts'

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T

test('every written book has a home: the town its author names, in the country it lies in, and a line on who speaks', () => {
  const world = read<Topology<{ countries: GeometryCollection<{ name: string }> }>>('node_modules/world-atlas/countries-10m.json')
  const shapes = feature(world, world.objects.countries).features, books = writtenBooks()
  assert.deepEqual(Object.keys(homes).map(Number).sort((a, b) => a - b), books.map((book) => book.seed).sort((a, b) => a - b))
  for (const book of books) {
    const home = homes[book.seed]
    assert.ok(book.by?.includes(home.name), `${book.title}: ${home.name} is not in “${book.by}”`)
    const own = shapes.find((shape) => String(shape.id) === countries.alpha3ToNumeric(home.iso3))
    // A harbour stands on the line of the coast, which the map draws a few kilometres off.
    const [lon, lat] = home.point, around = [-0.1, 0, 0.1].flatMap((x) => [-0.1, 0, 0.1].map((y): [number, number] => [lon + x, lat + y]))
    assert.ok(own !== undefined && around.some((point) => geoContains(own, point)), `${home.name} does not lie in ${home.iso3}`)
    assert.ok(/^[A-Z].{40,125}\.$/.test(home.says) && !home.says.includes(book.title), `${book.title}: ${home.says}`)
  }
})

/** A made-up century of four states, in which nothing changes but what `events` says. */
function made({ events }: { events: Partial<Happening>[] }): Century {
  const ids = ['CHN', 'TWN', 'USA', 'IRN'], years = 76, flat = (value: number): Float64Array => new Float64Array(years * ids.length).fill(value)
  const names = ['pop', 'gdp', 'life', 'child', 'fertility', 'libdem', 'civil', 'interstate', 'co2', 'killed', 'health', 'safety', 'comfort', 'surroundings', 'living']
  return {
    seed: 7, from: 2025, to: 2100, ids: ids, stopped: null, scales: {}, series: Object.fromEntries(names.map((name) => [name, flat(name === 'pop' ? 5e7 : ['killed', 'civil', 'interstate'].includes(name) ? 0 : 0.5)])),
    world: Array.from({ length: years }, (_, k) => ({ year: 2025 + k, pop: 2e8, dead: 0, gdp: 2e4, life: 70, warming: 1.4, living: 50 })),
    events: events.map((event, n) => ({ n: n, key: `${event.type}:${event.places?.join('-')}:${event.year}`, because: [], ...event })),
  } as unknown as Century
}
const words: Words = { ...loadWords(), local: {} }

test('how a war ends reaches the notes, the consequences, the question of the film and the globe', () => {
  const war = { type: 'interstate-war', year: 2034, places: ['CHN', 'TWN'] } as const
  const cases = [
    { event: { places: ['CHN', 'TWN'], detail: 'taken', about: 'CHN' }, winner: 'CHN', label: 'Beijing takes Taiwan', film: 'Beijing takes Taiwan.', what: 'What if Beijing had not taken Taiwan in 2036?', not: 'Beijing does not take Taiwan in 2036.', first: 'TWN' },
    { event: { places: ['IRN', 'USA'], detail: 'ousted', about: 'USA' }, winner: 'USA', label: 'The United States brings down the government of Iran', film: 'The United States topples the government of Iran.', what: 'What if the United States had not brought down the government of Iran in 2036?', not: 'The United States does not bring down the government of Iran in 2036.', first: 'IRN' },
    { event: { places: ['IRN', 'USA'], detail: 'won', about: 'IRN' }, winner: 'IRN', label: 'Iran wins its war with the United States', film: 'Iran beats the United States.', what: 'What if Iran had not won its war with the United States in 2036?', not: 'Iran does not win its war with the United States in 2036.', first: 'USA' },
    { event: { places: ['IRN', 'USA'], detail: 'ceasefire line' }, winner: null, label: 'Ceasefire between Iran and the United States', film: null, what: 'What if there had been no ceasefire between Iran and the United States in 2036?', not: null, first: null },
    { event: { places: ['IRN', 'USA'], detail: 'end' }, winner: null, label: 'Peace between Iran and the United States', film: null, what: 'What if there had been no peace between Iran and the United States in 2036?', not: null, first: null },
    // What the pages do not know counts as an end without a winner, whoever it names.
    { event: { places: ['IRN', 'USA'], detail: 'unheard of', about: 'USA' }, winner: null, label: 'Peace between Iran and the United States', film: null, what: 'What if there had been no peace between Iran and the United States in 2036?', not: null, first: null },
  ]
  assert.equal(whatIf({ type: 'hazard', year: 2053, label: 'Eruption of the size of Tambora, somewhere in the world' }), 'What if the eruption of the size of Tambora had never come?')
  for (const { event: ending, winner, label, film, what, not, first } of cases) {
    const places = ending.places, end = { type: 'interstate-end', year: 2036, size: 40, ...ending } as Partial<Happening>
    // A slump is taken out, and the fight is gone with it, or comes instead.
    const slump: Partial<Happening> = { type: 'slump', year: 2030, places: ['USA'] }
    const was = made({ events: [slump, { type: 'clash', year: 2035, places: [...places] }, end] }), now = made({ events: [] }), event = was.events[2]
    assert.equal(endingOf({ event: event })?.winner, winner)
    assert.equal(labelOf({ event: event, words: words }), label)
    assert.equal(whatIf({ type: event.type, year: event.year, label: label }), what)
    assert.equal(ownEvents({ run: was, iso3: places[0], words: words }).some((own) => own.label === label), winner !== null, label)

    const passage = (content: string): Passage[] => [{ id: '2030-1', year: 2036, content: content, places: [], kind: 'story', dated: true, shown: 2036 } as unknown as Passage]
    const goes = consequencesOf({ was: was, now: now, cut: was.events[0], words: words, told: toldIn({ was: was, now: now, before: passage('It ended that year.{2}'), after: passage('[-It ended that year.-]') }) })
    assert.deepEqual(goes.named.map((entry) => [entry.text, entry.at]), not === null ? [] : [[not, '2030-1']])
    const other = made({ events: [slump] }), comes = consequencesOf({ was: other, now: was, cut: other.events[0], words: words, told: toldIn({ was: other, now: was, before: [], after: passage('It ended that year.{2}') }) })
    assert.deepEqual(comes.named.map((entry) => entry.text), not === null ? [] : [`${label} in 2036.`])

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

test('the figures beside the globe: one for one event, none over another', () => {
  // 8.9 billion fewer killed without an event that killed 9.0: one figure. Half as many again is another matter.
  assert.deepEqual([sparedBy({ spared: 8.9e9, own: 9e9 }), sparedBy({ spared: 4.5e9, own: 9e9 }), sparedBy({ spared: -3e6, own: 0 })], [9e9, 4.5e9, -3e6])
  assert.deepEqual([killedOf({ dead: 9e9, left: 4e8 }), killedOf({ dead: 8.7e7, left: 9e9 })], ['9.0 of 9.4 billion', '87 million'])

  const at = (marks: { at: number; dead: number; text: string }[]): (string | undefined)[] => {
    const kept = labelled({ marks: marks.map((mark) => ({ ...mark, x: ((mark.at - 2025) * 100) / 75 })) })
    return marks.map((mark) => kept.get(mark.at)?.side)
  }
  const [small, great] = [{ at: 2060, dead: 87e6, text: '87 million killed' }, { at: 2063, dead: 23e8, text: '2.3 of 9.1 billion killed' }]
  assert.deepEqual(at([small, great]), ['left', 'right'], 'a number stands beside its mark rather than over a neighbour')
  assert.deepEqual(at([{ at: 2026, dead: 8e6, text: '8 million killed' }, { at: 2062, dead: 23e8, text: '2.3 billion killed' }, { at: 2099, dead: 9e6, text: '9 million killed' }]), ['right', 'on', 'left'], 'no number leaves the chart')
  assert.deepEqual(at([{ at: 2032, dead: 13e6, text: '13 million killed' }, { at: 2044, dead: 9e9, text: '9.0 of 9.2 billion killed' }]), [undefined, 'right'], 'the smaller of two neighbours gives way where there is no room')
})

test('the replay page tells how long fighting lasts where the file holds it, and does without where it does not', () => {
  const share = (truth: number, engine: number): { truth: number; engine: number } => ({ truth: truth, engine: engine })
  const score = ({ from, brief, war }: { from: number; brief: { truth: number; engine: number }; war: { truth: number; engine: number } }): Score => ({ from: from, lasts: { brief: brief, stillWar: war } }) as unknown as Score
  assert.equal(lastsIn({ score: {} as Score }), null)
  assert.equal(lasted({ scores: [score({ from: 1990, brief: share(0.4, 0.45), war: share(0.5, 0.42) }), score({ from: 2000, brief: share(0.4, 0.31), war: share(0.5, 0.52) })] }), 'The engine comes within 10 points of the record 4 times out of 4.')
  assert.equal(lasted({ scores: [score({ from: 1990, brief: share(0.4, 0.55), war: share(0.5, 0.3) }), score({ from: 2000, brief: share(0.4, 0.6), war: share(0.5, 0.52) })] }),
    'The engine comes within 10 points of the record 1 time out of 4. In the engine, new conflicts end within a year too often (from 1990 and 2000) and wars go on too seldom (from 1990).')
  const total = { id: 'now', name: '', unit: '', truth: 33, low: 20, middle: 30, high: 40 }
  assert.deepEqual([atStart({ total: total }), atStart({ total: { ...total, start: 28 } })], [null, 28])
})

test('the first page: one future a day for everybody, another one that this browser has not opened, and three ways in', () => {
  const written = Object.keys(homes).map(Number), register = (seed: number): boolean => homes[seed].register
  const spines = written.map((seed, k) => ({ seed: seed, worth: k, stops: seed === 1968 || seed === 1093 ? 2064 : null, title: '', line: '' }))
  const turns = turnsOf({ spines: spines })
  assert.deepEqual([...turns].sort((a, b) => a - b), written.filter((seed) => seed !== 1968 && seed !== 1093).sort((a, b) => a - b), 'every history that reaches 2100 has its day')
  // The same day gives the same future at any hour, the next day another, and the turn begins again.
  const on = (day: number, hour = 12): number => futureOf({ turns: turns, date: new Date(2026, 11, day, hour, 30) })
  assert.equal(on(24, 0), on(24, 23))
  assert.deepEqual(turns.map((_, k) => on(24 + k)), turns)
  assert.equal(on(24 + turns.length), turns[0])
  assert.equal(on(23), turns.at(-1))
  assert.deepEqual(beside({ turns: turns, date: new Date(2026, 11, 31, 23, 59) }), { before: on(30), after: futureOf({ turns: turns, date: new Date(2027, 0, 1) }) })

  // Every frame but one has been opened: the next future has that one.
  const frameOf = ({ seed }: { seed: number }): number => seed % 10
  let k = 0
  const luck = (): number => ((k++ * 37) % 100) / 100
  const next = anotherFuture({ futures: 100, written: [7], opened: [1, 2, 3, 4, 5, 6, 8, 9, 10], frameOf: frameOf, luck: luck })
  assert.equal(next % 10, 7)
  assert.notEqual(next, 7, 'a written history is not dealt')
  const all = anotherFuture({ futures: 100, written: [], opened: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], frameOf: frameOf, luck: luck })
  assert.ok(all % 10 <= 3 && all % 10 >= 1, 'once every frame has been opened, those opened longest ago come back')

  // Whoever asks for another future gets a history written in full, one after the other, and then those that the program tells.
  const met: number[] = []
  for (let at = 366; at !== 7000 && met.length < 99; ) { met.push(at); at = anotherOf({ written: written, seed: at, opened: met, deal: () => 7000 }) }
  assert.deepEqual([...met].sort((a, b) => a - b), [...written].sort((a, b) => a - b))

  // What to read next is unopened first, and never puts two offices with a register in a row.
  for (const seed of written) for (const opened of [[], written.slice(0, 9)]) {
    const row = nextOf({ written: written, seed: seed, opened: opened, count: 4 })
    assert.equal(new Set([seed, ...row]).size, 5)
    assert.ok([seed, ...row].every((entry, at, line) => at === 0 || !(register(entry) && register(line[at - 1]))), `after ${seed}: ${row.join(', ')}`)
  }
  // The first opens the page: a funny one. The strongest, a love story and a dark one follow the book of the day. What has been opened, and the future of the day, give way.
  assert.deepEqual(waysOf({ written: written, opened: [] }).map((way) => way.seed), [366, 242, 9694, 1968])
  assert.ok(waysOf({ written: written, opened: [366], today: 242 }).every((way) => way.seed !== 366 && way.seed !== 242))
  for (const today of turns) { const ways = waysOf({ written: written, opened: written, today: today }); assert.ok(ways.length === 4 && ways.every((way) => way.seed !== today), `the ways on the day of ${today}`) }
  // What stood under one last page does not stand under the next, and not every history told by the program ends on the same two.
  const under = nextOf({ written: written, seed: 7000, opened: [] })
  assert.ok(nextOf({ written: written, seed: 7000, opened: [], offered: under }).every((seed) => !under.includes(seed)))
  assert.ok(nextOf({ written: written, seed: 366, opened: written.filter((seed) => seed !== 1256 && seed !== 377), offered: [1256, 377] }).every((seed) => seed === 1256 || seed === 377), 'one offered before comes before one that was read')
  assert.ok(new Set([7000, 7001, 7003, 7010].map((seed) => nextOf({ written: written, seed: seed, opened: [] }).join())).size > 2)
})

test('a title keeps inside its spine, a hand finds a country, and the film rests longest at the heaviest events', () => {
  for (const book of writtenBooks()) {
    const { lines, wide } = letteringOf({ title: book.title, high: 7.4 })
    assert.equal(lines.join(' '), book.title)
    assert.ok(lines.every((line) => line.length * 0.47 <= 7.4) && wide >= lines.length * 0.88, book.title)
  }
  const countries: [string, string][] = [['NER', 'Niger'], ['NGA', 'Nigeria'], ['CIV', 'Côte d’Ivoire'], ['NLD', 'the Netherlands'], ['GBR', 'the United Kingdom']]
  const type = (typed: string, enter = false): string | null => countryOf({ typed: typed, countries: countries, enter: enter })
  assert.deepEqual([type('Niger'), type('Niger', true), type('nigeria'), type('cote', true), type('Netherlands'), type('kingdom', true), type('xx', true), type('')], [null, 'NER', 'NGA', 'CIV', 'NLD', 'GBR', null, null])

  const beats = [2030, 2040, 2050, 2060, 2070, 2080].map((year, rank): Beat => ({ n: rank, year: year, places: ['FRA'], line: '', says: '', weight: 1, heavy: true, rank: rank }) as unknown as Beat)
  const holds = reelOf({ beats: beats, home: [], stops: null }).filter((stop) => stop.beat !== null).map((stop) => stop.hold)
  assert.ok(Math.min(...holds.slice(0, 4)) > Math.max(...holds.slice(4)))
  // While it rests, the text stands at the passage that tells the event near its own year.
  const passage = ({ id, year, content }: { id: string; year: number; content: string }): Passage => ({ id: id, year: year, content: content, kind: 'story' }) as unknown as Passage
  const passages = [passage({ id: 'near', year: 2040, content: 'War.{4}' }), passage({ id: 'far', year: 2080, content: 'They remember.{5}{4}' }), passage({ id: 'same', year: 2045, content: 'Something else.{6}' })]
  assert.deepEqual([4, 5].map((n) => tellingOf({ passages: passages, n: n, year: n === 4 ? 2041 : 2045 })?.id), ['near', undefined], 'another event of the same year is not this one')
})

test('a plain line opens every written history, and what is behind an event begins with a sentence anybody understands', () => {
  const setup = loadSetup({ from: 2025 }), all = loadWords(), run = century({ setup: setup, seed: 757, to: 2100 })
  const book = writtenBooks().find((entry) => entry.seed === 757)!
  const data = tell({ century: run, words: { ...all, local: {} }, book: book }), volume = volumeOf({ run: run, data: data, words: { ...all, local: {} } })
  assert.match(plainOf(volume), /^In this future .+\.$/)

  // Every disaster of the calendar has its own reason and says its chance as people do.
  const working = /\bones below\b|\bjudged\b|the model (gives|draws|puts)|\bundefined\b|\bnull\b|\bNaN\b/i
  const note = (part: Partial<Note>): Note => ({ n: 1, key: '', year: 2050, type: 'hazard', places: [], label: '', because: [], fact: null, cut: true, ...part })
  for (const hazard of setup.hazards) {
    const type = hazard.id.startsWith('pandemic') ? 'pandemic' : 'hazard', fact: Fact = { today: `${hazard.published ?? ''} judged.`, source: null }
    const reason = reasonOf({ note: note({ type: type, fact: { id: hazard.id, file: 'world' } }), fact: fact, setup: setup, names: all.names })
    assert.match(reason.says ?? '', /^We gave this a chance of about (\d+(\.\d+)? in 100|1 in [\d,]+) a year, because (?!that is what).+\.$/, hazard.id)
    assert.ok(!working.test(`${reason.says} ${reason.how}`), hazard.id)
  }
  // The notes of a whole century, with the facts they grow from.
  const facts = new Map<string, Record<string, Fact>>(), file = (name: string): Record<string, Fact> => { if (!facts.has(name)) facts.set(name, loadFacts({ file: name }) as Record<string, Fact>); return facts.get(name)! }
  for (const event of run.events) {
    const own = noteOf({ event: event, century: run, words: all }), fact = own.fact === null ? null : (file(own.fact.file)[own.fact.id] ?? null)
    const { says, today, how } = reasonOf({ note: own, fact: fact, setup: setup, names: all.names })
    assert.ok(says !== null && /^[A-Z].+\.$/.test(says) && says.length < 260, `${own.label}: ${says}`)
    assert.ok(!working.test(says) && !/\bThe model (gives|draws|puts)\b|\bjudged\b/.test(`${today} ${how}`), `${own.label}: ${today} ${how}`)
  }
  // A line of a file on a rival is told with its subject.
  const line = (text: string): string => withSubject({ text: text, rival: 'Israel', of: 'Iran' })
  assert.deepEqual([line('Struck Iran in June 2025.'), line('Accused by Tehran of the blast.'), line('Ally since 1979.'), line('Its new port.'), line('Both claim the field.')],
    ['Israel struck Iran in June 2025.', 'Israel is accused by Tehran of the blast.', 'Israel: ally since 1979.', 'Israel: Iran’s new port.', 'Both claim the field.'])
  assert.equal(withArticles({ text: 'Sellers were United States (14 per cent) and Netherlands (2 per cent).', names: all.names }), 'Sellers were the United States (14 per cent) and the Netherlands (2 per cent).')
  assert.deepEqual(opened({ text: 'It cost 3.5 billion dollars. Then it closed. Nobody asked why.', most: 45 }), { first: 'It cost 3.5 billion dollars. Then it closed.', rest: 'Nobody asked why.' })
})

test('two books are set in the ink of each hand, and the people of a book are named under its title', () => {
  const book = writtenBooks().find((entry) => entry.seed === nightBook)!
  const cut = (content: string): string[] => handsIn({ seed: nightBook, content: content }).map(({ ink, text }) => `${ink}: ${text}`)
  assert.deepEqual(cut('2 May 2050. Lights correct. In red: No. It was west. 3 May. Rain. In pencil, by post: Yes.'), ['null: 2 May 2050. Lights correct. ', 'red: In red: No. It was west. ', 'null: 3 May. Rain. ', 'pencil: In pencil, by post: Yes.'])
  assert.deepEqual(cut('I came in pencil and [-in red: old-][+in red: new+] went.'), ['null: I came in pencil and [-in red: old-][+in red: new+] went.'], 'a corrected sentence stays whole')
  // Nothing is lost, and all of the first five hands keep entries of their own.
  const entries = book.chapters.flatMap((chapter) => [...chapter.paragraphs, ...chapter.elsewhere].map((content) => ({ content: content, year: Number(/\b(20\d\d)\. /.exec(content)?.[1] ?? chapter.to) })))
  for (const { content } of entries) assert.equal(handsIn({ seed: nightBook, content: content }).map((part) => part.text).join(''), content)
  assert.deepEqual(new Set(entries.map((entry) => inkOf({ seed: nightBook, ...entry }))), new Set(['blue', 'green', 'black', 'red', 'pencil']))
  for (const { content, year } of entries) if (/^\S+ \S+ \d{4}\. 1\. /.test(content)) assert.equal(inkOf({ seed: nightBook, content: content, year: year }), 'black')

  // The list of the sale: Tama's lots are typed, what Frankie wrote on her copy is blue, and Mack writes in pencil.
  const sale = writtenBooks().find((entry) => entry.seed === saleList)!, lots = sale.chapters.flatMap((chapter) => [...chapter.paragraphs, ...chapter.elsewhere])
  const said = (start: string): string => handSaid({ seed: saleList, ink: inkOf({ seed: saleList, content: lots.find((text) => text.startsWith(start))!, year: 2050 }) })
  assert.deepEqual(['Lot 1. ', 'Thirty-four degrees', 'In pencil', 'So he asked what the cat'].map(said), ['Tama', 'Frankie', 'Mack', 'Tama'])
  assert.ok(sale.closing.every((text) => inkOf({ seed: saleList, content: text, year: 2100 }) === 'blue'))
  assert.deepEqual(handsIn({ seed: saleList, content: 'A lock on it. (M.: I had it back.) We married.' }).map(({ ink, text }) => `${ink}: ${text}`), ['null: A lock on it. ', 'pencil: (M.: I had it back.)', 'null:  We married.'])
  for (const content of lots) assert.equal(handsIn({ seed: saleList, content: content }).map((part) => part.text).join(''), content)
  // The books with more than four people name them.
  assert.deepEqual(writtenBooks().filter((entry) => entry.people !== undefined).map((entry) => entry.seed).sort((a, b) => a - b), [152, 366, 377, 379, 486, 585, 887, 1051, 1270, 1968])
})

test('lives are counted for an event only where it took them, and what a change adds to a book is marked once', () => {
  const small = livesOf({ own: 40_000, spared: -8e6, alive: -12e6 }), war = livesOf({ own: 2.1e9, spared: 2.1e9 - 1e7, alive: 2.6e9 })
  assert.equal(small, null, 'the luck of later years is not told as the work of a small war')
  assert.deepEqual(war, { count: 2.1e9, text: 'fewer killed', more: 2.6e9 }, 'the event’s own dead, where nothing else moves the sum')
  assert.deepEqual(livesOf({ own: 2e6, spared: 1e5, alive: 3e6 }), { count: 3e6, text: 'more alive in 2100', more: null })
  assert.deepEqual(livesOf({ own: 2e6, spared: 2.5e6, alive: -4e6 }), { count: 2.5e6, text: 'fewer killed', more: null })
  // The bombs of a war are an event of their own, and fall with the war: they count with it.
  const run = century({ setup: loadSetup({ from: 2025 }), seed: 1256, to: 2100 }), bombs = run.events.find((event) => event.type === 'nuclear-use' && (event.size ?? 0) >= 1e6)!, begun = run.events[bombs.because[0]]
  assert.deepEqual([deadOf({ event: begun, run: run }), tollOf({ event: begun, run: run })], [0, deadOf({ event: bombs, run: run })])
  // The words the narrator adds keep names of their own beside the passages that were there.
  const entry = (id: string, year: number, fate?: 'added' | 'written') => ({ id: id, year: year, places: [], kind: 'event' as const, ...(fate ? { fate: fate } : {}) })
  const set = [entry('2060-0', 2060), entry('2060-t', 2061, 'written'), entry('2060-a1', 2061, 'added'), entry('2060-3', 2064), entry('2060-c', 2069, 'written')]
  const all = passagesOf({ chapter: { from: 2060, to: 2069, title: '', inWhich: '', paragraphs: set.map(({ id }) => id), elsewhere: [], set: set }, notes: {} })
  assert.deepEqual(all.map((passage) => passage.id), set.map(({ id }) => id))
})

test('the first page shows one event taken out of a real book, and every history opens with its own words', () => {
  const example = exampleOf()!, book = writtenBooks().find((entry) => entry.seed === example.seed)!
  // The two texts begin alike and part ways, and neither shows a mark or a sign of the lines.
  assert.equal(example.was.text.slice(0, 40), example.now.text.slice(0, 40))
  assert.ok(example.was.text.startsWith('The night operator ') && !/late turn/i.test(example.was.text + example.now.text), 'she is called by her work')
  assert.notEqual(example.was.text, example.now.text)
  for (const { text } of [example.was, example.now]) assert.ok(text.length < 420 && !/[{}\[\]\n\t]/.test(text), text)
  assert.match(example.was.world, /^\d.* people die\.$/)
  // The living are the ones who were dead a moment ago: the same figure twice, and said so.
  assert.match(example.now.world, /^Those \d+(\.\d+)? [bm]illion people live on, and the century reaches 2100\.$/)
  assert.equal(/^\d+(\.\d+)?/.exec(example.was.world)![0], /\d+(\.\d+)?/.exec(example.now.world)![0])
  assert.ok(Object.keys(book.after ?? {}).some((n) => openedOf({ seed: example.seed }).volume.data.notes[n].key === example.key), 'the button opens a page its author wrote')

  const histories = offered()
  assert.equal(histories.length, writtenBooks().length)
  for (const { title, lead, kind, minutes, short, endings } of histories) {
    assert.ok(/^[A-Z].{10,75}[^.]$/.test(kind), `${title}: ${kind}`)
    assert.ok(/[.!?”’]$/.test(lead) && !/[{}\n]/.test(lead), `${title}: ${lead}`)
    assert.ok(short >= 4 && short <= 8 && minutes >= 2 * short, `${title}: ${short} of ${minutes} minutes`)
    assert.ok(endings > 0, `${title} has another ending`)
  }
  // The line before the example says whose book it is, and the game under it starts from the wars of its first day.
  assert.ok(/^The night operator of a telephone exchange /.test(example.says) && /green door.*dog/.test(example.says) && example.says.split('. ').length === 1, 'one sentence says who the operator is and what the dog has to do with it')
  assert.ok(foughtIn2000().length > 20 && foughtIn2000().every((iso3) => /^[A-Z]{3}$/.test(iso3)))

  // A book of sixteen minutes at most opens in full, a longer one on its short reading, and the other reading stands second.
  assert.deepEqual([16, 17].map((minutes) => opensWhole({ minutes: minutes })), [true, false])
  for (const entry of histories) {
    const [first, second] = readingsOf(entry), whole = entry.minutes <= 16
    assert.deepEqual([first.short, first.href, first.minutes, second.short, second.href, second.minutes], whole ? [false, pageOf(entry.seed), entry.minutes, true, briefOf(entry.seed), entry.short] : [true, briefOf(entry.seed), entry.short, false, pageOf(entry.seed), entry.minutes])
    const line = firstOf({ lead: entry.lead })
    assert.ok(entry.lead.startsWith(line) && line.length >= 20, `${entry.title}: ${line}`)
    assert.match(entry.mood, /^[A-Z][a-z]+$/, `${entry.title} reads ${entry.mood}`)
  }
  assert.deepEqual(histories.filter((entry) => entry.light).map((entry) => entry.seed).sort((a, b) => a - b), [...lighter].sort((a, b) => a - b))
  assert.deepEqual(searchBooks({ written: histories }).filter(({ words }) => /lighthouse/i.test(words)).map(({ title }) => title), ['All Lights Correct'])
})

test('every history promises what its record holds, and its other endings open on the words that give them their sense', () => {
  for (const book of writtenBooks()) {
    const { run, data } = published({ seed: book.seed }), faults = (promise: string): string[] => promiseFaults({ book: { ...book, promise: promise }, run: run, data: data })
    assert.deepEqual([...faults(book.promise ?? ''), ...glimpseFaults({ book: book })], [], book.title)
    // A figure that no longer holds is named, with what the record has.
    const figure = /\d+(\.\d+)?(?= [bm]illion)/.exec(book.promise!)
    if (figure) assert.match(faults(book.promise!.replace(figure[0], '777'))[0], /^promise: “777 [bm]illion” is not in the record, which has .*\d/, book.title)
  }
  const page = ['Head\n\nThe net moved.{4} We said nothing.\n\tIt went in.', 'A dog barked. The rain stopped, and we went home.']
  assert.deepEqual(glimpseOf({ page: page, cues: ['We said nothing.', 'The rain … home.'] }), [{ voice: 'own', text: 'We said nothing. … The rain stopped, and we went home.' }])
  assert.deepEqual(glimpseOf({ page: page, cues: ['We said … in.'] }), [{ voice: 'own', text: 'We said nothing.' }, { voice: 'other', text: 'It went in.' }])
  assert.equal(glimpseOf({ page: page, cues: ['We said … home.'] }), null)

  // Two worlds that look the same are one line, with the figures that moved. Two that do not are two maps.
  const { volume } = openedOf({ seed: 366 }), shades = unpack({ text: volume.data.shades }), was = { volume: volume, shades: shades }
  assert.match(alikeOf({ was: was, now: was })!, /^In 2100 the world is the same to the last figure: [\d.]+ billion people, \$[\d,]+ a day each\.$/)
  const richer = { ...volume.data, world: { ...volume.data.world, income: volume.data.world.income.map((value) => value + 3650) } }, income = Math.round(volume.data.world.income[75] / 365)
  assert.equal(alikeOf({ was: was, now: { volume: { ...volume, data: richer }, shades: shades } }), `In 2100 the world has hardly moved: $${income + 10} a day each, not $${income}.`)
  assert.equal(alikeOf({ was: was, now: { volume: volume, shades: shades.map((byte, at) => (at >= 75 * volume.data.ids.length ? 10 : byte)) } }), null)
  const stopped = { volume: { ...volume, data: { ...volume.data, stops: 2044 } }, shades: shades }
  assert.deepEqual([alikeOf({ was: stopped, now: stopped }), alikeOf({ was: stopped, now: was })], ['Civilisation still ends in 2044.', null])
})

test('what taking an event out changed is said of the book, of countries and of what comes back, and the events that change most are offered first', () => {
  // The same disaster returns: how long it waits, and whom it kills then.
  const wave = (year: number, size: number): Partial<Happening> => ({ type: 'hazard', about: 'crete-tsunami', year: year, places: ['IRN'], size: size })
  const drowned = ({ year, size }: { year: number; size: number }): Century => { const run = made({ events: [wave(year, size)] }); run.series.killed[(year - 2025) * 4 + 3] = size; return run }
  const back = (asked: { year: number; size: number }): string | null => { const was = drowned({ year: 2070, size: 15_000 }); return consequencesOf({ was: was, now: drowned(asked), cut: was.events[0], words: words }).returns }
  assert.equal(back({ year: 2071, size: 2_400 }), 'The sea waits one year. In 2071 the wave kills 2,400, not 15,000.')
  assert.equal(back({ year: 2073, size: 15_000 }), 'The sea waits three years. In 2073 the wave kills 15,000.')

  // The last words that one page has and the other has not, each line in its voice.
  assert.deepEqual(lastOf({ was: ['Methoni, 2100.\n\nWhat are they all jumping for?\n\tThere is a ball in the net.\nWhose net?\n\tI was listening to you.'], now: ['Methoni, 2100.\n\nYou call it.\n\tRinio is running.'] }).now, [{ voice: 'own', text: 'You call it.' }, { voice: 'other', text: 'Rinio is running.' }])

  // Without a war, the country that it ruined: fewer killed, and richer at the end.
  const was = made({ events: [] }), now = made({ events: [] }), at = (year: number): number => (year - 2025) * 4 + 3
  was.series.killed[at(2050)] = 2e6
  for (let year = 2050; year <= 2100; year++) was.series.gdp[at(year)] = 0.25
  const asked = { was: was, now: now, cut: { year: 2050 }, places: ['IRN'], own: 2e6, names: { IRN: 'Iran', USA: 'the United States' }, tied: ['IRN', 'USA'], home: null }
  assert.deepEqual(nearbyOf(asked).map(({ iso3, name }) => [iso3, name]), [['IRN', 'Iran']])
  assert.match(nearbyOf(asked)[0].says, /2 million fewer people are killed\./i)
  assert.deepEqual(nearbyOf({ ...asked, was: { ...was, stopped: 2060 } }), [], 'where one record stops there is nothing to compare')

  // Every written book offers three events at most before the others, each told in its text, and those with a last page of their own come first.
  for (const { seed, title } of writtenBooks()) {
    const opened = openedOf({ seed: seed }), { data } = opened.volume, passages = data.book.chapters.flatMap((chapter) => passagesOf({ chapter: chapter, notes: data.notes })), offers = offersOf({ ...opened, passages: passages })
    const own = Object.keys(data.book.endings ?? {}).length
    assert.equal(offers.filter((offer) => offer.first).length, Math.min(3, offers.length), title)
    assert.ok(offers.slice(0, own).every((offer) => offer.ending) && offers.slice(own).every((offer) => !offer.ending) && offers.every((offer, k) => offer.first === k < 3), title)
    assert.ok(offers.every((offer) => offer.says === null || !/undefined|NaN/.test(offer.says)), title)
  }
})

test('in a book where more than one person answers, each reply has its name, and the page prints it where a voice comes in', () => {
  for (const book of writtenBooks()) assert.deepEqual(speakerFaults({ book: book }), [], book.title)
  const match = writtenBooks().find((book) => book.seed === 366)!, speakers = speakersOf({ book: match }), passages = passagesIn({ book: match })
  const names = (content: string): (string | null)[] => namedIn({ lines: linesOf({ content: content }).filter(({ voice }) => voice === 'other'), speakers: speakers })
  assert.deepEqual(names(passages.get('2050-0')!), ['Sergeant', null, 'Lefteris', null])
  assert.deepEqual(match.closing.flatMap(names).filter(Boolean), ['Lefteris', 'Lefteris', 'Machine', 'Sergeant', 'Lefteris', 'Machine'])
  assert.deepEqual(names('Head\n\n…\n\t[-Offside!{12}-]'), ['Sergeant'], 'a line that is struck out is still the voice of whoever said it')
  assert.match(speakerFaults({ book: { ...match, speakers: { ...match.speakers, '2050-0': ['Lefteris'] } } })[0], /^speakers 2050-0: 1 names for 4 replies$/)
})

test('letters are set as letters: the head apart, a line to each point, and nothing lost in any ink', () => {
  assert.deepEqual(linesOf({ content: 'Rotterdam, May\n\nDear Hanne,\n\tDear Jonas,\nYours' }), [{ voice: 'head', text: 'Rotterdam, May' }, { voice: 'own', text: 'Dear Hanne,' }, { voice: 'other', text: 'Dear Jonas,' }, { voice: 'own', text: 'Yours' }])
  assert.deepEqual(linesOf({ content: 'One paragraph.' }), [{ voice: 'own', text: 'One paragraph.' }])
  for (const book of writtenBooks()) for (const [id, content] of passagesIn({ book: book })) {
    const lines = linesOf({ content: content })
    assert.equal(lines.map((line) => line.text).join(''), content.replace(/[\n\t]/g, ''), `${book.title}, ${id}`)
    assert.ok(lines.every((line) => line.text.trim() === line.text && line.text !== ''), `${book.title}, ${id}: a line is empty or begins with a space`)
  }
})

test('the film says each stop in a short line of its own, and the text answers only where it tells that event', () => {
  const words = loadWords()
  for (const book of writtenBooks()) {
    const { volume } = openedOf({ seed: book.seed }), run = century({ setup: loadSetup({ from: 2025 }), seed: book.seed, to: 2100 }), beats = filmOf({ run: run, data: volume.data, words: words }), text = [...passagesIn({ book: book }).values()].join(' ').replace(/\{~?\d+\}/g, '').replace(/\s+/g, ' ')
    for (const beat of beats) assert.ok(/[.!?”’]$/.test(beat.line) && beat.line.split(/\s+/).length <= mostWords, `${book.title}: ${beat.line}`)
    for (const { told } of beats) assert.ok(told === null || text.includes(told), `${book.title} does not say: ${told}`)
    assert.ok(beats.some(({ told }) => told !== null), book.title)
  }
  // The words under the line are chosen by hand and stand in their book. They come only under the event they were chosen for, and not once it has struck them.
  for (const [seed, all] of Object.entries(filmLines)) {
    const text = [...passagesIn({ book: writtenBooks().find((book) => book.seed === Number(seed))! }).values()].join(' ').replace(/\{~?\d+\}/g, '').replace(/\s+/g, ' ')
    for (const { of, says } of all) assert.ok(/^[a-z-]+ [A-Z]{3}$/.test(of) && says.length <= 112 && text.includes(says), `${seed} does not say: ${says}`)
  }
  const [{ of, says }] = filmLines['585'], [type, place] = of.split(' ') as [Happening['type'], string], quote = (event: Pick<Happening, 'type' | 'places'>, content: string): string | null => quoteOf({ seed: 585, event: event, content: content })
  assert.equal(quote({ type: type, places: [place] }, `Before.{4}\n\n${says}{4} After.`), says)
  assert.equal(quote({ type: type, places: ['XXX'] }, says), null)
  assert.equal(quote({ type: type, places: [place] }, `Before. [-${says}{4}-] After.`), null)
})

test('the letters stand in the order of their years, unless the chapter says otherwise', () => {
  const book = { from: 2070, to: 2079, title: '', inWhich: '', paragraphs: ['First.{1}', 'A letter of 2078.{2}', 'Another of 2078.{3}'], elsewhere: ['A letter of 2079.{4}', 'A card of 2071.{5}'] }
  const years = [0, 2070, 2078, 2078, 2079, 2071], eventOf = (n: number): { year: number; type: 'technology'; places: string[] } => ({ year: years[n], type: 'technology', places: [] })
  assert.deepEqual(orderOf({ chapter: book, eventOf: eventOf }).map((entry) => entry.id), ['2070-0', '2070-e1', '2070-1', '2070-2', '2070-e0'])
  assert.deepEqual(orderOf({ chapter: { ...book, order: ['0', '1', 'e1', '2', 'e0'] }, eventOf: eventOf }).map((entry) => entry.id), ['2070-0', '2070-1', '2070-e1', '2070-2', '2070-e0'])
})
