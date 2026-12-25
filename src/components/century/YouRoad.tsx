import type { CSSProperties } from 'react'
import { grades, gradesAlong } from '../../model/century/grades.ts'
import type { Life, Mark } from '../../model/century/life.ts'

/**
 * The country's path through a life, as a band along its ages: as wide in each year as the income of the person in the middle, against the highest it reaches,
 * and in the colour of the life score of that year.
 */
export type Road = { first: number; last: number; /** The highest income, which is the whole width. */ most: number; income: number[]; /** The grade of each year. */ grade: number[]; /** The incomes before anything was taken out of the future. */ was: number[] | null; /** Years of war, and years that one remembers by their name. */ marks: Mark[]; /** One of two bands on one scale: a poor country's is too narrow to carry its wars, and they stand at its edge. */ shared: boolean }
export function roadOf({ life, dealt = null, most }: { life: Life; dealt?: Life | null; /** The whole width, where two lives stand on one scale. */ most?: number }): Road {
  const was = dealt === null || dealt === life ? null : dealt.course.income
  return { first: life.first.year, last: life.last.year, most: most ?? Math.max(...life.course.income, ...(was ?? [])), income: life.course.income, grade: gradesAlong({ shares: life.course.well }), was: was, marks: life.course.marks, shared: most !== undefined }
}
const at = ({ values, first, year }: { values: number[]; first: number; year: number }): number => values[Math.max(0, Math.min(values.length - 1, year - first))]
/** A share of the whole width. The poorest year is still a line one can see. */
export const wideIn = ({ road, year }: { road: Road; year: number }): number => Math.max(0.018, at({ values: road.income, first: road.first, year: year }) / road.most)
const wasIn = ({ road, year }: { road: Road; year: number }): number | null => (road.was === null || year >= road.first + road.was.length ? null : Math.max(0.018, at({ values: road.was, first: road.first, year: year }) / road.most))
export const colourIn = ({ road, year }: { road: Road; year: number }): string => grades[at({ values: road.grade, first: road.first, year: year })].color
/** What is marked in a year: a war runs along the axis for as long as it lasts, and an epidemic or a seizure of power is a black stripe. */
export const markIn = ({ road, year }: { road: Road; year: number }): Mark['kind'] | null => { const at = road.marks.filter(({ from, to }) => from <= year && to >= year); return at.some(({ kind }) => kind === 'year') ? 'year' : at.length > 0 ? 'war' : null }
const markNames: Record<string, string> = { epidemic: 'an epidemic', coup: 'a coup', seized: 'power seized', 'nuclear weapons': 'nuclear weapons', 'AI escapes': 'an AI that escaped' }
/** What is drawn in black on a band, in words: what lasts, along its edge, and what has one year. */
export function markedIn({ road }: { road: Pick<Road, 'marks'> }): { lasts: string; once: string } {
  const lasts = road.marks.filter(({ kind }) => kind === 'war').map(({ name }) => (name === 'famine' ? 'famine' : 'war')), once = road.marks.filter(({ kind }) => kind === 'year').map(({ name }) => markNames[name] ?? name)
  return { lasts: [...new Set(lasts)].sort().reverse().join(' or '), once: [...new Set(once)].join(', ') }
}
/** How much of the width a year of war takes, along the axis and never more than half of the stripe, or beside a band that shares its scale. */
const edgeOf = 9
const warIn = ({ road, wide }: { road: Road; wide: number }): [number, number] => (road.shared ? [wide + 0.03, wide + 0.07] : [0, Math.max(0.03, Math.min(edgeOf / 100, wide / 2))])
/** Whether the band has another edge than before in some year between two. */
const strays = ({ road, from, to }: { road: Road; from: number; to: number }): boolean => {
  for (let year = from; year <= to; year++) { const was = wasIn({ road: road, year: year }); if (was !== null && Math.abs(was - wideIn({ road: road, year: year })) > 0.012) return true }
  return false
}

/** The band between two entries: one stripe a year, from the width of the year before to its own. */
export function RoadBetween({ road, from, to, side = 'right' }: { road: Road; from: number; to: number; side?: 'left' | 'right' }) {
  const years = Array.from({ length: Math.max(1, to - from) }, (_, k) => ({ k: k, year: Math.min(to, from + k + 1), before: to === from ? to : from + k }))
  const x = (share: number): string => (side === 'right' ? 100 * share : 100 - 100 * share).toFixed(2)
  const edge = years.flatMap(({ k, year, before }) => { const a = wasIn({ road: road, year: before }), b = wasIn({ road: road, year: year }); return a === null || b === null ? [] : [`${k === 0 ? `M${x(a)},${k} ` : ''}L${x(b)},${k + 1}`] })
  return (
    <svg className={`you-road ${side}`} viewBox={`0 0 100 ${years.length}`} preserveAspectRatio="none" aria-hidden="true">
      {years.map(({ k, year, before }) => <path key={k} d={`M${x(0)},${k} L${x(wideIn({ road: road, year: before }))},${k} L${x(wideIn({ road: road, year: year }))},${k + 1} L${x(0)},${k + 1}Z`} fill={colourIn({ road: road, year: year })} />)}
      {years.map(({ k, year }) => { const found = markIn({ road: road, year: year }), mark = found === 'year' && year === to ? null : found, wide = wideIn({ road: road, year: year }), [near, far] = mark === 'year' ? [0, Math.max(edgeOf / 100, wide)] : warIn({ road: road, wide: wide }); return mark === null ? null : <path key={`mark ${k}`} className={`mark ${mark}`} d={`M${x(near)},${k} L${x(far)},${k} L${x(far)},${k + 1} L${x(near)},${k + 1}Z`} /> })}
      {edge.length > 0 && strays({ road: road, from: from, to: to }) && <path className="was" d={edge.join(' ')} />}
    </svg>
  )
}
/** The band beside an entry: its year, as long as the entry is tall. A second entry of one year bears no second stripe. */
export function RoadAt({ road, year, side = 'right', again = false }: { road: Road; year: number; side?: 'left' | 'right'; again?: boolean }) {
  const was = wasIn({ road: road, year: year }), wide = wideIn({ road: road, year: year }), mark = markIn({ road: road, year: year }), [near, far] = mark === 'year' ? [0, Math.max(edgeOf / 100, wide)] : warIn({ road: road, wide: wide })
  return <>
    <i className={`you-road ${side}`} style={{ '--wide': wide, background: colourIn({ road: road, year: year }) } as CSSProperties} aria-hidden="true" />
    {mark !== null && !(again && mark === 'year') && <i className={`you-mark ${mark} ${side}`} style={{ '--wide': far - near, '--near': near } as CSSProperties} aria-hidden="true" />}
    {was !== null && Math.abs(was - wide) > 0.012 && <i className={`you-was ${side}`} style={{ '--wide': was } as CSSProperties} aria-hidden="true" />}
  </>
}
