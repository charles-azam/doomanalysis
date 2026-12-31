import { beginnings, changeOf, felt, heldBy, nameOf, same, stays, type Change } from './changed.ts'
import { engineData, oddsData, play, wordData, wordsFor } from './runtime.ts'
import type { Cut } from './taking.ts'
import type { Fate } from '../../model/century/fate.ts'
import { circleOf, freshLife, lifeOf, placesOf, type Life, type Moment, type Own, type Person, type Relative, type Seen } from '../../model/century/life.ts'
import { insteadOf, missingOf, questionOf, withoutSaid } from '../../model/century/life-ask.ts'
import { comesOfIt, reaches } from '../../model/century/life-reach.ts'
import { firstSentence, localOf } from '../../model/century/life-words.ts'
import { capital, inWords, weigh } from '../../model/century/measure.ts'
import { breaksOff } from '../../model/century/lives-first.ts'
import { canCut } from '../../model/century/notes.ts'
import type { Odds } from '../../model/century/odds.ts'
import type { Century, EventType, Happening, Setup } from '../../model/century/setup.ts'
import type { Words } from '../../model/century/words.ts'
import { eventOf, openKey, setupWithout } from '../../model/century/without.ts'
import { fightsOf } from '../../model/century/life-record.ts'

/** One life in one version of a future: as it was dealt, then without the first event taken out, then without the second as well. `change` says what the last one taken out did to it. */
export type Version = { life: Life; run: Century; cut: Cut | null; change: Change | null; words: Words; setup: Setup }
/** What stands beside an age. A line of kind `cut` says what taking an event out did to this life. */
export type Line = {
  id: string; /** What a cut took out. */ label?: string; kind: 'first' | 'moment' | 'own' | 'cut' | 'last' | 'after'
  /** Struck: it no longer happens. Fresh: it is absent from the future as it was dealt, or stood there in another year. */ fate: 'stands' | 'struck' | 'fresh'
  year: number; age: number; text: string; /** How it went, and what it was to the reader. For a cut, what else it changed. */ more: string; places: string[]
  /** Beside a fresh line, what brought it, in a few words. */ why: string
  /** Under a struck line, what the same year holds now. */ instead?: string
  /** Beside a last line that is another than before: the last line as it was, and the two ages. */ was?: { text: string; ages: string }
}
const unread: Seen = { lives: 0, has: () => false }

/**
 * The versions of a life, from the data already at hand. The first is told as `telling` says, or in words that say as little as can be of what this reader has read.
 * The others follow from it alone: up to the event taken out nothing is told anew, and after it what happens in both is told in the same words. So a telling and the events taken out name the whole of it, for everyone.
 */
export function versionsFrom({ who, cuts, runs, setup, odds, words, seen = unread, telling = null, twin = null, kin = [], retold = null }: {
  who: Person; cuts: Cut[]; /** The century, then the century without the first event, and so on. */ runs: Century[]; setup: Setup; odds: Odds | null; words: Words
  seen?: Seen; telling?: string | null; /** The telling of another life of this reader in the same country and future. */ twin?: string | null; /** The lives beside this one, and who they are to it. */ kin?: Relative[]
  /** This very life as it was told before the reader named somebody in it: it keeps every sentence that still holds. */ retold?: Life | null
}): Version[] {
  const versions: Version[] = []
  runs.forEach((run, k) => {
    const starts = setupWithout({ setup: setup, removed: cuts.slice(0, k).map((cut) => cut.key) }), asked = { person: who, century: run, setup: starts, words: words, odds: odds, kin: kin }, before = versions[k - 1]
    versions.push({
      life: before ? freshLife({ ...asked, seen: unread, like: { life: before.life, century: before.run } }) : retold !== null ? freshLife({ ...asked, seen: unread, like: { life: retold, century: run } }) : telling !== null ? lifeOf({ ...asked, telling: telling }) : freshLife({ ...asked, seen: seen, twin: twin }),
      run: run, cut: cuts[k - 1] ?? null, words: words, setup: starts, change: k === 0 ? null : changeOf({ who: who, was: runs[k - 1], now: run, key: cuts[k - 1].key, setup: before.setup, words: words }),
    })
  })
  return versions
}
export async function versionsOf({ who, seed, cuts, seen, telling, twin, kin, retold }: { who: Person; seed: number; cuts: Cut[]; seen?: Seen; telling?: string | null; twin?: string | null; kin?: Relative[]; retold?: Life | null }): Promise<Version[]> {
  const [setup, words, odds] = await Promise.all([engineData(), wordData(), oddsData<Odds>({ file: who.iso3 })])
  const runs: Century[] = []
  for (let k = 0; k <= cuts.length; k++) runs.push(await play({ seed: seed, removed: cuts.slice(0, k).map((cut) => cut.key) }))
  const near = await wordsFor({ places: [...new Set(runs.flatMap((run) => placesOf({ person: who, century: run, setup: setup, words: words, odds: odds })))].filter((iso3) => setup.casts[iso3] !== undefined) })
  return versionsFrom({ who: who, cuts: cuts, runs: runs, setup: setup, odds: odds, words: near, seen: seen, telling: telling, twin: twin, kin: kin, retold: retold })
}

