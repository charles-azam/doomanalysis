import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { drawsOf } from '../../src/model/century/draws.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { betweenAreas, calmBand, deepFalls, fiveGreats, middleYears, type Checks, type Kind, type Line, type Middle, type Nation, type Range, type Road, type Voice } from '../../src/model/century/middle-file.ts'
import type { Century, Happening, Setup } from '../../src/model/century/setup.ts'
import { typedNumber } from './typed.ts'

/**
 * What the method page and the guide say of all the futures: the middle and the 80% range of the world beside published projections, and how often each kind of event comes.
 * scripts/century/ensemble.ts writes src/data/century/middle.json from the very runs that make futures.json and spread.json. Alone, this script tries a few futures and writes only where it is told to:
 * nice node --experimental-strip-types scripts/century/middle.ts [futures, 300] [file]
 */
const from = 2025, to = 2100, never = to + 1
const lineNames = ['people', 'income', 'life', 'births', 'child', 'warming', 'carbon', 'energy', 'oil', 'clean', 'conflict', 'wars'] as const satisfies readonly Line[]
const roadNames = ['stall', 'steady', 'fast', 'explosive'] as const
const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
/** The largest emitters, as the International Energy Agency groups them. No countries: the world. */
type Emitters = { years: number[]; places: { name: string; countries: string[] }[] }

/** What the runs of one worker leave behind. A column holds one number for each future, or none where the future has stopped by then; the tally adds up over futures. */
export type Gathered = { count: number; columns: Map<string, Float64Array<ArrayBuffer>>; tally: Map<string, number> }

const sum = (values: readonly number[]): number => values.reduce((all, value) => all + value, 0)
const spreadOf = (values: readonly number[]): number => { const mean = sum(values) / values.length; return Math.sqrt(sum(values.map((value) => (value - mean) ** 2)) / (values.length - 1)) }
/** The rows of the method page. An event belongs to one of them or to none. */
const kindOf = ({ event }: { event: Happening }): Kind | null => {
  if (event.detail === 'known') return null
  const taiwan = event.places.includes('CHN') && event.places.includes('TWN')
  switch (event.type) {
    case 'conflict-start': case 'war-start': return 'starts'
    case 'conflict-rise': return 'grows'
    case 'conflict-end': return 'ends'
    case 'coup': case 'coup-failed': return 'coups'
    case 'democracy-falls': case 'democracy-rises': case 'uprising': return 'regimes'
    case 'interstate-war': case 'clash': return event.detail === 'ally' ? 'allies' : event.detail === 'alarm' ? null : taiwan ? 'taiwan' : 'states'
    case 'slump': return 'slumps'
    case 'famine': return 'famines'
    case 'shortage': return event.detail === 'harvest' ? 'harvests' : 'shortages'
    case 'hazard': return 'hazards'
    case 'pandemic': return event.about === 'engineered' ? 'made' : 'pandemics'
    case 'scheduled': return 'dates'
    case 'technology': return 'technologies'
    case 'thread': return 'stories'
    case 'power-changes': return 'votes'
    case 'move': return 'moves'
    case 'nuclear-use': return 'nuclear'
    case 'takeover': return 'takeover'
    case 'ai': case 'ruin': return event.about === 'escape' ? 'escape' : null
    default: return null
  }
}
/** What ends the record of a future: of the events of its last year, the one that kills most. */
const stopOf = ({ run }: { run: Century }): Kind | null => {
  const last = run.events.flatMap((event) => { const kind = kindOf({ event: event }); return event.year === run.stopped && (kind === 'escape' || kind === 'made' || kind === 'nuclear' || kind === 'pandemics' || kind === 'hazards') ? [{ kind: kind, dead: event.size ?? 0 }] : [] })
  return last.length === 0 ? null : last.reduce((most, entry) => (entry.dead > most.dead ? entry : most)).kind
}

