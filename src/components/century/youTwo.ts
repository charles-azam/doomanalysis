import { called, type Role } from '../../model/century/life-people.ts'
import type { Life, Moment, Own } from '../../model/century/life.ts'
import { yearsOf } from '../../model/century/life-words.ts'

/** One line of several lives: a year, and what it was to each of them. A side without words was not there, or has nothing to say. */
export type Row = { year: number; /** What happened, where more than one was there for it: said once. */ what: string; sides: (Said | null)[] }
export type Said = { age: number; text: string; you: string; /** The first or the last line of a life. */ edge: boolean }
/** A life on the page, and who it is to whoever holds the page. */
export type Shown = { life: Life; role: Role | null; /** What stands over it instead, where one life is shown with and without an event. */ title?: string }

const personal = (moment: Moment): boolean => /\b(you|your)\b/i.test(moment.you)
const worth = (moment: Moment): number => moment.size * 2 + (personal(moment) ? 5 : 0) + (moment.stage ? 1 : 0)
/** The best of some years, a few of them, none within three years of another. */
function best<T>({ from, worth: value, year, most, taken }: { from: T[]; worth: (entry: T) => number; year: (entry: T) => number; most: number; taken: number[] }): T[] {
  const kept: T[] = []
  for (const entry of [...from].sort((a, b) => value(b) - value(a) || year(a) - year(b))) if (kept.length < most && ![...taken, ...kept.map(year)].some((other) => Math.abs(other - year(entry)) < 3)) kept.push(entry)
  return kept
}
const deaths = new Set<Own['kind']>(['father', 'mother', 'parent', 'friend', 'grandmother', 'grandfather'])
/** What the end of one life is in another: in the words of that life where it has them, and else in so many words. */
function deathIn({ of, to, two }: { of: Life; to: Life; /** Whether there are only two of them. */ two: boolean }): Said | null {
  if (of.last.why !== 'dies' || of.last.year <= to.first.year || of.last.year > to.last.year) return null
  const own = to.own.find((entry) => entry.year === of.last.year && deaths.has(entry.kind) && new RegExp(`^(?:Your|One of your) .* died that year, at ${of.last.age}\\.`).test(entry.text)), age = of.last.year - to.born, born = of.born === to.born ? `in ${of.place}` : `in ${of.born}`
  return { age: age, text: own?.text ?? `The ${two && of.born === to.born && of.iso3 === to.iso3 ? 'other one' : `one born ${born}`} died that year, at ${of.last.age}.`, you: '', edge: false }
}
/** Lives of one century on one line of years: all that more than one of them was there for, a few things of each alone, where each begins and ends, and what the end of one was to the others. */
export function rowsOf({ lives, alone = 3 }: { lives: Life[]; /** How many entries each keeps for itself. */ alone?: number }): Row[] {
  const none = (): (Said | null)[] => lives.map(() => null), only = (side: number, said: Said): (Said | null)[] => lives.map((_, k) => (k === side ? said : null))
  const all = [...new Set(lives.flatMap((life) => life.moments.map((moment) => moment.n)))].sort((x, y) => x - y)
  const held = all.map((n) => ({ n: n, of: lives.map((life) => life.moments.find((moment) => moment.n === n) ?? null) })), shared = held.filter(({ of }) => of.filter((moment) => moment !== null).length > 1)
  const passed = lives.flatMap((of, k) => lives.flatMap((to, side) => { const said = side === k ? null : deathIn({ of: of, to: to, two: lives.length === 2 }); return said === null ? [] : [{ year: of.last.year, side: side, said: said }] }))
  // A year in which two of the others died holds both.
  const rows: Row[] = shared.map(({ of }): Row => { const one = of.find((moment) => moment !== null)!; return { year: one.year, what: one.text, sides: of.map((moment) => (moment === null ? null : { age: moment.age, text: '', you: moment.you, edge: false })) } })
  for (const { year, side, said } of passed) rows.push({ year: year, what: '', sides: only(side, said) })
  lives.forEach((life, side) => {
    const others = lives.filter((other) => other !== life), taken = [life.last.year, ...passed.filter((entry) => entry.side === side).map(({ year }) => year)], used = new Set(shared.map(({ n }) => n))
    type Mine = { year: number; said: Said; worth: number }
    // The years that one of them has alone come first, and so does what concerns another life on the page.
    const lonely = (year: number): number => (others.every((other) => year > other.last.year || year < other.first.year) ? 4 : 0)
    const mine: Mine[] = [
      ...life.moments.filter((moment) => !used.has(moment.n)).map((moment): Mine => ({ year: moment.year, said: { age: moment.age, text: moment.text, you: moment.you, edge: false }, worth: worth(moment) + lonely(moment.year) })),
      ...life.own.filter((own) => !(deaths.has(own.kind) && passed.some((entry) => entry.side === side && entry.year === own.year))).map((own): Mine => ({ year: own.year, said: { age: own.age, text: own.text, you: '', edge: false }, worth: 9 + (others.some((other) => other.born === own.year) ? 20 : 0) })),
    ]
    for (const { year, said } of best({ from: mine, worth: (entry) => entry.worth, year: (entry) => entry.year, most: alone, taken: taken })) rows.push({ year: year, what: '', sides: only(side, said) })
    const { first, last } = life
    rows.push({ year: first.year, what: '', sides: only(side, { age: first.age, text: '', you: '', edge: true }) }, { year: last.year, what: '', sides: only(side, { age: last.age, text: last.close, you: '', edge: true }) })
  })
  const opening = (row: Row): number => (row.sides.some((said) => said?.edge && said.text === '') ? 0 : row.what !== '' ? 1 : 2)
  rows.sort((x, y) => x.year - y.year || opening(x) - opening(y))
  // Two lines of one year, each with another side, are one.
  const merged: Row[] = []
  for (const row of rows) {
    const last = merged.at(-1)
    if (last?.year === row.year && last.what === '' && row.what === '' && opening(last) === opening(row) && !last.sides.some((said, side) => said !== null && row.sides[side] !== null)) merged[merged.length - 1] = { year: row.year, what: '', sides: none().map((_, side) => last.sides[side] ?? row.sides[side]) }
    else merged.push(row)
  }
  return merged
}
/** What nobody forgets, in the words of a life. */
const heavy = /\b(war|died|killed|disease|virus|epidemic|weapons?|hunger|famine|coup|obey\w*|told to stop)\b/i
/**
 * How old each of two people was in the gravest thing they both lived through, and when the first of them died: "You were 67, and they were 12."
 * The one who holds the page is "you", and the other is "they". Without a "you" both go by their births.
 */