/** The event behind an entry of a life. */
export const keyOf = ({ run, moment }: { run: Century; moment: Moment }): string => nameOf(run.events[moment.n])
const family = (event: Happening): string => (event.type === 'conflict-rise' ? 'war-start' : event.type === 'interstate-rise' ? 'interstate-war' : event.type)
/** What a line cannot do without: the end of a fight speaks of its beginning, and a second time of the first. */
function neededBy({ moment, life, run }: { moment: Moment; life: Life; run: Century }): Moment[] {
  const event = run.events[moment.n], earlier = life.moments.filter((other) => other.n < moment.n), alike = (types: EventType[]): Moment | undefined => earlier.findLast((other) => types.includes(run.events[other.n].type) && run.events[other.n].places.slice(0, 2).sort().join() === event.places.slice(0, 2).sort().join())
  const found = event.type === 'conflict-end' || event.type === 'conflict-cool' ? alike(['war-start', 'conflict-rise', 'conflict-start'])
    : event.type === 'interstate-end' ? alike(['interstate-war', 'interstate-rise'])
    : /\b(again|another|once more|second|third|fourth|fifth|sixth|the last time)\b/i.test(`${moment.text} ${brief(moment.how)}`) ? earlier.findLast((other) => family(run.events[other.n]) === family(event) && (event.type !== 'hazard' || run.events[other.n].about === event.about)) : undefined
  return found ? [found] : []
}
const world = new Set<EventType>(['ai', 'technology', 'warming'])
/** The longest silence of a first page, in years. */
const stretch = 15
/** The most lines of a first page on machines or the climate of the world. */
const machines = 2
/** How much an event is in a life, whoever it fell on: at home double, in one other country less than half. */
const weightOf = ({ event, run, iso3 }: { event: Happening; run: Century; iso3: string }): number =>
  weigh({ event: event, century: run }) * (event.places.includes(iso3) ? 2 : event.places.length === 0 || event.type === 'nuclear-use' ? 1 : 0.4)
/** What broke the record off, as this life tells it: a first page holds it whatever else it leaves out. Where several blows fell in that year it is the one that killed most, and a small one after it is left to the whole life. */
const breakIn = ({ life, run }: { life: Life; run: Century }): Moment | undefined => {
  const sizeIn = (moment: Moment): number => run.events[moment.n].size ?? 0
  return life.last.why !== 'the record breaks off' ? undefined : life.moments.filter((moment) => moment.year === life.last.year && (moment.grave || ['ruin', 'nuclear-use', 'pandemic'].includes(run.events[moment.n].type) || run.events[moment.n].about === 'escape')).sort((a, b) => sizeIn(b) - sizeIn(a) || b.n - a.n)[0]
}
/**
 * The few entries of a life that make a first page, out of those that reach this person (life-reach.ts). Every choice of that many is weighed: what the event was to them, what mattered most,
 * what happened in their country and nowhere else, something in every stretch of fifteen years, no more than one line on machines or the climate of the world, and nothing that speaks of an
 * earlier entry which is not there. An entry with nothing beside its headline is left to the whole life.
 */
