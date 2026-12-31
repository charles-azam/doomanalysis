import assert from 'node:assert/strict'
import { test } from 'node:test'
import { frontOf } from '../src/components/century/opened.ts'
import { beatsOf, frontReel } from '../src/components/century/front-film.ts'
import { chiefOf, chronicleOf, killedSaid, lanes, nameOn, type Entry } from '../src/model/century/chronicle.ts'
import { century } from '../src/model/century/engine.ts'
import { idleOf } from '../src/model/century/idle.ts'
import { waySaid } from '../src/model/century/fights.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'

const words = loadWords()
const event = (part: Partial<Happening> & Pick<Happening, 'n' | 'year' | 'type'>): Happening => ({ key: `e${part.n}`, places: [], because: [], ...part })

test('a mock future: one entry for a war that flares up twice, for the shortages of a year and for those that go on, a fall into dictatorship by what it takes, small things only among the causes, and jobs by how many are gone', () => {
  const ids = ['IND', 'PAK', 'USA'], years = Array.from({ length: 11 }, (_, at) => 2025 + at), rows = (row: number[]): Float32Array => Float32Array.from(years.flatMap(() => row))
  const killed = rows([0, 0, 0]), fallen = rows([0, 0, 0]), libdem = rows([0.4, 0.3, 0.8]), civil = rows([0, 0, 0]), put = (row: Float32Array, iso3: string, year: number, count: number): void => { row[(year - 2025) * 3 + ids.indexOf(iso3)] = count }
  // Pakistan also loses 90,000 to a war with another state in 2028: they are none of the dead of its civil war.
  for (const [year, count] of [[2028, 6000], [2029, 4000], [2031, 5000]]) { put(killed, 'PAK', year, count + (year === 2028 ? 90_000 : 0)); put(fallen, 'PAK', year, count) }
  put(killed, 'IND', 2032, 2e6); put(killed, 'USA', 2033, 40_000)
  // India has a war of today, which flares up again in 2027 and is over in 2028. The United States fall from 0.8 to 0.7, then to 0.45.
  for (const year of [2026, 2027]) put(civil, 'IND', year, 2)
  put(libdem, 'USA', 2030, 0.7); for (const year of [2031, 2032, 2033, 2034, 2035]) put(libdem, 'USA', year, 0.45)
  const run = {
    from: 2025, to: 2035, stopped: null, ids: ids, seed: 1, series: { pop: rows([1.4e9, 2.4e8, 3.4e8]), gdp: rows([9000, 5000, 75_000]), killed: killed, fallen: fallen, libdem: libdem, civil: civil, slow: rows([0, 0, 0]) }, world: years.map((year) => ({ year: year, pop: 2e9 })),
    events: [
      event({ n: 0, year: 2027, type: 'ai', about: 'remote-work' }), event({ n: 1, year: 2027, type: 'slump', places: ['PAK'], size: -0.06, because: [0] }), event({ n: 2, year: 2028, type: 'war-start', places: ['PAK'], because: [1] }),
      event({ n: 3, year: 2029, type: 'conflict-cool', places: ['PAK'], because: [2] }), event({ n: 4, year: 2031, type: 'war-start', places: ['PAK'], because: [3] }),
      event({ n: 5, year: 2032, type: 'pandemic', size: 2e6 }), event({ n: 6, year: 2033, type: 'hazard', about: 'earthquake', places: ['USA'], size: 40_000 }), event({ n: 7, year: 2033, type: 'hazard', about: 'earthquake', places: ['USA'], size: 900 }),
      event({ n: 8, year: 2034, type: 'shortage', about: 'oil', size: 1.6, places: ['IND'], because: [5] }), event({ n: 9, year: 2034, type: 'shortage', about: 'chips', size: 2.4, places: ['USA'] }), event({ n: 10, year: 2034, type: 'election', places: ['USA'] }),
      event({ n: 11, year: 2035, type: 'shortage', about: 'chips', size: 3, places: ['USA'] }), event({ n: 12, year: 2035, type: 'uprising', places: ['IND'], because: [8, 4] }),
      event({ n: 13, year: 2027, type: 'conflict-rise', places: ['IND'] }), event({ n: 14, year: 2028, type: 'conflict-cool', places: ['IND'] }), event({ n: 15, year: 2030, type: 'democracy-falls', places: ['USA'], size: 0.7 }), event({ n: 16, year: 2031, type: 'democracy-falls', places: ['USA'], size: 0.45, because: [14] }),
    ],
  } as unknown as Century
  const entries = chronicleOf({ run: run, words: words, idle: [{ year: 2028, people: 2e7, taken: 0.05, own: { USA: { taken: 0.12, out: 0.04 } } }, { year: 2030, people: 1.2e8, taken: 0.3, own: { USA: { taken: 0.4, out: 0.11 } } }, { year: 2033, people: 1.8e8, taken: 0.55, own: { USA: { taken: 0.6, out: 0.2 } } }] }), by = (n: number): Entry => entries.find((entry) => entry.n === n)!
  assert.deepEqual(entries.map(({ n }) => n), [0, -6, 2, -7, -1, 16, 5, -5, 6, 11, 12], 'the second outbreak, a war of today that flares up, the small earthquake, the election, the small loss of freedom and the slump of one country are no entries')
  assert.deepEqual([by(2).lane, by(2).to, by(2).from, by(5).dead], ['civil', 2035, [0], 2e6], 'the war lasts through its second outbreak, and AI led to it through the slump')
  assert.equal(by(2).dead, 15_000, 'those killed by a war with another state are not counted with a civil war')
  assert.deepEqual([by(16).more, by(16).why], ['its score of freedom falls from 0.80 to 0.45, on a scale of 0 to 1', ['Earlier fighting in India, until 2028']], 'a slide of two years is told once, against the best year before it')
  assert.deepEqual([by(-1).year, by(-1).says, by(-5).year, by(-1).from], [2030, '100 million people without work because of machines', 2033, [0]])
  assert.deepEqual([by(-6), by(-7)].map(({ year, says, places }) => [year, says, places]), [[2028, 'Machines do a tenth of the office work of the United States', ['USA']], [2030, 'Machines have put one worker in ten out of work in the United States', ['USA']]], 'the first signs of it, where it begins')
  assert.deepEqual([by(11).says, by(11).more, by(11).year, by(11).to, by(11).from, by(12).from], ['Shortage of chips and oil', 'the price of chips reaches 3.0 times the usual', 2034, 2035, [5], [11, 2]], 'the shortages of a year are one entry with the causes of all of them, which goes on while nothing new is lacking; any of them leads to it, and so does the second outbreak of a war')
  assert.ok(by(6).weight > by(12).weight * 0.5 && entries.every(({ weight }) => weight > 0))
  assert.deepEqual([nameOn({ entry: by(2) }), killedSaid({ entry: by(6) }), killedSaid({ entry: by(12) })], ['Pakistan', '40,000 killed', ''])
  assert.deepEqual(chiefOf({ entries: entries, most: 3, each: 1 }).length, 3)
  // The wars of today are told by their end, those inside countries together where they end in one year, and one that never ends is not.
  const ended = chronicleOf({ run: run, words: words, ended: [{ places: ['IND', 'PAK'], killed: 60_000, over: 2029, settled: null, way: 'second', again: null, dead: 90_000 }, { places: ['PAK'], killed: 1000, over: 2031, settled: null, way: 'fades', again: 2034, dead: 400 }, { places: ['IND'], killed: 2000, over: 2031, settled: 2033, way: 'deal', again: null, dead: 3000 }, { places: ['USA'], killed: 5000, over: null, settled: null, way: 'never', again: null, dead: 9000 }] }).filter(({ n }) => n <= -100)
  assert.deepEqual(ended.map(({ year, lane, says, more }) => [year, lane, says, more]), [[2029, 'war', 'The war between India and Pakistan ends: Pakistan wins', '90,000 more killed from 2027 on'], [2031, 'civil', 'Wars end in Pakistan and India', 'Pakistan: fighting fades, no deal, war again in 2034 · India: fighting fades, 2033: an agreement or a ceasefire, 3,000 more killed from 2027 on']])
  assert.ok(ended[0].weight > ended[1].weight && ended.every(({ dead }) => dead === 0), 'the dead of the past are not counted again')
  assert.ok(ended[0].weight >= 45 && ended[1].weight < 45, 'the end of a war that kills tens of thousands a year has a line of its own, that of small ones stands among the small events')
})

