import assert from 'node:assert/strict'
import test from 'node:test'
import { reader, remember } from '../src/components/century/runtime.ts'
import { linesOf, versionsFrom } from '../src/components/century/versions.ts'
import { aloneOf, stripesOf } from '../src/components/century/youCard.ts'
import { besideOf, keepPast, pairIn, pairOf } from '../src/components/century/youPast.ts'
import { rowsOf, sharedIn } from '../src/components/century/youTwo.ts'
import { century } from '../src/model/century/engine.ts'
import { lifeOf, type Life } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { outside } from '../src/model/century/odds.ts'

// The pictures of a life, the life beside another, and whose life it is, from births that a reader could type.
const setup = loadSetup({ from: 2025 }), words = loadWords()
const births: [number, string][] = [[1996, 'POL'], [1965, 'POL'], [2004, 'SDN'], [1988, 'UKR'], [2010, 'USA'], [1941, 'JPN'], [2031, 'COL'], [1975, 'IRN']]
const runs = [887, 4194, 64, 335].map((seed) => century({ setup: setup, seed: seed, to: 2100 }))
const lives = runs.map((run) => births.map(([born, iso3]) => lifeOf({ person: { born: born, iso3: iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: iso3 }) })))

/** What a browser keeps, for the functions that read it. */
function browser(): void {
  const kept = new Map<string, string>(), storage = { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) }
  Object.assign(globalThis, { localStorage: storage, window: new EventTarget() })
}

test('the first birth typed is the reader’s own, and the next is somebody else’s until the reader says otherwise', (context) => {
  browser()
  context.mock.timers.enable({ apis: ['Date'], now: 1_000_000 })
  remember({ born: 1969, iso3: 'POL' })
  context.mock.timers.tick(8_000)
  remember({ born: 1996, iso3: 'POL' })
  assert.deepEqual(reader(), { born: 1996, iso3: 'POL' }, 'a slip of the finger is put right')
  context.mock.timers.tick(60_000)
  remember({ born: 1965, iso3: 'POL' })
  assert.deepEqual(reader(), { born: 1996, iso3: 'POL' })
  remember({ born: 1965, iso3: 'POL', own: true })
  assert.deepEqual(reader(), { born: 1965, iso3: 'POL' })
})

test('two births read in one century are offered side by side, and one address holds them both', () => {
  browser()
  const [mine, hers] = lives[0], other = lives[1][1]
  for (const life of [other, hers, mine]) keepPast({ life: { ...life, telling: 'a1' }, keys: [], gone: [] })
  const offered = besideOf({ asked: { ...mine, keys: [] }, own: null })!
  assert.deepEqual([offered.born, offered.iso3, offered.seed], [1965, 'POL', mine.seed])
  assert.equal(besideOf({ asked: { ...mine, keys: ['x'] }, own: null }), null, 'a century from which something was taken is another one')
  const address = pairOf({ address: '/century/you/?born=1996&in=POL&future=887&telling=0', other: offered })
  assert.deepEqual(pairIn({ text: new URL(address, 'https://example.org').searchParams.get('with') }), { born: 1965, iso3: 'POL', telling: 'a1' })
  for (const text of [null, '', '1965', '1965.POL', '65.POL.a', '1965.pol.a']) assert.equal(pairIn({ text: text }), null)
})