function chosen({ version: { life, run, words }, from: all, most, beside = [] }: { version: Version; from: Moment[]; most: number; /** The births and deaths that stand on the page with them. */ beside?: Own[] }): Moment[] {
  const must = breakIn({ life: life, run: run }), told = (moment: Moment): boolean => moment === must || ((must === undefined || moment.n < must.n) && (more(moment) !== '' || sentencesOf(moment.text).length > 1))
  const reached = all.filter((moment) => told(moment) && (moment === must || reaches({ event: run.events[moment.n], moment: moment, iso3: life.iso3, words: words })))
  // A life that little reaches is filled with what its country saw, and with no date of the calendar.
  const spare = all.filter((moment) => told(moment) && !reached.includes(moment) && run.events[moment.n].type !== 'scheduled' && run.events[moment.n].places.includes(life.iso3)).sort((a, b) => b.size - a.size || a.n - b.n), seen = spare.slice(0, Math.max(0, fewest - reached.length - beside.length))
  // So is a silence that nothing breaks which reaches them, but not among what is new after a cut.
  const whole = all === life.moments
  const stops = [life.first.year, ...[...reached, ...seen, ...beside].map(({ year }) => year), life.last.year].sort((a, b) => a - b)
  const rest = [...seen, ...stops.slice(1).flatMap((year, k) => (!whole || year - stops[k] <= stretch ? [] : spare.filter((moment) => !seen.includes(moment) && moment.year >= stops[k] + 3 && moment.year <= year - 3).slice(0, 1)))]
  const from = [...reached, ...rest].sort((a, b) => a.n - b.n), events = from.map((moment) => run.events[moment.n]), weights = events.map((event) => weightOf({ event: event, run: run, iso3: life.iso3 })), heaviest = weights.indexOf(Math.max(...weights))
  const worth = from.map((moment, k) => {
    const event = events[k], home = event.places.includes(life.iso3), length = moment.text.length + more(moment).length
    return (moment === must ? 5000 : 0) + (life.last.about.includes(moment.n) ? 200 : 0) + (k === heaviest ? 90 : 0) + (life.three.includes(moment.n) ? 12 : 0) + (comesOfIt(moment) ? 44 : 0) + (home ? 12 : 0) + (world.has(event.type) ? -8 : 0) - (rest.includes(moment) ? 30 : 0)
      + (moment.size === 3 && (home || !world.has(event.type)) ? 25 : moment.size === 2 ? 6 : 0) - Math.max(0, length - 230) / 6
  })
  const needs = from.map((moment) => neededBy({ moment: moment, life: life, run: run }).map((other) => from.indexOf(other)).filter((k) => k >= 0))
  const begin = life.first.year, end = life.last.year, ranked = from.map((_, k) => k).sort((a, b) => worth[b] - worth[a] || a - b), years = beside.map(({ year }) => year)
  // The best of all, and the best of each ten years, so that no stretch is without one to choose.
  const pool = [...new Set([...ranked.slice(0, 13), ...Array.from({ length: Math.ceil((end - begin + 1) / 10) }, (_, k) => ranked.find((at) => Math.floor((from[at].year - begin) / 10) === k) ?? -1).filter((at) => at >= 0)])].sort((a, b) => a - b)
  const pause = (years: number): number => (years > stretch ? 130 + (years - stretch) * 9 : years < 2 ? 14 : 0)
  /** The silence before a year, whichever line stands before it. */
  const silence = (year: number, last: number): number => year - Math.max(last, ...years.filter((other) => other <= year))
  let best: number[] = [], top = -Infinity
  /** The end of a life is close to its last entry more often than not, and needs no room. */
  const close = (last: number): number => (silence(end, last) > stretch ? pause(silence(end, last)) : 0)
  const look = ({ at, kept, sum }: { at: number; kept: number[]; sum: number }): void => {
    if (kept.length === Math.min(most, pool.length) || at === pool.length) {
      if (kept.length < Math.min(most, pool.length)) return
      const kinds = new Map<string, number>()
      for (const k of kept) { const kind = world.has(events[k].type) ? 'world' : family(events[k]); kinds.set(kind, (kinds.get(kind) ?? 0) + 1) }
      const score = sum - close(from[kept.at(-1)!]?.year ?? begin) - 45 * Math.max(0, kept.length - 1 - kept.filter((k) => comesOfIt(from[k])).length) - 40 * kept.flatMap((k) => needs[k].filter((other) => !kept.includes(other))).length
        - [...kinds].reduce((all, [kind, times]) => all + (kind === 'world' ? 60 * (times - 1) : 12 * Math.max(0, times - 2)), 0)
      if (score > top) { top = score; best = kept }
      return
    }
    if (pool.length - at < Math.min(most, pool.length) - kept.length) return
    const k = pool[at], since = kept.length === 0 ? begin : from[kept.at(-1)!].year
    look({ at: at + 1, kept: [...kept, k], sum: sum + worth[k] - pause(silence(from[k].year, since)) })
    look({ at: at + 1, kept: kept, sum: sum })
  }
  look({ at: 0, kept: [], sum: 0 })
  // Where the few leave a stretch empty all the same, one more is told in it.
  const stood = [begin, ...best.map((k) => from[k].year), ...years, end].sort((a, b) => a - b)
  const filling = stood.slice(1).flatMap((year, n) => (!whole || year - stood[n] <= stretch ? [] : ranked.filter((k) => !best.includes(k) && from[k].year >= stood[n] + 3 && from[k].year <= year - 3 && needs[k].every((other) => best.includes(other))).slice(0, 1)))
  const full = [...best, ...filling].sort((a, b) => a - b), ofWorld = full.filter((k) => world.has(events[k].type)), without = (k: number): number[] => full.filter((other) => other !== k)
  const longest = (kept: number[]): number => { const line = [begin, ...kept.map((k) => from[k].year), ...years, end].sort((a, b) => a - b); return Math.max(...line.slice(1).map((year, n) => year - line[n])) }
  // Where that makes a third line on machines or the climate, the least of the three goes, unless a silence would open or another line speaks of it.
  const least = ofWorld.length <= machines ? undefined : ofWorld.filter((k) => from[k] !== must && !without(k).some((other) => needs[other].includes(k)) && longest(without(k)) <= Math.max(stretch, longest(full))).sort((a, b) => worth[a] - worth[b])[0]
  return (least === undefined ? full : without(least)).map((k) => from[k])
}
/** Below this many lines a first page takes in what only the country saw. */
const fewest = 4
/** The births and deaths of a family, by how much of a first page each is worth. Meetings and other people's weddings are left to the whole life. */
const births = new Set<Own['kind']>(['birth', 'grandchild']), dear: Partial<Record<Own['kind'], number>> = { child: 130, birth: 60, sibling: 56, mother: 55, parent: 55, father: 52, friend: 46, grandchild: 34 }
/** One or two of them: the ones that say most, never two of a kind of news within five years. */
function familyOf({ life }: { life: Life }): Own[] {
  const worth = (own: Own): number => (dear[own.kind] ?? 0) + (sudden({ life: life, own: own }) ? 90 : 0) + Math.min(14, (sentencesOf(own.text).length - 1) * 7) - (own.year - life.first.year < 3 || life.last.year - own.year < 3 ? 12 : 0)
  const all = life.own.filter((own) => dear[own.kind] !== undefined).sort((a, b) => worth(b) - worth(a) || a.year - b.year), [one] = all
  if (one === undefined) return []
  // A death beside a birth, where the life has both.
  const others = all.filter((own) => Math.abs(own.year - one.year) >= 5), two = life.last.year - life.first.year < 25 ? undefined : (others.find((own) => births.has(own.kind) !== births.has(one.kind)) ?? others[0])
  return [one, ...(two === undefined ? [] : [two])].sort((a, b) => a.year - b.year)
}
/** Whether somebody died of what the century did, and not of an illness of their own. */
function sudden({ life, own }: { life: Life; own: Own }): boolean {
  const { kind } = own
  return life.cast !== null && (kind === 'child' || kind === 'sibling' || kind === 'friend' || kind === 'mother' || kind === 'father' || kind === 'parent') && (life.cast[kind]?.fate?.cause ?? 'illness') !== 'illness'
}
const nameOwn = (own: Own): string => `own-${own.kind}-${own.year}`
const ownLine = ({ life, own, fate }: { life: Life; own: Own; fate: Line['fate'] }): Line => ({ id: nameOwn(own), kind: 'own', fate: fate, year: own.year, age: own.age, text: own.text, more: '', places: [life.iso3], why: '' })
/** How it went, if it can be said in one breath: the whole of it, or its first sentence. */
const brief = (how: string): string => [how, firstSentence({ text: how })[0]].find((text) => text.length <= breath) ?? ''
const breath = 115, two = 190
/** What it cost comes before how it went, and what it was to the reader before both: where the two are too long together, only the second is said. What the reader was doing that week, whatever the news, is left to the whole life. */
const more = (moment: Moment): string => {
  const you = moment.stage ? '' : moment.you, cost = moment.size < 3 ? undefined : sentencesOf(moment.how).find((text) => /\b(died|killed|dead|did not live)\b/.test(text) && text.length <= breath), how = cost ?? (brief(moment.how) || (moment.reason.length <= breath ? moment.reason : ''))
  return [you !== '' && how !== cost && how.length + you.length > two ? '' : how, you].filter(Boolean).join(' ')
}
function sentencesOf(text: string): string[] {
  const [first, rest] = firstSentence({ text: text })
  return first === '' ? [] : [first, ...(rest === '' || rest === text ? [] : sentencesOf(rest))]
}
const lineOf = ({ run, moment, fate, why = '' }: { run: Century; moment: Moment; fate: Line['fate']; why?: string }): Line =>
  ({ id: keyOf({ run: run, moment: moment }), kind: 'moment', fate: fate, year: moment.year, age: moment.age, text: moment.text, more: more(moment), places: run.events[moment.n].places.slice(0, 2), why: why })

