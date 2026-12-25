/**
 * What became of the century after a life that ends within it: told by the ages of somebody of that life who lived on, a child, a sister or brother, or the friend from school.
 * Everything in it is the record's. The one quiet sentence at the end is about what that person kept.
 */

import { causeIn } from './life-death.ts'
import { inWords } from './life-lines.ts'
import { named, type Cast } from './life-people.ts'
import type { Fate } from './fate.ts'
import { dollars } from './life-words.ts'
import type { Words } from './words.ts'

export type After = {
  /** Null where nobody of this life outlived the reader by some years. */ who: 'child' | 'sibling' | 'friend' | null
  /** "your sister", or an empty text. */ name: string
  text: string; lines: { n: number; year: number; age: number | null; text: string }[]
  close: { year: number; age: number | null; text: string }
}
export type Witness = { who: 'child' | 'sibling' | 'friend'; born: number; dies: number | null; fate: Fate | null; name: string; she: string }
/** The fewest years that somebody has to live on to have something to tell. */
const least = 4
/** The one who lives longest after the reader. */
export function witnessOf({ cast, end, known }: { cast: Cast; end: number; /** The last year of the record. */ known: number }): Witness | null {
  const sexes = { daughter: 'She', son: 'He', child: 'They', sister: 'She', brother: 'He' } as const, { child, sibling, friend } = cast
  const all: Witness[] = [
    ...(child === null || child.born >= end ? [] : [{ who: 'child' as const, born: child.born, dies: child.dies, fate: child.fate, name: `your ${child.word}`, she: sexes[child.word] }]),
    { who: 'sibling', born: sibling.born, dies: sibling.dies, fate: sibling.fate, name: `your ${sibling.word}`, she: sexes[sibling.word] },
    { who: 'friend', born: friend.born, dies: friend.dies, fate: friend.fate, name: 'your friend from school', she: friend.she ? 'She' : 'He' },
  ]
  const until = ({ dies }: Witness): number => dies ?? known + 1
  return all.filter((one) => until(one) - end >= least).reduce<Witness | null>((best, one) => (best === null || until(one) > until(best) ? one : best), null)
}
const capital = (text: string): string => `${text[0].toUpperCase()}${text.slice(1)}`
/** How the coda opens. */
export function openingOf({ witness, end, place }: { witness: Witness | null; end: number; place: string }): string[] {
  if (witness === null) return [`This is what became of ${place} after that.`, `The record of ${place} goes on.`]
  const { name, born, she } = witness, were = she === 'They' ? 'were' : 'was', age = `${she} ${were} ${end - born === 0 ? 'born' : inWords(end - born)} that year.`
  return [`${capital(name)} lived on. ${age}`, `The rest was ${name}’s to see. ${age}`, `${capital(name)} saw what came after. ${age}`]
}
/** What somebody who outlived the reader kept of them. It is said once, and quietly. */
const keeps: Record<Witness['who'], readonly string[]> = {
  sibling: ['{She} said your name on one day of every year.', '{She} had your coat, and wore it when it was cold enough.', '{She} had told {hers} neighbours who you were.', '{She} had kept your school bag, and what was in it.', '{She} was the last one who knew what you had been like at six.', '{She} still set out two cups when {she} was not thinking.', '{She} had your half of the photographs as well.', '{She} still slept on {hers} own side of the room.',
    '{She} finished the argument for both of you, on long drives.', '{She} went on buying the biscuits that only you had liked.', '{She} had one letter of yours that {she} had never opened, for a bad day.', '{She} put your name first when {she} counted the family.', '{She} laughed as you had, and frightened people.', '{She} had the recipe, with your remarks.', '{She} told {hers} doctors about you, under “family”.', '{She} never sold the boat, the bicycle or whatever it was that you had shared.', '{She} rang your old number once, and hung up before it rang.', '{She} was asked at a party whether {she} was an only child, and left early.', '{She} had taken your side in one old matter, at last.', '{She} still walked on the inside of the pavement, where you had put {her}.', '{She} had planted something for you, and it was in everybody’s way.'],
  friend: ['{She} told the one about the two of you to people who had never met you.', '{She} went to see your mother’s street once a year.', '{She} had the book that you had lent {her}.', '{She} had given a child your name.', '{She} still knew your telephone number.', '{She} had never let anybody else finish that story.', '{She} still had the bet in writing.', '{She} had kept the seat next to {her} free for a long time.',
    '{She} had never found anybody else who knew when to laugh at that.', '{She} had your pencil.', '{She} raised a glass in your direction every winter, and it was the right direction.', '{She} had gone on losing to you at cards, in {hers} accounts of it.', '{She} wrote to your family every year, and always the same page.', '{She} had walked to the top of the hill that you never got to, and had told you about it aloud.', '{She} still said “we” about school.', '{She} had a dog in the end, and gave it your second name.', '{She} had paid back what {she} owed you, to somebody who needed it.', '{She} was the last one who could do your voice.', '{She} had your umbrella, and it had never been a good one.', '{She} told a schoolclass about you, and made you two years older and much braver.', '{She} had kept the list of things that you were both going to do. Two were left.'],
  child: ['{She} had your hands, and had been told so.', '{She} had the photographs, with your writing on the backs.', '{She} still made it the way you did.', '{She} had been asked what you were like, and had told it well.', '{She} kept your watch wound.', '{She} said things that you used to say, and noticed it afterwards.', '{She} still had the key to your door.', '{She} had grown as old as you, and then older, and counted it.',
    '{She} had your laugh, and only used it at home.', '{She} still parked where you had parked.', '{She} had found out what you had paid for {her}, over the years, and in what way.', '{She} had taught somebody the song.', '{She} kept your chair at the table, and lent it to guests whom {she} liked.', '{She} had been angry with you for one thing, and by then {she} had done it too.', '{She} went to see your street, and asked at the bakery.', '{She} still corrected people who got your name wrong.', '{She} had your shoes in a box, and could not have said why.', '{She} read out what you had written in the cookery book, crumbs and all.', '{She} had told {hers} own children which of your stories were true, and had the numbers wrong.', '{She} cut bread as you had, towards the thumb.', '{She} carried your photograph behind {hers} papers, and policemen had asked.'],
}
/** How the coda ends: with the end of the witness, or where they stand when the record closes, and what they kept. */
export function endingsOf({ witness, mine, end, known, stop, words, cast }: { witness: Witness; /** The age at which the reader died. */ mine: number; end: number; known: number; stop: number | null; words: Words; cast: Cast }): { year: number; age: number; lead: string; keeps: string[] } {
  const { she, born, dies, fate, who } = witness, were = she === 'They' ? 'were' : 'was', year = dies ?? stop ?? known, age = year - born, what = fate === null ? '' : causeIn({ fate: fate, words: words })
  const lead = dies !== null ? `${she} ${fate?.cause === 'war' || fate?.cause === 'disaster' ? 'was killed' : 'died'}${what === '' ? '' : ` in ${what},`} in ${dies}, at ${age}.` : stop !== null ? `The record breaks off in ${stop}. ${she} ${were} ${age} that year.` : `In ${known} ${she === 'They' ? 'they' : she.toLowerCase()} ${were} ${age}.`
  const small = end - born < 6, fits = (text: string): boolean => (!small || !/made it the way|things that you used/.test(text)) && (age > mine || !/grown as old/.test(text)) && (mine < 60 || !/school bag/.test(text))
  return { year: year, age: age, lead: lead, keeps: keeps[who].filter(fits).map((text) => named({ text: text, cast: cast, about: who })) }
}
/** What the country had come to at the end of the record, beside the year in which the reader died. */
export function landOf({ place, known, there, before, after }: { place: string; known: number; /** Whether the sentence before it stands in the last year already. */ there: boolean; before: { income: number; life: number }; after: { income: number; life: number } }): string {
  const [then, now] = [before, after].map(({ income }) => dollars(income)), times = after.income / before.income
  return `${there ? 'Half' : `In ${known} half`} the people of ${place} lived on ${then === now || Math.abs(times - 1) < 0.08 ? `more than ${now} a day, about as in the year you died` : `${times < 1 ? 'less' : 'more'} than ${now} a day, where it had been ${then} in the year you died`}. A newborn could expect to live to ${Math.round(after.life)}.`
}
