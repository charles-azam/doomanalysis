import { consequencesOf, instead, never, type Consequences } from './consequences.ts'
import { crowd, livesOf } from './tolls.ts'
import { faminesOf, fightsOf, warIn } from '../../model/century/life-record.ts'
import { fateFor, tooYoung, type Fate } from '../../model/century/fate.ts'
import { causeIn } from '../../model/century/life-death.ts'
import { circleOf, crossingsOf, figuresOf, namedBy, type Person } from '../../model/century/life.ts'
import { dollars } from '../../model/century/life-words.ts'
import { capital, inWords, people, weigh } from '../../model/century/measure.ts'
import type { Century, EventType, Happening, Setup } from '../../model/century/setup.ts'
import type { Words } from '../../model/century/words.ts'
import { eventOf, setupWithout } from '../../model/century/without.ts'

/** What an event is, in any version of a future. One key can stand for a fight that flares up in one version and dies down in another. */
export const nameOf = namedBy

/** What somebody has of a century, year by year: how far it goes for them, and in which of its years their country is at war, a democracy or hungry. */
export type Held = { begin: number; end: number; age: number; why: 'dies' | 'end of the record' | 'the record breaks off' | 'never born'; /** How they die, where the record tells of it. */ fate: Fate; war: Set<number>; free: Set<number>; hungry: Set<number> }
export function heldBy({ who, run, setup }: { who: Person; run: Century; setup: Setup }): Held {
  const { born, iso3 } = who, fate = fateFor({ who: who, century: run, setup: setup }), begin = Math.max(run.from + 2, born), end = fate.within ? fate.year : (run.stopped ?? run.to)
  const fights = fightsOf({ century: run, setup: setup, iso3: iso3 }), years = Array.from({ length: Math.max(0, end - begin + 1) }, (_, k) => begin + k), crossed = crossingsOf({ century: run, iso3: iso3 })
  const famines = faminesOf({ century: run, iso3: iso3 }), free = new Set<number>()
  let is = run.series.libdem[run.ids.indexOf(iso3)] >= 0.5
  for (let year = run.from + 1; year <= end; year++) { const turn = crossed.get(year); if (turn !== undefined) is = turn === 'becomes a democracy'; if (is && year >= begin) free.add(year) }
  return {
    begin: begin, end: end, age: end - born, fate: fate, why: run.stopped !== null && born >= run.stopped ? 'never born' : fate.within ? 'dies' : run.stopped !== null ? 'the record breaks off' : 'end of the record',
    // A war that was going on in 2025 can be over in 2026: that year counts as well.
    war: new Set([...(begin === run.from + 2 && end >= begin ? [run.from + 1] : []), ...years].filter((year) => warIn({ century: run, setup: setup, iso3: iso3, fights: fights, year: year }))), free: free, hungry: new Set(years.filter((year) => famines.some((famine) => year >= famine.from && year <= famine.to))),
  }
}

/** The events that one century holds and the other does not. What only moved by three years or less is the same thing. */
function onlyIn({ here, there, from }: { here: Century; there: Century; from: number }): Happening[] {
  const keys = new Set(there.events.map((event) => event.key)), kin = (event: Happening): string => `${family(event)} ${event.places.join()}`, years = new Map<string, number[]>()
  for (const event of there.events) if (event.year >= from - 3) { const known = years.get(kin(event)); if (known) known.push(event.year); else years.set(kin(event), [event.year]) }
  return here.events.filter((event) => event.year >= from && !keys.has(event.key) && !years.get(kin(event))?.some((year) => Math.abs(year - event.year) <= 3))
}

