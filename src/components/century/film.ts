import lines from '../../data/century/film-lines.json' with { type: 'json' }
import { today } from '../../model/century/clock.ts'
import { capital, inWords, lossOf, people, weigh } from '../../model/century/measure.ts'
import type { Hinge } from '../../model/century/hinge.ts'
import { endingOf } from '../../model/century/notes.ts'
import type { Century, Happening } from '../../model/century/setup.ts'
import { cited, unpack, type BookData } from '../../model/century/telling.ts'
import type { Words } from '../../model/century/words.ts'
import { crowdsOf } from './pictures/tones.ts'
import { bare, passagesOf, tellingOf } from './passages.ts'
import { deadOf, endOf, felledBy, longWarsOf, struckIn, tollsOf, type LongWar, type Struck, type Toll } from './tolls.ts'

/** A history, its great years of death, its long wars, and its film. */
export type Volume = {
  data: BookData; tolls: Toll[]; wars: LongWar[]; film: Beat[]
  /** The events of the text, by the number of their notes: in a few words each, and how many each of them killed where the record counts them. */ cores: Record<string, Core>
  /** The people alive at each grade of life, year by year, in billions. */ crowds: number[][]
  /** The countries that lost more than two in a thousand of their people in a year. */ struck: Struck[]
}
/** An event in a few words. `dead` is its own dead, and `long` whether they fell over several years. `ring`: the people a ring on the globe stands for, which for a civil war are those killed in the country in that year. */
export type Core = { says: string; dead: number; long: boolean; ring: number; /** For an act of one side of a quarrel: what that side is, and in which country. */ who?: string }
/** A history written in full, as its page opens it: with the events whose absence would have changed the most lives. */
export type Opened = { volume: Volume; /** The events that change it most, and the people each of them killed. */ hinges: (Hinge & { own: number })[]; /** Whether it was luck, where it was worked out beforehand (lucks.ts): by the event, how many fewer people are killed without it each time. */ lucks: Record<string, number[]> }
export function volumeOf({ run, data, words }: { run: Century; data: BookData; words: Words }): Volume {
  const tolls = tollsOf({ run: run, book: data.book })
  const core = (n: number): Core => { const event = run.events[n], dead = deadOf({ event: event, run: run, book: data.book }); return { says: saysOf({ event: event, words: words, label: data.notes[n].label }), dead: Math.round(dead), long: event.type === 'famine' || event.type === 'epidemic' || event.type.startsWith('interstate'), ring: event.type === 'epidemic' ? 0 : felledBy({ event: event, run: run, dead: dead }), ...(event.type === 'move' ? { who: whoOf({ event: event, words: words }) } : {}) } }
  return {
    data: data, tolls: tolls, wars: longWarsOf({ run: run, tolls: tolls }), film: filmOf({ run: run, data: data, words: words }), cores: Object.fromEntries(cited({ book: data.book }).filter((n) => data.notes[n]).map((n) => [n, core(n)])),
    crowds: crowdsOf({ bytes: unpack({ text: data.shades }), pop: run.series.pop, count: run.ids.length, stops: data.stops }), struck: struckIn({ run: run }),
  }
}

/** Who acts in a quarrel, for somebody who has never heard the name: "an armed group in Angola", or the country alone where the name says what it is, as "the army" does. */
function whoOf({ event, words }: { event: Happening; words: Words }): string {
  const band = words.actors[event.actors?.[0] ?? '']?.band
  return `${band === undefined ? '' : `${/^[aeiou]/.test(band) ? 'an' : 'a'} ${band} `}in ${words.names[event.places[0]] ?? event.places[0]}`
}

/** An event the film stops at: where, and the line it shows there. The heavy ones hold it longer. */
export type Beat = {
  n: number; year: number; places: string[]; /** The event in one short sentence, without its year. */ line: string; heavy: boolean; /** Its place among them all, 0 for the heaviest. */ rank: number
  /** The same as a clause: "a famine kills 1.6 million people in Nigeria in 2030". */ says: string; /** How rare and how large it is, whoever it killed. */ weight: number
  /** What the book says there, in a sentence or two of its author's (film-lines.json); null where none of them stands by itself, and in a history told by the program. */ told: string | null
}
/** A place in the film: reached after `at` seconds and held for `hold`. */
export type Stop = { at: number; hold: number; year: number; places: string[]; beat: Beat | null }