test('two lives on one line of years hold what both were there for, what one of them was, and both ends', () => {
  let alone = 0, shared = 0
  for (const told of lives) for (const [a, b] of [[0, 1], [0, 2], [2, 3], [5, 6], [1, 5]]) {
    const pair: [Life, Life] = [told[a], told[b]], rows = rowsOf({ lives: pair }), who = pair.map((life) => `${life.iso3} ${life.born}`).join(' and ')
    assert.deepEqual(rows.map((row) => row.year), rows.map((row) => row.year).sort((x, y) => x - y), who)
    for (const [side, life] of pair.entries()) {
      const said = rows.flatMap((row) => { const found = row.sides[side]; return found === null ? [] : [{ ...found, year: row.year, what: row.what }] })
      assert.deepEqual([said[0].year, said.at(-1)!.year], [life.first.year, life.last.year], `${who}: both ends are there`)
      for (const { year, age, text, you, edge, what } of said) {
        assert.equal(age, year - life.born, who)
        const passes = pair[1 - side].last.year === year && / died that year, at \d+\.$/.test(text)
        if (!edge && !passes) assert.ok(life.own.some((own) => own.year === year && own.text === text) || life.moments.some((moment) => moment.year === year && moment.you === you && (moment.text === text || (text === '' && moment.text !== ''))), `${who}: ${year} ${what} ${text}`)
      }
    }
    // What is told in the middle happened to both, and what one side tells of its last years happened after the other had gone.
    for (const row of rows) if (row.what !== '') { shared++; assert.ok(row.sides[0] !== null && row.sides[1] !== null, who) }
    alone += rows.filter((row) => row.sides.some((said) => said !== null && !said.edge) && row.year > Math.min(pair[0].last.year, pair[1].last.year)).length
    assert.match(sharedIn(pair), /^(They miss each other|Both are there from 20\d\d to (20\d\d|2100)\.)/, who)
    // Every event of both pages is there, and the end of one life stands beside the other.
    assert.equal(rows.filter((row) => row.what !== '').length, pair[0].moments.filter((moment) => pair[1].moments.some((other) => other.n === moment.n)).length, who)
    for (const [side, life] of pair.entries()) { const other = pair[1 - side]; if (life.last.why === 'dies' && life.last.year < other.last.year && life.last.year > other.first.year) assert.ok(rows.some((row) => row.year === life.last.year && (row.sides[1 - side]?.text ?? '').includes(`at ${life.last.age}`)), `${who}: the end of one is said beside the other`) }
    assert.ok(rows.length <= 34, `${who}: ${rows.length} lines`)
  }
  assert.ok(shared > 20 && alone > 15, `${shared} shared, ${alone} alone`)
})

test('a card holds a stripe for each year of the record and lines that a stranger can read', () => {
  for (const [r, told] of lives.entries()) for (const life of told) {
    const run = runs[r], stripes = stripesOf({ life: life, run: run, setup: setup }), lines = aloneOf({ life: life }), who = `${life.iso3} ${life.born} in ${life.seed}`
    assert.deepEqual([stripes[0].year, stripes.length], [2025, (run.stopped ?? run.to) - 2024], who)
    assert.equal(stripes.filter(({ mine }) => mine).length, life.course.income.length, who)
    assert.ok(stripes.every(({ income, color }) => income > 0 && /^#[0-9a-f]{6}$/.test(color)), who)
    if (life.last.year - life.first.year > 20) assert.ok(lines.length >= 3, `${who}: ${lines.length} lines`)
    for (const line of lines) assert.ok(line.text.length <= 210 && /^[A-Z“‘]/.test(line.text) && !/\bread it out\b|\bthe news of it\b/.test(line.text), `${who}: ${line.text}`)
  }
})

test('words stand where a life leaves the band of the futures, for five years at the least', () => {
  const band = { low: Array.from({ length: 12 }, () => 2), high: Array.from({ length: 12 }, () => 8) }
  assert.deepEqual(outside({ own: [5, 5, 9, 9, 9, 9, 5, 1, 1, 1, 1, 1], ...band }), { from: 7, to: 11, above: false })
  assert.deepEqual(outside({ own: [5, 9, 9, 9, 9, 9, 9, 1, 1, 1, 1, 1], ...band }), { from: 1, to: 6, above: true })
  assert.equal(outside({ own: [9, 9, 9, 9, 5, 5, 5, 5, 1, 1, 1, 1], ...band }), null)
})

test('a first page leaves no fifteen years empty where something happened in them, and an elder is alive at a likely age', () => {
  let empty = 0, stretches = 0
  for (const [r, told] of lives.entries()) for (const life of told) {
    const versions = versionsFrom({ who: life, cuts: [], runs: [runs[r]], setup: setup, odds: loadOdds({ iso3: life.iso3 }), words: words }), lines = linesOf({ versions: versions }).filter((line) => line.kind !== 'after')
    for (const [k, line] of lines.slice(1).entries()) { stretches++; if (line.year - lines[k].year > 15) empty++ }
    for (const { you, age } of life.moments) if (/\b[Yy]our (?:grandmother|grandfather) (?!had\b|used\b)/.test(you) && !/had taught|used to|had left|had been|remember/.test(you)) assert.ok(age <= 50, `${life.iso3} ${life.born} at ${age}: ${you}`)
  }
  assert.ok(empty <= stretches / 40, `${empty} of ${stretches} stretches are longer than fifteen years`)
})