/** Groups of countries and the largest countries, for the comparison with the United Nations in 2100. */
type Group = { name: string; at: number[]; whole?: boolean }
/** Millions. The start files hold thousands by age. */
const peopleNow = ({ setup }: { setup: Setup }): number[] => setup.start.countries.map((country) => sum(country.ages) / 1000)
function groupsOf({ setup }: { setup: Setup }): { groups: Group[]; largest: Group[]; emitters: Group[] } {
  const { countries } = setup.start, every = countries.map((_, at) => at), people = peopleNow({ setup: setup })
  const bands = [['Over $40,000 a person', 40000, Infinity], ['$20,000 to $40,000', 20000, 40000], ['$8,000 to $20,000', 8000, 20000], ['Under $8,000', 0, 8000]] as const
  return {
    groups: [{ name: 'World', at: every }, ...bands.map(([name, low, high]) => ({ name: name, at: every.filter((at) => countries[at].gdp > low && countries[at].gdp <= high) }))],
    largest: [...every].sort((a, b) => people[b] - people[a]).slice(0, 20).map((at) => ({ name: countries[at].name, at: [at] })),
    emitters: read<Emitters>('emitters').places.map((place) => ({ name: place.name, whole: place.countries.length === 0, at: place.countries.length === 0 ? every : every.filter((at) => place.countries.includes(countries[at].iso3)) })),
  }
}