const short = ({ iso3, words }: { iso3: string; words: Words }): string => (iso3 === 'COD' ? 'DR\u00a0Congo' : (words.names[iso3] ?? iso3))
/** A few words for an event, to stand beside the globe. */
export function saysOf({ event, words, label }: { event: Happening; words: Words; label: string }): string {
  const [a, b] = event.places.map((iso3) => short({ iso3: iso3, words: words }))
  switch (event.type) {
    case 'nuclear-use': return 'Nuclear weapons'
    case 'pandemic': return 'A pandemic'
    case 'ruin': return 'A machine escapes control'
    case 'ai': return event.about === 'escape' ? 'A machine escapes control' : event.about === 'robots' ? 'A billion robots' : 'Machines do the desk work'
    case 'takeover': return `A small group seizes ${a} with the help of AI`
    case 'interstate-war': case 'interstate-rise': return `${capital(a)} and ${b}: war`
    case 'interstate-end': {
      const ending = endingOf({ event: event }), [winner, loser] = [ending?.winner, ending?.loser].map((iso3) => (iso3 ? short({ iso3: iso3, words: words }) : ''))
      return ending?.how === 'taken' ? 'Beijing takes Taiwan' : ending?.how === 'ousted' ? `${capital(winner)} topples the government of ${loser}` : ending?.how === 'won' ? `${capital(winner)} beats ${loser}` : label
    }
    case 'conflict-rise': case 'war-start': return `${capital(a)}: civil war`
    case 'famine': return `${capital(a)}: famine`
    case 'hazard': return label.replace(/, .*$/, '')
    case 'coup': return `${capital(a)}: coup`
    case 'uprising': return `${capital(a)}: uprising`
    case 'conflict-start': return `${capital(a)}: fighting`
    case 'clash': return `${capital(a)} and ${b}: fighting`
    default: return label
  }
}

