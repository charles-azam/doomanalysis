import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ledgerOf, luckOf, luckSoFar, type Ledger } from '../src/components/century/ledger.ts'
import { lucks, withLuck, type LucksFile } from '../src/components/century/lucks.ts'
import { rangeOf, shareAbove } from '../src/components/century/ranges.ts'
import { reasonOf } from '../src/components/century/reasons.ts'
import { deadOf } from '../src/components/century/tolls.ts'
import { pairOf, type Counted } from '../src/model/century/behind-file.ts'
import { century } from '../src/model/century/engine.ts'
import { weightiest } from '../src/model/century/hinge.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { slowDeadOf } from '../src/model/century/measure.ts'
import { noteOf, type Note } from '../src/model/century/notes.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { slim } from '../src/model/century/slim.ts'

/** What the browser has: the setup without its words, the words, and the counts. */
const setup = slim({ setup: loadSetup({ from: 2025 }) }), words = loadWords(), counted = JSON.parse(readFileSync('src/data/century/behind.json', 'utf8')) as Counted

/** A made-up century of five states in which nothing happens but what `events` says, and in which fighting inside a country kills whom `inside` says each year. */
function made({ events, dead, inside = [] }: { events: Partial<Happening>[]; dead: number; inside?: { iso3: string; from: number; to: number; yearly: number }[] }): Century {
  const ids = ['CHN', 'KAZ', 'TWN', 'UGA', 'UZB'], years = 76, flat = (value: number): Float64Array => new Float64Array(years * ids.length).fill(value)
  const series = Object.fromEntries(['pop', 'gdp', 'civil', 'interstate', 'killed', 'fallen', 'slow'].map((name) => [name, flat(name === 'pop' ? 5e7 : name === 'gdp' ? 1e4 : 0)]))
  for (const { iso3, from, to, yearly } of inside) for (let year = from; year <= to; year++) { const row = (year - 2025) * ids.length + ids.indexOf(iso3); series.civil[row] = 2; series.killed[row] = yearly; series.fallen[row] = yearly }
  return {
    seed: 7, from: 2025, to: 2100, ids: ids, stopped: null, series: series,
    world: Array.from({ length: years }, (_, k) => ({ year: 2025 + k, pop: 2.5e8, dead: k === years - 1 ? dead : 0 })),
    events: events.map((event, n) => ({ n: n, key: `${event.type}:${event.places?.join('-')}:${event.year}`, because: [], ...event })),
  } as unknown as Century
}
const war = ({ places, year, dead, n }: { places: string[]; year: number; dead: number; n: number }): Partial<Happening>[] => [{ type: 'interstate-war', year: year, places: places }, { type: 'interstate-end', year: year + 1, places: places, detail: 'end', size: dead, because: [n] }]

/** What no line of the result names. */
const unnamed = (of: Ledger): number => of.largest.reduce((left, entry) => left - entry.fewer, of.fewer - of.own)

