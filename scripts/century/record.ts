import { sharesIn, weigh, people, decades } from '../../src/model/century/book.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup, loadWords, countryFiles } from '../../src/model/century/load.ts'
import { labelOf } from '../../src/model/century/notes.ts'
import type { Happening } from '../../src/model/century/setup.ts'
import { toldOf } from '../../src/model/century/words.ts'

/**
 * Prints the record of one future for the author of its book: node --experimental-strip-types scripts/century/record.ts <future>
 * With a decade (2040) it prints that decade; with `all` after it, every event of the decade in one line each.
 * With countries (BGD IND) it prints every event of theirs from 2026 to the end, and their state every ten years.
 */
const seed = Number(process.argv[2])
const asked = process.argv.slice(3)
const only = /^\d{4}$/.test(asked[0] ?? '') ? Number(asked[0]) : null
const every = asked.includes('all')
const followed = asked.filter((word) => /^[A-Z]{3}$/.test(word))
const setup = loadSetup({ from: 2025 })
const words = loadWords()
const run = century({ setup: setup, seed: seed, to: 2100 })
const files = new Map(countryFiles().map((file) => [file.iso3, file]))
const n = run.ids.length
const name = (iso3: string): string => words.names[iso3] ?? iso3
const later = new Map<number, number[]>()
for (const event of run.events) for (const cause of event.because) later.set(cause, [...(later.get(cause) ?? []), event.n])

const state = (iso3: string, year: number): string => {
  const at = (year - 2025) * n + run.ids.indexOf(iso3)
  const s = run.series
  const war = s.civil[at] === 2 ? ', civil war' : s.civil[at] === 1 ? ', armed conflict' : ''
  return `${year}: ${people(s.pop[at])}, $${Math.round(s.gdp[at] / 365)} a day, ${Math.round(s.life[at])} years, democracy ${s.libdem[at].toFixed(2)}${war}${s.interstate[at] === 2 ? ', at war with a state' : ''}`
}
/** How many events of the same kind, in the same place and over the same thing, came before each one. */
const before = new Map<number, number>(), counted = new Map<string, number>()
for (const event of run.events) {
  const kind = `${event.type} ${event.places[0] ?? ''} ${event.about ?? ''}`
  before.set(event.n, counted.get(kind) ?? 0)
  counted.set(kind, (counted.get(kind) ?? 0) + 1)
}
/** The sentence written in advance for this event, as raw material: another one each time, and none once all are used. */
const material = (event: Happening): string | undefined => {
  const own = words.local[event.places[0] ?? '']
  const divide = own?.divides[event.about ?? ''], nth = before.get(event.n) ?? 0
  switch (event.type) {
    case 'war-start': case 'conflict-rise': return divide?.war[nth]
    case 'conflict-end': return event.detail === 'agreement' ? divide?.peace : divide?.fades
    case 'coup': return own?.coup[nth]
    case 'uprising': return own?.uprising[nth]
    case 'democracy-falls': return own?.falls[nth]
    case 'democracy-rises': return own?.rises[nth]
    case 'interstate-war': case 'interstate-rise': return own?.rivals[event.places[1]]?.war
    default: return undefined
  }
}
const sentencesOf = (event: Happening): { headline: string; aside: string } | undefined => {
  const id = event.about ?? ''
  if (event.type === 'thread') return { headline: words.local[event.places[0]]?.threads[id] ?? words.threads[id]?.title ?? '', aside: '' }
  if (event.type === 'scheduled-off') return { headline: (words.scheduled[id]?.off ?? '').replaceAll('{year}', String(event.year)), aside: '' }
  return ['technology', 'hazard', 'pandemic', 'scheduled'].includes(event.type) ? toldOf({ words: words, event: event }) : undefined
}
const reference = (at: number): string => `{${at}} ${run.events[at].year} ${labelOf({ event: run.events[at], words: words })}`
const deadly = new Set(['pandemic', 'hazard', 'famine', 'nuclear-use', 'interstate-end', 'ai', 'ruin'])
const line = (event: Happening): string => {
  const divide = event.about ? files.get(event.about.slice(0, 3))?.divides.find((entry) => entry.id === event.about) : undefined
  const told = sentencesOf(event)
  const raw = material(event)
  const after = later.get(event.n) ?? []
  const size = (event.size ?? 0) >= 5 && deadly.has(event.type) ? ` (${people(event.size ?? 0)} dead)` : event.type === 'shortage' ? ` (price ×${(event.size ?? 1).toFixed(1)}, ${event.detail === 'harvest' ? 'harvest failed in' : 'missing seller'} ${event.places.map(name).join(', ')})` : ''
  const detail = event.detail && !['good', 'bad', 'neutral'].includes(event.detail) ? ` [${event.detail}]` : ''
  return [
    `{${event.n}} ${event.year} ${labelOf({ event: event, words: words })}${size}${detail}`,
    divide ? `    over: ${divide.title}. ${divide.sides.map((side) => side.name).join(' / ')}` : '',
    event.because.length > 0 ? `    because of ${event.because.map(reference).join('; ')}` : '',
    after.length > 0 ? `    led to ${after.slice(0, 6).map(reference).join('; ')}` : '',
    told ? `    ${told.headline} ${told.aside}` : raw ? `    material: ${raw}` : '',
  ].filter(Boolean).join('\n')
}

