import chosen from '../../../data/century/film-stops.json' with { type: 'json' }
import { inOneLine, linesOf } from '../../../model/century/lines.ts'
import { capital, people } from '../../../model/century/measure.ts'
import { endingOf } from '../../../model/century/notes.ts'
import { seatOf } from '../../../model/century/offices.ts'
import { sentencesOf, settled } from '../../../model/century/revise.ts'
import type { Century, Happening } from '../../../model/century/setup.ts'
import { tellingOf as readingOf } from '../../../model/century/telling-code.ts'
import { whatIf } from '../consequences.ts'
import { saysOf, shownAt, type Opened, type Volume } from '../film.ts'
import { homes } from '../homes.ts'
import { offersOf } from '../offers.ts'
import { bare, marksIn, passagesOf, tellingOf, type Passage } from '../passages.ts'
import { deadOf, endOf, killedOf, type Struck } from '../tolls.ts'
import type { Words } from '../../../model/century/words.ts'

/** A stop of the film that fills the window: a year, where the globe turns, what happens in a few words, and one line of the book. */
export type Shot = {
  /** The event, by the name it keeps when another is taken out. Null for a line of the teller about home. */ key: string | null
  year: number; places: string[]; label: string
  /** The people it killed: 222,000. Empty where the record counts none. */ dead: string
  says: string
  /** The event that is taken out: its words are struck through. */ struck?: true
  /** The dead of a year that the film stands still for, and whether civilisation ends with it. */ great: { dead: number; end: boolean } | null
}
/** Everything the film of one history needs, small enough to sit in its page. */
export type Script = {
  seed: number; /** How the program tells it (told.ts). */ code: string | null; title: string
  /** The town of the teller, its country, and one line on the history. */ town: string; iso3: string; point: [number, number] | null; says: string
  ids: string[]; shades: string; stops: number | null; struck: Struck[]
  /** The people killed in a country in a year, in thousands, where they were more than thirty thousand. */ killed: Struck[]
  /** Everyone alive, by year, in millions. In the year in which civilisation ends, those who are left. */ people: number[]
  /** Where everyone lived the year before civilisation ended: a share for each country. Empty in a century that goes on. */ lived: number[]
  wars: { from: number; to: number; places: [string, string] }[]
  /** One country that has taken another: Beijing, once it holds Taiwan. */ held: { from: number; places: [string, string] }[]
  shots: Shot[]; /** The last sentence of the book. */ last: string
  /** The event that changes this history most, and the question that takes it out. */ cut: { key: string; year: number; asks: string } | null
}

/** How long a line of the program may be to be read at a glance, and one that somebody chose. */
export const longest = 120, longestChosen = 150
/**
 * A stop chosen by hand for a written history (film-stops.json). The sentence names its passage, and the passage its event, of the kind and in the country that `of` gives: no year stands here.
 * `of` is `opening` or `closing` for a sentence of the first or the last page. `label`: the few words over it, where the event's own say too little. `at`: where the globe turns, where that is not the country of the event; `home` is the town of the teller. A sentence that begins with … leaves out how it began.
 */
export type Chosen = { of: string; says: string; label?: string; at?: string }
/** A line that its author wrote for the century without the event that the film takes out, with its year. */
type Instead = { year: number; says: string; label?: string }
const chosenFor = ({ seed }: { seed: number }): { stops: Chosen[]; without: Instead[] } => { const own = (chosen as Record<string, { stops: Chosen[]; without?: Instead[] }>)[seed]; return { stops: own?.stops ?? [], without: own?.without ?? [] } }

/** The words of a passage as they stand once an event is out, in one line. */
const standing = (content: string): string => inOneLine(bare(settled(content))).replace(/\s+/g, ' ')
const leans = /^(He|She|It|They|This|That|These|Those|His|Her|Its|Their|Theirs|Then|But|And|So|Or|Both|One of|Some|In all|In many|The same|Here|There|Of them|Another|The others?|Even|Also|Since|After that|By then|Not|Neither|Nor|Most|Few|Which|Who|What|Whoever)\b/
/**
 * The sentence, or two or three in a row, that says most by itself: it names something, leans on nothing before it, and leaves the figures to the line above it. Null where none of them does.
 */
