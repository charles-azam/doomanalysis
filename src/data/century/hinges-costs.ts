import { sure } from '../../components/century/hinge-scale.ts'
import type { Row } from './hinges.ts'

/** What the chart of the kinds of event says in words. The life score leaves out the dead, so a kind is weighed twice, by the life score and by the people it killed, and no sentence tells one without the other. */
type Cost = Pick<Row, 'id' | 'title' | 'total' | 'error' | 'dead' | 'deadError'>
type Count = { of: (row: Cost) => number; error: (row: Cost) => number }
/** Points of life score that all of a kind take from an average century, and the millions that they kill. Above zero is a cost. */
const life: Count = { of: (row) => -row.total, error: (row) => row.error }, killed: Count = { of: (row) => row.dead, error: (row) => row.deadError }
/** Whether one lies above the other by more than chance explains, nine times in ten. */
const above = ({ a, b, count }: { a: Cost; b: Cost; count: Count }): boolean => count.of(a) - count.of(b) > sure * Math.hypot(count.error(a), count.error(b))
const ranked = <T extends Cost>({ rows, count }: { rows: readonly T[]; count: Count }): T[] => [...rows].sort((a, b) => count.of(b) - count.of(a))
/** The first of a count, and those that cannot be told apart from it. */
const leaders = ({ rows, count }: { rows: readonly Cost[]; count: Count }): Cost[] => { const [first, ...others] = ranked({ rows: rows, count: count }); return [first, ...others.filter((row) => !above({ a: first, b: row, count: count }))] }

const lower = (title: string): string => (/^AI\b/.test(title) ? title : `${title.charAt(0).toLowerCase()}${title.slice(1)}`)
const points = (row: Cost): string => life.of(row).toFixed(1)
const million = (row: Cost): string => (row.dead < 0.5 ? 'under one million' : `${Math.round(row.dead).toLocaleString('en-US')} million`)
/** A heading and a sentence, both true of the two counts. Every comparison in them is one that the errors allow. */
export function costsOf({ rows }: { rows: readonly Cost[] }): { title: string; text: string } {
  const [a] = ranked({ rows: rows, count: life }), [b] = ranked({ rows: rows, count: killed }), heavy = leaders({ rows: rows, count: life }), deadly = leaders({ rows: rows, count: killed })
  const both = heavy.filter((row) => deadly.includes(row)), alone = heavy.length === 1 && deadly.length === 1
  const title = both.length === 0 ? 'What weighs most on the living is not what kills most' : alone ? `Most is lost to ${lower(both[0].title)}, in how the living live and in lives` : `Both on the living and in lives, ${lower(both[0].title)} is among the heaviest`
  if (a === b) return { title: title, text: `In an average century the living lose most to ${lower(a.title)}: ${points(a)} points of life score. In people killed it is ${deadly.length === 1 ? 'first' : 'among the first'} as well: ${million(a)}.` }
  const more = above({ a: a, b: b, count: life }), fewer = above({ a: b, b: a, count: killed })
  return { title: title, text: `An average century loses ${points(a)} points of life score to ${lower(a.title)}, and ${points(b)} to ${lower(b.title)}${more ? '' : ': too close to rank'}. The first kills ${million(a)} people, the second ${million(b)}${fewer ? '' : ': too close to rank'}.` }
}
/** How often a kind comes, in words. Once in several centuries: the share of them that hold one, as one in so many. */
export function comesOf({ each, share }: { /** How many a century holds on average. */ each: number; /** The part of all centuries that hold one or more. */ share: number }): string {
  if (each >= 1.5) return `${Math.round(each).toLocaleString('en-US')} a century`
  if (share > 0.4) return share > 0.85 ? 'almost every century' : share > 0.7 ? '3 centuries in 4' : share > 0.58 ? '2 centuries in 3' : '1 century in 2'
  if (share > 0.27 && share <= 0.31) return '3 centuries in 10'
  const many = 1 / share, step = many < 12 ? 1 : many < 30 ? 5 : 10
  return `1 century in ${step * Math.round(many / step)}`
}
/** The kinds that kill, the deadliest first, with a heading. It says that rare events kill most where the rare ones, those that fewer than a tenth of all centuries hold, stand first, and names the kinds that cannot be told apart from the first. */
export function deadlyOf<T extends Cost & { comes: string }>({ rows, rare }: { rows: readonly T[]; rare: (row: T) => boolean }): { rows: T[]; title: string; text: string } {
  const order = ranked({ rows: rows, count: killed }), [first] = order, close = leaders({ rows: rows, count: killed }).slice(1).map((row) => `${lower(row.title)} (${million(row)})`)
  const near = close.length === 0 ? '' : ` Too close to it to rank: ${close.join(', ')}.`
  return {
    rows: order, title: rare(first) ? 'What kills most people hardly ever comes' : 'What kills most people',
    text: `${first.title}${rare(first) ? ` comes in only ${first.comes}. Averaged over all of them it still kills ${million(first)} people a century.` : `: ${million(first)} people killed in the average century.`}${near}`,
  }
}
/** What a reader would not have guessed: all the fighting inside countries beside the one kind that kills most and seldom comes. Null where the one that kills most is no surprise. */
export function surpriseOf({ rows }: { rows: readonly (Cost & { comes: string })[] }): { title: string; text: string } | null {
  const [first] = ranked({ rows: rows, count: killed }), daily = rows.find((row) => row.id === 'fighting')
  if (first === undefined || daily === undefined || !/^(1 century in|3 centuries in 10$)/.test(first.comes) || !above({ a: first, b: daily, count: killed })) return null
  const never = first.comes === '3 centuries in 10' ? 'the seven in ten that never see one' : 'all those that never see one'
  const rare = first.id === 'nuclear' ? `Nuclear weapons are used in ${first.comes}.` : `${first.title} comes in ${first.comes}.`
  return {
    title: 'What happens all the time kills few, and what kills most is rare',
    text: `Fighting breaks out inside a country about ${daily.comes.replace(' a century', ' times a century')}, and all of it together kills ${million(daily)} people. ${rare} Averaged over all centuries, with ${never}, ${first.id === 'nuclear' ? 'they still kill' : 'it still kills'} ${million(first)}.`,
  }
}