/** An event of the film as a clause of a plain sentence, with its year. */
function clauseOf({ event, dead, end, words, label }: { event: Happening; dead: number; /** The end of a war that had a winner. */ end: Happening | null; words: Words; label: string }): string {
  const [a, b] = event.places.map((iso3) => (iso3 === 'COD' ? 'DR\u00a0Congo' : (words.names[iso3] ?? iso3))), year = event.year, toll = dead >= 1000 ? people(dead) : null
  const won = end === null ? null : saysOf({ event: end, words: words, label: '' }), after = won === null ? (toll === null ? '' : `, and ${toll} people are killed`) : `, and ${/^(The |Beijing)/.test(won) ? won.replace(/^The /, 'the ') : won}`
  switch (event.type) {
    case 'nuclear-use': return `nuclear weapons are used between ${a} and ${b} in ${year}${toll === null ? '' : `, and ${toll} people die`}`
    case 'pandemic': return `${event.about === 'engineered' ? 'a pandemic made by people' : 'a pandemic'} kills ${people(dead)} people in ${year}`
    case 'ruin': case 'ai': return event.type === 'ruin' || event.about === 'escape' ? `an AI escapes control in ${year}${toll === null ? '' : `, and ${toll} people die`}` : event.about === 'robots' ? `the billionth robot goes to work in ${year}` : `machines learn the work of a desk in ${year}`
    case 'takeover': return `a small group seizes ${a} with the help of AI in ${year}`
    case 'interstate-war': case 'interstate-rise': return `${a} and ${b} go to war in ${year}${after}`
    case 'interstate-end': return `${saysOf({ event: event, words: words, label: label }).replace(/^The /, 'the ')} in ${year}`
    case 'conflict-rise': case 'war-start': return `civil war comes to ${a} in ${year}`
    case 'famine': return `a famine ${toll === null ? 'comes to' : `kills ${toll} people in`} ${a} in ${year}`
    case 'hazard': {
      const plain = label.replace(/, .*$/, '').replace(/^(Marmara|Yangtze) /, '')
      return `${/^[AEae]/.test(plain) ? 'an' : 'a'} ${plain.charAt(0).toLowerCase()}${plain.slice(1)} ${toll === null ? 'comes' : `kills ${toll} people`} in ${year}`
    }
    case 'coup': return `the army takes power in ${a} in ${year}`
    case 'uprising': return `${a} rises against its government in ${year}`
    case 'shortage': return event.detail === 'harvest' ? `harvests fail around the world in ${year}` : `the world runs short in ${year}: ${label.charAt(0).toLowerCase()}${label.slice(1)}`
    default: return `${label.charAt(0).toLowerCase()}${label.slice(1)}, in ${year}`
  }
}
/** The most words in the line under the globe. */
export const mostWords = 12
/** An event as one short sentence for the line under the globe while the film runs: the year stands beside it, and the text of the book stays still. */
function lineOf({ event, dead, here, end, words, label }: { event: Happening; dead: number; /** Where a sickness of the whole world killed most, and how many. */ here: { iso3: string; dead: number } | null; end: Happening | null; words: Words; label: string }): string {
  const [a, b] = event.places.map((iso3) => short({ iso3: iso3, words: words })), toll = dead >= 1000 ? people(dead) : null, both = `${capital(a ?? '')} and ${b}`
  /** The fullest of several sentences that keeps to its length. */
  const first = (...all: string[]): string => all.find((text) => text.split(/\s+/).length <= mostWords) ?? all[all.length - 1]
  const said = (text: string): string => `${capital(text)}.`
  switch (event.type) {
    case 'nuclear-use': return toll === null ? `${both} use nuclear weapons.` : first(`${both} use nuclear weapons. ${toll} people die.`, `${both} use nuclear weapons. ${toll} die.`)
    case 'pandemic': {
      const kind = event.about === 'engineered' ? 'A pandemic made by people' : 'A pandemic', where = here === null || here.dead < 1000 ? '' : `, ${people(here.dead)} of them in ${short({ iso3: here.iso3, words: words })}`
      return first(`${kind} kills ${people(dead)} people${where}.`, `${kind} kills ${people(dead)}${where.replace(' of them', '')}.`, `${kind} kills ${people(dead)} people.`)
    }
    case 'ruin': return `An AI escapes human control.${toll === null ? '' : ` ${toll} people die.`}`
    case 'ai': return event.about === 'escape' ? `An AI escapes human control.${toll === null ? '' : ` ${toll} people die.`}` : event.about === 'robots' ? 'The billionth robot goes to work.' : 'Machines learn the work of a desk.'
    case 'takeover': return `A small group seizes ${a} with the help of AI.`
    case 'interstate-war': case 'interstate-rise': {
      if (end !== null) { const won = saysOf({ event: end, words: words, label: '' }); return first(`${both} go to war, and ${won.replace(/^The /, 'the ')}.`, said(won)) }
      return toll === null ? `${both} go to war.` : first(`${both} go to war, and ${toll} people die.`, `${both} go to war. ${toll} die.`, `${both} go to war.`)
    }
    case 'conflict-rise': case 'war-start': return `Civil war comes to ${a}.`
    case 'conflict-start': return `Fighting starts in ${a}.`
    case 'clash': return `${both} fight.`
    case 'famine': return toll === null ? `A famine comes to ${a}.` : `A famine kills ${toll} people in ${a}.`
    case 'hazard': return said(clauseOf({ event: event, dead: dead, end: null, words: words, label: label }).replace(` in ${event.year}`, ''))
    case 'coup': return `The army takes power in ${a}.`
    case 'uprising': return `${capital(a)} rises against its government.`
    case 'shortage': return event.detail === 'harvest' ? 'Harvests fail around the world.' : `There is a ${label.charAt(0).toLowerCase()}${label.slice(1)}.`
    default: return said(saysOf({ event: event, words: words, label: label }))
  }
}
/** What nearly every future holds sets none of them apart. */
const common = /^(the billionth robot|machines learn)/
/** What happens in a history, in one plain line for somebody who has not read it: its worst year, or else the rarest thing its film holds. */
export function plainOf({ data, tolls, film }: Pick<Volume, 'data' | 'tolls' | 'film'>): string {
  const worst = [...tolls].sort((a, b) => b.dead - a.dead)[0]
  if (data.stops !== null && worst !== undefined) { const said = people(worst.dead), whole = /^(\d+) (billion|million)$/.exec(said); return `In this future ${whole && Number(whole[1]) <= 20 ? `${inWords(Number(whole[1]))} ${whole[2]}` : said} people die in ${worst.year}.` }
  const beat = (worst && film.find((entry) => entry.year === worst.year && entry.rank < 5)) ?? [...film].filter((entry) => !common.test(entry.says)).sort((a, b) => b.weight - a.weight)[0]
  return beat === undefined ? 'In this future no year stands out.' : `In this future ${beat.says}.`
}

