import { readFileSync, writeFileSync } from 'node:fs'
import { worthOf, type ShelfFile, type Spine } from '../../src/components/century/shelf.ts'
import { crowd, tollsOf } from '../../src/components/century/tolls.ts'
import { write } from '../../src/model/century/book.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import { frameOf, frames } from '../../src/model/century/offices.ts'
import { writtenBooks } from '../../src/model/century/published.ts'
import type { Century } from '../../src/model/century/setup.ts'
import { stamped } from './stamp.ts'

/**
 * The shelf above the book: some of all the futures from the worst to the best, with the title of each book and one line on what sets it apart.
 * On it stand forty-two evenly spaced futures, the worst and the best among them, with as many records that stop as there are among all the futures, and the books written by hand.
 * The program tells a future from one of forty-two tellers. Each of them stands on the shelf once, so that no two books there have the same narrator.
 * Run it after scripts/century/ensemble.ts, or after the words of the books have changed. Writes src/data/century/shelf.json in about a minute.
 * nice node --experimental-strip-types scripts/century/shelf.ts
 */
const setup = loadSetup({ from: 2025 }), words = loadWords()
const written = new Map(writtenBooks().map((book) => [book.seed, book.title]))

type Said = { kind: string; line: string }
/** What could be said of a future, the gravest first. The first two kinds are always said; of the others, the one the fewest futures share. */
function sayingsOf({ run }: { run: Century }): Said[] {
  const { world, events } = run, end = world[world.length - 1]
  const worst = [...tollsOf({ run: run })].sort((a, b) => b.dead - a.dead)[0]
  const first = (holds: (entry: (typeof world)[number]) => boolean): number | undefined => world.find(holds)?.year
  const poor = Math.round(100 * end.under10), daily = end.gdp / end.pop / 365
  const said: (Said | false)[] = [
    run.stopped !== null && { kind: 'stops', line: worst ? `${crowd({ count: worst.dead })} dead in ${worst.year}` : `the record stops in ${run.stopped}` },
    worst !== undefined && worst.dead >= 1e8 && { kind: 'toll', line: `${crowd({ count: worst.dead })} dead in ${worst.year}` },
    worst !== undefined && { kind: 'smaller toll', line: `${crowd({ count: worst.dead })} dead in ${worst.year}` },
    ...events.filter((event) => event.type === 'nuclear-use').slice(0, 1).map((event) => ({ kind: 'nuclear', line: `nuclear weapons used in ${event.year}` })),
    ...events.filter((event) => event.type === 'takeover').slice(0, 1).map((event) => ({ kind: 'takeover', line: `${words.names[event.places[0]] ?? event.places[0]} taken over in ${event.year}` })),
    first((entry) => entry.under10 < 0.02) !== undefined && { kind: 'no poor', line: `almost nobody poor by ${first((entry) => entry.under10 < 0.02)}` },
    poor <= 5 && { kind: 'few poor', line: `${poor} in a hundred still poor in 2100` },
    poor >= 45 && { kind: 'many poor', line: `${poor} in a hundred still poor in 2100` },
    first((entry) => entry.living >= 0.65) !== undefined && { kind: 'great', line: `a life score of 65 by ${first((entry) => entry.living >= 0.65)}` },
    end.warming >= 4 && { kind: 'four degrees', line: `${end.warming.toFixed(1)} °C of warming` },
    end.warming >= 3 && { kind: 'three degrees', line: `${end.warming.toFixed(1)} °C of warming` },
    end.warming < 1.8 && end.chill < 0.2 && { kind: 'cool', line: `warming held at ${end.warming.toFixed(1)} °C` },
    end.ai < 0.5 && { kind: 'no machines', line: 'no machine ever does the desk work' },
    daily >= 1000 && { kind: 'rich', line: `$${Math.round(daily).toLocaleString('en-US')} a day each in 2100` },
    { kind: 'plain', line: `$${Math.round(daily).toLocaleString('en-US')} a day each in 2100` },
  ]
  return said.filter((entry): entry is Said => entry !== false)
}

