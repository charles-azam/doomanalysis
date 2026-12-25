import { drawsOf } from './draws.ts'
import { attackedIn, civilIn, fightsOf, indexOf, isWar, type Fight } from './life-record.ts'
import type { Century, Happening, Setup } from './setup.ts'

/**
 * When somebody dies. Each year of age carries two risks: the one that the life table of the run gives this age in this country that year, and the share of the country's people
 * whom wars, epidemics, famine and disasters killed in that year. The draw belongs to the birth, the country and the future: the same three always give the same death, and in the
 * same future without one of its events the same luck meets other risks. A great number of draws gives the life table of the run back (tests/century-fate.test.ts).
 */

/** What somebody can die of here. `illness` stands for all that kills people in ordinary years; the others are those of the record. `winter` is the hunger after a nuclear war, wherever it was fought. */
export type Cause = 'illness' | 'war' | 'epidemic' | 'famine' | 'winter' | 'bomb' | 'disaster' | 'machines'
/** A part of a country killed in one year, and by what. The event is missing for a war: a year of it has none. */
export type Blow = { cause: Exclude<Cause, 'illness'>; share: number; event: Happening | null; fight: Fight | null }
type Year = { /** The yearly risk of an ordinary death in each five years of age: under five the country's own, and from there on the row of the table by age that gives back its life expectancy. */ risks: number[]; blows: Blow[]; struck: number }

const kept = new WeakMap<Century, Map<string, Year[]>>()
/** The last year whose risks are known: those of the year in which the record stops are no longer somebody's life. */
export const lastKnown = ({ century }: { century: Century }): number => (century.stopped === null ? century.to : Math.max(century.from, century.stopped - 1))

