import { writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { drawsOf } from '../../src/model/century/draws.ts'
import { century } from '../../src/model/century/engine.ts'
import { differenceOf, outcomeOf, type Difference, type Outcome } from '../../src/model/century/hinge.ts'
import type { Hinges, Line, Middle, Moment } from '../../src/model/century/hinges-file.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import { canCut, labelOf } from '../../src/model/century/notes.ts'
import { report } from './hinges-report.ts'
import { share } from './pool.ts'
import type { Century, Happening, Judgement, Setup } from '../../src/model/century/setup.ts'
import { stamped } from './stamp.ts'

/**
 * What separates good centuries from bad ones, by consequence. Futures 1 to N are run and searched for each kind of event. Then, in up to R futures
 * for each question, the same future is run again without the event, or with a slow thing held at another value, and the two ends are compared.
 * A replay without an event keeps the world totals of the whole run, so that only what the event led to changes.
 * Writes src/data/century/hinges.json and research/century/hinges.md, or both into another folder. Then hinges-average.ts says what the strongest events change on average.
 * node --experimental-strip-types scripts/century/hinges.ts [futures, 3000] [replays for each question, 400] [workers, 3] [folder]
 */

/** What a replay takes out: events by key, or every event whose key starts with one of these. */
type Removal = { keys?: string[]; starts?: string[] }
type Found = { count: number; keys: string[]; year: number; places: string[]; type: Happening['type']; about?: string; size?: number; detail?: string; actors?: string[] }
type Job = { id: string; seed: number; removal?: Removal; held?: Record<string, number>; places: string[] }
type Scan = { seed: number; outcome: Outcome; path: string; found: Record<string, Found>; heft: Record<string, number>; people: number[] }
/** One small conflict taken out: how many countries more than two borders away then have another record of fighting, with the world totals kept and with totals of its own. */
type Far = { kept: number; own: number }
type Done = { id: string; seed: number; difference: Difference; outcome: Outcome; level?: Level }
/** What a slow thing changes in 2100 beside the life score: people, births a woman, income a person as a ratio less one, degrees, and countries with a conflict that year. */
type Level = { people: number; births: number; income: number; warming: number; conflicts: number }

const large = 5e7
const longWar = 10
/** A country that held this many people that year. */
const isLarge = ({ run, event }: { run: Century; event: Happening }): boolean => {
  const i = run.ids.indexOf(event.places[0] ?? '')
  return i >= 0 && run.series.pop[(event.year - run.from) * run.ids.length + i] >= large
}
const prefixOf = ({ event }: { event: Happening }): string => event.key.replace(/\d+$/, '')

/** One kind of event. `all` says which keys a century without any of them leaves out. */
type Kind = { id: string; title: string; family: 'event'; is: (input: { event: Happening; run: Century; setup: Setup }) => boolean; all: (input: { events: Happening[] }) => Removal }
const own = ({ events }: { events: Happening[] }): Removal => ({ starts: [...new Set(events.map((event) => prefixOf({ event: event })))] })
const keysOf = ({ events }: { events: Happening[] }): Removal => ({ keys: events.map((event) => event.key) })
const nuclear = ({ iso3, setup }: { iso3: string; setup: Setup }): boolean => setup.start.countries.find((country) => country.iso3 === iso3)?.nuclear ?? false
const between = ({ event }: { event: Happening }): boolean => (event.type === 'interstate-war' || event.type === 'interstate-rise') && event.detail !== 'ally' && event.detail !== 'alarm'
const kinds: Kind[] = [
  { id: 'pandemic', title: 'A natural pandemic', family: 'event', is: ({ event }) => event.type === 'pandemic' && event.about !== 'engineered', all: own },
  { id: 'made pandemic', title: 'A pandemic made by people', family: 'event', is: ({ event }) => event.type === 'pandemic' && event.about === 'engineered', all: own },
  { id: 'nuclear', title: 'A nuclear weapon used', family: 'event', is: ({ event }) => event.type === 'nuclear-use', all: () => ({ starts: ['nuclear:'] }) },
  { id: 'escape', title: 'An AI that escapes and is stopped', family: 'event', is: ({ event }) => event.type === 'ai' && event.about === 'escape', all: own },
  { id: 'ruin', title: 'An AI that ends the record', family: 'event', is: ({ event }) => event.type === 'ruin', all: own },
  { id: 'takeover', title: 'A country taken with the help of AI', family: 'event', is: ({ event }) => event.type === 'takeover', all: () => ({ starts: ['takeover:'] }) },
  { id: 'nuclear powers', title: 'A war between two nuclear powers', family: 'event', is: ({ event, setup }) => between({ event: event }) && event.places.every((iso3) => nuclear({ iso3: iso3, setup: setup })), all: own },
  { id: 'alarm', title: 'A nuclear alarm or crisis between two powers at peace', family: 'event', is: ({ event }) => event.type === 'interstate-war' && event.detail === 'alarm', all: keysOf },
  { id: 'ally', title: 'A nuclear power that enters a war for its ally', family: 'event', is: ({ event }) => event.type === 'interstate-war' && event.detail === 'ally', all: keysOf },
  { id: 'states', title: 'Another war between two states', family: 'event', is: ({ event, setup }) => between({ event: event }) && !event.places.every((iso3) => nuclear({ iso3: iso3, setup: setup })), all: own },
  { id: 'fighting', title: 'Fighting inside a country', family: 'event', is: ({ event }) => event.type === 'conflict-start' || event.type === 'war-start', all: () => ({ starts: ['conflict:'] }) },
  { id: 'peace', title: 'A peace treaty', family: 'event', is: ({ event }) => event.type === 'conflict-end' && event.detail === 'agreement', all: keysOf },
  { id: 'coup', title: 'A coup in a large country', family: 'event', is: ({ event, run }) => event.type === 'coup' && isLarge({ run: run, event: event }), all: own },
  { id: 'democracy falls', title: 'A large country loses its freedom', family: 'event', is: ({ event, run }) => event.type === 'democracy-falls' && isLarge({ run: run, event: event }), all: keysOf },
  { id: 'democracy rises', title: 'A large country gains its freedom', family: 'event', is: ({ event, run }) => (event.type === 'democracy-rises' || event.type === 'uprising') && isLarge({ run: run, event: event }), all: keysOf },
  { id: 'world slump', title: 'A world slump', family: 'event', is: ({ event }) => event.type === 'slump' && event.places.length === 0, all: () => ({ starts: ['slump:world:'] }) },
  { id: 'slump', title: 'A slump in a large country', family: 'event', is: ({ event, run }) => event.type === 'slump' && event.places.length > 0 && isLarge({ run: run, event: event }), all: own },
  { id: 'disaster', title: 'An earthquake, flood, storm or eruption', family: 'event', is: ({ event }) => event.type === 'hazard', all: own },
  { id: 'famine', title: 'A famine', family: 'event', is: ({ event }) => event.type === 'famine', all: own },
  { id: 'harvest', title: 'A failed world harvest', family: 'event', is: ({ event }) => event.type === 'shortage' && event.detail === 'harvest', all: () => ({ starts: ['shortage:harvest:'] }) },
]

/** The events of a kind in one century. What was already so in 2026 cannot be taken out, so it is no event of the century. */
const found = ({ kind, run, setup }: { kind: Kind; run: Century; setup: Setup }): Happening[] => run.events.filter((event) => event.detail !== 'known' && kind.is({ event: event, run: run, setup: setup }))

const levelOf = ({ run, without }: { run: Century; without: Century }): Level => {
  const [a, b] = [run, without].map((one) => {
    const count = one.ids.length, first = (one.to - one.from) * count, now = one.world[one.to - one.from]
    let births = 0, conflicts = 0
    for (let at = first; at < first + count; at++) { births += (one.series.pop[at] * one.series.fertility[at]) / now.pop; conflicts += Number(one.series.civil[at] > 0) }
    return { people: now.pop, births: births, income: now.gdp / now.pop, warming: now.warming, conflicts: conflicts }
  })
  return { people: a.people - b.people, births: a.births - b.births, income: a.income / b.income - 1, warming: a.warming - b.warming, conflicts: a.conflicts - b.conflicts }
}

function removalOf({ removal }: { removal: Removal }): Pick<ReadonlySet<string>, 'has'> {
  const keys = new Set(removal.keys ?? []), starts = removal.starts ?? []
  return starts.length === 0 ? keys : { has: (key) => keys.has(key) || starts.some((start) => key.startsWith(start)) }
}

/** Long civil wars in large countries: each spell of fighting that began after the first year and held enough years of civil war. */
function longWars({ run }: { run: Century }): Happening[] {
  const count = run.ids.length
  return run.events.filter((event) => event.type === 'conflict-start' || event.type === 'war-start').filter((event) => {
    if (!isLarge({ run: run, event: event })) return false
    const i = run.ids.indexOf(event.places[0])
    let wars = 0
    for (let year = event.year; year <= run.to && run.series.civil[(year - run.from) * count + i] > 0; year++) wars += Number(run.series.civil[(year - run.from) * count + i] === 2)
    return wars >= longWar
  })
}
const spell = ({ run, event }: { run: Century; event: Happening }): string[] => {
  const i = run.ids.indexOf(event.places[0]), keys: string[] = []
  for (let year = event.year; year <= run.to && run.series.civil[(year - run.from) * run.ids.length + i] > 0; year++) keys.push(`conflict:${event.places[0]}:${year}`)
  return keys
}

function scan({ setup, seed }: { setup: Setup; seed: number }): Scan {
  const run = century({ setup: setup, seed: seed, to: 2100 })
  const draws = drawsOf({ seed: seed })
  const picked: Scan['found'] = {}
  const keep = ({ id, events, keysOf = (event: Happening) => [event.key] }: { id: string; events: Happening[]; keysOf?: (event: Happening) => string[] }): void => {
    if (events.length === 0) return
    // One of them, drawn at random, stands for the kind in this future.
    const event = events[Math.floor(draws.uniform('hinge', id, 0) * events.length)]
    picked[id] = { count: events.length, keys: keysOf(event), year: event.year, places: event.places, type: event.type, about: event.about, size: event.size, detail: event.detail, actors: event.actors }
  }
  for (const kind of kinds) keep({ id: kind.id, events: found({ kind: kind, run: run, setup: setup }) })
  keep({ id: 'long war', events: longWars({ run: run }), keysOf: (event) => spell({ run: run, event: event }) })
  for (const { id } of setup.goods.goods) keep({ id: `shortage:${id}`, events: run.events.filter((event) => event.type === 'shortage' && event.about === id && event.detail !== 'harvest') })
  for (const { id } of setup.technologies) keep({ id: `technology:${id}`, events: run.events.filter((event) => event.key === `technology:${id}`) })
  const heft: Scan['heft'] = {}
  const count = run.ids.length
  run.ids.forEach((iso3, i) => { for (let at = count + i; at < run.series.civil.length; at += count) heft[iso3] = (heft[iso3] ?? 0) + Number(run.series.civil[at] > 0) * run.series.pop[at] })
  const byDivide = new Map<string, Happening[]>()
  for (const event of run.events) if (event.about !== undefined && ['conflict-start', 'war-start'].includes(event.type)) byDivide.set(event.about, [...(byDivide.get(event.about) ?? []), event])
  for (const [id, events] of byDivide) { keep({ id: `divide:${id}`, events: events, keysOf: () => events.map((event) => event.key) }); heft[id] = events.length * run.series.pop[(50 * count) + run.ids.indexOf(events[0].places[0])] }
  const last = (run.to - run.from) * count
  return { seed: seed, outcome: outcomeOf({ run: run }), path: run.path, found: picked, heft: heft, people: [...run.series.pop.subarray(last, last + count)] }
}
/** Whether taking out one small conflict leaves the fighting of countries far from it alone. */
function far({ setup, seed }: { setup: Setup; seed: number }): Far {
  const run = century({ setup: setup, seed: seed, to: 2100 }), count = run.ids.length
  const small = run.events.filter((event) => event.type === 'conflict-start' && event.year <= 2060)
  const event = small[Math.floor(drawsOf({ seed: seed }).uniform('hinge', 'far', 0) * small.length)]
  if (event === undefined) return { kept: 0, own: 0 }
  const borders = new Map(setup.start.countries.map((country) => [country.iso3, country.borders]))
  const near = new Set(event.places)
  for (let step = 0; step < 2; step++) for (const iso3 of [...near]) for (const next of borders.get(iso3) ?? []) near.add(next)
  const moved = (scales: Float32Array | undefined): number => {
    const other = century({ setup: setup, seed: seed, to: 2100, removed: new Set([event.key]), scales: scales })
    return run.ids.filter((iso3, i) => { if (near.has(iso3)) return false; for (let at = i; at < run.series.civil.length; at += count) if (run.series.civil[at] !== other.series.civil[at]) return true; return false }).length
  }
  return { kept: moved(run.scales), own: moved(undefined) }
}

if (!isMainThread) {
  // The setup comes from the script, so that every worker reads the same files.
  const setup = workerData as Setup
  parentPort?.on('message', (task: { scan: number[] } | { far: number } | { seed: number; jobs: Job[] }) => {
    if ('scan' in task) { parentPort?.postMessage(task.scan.map((seed) => scan({ setup: setup, seed: seed }))); return }
    if ('far' in task) { parentPort?.postMessage(far({ setup: setup, seed: task.far })); return }
    const run = century({ setup: setup, seed: task.seed, to: 2100 })
    parentPort?.postMessage(task.jobs.map((job): Done => {
      // 'all:' jobs take out every event of a kind, which only the run itself can list.
      const kind = job.id.startsWith('all:') ? kinds.find((entry) => `all:${entry.id}` === job.id) : undefined
      const removal = kind ? kind.all({ events: found({ kind: kind, run: run, setup: setup }) }) : (job.removal ?? {})
      // An event is judged by the century that has it less the one without; a slow thing by the century that holds it less the century as it came.
      const swap = job.held !== undefined
      // A slow thing held elsewhere makes another world, which works out its own totals.
      const other = century({ setup: setup, seed: task.seed, to: 2100, removed: removalOf({ removal: removal }), held: job.held, scales: swap ? undefined : run.scales })
      return { id: job.id, seed: task.seed, difference: differenceOf({ run: swap ? other : run, without: swap ? run : other, places: job.places }), outcome: outcomeOf({ run: other }), ...(swap && run.stopped === null && other.stopped === null ? { level: levelOf({ run: other, without: run }) } : {}) }
    }))
  })
} else {
  const futures = Number(process.argv[2] ?? 3000), replays = Number(process.argv[3] ?? 400), workers = Number(process.argv[4] ?? 3), folder = process.argv[5]
  const began = Date.now()
  const setup = loadSetup({ from: 2025 }), words = loadWords()
  const pool = Array.from({ length: workers }, () => new Worker(new URL(import.meta.url), { workerData: setup }))
  const ids = setup.start.countries.map((country) => country.iso3)
  const batches = Array.from({ length: Math.ceil(futures / 10) }, (_, at) => ({ scan: Array.from({ length: Math.min(10, futures - at * 10) }, (_, k) => 1 + at * 10 + k) }))
  const scans = (await share<{ scan: number[] }, Scan[]>({ pool: pool, began: began, tasks: batches, name: 'futures' })).flat()
  const fars = await share<{ far: number }, Far>({ pool: pool, began: began, tasks: Array.from({ length: Math.min(40, futures) }, (_, at) => ({ far: at + 1 })), name: 'one small conflict' })

  const top = ({ ids: from, weight, most }: { ids: string[]; weight: (id: string) => number; most: number }): string[] => from.map((id) => ({ id: id, weight: weight(id) })).filter((entry) => entry.weight > 0).sort((a, b) => b.weight - a.weight).slice(0, most).map((entry) => entry.id)
  const heft = new Map<string, number>()
  for (const one of scans) for (const id in one.heft) heft.set(id, (heft.get(id) ?? 0) + one.heft[id])
  const people = ids.map((_, i) => scans.reduce((sum, one) => sum + one.people[i], 0) / scans.length)
  const fighting = top({ ids: ids, weight: (id) => heft.get(id) ?? 0, most: 12 })
  const divides = top({ ids: Object.keys(words.divides), weight: (id) => heft.get(id) ?? 0, most: 12 })
  const peopled = top({ ids: ids, weight: (id) => people[ids.indexOf(id)], most: 12 })
  const areas = [...new Set(setup.technologies.map((entry) => entry.area))].sort()

  /** The slow things: nothing happens on a day, yet the engine draws them for each century. Each is held at its 10th and 90th hundredth. */
  const slow: { id: string; title: string; low: string; high: string; draws: string[]; places?: string[]; byHand?: true }[] = [
    { id: 'ai year', title: 'When AI can do desk work', low: 'Early', high: 'Late', draws: ['ai year|0'] },
    { id: 'ai boost', title: 'What AI adds to output', low: 'Little', high: 'Much', draws: ['ai boost|0'] },
    { id: 'clean', title: 'How fast clean power spreads', low: 'Slow', high: 'Fast', draws: ['clean trend|0', 'clean pace|0'], byHand: true },
    { id: 'clean year', title: 'When clean power takes off', low: 'Early', high: 'Late', draws: ['clean year|0'], byHand: true },
    { id: 'warming', title: 'How much a ton of carbon warms', low: 'Little', high: 'Much', draws: ['number|warming-per-1000-gtco2'] },
    { id: 'gases', title: 'How much the other gases warm', low: 'Little', high: 'Much', draws: ['number|warming-other-gases'] },
    { id: 'damage', title: 'What a degree of warming costs', low: 'Little', high: 'Much', draws: ['number|damage-world'] },
    { id: 'saving', title: 'How fast energy is saved', low: 'Slowly', high: 'Fast', draws: ['number|energy-saving-yearly'] },
    { id: 'levels', title: 'Whether energy stops following income', low: 'It goes on', high: 'It stops', draws: ['energy levels off|0'] },
    { id: 'growth', title: 'Long-run growth of the world', low: 'Slow', high: 'Fast', draws: ['long-run growth|0'], byHand: true },
    { id: 'prices', title: 'How hard scarcity hits prices', low: 'Softly', high: 'Hard', draws: ['number|oil-price-per-lost-supply', 'number|grain-price-per-lost-harvest'] },
    { id: 'violence', title: 'Violence inside countries', low: 'Calm', high: 'Violent', draws: ['era fighting|0', 'era war|0'] },
    { id: 'calm', title: 'How much calm development brings', low: 'Little', high: 'Much', draws: ['what development brings|0'], byHand: true },
    { id: 'rivalry', title: 'Violence between states', low: 'Calm', high: 'Violent', draws: ['era between|0'] },
    { id: 'coups', title: 'How often armies take power', low: 'Seldom', high: 'Often', draws: ['era coups|0'] },
    { id: 'wave', title: 'The tide of democracy', low: 'Ebb', high: 'Flood', draws: ['era wave|0'] },
    { id: 'births', title: 'How fast births fall', low: 'Fast', high: 'Slowly', draws: ['era health|births'] },
    { id: 'settled births', title: 'Where births settle', low: 'Low', high: 'High', draws: ['settled births|world'], byHand: true },
    { id: 'child', title: 'How fast child deaths fall', low: 'Fast', high: 'Slowly', draws: ['era health|child'] },
    { id: 'life', title: 'How fast lives lengthen', low: 'Slowly', high: 'Fast', draws: ['era health|life'] },
    { id: 'carbon', title: 'How dirty growth stays', low: 'Clean', high: 'Dirty', draws: ['era health|carbon'] },
    ...peopled.map((iso3) => ({ id: `growth:${iso3}`, title: `How fast ${words.names[iso3] ?? iso3} grows`, low: 'Slowly', high: 'Fast', draws: [`slow growth|${ids.indexOf(iso3)}`], places: [iso3] })),
  ]
  const ends = { low: 0.1, high: 0.9 } as const
  const readings = setup.readings ?? []
  /** The chance of each path over all the voices a century may follow. */
  const paths = Object.keys(setup.judgement?.paths ?? {}).map((path): [string, number] => [path, readings.reduce((sum, voice) => sum + voice.paths[path as keyof typeof voice.paths], 0) / readings.length])
  /** The voice a century follows, for a place of its draw: a reading or a panel. */
  const voiceAt = (draw: number): Judgement => readings[Math.floor(draw * readings.length)] ?? setup.judgement!
  const voiceOf = (seed: number): Judgement => voiceAt(drawsOf({ seed: seed }).uniform('reading', 0, 0))
  /** The middle of the draws that give a path to a century that follows this voice: each voice cuts the line from 0 to 1 at other places. */
  const pathDraw = ({ name, voice }: { name: string; voice: Judgement }): number => {
    const names = Object.keys(voice.paths) as (keyof typeof voice.paths)[], at = names.indexOf(name as keyof typeof voice.paths)
    return names.slice(0, at).reduce((sum, path) => sum + voice.paths[path], 0) + voice.paths[names[at]] / 2
  }
  /** The refits of the rates: every one is held in a quarter of the replays. Half of those say which refit is third worst and third best of 24, the other half how far apart these are. */
  const refits = setup.rates.rates.onset.again?.length ?? 0
  const likeliest = [...paths].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
  const shared = Object.fromEntries([...slow.filter((entry) => entry.places === undefined).flatMap((entry) => entry.draws), 'reading|0', 'fitted again|0'].map((id) => [id, 0.5]))
  const eachOwn = Object.fromEntries(ids.flatMap((_, i) => ['slow growth', 'slow child', 'slow births', 'slow life', 'slow carbon', 'settled births', 'migration'].map((name) => [`${name}|${i}`, 0.5])))
  const violent = ['conflict:', 'pair:', 'nuclear:', 'coup:', 'regime:', 'hazard:', 'pandemic:', 'famine:', 'ai:escape:', 'takeover:']
  /** How wide the centuries spread when parts of them are taken out or held. */
  const spreads: { id: string; title: string; removal?: Removal; held?: (seed: number) => Record<string, number> }[] = [
    { id: 'no violence', title: 'With no war, coup, disaster, famine, pandemic or escaped AI', removal: { starts: violent } },
    { id: 'no events', title: 'With no slump and no shortage either', removal: { starts: [...violent, 'slump:', 'shortage:'] } },
    { id: 'same ai', title: 'With AI on the same path', held: (seed) => ({ 'ai path|0': pathDraw({ name: likeliest, voice: voiceOf(seed) }) }) },
    { id: 'same shared', title: 'With AI, climate and every other shared slow thing the same', held: () => ({ 'ai path|0': pathDraw({ name: likeliest, voice: voiceAt(0.5) }), ...shared }) },
    { id: 'same slow', title: 'With each country’s own slow luck the same as well', held: () => ({ 'ai path|0': pathDraw({ name: likeliest, voice: voiceAt(0.5) }), ...shared, ...eachOwn }) },
  ]

  const jobs = new Map<number, Job[]>()
  const ask = (job: Job): void => void jobs.set(job.seed, [...(jobs.get(job.seed) ?? []), job])
  const first = scans.slice(0, replays)
  /** Shortages, single technologies, divides and countries are many and move little: a quarter of the replays is enough. */
  const few = Math.ceil(replays / 4)
  /** The futures that hold it, in order, up to the number of replays. */
  const holders = (id: string, most = replays): Scan[] => scans.filter((one) => one.found[id] !== undefined).slice(0, most)
  for (const id of [...kinds.map((kind) => kind.id), 'long war', ...setup.goods.goods.map((good) => `shortage:${good.id}`), ...setup.technologies.map((entry) => `technology:${entry.id}`), ...divides.map((divide) => `divide:${divide}`)]) {
    const most = /^(technology|divide|shortage):/.test(id) ? few : replays
    for (const one of holders(id, most)) ask({ id: id, seed: one.seed, removal: { keys: one.found[id].keys }, places: one.found[id].places })
  }
  for (const kind of kinds) for (const one of holders(kind.id)) ask({ id: `all:${kind.id}`, seed: one.seed, places: [] })
  for (const one of first) {
    if (one.seed <= few) for (const good of setup.goods.goods) if (one.found[`shortage:${good.id}`]) ask({ id: `all:shortage:${good.id}`, seed: one.seed, removal: { starts: [`shortage:${good.id}:`] }, places: [] })
    for (const area of areas) ask({ id: `area:${area}`, seed: one.seed, removal: { keys: setup.technologies.filter((entry) => entry.area === area).map((entry) => `technology:${entry.id}`) }, places: [] })
    if (one.seed <= few) for (const iso3 of fighting) ask({ id: `peace in:${iso3}`, seed: one.seed, removal: { starts: [`conflict:${iso3}:`] }, places: [iso3] })
    for (const [path] of paths) ask({ id: `path:${path}`, seed: one.seed, held: { 'ai path|0': pathDraw({ name: path, voice: voiceOf(one.seed) }) }, places: [] })
    readings.forEach((_, k) => ask({ id: `reading:${k + 1}`, seed: one.seed, held: { 'reading|0': (k + 0.5) / readings.length }, places: [] }))
    if (one.seed <= few) for (let k = 0; k < refits; k++) ask({ id: `refit:${k}`, seed: one.seed, held: { 'fitted again|0': (k + 0.5) / refits }, places: [] })
    for (const entry of slow) if (entry.places === undefined || one.seed <= few) for (const end of ['low', 'high'] as const) ask({ id: `slow:${entry.id}:${end}`, seed: one.seed, held: Object.fromEntries(entry.draws.map((draw) => [draw, ends[end]])), places: entry.places ?? [] })
    for (const entry of spreads) ask({ id: `spread:${entry.id}`, seed: one.seed, removal: entry.removal, held: entry.held?.(one.seed), places: [] })
  }
  // Small tasks keep the workers equally busy.
  const tasks = [...jobs].flatMap(([seed, list]) => Array.from({ length: Math.ceil(list.length / 40) }, (_, at) => ({ seed: seed, jobs: list.slice(at * 40, (at + 1) * 40) })))
  console.log(`${tasks.reduce((sum, task) => sum + task.jobs.length, 0)} replays of ${jobs.size} futures`)
  const done = (await share<(typeof tasks)[number], Done[]>({ pool: pool, began: began, tasks: tasks, name: 'replays' })).flat()
  await Promise.all(pool.map((worker) => worker.terminate()))

  const byId = new Map<string, Done[]>()
  for (const one of done) byId.set(one.id, [...(byId.get(one.id) ?? []), one])
  const bySeed = new Map(scans.map((one) => [one.seed, one]))
  if (refits > 0) {
    const all = Array.from({ length: refits }, (_, k) => byId.get(`refit:${k}`) ?? [])
    const mean = (list: Done[]): number => list.reduce((sum, one) => sum + one.difference.living, 0) / Math.max(1, list.length)
    const order = all.map((_, k) => k).sort((a, b) => mean(all[a].filter((one) => one.seed % 2 === 1)) - mean(all[b].filter((one) => one.seed % 2 === 1)))
    const tenth = Math.round(refits / 10)
    byId.set('slow:refit:low', all[order[tenth]].filter((one) => one.seed % 2 === 0))
    byId.set('slow:refit:high', all[order[refits - 1 - tenth]].filter((one) => one.seed % 2 === 0))
  }
  const round = (value: number, digits = 3): number => Number(value.toPrecision(digits))
  const quantile = (sorted: number[], q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]
  const middle = (values: number[]): Middle => {
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    const sorted = [...values].sort((a, b) => a - b)
    const spread = values.length < 2 ? 0 : Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1))
    return { mean: round(mean), error: round(spread / Math.sqrt(values.length), 2), low: round(quantile(sorted, 0.1)), high: round(quantile(sorted, 0.9)) }
  }
  const changeOf = (list: Done[]): Line['change'] => ({
    replays: list.length,
    living: middle(list.map((one) => 100 * one.difference.living)), dead: middle(list.map((one) => one.difference.dead / 1e6)),
    income: middle(list.map((one) => 100 * one.difference.income)), people: middle(list.map((one) => one.difference.people / 1e6)), along: middle(list.map((one) => 100 * one.difference.along)), pull: middle(list.map((one) => one.difference.pull)),
    home: list.some((one) => one.difference.home !== null) ? middle(list.flatMap((one) => (one.difference.home === null ? [] : [100 * one.difference.home]))) : null,
    elsewhere: round(list.reduce((sum, one) => sum + one.difference.elsewhere, 0) / list.length, 2), regraded: round(list.reduce((sum, one) => sum + one.difference.regraded, 0) / list.length, 2),
    still: round(list.filter((one) => Math.abs(one.difference.living) < 0.001 && Math.abs(one.difference.dead) < 1e6).length / list.length, 2),
  })
  const levelsOf = (list: Done[]): Line['levels'] => {
    const levels = list.flatMap((one) => one.level ?? [])
    if (levels.length === 0) return undefined
    const of = (measure: keyof Level, scale: number): Middle => middle(levels.map((level) => scale * level[measure]))
    return { replays: levels.length, people: of('people', 1e-6), births: of('births', 1), income: of('income', 100), warming: of('warming', 1), conflicts: of('conflicts', 1) }
  }
  /** Where most of the change of a kind comes from: its share of the sum of all changes, how often times how much. */
  const most = ({ list, group }: { list: Done[]; group: (found: Found) => string | undefined }): { name: string; share: number; replays: number } | null => {
    const sums = new Map<string, { sum: number; n: number }>()
    for (const one of list) {
      const name = group(bySeed.get(one.seed)!.found[one.id])
      if (name === undefined) continue
      const now = sums.get(name) ?? { sum: 0, n: 0 }
      sums.set(name, { sum: now.sum + one.difference.pull, n: now.n + 1 })
    }
    const all = [...sums.values()].reduce((sum, value) => sum + Math.abs(value.sum), 0)
    const best = [...sums].sort((a, b) => Math.abs(b[1].sum) - Math.abs(a[1].sum))[0]
    return best === undefined || all === 0 ? null : { name: best[0], share: round(Math.abs(best[1].sum) / all, 2), replays: best[1].n }
  }
  const lineOf = ({ id, title, family }: { id: string; title: string; family: Line['family'] }): Line[] => {
    const list = byId.get(id) ?? [], every = byId.get(`all:${id}`) ?? []
    const holding = scans.filter((one) => one.found[id] !== undefined)
    // Nothing to replay is a result too: it is kept with no change.
    if (list.length === 0) return [{ id: id, title: title, family: family, often: 0, each: 0, change: null, all: null, decade: null, place: null, held: null, chance: null }]
    return [{
      id: id, title: title, family: family, often: round(holding.length / futures), each: round(holding.reduce((sum, one) => sum + one.found[id].count, 0) / futures), change: changeOf(list), all: every.length > 0 ? changeOf(every) : null,
      decade: most({ list: list, group: (event) => `${Math.floor(event.year / 10) * 10}s` }), place: family === 'technology' || id === 'escape' || id === 'ruin' ? null : most({ list: list, group: (event) => (event.type.startsWith('interstate-') || event.type === 'nuclear-use' ? event.places.join('-') : event.places[0]) }), held: null, chance: null,
    }]
  }
  const whole = ({ id, title, family, often, held = null, chance = null, each = often }: { id: string; title: string; family: Line['family']; often: number; held?: string | null; chance?: number | null; each?: number }): Line => {
    const list = byId.get(id) ?? [], asked = list.length > 0
    return { id: id, title: title, family: family, often: asked ? round(often) : 0, each: asked ? round(each) : 0, change: asked ? changeOf(list) : null, all: null, decade: null, place: null, held: held, chance: chance }
  }
  const goodNames: Record<string, string> = Object.fromEntries(setup.goods.goods.map((good) => [good.id, good.name]))
  const areaTitles: Record<string, string> = { energy: 'Every new way to make power', materials: 'Every new material', health: 'Every new cure and vaccine', biology: 'Every advance in biology', computing: 'Every advance in computing', robotics: 'Every advance in robots', space: 'Every advance in space', transport: 'Every new way to travel', food: 'Every new way to grow food', environment: 'Every way to clean the air' }
  const lines: Line[] = [
    ...kinds.flatMap((kind) => lineOf({ id: kind.id, title: kind.title, family: kind.family })),
    ...lineOf({ id: 'long war', title: 'A long civil war in a large country', family: 'event' }),
    ...setup.goods.goods.flatMap((good) => lineOf({ id: `shortage:${good.id}`, title: `A shortage of ${(goodNames[good.id] ?? good.id).toLowerCase()}`, family: 'good' })),
    ...setup.technologies.flatMap((entry) => lineOf({ id: `technology:${entry.id}`, title: words.technologies[entry.id]?.title ?? entry.id, family: 'technology' })),
    ...areas.map((area) => { const keys = setup.technologies.filter((entry) => entry.area === area).map((entry) => `technology:${entry.id}`); return whole({ id: `area:${area}`, title: areaTitles[area] ?? area, family: 'area', often: scans.filter((one) => keys.some((key) => one.found[key])).length / futures, each: keys.reduce((sum, key) => sum + scans.filter((one) => one.found[key]).length, 0) / futures }) }),
    ...fighting.map((iso3) => whole({ id: `peace in:${iso3}`, title: `New fighting in ${words.names[iso3] ?? iso3}`, family: 'country', often: scans.filter((one) => (one.heft[iso3] ?? 0) > 0).length / futures })),
    ...divides.flatMap((divide) => lineOf({ id: `divide:${divide}`, title: words.divides[divide]?.title ?? divide, family: 'divide' })),
    ...paths.map(([path, chance]) => whole({ id: `path:${path}`, title: 'The path of AI', held: { stall: 'It stalls', steady: 'Slow', fast: 'Fast', explosive: 'Explosive' }[path] ?? path, family: 'path', often: chance, chance: chance })),
    ...readings.map((voice, k) => whole({ id: `reading:${k + 1}`, title: 'Who is right about AI and the bomb', held: voice.panel ?? `Reading ${readings.slice(0, k + 1).filter((other) => other.panel === undefined).length}`, family: 'path', often: 1 / readings.length, chance: 1 / readings.length })),
    ...(refits > 0 ? (['low', 'high'] as const).map((end) => whole({ id: `slow:refit:${end}`, title: 'Which past sets the rates', held: end === 'low' ? 'A harsh refit' : 'A mild refit', family: 'slow', often: 0.1, chance: 0.1 })) : []),
    ...slow.flatMap((entry) => (['low', 'high'] as const).map((end) => whole({ id: `slow:${entry.id}:${end}`, title: entry.title, held: entry[end], family: entry.places ? 'growth' : 'slow', often: 0.1, chance: 0.1 })).map((line) => (entry.places ? line : { ...line, levels: levelsOf(byId.get(line.id) ?? []), byHand: entry.byHand }))),
  ]
  const spreadOf = (values: number[]): { low: number; middle: number; high: number; deviation: number } => {
    const sorted = values.map((value) => 100 * value).sort((a, b) => a - b), mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length
    return { low: round(quantile(sorted, 0.1)), middle: round(quantile(sorted, 0.5)), high: round(quantile(sorted, 0.9)), deviation: round(Math.sqrt(sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, sorted.length - 1))) }
  }
  const spread: Hinges['spread'] = [
    { id: 'as it came', title: 'As they came', replays: first.length, ...spreadOf(first.map((one) => one.outcome.living)) },
    ...spreads.map((entry) => { const list = byId.get(`spread:${entry.id}`) ?? []; return { id: entry.id, title: entry.title, replays: list.length, ...spreadOf(list.map((one) => one.outcome.living)) } }),
  ]
  const single = lines.filter((line) => ['event', 'good', 'technology'].includes(line.family) && line.id !== 'long war')
  const happeningOf = (event: Found): Happening => ({ n: 0, key: event.keys[0], because: [], ...event })
  // The strongest single moments of all replays, one for each kind, for the two globes. Each is taken out by one key, which the book page can be asked for too.
  // Where both histories stop early their ends cannot be told apart, and one story is told once: a war and the bomb used in it are one.
  const strength = (one: Done): number => Math.abs(one.difference.pull)
  const ranked = single.map((line) => ({ line: line, list: (byId.get(line.id) ?? []).filter((one) => canCut({ event: happeningOf(bySeed.get(one.seed)!.found[line.id]) }) && (one.outcome.living > 0 || bySeed.get(one.seed)!.outcome.living > 0)).sort((a, b) => strength(b) - strength(a)) }))
    .filter(({ list }) => list.length > 0).sort((a, b) => strength(b.list[0]) - strength(a.list[0]))
  const told = new Set<string>()
  const moments: Moment[] = ranked.flatMap(({ line, list }) => {
    const story = (one: Done): string => `${one.seed} ${bySeed.get(one.seed)!.found[line.id].year}`
    const best = list.find((one) => !told.has(story(one)))
    if (best === undefined) return []
    told.add(story(best))
    const event = bySeed.get(best.seed)!.found[line.id]
    return [{
      seed: best.seed, removed: event.keys, kind: line.id, year: event.year, places: event.places,
      label: labelOf({ event: happeningOf(event), words: words }),
      living: round(100 * best.difference.living), dead: round(best.difference.dead / 1e6), income: round(100 * best.difference.income), people: round(best.difference.people / 1e6), regraded: best.difference.regraded, pull: round(best.difference.pull),
    }]
  }).sort((a, b) => Math.abs(b.pull) - Math.abs(a.pull))
  const file: Hinges = {
    futures: futures, replays: replays, runs: futures + done.length + tasks.length + 3 * fars.length, countryFiles: Object.keys(setup.casts).length,
    // The first future's end, to tell whether the engine or its data has moved since.
    check: { seed: scans[0].seed, living: scans[0].outcome.living, people: scans[0].outcome.people },
    far: { futures: fars.length, kept: fars.reduce((sum, one) => sum + one.kept, 0), own: fars.reduce((sum, one) => sum + one.own, 0), moved: fars.filter((one) => one.own > 0).length },
    large: large, longWar: longWar, events: round(single.reduce((sum, line) => sum + line.each, 0)), still: round(single.reduce((sum, line) => sum + line.each * (line.change?.still ?? 1), 0) / single.reduce((sum, line) => sum + line.each, 0)), lines: lines, spread: spread, strongest: moments.filter((moment) => Math.abs(moment.pull) >= 0.1).slice(0, 24),
  }
  writeFileSync(`${folder ?? 'src/data/century'}/hinges.json`, `${JSON.stringify(file)}\n`)
  writeFileSync(`${folder ?? 'research/century'}/hinges.md`, report({ hinges: file, names: words.names }))
  if (folder === undefined) stamped({ results: ['hinges.json'] })
  console.log(`${file.runs} runs in ${Math.round((Date.now() - began) / 1000)} s`)
}
