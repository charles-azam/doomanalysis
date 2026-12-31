import { people } from './book.ts'
import { knownFight } from './life-fights.ts'
import * as lines from './life-lines.ts'
import { aged, inWords, whenAged, yearsOf, type Line, type Reader } from './life-lines.ts'
import * as tell_ from './life-news.ts'
import { ownOf, type Shared } from './life-own.ts'
import { winter } from './life-places.ts'
import { isWar, type beforeBomb, type Catastrophe, type Famine, type Fight, type Reason, type Relief } from './life-record.ts'
import type { Strike } from './life-strike.ts'
import { governed } from './life-heads.ts'
import { heard, join, mapWays, none, waysIn, waysOf, type Lands, type Ways } from './life-share.ts'
import { disasterNamed } from './life-ask.ts'
import { endingOf } from './notes.ts'
import type { Why } from './why-fight.ts'
import type { Happening } from './setup.ts'
import { disasterTold, type Words } from './words.ts'

export { inWords, yearsOf } from './life-lines.ts'

/** One way to tell an event: what happened, then how it went. */
export type Version = { text: string; how?: string }
/**
 * What a moment says. Several ways are offered, the country's own first, and the life takes one of which it has not used a sentence yet.
 * `then` and `you` are lists of short sentences: one from each list is said, in this order. Those of `you` are dealt out among the countries.
 */
export type Said = { told: Version[][]; /** An empty one in a row says that the row may be left out, for a reader who has read all of it. */ then: string[][]; you: Ways[]; /** Whether the general ways take a turn before the country's own ones are used up. */ mixed: boolean }
export type Scene = {
  event: Happening; words: Words; iso3: string; place: string; reader: Reader; lands: Lands
  /** Whether it happened in the reader's country, in a country beside it, or to the world. */
  where: 'here' | 'near' | 'world'
  /** Which of its kind it is in this life, counted from 1, and whether an earlier one was over the same matter or with the same state. */
  nth: number; same: boolean
  /** The fight it belongs to, and how near it comes: fought where the reader lives, coming by air, or a long way off. */
  fight: Fight | null; home: 'here' | 'air' | 'away'
  /** Whether the two states have a border on land. */
  border: boolean
  /** Why two states fight, in a sentence, where the record says it. */
  why: Why | null
  /** All that the life has said before. */
  told: string
  /** Where a war at home ends that had shrunk or come back in between: what it had done since. */
  course: string[]
  /** Where a war at home begins: the year since which there had been fighting in part of the country, if that was some years before. */
  smouldered: number | null
  /** Who used the nuclear weapons, and how many they were. */
  weapons: Strike | null
  /** Whether the reader lived through what is told: somebody can die in the year of an entry, or in the later years of a war or a famine that it tells whole. */
  came: boolean
  /** Whether nobody shoots at home in the year after it. */
  still: boolean
  /** When the fight that ends here began, in words. */
  since: string[]
  /** The powers that came in on the side of a country attacked, and that country. */
  allies: string[]; friend: string | null
  /** The year in which the same matter had been settled before, or the same disaster had come. */
  settled: number | null
  /** Whether another fight goes on where one ends. */
  other: boolean
  /** At the beginning of a war at home: for how many years it had been only fighting in part of the country, whether there had been no shot since the year in `settled`, and whether an earlier war was under way when the count of them begins. */
  rested: number; unbroken: boolean; opened: boolean
  /** The catastrophe it is, if it is one, and whether one is so near that nothing light belongs here. */
  grave: Catastrophe | null; hushed: boolean
  /** The famine it is, with the share of the reader's country that lived through the years of it that the reader knew, and whether those were all of them. */
  hunger: { famine: Famine; lived: number; whole: boolean } | null
  /** Whether a war at home reaches most people of the country, and not only some districts. */
  wide: boolean
  /** Whether nuclear weapons have been used before in this record, and what the two were in when they were used now. */
  before: boolean; brought: ReturnType<typeof beforeBomb>['kind']
  /** The share of the reader's country that lived through the year. */
  spared: number
  /** How far back a count goes: a life, or for somebody older than the record, the record. */
  within: string
  /** Whether this is the event by which the country stops being a democracy, or becomes one. */
  crossed: boolean
}

