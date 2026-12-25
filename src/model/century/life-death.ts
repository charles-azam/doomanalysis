/**
 * How the drawn death of fate.ts is told: the plain fact with its cause as the record has it, how others of the same birth fared, and then what became of the century, by somebody who lives on.
 * An early death is told in few words, and nothing light comes after it.
 */

import type { Fate, Table } from './fate.ts'
import type { Fight } from './life-record.ts'
import { aged, inWords } from './life-lines.ts'
import type { Words } from './words.ts'

/** From this age on an ordinary death is told without the word illness. */
const old = 65
/** Whether a death comes too soon for a word after it: in a war or a catastrophe at any age, and else where few of the same birth have died before. */
export const isEarly = ({ fate: { age, cause }, table }: { fate: Fate; table: Table }): boolean => cause !== 'illness' || age < 55 || (age < 70 && table.younger(age) < 0.25)

const disasterOf = (kind: string): string => /earthquake|flood|eruption|storm|tsunami/.exec(kind)?.[0] ?? 'disaster'
/** What a war is called in a sentence on somebody who died in it. The record says that they did, and not by whose hand. */
export const warOf = ({ fight, year, words }: { fight: Fight | null; year: number; words: Words }): string =>
  fight === null ? 'the war' : fight.foe !== null ? `the war with ${words.names[fight.foe] ?? 'a neighbour'}` : fight.open || (fight.wars[0]?.year ?? Infinity) <= year ? 'the war' : 'the fighting'
/** What killed somebody, as it stands after "died in": empty for an ordinary death. */
export function causeIn({ fate, words }: { fate: Fate; words: Words }): string {
  switch (fate.cause) {
    case 'illness': return ''
    case 'war': return warOf({ fight: fate.fight, year: fate.year, words: words })
    case 'epidemic': return 'the epidemic'
    case 'famine': return 'the famine'
    case 'winter': return 'the hunger after the bombs'
    case 'bomb': return 'the week of the bombs'
    case 'disaster': return `the ${disasterOf(words.hazards[fate.event?.about ?? '']?.kind ?? '')}`
    case 'machines': return 'the escape of the machines'
  }
}
/** The reader's own death. Nothing in it is a guess: the year and the cause are the record's, and an ordinary death is called an illness. */
export function dyingOf({ fate, words }: { fate: Fate; words: Words }): string[] {
  const { year, age, cause } = fate, are = `You are ${aged(age)}.`, what = causeIn({ fate: fate, words: words }), What = `${what[0]?.toUpperCase() ?? ''}${what.slice(1)}`
  switch (cause) {
    case 'illness':
      return age >= old
        ? [`You die in ${year}, at ${age}.`, `You live to ${age}, and die in ${year}.`, `Your last year is ${year}. ${are}`, `You are ${age} when you die, in ${year}.`, `In ${year} you die, at ${age}.`, `You get to ${age}, and die in ${year}.`]
        : [`You fall ill in ${year}, and die that year. ${are}`, `You die of an illness in ${year}. ${are}`, `In ${year} you fall ill, and do not get well. ${are}`, `An illness ends your life in ${year}. ${are}`]
    case 'war': return [`You are killed in ${what}, in ${year}. ${are}`, `You do not live through ${what}. You die in ${year}, at ${age}.`, `You die in ${what}, in ${year}. ${are}`]
    case 'epidemic': return [`You die in the epidemic of ${year}. ${are}`, `You fall ill in the epidemic of ${year}, and do not get well. ${are}`, `The epidemic of ${year} is the end of your life. ${are}`]
    case 'famine': return [`You die in the famine, in ${year}. ${are}`, `You do not live through the famine. You die in ${year}, at ${age}.`]
    case 'winter': return [`The harvests fail in ${year}, and you do not live through the hunger. ${are}`, `You die of hunger in ${year}, the year of the bombs. ${are}`]
    case 'bomb': return [`You are killed by the bombs of ${year}. ${are}`, `You die in ${year}, in the week of the bombs. ${are}`]
    case 'disaster': return [`You are killed in ${what} of ${year}. ${are}`, `${What} of ${year} is the end of your life. ${are}`]
    case 'machines': return [`You do not live through ${year}, the year in which the system escaped. ${are}`]
  }
}
/** How somebody of this life died, in the reader's time: "Your brother was killed in the war that year. He was 34." */
export function lossOf({ who, she, fate, words }: { /** "Your brother". */ who: string; /** "He", "She" or "They". */ she: string; fate: Fate; words: Words }): string {
  const { cause, age } = fate, what = causeIn({ fate: fate, words: words }), were = `${she} ${she === 'They' ? 'were' : 'was'} ${inWords(age)}.`
  return cause === 'illness' ? `${who} died that year, at ${age}.` : cause === 'war' || cause === 'disaster' ? `${who} was killed in ${what} that year. ${were}` : `${who} died in ${what} that year. ${were}`
}

/** A share as people say it: "three in a hundred", "one in a thousand". Null where it is hardly anybody. */
function inHundred(share: number): { count: number; text: string } | null {
  for (const [of, all] of [[100, 'a hundred'], [1000, 'a thousand']] as const) { const count = Math.round(share * of); if (count > 0) return { count: count, text: `${inWords(count)} in ${all}` } }
  return null
}
const capital = (text: string): string => `${text[0].toUpperCase()}${text.slice(1)}`
/** How others of the same birth fare in this future: how old they get in the middle, and how many of them died younger. Those born by now are counted from today, like the reader. */
export function othersOf({ table, fate, born, place, today }: { table: Table; fate: Fate; born: number; place: string; /** The last year before the first in which the reader could die. */ today: number }): string {
  const those = born <= today ? `Of the people born in ${place} in ${born} who are alive today` : `Of the people born in ${place} in ${born}`
  if (!fate.within) { const there = 1 - table.younger(2100 - born), some = there > 0.995 ? 'nearly all' : (inHundred(there)?.text ?? 'hardly any'); return `${those}, ${some} ${some.startsWith('one ') ? 'is' : 'are'} there in 2100 in this future.` }
  const less = table.younger(fate.age), few = less > 0.995 ? null : inHundred(less)
  return `${those}, half live past ${table.half} in this future. ${less > 0.995 ? 'Hardly anybody lives longer than you.' : few === null ? 'Hardly anybody dies younger than you.' : `${capital(few.text)} ${few.count === 1 ? 'dies' : 'die'} younger than you.`}`
}
/** All that is said of somebody who does not live to be sixteen. */
export function tooSoon({ table, born, place, today }: { table: Table; born: number; place: string; today: number }): string {
  const some = inHundred(table.younger(16)), all = some?.text.endsWith('hundred') ? 'a hundred' : 'a thousand', those = born <= today ? `children born in ${place} in ${born} who are alive today` : `children born in ${place} in ${born}`
  return `In this future you do not live to be sixteen. ${some === null ? `Hardly any of the ${those} die so young.` : `Of ${all} ${those}, ${inWords(some.count)} ${some.count === 1 ? 'does' : 'do'} not.`}`
}
/** The same in half a line, for a page that is about something else. */
export const diesSaid = ({ year, age }: { year: number; age: number }): string => (age < 16 ? 'In this future you do not live to be sixteen.' : `You die in ${year}, at ${age}.`)
