import { blank, grades, gradeOf } from './grades.ts'
import { causeOf, causeOfDead, levelOf } from './levels.ts'
import type { Century } from './setup.ts'

/** What kills one person in ten or more within ten years, or ends the record. */
export const killers = ['war', 'machines', 'disease'] as const
export type Killer = (typeof killers)[number]
/** The years by which catastrophes are counted. */
export const endsYears = [2030, 2040, 2050, 2060, 2070, 2080, 2090, 2100]
/** Where the futures end under one of the three assumptions: how the average person lives in 2100, by the grades of a country. */
export type EndsRow = {
  /** Futures by the grade of the world's average life in 2100, best grade first. */
  grades: number[]
  /** Futures that end before 2100: more than half of humanity dies within a year, or machines take control. */
  ended: number
  /** Of the futures counted in `grades`, those in which one person in ten or more was killed within ten years on the way. */
  struck: number[]
  /** Futures in which the average person of 2100 lives better than that of the start. */
  better: number
  /** Catastrophes are the futures struck and those that end: what kills most in each, and how many have come by each of `endsYears`. */
  causes: Record<Killer, number>; by: number[]
  /** The same futures with an AI boom and without, and those of them that hold a catastrophe. */
  boom: { futures: number; catastrophes: number }; plain: { futures: number; catastrophes: number }
}
export type EndsFile = { futures: number; /** The life score of the average person at the start. */ now: number; rows: Record<'mild' | 'severe' | 'extreme', EndsRow> }
export type End = { /** None where the record ends before 2100. */ grade: number | null; better: boolean; catastrophe: { year: number; cause: Killer } | null; boom: boolean }

/** How one future ends. The dead are not in the average, so what killed them is told beside it. */
export function endOf({ run }: { run: Pick<Century, 'world' | 'stopped' | 'ending' | 'events' | 'path'> }): End {
  const first = run.world[0], last = run.world[run.world.length - 1], boom = run.path === 'fast' || run.path === 'explosive'
  const lived = run.world.filter(({ year }) => run.stopped === null || year < run.stopped), begun = lived.find(({ killed10 }) => killed10 >= 0.1)
  if (run.stopped !== null) return { grade: null, better: false, catastrophe: { year: begun?.year ?? run.stopped, cause: causeOf({ run: run }) as Killer }, boom: boom }
  const worst = run.world.reduce((a, b) => (b.killed10 > a.killed10 ? b : a))
  const struck = levelOf({ run: run }).dead >= 3 && begun !== undefined
  return { grade: gradeOf({ share: last.living }), better: last.living > first.living, catastrophe: struck ? { year: begun.year, cause: causeOfDead({ events: run.events, year: worst.year }) as Killer } : null, boom: boom }
}
export function endsOf({ ends }: { ends: End[] }): EndsRow {
  const count = (test: (end: End) => boolean): number => ends.filter(test).length
  const part = (boom: boolean): EndsRow['boom'] => ({ futures: count((end) => end.boom === boom), catastrophes: count((end) => end.boom === boom && end.catastrophe !== null) })
  return {
    grades: grades.map((_, grade) => count((end) => end.grade === grade)), ended: count((end) => end.grade === null),
    struck: grades.map((_, grade) => count((end) => end.grade === grade && end.catastrophe !== null)), better: count((end) => end.better),
    causes: Object.fromEntries(killers.map((cause) => [cause, count((end) => end.catastrophe?.cause === cause)])) as Record<Killer, number>,
    by: endsYears.map((year) => count((end) => end.catastrophe !== null && end.catastrophe.year <= year)), boom: part(true), plain: part(false),
  }
}
/** How the ends are told on the front page and on the picture of a shared link: grades taken together, a country of today that lives so, and the colour. */
export const endGroups = [
  { name: 'Good or great', like: 'as in Brazil today, or better', places: ['BRA'], grades: [0, 1], color: grades[1].color },
  { name: 'Fair', like: 'as in Mexico or Turkey today', places: ['MEX', 'TUR'], grades: [2], color: grades[2].color },
  { name: 'Hard or harsh', like: 'as in Indonesia or South Africa today, or worse', places: ['IDN', 'ZAF'], grades: [3, 4], color: grades[3].color },
  { name: 'It ends', like: 'more than half of humanity dies within a year, or machines take control', places: [], grades: [], color: blank },
]
export type EndGroup = Pick<(typeof endGroups)[number], 'name' | 'like' | 'color'> & { count: number; struck: number }
export function groupsOf({ row }: { row: EndsRow }): EndGroup[] {
  const sum = (counts: number[], chosen: number[]): number => chosen.reduce((total, grade) => total + counts[grade], 0)
  return endGroups.map(({ name, like, color, grades: chosen }) => ({ name: name, like: like, color: color, count: chosen.length === 0 ? row.ended : sum(row.grades, chosen), struck: sum(row.struck, chosen) }))
}
/** Futures that hold a catastrophe: those struck on the way and those that end. */
export const catastrophesOf = ({ row }: { row: EndsRow }): number => row.struck.reduce((sum, count) => sum + count, 0) + row.ended
/** A hundred squares shared between counts: each gets its whole part, and the largest remainders get what is left. */
export function squaresOf({ counts }: { counts: number[] }): number[] {
  const all = counts.reduce((sum, count) => sum + count, 0), exact = counts.map((count) => (100 * count) / all), squares = exact.map(Math.floor)
  const left = 100 - squares.reduce((sum, count) => sum + count, 0)
  exact.map((value, at) => ({ at: at, rest: value - squares[at] })).sort((a, b) => b.rest - a.rest).slice(0, left).forEach(({ at }) => { squares[at]++ })
  return squares
}