test('mock entries: a decade whose heaviest event is too close or one more of the same still gets a stop, and so does one that has nothing else', () => {
  const entry = (n: number, year: number, weight: number, lane: Entry['lane'], places: string[]): Entry => ({ n: n, year: year, to: year, weight: weight, lane: lane, places: places, says: `event ${n}`, dead: 0, from: [] }) as unknown as Entry
  const entries = [
    entry(1, 2029, 900, 'war', ['IND']), entry(2, 2030, 800, 'civil', ['SDN']), entry(3, 2036, 100, 'civil', ['MLI']), // 2030 stands too close to 2029
    entry(4, 2045, 700, 'war', ['PAK']), entry(5, 2055, 600, 'war', ['IRN']), entry(6, 2065, 500, 'war', ['ISR']), entry(7, 2066, 50, 'famine' as Entry['lane'], ['ETH']), // a fourth war
    entry(8, 2075, 400, 'war', ['CHN']), // the only event of its decade
    entry(9, 2026, 999, 'war', ['USA']),
  ]
  assert.deepEqual(beatsOf({ entries: entries }).map(({ n }) => n), [1, 3, 4, 5, 7, 8])
  // The end of a war of today counts as one more event of its lane.
  assert.deepEqual(beatsOf({ entries: [...entries, entry(-100, 2032, 95, 'war', ['UKR'])] }).map(({ n }) => n), [1, 3, 4, 5, 7, 8])
})