test('the result of taking an event out: the sum of who is killed, the event itself, the largest changes by name, and luck', () => {
  const was = made({ events: [...war({ places: ['CHN', 'TWN'], year: 2052, dead: 9_500, n: 0 }), ...war({ places: ['KAZ', 'UZB'], year: 2082, dead: 1_200_000, n: 2 })], dead: 1_260_000, inside: [{ iso3: 'UGA', from: 2060, to: 2064, yearly: 10_000 }] })
  const now = made({ events: war({ places: ['CHN', 'TWN'], year: 2079, dead: 197_000, n: 0 }), dead: 197_000 })
  const ledger = ledgerOf({ was: was, now: now, cut: was.events[0], words: words })
  assert.deepEqual([ledger.fewer, ledger.own, ledger.itself], [1_063_000, 9_500, 'The war between China and Taiwan in 2052 never comes.'])
  assert.deepEqual(ledger.largest.map(({ text, fewer }) => [text, fewer]), [['The war between Kazakhstan and Uzbekistan in 2082 never comes.', 1_200_000], ['China and Taiwan go to war in 2079 instead.', -197_000]])
  // The fighting inside Uganda is too small for a line.
  assert.equal(unnamed(ledger), 50_500)
  const alone = ledgerOf({ was: was, now: made({ events: war({ places: ['KAZ', 'UZB'], year: 2084, dead: 2_400_000, n: 0 }), dead: 2_400_000 }), cut: was.events[0], words: words })
  assert.deepEqual(alone.largest.map(({ text, fewer }) => [text, fewer]), [['The war between Kazakhstan and Uzbekistan in 2084 kills 2.4 million, not 1.2 million.', -1_200_000]], 'the same war two years later is the same war')

  // A slow epidemic is counted with its dead of all its years, and what heat kills has a line of its own.
  const ill = made({ events: [{ type: 'epidemic', year: 2040, places: [], size: 1e6 }], dead: 0 }), healthy = made({ events: [], dead: 0 }), killed = slowDeadOf({ century: ill, event: ill.events[0] })
  assert.ok(killed > 8e5 && killed < 1e6, 'most of its dead come within sixty years')
  ill.series.slow[5 * 20] = killed + 3e5; ill.world[75].dead = killed + 3e5
  const cured = ledgerOf({ was: ill, now: healthy, cut: ill.events[0], words: words })
  assert.deepEqual([cured.itself, cured.own, cured.largest.map(({ text, fewer }) => [text, fewer]), Math.abs(unnamed(cured)) <= 1], ['The slow epidemic of 2040 never comes.', Math.round(killed), [['Heat kills fewer.', 300_000]], true])

  // With other luck.
  assert.equal(luckOf({ fewer: 1_063_000, year: 2052, again: [9_500, 28_000, -1_800_000, 18_000, 6_000, 510_000, 366_000, -38_000, 35_000, 11_000] }), 'Most of this is luck. Played ten more times from 2052 with other luck, this century kills fewer people in eight of them: 15,000 fewer in a typical one.')
  assert.match(luckOf({ fewer: 12e6, year: 2095, again: Array.from({ length: 10 }, (_, k) => 12e6 + 1e5 * k) }) ?? '', /^This is not luck\. .* kills fewer people every time: 12 million fewer in a typical one\.$/)
  assert.match(luckOf({ fewer: -7e5, year: 2055, again: [-4e5, -5e5, -2e5, -9e5] }) ?? '', /^Luck decides a part of this\. .* kills more people every time: 450,000 more in a typical one\.$/)
  assert.equal(luckOf({ fewer: 100, year: 2050, again: [] }), null)
  assert.deepEqual([[], [9_500], [9_500, -3_000, 28_000]].map((again) => luckSoFar({ fewer: 1_063_000, year: 2052, again: again, left: 10 - again.length })), [
    'Is it luck? The years after 2052 are being played ten more times with other luck.',
    'Is it luck? The years after 2052 are being played ten more times with other luck. Fewer people are killed in the first.',
    'Is it luck? The years after 2052 are being played ten more times with other luck. Fewer people are killed in two of the first three.',
  ])

  // In real centuries the lines name most of the sum, whatever is taken out, and other luck keeps the event.
  for (const seed of [5, 61]) {
    const run = century({ setup: setup, seed: seed, to: 2100 })
    for (const event of weightiest({ run: run, setup: setup, most: 4 })) {
      const without = century({ setup: setup, seed: seed, to: 2100, removed: new Set([event.key]), scales: run.scales }), sum = ledgerOf({ was: run, now: without, cut: event, words: words }), lines = [sum.itself, ...sum.largest.map((entry) => entry.text)]
      assert.ok(run.stopped !== null || without.stopped !== null || Math.abs(sum.fewer) < 1e6 || Math.abs(unnamed(sum)) < 0.25 * Math.abs(sum.fewer), `${seed} ${event.key}: ${unnamed(sum)} of ${sum.fewer} has no name`)
      for (const line of lines) assert.match(line, /^[A-Z][^{}]+\.$/)
      assert.ok(!lines.join().includes('undefined') && sum.largest.length <= 4)
      if (seed === 5) assert.equal(typeof withLuck({ setup: setup, seed: seed, removed: [], cut: event, luck: 0 }), 'number')
    }
  }

  // The dead of an eruption fall in every country, and are not taken for the dead of the fighting there.
  const eruption = century({ setup: setup, seed: 193, to: 2100 }), cut = eruption.events.find((event) => event.type === 'hazard' && event.places.length === 0 && (event.size ?? 0) >= 1e6)!
  const quieter = century({ setup: setup, seed: 193, to: 2100, removed: new Set([cut.key]), scales: eruption.scales }), calm = ledgerOf({ was: eruption, now: quieter, cut: cut, words: words })
  // The same slow epidemic comes in both, a little deadlier where more people live: what the record keeps apart is what it and heat kill, too little here for a line.
  const heat = [eruption, quieter].map((run) => run.series.slow.reduce((sum, dead) => sum + dead, 0)).reduce((before, after) => before - after)
  const [spreads, same] = [eruption, quieter].map((run) => run.events.filter((event) => event.type === 'epidemic').map((event) => event.key))
  assert.deepEqual(spreads, same)
  assert.ok(Math.abs(heat) < 0.05 * cut.size!)
  assert.deepEqual([calm.largest, Math.abs(unnamed(calm) - heat) < 0.02 * cut.size!], [[], true])
  // What the file knows beforehand is what the page would find.
  const known = JSON.parse(readFileSync('src/data/century/lucks.json', 'utf8')) as LucksFile
  if (Object.keys(known).length === 0) return
  const [seed, events] = Object.entries(known)[0], [key, again] = Object.entries(events)[0]
  assert.ok(Object.values(known).every((entry) => Object.values(entry).every((all) => all.length <= lucks)))
  const [one] = century({ setup: setup, seed: Number(seed), to: 2100 }).events.filter((event) => event.key === key)
  assert.equal(Math.round(withLuck({ setup: setup, seed: Number(seed), removed: [], cut: one, luck: 0 })!), again[0])
})