/** One thing that is other than it was, in a sentence, how much somebody would feel it, and whether it is about them. */
type Said = { weight: number; text: string; mine: boolean; /** Whether it is better so for this person: the event had cost them that much. */ better?: boolean }
/** From this weight on a change is one that somebody would feel: the large button promises no less. */
export const felt = 40
/** What taking an event out of a future did, to one person first and then to everyone. */
export type Change = {
  /** How much this person would feel it. Below `felt` only others would. */ weight: number
  /** What the event had cost them: years of their life first, then somebody close, freedom, peace and bread at home, and income. */ cost: number
  /** How many people it had killed who now are not. */ spared: number
  /** What changes for this person, for the largest letters, and what else does. */ first: string; rest: string
  /** The events that no longer happen, by their names. */ gone: ReadonlySet<string>
}
/** Whether anybody would notice: only then is an event offered beside its entry. */
export const moves = (change: Change | undefined): boolean => change !== undefined && (change.weight > 0 || change.spared > 0)
/** Said first where the life goes as it went. */
export const same = 'Your life stays the same.'
/** Whether that was the answer, with a year more or less or without. */
export const stays = (change: Change | null): boolean => change !== null && change.first.startsWith(same.slice(0, -1))
/** What somebody from a country would notice there. */
const loud = new Set<EventType>(['war-start', 'conflict-rise', 'interstate-war', 'interstate-rise', 'coup', 'takeover', 'uprising', 'famine', 'nuclear-use', 'pandemic', 'hazard'])
const family = (event: Happening): string => (event.type === 'conflict-rise' ? 'war-start' : event.type === 'interstate-rise' ? 'interstate-war' : event.type)
export const beginnings = new Set<EventType>(['war-start', 'conflict-rise', 'conflict-start', 'interstate-war', 'interstate-rise'])
/** Kinds with a sentence for what never comes and what comes instead (consequences.ts). A disaster of nature answers to nobody. */
const told = new Set<EventType>(['war-start', 'conflict-rise', 'conflict-start', 'interstate-war', 'interstate-rise', 'coup', 'takeover', 'uprising', 'famine', 'nuclear-use', 'pandemic', 'slump', 'democracy-falls'])
/** The people of one country killed from one year to another, whatever killed them. */
const killedAt = ({ century, iso3, from, to }: { century: Century; iso3: string; from: number; to: number }): number => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => (from + k - century.from) * century.ids.length + century.ids.indexOf(iso3)).reduce((sum, at) => sum + century.series.killed[at] + century.series.slow[at], 0)
/** The ages at which something is so, for the head of a sentence: "At 48 and 49", "From 48 to 56", "For nine years between 48 and 71". */
function agesSaid(ages: number[]): string {
  const [first, last] = [ages[0], ages.at(-1)!]
  if (last - first + 1 > ages.length) return ages.length <= 3 ? `At ${ages.slice(0, -1).join(', ')} and ${last}` : `For ${yearsOf(ages.length)} between ${first} and ${last}`
  return first === last ? `At ${first}` : last === first + 1 ? `At ${first} and ${last}` : `From ${first} to ${last}`
}
const yearsOf = (count: number): string => `${inWords(count)} ${count === 1 ? 'year' : 'years'}`

/** What becomes of the people of this life who die in one of the two centuries: the ones whom the event taken out killed, and the ones who die in what comes instead. */
function circleSaid({ who, was, now, setups, words, until, say }: { who: Person; was: Century; now: Century; setups: [Setup, Setup]; words: Words; /** The last year that this person has in either of them. */ until: number; say: (weight: number, text: string, better?: boolean) => void }): void {
  const [before, after] = [circleOf({ person: who, century: was, setup: setups[0] }), circleOf({ person: who, century: now, setup: setups[1] })]
  // A child who is born in one of the two only.
  const [child, other] = [before, after].map((people) => people.find(({ role }) => role === 'child'))
  if (child === undefined && other !== undefined && other.born <= until) say(140, `You have a ${other.name}, born in ${other.born}.`, true)
  if (child !== undefined && other === undefined && child.born <= until) say(130, `Your ${child.name} is never born.`)
  for (const { role, name, she, fate, born } of before) {
    const then = after.find((other) => other.role === role && other.born === born)?.fate, weighs = role === 'child' ? 150 : role === 'friend' ? 74 : 96
    if (then === undefined || (then.within === fate.within && then.year === fate.year)) continue
    const lives = then.within ? `${she} ${she === 'They' ? 'live' : 'lives'} to ${then.age}.` : `${she} ${she === 'They' ? 'are' : 'is'} still there when the record ends.`
    const killed = (one: Fate): boolean => one.within && one.cause !== 'illness' && one.year <= until, does = (one: Fate): string => `${one.cause === 'war' || one.cause === 'disaster' ? 'is killed' : 'dies'} in ${causeIn({ fate: one, words: words })} in ${one.year}, at ${one.age}`
    if (killed(fate) && then.year > fate.year) say(weighs + Math.min(30, then.year - fate.year), `Your ${name} does not die in ${fate.year}. ${lives}`, true)
    else if (killed(then) && fate.year > then.year) say(weighs - 10, `Your ${name} ${does(then)}.`)
    else if (Math.abs(then.year - fate.year) >= 8 && Math.min(then.year, fate.year) <= until) say(weighs / 2, then.within ? `Your ${name} lives to ${then.age}, not ${fate.age}.` : `Your ${name} is still there when the record ends.`)
  }
}