test('real futures: hundreds of events, each with its causes before it, every catastrophe among them, and a film that stops all through the century', () => {
  for (const seed of [1305, 752, 20, 33, 71, 75]) {
    const film = frontOf({ seed: seed }), { entries } = film, byNumber = new Map(entries.map((entry) => [entry.n, entry])), until = film.data.stops ?? 2100
    assert.ok(byNumber.size === entries.length && entries.length <= 600 && (film.data.stops !== null || entries.length >= 150), `${seed}: ${entries.length} events`)
    for (const entry of entries) {
      assert.ok(entry.year >= 2027 && entry.to >= entry.year && entry.to <= until && Number.isFinite(entry.weight) && entry.says.length > 3 && !entry.says.includes('undefined'), `${seed}: ${entry.year} ${entry.says}`)
      const older = entry.from.flatMap((n) => byNumber.get(n)?.from ?? [])
      assert.ok(entry.from.every((n) => !older.includes(n)), `${seed}: ${entry.says} names no cause twice`)
      for (const n of entry.from) assert.ok(byNumber.get(n) !== undefined && n !== entry.n && byNumber.get(n)!.year <= entry.to, `${seed}: what led to ${entry.says} is on the timeline, before its end`)
    }
    assert.ok(lanes.filter(({ id }) => entries.some(({ lane }) => lane === id)).length >= 7)
    const beats = beatsOf({ entries: entries }), reel = frontReel({ film: film })
    assert.ok(beats.length <= 14 && beats.every((beat, at) => at === 0 || beat.year - beats[at - 1].year >= 2) && reel[0].year === 2026 && reel.at(-1)!.year === until)
    if (film.data.stops === null) for (const decade of [203, 204, 205, 206, 207, 208, 209]) assert.ok(beats.some(({ year }) => Math.floor(year / 10) === decade), `${seed}: a stop in the ${decade}0s`)
    else assert.ok(beats.some(({ year }) => year === until), `${seed}: what ends the record is a stop`)
    assert.ok(JSON.stringify(film).length < 130_000)
    // Each war of today ends in its own way, in the year and in the words of its entry, and most of them stand among the small events.
    assert.ok(film.ended.length >= 12 && film.ended.every(({ killed }, at) => killed >= 1000 && (at === 0 || killed <= film.ended[at - 1].killed)))
    for (const { places, over, way } of film.ended) if (over !== null) assert.ok(entries.some((entry) => entry.n <= -100 && entry.year === over && places.every((iso3) => entry.places.includes(iso3)) && `${entry.says} ${entry.more}`.includes(waySaid({ way: way, places: places, name: (iso3) => words.names[iso3] ?? iso3 }))), `${seed}: ${places.join('-')} over in ${over}`)
    // What flares up in a war of today is that war, until it is over.
    for (const { places, over } of film.ended) if (places.length === 1) assert.ok(!entries.some(({ lane, n, year, places: [iso3] }) => lane === 'civil' && n >= 0 && iso3 === places[0] && year <= (over ?? 2100)), `${seed}: one war at a time in ${places[0]}`)
    assert.ok(!entries.some(({ why }) => why.some((text) => /Fighting ends|The war in .* cools/.test(text))), `${seed}: causes that can be read`)
    assert.ok(entries.filter(({ n, weight }) => n <= -100 && weight >= 45).length <= 2 && beats.filter(({ n }) => n <= -100).length <= 1)
  }
})

