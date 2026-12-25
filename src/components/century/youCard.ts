import { grades, gradesAlong } from '../../model/century/grades.ts'
import { figuresOf, wellOf, type Life, type Mark } from '../../model/century/life.ts'
import { called } from '../../model/century/life-people.ts'
import type { Century, Setup } from '../../model/century/setup.ts'
import type { Shown } from './youTwo.ts'

export const unborn = (life: Life): life is Life & { stopped: number } => life.stopped !== null && life.born >= life.stopped
/** One stripe a year from 2025 to 2100, or to where the record breaks off: as tall as the middle income, in the colour of the life score. The years outside this life are pale. */
export type Stripe = { year: number; income: number; color: string; mine: boolean }
export function stripesOf({ life, run, setup }: { life: Life; run: Century; setup: Setup }): Stripe[] {
  const to = run.stopped ?? run.to, years = Array.from({ length: Math.max(0, to - run.from + 1) }, (_, k) => run.from + k), along = gradesAlong({ shares: years.map((year) => wellOf({ century: run, iso3: life.iso3, year: year })) })
  return years.map((year, k) => ({
    year: year, income: figuresOf({ century: run, setup: setup, iso3: life.iso3, year: year }).income, color: grades[along[k]].color, mine: year >= life.first.year && year <= life.last.year,
  }))
}
/** How much a mark says, where there is no room for all of them. */
const telling = ({ name, from, to }: Mark): number => (name === 'seized' ? 60 : name === 'civil war' ? 40 + to - from : name === 'nuclear weapons' ? 50 : name === 'epidemic' ? 35 : name === 'AI escapes' ? 55 : 30 + to - from)
export type Named = { x: number; row: number; align: 'left' | 'right'; text: string; at: number }
/** The names of the marks of a picture, in rows, none over another. `x` gives the left edge of a year, `measure` the width of a text. What finds no room is drawn without its name. */
export function namesOf({ marks, x, step, measure, left, right, rows, taken = [] }: { marks: Mark[]; x: (year: number) => number; step: number; measure: (text: string) => number; left: number; right: number; rows: number; /** Where something is written already, in the first row. */ taken?: [number, number][] }): Named[] {
  const full: [number, number][][] = Array.from({ length: rows }, (_, row) => (row === 0 ? [...taken] : [])), found: Named[] = []
  for (const mark of [...marks].sort((a, b) => telling(b) - telling(a))) {
    const text = `${mark.name} ${mark.from}${mark.to > mark.from ? ` to ${mark.to}` : ''}`, wide = measure(text), at = x(mark.from) + (mark.kind === 'year' ? step / 2 : 0)
    const places = (at + wide <= right ? (['left', 'right'] as const) : (['right'] as const)).flatMap((align) => full.map((spans, row) => ({ align: align, row: row, from: align === 'left' ? at : at - wide, spans: spans })))
    // The line from a name down to its year crosses no other name.
    const place = places.find(({ row, from, spans }) => from >= left && spans.every(([a, b]) => from + wide + 16 < a || from > b + 16) && full.slice(row + 1).every((under) => under.every(([a, b]) => at < a - 6 || at > b + 6)) && found.every((other) => other.row >= row || other.at < from - 6 || other.at > from + wide + 6))
    if (place === undefined) continue
    full[place.row].push([place.from, place.from + wide])
    found.push({ x: at, row: place.row, align: place.align, text: text, at: at })
  }
  return found
}
/** A line that a stranger can read alone: something from the reader's own days, or what happened and what it was to them. */
export type Alone = { year: number; age: number; text: string }
const longest = 210
/** What a private line may not say on a card, since it speaks of news that is not on it. */
const leans = /\b(read it out|heard (?:about )?it|told (?:you )?about it|the news of it|asked about it|between the news)\b/
export function aloneOf({ life, most = 7 }: { life: Life; most?: number }): Alone[] {
  if (unborn(life)) return []
  const found = life.moments.flatMap((moment): { line: Alone; weight: number }[] => {
    if (moment.you === '' || leans.test(moment.you)) return []
    const text = moment.stage ? moment.you : `${moment.text} ${moment.you}`
    const weight = (life.three.includes(moment.n) ? 3 : 0) + 2 * moment.size + (moment.grave ? 6 : 0) + (/\b(you|your)\b/i.test(moment.you) ? 4 : 0) + (moment.stage ? 0 : 2) + (moment.year === life.stopped ? 20 : 0) - Math.max(0, text.length - 150) / 25
    return text.length > longest ? [] : [{ line: { year: moment.year, age: moment.age, text: text }, weight: weight }]
  })
  return found.sort((x, y) => y.weight - x.weight || x.line.year - y.line.year).slice(0, most).map(({ line }) => line)
}
/** What several lives on one picture say of each other: who outlives whom and at what ages, then what they were both there for. */
export function partingsOf({ lives }: { lives: Shown[] }): string[] {
  const there = lives.filter(({ life }) => !unborn(life)), named = ({ life, role }: Shown): string => (role === null ? `the one born in ${there.some((other) => other.life !== life && other.life.born === life.born) ? life.place : life.born}` : role === 'me' ? 'I' : role === 'friend' ? 'my friend' : called[role].toLowerCase()), big = (text: string): string => text[0].toUpperCase() + text.slice(1)
  const am = ({ role }: Shown): string => (role === 'me' ? 'am' : 'is')
  const gone = there.filter(({ life }) => life.last.why === 'dies').sort((a, b) => a.life.last.year - b.life.last.year).flatMap((shown): string[] => {
    const { life } = shown, left = there.filter((other) => other !== shown && other.life.last.year > life.last.year && other.life.first.year < life.last.year)
    return left.length === 0 ? [] : [`${life.last.year}. ${big(named(shown))} ${shown.role === 'me' ? 'die' : 'dies'} at ${life.last.age}. ${left.map((other) => `${big(named(other))} ${am(other)} ${life.last.year - other.life.born}.`).join(' ')}`]
  })
  const [first] = there, both = first === undefined ? [] : first.life.moments.filter((moment) => there.length > 1 && there.slice(1).every(({ life }) => life.moments.some((other) => other.n === moment.n)) && moment.text.length < 150).sort((a, b) => b.size - a.size || a.year - b.year).slice(0, 4)
    .map((moment) => `${moment.year}. ${moment.text} ${there.map((other) => `${big(named(other))} ${am(other)} ${moment.year - other.life.born}.`).join(' ')}`)
  return [...(gone.length > 1 ? [gone.join(' ')] : []), ...gone, ...both]
}