export const dollars = (value: number): string => `$${value < 10 ? value.toFixed(1).replace(/\.0$/, '') : Math.round(value).toLocaleString('en-US')}`
export const capital = (text: string): string => (text ? text[0].toUpperCase() + text.slice(1) : text)
const bare = (text: string): string => text.trim().replace(/[.;]\s*$/, '')
const low = (text: string): string => (/^(The|A|An|Its|Some|More|Most|Two|Three|Four|Five|Ten|Half|Every|All|After|Each|Both|One|Nearly|Almost|About|Over|Under)\b/.test(text) ? text[0].toLowerCase() + text.slice(1) : text)
export const list = (parts: string[]): string => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`)
/** Sentences written for the events of one country (the telling files). Any part can be missing. */
export type Local = {
  divides?: Record<string, { title?: string; over: string; war: string[]; fight: string; peace: string; fades: string } | undefined>
  coup?: string[]; uprising?: string[]; falls?: string[]; rises?: string[]; slump?: string[]
  rivals?: Record<string, { war: string; peace: string } | undefined>
  /** The country's own stories, each in a few sentences. */
  threads?: Record<string, string>
}
export const localOf = ({ words, iso3 }: { words: Words; iso3: string }): Local => (words as Words & { local?: Record<string, Local | undefined> }).local?.[iso3] ?? {}
/** The first sentence of a text, and the rest. */
export function firstSentence({ text }: { text: string }): [string, string] {
  for (const end of text.matchAll(/[.!?][”’"]?(?=\s+[\p{Lu}“‘\d])/gu)) {
    // The s of “the 1990s” is not somebody’s initial.
    const last = /(?<!\d)(\p{L}+)$/u.exec(text.slice(0, end.index))?.[1] ?? ''
    if (/^(St|Mr|Dr|Gen|No|vs)$/.test(last) || (last.length === 1 && last !== 'I' && last !== 'a')) continue
    const at = end.index + end[0].length
    return [text.slice(0, at).trim(), text.slice(at).trim()]
  }
  return [text.trim(), '']
}
export function sentencesOf({ text }: { text: string }): string[] {
  const found: string[] = []
  for (let left = text.trim(); left !== '';) {
    const [first, rest] = firstSentence({ text: left })
    found.push(first)
    left = rest
  }
  return found
}
/** The sentences with which a story, an invention, a date or a disaster can be announced, whoever it is told to: who has met them all has met it. */
export function headlinesOf({ event, words, near }: { event: Happening; words: Words; near: boolean }): string[] {
  const id = event.about ?? '', place = event.places[0] ?? '', first = (text: string): string => firstSentence({ text: `${bare(text.replaceAll('{year}', String(event.year)))}.` })[0]
  switch (event.type) {
    case 'thread': { const text = first(localOf({ words: words, iso3: place }).threads?.[id] ?? words.threads[id]?.title ?? place); return [near ? besideSaid({ there: words.names[place] ?? place, text: text }) : text] }
    case 'technology': return [first(words.technologies[id]?.headline ?? ''), ...(lines.headlines[id] ?? [])]
    case 'scheduled': return id === 'halley-returns' ? lines.news.comet.map(([, , text]) => text) : [first(words.scheduled[id]?.headline ?? ''), ...(lines.headlines[id] ?? [])]
    case 'scheduled-off': return [calledOff({ event: event, words: words })]
    case 'move': { const peace = localOf({ words: words, iso3: place }).divides?.[id]?.peace; return peace === undefined ? [] : [first(peace)] }
    case 'hazard': return id === 'asteroid-20-metres' ? lines.news.asteroid.map(([, , text]) => text) : [first(disasterTold({ words: words, event: event })?.headline ?? '')]
    default: return []
  }
}
/** News from a country beside the reader's own. Its name is said once. */
export function besideSaid({ there, text }: { there: string; text: string }): string {
  const There = there[0].toUpperCase() + there.slice(1)
  if (text.startsWith(There)) return `Next door, ${there}${text.slice(There.length)}`
  // A small word can stand in the middle of a sentence. A name keeps its capital, and stands behind a colon.
  const where = text.includes(there) ? 'Next door' : `Next door, in ${there}`
  return /^(An?|The|In|On|At|After|For|From|With|Under|Some|Most|Many|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Half|People|Women|Men|Children|Farmers|Students|Workers|Doctors|Soldiers|Teachers|Parliament) /.test(text) ? `${where}, ${text[0].toLowerCase()}${text.slice(1)}` : `${where}: ${text}`
}
/** What was to have happened, in the words in which it would have been reported. */
const calledOff = ({ event, words }: { event: Happening; words: Words }): string => `${event.detail === 'late' ? `This was due in ${event.year}, and was late` : `This was planned for ${event.year}, and did not happen`}: “${bare(firstSentence({ text: words.scheduled[event.about ?? '']?.headline ?? 'A date in the calendar.' })[0])}.”`
const goodName: Record<string, string> = { oil: 'oil', gas: 'gas', grain: 'grain', fertilizer: 'fertiliser', chips: 'chips', copper: 'copper', magnets: 'rare earths', batteries: 'batteries', medicine: 'medicines' }
const order = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
const nthWord = (count: number): string => order[count] ?? `${count}th`

/** How a fight inside a country ends, by what the engine says of it. */
const endings: Record<string, ((what: string, place: string) => string)[]> = {
  agreement: [(what, place) => `The ${what} in ${place} ended with a signature.`, (what, place) => `The ${what} in ${place} ended at a table.`, (what, place) => `An agreement ended the ${what} in ${place}.`, (what, place) => `The two sides of the ${what} in ${place} signed the same piece of paper.`, (what, place) => `Peace was signed in ${place}, and the ${what} stopped.`, (what, place) => `The ${what} in ${place} was brought to an end by people sitting down.`, (what, place) => `The ${what} in ${place} stopped on a date that had been agreed.`, (what, place) => `Two delegations shook hands, and the ${what} in ${place} was over.`, (what, place) => `The ${what} in ${place} ended after the ninth draft of an agreement.`, (what, place) => `Those who had fought the ${what} in ${place} signed for the end of it.`],
  ceasefire: [(what, place) => `The ${what} in ${place} ended with a ceasefire that everyone called temporary.`, (what, place) => `The ${what} in ${place} stopped where it stood.`, (what, place) => `A ceasefire was called in the ${what} in ${place}, and people waited for the noise to begin again.`, (what, place) => `The guns in ${place} were ordered to stop, and did. The ${what} was over, though nobody had settled it.`, (what, place) => `The shooting in ${place} was stopped for the night, and then left stopped. That was the end of the ${what}.`, (what, place) => `The ${what} in ${place} was put down where it was, like something heavy.`, (what, place) => `Both sides in ${place} ordered a halt, and the ${what} was over.`],
  'government victory': [(what, place) => `The ${what} in ${place} ended when the government had won, or had stopped counting.`, (what, place) => `The government of ${place} announced that it had won the ${what}.`, (what, place) => `The ${what} in ${place} ended with the government where it had been at the beginning.`, (what, place) => `The last of the fighters in ${place} gave themselves up, and the ${what} was over.`, (what, place) => `The government won the ${what} in ${place}, and took the roadblocks down one by one.`, (what, place) => `There was nobody left in ${place} to go on with the ${what}, except the government.`, (what, place) => `The army of ${place} reached the last village, and the ${what} was over.`],
  'rebel victory': [(what, place) => `The ${what} in ${place} ended when the other side walked into the ministries.`, (what, place) => `The government of ${place} left by the airport road, and the ${what} was over.`, (what, place) => `The other side won the ${what} in ${place}, and had a country to run by the Monday.`, (what, place) => `The ${what} in ${place} was over. Those who had been in hiding were now in the offices.`, (what, place) => `The ${what} in ${place} ended with new names on the ministry doors.`, (what, place) => `The capital of ${place} changed hands, and with that the ${what} was over.`],
  'self-rule': [(what, place) => `The ${what} in ${place} ended when the capital stopped sending governors to the land the fighting was about.`, (what, place) => `The ${what} in ${place} ended when the land it was fought over was left to run itself.`, (what, place) => `The ${what} in ${place} was over. The part that had fought it had its own parliament now.`, (what, place) => `The ${what} in ${place} ended with a line on the map and two flags on one building.`],
  'low activity': [(what, place) => `The ${what} in ${place} ended without anyone announcing it: the shooting became rarer, and then it was a quiet year.`, (what, place) => `The ${what} in ${place} was over for some time before anybody said so.`, (what, place) => `Nobody signed anything in ${place}. The ${what} grew smaller, and then it was not there.`, (what, place) => `The ${what} in ${place} stopped the way rain does.`, (what, place) => `The ${what} in ${place} ran out of people who wanted it.`, (what, place) => `In ${place} the ${what} was over, and it took people some time to say so aloud.`, (what, place) => `There was no last day of the ${what} in ${place}. There was only a first quiet one.`, (what, place) => `The ${what} in ${place} faded out, as a song does on the radio.`, (what, place) => `One could drive through all of ${place} again. The ${what} was over.`],
}
/** How likely somebody of this country was to live through it, in plain figures. */
export function chance({ place, lived, last, what, came = true }: { place: string; lived: number; last: boolean; what: string; /** Whether the reader is among them. Where they are not, the share is given alone, and the death has its own line. */ came?: boolean }): string[] {
  const lost = 1 - lived
  // Where the reader is not among them, every way of saying it stays, less its words on the reader.
  if (!came && !last) return chance({ place: place, lived: lived, last: false, what: what }).map((text) => text.replace(/(, and so did you|,? and you (were|did|lived)[^.]*|\. (So did you|You (lived|did|were)[^.]*))\.$/, '').replace(/([^.])$/, '$1.')).filter((text) => /lived through|of living|died of/.test(text) && !/\byou\b/i.test(text.replace(what, '')))
  if (lost < 0.00005 && !last) return [`Nearly everyone in ${place} lived through ${what}, and so did you.`, `In ${place} nearly everyone lived through ${what}. So did you.`, `You lived through ${what}, as nearly everyone did in ${place}.`, `It passed ${place} by almost entirely, and you lived through ${what} with the rest.`]
  if (lived < 0.0005) return [`Almost nobody in ${place} lived through ${what}.${last ? ' The history stops before it says whether you did.' : ' You did.'}`]
  const of = lived < 0.01 ? 1000 : lost >= 0.015 || Math.round(lost * 1000) === 10 ? 100 : lost >= 0.0015 || Math.round(lost * 1e4) === 10 ? 1000 : 10000
  const [count, all] = [Math.min(of - 1, Math.max(1, Math.round(lived * of))), of === 100 ? 'a hundred' : of === 1000 ? 'a thousand' : 'ten thousand']
  // Where few died, the few are the plainer figure.
  if (!last && of >= 1000 && lost < 0.02) { const few = of - count, some = few <= 12 ? inWords(few) : few.toLocaleString('en-US'); return [`In ${place} ${some} ${few === 1 ? 'person' : 'people'} in ${all} died of it. You did not.`, `Of every ${all.replace(/^a /, '')} people in ${place}, ${some} died of it, and you were not one of them.`, `${capital(some)} ${few === 1 ? 'person' : 'people'} in ${all} died of it in ${place}. You lived.`, `You lived through it, and ${some} ${few === 1 ? 'person' : 'people'} in ${all} in ${place} did not.`, `For every ${all.replace(/^a /, '')} people in ${place}, ${some} died of it, and you lived.`, `${capital(some)} ${few === 1 ? 'person' : 'people'} in ${all} in ${place} died of it. You were one of the others.`, `It killed ${some} ${few === 1 ? 'person' : 'people'} in ${all} in ${place}, and you lived through it.`, `The ${some} in ${all} in ${place} who died of it did not include you.`, `Out of ${all} people in ${place} ${some} died of it, and you were left.`, `In ${place} ${some} ${few === 1 ? 'person' : 'people'} in ${all} had died of it by the end, and you were still there.`, `You came through it, and ${some} ${few === 1 ? 'person' : 'people'} in ${all} in ${place} died of it.`] }
  const many = count <= 12 ? inWords(count) : count.toLocaleString('en-US')
  if (last) return [`Of every ${all.replace(/^a /, '')} people in ${place}, ${many} lived through ${what}. The history stops before it says whether you were one of them.`, `In ${place} ${many} people in ${all} lived through ${what}. Whether you did is not known: the history stops here.`, `The chance of living through ${what} in ${place} was ${many} in ${all}. The history ends before it can say more about you.`, `${capital(many)} people in ${all} lived through ${what} in ${place}. Nobody was left to write down which.`]
  return [`Of every ${all.replace(/^a /, '')} people in ${place}, ${many} lived through ${what}, and you were one of them.`, `In ${place} ${many} people in ${all} lived through ${what}. You were one of them.`, `The chance of living through ${what} in ${place} was ${many} in ${all}, and you did.`, `You lived through ${what}, as ${many} people in ${all} did in ${place}.`, ...(count > of / 2 ? [`In ${place} ${what === 'it' ? 'it' : 'that'} took ${of - count === 1 ? 'one person' : `${inWords(of - count)} people`} in every ${all.replace(/^a /, '')}. You lived through ${what}.`] : [])]
}
/** When a fight had begun, for the sentence on its end. `told` is the year at which this life has already told its beginning. */
export function sinceWhen({ fight, iso3, told, born, from }: { fight: Fight | null; iso3: string; told: number | null; born: number; from: number }): string[] {
  const lasted = told === null || fight === null || fight.over === null ? null : fight.over - told
  // Nobody counts their own age back to last year.
  if (told !== null && told !== born && lasted !== null && lasted < 3) {
    if (lasted <= 0) return [`It had begun and ended in ${told}.`, `All of it had fitted into ${told}.`, `It had belonged to ${told}, and to no other year.`, `It had begun in ${told} and lasted less than a year.`, `The first shots and the last were both of ${told}.`]
    const years = lasted === 1 ? 'a year' : 'two years', before = lasted === 1 ? 'the year' : 'two years'
    return [`It had lasted about ${years}, from ${told} on.`, `It had begun ${before} before, in ${told}.`, `It had taken about ${years}, since ${told}.`, `About ${years} had gone by since the first of it, in ${told}.`, `From the first shots, in ${told}, to the last it had been about ${years}.`, `It had been in the news for about ${years}, since ${told}.`, `The first shots of it had been fired ${before} before, in ${told}.`]
  }
  if (told !== null) return told === born ? ['It had begun in the year you were born.', 'It was exactly as old as you were.', 'You and it had been born in one year.'] : [`It had begun ${whenAged(told - born)}.`, `You had been ${aged(told - born)} when it began.`, `You were ${aged(told - born)} at the beginning of it.`, `It went back to the year you were ${aged(told - born)}.`, `You were ${aged(told - born)} when the first of it was on the news.`, `When it began you had been ${aged(told - born)}.`, ...(fight !== null && fight.over !== null && fight.over - told >= 4 ? [`In ${told} you would not have believed how long it was going to take.`] : []), ...(told - born >= 12 ? [`You still had the newspaper from the day it began, in ${told}.`, `You could still say what you had been doing in ${told} when you heard of it.`] : [])]
  if (fight === null) return []
  const began = fight.open ? null : (fight.wars[0]?.year ?? fight.began)
  if (born > from) { if (began === null || began < born) return ['It was older than you were.', 'It had begun before you were born.', 'You had never known the country without it.', 'It had been there when you came.', 'There had been no day of your life without it until then.'] }
  else if (began === null) {
    if ([iso3, fight.foe].sort().join('-') === 'RUS-UKR') return ['It had begun in February 2022, and in the Donbas eight years before that.', 'The invasion had been in 2022, and the first shots, in the Donbas, in 2014.', `It had lasted ${yearsOf((fight.over ?? from) - 2022)} since the invasion.`, `It went back to 2022, and in the Donbas to 2014. ${born < 2018 ? `You had been ${aged(2022 - born)} when the columns came down the road to Kyiv.` : ''}`.trim()]
    const known = fight.foe === null ? knownFight(iso3) : null, over = fight.over ?? from
    if (known === null) return ['It had been going on since before 2025.', 'It was already there in 2025, and nobody called it new then.', 'It was older than 2025.', 'It went back to before 2025.', 'Nobody now needed to be told when it had begun.']
    const { since, where } = known, old = since - born
    // The quarrel that ends last is often not the oldest one, so what is counted is the fighting in the country and not this war.
    return [`The first of the fighting in the country had been in ${where}, in ${since}.`, `The oldest of the country’s fighting went back to ${since}, and to ${where}.`, `Some of the fighting went back to ${since}, and to ${where}.`, `There had first been shooting in ${since}, in ${where}.`, `From the first shots, in ${where} in ${since}, it had been ${yearsOf(over - since)}.`, ...(old > 3 ? [`You had been ${aged(old)} when there was first shooting in ${where}.`, `When the first of the fighting was heard of, in ${where}, you had been ${aged(old)}.`] : old < 0 ? [`The fighting in the country was older than you were. The first of it had been in ${where}, in ${since}.`, `There had been shooting in ${where} before you were born.`] : [])]
  }
  return [`It had begun in ${began}, ${whenAged(began - born)}.`, `It had been going on since ${began}, ${whenAged(began - born)}.`, `It dated from ${began}, when you were ${aged(began - born)}.`, `You had been ${aged(began - born)} in ${began}, when it began.`, `Its first year was ${began}, and you were ${aged(began - born)} in it.`, `It had lasted since ${began}.`, `The first shots of it had been fired in ${began}.`, `From ${began} to that day it had been somewhere in every week.`, `Its beginning was in ${began}, and there were people who no longer knew what it had been about.`, `You had been ${aged(began - born)} when it started, and had thought that it would be short.`, `It had been part of the news since ${began}.`, `Somebody counted back to ${began}, when you were ${aged(began - born)}.`]
}
/** What a war at home had done between the entry in its middle and its end: the years in which it was a war again, all in one place. Said at the end, since nobody knew it before. */
export function courseOf({ level, from, to }: { /** 0 no fighting, 1 in part of the country, 2 a war. */ level: (year: number) => number; /** The year of the entry before, which said whether it shrank or came back. */ from: number; /** Its last whole year. */ to: number }): string[] {
  const spells: [number, number][] = []
  for (let when = from; when <= to; when++) if (level(when) === 2) { const spell = spells[spells.length - 1]; if (spell && spell[1] === when - 1) spell[1] = when; else spells.push([when, when]) }
  const said = ([first, last]: [number, number]): string => (first === last ? `in ${first}` : last === first + 1 ? `in ${first} and ${last}` : `from ${first} to ${last}`)
  const back = level(from) === 2 ? spells.slice(1) : spells
  if (back.length === 0) return to - from < 2 || level(from) === 2 ? [] : [`What was left of it had taken ${yearsOf(to - from + 1)}.`, `It had been a small one for ${yearsOf(to - from + 1)}.`, `For its last ${yearsOf(to - from + 1)} it had been fought in a few districts.`]
  const when = back.length <= 3 ? list(back.map(said)) : `${inWords(back.length)} times more, the last time ${said(back[back.length - 1])}`
  return [`It had been a war again ${when}.`, `The war had come back ${when}.`, `There had been quieter years, and it had been a war again ${when}.`, `It had shrunk and grown, and had been a war again ${when}.`]
}
/** The end of small fighting whose beginning this life has told, beside the next entry. */
export function untilWhen({ place, began, over, born, signed }: { place: string; began: number; over: number; born: number; signed: boolean }): string[] {
  const by = signed ? ', with a signature' : ''
  return [`The fighting that had broken out in ${place} in ${began} was over since ${over}${by}.`, `In ${over} the fighting in part of ${place} had stopped${by}. It had gone on for ${yearsOf(over - began)}.`, `The fighting of ${began} in ${place} had ended in ${over}${by}, when you were ${aged(over - born)}.`, `Part of ${place} had been at peace again since ${over}. The shooting there had begun in ${began}.`]
}
/** Fighting at home of a year or so, told in passing beside something else. */
export function passingWords({ place, began, over, now, born }: { place: string; began: number; over: number | null; now: number; born: number }): string[] {
  const when = now === began ? 'That year' : now === began + 1 ? 'The year before' : `In ${began}`, stopped = over === null ? '' : over <= began ? ', and it was over within the year' : over >= now ? ', and now it was over' : `, and it was over by ${over}`
  return [`${when} there ${now === began ? 'was' : 'had been'} fighting in part of ${place}${stopped}.`, `${when} there ${now === began ? 'was' : 'had been'} shooting in part of ${place}${stopped}. You were ${aged(began - born)}.`, `${when} fighting ${now === began ? 'broke' : 'had broken'} out in part of ${place}${stopped}.`]
}
/** Several of them, in one sentence. */
export const passingAll = ({ place, from, to, times }: { place: string; from: number; to: number; times: number }): string[] => [
  `Between ${from} and ${to} there was fighting in part of ${place} ${inWords(times)} times, and each time it stopped.`, `Fighting had broken out in part of ${place} ${inWords(times)} times since ${from}, and it was over each time.`, `Since ${from} there had been fighting in part of ${place} ${inWords(times)} times. It was over by ${to}.`,
]
/** A disaster in one word. */
const disasterOf = ({ kind }: { kind: string }): string => /earthquake|flood|eruption|storm|tsunami/.exec(kind)?.[0] ?? 'disaster'
/** What a catastrophe is called years later, with its year, in a few words that can stand in a sentence. */
export function nameOf({ entry, words, by }: { entry: Catastrophe; words: Words; /** The year in which it is named: a war that is over by then is called by its end. */ by: number }): string {
  const kind = words.hazards[entry.event?.about ?? '']?.kind ?? ''
  const name = (id: string): string => words.names[id] ?? id
  switch (entry.kind) {
    case 'plague': return `the epidemic of ${entry.from}`
    case 'bomb': return `the bombs of ${entry.from}`
    case 'machine': return `the escape of ${entry.from}`
    case 'disaster': return `the ${disasterOf({ kind: kind })} of ${entry.from}`
    case 'famine': return entry.to > entry.from ? `the famine that ended in ${entry.to}` : `the famine of ${entry.from}`
    case 'war': {
      if (!entry.fight) return `the war of ${entry.from}${entry.event ? ` ${entry.event.places.length > 1 ? 'between' : 'in'} ${list(entry.event.places.map(name))}` : ''}`
      const foe = entry.fight.foe ? ` with ${name(entry.fight.foe)}` : ''
      if (entry.fight.over !== null && entry.fight.over <= by) return `the war${foe} that ended in ${entry.fight.over}`
      return entry.fight.open || !entry.fight.wars[0] ? `the war${foe}` : `the war${foe} that began in ${entry.fight.wars[0].year}`
    }
  }
}
/** What came back of a catastrophe years later. Always with its year, never with a joke. */
export function memories({ name, since, entry, reader, lands }: { name: string; since: number; entry: Catastrophe; reader: Reader; lands: Lands }): Ways {
  const Name = capital(name), years = yearsOf(since), then = reader.age - since, close = entry.lived < 0.97
  const plain = (...texts: string[]): Ways => ({ mine: texts, rest: [] })
  if (since < 3) return plain(`It was ${years} since ${name}.`, `${Name} ${/bombs/.test(name) ? 'were' : 'was'} ${years} behind you.`)
  if (then < 4) return plain(`You had no memory of ${name}, and were asked about it all the same.`, `You had been ${aged(then)} in the year of ${name}. What you knew of it was what the grown-ups did not say.`)
  if (entry.kind === 'famine') return plain(
    `It was ${years} since ${name}. You had not left food on a plate since.`, `It was ${years} since ${name}, and you still knew by the weight of a sack how many days it would last.`, `It was ${years} since ${name}. You could name the people from your street who had not lived through it.`, `Somebody asked you about ${name}. You told them about the food, and not about the rest.`,
    ...(reader.age >= 18 ? [`There was always something put by in the house. You had begun that after ${name}.`] : []), `You heard ${name} mentioned on the radio in the past tense, and turned it up.`, `It was ${years} since ${name}. You had stopped counting the meals, and noticed it.`,
    ...(since >= 6 ? [`The children who had been small in ${name} were shorter than the ones who came after. You could see it in any street.`, `There were children by then who had to have ${name} explained to them. You tried.`] : []),
    ...(close ? [`There was a stone by then for ${name}. It had no names on it, because nobody had written them down.`, `There were people whom you had last seen in ${name}. You still looked for them.`] : []),
  )
  return mapWays({ ways: waysOf({ lines: lines.memory, reader: { ...reader, memory: { since: since, close: close, kind: entry.kind } }, lands: lands }), by: (text) => text.replaceAll('{name}', name).replaceAll('{Name}', Name).replaceAll('{years}', years) })
}
/** Why a figure beside the life had fallen, where the entry does not say so itself. */
export function fallWords({ figure, reason, iso3, place, words, year, after }: { figure: 'safe' | 'air' | 'income' | 'life'; reason: Reason; year: number; iso3: string; place: string; words: Words; /** The year in which the figure stood higher. */ after: number }): string[] {
  const Place = capital(place)
  const why = ((): string[] => {
    switch (reason.kind) {
      case 'civil war': case 'war': {
        const foe = reason.kind === 'war' ? ` with ${words.names[reason.fight.foe ?? ''] ?? 'a neighbour'}` : ''
        // Money goes on being short after the last shot, and a year can end in a war that it did not begin with.
        if (figure === 'income') return [`The war${foe || ` in ${place}`} had been paid for by everybody`, foe ? `${Place} was paying for the war${foe}` : `${Place} was paying for its own war`, `The war${foe || ` in ${place}`} had cost more than the shells`, `What the war${foe || ` in ${place}`} had not broken it had spent`]
        if (reason.fight?.wars.some((war) => war.year > after && war.year <= year && (reason.fight?.open || war !== reason.fight?.wars[0]))) return [`The war${foe || ` in ${place}`} had come back`, `The war${foe || ` in ${place}`} was everywhere again`, `The quiet had not lasted, and the war${foe || ` in ${place}`} was a war again`]
        if (!reason.fight?.open && reason.fight?.wars[0] && reason.fight.wars[0].year > after && reason.fight.wars[0].year < year) return foe ? [`${Place} had gone to war${foe}`] : [`${Place} had gone to war with itself in ${reason.fight.wars[0].year}`]
        if (reason.fight?.wars[0]?.year === year) return foe ? [`Before the year was out ${place} was at war${foe}`, `It was also the year of the war${foe}`] : [`Before the year was out ${place} was at war with itself`, `It was also the year in which ${place} went to war with itself`]
        if (figure === 'safe' && reason.fight && reason.fight.over !== null && reason.fight.over <= year) return [`The war${foe || ` in ${place}`} was over, and the fear of it was not`, `The war${foe || ` in ${place}`} had stopped, and people went on listening for it`]
        if (reason.fight && reason.fight.over !== null && reason.fight.over <= year) return [`The war${foe || ` in ${place}`} was only just over`, `The war${foe || ` in ${place}`} had stopped, and what it had broken had not been put back`]
        return foe ? [`The war${foe} had reached everyday life`, `The war${foe} went on`] : [`${Place} was still at war with itself`, 'The war at home was not over']
      }
      case 'fighting': return [`There was fighting in part of ${place}`, `Part of ${place} was being fought over`]
      case 'catastrophe': if (reason.entry.from === year) return [`It was also the year of ${nameOf({ entry: reason.entry, words: words, by: year }).replace(/ of \d{4}$/, '')}`]
        return [`What had been broken in ${reason.entry.from} was not mended yet`, `${Place} was still what the year ${reason.entry.from} had left of it`]
      case 'famine': {
        const { from, to } = reason.famine
        return from === year ? [`A famine had begun in ${place}`, 'It was also a year of famine'] : to >= year ? [`People in ${place} were still dying for want of food`, `The famine in ${place} was not over`] : [`The famine that ended in ${to} was still in the figures`]
      }
      case 'slump': return reason.event.year === year ? [`It was a year of slump in ${place}`] : [`The slump of ${reason.event.year} had not been made good`, `${Place} had not got over the slump of ${reason.event.year}`]
      case 'blow': {
        const name = reason.event.type === 'pandemic' ? 'epidemic' : reason.event.type === 'nuclear-use' ? 'bombs' : disasterOf({ kind: words.hazards[reason.event.about ?? '']?.kind ?? '' })
        return reason.event.year === year ? [`It was also the year of the ${name}`] : [`The ${name} of ${reason.event.year} ${name === 'bombs' ? 'were' : 'was'} still in the figures`]
      }
      case 'heat': return [`${winter.has(iso3) ? 'Summers' : 'The hot months'} in ${place} had grown longer and harder`, `More of ${place} had become too hot to live in well`, `There were more weeks in ${place} when it was too hot to work outside`, `The heat in ${place} began earlier in the year and ended later`, `In more and more of ${place} the nights no longer brought the heat down`, `The hot weeks in ${place} had become hot months`]
      case 'poorer': return [`${Place} had been growing poorer`, `${Place} was a poorer country than it had been`]
      case 'slowly': return []
    }
  })()
  const what = { safe: 'fewer people walked home alone at night', air: 'more people lived with dust and great heat', income: 'people had less to live on', life: 'lives had grown shorter' }[figure]
  const slow = reason.kind === 'slowly' && reason.every ? 'Year by year' : 'Over the years'
  return reason.kind === 'slowly' ? [`${slow} ${what}.`, ...(figure === 'safe' ? [`${slow} more doors in ${place} were locked twice.`, `${slow} people in ${place} had begun to go home before dark.`] : [])] : why.flatMap((cause) => [`${cause}, and ${what}.`, `${capital(what)}. ${cause}.`])
}
/** Why many more felt safe than a few years before. */
export function riseWords({ relief, year, place, words }: { relief: Relief; year: number; place: string; words: Words }): string[] {
  const Place = capital(place)
  const why = ((): string[] => {
    switch (relief.kind) {
      case 'war smaller': return [`The war in ${place} had drawn back to one part of the country`, `Most of ${place} was out of the war by then`]
      case 'war over': return [`The war in ${place} was over`, `There was no war in ${place} any more`, `The news in ${place} no longer began with the war`]
      case 'war abroad over': return [`The war with ${words.names[relief.foe] ?? 'the neighbour'} was over`, `There was peace with ${words.names[relief.foe] ?? 'the neighbour'} again`, `The news in ${place} no longer began with ${words.names[relief.foe] ?? 'the neighbour'}`, `People in ${place} had stopped watching the sky`]
      case 'fighting over': return [`Nobody was shooting in ${place} by then`, `The fighting in ${place} was over`, `All the roads of ${place} were open again`]
      case 'fading': return year - relief.over <= 1 ? [`The fighting in ${place} was over, and the fear of it was going`] : [`There had been no fighting in ${place} for ${yearsOf(year - relief.over)}`, `The last of the fighting was ${yearsOf(year - relief.over)} back, and people had begun to believe that it was the last`, `Nobody had fired a shot in ${place} since ${relief.over}, and people had stopped listening for one`]
      case 'cooling': return [`Since ${relief.cooled} the war had held only a part of ${place}`]
      case 'mended': return relief.soon ? [`The worst of ${relief.entry.from} was over by then`, `People had begun to go out again after ${relief.entry.from}`] : [`${relief.most ? 'Much' : 'Some'} of what had been broken in ${relief.entry.from} was mended by then`, `${relief.most ? 'Most' : 'Some'} of the street lamps that had gone out in ${relief.entry.from} were lit again`, `${Place} had ${relief.most ? 'largely' : 'partly'} got over ${relief.entry.from}`, `It was ${yearsOf(year - relief.entry.from)} since ${relief.entry.from}, and people locked fewer doors`]
      case 'richer': return [`${Place} had been growing richer, and its streets quieter`, `There was more to go round in ${place}, and less to be afraid of`, `${Place} had grown richer for some years`, `Wages in ${place} had been rising for years`]
      case 'slowly': return []
    }
  })()
  const what = 'more people walked home alone at night'
  const slow = relief.kind === 'slowly' && relief.every ? 'Year by year' : 'Over the years'
  return relief.kind === 'slowly' ? [`${slow} ${what}.`, `${slow} people in ${place} left more windows open at night.`, `${slow} fewer doors in ${place} were locked twice.`, `${slow} the last bus home in ${place} had filled up again.`] : why.flatMap((cause) => [`${cause}, and ${what}.`, `${capital(what)}. ${cause}.`])
}
/** The stretch in which nothing is told. `war`, `fighting` and `hungry` count its years of war at home, of fighting in part of the country and of famine. */
export function quietWords({ hungry, reader, lands, ...stretch }: { years: number; war: number; fighting: number; hungry: number; grave: boolean; reader: Reader; lands: Lands }): Ways {
  const words = stretchWords({ ...stretch, grave: stretch.grave || hungry > 0 }), span = yearsOf(stretch.years)
  if (words === null) return mapWays({ ways: waysOf({ lines: lines.stretch, reader: reader, lands: lands }), by: (text) => text.replaceAll('{span}', span).replaceAll('{Span}', capital(span)) })
  return { mine: hungry === 0 ? words : words.map((text) => `${text} The famine went on in ${hungry === 1 ? 'one' : inWords(hungry)} of them.`), rest: [] }
}
/** The same where there was war, fighting or a catastrophe in it, and null where there was none. */
function stretchWords({ years, war, fighting, grave }: { years: number; war: number; fighting: number; grave: boolean }): string[] | null {
  const span = yearsOf(years), Span = capital(span), between = years - 1
  const some = (count: number): string => (count === 1 ? 'one' : inWords(count))
  if (war >= between) return [`Then ${span} of the same war.`, `${Span} went by, and the war was in all of them.`, `${Span} passed, and none of them was a year of peace.`, `Then ${span} in which the war did not end.`]
  if (war > 0) return [`Then ${span}, ${some(war)} of them at war.`, `${Span} followed, and there was war in ${some(war)} of them.`, `${Span} passed, with war in ${some(war)} of them.`, `Then ${span}. The country was at war in ${some(war)} of them.`]
  if (fighting >= between) return [`Then ${span} with fighting in part of the country, and the rest of life in the rest of it.`, `${Span} went by, and somewhere in the country there was shooting in all of them.`, `${Span} passed, and in none of them was the whole country at peace.`, `Then ${span} in which part of the country was never quiet.`, `${Span} followed, and the fighting in part of the country went on through all of them.`, `Then ${span}, and in each of them there was shooting somewhere in the country.`]
  if (fighting > 0) return [`Then ${span}, ${some(fighting)} of them with fighting in part of the country.`, `${Span} followed. In ${some(fighting)} of them there was fighting in part of the country.`, `${Span} passed. Part of the country was fought over in ${some(fighting)} of them.`, `Then ${span}, with shooting somewhere in the country in ${some(fighting)} of them.`]
  if (grave) return [`Then ${span} of putting things back.`, `${Span} followed in which people mostly went on.`, `Then ${span}, and the first of them were the longest.`, `${Span} went by, and at the end of them there were days without a mention of it.`]
  return null
}

/** The words for one event as the reader lived it. Wars, disasters and their dead are told plainly, without a joke. */
export function sayings(scene: Scene): Said {
  const { event, words, iso3, place, reader, lands, other, rested, unbroken, opened, where, nth, same, fight, home, border, since, allies, friend, settled, grave, hushed, before, brought, within, crossed, spared, hunger, course, smouldered, weapons, wide, came, still, why, told } = scene
  const { age, calm } = reader
  const Place = capital(place)
  const name = (id: string | undefined): string => (id === undefined ? 'the world' : (words.names[id] ?? id))
  /** Of the general sentences on governments, those that can be said of the country it happens in. */
  const held = (texts: string[]): string[] => governed({ texts: texts, iso3: where === 'here' ? iso3 : (event.places[0] ?? iso3) })
  const actor = (id: string | undefined): string => (id === undefined ? 'nobody in particular' : (words.actors[id]?.short ?? words.actors[id]?.name ?? 'somebody new'))
  const say = (told: readonly Line[] | undefined, shared?: Shared): Ways => (told ? waysOf({ lines: told, own: shared ? ownOf({ iso3: iso3, shared: shared }) : [], reader: reader, lands: lands }) : none)
  /** The same for what happened a long way off, or to everybody at once. */
  const hear = (told: readonly Line[] | undefined, everybody = false): Ways => (told ? heard({ ways: say(told), lines: told, reader: reader, everybody: everybody }) : none)
  const there = name(event.places[0]), next = `Next door, in ${there}, `
  const own = localOf({ words: words, iso3: event.places[0] ?? '' }), feud = own.divides?.[event.about ?? '']
  const title = words.divides[event.about ?? '']?.title
  const over = feud && !told.includes(feud.over) ? `, over ${feud.over}` : ''
  const about = feud || !title ? '' : ` ${capital(bare(title))}.`
  const dated = (text: string): string => text.replaceAll('{year}', String(event.year))
  const plain = (...texts: string[]): Version[] => texts.map((text) => ({ text: text }))
  /** News that reaches every country at once. Everybody may read it in the same words. */
  /** News is public: everybody has the whole list of it. */
  const news = (told: readonly Line[]): Version[][] => { const { mine, rest, spill = [] } = say(told); return [plain(...[...new Set([...mine, ...rest, ...spill])].sort())] }
  /** Ways that smile, for years in which somebody could. */
  const wry = (...texts: string[]): Version[] => (calm ? plain(...texts) : [])
  /** An event as it is told for its own country. Nothing where nobody has written it. */
  const local = (versions: string[] | undefined): Version[] => (versions ?? []).map((version) => {
    const [first, rest] = firstSentence({ text: dated(version) })
    return { text: where === 'near' ? besideSaid({ there: there, text: first }) : first, how: rest }
  })
  /** What happened in plain words, and then how it looked: every look comes with two of the ways to begin. */
  const plainly = ({ leads, then }: { leads: string[]; then: string[] }): Version[] => then.flatMap((how, k) => {
    // The news and what comes after it are about two things, or it would be said twice.
    const apart = leads.filter((lead) => !tell_.saidTwice({ lead: lead, how: how })), from = apart.length > 0 ? apart : leads
    return [k, k + 3].map((at): Version => ({ text: from[at % from.length], how: how }))
  })
  /** A headline of the country or world files: its first sentence, then whatever follows it. */
  const headline = (told: { headline: string; aside: string } | undefined): { first: string; rest: string } => {
    const [first, rest] = firstSentence({ text: dated(`${bare(told?.headline ?? '')}.`) })
    return { first: first, rest: rest || (told?.aside ?? '') }
  }
  const said = ({ told, then = [], you = [], mixed = false }: { told: Version[][]; then?: string[][]; you?: Ways[]; mixed?: boolean }): Said => ({ told: told.filter((group) => group.length > 0), then: then, you: you, mixed: mixed })
  const lived = (what: string): string[] => (grave?.counts ? chance({ place: place, lived: grave.lived, last: grave.last, what: what, came: came }) : [])
  // Where the record stops, it does not say what the reader did next.
  const after = (told: Ways): Ways[] => (grave?.last ? [] : [told])

  /** The end of a fight that one side won, as it is told on either side of it, next door and further off. No land changes hands, except where Beijing takes Taiwan. */
  const victory = ({ how, winner, loser, dead }: { how: 'won' | 'ousted' | 'taken'; winner: string; loser: string; dead: string[] }): Parameters<typeof said>[0] => {
    const [first, second] = [name(winner), name(loser)], [First, Second] = [capital(first), capital(second)], lost = loser === iso3
    const after = [since, lived('it')], fought = fight === null || isWar(fight), small = fought ? [] : tell_.neverCalled, cause = why === null ? [] : [why.text, '']
    if (how === 'taken') {
      if (lost) return { told: [plain('Taipei fell, and the island was governed from Beijing.', 'China took Taiwan. The government in Taipei was gone, and orders came from Beijing.')], then: [['There were to be no more elections.', 'The last election had been the last.'], dead, ...after], you: [say(lines.islandTaken)] }
      return { told: [plain(...(where === 'here' ? ['China took Taiwan.', 'Taipei fell, and Beijing governed the island.'] : tell_.islandTakenNews))], then: [dead, ...(where === 'here' ? after : [])], you: [where === 'here' ? say(lines.islandTook) : hear(lines.islandFar, true)] }
    }
    if (how === 'ousted') {
      if (where !== 'here') return { told: [plain(...tell_.capitalTaken({ first: first, second: second }))], then: [cause, small, dead], you: [hear(lines.capitalFellNear)] }
      if (lost) return { told: [plain(`${First} took the capital of ${place}, and put in a government of its own.`, `The government of ${place} fell to ${first}, and another was put in its place.`, `${Place} had a new government. ${First} had chosen it.`)], then: [['Nobody had voted for it, and there was to be no vote for two years.', 'There was to be no vote for two years.', 'No election was to be held for two years.'], cause, small, dead, ...after], you: [say(lines.capitalFell)] }
      return { told: [plain(...tell_.tookCapital({ place: place, foe: second }))], then: [cause, small, dead, ...after], you: [say(lines.theirCapital)] }
    }
    // A defeat can break the organisation that fought it, which the event then names. Nothing is said to have stayed.
    const broken = (event.actors ?? []).length > 0, kept = broken ? [] : tell_.keptBy({ foe: second, Foe: Second, border: border })
    if (where !== 'here') return { told: [plain(...tell_.wonBetween({ first: first, second: second }))], then: [cause, kept, dead], you: [where === 'near' ? hear(lines.peaceBeyond) : age < 4 ? say(lines.babies) : none] }
    return lost
      ? { told: [plain(...tell_.lostAt({ place: place, foe: first }))], then: [cause, broken ? [] : tell_.keptHome({ border: border }), dead, ...after], you: [say(home === 'away' ? lines.lostAway : lines.warLost)] }
      : { told: [plain(...tell_.wonAt({ place: place, foe: second }))], then: [cause, kept, dead, ...after], you: [say(home === 'away' ? lines.wonAway : lines.warWon)] }
  }

  switch (event.type) {
    case 'war-start': case 'conflict-rise': {
      if (where === 'world') return said({ told: [plain(`${capital(there)} went to war with itself${over}.${about}`, `Civil war came to ${there}${over}.${about}`)], then: [grave ? [`About ${people(grave.dead)} people were killed in it.`, `It killed about ${people(grave.dead)} people.`] : [], lived('it')], you: after(say(lines.babiesGrave)) })
      if (where !== 'here') return said({ told: [plain(...tell_.civilWarNear({ there: there, over: over }).map((text) => `${text}${about}`))], then: [lived('it')], you: [hear(lines.warNear)] })
      // One fight that had cooled and rose again is the same war, and is told as such.
      const returned = fight !== null && (fight.open || fight.wars.indexOf(event) > 0)
      const versions = feud?.war.map(dated) ?? []
      const tell = (...texts: string[]): Version[] => (versions.length > 0 ? texts.flatMap((text) => versions.map((how) => ({ text: text, how: how }))) : plain(...texts.map((text) => `${text}${about}`)))
      const terms = [...(settled !== null && unbroken && !returned ? [[`The settlement of ${settled} had lasted ${yearsOf(event.year - settled)}.`]] : []), ...(smouldered !== null ? [[`There had been fighting in part of the country since ${smouldered}.`, `It had smouldered in one part of the country since ${smouldered}.`, `The first shots of it had been fired in ${smouldered}.`, ...(wide ? [`Since ${smouldered} it had been a matter for some districts. Now it was everybody’s.`] : [])]] : [])]
      const told = returned ? [plain(`The war in ${place} had cooled. Now it was a war again${over}.`, `The same war in ${place} came back${over}.`, `What had been left of the war in ${place} became a war again${over}.`, `The war in ${place} had only been resting.`, ...(wide ? [`The war in ${place} was everywhere again.`] : [`The war in ${place} grew again${over}. Most of the country read about it.`]), `The quiet in ${place} had been a pause in the war.`, ...(rested >= 2 ? [`The war in ${place} moved again, after ${yearsOf(rested)} in which it had stood still.`, `The quieter years of the war in ${place} were over.`] : []))]
        : nth > 1 && same ? [tell(`The civil war in ${place} began again${over || ', for the old reason'}.`, `The war inside ${place} started again where it had stopped.`, `The old war in ${place} was back again${over}.`, `${Place} was at war with itself again${over}.`, `In ${place} the two sides of the last war went to war again${over}.`, `Civil war came back to ${place}${over}.`, `For the ${nthWord(nth)} time ${within} ${place} was at war with itself, and again${over ? over.slice(1) : ' for the old reason'}.`), plain(`For the ${nthWord(nth)} time ${within} ${place} was at war with itself, and again${over ? over.slice(1) : ' for the old reason'}.`)]
        : nth > 1 ? [tell(`Civil war came back to ${place}, this time${over ? over.slice(1) : ' over something else'}.`, `${Place} had another civil war${over}.`, `There was civil war in ${place} once more${over}.`, ...(opened ? [`${Place} was at war with itself again${over}.`] : [`For the ${nthWord(nth)} time ${within} ${place} went to war with itself${over}.`])), ...(opened ? [] : [plain(`The ${nthWord(nth)} civil war ${within} began in ${place}${over}.`)])]
        : [tell(...tell_.civilWar({ place: place, over: over }))]
      return said({ told: told, then: [...terms, lived('the war')], you: [say(wide ? lines.war : lines.warPart)] })
    }
    case 'conflict-start': {
      if (where !== 'here') return said({ told: [plain(`${next}fighting broke out${over}.${about}`, `There was shooting in ${there}, across the border${over}.${about}`)], you: [age < 4 ? say(lines.babies) : none] })
      const how = feud && !hushed ? dated(feud.fight) : ''
      const again = plain(`Fighting broke out in ${place} again${over}.`, `The old fight in ${place}${over ? `${over},` : ''} was picked up where it had been put down.`, `There was shooting in ${place} once more${over}.`)
      const first = [...tell_.fightingBegins({ place: place, over: over }), ...(nth > 1 ? [`Fighting broke out in another part of ${place}${over}.`] : [])].map((text) => `${text}${about}`).map((text) => ({ text: text, how: how }))
      return said({ told: [same ? again : first, plain(`Fighting broke out in ${place} once more${over}.`, `For the ${nthWord(nth)} time ${within} there was fighting in part of ${place}${over}.`, `In part of ${place} the shooting began again.`)], then: [], you: [say(lines.fight)] })
    }
    case 'conflict-cool':
      return said({ told: [plain(`The war in ${place} shrank to some districts, and people elsewhere began to say that it was over.`, ...(wide ? [`The war in ${place} cooled. There was still shooting, and it was no longer everywhere.`] : [`The war in ${place} cooled. There was still shooting, in fewer districts.`]), `There was less of the war in ${place}, and then a good deal less.`, `The war in ${place} was no longer called a war. It had not stopped.`, `The war in ${place} drew back from the towns.`, ...(wide ? [`Most of ${place} was quiet again. The war went on in the rest of it.`] : [`Fewer districts of ${place} were in the war, and the news gave it less time.`]), `The war in ${place} moved off to the edges of the map.`, `By then the war in ${place} was a matter of some roads and some valleys.`, `Somebody in ${place} said that the war was over, and was right about most of the country.`, `The front in ${place} came apart into places.`, ...(wide ? [`In most of ${place} the checkpoints were taken down that year.`] : [`The army took down some of its checkpoints in the districts of ${place} where the war was.`]), `The war in ${place} grew smaller. Nobody had won it, and it was tired.`, `By that year the war in ${place} had come down to a few places.`, `The war in ${place} let go of the towns, and kept some of the roads.`, ...(wide ? [`The war in ${place} had shrunk. The buses ran again in most of the country, and in some places they still turned back.`, `The curfew was lifted in most of ${place}. The war had moved off.`, `One could spend a week in ${place} by then and not meet the war.`] : [`The war in ${place} had shrunk. The buses went a few towns further, and in some places they still turned back.`, `The war in ${place} was a smaller one that year. It had not reached most people, and now it reached fewer.`]), `The war in ${place} thinned out, first by day and then by night.`)], then: [], you: [say(wide ? lines.cooling : lines.coolingPart)] })
    case 'conflict-end': {
      const what = fight && (fight.open || fight.wars.length > 0) ? 'war' : 'fighting'
      if (where !== 'here') return said({ told: [plain(...(endings[event.detail ?? ''] ?? endings['low activity']).map((ending) => ending(what, there)))], you: [say(lines.peaceNear)] })
      const how = feud && (event.detail === 'agreement' ? feud.peace : event.detail === 'low activity' ? feud.fades : undefined)
      const versions = (endings[event.detail ?? ''] ?? endings['low activity']).map((ending) => ending(what, place))
      const short = event.detail === 'agreement' ? versions : [`The ${what} in ${place} ended.`, `The ${what} in ${place} was over.`]
      return said({ told: [...(how ? [short.map((text): Version => ({ text: text, how: dated(how) }))] : []), plain(...versions), plain(`The ${what} in ${place} ended, for the ${nthWord(nth)} time ${within}.`)], then: [since, course, lived('it')], you: [say(other ? lines.peacePart : what === 'war' && wide ? lines.peace : lines.peaceFar)] })
    }
    case 'coup': {
      const simple = where === 'near' ? plain(...held(tell_.coupNearNews({ next: next, there: there }))) : hushed ? plain(...held(tell_.coupPlain(place)))
        : plainly({ leads: tell_.coupLeads(place), then: [...held(tell_.coupNews(place)), ...(calm ? tell_.coupWry(place) : [])] })
      const written = where === 'near' ? plainly({ leads: [`${next}officers took power.`, `There was a coup in ${there}, next door.`, `${next}the army overthrew the government.`], then: (own.coup ?? []).map(dated) }) : plainly({ leads: tell_.coupLeads(place), then: (own.coup ?? []).map(dated) })
      return said({ mixed: true, told: hushed ? [simple] : [written, simple, ...(nth > 1 && where === 'here' ? [plain(`For the ${nthWord(nth)} time ${within} officers took power in ${place}.`, `${Place} had its ${nthWord(nth)} coup ${within}.`)] : [])], you: hushed ? [] : [where === 'near' ? hear(lines.coupNear) : say(lines.coup)] })
    }
    case 'coup-failed':
      return said({ told: [where === 'here' ? [...plain(...tell_.coupFailedNews(place)), ...wry(...tell_.coupFailedWry(place))] : plain(`${next}some officers tried to take power and could not find the switch.`)], you: [where === 'here' ? say(lines.coupFailed) : none] })
    case 'democracy-falls': {
      const now = event.size ?? 0, tier = now > 0.5 ? 'free' : now > 0.22 ? 'half' : 'little', written = (own.falls ?? []).map(dated)
      if (where !== 'here') return said({ told: [now > 0.5 ? [] : plainly({ leads: [`${next}people became less free.`, `${next}elections no longer decided who governed.`], then: written }), plain(...(now > 0.5 ? [`${next}people became less free, by law and in small steps.`, `In ${there}, over the border, people lost some of their freedom, one law at a time.`, `${next}people could do and say a little less than the year before.`] : [`${next}elections became a ceremony.`, `In ${there}, over the border, people went on voting, and it stopped deciding anything.`]))], you: [age < 4 ? say(lines.babies) : none] })
      const leads = tell_.fallLeads({ place: place, crossed: crossed, tier: tier }), general = plainly({ leads: leads, then: held(tell_.fallsFrom({ place: place, wry: calm })[tier]) })
      return said({ mixed: tier === 'half', told: [...(tier === 'half' ? [plainly({ leads: leads, then: written })] : []), general, plain(...leads)], you: [say(tier === 'free' ? lines.fallsFree : tier === 'half' ? lines.fallsHalf : lines.fallsLittle)] })
    }
    case 'democracy-rises': {
      const now = event.size ?? 0, tier = now > 0.62 ? 'free' : now > 0.45 ? 'half' : 'little', written = (own.rises ?? []).map(dated)
      if (where !== 'here') return said({ told: [tier === 'half' ? plainly({ leads: [`${next}people became freer.`, `${next}an election decided something again.`], then: written }) : [], plain(`${next}the government grew less sure of itself, and people freer.`)], you: [age < 4 ? say(lines.babies) : none] })
      const leads = tell_.riseLeads({ place: place, crossed: crossed, tier: tier }), general = plainly({ leads: leads, then: held(tell_.risesFrom({ place: place, wry: calm })[tier]) })
      return said({ mixed: tier === 'half', told: [...(tier === 'half' ? [plainly({ leads: leads, then: written })] : []), general, plain(...leads)], you: [say(tier === 'free' ? lines.risesFree : tier === 'half' ? lines.risesHalf : lines.risesLittle)] })
    }
    case 'uprising': {
      const written = (own.uprising ?? []).map(dated)
      return where === 'here'
        ? said({ mixed: true, told: [plainly({ leads: tell_.revoltLeads(place), then: written }), plainly({ leads: tell_.revoltLeads(place), then: tell_.uprisingNews(place) }), plain(...tell_.revoltLeads(place))], you: [say(lines.uprising)] })
        : said({ told: [plainly({ leads: [`${next}a revolt brought down the government.`, `${next}crowds brought down the government.`, `${next}the government fell to its own people.`, `${next}people filled the streets until the government went.`], then: written }), plain(`${next}the people took their government back.`, `${next}there was a revolt, and it succeeded.`, `${next}the people rose, and the government was gone.`)], you: [say(lines.uprisingNear)] })
    }
    case 'takeover':
      return said({ told: [plain(`${where === 'here' ? Place : where === 'near' ? `${next}the country` : capital(there)} was taken over without a shot, by a small group with very good machines.`)], you: hushed ? [] : [say(where === 'here' ? lines.takeover : lines.takeoverAway)] })
    case 'power-changes':
      return said({ told: [plain(`${capital(actor(event.actors?.[0]))} beat ${actor(event.actors?.[1])} at the polls in ${place}.`, `${capital(actor(event.actors?.[1]))} lost an election in ${place} to ${actor(event.actors?.[0])}, and moved out.`, `There was an election in ${place}. After it ${actor(event.actors?.[0])} governed, and no longer ${actor(event.actors?.[1])}.`, `The voters of ${place} sent ${actor(event.actors?.[1])} home, and brought in ${actor(event.actors?.[0])}.`, `In ${place} the government changed hands, from ${actor(event.actors?.[1])} to ${actor(event.actors?.[0])}.`, `The election in ${place} went to ${actor(event.actors?.[0])}. For ${actor(event.actors?.[1])} it was over by ten in the evening.`, `Power in ${place} passed to ${actor(event.actors?.[0])}, and ${actor(event.actors?.[1])} handed over the keys.`, `${capital(actor(event.actors?.[0]))} won the election in ${place}, and began to say what ${actor(event.actors?.[1])} had left behind.`, `${capital(actor(event.actors?.[1]))} had governed ${place}. Now it was the turn of ${actor(event.actors?.[0])}.`)], you: [say(lines.poll)] })
    case 'interstate-war': case 'interstate-rise': {
      const [a, b] = event.places.map(name)
      const foe = event.places.find((id) => id !== iso3)
      const joined = allies.length > 0 ? [tell_.cameIn({ who: list(allies.map(name)), side: name(friend ?? undefined) })] : []
      const ally = event.detail === 'ally' ? event.about : undefined
      // An ally's reason is told with the news itself. Whoever has read it in another future is told the war alone. Next to a border that is all there was, the news is enough.
      const reason = why === null || why.kind === 'ally' ? [] : [why.text, '']
      if (where !== 'here') {
        if (ally === iso3) return said({ told: [plain(`${capital(a)} went to war with ${b}, which had attacked ${place}.`, `${capital(a)} came into the war on the side of ${place}, which ${b} had attacked.`)], you: [say(lines.warAway)] })
        const cause = ally ? [`${capital(b)} had attacked ${name(ally)}.`] : []
        const dead = grave ? [`About ${people(grave.dead)} people were killed in it.`, `It killed about ${people(grave.dead)} people.`] : []
        return said({ told: [plain(...tell_.warBetween({ a: a, b: b, feared: event.places.includes('TWN') && event.places.includes('CHN'), quarrel: why?.kind === 'quarrel' || why?.kind === 'again' }))], then: [cause, reason, joined.flat(), dead, lived('it')], you: grave ? after(say(lines.bombFar)) : [hear(where === 'near' ? lines.warBeyond : lines.warAbroad)] })
      }
      const rivalry = [own.rivals?.[event.places[1]]?.war, localOf({ words: words, iso3: event.places[1] ?? '' }).rivals?.[event.places[0]]?.war].filter((text) => text !== undefined).map(dated)
      const written = (...texts: string[]): Version[] => (rivalry.length > 0 ? texts.flatMap((text) => rivalry.map((how) => ({ text: text, how: how }))) : plain(...texts))
      const count = nth > 1 && !same ? [tell_.anotherWar({ nth: nthWord(nth), within: within })] : []
      const told = ally ? [plain(`${Place} went to war with ${name(foe)}, which had attacked ${name(ally)}.`, `${capital(name(foe))} had attacked ${name(ally)}, and ${place} went to war with it.`, `${capital(name(foe))} had attacked ${name(ally)}. ${Place} came to its defence, and was at war.`, `${capital(name(foe))} attacked ${name(ally)}, and ${place} came into the war.`, `On the side of ${name(ally)}, which had been attacked, ${place} went to war with ${name(foe)}.`, ...(ally === 'TWN' ? [`${capital(name(foe))} attacked ${name(ally)}. Before long its ships and those of ${place} were firing on each other, and that was a war too.`] : [`${Place} had promised to defend ${name(ally)}. ${capital(name(foe))} attacked it, and ${place} was at war.`, `A treaty bound ${place} to ${name(ally)}. ${capital(name(foe))} attacked, and the treaty was kept.`]))]
        : same ? [written(...tell_.warAgain({ place: place, foe: name(foe) })), plain(`For the ${nthWord(nth)} time ${within} ${place} was at war with another state, and again it was ${name(foe)}.`)]
        : [written(...tell_.warBreaksOut({ place: place, foe: name(foe), quarrel: rivalry.length > 0 || why?.kind === 'quarrel' || why?.kind === 'again' }))]
      return said({ told: told, then: [rivalry.length > 0 && !same && why?.kind === 'quarrel' ? [] : reason, joined.flat(), ...count, lived('the war')], you: [say(home === 'here' ? lines.war : home === 'air' ? lines.warAir : lines.warAway)] })
    }
    case 'clash': {
      const foe = name(event.places.find((id) => id !== iso3))
      return said({ told: [border ? plain(`Soldiers of ${place} and ${foe} shot at each other on the border.`, `There was shooting on the border between ${place} and ${foe}.`, `The armies of ${place} and ${foe} exchanged fire across the border.`, `Shots were fired on the border between ${place} and ${foe}, from both sides.`, `${Place} and ${foe} fired at each other over the border.`, `On the border with ${foe} soldiers fired, and were fired on.`, `There were shots on the border with ${foe}, and shots in answer.`, `Border troops of ${place} and ${foe} fired on each other.`, `The border between ${place} and ${foe} was under fire from both sides.`, `Fire was exchanged between ${place} and ${foe}, along the border.`) : plain(`${Place} and ${foe} fired on each other, across the countries or the water between them.`, `There was shooting between ${place} and ${foe}, which have no border to shoot across.`, `Forces of ${place} and ${foe} fired at each other, and then both stopped.`, `${Place} and ${foe} exchanged fire at a distance.`, `There was an exchange of fire between ${place} and ${foe}.`)], you: [say(border ? lines.clash : lines.clashAway)] })
    }
    case 'interstate-end': {
      const dead = event.size ? [`About ${people(event.size)} soldiers had died.`, `The war had killed about ${people(event.size)} soldiers.`, `The two armies had lost about ${people(event.size)} soldiers between them.`, `By then about ${people(event.size)} soldiers were dead.`, `The count of dead soldiers stood at about ${people(event.size)}.`, `About ${people(event.size)} soldiers of the two armies did not come home.`, ...(grave || event.size >= 1e5 ? [] : [''])] : []
      const [a, b] = event.places.map(name)
      const foe = event.places.find((id) => id !== iso3), ending = endingOf({ event: event })
      if (ending !== null && ending.winner !== null) return said(victory({ ...ending, dead: dead }))
      if (where !== 'here') return said({ told: [plain(...tell_.warOverBetween({ a: a, b: b }))], then: [dead], you: [where === 'near' ? hear(lines.peaceBeyond) : age < 4 ? say(lines.babies) : none] })
      // The two stand facing each other, and a shot can still be fired.
      if (ending?.how === 'line') return said({ told: [plain(`The war between ${place} and ${name(foe)} stopped at a ceasefire line.`, `${Place} and ${name(foe)} stopped where they stood, and a line was drawn there.`, `${Place} and ${name(foe)} agreed on a line, and to stay on either side of it.`, `A ceasefire was signed between ${place} and ${name(foe)}. It was not a peace, and nobody called it one.`)], then: [why === null ? [] : [why.text, ''], dead, since, lived('it')], you: [say(home === 'away' ? lines.peaceAway : other ? lines.peacePart : lines.peace)] })
      const texts = [`${Place} and ${name(foe)} stopped fighting.`, `The war between ${place} and ${name(foe)} ended.`, `The war with ${name(foe)} was over.`, `${Place} and ${name(foe)} called a halt.`, `There was no more war between ${place} and ${name(foe)}.`, `The shooting between ${place} and ${name(foe)} stopped.`, `${capital(name(foe))} and ${place} agreed to stop.`, `The war with ${name(foe)} came to an end.`, `${Place} was no longer at war with ${name(foe)}.`, `The fighting between ${place} and ${name(foe)} was over.`, `The war that ${place} had with ${name(foe)} was at an end.`, `Neither ${place} nor ${name(foe)} went on with the war.`]
      const rivalry = [own.rivals?.[event.places[1]]?.peace, localOf({ words: words, iso3: event.places[1] ?? '' }).rivals?.[event.places[0]]?.peace].filter((text) => text !== undefined).map(dated)
      // A way that names no place and no paper stands beside the written ones, since many futures hold the same peace.
      const general = [
        'Neither side said that it had won, and neither was asked.', 'The order to stop went down the line by hand, and arrived last where it was wanted most.', 'The guns stopped at noon, and after a while people came out to look.', 'The dead were exchanged first, and then the prisoners.', 'It ended close to where it had begun.',
        ...(grave || (event.size ?? 0) > 1e5 ? [] : ['It stopped on a Tuesday, at an hour agreed by telephone.', 'It took nine days to agree on the shape of the table, and one to agree on the rest.']),
      ]
      return said({ told: [texts.flatMap((text) => [...rivalry, ...general].map((how) => ({ text: text, how: how }))), plain(...texts, `${Place} and ${name(foe)} stopped fighting, for the ${nthWord(nth)} time ${within}.`)], then: [why === null ? [] : [why.text, ''], dead, since, lived('it')], you: [say(home === 'away' ? lines.peaceAway : other ? lines.peacePart : lines.peace)] })
    }
    case 'nuclear-use': {
      const [a, b] = event.places.map(name), starved = event.detail !== 'few', here = where === 'here', ends = !grave?.last, dead = `about ${people(event.size ?? 0)} people`
      const { by, count, many: number } = weapons ?? { by: event.places, count: 2, many: 'two' }, one = by.length === 1 ? name(by[0]) : '', target = name(event.places.find((id) => id !== by[0])), single = count === 1, few = event.detail === 'few', foe = name(event.places.find((id) => id !== iso3))
      const many = `${number} nuclear ${single ? 'weapon' : 'weapons'}`, some = single ? 'a nuclear weapon' : 'nuclear weapons', were = single ? 'was' : 'were'
      // Where only one side has them, that side used them. Where both have them the record does not say who began.
      const sent = one ? [`${capital(one)} fired ${many}.`, `${capital(many)} ${single ? 'was' : 'were'} fired, ${single ? '' : 'all of them '}by ${one}.`] : few ? [`${capital(many)} ${single ? 'was' : 'were'} fired${brought === 'war' ? ' in it' : ''}.`, `It was ${many}, and then both sides stopped.`, `They fired ${many} and no more.`, `After ${many} it stopped.`, `There ${single ? 'was' : 'were'} ${many}, and then silence.`] : [`The two sides fired ${many} between them.`, `${capital(many)} were fired${brought === 'war' ? ' in it' : ''}.`]
      const cost = starved ? [`${capital(dead)} died, most of them of the hunger that followed.`, `The harvests failed under the smoke, and ${dead} died.`, `The smoke hid the sun, nothing ripened, and ${dead} died.`, `${capital(dead)} died, fewer of them under the bombs than for want of food.`, `It grew cold and dark, the harvests failed, and ${dead} died.`] : [`${capital(dead)} died.`, `${single ? 'The bomb' : 'The bombs'} killed ${dead}.`, `The dead were ${dead.replace(' people', '')}.`, `By the end of that week ${dead} were dead.`, `${capital(dead)} did not live to the end of the month.`]
      const living = grave || !here ? lived('that year') : chance({ place: place, lived: spared, last: false, what: 'that year', came: came })
      // It ended the war only where the record has the end of the war in the same year.
      const over = !(here && ends && fight?.over === event.year) ? [] : brought !== 'war' ? ['That was the whole of the war, and it was over.', 'The war that followed was over before the year was.', 'The two sides stopped within the year.', 'The same year the two made an end of it.'] : still ? ['The war was over before the year was.', 'It ended the war within days.', 'With that the war was over, and nobody spoke of who had won.'] : [`The war with ${foe} was over before the year was.`, `It ended the war with ${foe} within days.`, `With that the war with ${foe} was over, and nobody spoke of who had won.`]
      const close = say(grave && grave.lived < 0.97 ? lines.bombGrave : here && !grave ? lines.bombHome : lines.bomb)
      // Most uses of the bomb come out of a crisis, with no war before them. Then none is named, and what there was is said behind it.
      const behind = brought === 'crisis' ? (why?.ways ?? []) : brought === 'shooting' ? ['The two had been shooting at each other already, and it had not been called a war.', 'There had been shots between the two before that.'] : brought === 'line' ? ['There had been a ceasefire between the two, and no peace.', 'The two had stopped at a ceasefire line, and it had not held.'] : []
      const told = brought !== 'war'
        ? before
          ? plain(...(one ? [`${capital(some)} ${were} used again, by ${one}, on ${target}.`, `${capital(one)} used ${some} on ${target}. It was not the first use since 1945.`, `It happened again. ${capital(one)} used ${some} on ${target}.`] : [`${capital(some)} ${were} used again, this time between ${a} and ${b}.`, `It happened again. ${capital(some)} ${were} used between ${a} and ${b}.`, `Between ${a} and ${b} ${some} ${were} used, and not for the first time since 1945.`]))
          : plain(...(one ? [`${capital(one)} used ${some} on ${target}, the first since 1945.`, `${capital(one)} did what nobody had done since 1945, and used ${some}. ${single ? 'It was' : 'They were'} fired at ${target}.`, `For the first time since 1945 ${some} ${were} used. ${capital(one)} used ${single ? 'it' : 'them'} on ${target}.`, `${capital(target)} had no nuclear weapons. ${capital(one)} had, and used ${single ? 'one' : 'them'}, the first since 1945.`]
            : [`${capital(some)} ${were} used between ${a} and ${b}, the first since 1945.`, `What had not happened since 1945 happened between ${a} and ${b}: ${some} ${were} used.`, `For the first time since 1945 ${some} ${were} used. It was between ${a} and ${b}.`, `${capital(a)} and ${b} were not at war when ${some} ${were} used between them, the first since 1945.`, `There was no war yet between ${a} and ${b} when ${some} ${were} used, the first since 1945.`].slice(0, brought === 'crisis' ? 5 : 3)))
        : before
        ? plain(...(one ? [`${capital(one)} used ${some} in its war with ${target}. It was not the first use since 1945.`, `${capital(some)} ${were} used again, by ${one}, in its war with ${target}.`] : [`${capital(some)} ${were} used again, in the war between ${a} and ${b}.`, `The war between ${a} and ${b} became a nuclear one. It was not the first.`, `It happened again. In the war between ${a} and ${b} ${some} ${were} used.`]))
        : plain(...(one ? [`${capital(one)} used ${some} in its war with ${target}, the first in any war since 1945.`, `In its war with ${target}, ${one} did what nobody had done since 1945, and used ${some}.`, `For the first time since 1945 ${some} ${were} used in a war. ${capital(one)} used ${single ? 'it' : 'them'} on ${target}.`, `${capital(target)} had no nuclear weapons. ${capital(one)} had, and used ${single ? 'one' : 'them'} in their war.`, `The war between ${one} and ${target} became a nuclear one. Only ${one} had such weapons.`]
          : [`${capital(some)} ${were} used in the war between ${a} and ${b}, the first in any war since 1945.`, `The war between ${a} and ${b} became a nuclear one.`, `For the first time since 1945 ${some} ${were} used in a war, the one between ${a} and ${b}.`, `Both ${a} and ${b} had nuclear weapons, and in their war they were used.`, `What had not happened since 1945 happened between ${a} and ${b}: ${some} ${were} used.`]))
      return said({ told: [told], then: [behind, sent, cost, living, over], you: after(starved ? join(say(lines.hunger), close) : close) })
    }
    case 'pandemic': {
      const dead = people(event.size ?? 0), made = event.about === 'engineered'
      const texts = made ? [`An epidemic went round the world, and this one had been made by somebody. It killed about ${dead} people.`, `A disease made by people killed about ${dead} people.`, `About ${dead} people died of a disease that had been designed.`]
        : nth > 1 ? tell_.epidemicsAgain({ dead: dead, nth: nthWord(nth), within: within }) : tell_.epidemics(dead)
      return said({ told: [plain(...texts)], then: [lived('it')], you: after(grave && grave.lived < 0.98 ? say(lines.plagueGrave) : say(lines.plague, 'plague')) })
    }
    case 'ai': case 'ruin': {
      if (event.type === 'ruin') {
        const dead = `about ${people(event.size ?? 0)} people`
        return said({ told: [plain(...tell_.ruins)], then: [event.size ? [`${capital(dead)} died.`, `Before the year was out ${dead} were dead.`, `It killed ${dead}.`] : [], lived('that year')], you: [] })
      }
      if (event.about === 'remote-work') return said({ told: news(lines.news.desks), you: [say(lines.desks, 'desks')] })
      if (event.about === 'robots') return said({ told: news(lines.news.robots), you: [say(lines.robots, 'robots')] })
      return said({ told: [plain(...tell_.escapes(people(event.size ?? 0)))], then: [lived('it')], you: after(say(lines.escape)) })
    }
    case 'hazard': {
      const id = event.about ?? '', kind = words.hazards[id]?.kind ?? ''
      const { first, rest } = headline(disasterTold({ words: words, event: event }) ?? { headline: 'The ground moved', aside: '' })
      const dead = (event.size ?? 0) >= 50 ? [`About ${people(event.size ?? 0)} people died.`, `It killed about ${people(event.size ?? 0)} people.`, `The dead were about ${people(event.size ?? 0)}.`, `There were about ${people(event.size ?? 0)} dead.`] : []
      // A reader who has met the headline before reads a plain sentence. It speaks of an earlier one only where there was one, and names its year only where this life has told it.
      const sky = kind === 'impact', called = disasterNamed(id)
      const again = nth < 2 ? (sky ? 'An asteroid came down as far as the upper air, and burst there.' : `The ${called} came that year.`)
        : settled === null ? (sky ? `An asteroid burst in the air, for the ${nthWord(nth)} time ${within}.` : `The ${called} came, for the ${nthWord(nth)} time ${within}.`)
        : sky ? `Another asteroid burst in the air, as one had in ${settled}.` : `The ${called} came again, as in ${settled}.`
      const struck = event.places[0] === iso3
      const you = lines.skies[id] ?? (!struck ? undefined : /earthquake|tsunami/.test(kind) ? lines.quake : /flood|storm|landslide/.test(kind) && kind !== 'solar storm' ? lines.water : /volcano/.test(kind) ? lines.ash : undefined)
      // Where people died there is nothing to smile at.
      const told = you === undefined || (id === 'carrington-storm' && where !== 'here') ? none : struck ? waysOf({ lines: you, reader: { ...reader, calm: calm && dead.length === 0 }, lands: lands }) : heard({ ways: waysOf({ lines: you, reader: { ...reader, calm: calm && dead.length === 0 }, lands: lands }), lines: you, reader: reader })
      return said({ told: id === 'asteroid-20-metres' && nth < 2 && dead.length === 0 ? [[{ text: first, how: rest }, ...news(lines.news.asteroid).flat().flatMap(({ text }, k) => [k, k + 3].map((at): Version => ({ text: text, how: lines.burst[at % lines.burst.length] })))]] : [nth > 1 ? [] : dead.length > 0 ? dead.map((toll) => ({ text: `${first} ${toll}`, how: grave || (event.size ?? 0) >= 1e6 ? '' : rest })) : [{ text: first, how: rest }], plain(...(dead.length > 0 ? dead : ['It was smaller than had been feared.']).map((toll) => `${again} ${toll}`))], then: [grave ? lived('that year') : []], you: after(grave ? join(told, say(lines.babiesGrave)) : waysIn(told) > 0 || age >= 4 ? told : say(lines.babies)) })
    }
    case 'famine': {
      const dead = people(hunger?.famine.dead ?? event.size ?? 0)
      if (where !== 'here' || !hunger) return said({ told: [plain(`There was a famine next door, in ${there}. About ${dead} people died of it.`, `${next}food ran out, and about ${dead} people died.`, `In ${there}, over the border, about ${dead} people died of hunger and of the diseases that come with it.`)], you: [say(lines.famineNear)] })
      const { famine: { from, to, over: past }, lived: share, whole } = hunger, years = to - from + 1
      const texts = !past ? [`A famine began in ${place}. By the time this history ends it had killed about ${dead} people.`, `Food ran short in ${place}, and it was still short when this history ends. About ${dead} people had died by then.`]
        : years === 1 ? [`There was a famine in ${place}. About ${dead} people died of it.`, `Food ran out in ${place}, and about ${dead} people died.`, `${Place} went hungry that year. About ${dead} people did not live through it.`, `There was not enough to eat in ${place}. About ${dead} people died, of hunger or of the illnesses that come with it.`]
        : [`A famine began in ${place}. It was to last ${yearsOf(years)}, and to kill about ${dead} people.`, `Food ran short in ${place}, and stayed short until ${to}. About ${dead} people died of it.`, `There was not enough to eat in ${place}, that year or in the ${years === 2 ? 'next' : `${inWords(years - 1)} after it`}. About ${dead} people died.`, `${Place} went hungry, and was hungry until ${to}. About ${dead} people died in those years for want of food.`]
      return said({ told: [plain(...texts)], then: [chance({ place: place, lived: share, last: false, what: whole ? 'it' : 'the years of it that you knew', came: came }).filter((text) => !/It passed/.test(text))], you: [say(share < 0.97 ? lines.famineDeep : lines.famine)] })
    }
    case 'shortage': {
      const good = goodName[event.about ?? ''] ?? 'goods', size = event.size ?? 1
      const price = size >= 2 ? `went to ${size.toFixed(1)} times what it had been` : `rose by ${Math.round((size - 1) * 100)} per cent`
      if (event.detail === 'harvest') return said({
        told: [where === 'here'
          ? plain(...tell_.harvestsHere({ place: place, price: price }))
          : plain(...tell_.harvests({ price: price }))],
        you: [say(lines.harvest)],
      })
      return said({ told: [plain(...tell_.shortages({ good: good, price: price, few: ['chips', 'batteries', 'magnets', 'medicine'].includes(event.about ?? '') }))], you: [say(lines.shortage[event.about ?? ''])] })
    }
    case 'slump':
      return where === 'here'
        ? said({ mixed: true, told: [local(own.slump), plain(...tell_.slumpNews(place))], you: [say(lines.slump, 'slump')] })
        : said({ told: news(lines.news.slump), you: [say(lines.slump, 'slump')] })
    case 'warming': {
      const step = event.size === 2 ? 'two' : event.size === 3 ? 'three' : 'four'
      const late = `The world had warmed by ${step} degrees. The panel that said so had been saying ${event.size === 2 ? 'nearly' : 'when'} for years.`
      return said({ told: [...news(lines.news.degrees).map((group) => group.map(({ text }) => ({ text: text.replaceAll('{step}', step).replaceAll('{Step}', capital(step)) }))), plain(late)], you: [event.size === 2 ? say(lines.degrees[2], 'degrees') : say(lines.degrees[event.size ?? 3] ?? lines.degrees[3])] })
    }
    case 'technology': {
      const told = words.technologies[event.about ?? '']
      const { first, rest } = headline(told)
      const close = hear(lines.mine[event.about ?? ''])
      return said({ told: [[first, ...(lines.headlines[event.about ?? ''] ?? [])].map((text) => ({ text: text, how: waysIn(close) > 0 || !calm ? '' : rest }))], you: [waysIn(close) > 0 ? close : age < 4 ? say(lines.babies) : rest ? none : say(lines.areas[told?.kind ?? ''])] })
    }
    case 'scheduled': {
      const id = event.about ?? ''
      const { first, rest } = headline(words.scheduled[id])
      const close = join(hear(lines.mine[id]), /eclipse/.test(id) && where === 'here' ? say(lines.eclipse) : none)
      const texts = [first, ...(lines.headlines[id] ?? [])].map((text) => ({ text: text, how: waysIn(close) > 0 ? '' : rest }))
      return said({ told: id === 'halley-returns' ? news(lines.news.comet) : [texts], you: [waysIn(close) > 0 ? close : age < 4 ? say(lines.babies) : none] })
    }
    case 'scheduled-off':
      return said({ told: [plain(calledOff({ event: event, words: words }))], you: [age < 4 ? say(lines.babies) : say(lines.calledOff)] })
    case 'thread': {
      const told = words.threads[event.about ?? '']
      const { first, rest } = headline({ headline: own.threads?.[event.about ?? ''] ?? `${told?.title ?? place}.`, aside: '' })
      const kind = say(lines.stories[`${told?.kind ?? ''} ${event.detail ?? ''}`])
      // A story someone wrote out needs no line of ours beside it, except for a reader too small to have followed it.
      return said({ told: [[{ text: where === 'here' ? first : besideSaid({ there: there, text: first }), how: rest }]], you: [age < 4 ? say(event.detail === 'good' ? lines.babies : lines.babiesPlain) : rest || where !== 'here' ? none : kind] })
    }
    case 'move': {
      const texts = nth > 1 && settled !== null
        ? [`The settlement of ${settled} in ${place} was opened and signed again.`, `What had been settled in ${place} in ${settled} was settled a second time.`, ...(unbroken ? [`The settlement of ${settled} in ${place} had lasted ${yearsOf(event.year - settled)}, and a second one was signed over the same matter.`] : [])]
        : feud ? (told.includes(feud.over) ? tell_.settledAgain({ place: place }) : tell_.settledNews({ place: place, over: feud.over })) : [`A settlement was signed in ${place}.${about}`]
      const old = words.divides[event.about ?? '']?.since
      return said({ told: [texts.map((text) => ({ text: text, how: nth > 1 && settled !== null ? '' : feud ? dated(feud.peace) : '' }))], then: old === undefined || (nth > 1 && settled !== null) ? [] : [tell_.quarrelledSince({ since: old, year: event.year })], you: [say(lines.settled)] })
    }
    default: return said({ told: [] })
  }
}