/** What stood in the first version and stands no more, of the same kind and in the same places, not many years away: the same thing on another date. */
function movedFrom({ event, first, happens }: { event: Happening; first: Century; happens: Set<string> }): Happening | undefined {
  return first.events.filter((other) => !happens.has(nameOf(other)) && family(other) === family(event) && other.about === event.about && other.detail === event.detail && other.places.join() === event.places.join() && Math.abs(other.year - event.year) <= 15)
    .sort((a, b) => Math.abs(a.year - event.year) - Math.abs(b.year - event.year))[0]
}

const ends = new Set<EventType>(['conflict-end', 'conflict-cool', 'interstate-end']), global = new Set<EventType>(['pandemic', 'nuclear-use', 'ruin', 'ai', 'slump', 'shortage', 'hazard', 'technology'])
/** Whether a story of a country follows from what people do. A volcano or the last dolphin answers to no war, and is not told as if it did. */
const human = new Set(['politics', 'society', 'economy', 'culture', 'infrastructure', 'conflict', 'energy', 'sport'])
/** Why something happens now that the future did not hold as it was dealt, in a few words: what led to it, or what the event taken out no longer did. */
function reasonOf({ event, moment, taken, dealt, was, before, after }: { event: Happening; moment: Moment; taken: Happening; /** What the first version holds. */ dealt: Set<string>; /** Where the same thing stood in the first version. */ was: Happening | undefined; before: Version; after: Version }): string {
  // What came later than it had is not explained by something that began after the old date.
  const late = was !== undefined && event.year > was.year
  const cause = event.because.map((n) => after.run.events[n]).find((other) => other !== undefined && !dealt.has(nameOf(other)) && !(late && other.year > was.year) && moment.because.some((entry) => entry.n === other.n))
  if (cause) return `because of ${missingOf({ event: cause, words: after.words })} in ${cause.year}`
  if (before.run.stopped !== null && event.year >= before.run.stopped) return 'the history goes on'
  if (was !== undefined && nameOf(was) === nameOf(taken)) return ''
  const instead = `because ${insteadOf({ event: taken, iso3: after.life.iso3, words: after.words })}`
  if (ends.has(event.type)) return ends.has(taken.type) ? instead : taken.type === 'conflict-rise' && taken.about === event.about ? 'because it never grew into a war' : ''
  if (family(event) === family(taken) && event.places.join() === taken.places.join() && event.about !== taken.about) return `in place of ${missingOf({ event: taken, words: before.words })} in ${taken.year}`
  // What happens elsewhere in the world is not put down to what no longer happens at home.
  return global.has(taken.type) || (taken.places.includes(after.life.iso3) && event.places.includes(after.life.iso3)) ? instead : ''
}
/** The reason alone in what stands beside a new line, without its other date, its capital and its full stop. */
const reasonIn = (why: string): string => { const said = why.replace(/^\S+ years? (?:later|earlier) than (?:before|the one you took out)(?:, |\.)/, '').replace(/\.$/, ''); return said.charAt(0).toLowerCase() + said.slice(1) }
/** Whether something new to a life came of what was taken out. */
function follows({ event, taken, version }: { event: Happening; taken: Happening; version: Version }): boolean {
  if (event.type !== 'thread') return true
  const story = version.setup.casts[event.places[0]]?.threads.find((thread) => thread.id === event.about)
  return (story === undefined || human.has(story.kind)) && (global.has(taken.type) || taken.places.includes(version.life.iso3) || event.because.length > 0)
}