/** The passages without what an event taken out has struck, in one line. */
const standing = (content: string): string => bare(content).replace(/\[-[^]*?-\]|\[\+|\+\]/g, '').replace(/\s+/g, ' ')
/**
 * The words of the book under the line of the film. They were chosen by hand, each read alone under its event: src/data/century/film-lines.json names the kind of event and its first country.
 * An event that has none there shows none, and so does one whose passage no longer holds the words.
 */
export function quoteOf({ seed, event, content }: { seed: number; event: Pick<Happening, 'type' | 'places'>; content: string }): string | null {
  const text = standing(content)
  return ((lines as Record<string, { of: string; says: string }[]>)[seed] ?? []).find(({ of, says }) => of === `${event.type} ${event.places[0]}` && text.includes(says))?.says ?? null
}

/** Where an event is shown: a war that was won where it was lost, and a sickness of the whole world where it killed most. */
export function shownAt({ event, run }: { event: Happening; run: Century }): string[] {
  const ending = endingOf({ event: event }), n = run.ids.length, row = (event.year - run.from) * n
  if (ending !== null && ending.winner !== null) return [ending.loser, ending.winner]
  return event.places.length > 0 || event.type !== 'pandemic' ? event.places : [run.ids[run.ids.reduce((best, _, i) => (run.series.killed[row + i] > run.series.killed[row + best] ? i : best), 0)]]
}

/** Endings that weigh as much as the war itself: a capital or a country falls. */
const falls = new Set<string>(['ousted', 'taken'])
/** The events of a book that its film names: the four or five that weigh most, the dead first, and some between them, never two within a breath. */
export function filmOf({ run, data, words }: { run: Century; data: BookData; words: Words }): Beat[] {
  const n = run.ids.length
  const told = new Set([...data.scenes.map((scene) => scene.n), ...Object.values(data.notes).filter((note) => note.type === 'pandemic' && cited({ book: data.book }).includes(note.n)).map((note) => note.n)])
  const all = [...told].flatMap((mark) => {
    const event = { ...run.events[mark], places: shownAt({ event: run.events[mark], run: run }) }
    if (event.detail === 'known' || event.places.length === 0) return []
    const dead = deadOf({ event: event, run: run, book: data.book })
    return [{ event: event, dead: dead, label: data.notes[mark].label, weight: dead >= 1e5 ? 1000 * Math.log10(dead) : weigh({ event: event, century: run }) * (falls.has(endingOf({ event: event })?.how ?? '') ? 2 : 1) }]
  }).sort((a, b) => b.weight - a.weight)
  const kept: Beat[] = []
  const passages = data.book.author === 'claude' ? data.book.chapters.flatMap((chapter) => passagesOf({ chapter: chapter, notes: data.notes })) : []
  const toldOf = (event: Happening): string | null => { const passage = tellingOf({ passages: passages, n: event.n, year: event.year }); return passage === undefined ? null : quoteOf({ seed: run.seed, event: event, content: passage.content }) }
  const take = ({ most, apart, heavy }: { most: number; apart: number; heavy: boolean }): void => {
    let left = most
    for (const { event, dead, label } of all) {
      if (left === 0) return
      if (kept.some((beat) => Math.abs(beat.year - event.year) < apart) || (!heavy && kept.filter((beat) => beat.places[0] === event.places[0]).length >= 2)) continue
      // A sickness of the whole world has no place: the line says why the globe turns to this one.
      const here = event.type === 'pandemic' ? { iso3: event.places[0], dead: run.series.killed[(event.year - run.from) * n + run.ids.indexOf(event.places[0])] } : null
      // A war won too soon after it began for the film to stop there again.
      const end = event.type === 'interstate-war' || event.type === 'interstate-rise' ? endOf({ run: run, war: event }) : undefined
      const winner = end !== undefined && (endingOf({ event: end })?.winner ?? null) !== null && end.year - event.year < apart ? end : null
      kept.push({ n: event.n, year: event.year, places: event.places.slice(0, 2), line: lineOf({ event: event, dead: dead, here: here, end: winner, words: words, label: label }), says: clauseOf({ event: event, dead: dead, end: winner, words: words, label: label }), weight: weigh({ event: event, century: run }), told: toldOf(event), heavy: heavy, rank: kept.length })
      left -= 1
    }
  }
  take({ most: 5, apart: 2, heavy: true })
  take({ most: 7, apart: 4, heavy: false })
  return kept.sort((a, b) => a.year - b.year)
}