test('the panel behind a war says how often these two fight and who says so, and behind a toll what it was drawn from', () => {
  // The file: counts of futures that never fall with the years, for pairs in the order of the alphabet.
  for (const table of [counted.fights, counted.wars, counted.famines]) for (const [id, row] of Object.entries(table)) assert.ok(row.length === counted.years.length && row.every((count, k) => count <= counted.futures && count >= (row[k - 1] ?? 0)), id)
  for (const [id, row] of Object.entries(counted.disasters)) assert.ok(row.length === counted.dead.length && row.every((count, k) => count <= (row[k - 1] ?? counted.futures)), id)
  for (const id of Object.keys(counted.fights)) { const [a, b] = id.split('-'); assert.ok(a < b && setup.casts[a] !== undefined && setup.casts[b] !== undefined, id) }
  // Taiwan is read and not counted, so the count must give the readings back.
  const all = (setup.readings ?? []).filter((entry) => entry.panel === undefined).map((entry) => entry.taiwan), by2050 = counted.wars['CHN-TWN'][counted.years.indexOf(2050)] / counted.futures
  assert.ok(by2050 > Math.min(...all) - 0.05 && by2050 < Math.max(...all) + 0.05, `${by2050}`)

  // The range of a disaster, from the engine's own draw: a tenth under the low end, half under the middle, a tenth over the high one.
  const range = { low: 1_500, middle: 30_000, high: 200_000 }
  assert.deepEqual([1_500, 30_000, 200_000].map((dead) => Number(shareAbove({ dead: dead, range: range }).toFixed(3))), [0.9, 0.5, 0.1])
  const hazard = setup.hazards.find((entry) => entry.id === 'nankai-trough')!, beyond = rangeOf({ note: { key: `hazard:${hazard.id}:2066`, type: 'hazard', places: ['JPN'] } as unknown as Note, dead: 2 * hazard.deaths.high, setup: setup })
  assert.match(beyond ?? '', /one in ten passes .* [1-9] in 100 draws are at least as deadly\. The worst case of a study is no limit, so a draw may go up to /)

  const kinds = new Set<string>()
  for (const seed of [3, 24, 3988]) {
    const run = century({ setup: setup, seed: seed, to: 2100 })
    for (const event of run.events) {
      const note = noteOf({ event: event, century: run, words: words }), dead = deadOf({ event: event, run: run })
      const { says, set, wins, died } = reasonOf({ note: note, dead: dead, counted: counted, fact: null, setup: setup, names: words.names }), told = [says, set, wins, died].filter((text) => typeof text === 'string')
      for (const text of told) assert.ok(/^[A-Z0-9].*[.]$/s.test(text) && !/undefined|NaN|Infinity|null/.test(text), `${note.label}: ${text}`)
      const own = event.detail !== 'known' && event.detail !== 'ally' && event.detail !== 'alarm'
      if (own && ['clash', 'interstate-war', 'interstate-rise'].includes(event.type)) {
        assert.match(says ?? '', /(fight|go to war) (by \d{4} )?in .* of 100 futures/, note.label)
        assert.match(set ?? '', pairOf({ places: event.places }) === 'CHN-TWN' ? /^No record holds such a war/ : /^The chance is counted from the \d+ fights/)
        const earlier = run.events.slice(0, event.n).filter((other) => ['clash', 'interstate-war', 'interstate-rise'].includes(other.type) && pairOf({ places: other.places }) === pairOf({ places: event.places }))
        if (event.type !== 'interstate-rise') assert.deepEqual([...(note.before ?? []), ...note.because].filter((cause) => earlier.some((other) => other.n === cause.n)).length, earlier.length, `${note.label}, ${note.year}: every earlier fight of the two is named`)
        kinds.add('war')
      }
      if (['hazard', 'pandemic', 'famine'].includes(event.type) && dead >= 1) { assert.match(died ?? '', /^(The number was drawn from|Nobody can know)/, note.label); kinds.add(event.type) }
    }
  }
  for (const kind of ['war', 'hazard', 'famine']) assert.ok(kinds.has(kind), kind)
})