/** The end of a fight whose beginning is not on the page says what the fight was over. */
function settled({ line, lines, versions }: { line: Line; lines: Line[]; versions: Version[] }): Line {
  if (line.kind !== 'moment') return line
  const version = versions.findLast(({ run }) => run.events.some((other) => nameOf(other) === line.id)), event = version?.run.events.find((other) => nameOf(other) === line.id)
  if (version === undefined || event === undefined || (event.type !== 'conflict-end' && event.type !== 'conflict-cool')) return line
  const over = localOf({ words: version.words, iso3: event.places[0] }).divides?.[event.about ?? '']?.over
  // What the page has said of this fighting last. After an end, the next fighting is another one.
  const ids = new Set(lines.filter((other) => other.year <= line.year && other.id !== line.id).map(({ id }) => id)), last = version.run.events.findLast((other) => other.n < event.n && ['war-start', 'conflict-rise', 'conflict-start', 'conflict-cool', 'conflict-end'].includes(other.type) && other.places[0] === event.places[0] && ids.has(nameOf(other)))
  const goesOn = last !== undefined && last.type !== 'conflict-end'
  if (over === undefined || (goesOn && last.about === event.about) || line.text.includes(over) || line.more.includes(over)) return line
  return { ...line, more: `${goesOn ? `What was left of it by then was over ${over}.` : [`It had been fought over ${over}.`, `They had been shooting over ${over}.`, `It had begun over ${over}.`][event.year % 3]}${line.more === '' ? '' : ` ${line.more}`}` }
}
/** Said where taking an event out moved nothing of this life. No large button asks for such an event, but an entry and an address can name one. */
export const unmoved = same
/** The first lines of a life: six events, or seven in a long one. What an event taken out undoes stays in its place, struck out; what it did stands under it, and then what comes instead. Only what the future did not hold as it was dealt is new. */
export function linesOf({ versions, most, added = 3 }: { versions: Version[]; most?: number; added?: number }): Line[] {
  const { life, run } = versions[0], dealt = new Set(run.events.map(nameOf))
  const edge = ({ kind, of }: { kind: 'first' | 'last'; of: Life }): Line => ({ id: kind, kind: kind, fate: 'stands', year: of[kind].year, age: of[kind].age, text: kind === 'last' ? of.last.close : of.first.text, more: kind !== 'last' ? of.first.found : of.last.why === 'the record breaks off' ? breaksOff : of.last.others, places: [of.iso3], why: '' })
  // The end that a life had as it was dealt stands over the one it has now.
  const now = versions.at(-1)!.life, ended = versions.length === 1 || endsAlike({ was: life, now: now }) ? undefined : { text: life.last.close, ages: agesOf({ was: life, now: now }) }
  const pair = familyOf({ life: life }), byYear = (a: Line, b: Line): number => a.year - b.year
  const entries = chosen({ version: versions[0], from: life.moments, most: most ?? (life.last.year - life.first.year > 60 ? 6 : 5), beside: pair })
  // Where a stretch of years is still empty, a birth or a death of the family in it is told as well, or else an hour with somebody of this life.
  const stops = [life.first.year, ...[...entries, ...pair].map(({ year }) => year), life.last.year].sort((a, b) => a - b)
  const kin = [...pair, ...stops.slice(1).flatMap((year, k) => (year - stops[k] <= stretch ? [] : life.own.filter((own) => !pair.includes(own) && own.year >= stops[k] + 3 && own.year <= year - 3).sort((a, b) => Number(dear[b.kind] !== undefined) - Number(dear[a.kind] !== undefined) || Math.abs(2 * a.year - year - stops[k]) - Math.abs(2 * b.year - year - stops[k])).slice(0, 1)))]
  let lines = [...entries.map((moment) => lineOf({ run: run, moment: moment, fate: 'stands' })), ...kin.map((own) => ownLine({ life: life, own: own, fate: 'stands' }))].sort(byYear)
  versions.slice(1).forEach((version, k) => {
    const before = versions[k], cut = version.cut!, taken = eventOf({ run: before.run, key: cut.key })!, name = nameOf(taken)
    const told = new Map(version.life.moments.map((moment) => [keyOf({ run: version.run, moment: moment }), moment]))
    const happens = new Set(version.run.events.map(nameOf)), happened = new Set(before.run.events.map(nameOf))
    // What the life held and the century holds no more. What went with the event taken out is struck out as well, where it weighed enough.
    const lost = before.life.moments.filter((moment) => !happens.has(keyOf({ run: before.run, moment: moment })))
    const shown = new Set(lines.map((line) => line.id)), missed = lost.filter((moment) => !shown.has(keyOf({ run: before.run, moment: moment })))
    const struck = [...missed.filter((moment) => keyOf({ run: before.run, moment: moment }) === name), ...missed.filter((moment) => keyOf({ run: before.run, moment: moment }) !== name && moment.size > 1).slice(0, 2)].map((moment) => lineOf({ run: before.run, moment: moment, fate: 'struck' })), instead = new Map(version.life.instead.map(({ of, text }) => [of, text]))
    // Each reason is given once.
    const given = new Set(lines.map((line) => reasonIn(line.why)))
    const goesOn = (event: Happening): boolean => before.run.stopped !== null && event.year >= before.run.stopped
    const whyOf = (moment: Moment): string => {
      const event = version.run.events[moment.n], was = movedFrom({ event: event, first: run, happens: happens }), reason = reasonOf({ event: event, moment: moment, taken: taken, dealt: dealt, was: was, before: before, after: version })
      const years = was && !goesOn(event) ? event.year - was.year : 0, moved = years === 0 ? '' : `${inWords(Math.abs(years))} ${Math.abs(years) === 1 ? 'year' : 'years'} ${years > 0 ? 'later' : 'earlier'} than ${versions.some(({ cut: out }, k) => out !== null && k > 0 && versions[k - 1].run.events.some((other) => other.key === out.key && nameOf(other) === nameOf(was!))) ? 'the one you took out' : 'before'}`
      const said = [moved, given.has(reason) ? '' : reason].filter(Boolean).join(', ')
      given.add(reason)
      return said === '' ? '' : `${capital(said)}.`
    }
    // Somebody of the family who dies in another year, or in none: the old line is struck out, and the new one stands where it falls. A death that the century brought is told even where the page had no line for it.
    const passes = (of: Life): Own[] => of.own.filter((own) => dear[own.kind] !== undefined), then = passes(version.life), was = passes(before.life), has = (list: Own[], own: Own): boolean => list.some((other) => nameOwn(other) === nameOwn(own))
    const undone = was.filter((own) => !has(then, own) && own.year >= cut.year && (shown.has(nameOwn(own)) || sudden({ life: before.life, own: own }))), comes = then.filter((own) => !has(was, own) && (undone.some((other) => other.kind === own.kind) || sudden({ life: version.life, own: own }))).slice(0, 2)
    const mourned = [...undone.filter((own) => !shown.has(nameOwn(own))).slice(0, 2).map((own) => ownLine({ life: before.life, own: own, fate: 'struck' })), ...comes.map((own) => ownLine({ life: version.life, own: own, fate: has(passes(life), own) ? 'stands' : 'fresh' }))]
    // An hour with somebody that falls in another year now is no loss, and is left out.
    const holds = new Set([...[life, before.life].flatMap(passes), ...version.life.own].map(nameOwn))
    const kept = [...lines, ...struck, ...mourned].filter((line) => line.kind !== 'own' || holds.has(line.id)).map((line): Line => {
      if (line.kind === 'own') { const now = version.life.own.find((own) => nameOwn(own) === line.id); return now === undefined ? { ...line, fate: 'struck' } : ownLine({ life: version.life, own: now, fate: has(life.own, now) ? 'stands' : 'fresh' }) }
      if (line.kind !== 'moment') return line
      const now = told.get(line.id)
      if (!happens.has(line.id)) return { ...line, fate: 'struck', why: '', instead: instead.get(line.id) ?? line.instead }
      // Something taken away can come back when more is taken out. It is new only if the future did not hold it at first.
      return now ? { ...lineOf({ run: version.run, moment: now, fate: dealt.has(line.id) ? 'stands' : 'fresh' }), why: dealt.has(line.id) ? '' : line.why } : { ...line, fate: dealt.has(line.id) ? 'stands' : 'fresh' }
    })
    const here = new Set(kept.map((line) => line.id))
    const fresh = version.life.moments.filter((moment) => { const key = keyOf({ run: version.run, moment: moment }); return !dealt.has(key) && !happened.has(key) && !here.has(key) })
    const picked = chosen({ version: version, from: fresh.filter((moment) => follows({ event: version.run.events[moment.n], taken: taken, version: version })), most: added })
    // What the new lines and the last ones speak of is on the page, new or not.
    const wanted = new Set<Moment>(), want = (moment: Moment): void => { if (wanted.has(moment) || here.has(keyOf({ run: version.run, moment: moment }))) return; wanted.add(moment); neededBy({ moment: moment, life: version.life, run: version.run }).forEach(want) }
    const breaks = breakIn({ life: version.life, run: version.run })
    for (const moment of [...picked, ...(breaks === undefined ? [] : [breaks]), ...version.life.moments.filter((other) => version.life.last.about.includes(other.n))]) want(moment)
    const news = [...wanted].sort((a, b) => a.n - b.n).map((moment) => { const isNew = !dealt.has(keyOf({ run: version.run, moment: moment })); return lineOf({ run: version.run, moment: moment, fate: isNew ? 'fresh' : 'stands', why: isNew ? whyOf(moment) : '' }) })
    const year = Math.max(version.life.first.year, Math.min(cut.year, version.life.last.year))
    const { first, rest } = version.change!
    const result: Line = { id: `cut-${cut.key}`, kind: 'cut', fate: 'stands', year: year, age: year - version.life.born, label: withoutSaid({ event: taken, words: version.words }), text: first === '' ? unmoved : first, more: rest, places: [], why: '' }
    // In one year the struck lines come first, then the result, then what is new.
    const order = (line: Line): number => (line.fate === 'struck' ? 0 : line.id === result.id ? 1 : line.kind === 'cut' ? 0 : line.fate === 'fresh' ? 2 : 0)
    lines = [...kept, result, ...news].map((line, at) => ({ line: line, at: at })).sort((a, b) => a.line.year - b.line.year || order(a.line) - order(b.line) || a.at - b.at).map(({ line }) => line)
  })
  const last = versions[versions.length - 1]
  const { after } = last.life, end: Line = { ...edge({ kind: 'last', of: last.life }), ...(ended === undefined ? {} : { was: ended }) }, child = 'dies a child'
  // A life that ends before sixteen is one line, and where it was the one dealt, the life that comes instead opens with its own.
  if (last.life.last.why === child && versions.length === 1) return [end]
  // Whoever dies early still reads what became of the century.
  const rest: Line[] = after === null || after.close.year - end.year < 15 ? [] : [{ id: 'after', kind: 'after', fate: 'stands', year: after.close.year, age: -1, text: after.text, more: after.close.text, places: [last.life.iso3], why: '' }]
  return [edge({ kind: 'first', of: life.last.why === child ? last.life : life }), ...lines.map((line) => settled({ line: line, lines: lines, versions: versions })), end, ...rest]
}