/** The risks of each year in one country, from the first year of the record to its last whole one. */
function yearsOf({ century, setup, iso3 }: { century: Century; setup: Setup; iso3: string }): Year[] {
  const of = kept.get(century) ?? new Map<string, Year[]>(), known = of.get(iso3)
  kept.set(century, of)
  if (known) return known
  const { series, from, ids } = century, i = ids.indexOf(iso3), index = indexOf({ century: century }), fights = fightsOf({ century: century, setup: setup, iso3: iso3 })
  const sudden = new Map<number, Happening[]>()
  for (const event of century.events) if (['pandemic', 'nuclear-use', 'hazard', 'ai'].includes(event.type) && (event.size ?? 0) > 0) sudden.set(event.year, [...(sudden.get(event.year) ?? []), event])
  let calm = series.child[i], level = 0
  const made = Array.from({ length: lastKnown({ century: century }) - from + 1 }, (_, k): Year => {
    const year = from + k, at = k * ids.length + i, all = series.pop[at] + series.killed[at], share = all > 0 ? series.killed[at] / all : 0
    const blows = share > 0 ? blowsIn({ century: century, setup: setup, iso3: iso3, year: year, killed: series.killed[at], people: all, events: sudden.get(year) ?? [], starved: index.starved.get(`${iso3}:${year}`) ?? 0, fights: fights }) : []
    // The engine takes from the life expectancy of a year the dead of its blows: those of a war at home add 0.78 of their share to the average risk, all others 0.32, and the soldiers of a war between states are among the others (dipOf in engine.ts). Here they are put back.
    const added = blows.reduce((sum, blow) => sum + (blow.cause === 'war' && blow.fight?.foe == null ? 0.78 : 0.32) * blow.share, 0)
    // In a year of hunger the child deaths shown hold those of the hunger, which are counted among its blows.
    calm = blows.length === 0 ? series.child[at] : Math.min(calm, series.child[at])
    const found = risksAt({ setup: setup, expected: 1 / Math.max(1 / 100, 1 / series.life[at] - added), child: calm, near: level })
    level = found.level
    return { risks: found.risks, blows: blows, struck: share }
  })
  of.set(iso3, made)
  return made
}
/** Who died of what in one country in one year. The record gives the dead of the year and the size of each event; what no event explains is the war of that year. */
function blowsIn({ century, setup, iso3, year, killed, people, events, starved, fights }: { century: Century; setup: Setup; iso3: string; year: number; killed: number; people: number; events: Happening[]; starved: number; fights: Fight[] }): Blow[] {
  const { series, from, ids } = century, row = (when: number): number => (Math.max(from, when) - from) * ids.length
  const found: { cause: Blow['cause']; dead: number; event: Happening | null }[] = []
  let left = killed
  const count = ({ cause, dead, event }: { cause: Blow['cause']; dead: number; event: Happening | null }): void => { const some = Math.min(left, dead); if (some > 0) found.push({ cause: cause, dead: some, event: event }); left -= Math.max(0, some) }
  if (starved > 0) count({ cause: 'famine', dead: starved, event: famineIn({ century: century, iso3: iso3, year: year }) })
  for (const event of events) if (event.type === 'hazard' && event.places[0] === iso3) count({ cause: 'disaster', dead: event.size ?? 0, event: event })
  // An epidemic is shared out as in the engine: by people, and more where more children die.
  const plagues = events.filter((event) => event.type === 'pandemic'), before = row(year - 1), weightOf = (k: number): number => series.pop[before + k] * series.child[before + k] ** 0.25
  if (plagues.length > 0) {
    let all = 0
    for (let k = 0; k < ids.length; k++) all += weightOf(k)
    for (const event of plagues) count({ cause: 'epidemic', dead: Math.min(0.7 * people, ((event.size ?? 0) * weightOf(ids.indexOf(iso3))) / all), event: event })
  }
  const escape = events.find((event) => event.type === 'ai'), bombs = events.filter((event) => event.type === 'nuclear-use')
  const civil = civilIn({ century: century, iso3: iso3, year: year }), fighting = civil > 0 || series.interstate[row(year) + ids.indexOf(iso3)] === 2
  const other = (cause: Blow['cause'], event: Happening | null): void => count({ cause: cause, dead: left, event: event })
  const world = (): number => { let all = 0; for (let k = 0; k < ids.length; k++) all += series.pop[before + k]; return all }
  if (escape) count({ cause: 'machines', dead: ((escape.size ?? 0) / world()) * people, event: escape })
  if (bombs.length > 0 && (!fighting || left > 0.01 * people)) {
    const own = bombs.find((event) => event.places.slice(0, 2).includes(iso3)), event = own ?? bombs.reduce((a, b) => ((b.size ?? 0) > (a.size ?? 0) ? b : a))
    // Where the weapons fell they killed first. Where they did not, or where many went, it was the hunger after them.
    other(own !== undefined && own.detail === 'few' ? 'bomb' : own !== undefined && left < 0.05 * people ? 'bomb' : 'winter', event)
  }
  // The dead of a disaster without a place of its own are strewn over all countries.
  const strewn = events.find((event) => event.type === 'hazard' && ids.indexOf(event.places[0] ?? '') < 0)
  if (fighting) other('war', null)
  else if (strewn) other('disaster', strewn)
  else if (plagues.length > 0) other('epidemic', plagues[0])
  else if (escape) other('machines', escape)
  const war = fights.filter((fight) => (fight.began ?? from) <= year && (fight.over ?? Infinity) >= year), attacked = attackedIn({ century: century, setup: setup, iso3: iso3, fights: fights, year: year })
  const fight = (attacked ? war.find((one) => one.foe !== null && isWar(one)) : undefined) ?? war.find((one) => one.foe === null) ?? war[0] ?? null
  return found.map(({ cause, dead, event }) => ({ cause: cause, share: dead / people, event: event, fight: cause === 'war' ? fight : null }))
}
const famineIn = ({ century, iso3, year }: { century: Century; iso3: string; year: number }): Happening | null => indexOf({ century: century }).famines.find((famine) => famine.event.places[0] === iso3 && famine.from <= year && famine.to >= year)?.event ?? null

/** The yearly risks of ordinary death by age where a newborn can expect so many years and so many of a thousand die under five: the table by age of people.json, at the level at which both hold, as in the engine. */
function risksAt({ setup, expected, child, near }: { setup: Setup; expected: number; child: number; /** The level of the year before. */ near: number }): { risks: number[]; level: number } {
  const small = -Math.log(1 - Math.min(0.5, child / 1000)) / 5, ratesAt = (level: number): number[] => setup.people.mortality.map(([q, l, k], group) => Math.min(1.2, group === 0 ? small : Math.exp(q * level * level + l * level + k)))
  let level = near, risks = ratesAt(level)
  for (let round = 0; round < 40; round++) {
    let alive = 1, years = 0
    risks.forEach((rate, group) => { const left = group === 20 ? 0 : alive * Math.exp(-5 * rate); years += group === 0 ? 5 * left + 1.2 * (alive - left) : (alive - left) / rate; alive = left })
    const off = expected - years
    if (Math.abs(off) < 0.01) break
    level = Math.max(-4.5, Math.min(5, level + off / 9))
    risks = ratesAt(level)
  }
  return { risks: risks, level: level }
}
const oldest = 130
type Birth = { born: number; iso3: string }
type Asked = { who: Birth; century: Century; setup: Setup; /** The first year in which this person can die: they are alive when it begins. */ since: number }
/** Whoever types a year of birth is alive today, so the first year in which somebody born by then can die is the first one that nobody has seen. */
export const sinceFor = ({ born, century }: { born: number; century: Century }): number => Math.max(century.from + 2, born)