/** Energy in 2100 against 2025 in the published scenarios. */
const scenarios = (): number[] => read<{ line: string; year: number; value: number }[]>('projections').filter((entry) => entry.line === 'energy' && entry.year === to).map((entry) => entry.value)
/** Billion tonnes of carbon dioxide from ships and aircraft between countries in 2025. */
const shipsNow = typedNumber({ id: 'ships', at: 3 })
/** The panel of forecasters that a future follows, or none where it follows a reading. */
const panelOf = ({ setup, seed }: { setup: Setup; seed: number }): string => { const all = setup.readings ?? []; return all[Math.floor(drawsOf({ seed: seed }).uniform('reading', 0, 0) * all.length)]?.panel ?? 'The readings' }
/** The published source of growth that a future takes, by its place among those of tuned.json. */
const outlookOf = ({ setup, seed }: { setup: Setup; seed: number }): number => { const all = setup.tuned.outlooks ?? []; return all.indexOf(drawsOf({ seed: seed }).pick('growth source', 0, 0, all, ({ weight }) => weight)!) }
/** 1 for a future that follows a panel of forecasters, 0 for one that follows a reading. */
const voiceOf = ({ setup, seed }: { setup: Setup; seed: number }): number => { const all = setup.readings ?? []; return Number(all[Math.floor(drawsOf({ seed: seed }).uniform('reading', 0, 0) * all.length)]?.panel !== undefined) }
/** Takes from each run what `middleOf` needs and keeps nothing else of it. */
export function gatherer({ setup, count }: { setup: Setup; count: number }): { add: (entry: { run: Century; k: number }) => void; gathered: Gathered } {
  const columns = new Map<string, Float64Array<ArrayBuffer>>(), tally = new Map<string, number>()
  const { countries } = setup.start, n = countries.length, { groups, largest, emitters } = groupsOf({ setup: setup }), emitterYears = read<Emitters>('emitters').years
  const beside = new Set([...setup.pairs.land, ...setup.pairs.claims.filter(([, , until]) => until === null).map(([pair]) => pair)]), pairOf = (places: string[]): string => [...places].sort().join('-')
  const quarrels = new Set(Object.values(setup.casts).flatMap((cast) => cast.rivals.filter((rival) => rival.rung >= 1).map((rival) => pairOf([cast.iso3, rival.iso3])))), fought = setup.pairs.past[String(from)]
  const allied = new Set(setup.pairs.met?.nato ?? []), groupsOfPair = (places: readonly string[]): string[] => [...(places.every((iso3) => (fiveGreats as readonly string[]).includes(iso3)) ? ['greats'] : []), ...(places.includes('RUS') && places.some((iso3) => allied.has(iso3)) ? ['nato'] : [])]
  const named = new Set(Object.values(setup.casts).flatMap((cast) => cast.rivals.map((rival) => pairOf([cast.iso3, rival.iso3]))))
  const arms = new Map(Object.values(setup.casts).flatMap((cast) => cast.divides.map((divide): [string, number] => [`${cast.iso3}|${divide.id}`, divide.arms])))
  const states = countries.findIndex((country) => country.iso3 === 'USA'), highest = Math.max(...scenarios()), lowest = Math.min(...scenarios())
  /** The engine tells one in `told` of the votes that change nothing. */
  const told = typedNumber({ id: 'putOff', at: 1 }), areaNames = countries.map((country) => setup.rates.areas[country.region])
  /** Countries where births have far to fall, by how far. */
  const falling = countries.flatMap((country, at) => (country.fertility > 2.5 ? [{ at: at, band: country.fertility > 4 ? 'many' : 'some' }] : []))
  const count1 = (name: string, by = 1): void => { if (by !== 0) tally.set(name, (tally.get(name) ?? 0) + by) }

  const add = ({ run, k }: { run: Century; k: number }): void => {
    const lives = run.stopped ?? never, whole = run.stopped === null
    if (!whole) count1(`stopped by ${stopOf({ run: run })}`)
    const put = (name: string, value: number): void => {
      let column = columns.get(name)
      if (!column) { column = new Float64Array(count).fill(NaN); columns.set(name, column) }
      column[k] = value
    }
    const row = (year: number): number => (year - from) * n
    /** An average over people, of the whole world or of some countries. */
    const mean = ({ name, year, at: group = groups[0].at }: { name: 'life' | 'fertility' | 'child'; year: number; at?: number[] }): number => {
      let total = 0, all = 0
      for (const at of group) { const people = run.series.pop[row(year) + at]; total += people * run.series[name][row(year) + at]; all += people }
      return total / all
    }
    const added = ({ year, at: group, value }: { year: number; at: number[]; value: (at: number) => number }): number => group.reduce((all, at) => all + value(row(year) + at), 0)
    const levels = (year: number): Uint8Array => run.series.civil.subarray(row(year), row(year) + n)
    const income = run.world.map((now) => now.gdp / now.pop)

    put('road', roadNames.findIndex((road) => road === run.path))
    for (const year of middleYears) {
      if (year >= lives) continue
      const now = run.world[year - from], civil = levels(year)
      const values: Record<Line, number> = {
        people: now.pop / 1e9, income: income[year - from], life: mean({ name: 'life', year: year }), births: mean({ name: 'fertility', year: year }), child: mean({ name: 'child', year: year }),
        warming: now.warming, carbon: now.co2 + now.ships, energy: now.energy, oil: now.oil, clean: 100 * now.cleanEnergy, conflict: (100 * civil.filter((level) => level > 0).length) / n, wars: civil.filter((level) => level === 2).length,
      }
      for (const line of lineNames) put(`${line} ${year}`, values[line])
    }
    for (let year = from; year < lives; year++) put(`conflicts ${year}`, levels(year).filter((level) => level > 0).length)
    for (const year of emitterYears) if (year < lives) for (const place of emitters) put(`${place.name} emits ${year}`, added({ year: year, at: place.at, value: (at) => run.series.co2[at] * run.series.pop[at] }) / 1e6 + (place.whole ? 1000 * run.world[year - from].ships : 0))
    if (whole) {
      for (const { name, at } of [...groups, ...largest]) {
        put(`${name} people`, added({ year: to, at: at, value: (at) => run.series.pop[at] }) / 1e6)
        put(`${name} births`, mean({ name: 'fertility', year: to, at: at }))
        put(`${name} life`, mean({ name: 'life', year: to, at: at }))
      }
      for (const { name, at } of largest) put(`${name} income`, run.series.gdp[row(to) + at[0]])
      put('least carbon', Math.min(...run.world.map((now) => now.co2 + now.ships)))
      put('least net', Math.min(...run.world.map((now) => now.net)))
      count1('energy above', Number(run.world[to - from].energy > highest))
      count1('energy below', Number(run.world[to - from].energy < lowest))
      put('asked', run.world[to - from].asked)
      put('growth', (100 * Math.log(income[to - from] / income[0])) / (to - from))
      put('richest', Math.max(...run.series.gdp.subarray(row(to), row(to) + n)))
      // Over the 65 years that the record can be held against.
      const change = countries.map((_, at) => Math.log(run.series.gdp[row(2090) + at] / run.series.gdp[at])), child = run.series.child.subarray(row(to), row(to) + n)
      put('apart', spreadOf(change))
      // The record knows no unusual AI, so its falls are held against the futures without any.
      const usual = run.path === 'stall' || run.path === 'steady'
      count1('to the end')
      if (usual) { count1('usual'); for (const left of deepFalls) count1(`left under ${left}`, change.filter((value) => value < Math.log(left)).length) }
      count1('ruined', Number(countries.some((_, at) => run.series.gdp[at] > 8000 && run.series.gdp[row(to) + at] < 1000)))
      put('areas', 100 * betweenAreas({ values: change.map((value) => value / 65), areas: areaNames }))
      put('under one', child.filter((value) => value < 1).length)
      put('under half', child.filter((value) => value < 0.5).length)
      for (const { at, band } of falling) put(`${band} ${at}`, Math.log(run.series.fertility[row(2050) + at] / run.series.fertility[at]))
      if (run.path !== 'explosive') put('jump', 100 * spreadOf(Array.from({ length: 25 }, (_, k) => Math.log(income[k + 2] / income[k + 1]))))
    }

    put('outlook', outlookOf({ setup: setup, seed: run.seed }))
    put('voice', voiceOf({ setup: setup, seed: run.seed }))
    count1(`heard ${panelOf({ setup: setup, seed: run.seed })}`)
    if (run.events.some((event) => event.type === 'nuclear-use' && event.detail === 'general')) count1(`general ${panelOf({ setup: setup, seed: run.seed })}`)
    const desk = run.events.find((event) => event.key === 'ai:remote-work')?.year ?? never
    put('desk', desk)
    if (lives > 2050 && states >= 0) {
      const output = (year: number): number => run.series.gdp[row(year) + states] * run.series.pop[row(year) + states], yearly = (last: number, first: number): number => 100 * (Math.pow(last / first, 1 / 5) - 1)
      put('states 2045', yearly(output(2049), output(2044)))
      put('world 2045', yearly(run.world[2049 - from].gdp, run.world[2044 - from].gdp))
    }

    // How soon peace breaks, by how long it has lasted, and who sees a new conflict by 2050.
    const soon = new Set<string>()
    countries.forEach((country, at) => {
      let calm = country.past === 0 ? null : country.civil > 0 ? 0 : Math.round(-5 * Math.log(country.quiet))
      for (let year = from + 1; year <= 2051 && year + 1 < lives; year++) {
        const now = run.series.civil[row(year) + at] > 0
        if (now && calm === null && year > 2026) count1('first conflicts')
        if (now && calm !== 0 && year > 2026 && year <= 2050 && !soon.has(country.iso3)) { soon.add(country.iso3); count1(`soon ${country.iso3}`) }
        calm = now ? 0 : calm === null ? null : calm + 1
        if (now || year < 2027 || year >= 2050) continue
        if (calm === 1 && year + 3 < lives) { count1('mended'); count1('undone', Number([1, 2, 3].some((k) => run.series.civil[row(year + k) + at] > 0))) }
        count1(`calm ${calmBand(calm)}`); count1(`broke ${calmBand(calm)}`, Number(run.series.civil[row(year + 1) + at] > 0))
      }
    })

    // How often things come, counted over every future, and what the guide holds against the record.
    count1('events', run.events.length)
    const seen = new Set<Kind>(), once = new Set<string>(), greats = new Set<string>(fiveGreats)
    let killed = 0, great = 0, rounds = 0
    for (const event of run.events) {
      const { type, year } = event, kind = kindOf({ event: event })
      if (kind !== null) {
        count1(`often ${kind}`)
        if (!seen.has(kind)) { seen.add(kind); if (kind === 'escape' || kind === 'takeover' || kind === 'made' || kind === 'nuclear' || kind === 'taiwan') put(`saw ${kind}`, 1); count1(`by 2100 ${kind}`); count1(`by 2050 ${kind}`, Number(year <= 2050)) }
      }
      if (event.detail === 'known') continue
      // Two states fight when their armies do, at an ally's side too. An alarm that ends in a nuclear weapon is counted with the uses.
      if ((type === 'clash' || type === 'interstate-war' || type === 'interstate-rise') && event.detail !== 'alarm') for (const who of [pairOf(event.places), ...groupsOfPair(event.places)]) {
        if (type !== 'interstate-rise') { once.add(`fight ${who}`); if (year <= 2050) once.add(`early ${who}`) }
        if (type !== 'clash') { once.add(`war ${who}`); if (year <= 2050) once.add(`first war ${who}`) }
      }
      if (type === 'interstate-end') { count1(`outcome ${event.detail}`); if (event.detail === 'taken') { once.add('taken late'); if (year <= 2050) once.add('taken early') } }
      if ((type === 'clash' || type === 'interstate-war') && event.detail !== 'ally' && event.detail !== 'alarm' && year <= 2051) {
        const pair = pairOf(event.places)
        count1('fights')
        count1('distant', Number(!beside.has(pair)))
        count1('named', Number(named.has(pair)))
        count1('american', Number(event.places.includes('USA')))
      }
      if ((type === 'interstate-war' || type === 'interstate-rise') && event.detail !== 'ally' && event.detail !== 'alarm' && year <= 2051) count1('wars')
      if ((type === 'interstate-war' || type === 'interstate-rise') && event.detail !== 'ally' && year >= 2027 && setup.pairs.land.includes(pairOf(event.places)) && !quarrels.has(pairOf(event.places)) && !((fought[pairOf(event.places)] ?? 0) > 0)) count1('strangers')
      if ((type === 'clash' || type === 'interstate-war') && event.detail !== 'ally' && event.detail !== 'alarm') {
        const pair = pairOf(event.places)
        rounds += Number(pair === 'IND-PAK')
        if (!beside.has(pair) && greats.has(event.places[0]) !== greats.has(event.places[1])) {
          count1('afar')
          count1('afar bare', Number(event.reason === undefined))
        }
        if (event.reason) count1(`reason ${event.reason.kind}`)
      }
      if (type === 'interstate-end') {
        killed = Math.max(killed, event.size ?? 0)
        if (event.places.every((iso3) => greats.has(iso3))) put(`great ${great++}`, event.size ?? 0)
      }
      if (type === 'nuclear-use') once.add(`used ${pairOf(event.places)}`)
      if (type === 'conflict-end' && event.detail === 'rebel victory') { once.add(`rebels ${event.places[0]}`); if (event.about) { once.add(`capital ${event.places[0]} ${event.about}`); if (year <= 2050) once.add(`soon ${event.places[0]} ${event.about}`) } }
      if (type === 'power-changes' || type === 'election') {
        const score = run.series.libdem[row(year) + run.ids.indexOf(event.places[0])], band = ballots.find((entry) => score >= entry.from)!.name
        count1(`held ${band}`, type === 'election' ? 1 / told : 1)
        count1(`changed ${band}`, Number(type === 'power-changes'))
      }
      if (type === 'coup' || type === 'coup-failed') { count1('first coups', Number(year >= 2027 && year <= 2036)); count1('last coups', Number(year >= 2091)) }
      if (type === 'nuclear-use') { count1(year <= 2050 ? 'nuclear before' : 'nuclear after'); count1('nuclear alarm', Number(run.events[event.because[0]]?.detail === 'alarm')) }
      if (type === 'conflict-start' || type === 'war-start') {
        const armed = arms.get(`${event.places[0]}|${event.about}`) ?? 0
        count1(armed === 1 ? 'armed' : armed > 0.1 ? 'some arms' : 'no arms')
      }
      if (type === 'conflict-end') {
        const how = event.detail ?? ''
        count1(`ended ${how}`)
        if (year > lives - 11) continue
        count1(`followed ${how}`)
        count1(`back ${how}`, Number(run.events.some((later) => (later.type === 'conflict-start' || later.type === 'war-start') && later.places[0] === event.places[0] && later.year > year && later.year <= year + 10)))
      }
    }
    count1('great wars', Number(killed >= 1e7)); count1('ten rounds', Number(rounds >= 10))
    for (const name of once) count1(name)
    let floor = 0
    for (let k = 1; k < run.world.length && run.world[k].year < lives; k++) {
      const now = run.world[k]
      floor += Number(now.slowed)
      count1('falls', Number(mean({ name: 'life', year: now.year }) < mean({ name: 'life', year: now.year - 1 }) - 0.5))
      count1('years')
    }
    count1('floor years', floor); count1('floor futures', Number(floor > 0))
  }
  return { add: add, gathered: { count: count, columns: columns, tally: tally } }
}