/** Whether a life ends as it did, of the same thing and within two years. Then the last line is not struck out, even where its second sentence has to speak of something else. */
export const endsAlike = ({ was, now }: { was: Life; now: Life }): boolean => was.last.close === now.last.close || (was.last.why === now.last.why && Math.abs(was.last.year - now.last.year) <= (was.last.why === 'dies' ? 2 : 0) && (was.last.why !== 'dies' || (was.fate?.cause === now.fate?.cause && was.fate?.event?.key === now.fate?.event?.key)))
/** Two ages at the end of a life, as they are said under its last line: "71, not 65". */
export function agesOf({ was, now }: { was: Life; now: Life }): string {
  const age = ({ last, stopped, born }: Life): string => (stopped !== null && born >= stopped ? 'never born' : last.why === 'end of the record' ? `${last.age} and alive in ${last.year}` : String(last.age))
  return age(was) === age(now) ? '' : `${capital(age(now))}, not ${age(was)}`
}
/** What ends a life, as an event that can be taken out: an epidemic, a famine, a weapon, the war of that year, by what began it, or what stopped the record itself. */
export function killerOf({ version: { life, run, words } }: { version: Version }): Cut | null {
  const { fate, last: { why } } = life, ruin = run.stopped === null ? undefined : run.events.findLast((other) => (other.type === 'ruin' || other.about === 'escape') && other.year <= run.stopped! && canCut({ event: other }))
  const event = why === 'the record breaks off' ? ruin : why === 'dies' && fate !== null && fate.within ? deadlyIn({ fate: fate, run: run, iso3: life.iso3 }) : undefined
  return event === undefined || !canCut({ event: event }) ? null : { key: event.key, label: missingOf({ event: event, words: words }), year: event.year }
}
/** Whose event killed somebody: the epidemic itself, or what began the war of that year. */
function deadlyIn({ fate, run, iso3 }: { fate: Fate; run: Century; iso3: string }): Happening | undefined {
  const { event, fight: war, year } = fate
  return event ?? (war === null ? undefined : war.open ? eventOf({ run: run, key: openKey({ iso3: iso3, foe: war.foe }) }) : (war.wars.findLast((began) => began.year <= year) ?? war.events[0]))
}
/**
 * How much an event is likely to have cost somebody, on the scale of `changeOf`, read off this century alone before any other has been run: their own death and those of their people,
 * then the years after it without a democracy, at war or hungry. Without it some of these may have come all the same.
 */