/**
 * What one event did to a life, worked out from the century with it and the century without it. First what this person has of it: the years they live, who of theirs lives, the years of war,
 * hunger and democracy at home, and what people around them live on. Then what else happens in the country, and to everybody. Both centuries draw from the same luck.
 */
export function changeOf({ who, was, now, key, setup, words, consequences }: { who: Person; was: Century; now: Century; /** The event taken out. */ key: string; setup: Setup; words: Words; consequences?: Consequences }): Change {
  const { born, iso3 } = who, place = words.names[iso3] ?? iso3, taken = eventOf({ run: was, key: key })
  if (taken === undefined) return { weight: 0, cost: 0, spared: 0, first: '', rest: '', gone: new Set() }
  const { own, spared, alive, returns } = consequences ?? consequencesOf({ was: was, now: now, cut: { key: key, year: taken.year }, words: words })
  const without = setupWithout({ setup: setup, removed: [key] }), before = heldBy({ who: who, run: was, setup: setup }), after = heldBy({ who: who, run: now, setup: without }), until = Math.min(before.end, after.end), said: Said[] = []
  const say = (weight: number, text: string, better = false): void => { said.push({ weight: weight, text: text, mine: true, better: better }) }, tell = (weight: number, text: string): void => { said.push({ weight: weight, text: text, mine: false }) }
  const both = (years: Set<number>): number => [...years].filter((year) => year <= until).length

  // How far the life goes.
  const broke = before.why === 'the record breaks off', breaks = after.why === 'the record breaks off', longer = after.end - before.end, small = (one: Held): boolean => one.why === 'dies' && one.age < tooYoung
  const reached = after.why === 'end of the record' ? `You are ${after.age} in 2100, and still here.` : small(after) ? 'You do not live to be sixteen.' : small(before) ? `You live to ${after.age}.` : `You live to ${after.age}, not ${before.age}.`
  if (before.why === 'never born' && after.why !== 'never born') say(2000, after.why === 'end of the record' ? `You are born after all, and you are ${after.age} in 2100.` : small(after) ? 'You are born after all, and do not live to be sixteen.' : `You are born after all, and you live to ${after.age}.`, true)
  else if (after.why === 'never born' && before.why !== 'never born') say(2000, `You are never born. The record now stops in ${now.stopped}.`)
  else if (broke && !breaks) say(1500 + longer, after.why === 'dies' && !small(after) ? `The record goes on, and you live to ${after.age}.` : reached, true)
  else if (breaks && !broke) say(1200 - longer, `The record now stops in ${now.stopped}, when you are ${after.age}.`)
  else if (broke && breaks && longer !== 0) say(1000, `The record now stops in ${now.stopped}, when you are ${after.age}, not ${before.age}.`)
  // Three years of life and more come before anything else. One or two are said, and are nothing to press a button for.
  else if (Math.abs(longer) <= 2 && !small(before) && !small(after) && after.why === 'dies') { if (longer !== 0) say(20, `Your life lasts ${yearsOf(Math.abs(longer))} ${longer > 0 ? 'longer' : 'less'}.`, longer > 0) }
  else if (longer !== 0) say((longer > 0 ? 260 : 110) + 6 * Math.abs(longer), reached, longer > 0)
  const reach = said[0]?.text
  if (before.why !== 'never born' && after.why !== 'never born') circleSaid({ who: who, was: was, now: now, setups: [setup, without], words: words, until: Math.max(before.end, after.end), say: say })

  const stands = new Set(now.events.map(nameOf)), missing = new Set(was.events.map(nameOf).filter((name) => !stands.has(name)))
  // What the country goes through in the years that both lives hold. What gets better weighs more than what gets worse: the button asks for the first.
  const war = both(before.war) - both(after.war), hunger = both(before.hungry) - both(after.hungry), free = both(after.free) - both(before.free)
  const gone = onlyIn({ here: was, there: now, from: taken.year }).filter((event) => event.key !== key), come = onlyIn({ here: now, there: was, from: taken.year })
  // One year less of war is said, and is nothing to press a button for. Neither are two that lie apart.
  /** The ages of the years of war that only one of the two lives has. */
  const agesIn = (years: Set<number>, others: Set<number>): number[] => [...years].filter((year) => year <= until && !others.has(year)).map((year) => year - born).sort((a, b) => a - b)
  const spare = agesIn(before.war, after.war)
  if (war > 0) say(war === 1 || !spare.some((age, k) => spare[k + 1] === age + 1) ? 30 : 64 + 6 * Math.min(12, war), `${agesSaid(spare)} you live at peace, and not at war.`, true)
  if (war < 0) say(war === -1 ? 30 : 40 + 5 * Math.min(12, -war), `${agesSaid(agesIn(after.war, before.war))} you live at war, and not at peace.`)
  if (hunger > 0) say(80 + 8 * hunger, `${capital(yearsOf(hunger))} of hunger ${hunger === 1 ? 'goes' : 'go'} out of your life.`, true)
  if (hunger < 0) say(45 - 5 * hunger, `${capital(inWords(-hunger))} more ${hunger === -1 ? 'year' : 'years'} of hunger ${hunger === -1 ? 'comes' : 'come'} into your life.`)
  if (free >= 2) say(100 + Math.min(50, free), `You live ${yearsOf(free)} longer in a democracy.`, true)
  if (free <= -2) say(30 + 0.6 * Math.min(40, -free), `You live ${yearsOf(-free)} less in a democracy.`)

  // What people around this person live on in the last year that both lives hold.
  let income = ''
  const last = Math.min(until, 2099), richer = until > taken.year ? figuresOf({ century: now, setup: setup, iso3: iso3, year: last }).income / figuresOf({ century: was, setup: setup, iso3: iso3, year: last }).income : 1
  if (Math.abs(Math.log(richer)) > 0.09 && !broke && !breaks) {
    const [there, then] = [now, was].map((run) => dollars(figuresOf({ century: run, setup: setup, iso3: iso3, year: last }).income))
    if (there !== then) { income = `In ${last} half the people around you live on more than ${there} a day, not ${then}.`; say(22 + 60 * Math.min(0.6, Math.abs(Math.log(richer))), income, richer > 1) }
  }

  // What else happens at home, or no longer does. A war or a famine that went with its years has been told, and what was taken out is not told as an answer.
  // A crisis that ended in the bomb is told by the bomb.
  const tells = (event: Happening): boolean => told.has(event.type) && event.detail !== 'alarm'
  const mine = (event: Happening): boolean => event.year <= until && event.year >= before.begin && (event.places.includes(iso3) || (event.places.length === 0 && event.type === 'pandemic')) && loud.has(event.type) && tells(event)
  const isWarlike = (event: Happening): boolean => beginnings.has(event.type)
  for (const event of gone.filter(mine)) if (!(isWarlike(event) && war > 0) && !(event.type === 'famine' && hunger > 0)) tell(44, never({ event: event, words: words }))
  for (const event of come.filter(mine)) tell(36, instead({ event: event, run: now, words: words }))

  // The dead, at home and everywhere, where the event is the reason and not the luck of the years after it.
  const lives = livesOf({ own: own, spared: spared, alive: alive }), home = own >= 500 ? killedAt({ century: was, iso3: iso3, from: taken.year, to: Math.min(until, taken.year + 6) }) - killedAt({ century: now, iso3: iso3, from: taken.year, to: Math.min(until, taken.year + 6) }) : 0
  const share = home / Math.max(1, was.series.pop[(taken.year - was.from) * was.ids.length + was.ids.indexOf(iso3)])
  const felled = home >= 2000 && home <= own * 1.2 && share >= 0.0002 ? 30 + 22 * Math.log10(share / 0.0002) : 0, fewer = lives?.text === 'fewer killed' ? (lives.count < 1e6 ? people(lives.count) : crowd({ count: lives.count })) : own >= 500 && lives === null ? people(own) : null
  const everyone = lives?.text === 'fewer killed' ? 26 + 18 * Math.log10(lives.count / 1e6) : lives !== null ? 18 : own >= 1e5 ? 19 : own >= 500 ? 8 : 0
  if (felled > 0) tell(Math.max(felled, everyone), fewer !== null && lives !== null && lives.count > home * 1.2 ? `${fewer} people are not killed, ${people(home)} of them in ${place}.` : `In ${place} ${people(home)} people are not killed.`)
  else if (fewer !== null) tell(everyone, `${fewer} people are not killed.`)
  else if (lives !== null) tell(everyone, `${crowd({ count: lives.count })} more people are alive in 2100.`)

  // What reaches everybody, or this country after this life. Where nothing reaches this person, the heaviest thing that happens where the event was, or no longer does. What only the luck of later years moved is no answer.
  const later = (event: Happening): boolean => event.places.includes(iso3) && event.year > until, dated = ({ event, text }: { event: Happening; text: string }): string => (later(event) ? `After your time: ${text}` : text)
  const far = [...gone.map((event) => ({ event: event, weight: weigh({ event: event, century: was }), text: () => never({ event: event, words: words }) })), ...come.map((event) => ({ event: event, weight: weigh({ event: event, century: now }), text: () => instead({ event: event, run: now, words: words }) }))]
    .filter(({ event }) => tells(event) && !mine(event) && (later(event) || event.type === 'nuclear-use' || event.type === 'pandemic' || (said.length === 0 && loud.has(event.type) && event.places.some((id) => taken.places.includes(id))))).sort((a, b) => b.weight - a.weight)
  const about = said.filter((entry) => entry.mine).sort((a, b) => b.weight - a.weight), theirs = said.filter((entry) => !entry.mine).sort((a, b) => b.weight - a.weight)
  const less = returns === null ? 1 : 0.6, weight = Math.max(0, ...about.map((entry) => entry.weight)) * less, cost = Math.max(0, ...about.filter(({ better }) => better).map((entry) => entry.weight)) * less, first = (about[0]?.text === income && spared >= 1e6 ? theirs[0]?.text : undefined) ?? about[0]?.text ?? same
  const others = [...new Set([...about.map(({ text }) => text), ...theirs.map(({ text }) => text), ...far.slice(0, 2).map(({ event, text }) => dated({ event: event, text: text() }))])].filter((text) => text !== first)
  // Another age is always said, first or second. A sum of money does not stand over a million people.
  const rest = [...others.filter((text) => text === reach), ...(returns === null ? [] : [returns]), ...others.filter((text) => text !== reach)]
  // A year more or less, and nothing else of their own, is the same life.
  const head = first.replace(/^Your life lasts/, 'Your life stays the same, and lasts')
  return { weight: weight, cost: cost, spared: lives?.text === 'fewer killed' ? lives.count : lives === null && own >= 500 ? own : 0, first: head, rest: rest.slice(0, 2).join(' ') || (first === same ? 'So does nearly everything else.' : ''), gone: missing }
}