export const sayingOf = ({ content }: { content: string }): string | null => bestOf({ content: content })?.text ?? null
function bestOf({ content }: { content: string }): { text: string; worth: number } | null {
  const rows = linesOf({ content: settled(content) }).filter(({ voice }) => voice !== 'head').map(({ text }) => sentencesOf(bare(text)).map((sentence) => sentence.trim()))
  let best: { text: string; worth: number } | null = null
  for (const row of rows) for (let from = 0; from < row.length; from++) for (let many = 1; many <= 3 && from + many <= row.length; many++) {
    const text = row.slice(from, from + many).join(' ')
    if (text.length > longest) break
    if (text.length < 24 || !/[.!?]$/.test(text) || (text.match(/[“‘]/g)?.length ?? 0) !== (text.match(/[”]|’(?!\p{L})/gu)?.length ?? 0)) continue
    const worth = (leans.test(text) ? -3 : 0) - (/\d/.test(text) ? 1.6 : 0) + (/\s\p{Lu}\p{Ll}{2}/u.test(text) ? 0.5 : 0) + (from + many === row.length ? 0.6 : 0) + Math.min(1, text.length / 80) - 0.15 * (many - 1)
    if (best === null || worth > best.worth) best = { text: text, worth: worth }
  }
  return best === null || best.worth < -0.4 ? null : best
}

/** Where a history is told: the town, its country and its place on the globe. The country alone where the program tells it. */
function homeOf({ data }: Pick<Volume, 'data'>): { town: string; iso3: string; point: [number, number] | null; says: string } {
  const home = homes[data.book.seed]
  if (home !== undefined) return { town: home.name, iso3: home.iso3, point: home.point, says: home.says }
  const seat = seatOf({ seed: data.book.seed, telling: readingOf({ code: data.book.telling }) }), opening = sentencesOf(standing(data.book.opening)).map((sentence) => sentence.trim())
  let says = opening[0] ?? ''
  for (const sentence of opening.slice(1)) { if (says.length > 60 || says.length + sentence.length > 170) break; says = `${says} ${sentence}` }
  return { town: data.book.by?.split(', ').at(-1) ?? '', iso3: seat.iso3, point: null, says: says }
}

type Told = { run: Century; volume: Volume; words: Words }
const passagesIn = ({ data }: Pick<Volume, 'data'>): Passage[] => data.book.chapters.flatMap((chapter) => passagesOf({ chapter: chapter, notes: data.notes }))
function shotOf({ event, run, volume, words, says, label }: Told & { event: Happening; says: string; label?: string }): Shot {
  const dead = deadOf({ event: event, run: run, book: volume.data.book }), toll = volume.tolls.find((entry) => entry.year === event.year), end = run.stopped === event.year && (event.type === 'ruin' || dead >= 1e9)
  return {
    key: event.key, year: event.year, places: shownAt({ event: event, run: run }).slice(0, 2), label: label ?? capital(saysOf({ event: event, words: words, label: volume.data.notes[event.n]?.label ?? '' })),
    dead: dead < 1000 ? '' : dead >= 1e9 ? killedOf({ dead: dead, left: run.world[event.year - run.from].pop }) : people(dead), says: says,
    great: end || (toll !== undefined && dead >= 1e7) ? { dead: Math.round(dead), end: end } : null,
  }
}