function likely({ version }: { version: Version }): (cut: Cut) => number {
  const { run, life, setup } = version, who = { born: life.born, iso3: life.iso3 }, held = heldBy({ who: who, run: run, setup: setup }), killer = killerOf({ version: version })?.key
  const circle = circleOf({ person: who, century: run, setup: setup }).filter(({ fate }) => fate.within && fate.cause !== 'illness' && fate.year <= held.end)
  /** The years from one on that are all in a set. */
  const running = (years: Set<number>, from: number): number => { let year = from; while (years.has(year)) year++; return year - from }
  const unfree = new Set(Array.from({ length: Math.max(0, held.end - held.begin + 1) }, (_, k) => held.begin + k).filter((year) => !held.free.has(year)))
  return (cut) => {
    if (cut.key === killer) return 1000
    const event = eventOf({ run: run, key: cut.key })
    if (event === undefined) return 0
    const { year } = event, begins = Math.max(year, held.begin), theirs = circle.filter(({ fate }) => deadlyIn({ fate: fate, run: run, iso3: life.iso3 })?.key === cut.key).map(({ role }) => (role === 'child' ? 150 : role === 'friend' ? 74 : 96))
    if (!event.places.includes(life.iso3)) return Math.max(5, ...theirs)
    const war = beginnings.has(event.type) ? running(held.war, begins) : 0, hunger = event.type === 'famine' ? running(held.hungry, begins) : 0, lost = held.free.has(begins - 1) ? Math.max(running(unfree, begins), running(unfree, begins + 1)) : 0
    return Math.max(10, ...theirs, war > 1 ? 64 + 6 * Math.min(12, war) : 0, hunger > 0 ? 80 + 8 * hunger : 0, lost > 1 ? 100 + Math.min(50, lost) : 0)
  }
}
/** The events of a page in the order in which they are worked out: the one that is likely to have cost most comes first, since its answer is waited for. */
export function inTurn({ cuts, version }: { cuts: Iterable<Cut>; version: Version }): Cut[] {
  const weighs = likely({ version: version })
  return [...cuts].map((cut) => ({ cut: cut, weight: weighs(cut) })).sort((a, b) => b.weight - a.weight || a.cut.year - b.cut.year).map(({ cut }) => cut)
}
/** The one of these events that is likely to have cost this person most, if it cost them anything. */
function guessed({ cuts, version }: { cuts: Cut[]; version: Version }): Cut | undefined {
  const weighs = likely({ version: version })
  return inTurn({ cuts: cuts, version: version }).find((cut) => weighs(cut) >= felt)
}
/** From so many dead on, an event that did little to this person is asked for all the same. */
const many = 1e5
/**
 * What the large button takes out next: the event that cost this person most, or else everybody most, or none where nobody near or far would feel one of them. `changes` holds what was worked out for each.
 * Until all of them are, it is the best that is known, or else the one that this century alone says has cost them something. Nothing is offered on a mere chance.
 */