/** Votes by the democracy score of the year. */
const ballots = [{ name: 'free', from: 0.65 }, { name: 'mixed', from: 0.45 }, { name: 'tight', from: 0.25 }, { name: 'closed', from: 0 }] as const
/** Nothing lies in an empty list: a test of a few futures may hold no path of some kind. */
const place = (sorted: readonly number[], share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? NaN
const inOrder = (values: readonly number[]): number[] => values.filter((value) => !Number.isNaN(value)).sort((a, b) => a - b)
const range = (values: readonly number[]): Range => { const sorted = inOrder(values), at = (share: number): number => Number(place(sorted, share).toPrecision(4)); return [at(0.1), at(0.5), at(0.9)] }
/** Ten, fifty, ninety and ninety-nine in a hundred lie below. */
const ladder = (values: readonly number[]): number[] => { const sorted = inOrder(values); return [0.1, 0.5, 0.9, 0.99].map((part) => Number(place(sorted, part).toFixed(2))) }
const short = (value: number): number => Number(value.toPrecision(3))

/** Puts the parts of all workers together. */
export function middleOf({ setup, parts }: { setup: Setup; parts: readonly Gathered[] }): Middle {
  const { countries } = setup.start, ids = countries.map((country) => country.iso3), { groups, largest, emitters } = groupsOf({ setup: setup }), people = peopleNow({ setup: setup }), futures = sum(parts.map((part) => part.count))
  const names = new Set(parts.flatMap((part) => [...part.columns.keys()]))
  const column = (name: string): number[] => parts.flatMap((part) => Array.from(part.columns.get(name) ?? new Float64Array(part.count).fill(NaN)))
  const total = (name: string): number => sum(parts.map((part) => part.tally.get(name) ?? 0))
  const share = (count: number, of = futures): number => Number((count / Math.max(1, of)).toFixed(4))
  const tallied = (start: string): string[] => [...new Set(parts.flatMap((part) => [...part.tally.keys()]))].filter((key) => key.startsWith(start)).map((key) => key.slice(start.length)).sort()

  const paths = column('road')
  const medium = read<Record<string, [number, number, number]>>('united-nations')
  const nation = ({ name, at }: Group): Nation => {
    const all = (value: (at: number) => number): number => sum(at.map(value)), un = all((at) => medium[ids[at]][0]), mean = (which: 1 | 2): number => Number((all((at) => medium[ids[at]][0] * medium[ids[at]][which]) / un).toPrecision(4))
    const earned = column(`${name} income`)
    return { name: name, countries: at.length, now: Number(all((at) => people[at]).toPrecision(4)), ...(at.length === 1 ? { income: { today: countries[at[0]].gdp, engine: range(earned), usual: range(earned.filter((_, k) => paths[k] < 2))[1] } } : {}), engine: { people: range(column(`${name} people`)), births: range(column(`${name} births`)), life: range(column(`${name} life`)) }, un: { people: Number(un.toPrecision(4)), births: mean(1), life: mean(2) } }
  }
  const income = column(`income ${to}`), growth = column('growth'), richest = column('richest')
  const outlooks = column('outlook'), tame = ['stall', 'steady', 'fast'] as const
  const road = (on: readonly (typeof roadNames)[number][], outlook = -1): Road => {
    const mine = paths.flatMap((path, k) => (on.includes(roadNames[path]) && (outlook < 0 || outlooks[k] === outlook) ? [k] : [])), there = mine.filter((k) => !Number.isNaN(income[k])), of = (values: readonly number[]): number[] => there.map((k) => values[k])
    return { futures: mine.length, reached: there.length, income: range(of(income)), halfway: range(of(column('income 2050'))), richest: range(of(richest)), growth: range(of(growth)), poorer: share(of(growth).filter((value) => value < 0).length, there.length) }
  }
  const all = road(roadNames), warming = column(`warming ${to}`)
  const begun = total('armed') + total('some arms') + total('no arms'), endings = tallied('ended '), ended = sum(endings.map((how) => total(`ended ${how}`)))
  const pooled = (band: string): number[] => [...names].filter((name) => new RegExp(`^${band} \\d+$`).test(name)).flatMap(column)
  const tolls = inOrder(pooled('great')), nameOf = (iso3: string): string => countries[ids.indexOf(iso3)].name
  /** The likeliest first, in the order of the letters where two are as likely. */
  const likeliest = (start: string, most: number): { key: string; share: number }[] => tallied(start).map((key) => ({ key: key, share: share(total(`${start}${key}`)) })).sort((a, b) => b.share - a.share).slice(0, most)
  const fightsOf = (who: string): { by2050: number; by2100: number; war: number; soon: number } => ({ by2050: share(total(`early ${who}`)), by2100: share(total(`fight ${who}`)), war: share(total(`war ${who}`)), soon: share(total(`first war ${who}`)) })
  const desk = column('desk'), voice = column('voice'), soon = (values: readonly number[]): Record<string, number> => Object.fromEntries([2035, 2040, 2050, 2100].map((year) => [year, share(values.filter((value) => value <= year).length, values.length)]))
  const within = (keep: (k: number) => boolean) => (values: readonly number[]): number[] => values.filter((_, k) => keep(k))
  const window = (names: readonly (typeof roadNames)[number][]): { futures: number; states: Range; world: Range } => { const mine = within((k) => names.includes(roadNames[paths[k]])); return { futures: mine(paths).length, states: range(mine(column('states 2045'))), world: range(mine(column('world 2045'))) } }
  const heard = (which: 0 | 1): Voice => {
    const mine = within((k) => voice[k] === which), ever = (kind: string): number => share(mine(column(`saw ${kind}`)).filter((value) => value === 1).length, mine(voice).length)
    return { futures: mine(voice).length, growth: range(mine(growth)), income: range(mine(income)), energy: range(mine(column(`energy ${to}`))), warming: range(mine(column(`warming ${to}`))), desk: soon(mine(desk)), ever: { escape: ever('escape'), takeover: ever('takeover'), made: ever('made'), nuclear: ever('nuclear'), taiwan: ever('taiwan') } }
  }
  const checks: Checks = {
    states: { fights: short(total('fights') / futures), distant: short(total('distant') / futures), named: short(total('named') / futures), wars: short(total('wars') / futures), american: short(total('american') / futures) },
    greatWars: share(total('great wars')),
    coups: { first: short(total('first coups') / futures / 10), last: short(total('last coups') / futures / 10) },
    ends: Object.fromEntries(endings.map((how) => [how, { share: short(total(`ended ${how}`) / ended), back: short(total(`back ${how}`) / Math.max(1, total(`followed ${how}`))) }])),
    arms: { armed: short(total('armed') / begun), some: short(total('some arms') / begun), none: short(total('no arms') / begun) },
    jumps: ladder(column('jump'))[1],
    few: { one: range(column('under one')), half: range(column('under half')) },
    births: { many: ladder(pooled('many')), some: ladder(pooled('some')) },
    apart: ladder(column('apart'))[1],
    areas: ladder(column('areas'))[1],
    deep: { left: deepFalls.map((left) => short(total(`left under ${left}`) / Math.max(1, total('usual')) / ids.length)), ruined: share(total('ruined'), total('to the end')) },
    floor: { futures: share(total('floor futures')), years: short(total('floor years') / total('years')) },
    peace: { broken: Array.from({ length: 7 }, (_, band) => short(total(`broke ${band}`) / Math.max(1, total(`calm ${band}`)))), first: short(total('first conflicts') / futures), three: short(total('undone') / Math.max(1, total('mended'))) },
    soon: Object.fromEntries(countries.map(({ iso3 }) => [iso3, share(total(`soon ${iso3}`))])),
    afar: { fights: short(total('afar') / futures), bare: short(total('afar bare') / Math.max(1, total('afar'))), strangers: short(total('strangers') / futures), reasons: Object.fromEntries((['again', 'quarrel', 'civil war', 'uprising', 'coup', 'its own war', 'border'] as const).map((kind) => [kind, short(total(`reason ${kind}`) / futures)])) },
    ten: share(total('ten rounds')),
    falls: short(total('falls') / total('years')),
    votes: Object.fromEntries(ballots.map(({ name }) => [name, short(total(`changed ${name}`) / total(`held ${name}`))])) as Checks['votes'],
    nuclear: { before: short(total('nuclear before') / futures / 24), after: short(total('nuclear after') / futures / 50), alarm: short(total('nuclear alarm') / Math.max(1, total('nuclear before') + total('nuclear after'))) },
    greats: { wars: tolls.length, toll: short(place(tolls, 0.5)), large: share(tolls.filter((toll) => toll > 150000).length, tolls.length) },
    nuclearBy: likeliest('used ', 24).map(({ key, share }) => { const [a, b] = key.split('-'); return { places: [a, b], names: [nameOf(a), nameOf(b)], share: share } }),
    generals: tallied('heard ').map((voice) => ({ voice: voice, share: share(total(`general ${voice}`), total(`heard ${voice}`)) })),
    outcomes: Object.fromEntries(tallied('outcome ').map((how) => [how, short(total(`outcome ${how}`) / sum(tallied('outcome ').map((each) => total(`outcome ${each}`))))])),
    taken: { by2050: share(total('taken early')), by2100: share(total('taken late')) },
    // The likeliest by 2050, and those that only come to stand among the likeliest by 2100.
    pairs: [...new Set([...likeliest('early ', 24), ...likeliest('fight ', 14)].map(({ key }) => key).filter((key) => key.includes('-')))].map((key) => { const [a, b] = key.split('-'); return { places: [a, b] as [string, string], names: [nameOf(a), nameOf(b)] as [string, string], ...fightsOf(key) } }).sort((a, b) => b.by2050 - a.by2050),
    groups: { greats: fightsOf('greats'), nato: fightsOf('nato') },
    rebels: likeliest('rebels ', 10).map(({ key, share }) => ({ place: key, name: nameOf(key), share: share })),
    capitals: likeliest('capital ', Infinity).filter(({ share }) => share > 0.05).map(({ key, share: by2100 }) => { const [place, divide] = key.split(' '); return { place: place, name: nameOf(place), divide: divide, by2050: share(total(`soon ${key}`)), by2100: by2100 } }),
  }
  const kinds = tallied('often ') as Kind[]
  return {
    futures: futures, countries: ids.length, events: Math.round(total('events') / futures),
    running: middleYears.map((year) => column(`people ${year}`).filter((value) => !Number.isNaN(value)).length),
    nations: { groups: groups.map(nation), largest: largest.map(nation) },
    lines: Object.fromEntries(lineNames.map((line) => [line, middleYears.map((year) => range(column(`${line} ${year}`)))])) as Record<Line, Range[]>,
    growth: all.growth!,
    often: Object.fromEntries(kinds.map((kind) => [kind, short(total(`often ${kind}`) / futures)])),
    ever: Object.fromEntries(kinds.map((kind) => [kind, { by2050: share(total(`by 2050 ${kind}`)), by2100: share(total(`by 2100 ${kind}`)) }])),
    roads: Object.fromEntries(roadNames.filter((name) => paths.some((path, k) => roadNames[path] === name && !Number.isNaN(income[k]))).map((name) => [name, road([name])])),
    plain: road(['stall', 'steady']), all: all, tame: road(tame), outlooks: (setup.tuned.outlooks ?? []).map(({ id }, k) => ({ id: id, ...road(tame, k) })),
    rich: { million: share(richest.filter((value) => value > 1e6).length, all.reached), most: Math.round(place(inOrder(income), 0.99)) },
    richest: all.richest,
    emitters: emitters.map(({ name, at, whole }) => ({ name: name, now: Math.round(sum(at.map((at) => people[at] * (countries[at].co2 ?? 1))) + (whole ? 1000 * shipsNow : 0)), years: read<Emitters>('emitters').years.map((year) => range(column(`${name} emits ${year}`))) })),
    goals: { zero: share(column('least net').filter((value) => value <= 0).length, all.reached), carbon: share(column('least carbon').filter((value) => value < 1).length, all.reached), two: share(warming.filter((value) => value < 2).length, all.reached), half: share(warming.filter((value) => value < 1.5).length, all.reached) },
    stops: Object.fromEntries(tallied('stopped by ').map((kind) => [kind, total(`stopped by ${kind}`)])),
    conflicts: Array.from({ length: to - from + 1 }, (_, k) => range(column(`conflicts ${from + k}`))),
    energies: { counted: range(column('asked')), countedBelow: share(inOrder(column('asked')).filter((value) => value < Math.min(...scenarios())).length, all.reached), above: share(total('energy above'), all.reached), below: share(total('energy below'), all.reached) },
    desk: soon(desk), window: { ...Object.fromEntries(roadNames.map((name) => [name, window([name])])), usual: window(['stall', 'steady']), all: window(roadNames) },
    voices: { readings: heard(0), panels: heard(1) },
    checks: checks,
  }
}

/** The result in short, for the terminal. */
export function report({ middle }: { middle: Middle }): string {
  const said = Object.entries(middle.lines).map(([line, years]) => `${line.padEnd(9)} ${[2025, 2050, 2100].map((year) => { const [low, mid, high] = years[middleYears.indexOf(year)]; return `${year}: ${mid} (${low}–${high})` }).join('  ')}`)
  const { nations: _, lines: __, conflicts: ___, ...rest } = middle
  return [...said, JSON.stringify(rest)].join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const futures = Number(process.argv[2] ?? 300), file = process.argv[3]
  const setup = loadSetup({ from: from }), { add, gathered } = gatherer({ setup: setup, count: futures })
  for (let k = 0; k < futures; k++) add({ run: century({ setup: setup, seed: 1 + k, to: to }), k: k })
  const middle = middleOf({ setup: setup, parts: [gathered] })
  if (file !== undefined) writeFileSync(file, `${JSON.stringify(middle)}\n`)
  console.log(report({ middle: middle }))
}