/** Where a chosen sentence begins in a text, and -1 where the text does not hold it. */
const placeOf = ({ says, text }: { says: string; text: string }): number => text.indexOf(says.replace(/^…\s*|…$/g, ''))
/** What a chosen stop stands on: of the events of its kind and country that its passage cites, the one nearest to the sentence. Or in words what the book or the record no longer holds. */
function standsOn({ stop: { of, says }, run, passages }: { stop: Chosen; run: Century; passages: Passage[] }): Happening | string {
  const passage = passages.find(({ content }) => placeOf({ says: says, text: standing(content) }) >= 0)
  if (passage === undefined) return `“${says}” is not in the book any more`
  const at = placeOf({ says: says, text: standing(passage.content) }) + says.length / 2
  const cited = [...passage.content.matchAll(/\{(\d+)\}/g)].flatMap((mark) => { const event = run.events[Number(mark[1])]; return event === undefined ? [] : [{ event: event, far: Math.abs(standing(passage.content.slice(0, mark.index)).length - at) }] })
  const found = cited.filter(({ event }) => `${event.type} ${shownAt({ event: event, run: run })[0] ?? ''}`.trim() === of).sort((a, b) => a.far - b.far)[0]
  return found?.event ?? `“${says}” stands in a passage of ${passage.year} on ${cited.map(({ event }) => `${event.type} ${shownAt({ event: event, run: run })[0] ?? ''}`.trim()).join(', ') || 'no event'}, and not on ${of}`
}
/** The stops chosen by hand for a written history, and in words those that no longer hold: they are left out until somebody mends them. */
export function byHand({ run, volume, words }: Told): { shots: Shot[]; broken: string[] } {
  const passages = passagesIn(volume), { book } = volume.data, home = homeOf(volume), shots: Shot[] = [], broken: string[] = []
  for (const stop of chosenFor({ seed: run.seed }).stops) {
    const { of, says, label, at } = stop, seen = at === 'home' ? home.iso3 : at
    if (of === 'opening' || of === 'closing') {
      const page = of === 'opening' ? book.opening : book.closing.join(' ')
      if (placeOf({ says: says, text: standing(page) }) < 0) broken.push(`“${says}” is not in the ${of} of the book any more`)
      else shots.push({ key: null, year: of === 'opening' ? run.from : (run.stopped ?? run.to), places: [home.iso3], label: label ?? home.town, dead: '', says: says, great: null })
      continue
    }
    const event = standsOn({ stop: stop, run: run, passages: passages })
    if (typeof event === 'string') { broken.push(event); continue }
    const shot = shotOf({ event: event, run: run, volume: volume, words: words, says: says, label: label }), again = shots.some(({ key }) => key === event.key)
    // The dead of an event are counted once, and the film stands still for them once. The sentences after it follow alone.
    shots.push({ ...shot, ...(again ? { label: label ?? (at === 'home' ? home.town : ''), dead: '', great: null } : {}), ...(seen === undefined ? {} : { places: [seen] }), ...(at === 'home' && shot.great === null ? { dead: '' } : {}) })
  }
  const late = shots.findIndex((shot, k) => k > 0 && shot.year < shots[k - 1].year)
  if (late > 0) broken.push(`“${shots[late].says}” tells of ${shots[late].year}, and stands after a stop of ${shots[late - 1].year}`)
  return { shots: shots.sort((a, b) => a.year - b.year), broken: broken }
}