export function nextCut({ cuts, changes, version, done = true }: { cuts: Iterable<Cut>; changes: Map<string, Change>; version: Version; done?: boolean }): { cut: Cut; question: string } | null {
  const all = [...cuts], known = all.flatMap((cut) => { const change = changes.get(cut.key); return change === undefined ? [] : [{ cut: cut, ...change }] }), names = version.life.moments.map((moment) => keyOf({ run: version.run, moment: moment }))
  // Between two that cost about as much, the one that takes more of this very life with it says more when it is gone. Three entries and more are a reason to ask by themselves. Nobody is asked to do without a peace for the sake of a better one.
  const taken = ({ gone }: Change): number => names.filter((name) => gone.has(name)).length, worth = (change: Change): number => change.cost + 8 * Math.min(5, taken(change))
  const peace = ({ cut }: { cut: Cut }): boolean => ends.has(eventOf({ run: version.run, key: cut.key })?.type ?? 'ai')
  const most = known.filter((entry) => !peace(entry) && (entry.cost >= felt || (entry.cost > 0 && taken(entry) >= 3))).sort((a, b) => worth(b) - worth(a) || a.cut.year - b.cut.year)[0]?.cut, worst = known.filter(({ weight }) => weight >= felt).sort((a, b) => b.weight - a.weight || a.cut.year - b.cut.year)[0]?.cut
  // Where nothing cost this person much, it is the event that cost other people most. What would only have made this life worse comes last. An answer that the life stays the same is given once, and not twice in a row.
  const others = known.filter(({ spared }) => spared >= many && !stays(version.change)).sort((a, b) => b.spared - a.spared || a.cut.year - b.cut.year)[0]?.cut
  const best = most ?? (done ? others ?? worst : guessed({ cuts: all.filter((cut) => !changes.has(cut.key)), version: version }))
  const event = best && eventOf({ run: version.run, key: best.key })
  return event === undefined ? null : { cut: best!, question: questionOf({ event: event, words: version.words }) }
}
/** The entries of a whole life whose event can be taken out, by their event numbers. Nobody asks for a war without its lull. */
export const cutsIn = ({ version }: { version: Version }): Map<number, Cut> =>
  new Map(version.life.moments.flatMap((moment): [number, Cut][] => { const event = version.run.events[moment.n]; return canCut({ event: event }) && event.type !== 'conflict-cool' ? [[moment.n, { key: event.key, label: moment.label, year: event.year }]] : [] }))
/** The wars that were being fought when a life opens and that began before the record does: they have no entry, and stand beside the first lines. */
export const openIn = ({ version: { life, run, setup, words } }: { version: Version }): Cut[] =>
  fightsOf({ century: run, iso3: life.iso3, setup: setup }).filter((fight) => fight.open && (fight.over ?? run.to) >= life.first.year).flatMap(({ foe }): Cut[] => {
    const key = openKey({ iso3: life.iso3, foe: foe }), event = eventOf({ run: run, key: key })
    return event === undefined ? [] : [{ key: key, label: missingOf({ event: event, words: words }), year: event.year }]
  })
/** What a whole life lost and gained since it was dealt: the entries that no longer happen, each beside what took it away, and what was not on the page before: the numbers of the entries, and the years of what happened in the family. */
export function sinceDealt({ versions }: { versions: Version[] }): { struck: Moment[]; /** What the year of a struck entry holds now. */ instead: Map<Moment, string>; fresh: Set<number>; own: Set<number>; said: { key: string; year: number; label: string; change: Change }[] } {
  const first = versions[0], now = versions[versions.length - 1], happens = new Set(now.run.events.map(nameOf)), stood = new Set(first.life.moments.map((moment) => keyOf({ run: first.run, moment: moment }))), met = new Set<string>()
  const told = new Map(versions.slice(1).flatMap((version) => version.life.instead.map(({ of, text }): [string, string] => [of, text]))), instead = new Map<Moment, string>()
  const struck = versions.slice(0, -1).flatMap((version) => version.life.moments.filter((moment) => { const id = keyOf({ run: version.run, moment: moment }); if (happens.has(id) || met.has(id)) return false; met.add(id); const text = told.get(id); if (text !== undefined) instead.set(moment, text); return true }))
  return {
    instead: instead, struck: struck.filter((moment) => moment.year <= now.life.last.year).sort((a, b) => a.year - b.year), fresh: new Set(now.life.moments.filter((moment) => !stood.has(keyOf({ run: now.run, moment: moment }))).map((moment) => moment.n)),
    own: new Set(now.life.own.filter((own) => !first.life.own.some((other) => other.kind === own.kind && other.year === own.year)).map((own) => own.year)),
    said: versions.slice(1).map((version, k) => ({ key: version.cut!.key, year: version.cut!.year, label: withoutSaid({ event: eventOf({ run: versions[k].run, key: version.cut!.key })!, words: version.words }), change: version.change! })),
  }
}
/** The lines whose event can be taken out. */
export function takeable({ lines, version }: { lines: Line[]; version: Version }): Map<string, Cut> {
  const events = new Map(version.run.events.map((event) => [nameOf(event), event])), labels = new Map(version.life.moments.map((moment) => [keyOf({ run: version.run, moment: moment }), moment.label]))
  return new Map(lines.flatMap((line): [string, Cut][] => { const event = events.get(line.id), label = labels.get(line.id); return line.kind === 'moment' && line.fate !== 'struck' && event && label && canCut({ event: event }) ? [[line.id, { key: event.key, label: label, year: event.year }]] : [] }))
}