const first = run.world[0]
/** The life score and the four shares it averages, in a hundred people: those who can expect to see seventy, feel safe after dark, have more than $20 a day, and live in tolerable air and heat. */
const four = (year: number): string => {
  const shares = sharesIn({ century: run, year: year })
  return `${Math.round(run.world[year - 2025].living * 100)} of 100 (${Object.entries(shares).map(([name, value]) => `${name} ${Math.round(value * 100)}`).join(', ')})`
}
const last = run.world[75]
console.log(`FUTURE ${seed}. AI path: ${run.path}. ${people(first.pop)} to ${people(last.pop)} people; $${Math.round(first.gdp / first.pop / 365)} to $${Math.round(last.gdp / last.pop / 365)} a day; warming ${last.warming.toFixed(2)} °C; life score ${four(2025)}, then ${four(2100)}; ${people(last.dead)} dead of war, epidemics and disasters.`)
const share = (iso3: string, year: number): number => {
  const at = (year - 2025) * n + run.ids.indexOf(iso3)
  const s = run.series
  return (s.health[at] + s.safety[at] + s.comfort[at] + s.surroundings[at]) / 4
}
const moved = [...run.ids].sort((a, b) => share(b, 2100) - share(b, 2025) - share(a, 2100) + share(a, 2025))
const change = (iso3: string): string => `${name(iso3)} ${share(iso3, 2025).toFixed(2)} to ${share(iso3, 2100).toFixed(2)}`
console.log(`Improved most: ${moved.slice(0, 8).map(change).join(', ')}`)
console.log(`Gained least or lost: ${moved.slice(-8).map(change).join(', ')}`)

const small = new Set(['thread', 'technology', 'scheduled', 'scheduled-off', 'move', 'election', 'conflict-cool'])
const rank = (events: Happening[], most: number): Happening[] =>
  events
    .map((event) => ({ event: event, weight: weigh({ event: event, century: run }) + 3 * (later.get(event.n) ?? []).length }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, most)
    .map(({ event }) => event)
    .sort((a, b) => a.year - b.year || a.n - b.n)
const short = (event: Happening): string => {
  const told = sentencesOf(event)
  return `{${event.n}} ${event.year} ${labelOf({ event: event, words: words })}${(event.size ?? 0) >= 5 && deadly.has(event.type) ? ` (${people(event.size ?? 0)} dead)` : ''}${event.because.length > 0 ? ` < {${event.because.join('} {')}}` : ''}${told ? `. ${told.headline}` : ''}`
}
for (const iso3 of followed) {
  console.log(`\n===== ${name(iso3)}\n${[2025, ...decades.map(([, to]) => to)].map((year) => state(iso3, year)).join('\n')}`)
  console.log(run.events.filter((event) => event.places.includes(iso3) || (event.actors ?? []).some((actor) => actor.startsWith(iso3))).map(short).join('\n'))
}
for (const [from, to] of followed.length > 0 ? [] : decades) {
  if (only !== null && (only < from || only > to)) continue
  const w = run.world[to - 2025]
  const here = run.events.filter((event) => event.year >= from && event.year <= to)
  let wars = 0
  for (let i = 0; i < n; i++) wars += Number(run.series.civil[(to - 2025) * n + i] === 2)
  console.log(`\n===== ${from}–${to}. At its end: ${people(w.pop)} people, $${Math.round(w.gdp / w.pop / 365)} a day, ${w.warming.toFixed(1)} °C, ${wars} countries in civil war, life score ${four(to)}`)
  if (every) { console.log(here.map(short).join('\n')); continue }
  const main = rank(here.filter((event) => !small.has(event.type)), 30)
  console.log(`--- What happened\n${main.map(line).join('\n')}`)
  const countries = [...new Set(main.flatMap((event) => event.places))].slice(0, 14)
  console.log(`--- Countries in it\n${countries.map((iso3) => `${name(iso3)}: ${state(iso3, Math.max(2025, from - 1))} | ${state(iso3, to)}`).join('\n')}`)
  const margins = [...rank(here.filter((event) => event.type === 'technology'), 9), ...rank(here.filter((event) => event.type.startsWith('scheduled')), 8), ...rank(here.filter((event) => event.type === 'thread'), 24)]
  console.log(`--- Technologies, dates and countries' own stories\n${margins.map(line).join('\n')}`)
}