/** The risks that one person meets, a year at a time, from the first in which they can die. After the record its last ordinary risks hold, and its blows do not come back. */
function* risksOf({ who, century, setup, since }: Asked): Generator<{ year: number; usual: number; struck: number; blows: Blow[] }> {
  const years = yearsOf({ century: century, setup: setup, iso3: who.iso3 }), last = lastKnown({ century: century })
  for (let year = since; year - who.born < oldest; year++) {
    const { risks, blows, struck } = years[Math.max(century.from, Math.min(last, year)) - century.from], inside = year >= century.from && year <= last
    yield { year: year, usual: risks[Math.min(20, Math.floor((year - who.born) / 5))], struck: inside ? struck : 0, blows: inside ? blows : [] }
  }
}
/** How a hundred people of one birth fare: how many of them are left at each age, and what follows from that. */
export type Table = {
  /** The age before which half of them have died, and the average age at death. */ half: number; mean: number
  /** The share of them who died younger than an age, and the years that those of an age have before them on average. */ younger: (age: number) => number; left: (age: number) => number
  /** The share of those who are alive in the first year who see their hundredth. */ hundred: number
}
export function tableOf(asked: Asked): Table {
  const first = asked.since - asked.who.born, alive = [1]
  for (const { usual, struck } of risksOf(asked)) alive.push(alive[alive.length - 1] * Math.exp(-usual) * (1 - struck))
  const at = (age: number): number => alive[Math.max(0, Math.min(alive.length - 1, age - first))]
  const after = (age: number): number => { let sum = 0; for (let k = Math.max(0, age - first) + 1; k < alive.length; k++) sum += alive[k]; return at(age) > 0 ? sum / at(age) : 0 }
  let half = first
  while (at(half + 1) > 0.5) half++
  return { half: half, mean: first + after(first), younger: (age) => 1 - at(age), left: after, hundred: at(100) }
}

/** How and when somebody dies. `within` where the record tells of that year. */
export type Fate = { year: number; age: number; cause: Cause; /** The event that brought it, where the record has one. */ event: Happening | null; fight: Fight | null; within: boolean }
/** Draws one death. `name` says whose luck it is: a birth on the page is its country and year, and somebody in that life has a name of their own. */
export function fateOf({ name, ...asked }: Asked & { name: string }): Fate {
  const { who, century } = asked, luck = drawsOf({ seed: century.seed + 510007 }), ordinary = luck.uniform('fate', name, 0), last = lastKnown({ century: century })
  let alive = 1, year = asked.since
  for (const risk of risksOf(asked)) {
    year = risk.year
    // One number for a whole life of ordinary years, and one more for each year of the record: a year without its war leaves every other year as it was.
    const draw = risk.struck > 0 ? luck.uniform('fate struck', name, year) : 1
    if (draw < risk.struck) {
      let sum = 0
      const all = risk.blows.reduce((total, blow) => total + blow.share, 0), blow = risk.blows.find((one) => { sum += one.share; return draw * (all / risk.struck) < sum }) ?? risk.blows.at(-1)
      if (blow) return { year: year, age: year - who.born, cause: blow.cause, event: blow.event, fight: blow.fight, within: true }
    }
    alive *= Math.exp(-risk.usual)
    if (alive < ordinary) break
  }
  return { year: year, age: year - who.born, cause: 'illness', event: null, fight: null, within: year <= last }
}
/** Below this age nobody is said to die on the page: the life is told in one line (life-death.ts). */
export const tooYoung = 16
/** The fate of a birth, as its own page tells it and as every other page that knows of it must. */
export const fateFor = ({ who, century, setup }: { who: Birth; century: Century; setup: Setup }): Fate => fateOf({ name: `${who.iso3}:${who.born}`, who: who, century: century, setup: setup, since: sinceFor({ born: who.born, century: century }) })