const kind = new Set<string>(['technology', 'conflict-end', 'democracy-rises', 'interstate-end', 'milestone', 'treaty', 'thread', 'ai'])
/** The most stops of a film whose stops nobody chose, how many it has before a line of the program is good enough, and the least years between two of them. */
const most = 11, few = 7, room = 2
/** The stops of a history told by the program: its three deadliest events, the first and the last thing at the teller's home, something good, and what weighs most of the rest. `known` are those that stand already. */
function byWeight({ run, volume, words, from = 2026, known = [], count = most, home: atHome = true }: Told & { from?: number; known?: Shot[]; count?: number; home?: boolean }): Shot[] {
  const passages = passagesIn(volume).filter((passage) => passage.year >= from), kept = [...known], home = homeOf(volume)
  const far = (year: number): boolean => kept.every((shot) => Math.abs(shot.year - year) >= room)
  const put = ({ event, strict = false }: { event: Happening; /** Only with words of the book. */ strict?: boolean }): boolean => {
    if (event.year < from || !far(event.year) || kept.some((shot) => shot.key === event.key)) return false
    const passage = tellingOf({ passages: passages, n: event.n, year: event.year }), said = passage === undefined ? null : sayingOf({ content: passage.content }), beat = volume.film.find((entry) => entry.n === event.n)
    const taken = said !== null && kept.some((shot) => shot.says === said) ? null : said
    if (taken === null && (strict || beat === undefined)) return false
    const shot = shotOf({ event: event, run: run, volume: volume, words: words, says: taken ?? beat!.line })
    // The line of the program says what the few words over it would say: the place alone stands there.
    kept.push(taken === null ? { ...shot, label: event.type === 'pandemic' || event.type === 'ai' ? '' : capital(words.names[shot.places[0]] ?? ''), dead: '' } : shot)
    return true
  }
  const beats = [...volume.film].sort((a, b) => a.rank - b.rank).map((beat) => run.events[beat.n])
  for (const event of beats.slice(0, 3)) put({ event: event })
  if (atHome) {
    const own = passages.filter((passage) => passage.kind === 'return' && passage.year < 2099).flatMap((passage) => { const best = bestOf({ content: passage.content }); return best === null ? [] : [{ year: passage.year, ...best }] })
    // Of the first three and of the last three, the one that says most.
    for (const some of [own.slice(0, 3), own.slice(3).slice(-3)]) {
      const line = some.filter(({ year }) => far(year)).sort((a, b) => b.worth - a.worth)[0]
      if (line !== undefined) kept.push({ key: null, year: line.year, places: [home.iso3], label: home.town, dead: '', says: line.text, great: null })
    }
  }
  const good = passages.flatMap((passage) => marksIn(passage.content).slice(0, 1).map((n) => run.events[n])).filter((event) => event !== undefined && kind.has(event.type) && event.detail !== 'known' && event.type !== 'ai')
  let glad = 0
  for (const event of good) if (glad < 2 && put({ event: event, strict: true })) glad++
  for (const event of beats.slice(3)) if (kept.length < known.length + count && kept.filter((shot) => shot.places[0] === shownAt({ event: event, run: run })[0]).length < 2) put({ event: event, strict: true })
  for (const event of beats.slice(3)) if (kept.length < known.length + few) put({ event: event })
  return kept.filter((shot) => !known.includes(shot)).sort((a, b) => a.year - b.year)
}

/** The last sentence of a book. A short one takes the one before it along. */
export function lastOf({ closing }: { closing: string[] }): string {
  const all = linesOf({ content: settled(closing.at(-1) ?? '') }).flatMap(({ text }) => sentencesOf(bare(text)).map((sentence) => sentence.trim())).filter((sentence) => sentence !== '')
  let last = all.at(-1) ?? ''
  for (const sentence of all.slice(0, -1).reverse()) { if (last.length >= 40 || last.length + sentence.length > longest) break; last = `${sentence} ${last}` }
  return last
}