/** Seconds the film rests at an event: longest at the four heaviest, and long enough everywhere to read its line, and longer where a sentence of the book stands under it. */
const rests = { great: 3.6, heavy: 2.8, light: 2.4, told: 1.6 } as const
/** Seconds the film takes from one event to the next, however many quiet years lie between: the time the globe needs to turn. */
const quiet = { least: 0.6, most: 1.1, years: 25 } as const
/** The film of the first page, where nobody asked for it and it plays by itself: it opens on the first thing that happens and has passed 2050 within ten seconds, so it stops at two events before that year and at four after it, those that weigh most. */
export function tourOf({ beats, stops }: { beats: Beat[]; stops: number | null }): Stop[] {
  const ranked = [...beats].sort((a, b) => a.rank - b.rank), early = ranked.filter((beat) => beat.year < 2050).slice(0, 2), late = ranked.filter((beat) => beat.year >= 2050).slice(0, 4), until = stops ?? 2100
  const reel: Stop[] = []
  for (const beat of [...early, ...late].sort((a, b) => a.year - b.year)) { const last = reel.at(-1); reel.push({ at: last === undefined ? 0 : last.at + last.hold + 1.3, hold: 3.4, year: beat.year, places: beat.places, beat: beat }) }
  const last = reel.at(-1)
  if (last === undefined) return [{ at: 0, hold: 1, year: today, places: [], beat: null }, { at: 8, hold: 0, year: until, places: [], beat: null }]
  return last.year === until ? reel : [...reel, { at: last.at + last.hold + 1.3, hold: 0, year: until, places: last.places, beat: null }]
}
/** The film as a line of stops: it begins at home, runs fast through the quiet years, rests at each event, and ends at home, or in the year the record stops. */
export function reelOf({ beats, home, stops }: { beats: Beat[]; home: string[]; stops: number | null }): Stop[] {
  const until = stops ?? 2100
  const reel: Stop[] = [{ at: 0, hold: 1, year: today, places: home, beat: null }]
  const add = (stop: Omit<Stop, 'at'>): void => {
    const last = reel[reel.length - 1], years = stop.year - last.year
    reel.push({ ...stop, at: last.at + last.hold + Math.min(quiet.most, Math.max(quiet.least, years / quiet.years)) })
  }
  for (const beat of beats) add({ hold: (beat.rank < 4 ? rests.great : beat.heavy ? rests.heavy : rests.light) + (beat.told === null ? 0 : rests.told), year: beat.year, places: beat.places, beat: beat })
  // A century that breaks off rests on its last year.
  if (reel[reel.length - 1].year === until) reel[reel.length - 1].hold += 1
  else add({ hold: 0, year: until, places: home, beat: null })
  return reel
}