// Every future is ranked by what futures.json holds of its end: life score in thousandths, dead in tens of thousands, people in millions.
const all = JSON.parse(readFileSync('src/data/century/futures.json', 'utf8')) as { futures: number; first: number; living: number[]; dead: number[]; people: number[] }
const play = ({ seed }: { seed: number }): Century => century({ setup: setup, seed: seed, to: 2100 })
const first = play({ seed: all.first }), living = first.world[first.world.length - 1].living
if (Math.abs(1000 * living - all.living[0]) > 0.6) console.warn('futures.json is older than the engine or its data. Run scripts/century/ensemble.ts first.')
const seeds = all.living.map((_, k) => all.first + k), at = (seed: number): number => seed - all.first
const goes = seeds.filter((seed) => all.living[at(seed)] > 0).map((seed) => ({ seed: seed, worth: worthOf({ life: all.living[at(seed)] / 10, dead: all.dead[at(seed)] * 1e4, people: all.people[at(seed)] * 1e6, stops: null }) })).sort((a, b) => a.worth - b.worth)
const stopped = seeds.filter((seed) => all.living[at(seed)] === 0)
const taken = new Set<string>()
/** So many of a list, evenly spaced, with the first and the last. In the place of a future whose office stands on the shelf already comes the nearest one with another. */
function spread({ of, count }: { of: { seed: number }[]; count: number }): number[] {
  const free = of.filter(({ seed }) => !written.has(seed)), slots = Array.from({ length: count }, (_, k) => Math.round((k * (free.length - 1)) / Math.max(1, count - 1)))
  // The two ends choose first.
  return [slots[0], slots[slots.length - 1], ...slots.slice(1, -1)].flatMap((slot) => {
    const found = free.map((entry, at) => ({ ...entry, far: Math.abs(at - slot) })).sort((a, b) => a.far - b.far).find(({ seed }) => !taken.has(frameOf({ seed: seed })))
    if (!found) return []
    taken.add(frameOf({ seed: found.seed }))
    return [found.seed]
  })
}
/** Records that stop, one at least, spaced by the year in which they do. */
const ends = Math.max(1, Math.round((frames * stopped.length) / all.futures))
const even = new Set([...spread({ of: goes, count: frames - ends }), ...spread({ of: stopped.map((seed) => ({ seed: seed, stops: play({ seed: seed }).stopped ?? 2100 })).sort((a, b) => a.stops - b.stops), count: ends })]), worths = new Map(goes.map(({ seed, worth }) => [seed, worth]))
const kept = new Set([...even, ...written.keys()])
console.log(`${stopped.length} of ${all.futures} records stop; ${kept.size} futures stand on the shelf`)

const told = [...kept].map((seed) => {
  const run = play({ seed: seed })
  return { seed: seed, worth: worths.get(seed) ?? worthOf({ life: 0, dead: 0, people: 1, stops: run.stopped }), stops: run.stopped, title: written.get(seed) ?? write({ century: run, words: words }).title, sayings: sayingsOf({ run: run }) }
}).sort((a, b) => a.worth - b.worth)
/** How often each thing could be said, among the evenly spaced futures. */
const often = new Map<string, number>()
for (const { seed, sayings } of told) if (even.has(seed)) for (const { kind } of sayings) often.set(kind, (often.get(kind) ?? 0) + 1)
const spines = told.map(({ seed, stops, title, sayings, worth }): Spine => {
  const rarest = [...sayings].sort((a, b) => (often.get(a.kind) ?? 0) - (often.get(b.kind) ?? 0))[0]
  return { seed: seed, worth: Math.round(10 * worth) / 10, stops: stops, title: title, line: (sayings[0].kind === 'stops' || sayings[0].kind === 'toll' ? sayings[0] : rarest).line }
})
writeFileSync('src/data/century/shelf.json', `${JSON.stringify({ check: { seed: all.first, living: living }, futures: all.futures, stopped: stopped.length, spines: spines } satisfies ShelfFile)}\n`)
stamped({ results: ['shelf.json'] })
console.table(spines)
console.log(Object.fromEntries(often))