/** What every film holds, whichever stops it makes. */
function worldOf({ run, volume }: Told): Pick<Script, 'ids' | 'shades' | 'stops' | 'struck' | 'killed' | 'people' | 'lived' | 'wars' | 'held'> {
  const n = run.ids.length, until = run.stopped ?? run.to, { pop, killed } = run.series, before = run.stopped === null ? 0 : (run.stopped - 1 - run.from) * n, everyone = run.ids.reduce((sum, _, i) => sum + pop[before + i], 0)
  return {
    ids: run.ids, shades: volume.data.shades, stops: run.stopped, struck: volume.struck,
    killed: Array.from({ length: (until - run.from + (run.stopped === null ? 1 : 0)) * n }, (_, row) => row).flatMap((row): Struck[] => (killed[row] < 3e4 ? [] : [[Math.floor(row / n), row % n, Math.round(killed[row] / 1000)]])),
    people: run.world.slice(0, until - run.from + 1).map((now) => Math.round(now.pop / 1e6)), lived: run.stopped === null ? [] : run.ids.map((_, i) => Number((pop[before + i] / everyone).toFixed(5))),
    wars: run.events.filter((event) => (event.type === 'interstate-war' || event.type === 'interstate-rise') && event.places.length > 1).map((event) => ({ from: event.year, to: endOf({ run: run, war: event })?.year ?? until, places: [event.places[0], event.places[1]] })),
    held: run.events.flatMap((event) => { const ending = endingOf({ event: event }); return ending?.how === 'taken' ? [{ from: event.year, places: [ending.winner, ending.loser] as [string, string] }] : [] }),
  }
}

/** The film of a history. */
export function scriptOf({ run, opened, words }: { run: Century; opened: Opened; words: Words }): Script {
  const { volume } = opened, { data } = volume, told: Told = { run: run, volume: volume, words: words }, hand = byHand(told).shots
  const cut = offersOf({ ...opened, passages: passagesIn(volume) })[0]
  return {
    seed: run.seed, code: data.book.telling ?? null, title: bare(data.book.title), ...homeOf(volume), ...worldOf(told),
    shots: hand.length > 0 ? hand : byWeight(told), last: lastOf({ closing: data.book.closing }),
    cut: cut === undefined ? null : { key: cut.cut.key, year: cut.cut.year, asks: whatIf({ type: cut.type, year: cut.cut.year, label: cut.cut.label }) },
  }
}

/** The film of the same history without the event that changes it most: the same stops up to its year, the event struck out, and then what comes instead. */
export function without({ script, whole, run, volume, words }: { script: Script; whole: Century; /** The century without it, and its book. */ run: Century; volume: Volume; words: Words }): Script {
  const cut = script.cut!, told: Told = { run: run, volume: volume, words: words }, text = [...passagesIn(volume).map((passage) => passage.content), ...volume.data.book.closing].map(standing).join(' ')
  const root = whole.events.find((event) => event.key === cut.key)!, own = script.shots.find((shot) => shot.key === cut.key)
  const gone: Shot = { ...(own ?? shotOf({ event: root, run: whole, volume: { ...volume, tolls: [] }, words: words, says: '' })), struck: true, great: null }
  const written = chosenFor({ seed: run.seed }).without.filter((line) => placeOf({ says: line.says, text: text }) >= 0).map((line): Shot => ({ key: null, year: line.year, places: [script.iso3], label: line.label ?? script.town, dead: '', says: line.says, great: null }))
  const there = new Map(run.events.map((event) => [event.key, event]))
  const stay = script.shots.filter((shot) => shot.year > cut.year).flatMap((shot, k, later): Shot[] => {
    const event = shot.key === null ? undefined : there.get(shot.key)
    if (event === undefined || placeOf({ says: shot.says, text: text }) < 0) return []
    const now = shotOf({ event: event, run: run, volume: volume, words: words, says: shot.says, label: shot.label })
    return [{ ...now, places: shot.places, dead: shot.dead === '' ? '' : now.dead, ...(later.slice(0, k).some(({ key }) => key === shot.key) ? { dead: '', great: null } : {}) }]
  })
  const known = [...stay, ...written].sort((a, b) => a.year - b.year)
  // What a narrator wrote stands by itself. Where the program tells it, the program chooses again.
  const fresh = script.code === null ? [] : byWeight({ ...told, from: cut.year + 1, known: known, count: Math.max(2, 8 - known.length) })
  return { ...script, ...worldOf(told), shots: [...script.shots.filter((shot) => shot.year < cut.year || (shot.year === cut.year && shot.key !== cut.key)), gone, ...[...known, ...fresh].sort((a, b) => a.year - b.year)], last: lastOf({ closing: volume.data.book.closing }) }
}