export function agesTogether({ lives: [a, b] }: { lives: [Shown, Shown] }): { year: number; ages: string; what: string }[] {
  const mine = b.role === 'me' ? b : a, other = mine === a ? b : a, own = mine.role === 'me', alike = mine.life.born === other.life.born
  const born = ({ life }: Shown): string => `the one born in ${alike ? life.place : life.born}`, big = (text: string): string => text[0].toUpperCase() + text.slice(1), [me, them] = own ? ['you', 'they'] : [born(mine), born(other)], were = own ? 'were' : 'was'
  const both = (year: number): string => { const [one, two] = [year - mine.life.born, year - other.life.born]; return one < 1 || two < 1 ? '' : one === two ? `${own ? 'You' : 'They'} were both ${one}.` : `${big(me)} ${were} ${one}, and ${them} ${were} ${two}.` }
  const shared = mine.life.moments.filter((moment) => other.life.moments.some(({ n }) => n === moment.n) && both(moment.year) !== '')
    .sort((x, y) => Number(y.grave) - Number(x.grave) || Number(heavy.test(y.text)) - Number(heavy.test(x.text)) || y.size - x.size || x.year - y.year).slice(0, 1).map((moment) => ({ year: moment.year, ages: both(moment.year), what: `${moment.year}. ${moment.text}` }))
  const [gone, left] = mine.life.last.year <= other.life.last.year ? [mine, other] : [other, mine], { last } = gone.life, age = last.year - left.life.born
  const parts = last.why !== 'dies' || last.year === left.life.last.year || age < 1 ? [] : [{ year: last.year, ages: `${big(gone === mine ? me : them)} died at ${last.age}, and ${gone === mine ? them : me} ${were} ${age}.`, what: `${last.year}.` }]
  return [...shared, ...parts].sort((x, y) => x.year - y.year)
}
/** What stands over a column: who it is, and the birth. */
export const calls = ({ life, role, title }: Shown): string => (title !== undefined ? title : role === null ? `Born in ${life.born} in ${life.place}` : `${called[role]}, born in ${life.born} in ${life.place}`)
/** The same in a few words, for a list. */
export const short = ({ life, role }: Shown): string => (role === null ? `Born in ${life.born}` : called[role])
/** How many years two of them share, and what the other sees alone. */
export function sharedIn([a, b]: [Life, Life]): string {
  const from = Math.max(a.first.year, b.first.year), to = Math.min(a.last.year, b.last.year), longer = a.last.year >= b.last.year ? a : b, more = Math.abs(a.last.year - b.last.year)
  const together = to < from ? 'They miss each other by a few years.' : `Both are there from ${from} to ${to}.`
  return more === 0 ? together : `${together} The one born in ${longer.born === (longer === a ? b : a).born ? `${longer.born} in ${longer.place}` : longer.born} sees ${yearsOf(more)} more.`
}