test('the wars of today do not end alike in two futures', () => {
  const [one, other] = [1305, 752].map((seed) => frontOf({ seed: seed }).ended)
  assert.deepEqual(one.map(({ places }) => places), other.map(({ places }) => places), 'the same wars')
  assert.ok(one.filter(({ over, way }, at) => over !== other[at].over || way !== other[at].way).length >= 8)
})

test('counting jobs while a future is played leaves it as it is, and nothing that kills a million is missing', () => {
  const setup = loadSetup({ from: 2025 }), { idle, watch } = idleOf({ setup: setup }), run = century({ setup: setup, seed: 752, to: 2060, watch: watch }), alone = century({ setup: setup, seed: 752, to: 2060 })
  assert.deepEqual(run.events, alone.events)
  assert.ok(idle.length >= 35 && idle.every(({ people, taken }, at) => people >= 0 && taken >= (idle[at - 1]?.taken ?? 0) - 1e-3 && taken <= 1))
  const entries = chronicleOf({ run: run, words: words, idle: idle }), told = new Set(entries.map(({ n }) => n)), at = (year: number, iso3: string): number => (year - run.from) * run.ids.length + run.ids.indexOf(iso3)
  for (const { lane, n, year, to, says, dead, places: [iso3] } of entries) if (lane === 'civil' && n >= 0) {
    const years = Array.from({ length: to - year + 1 }, (_, k) => year + k), last = years.findLast((when) => run.series.civil[at(when, iso3)] === 2) ?? 0
    assert.ok(to - last <= 1 && Math.abs(dead - years.reduce((sum, when) => sum + run.series.fallen[at(when, iso3)], 0)) <= 0.01 * dead + 1, `${says}, ${year} to ${to}: as long as it is one, and its own dead`)
  }
  assert.ok(run.events.filter(({ type }) => type === 'famine').every(({ lasts }) => lasts !== undefined && lasts >= 1 && lasts <= 6), 'the record knows how long a famine lasts')
  for (const { type, n, size = 0, year } of run.events) if (year > 2026 && ['pandemic', 'nuclear-use', 'famine', 'epidemic', 'interstate-war', 'ruin'].includes(type) || (type === 'hazard' && size >= 1e6)) assert.ok(told.has(n) || type === 'interstate-war' && entries.some((entry) => entry.lane === 'war' && entry.year <= year && entry.to >= year), `${year} ${type} is on the timeline`)
})
