import type { ReactNode } from 'react'
import { grades } from '../../../model/century/grades.ts'
import { crowd, killedOf, labelled, type LongWar, type Toll } from '../tolls.ts'

const first = 2025, last = 2100
/** The top of the scale, in billions, unless a century holds more. Every century is drawn to the same one, so that two of them can be laid side by side. */
const usual = 11
/** A loss that is lower than this part of the picture gets a sign over it. */
const seen = 0.06
const across = (year: number): number => ((year - first) / (last - first)) * 100
const sides = { left: { right: 8 }, right: { left: 8 }, on: { left: '50%', translate: '-50% 0' } } as const

/**
 * Everyone alive, year by year: the height is people, the colours are the five grades of life with the best on top, and whoever is killed in a great year of death
 * is cut out of the top in black. The height of the picture is its container's.
 */
export function People({ crowds, stops, tolls = [], wars = [], before = null, children }: {
  /** The people at each grade in each year, in billions (crowdsOf in tones.ts). */ crowds: number[][]
  /** The year the record breaks off, if it does. */ stops: number | null
  /** The years in which many were killed, and the long wars that killed as many. */ tolls?: Pick<Toll, 'year' | 'dead'>[]; wars?: LongWar[]
  /** Everyone alive in another history, year by year: a dashed line. */ before?: number[] | null
  /** What lies over the picture: the year being read. */ children?: ReactNode
}) {
  const all = crowds[0].map((_, k) => crowds.reduce((sum, row) => sum + row[k], 0)), end = all.length - 1
  const lost = tolls.filter((toll) => toll.year > first && toll.year - first <= end).map((toll) => ({ ...toll, k: toll.year - first, dead: toll.dead / 1e9 }))
  const top = Math.max(usual, ...all, ...(before ?? []), ...lost.map(({ k, dead }) => all[k] + dead)) * 1.01
  const at = (k: number, value: number): string => `${k},${(top - value).toFixed(3)}`
  /** The people at a grade and at every worse one. */
  const upTo = (grade: number, k: number): number => crowds.reduce((sum, row, g) => sum + (g >= grade ? row[k] : 0), 0)
  const band = (grade: number): string => [...all.map((_, k) => at(k, upTo(grade, k))), ...all.map((_, k) => at(end - k, upTo(grade + 1, end - k)))].join(' ')
  const middle = (war: LongWar): number => (war.from + war.to) / 2
  const told = labelled({ marks: [
    ...lost.map(({ year, k, dead }) => ({ at: year, x: across(year), dead: dead, text: `${killedOf({ dead: dead * 1e9, left: all[k] * 1e9 })} killed` })),
    ...wars.map((war) => ({ at: middle(war), x: across(middle(war)), dead: war.dead / 1e9, text: `${crowd({ count: war.dead })} killed in a war` })),
  ] })
  const label = (year: number): ReactNode => { const said = told.get(year); return said && <b style={sides[said.side]}>{said.text}</b> }
  const over = (value: number): string => `${((100 * value) / top).toFixed(2)}%`
  return (
    <div className="people">
      <svg viewBox={`0 0 ${last - first} ${top}`} preserveAspectRatio="none" aria-hidden="true">
        {grades.map((grade, g) => <polygon key={grade.name} points={band(g)} style={{ fill: grade.color }} />)}
        {lost.map(({ k, dead }) => <polygon key={k} className="loss" points={`${at(k - 1, all[k - 1])} ${at(k, all[k] + dead)} ${at(k, all[k])}`} />)}
        {wars.map((war) => <polyline key={`${war.from}-${war.places.join('-')}`} className="war" points={all.flatMap((value, k) => (k + first >= war.from && k + first <= war.to ? [at(k, value)] : [])).join(' ')} />)}
        {before && <polyline className="before" points={before.map((value, k) => at(k, value)).join(' ')} />}
        <line className="ten" x1="0" x2={last - first} y1={top - 10} y2={top - 10} />
      </svg>
      <span className="ten" style={{ bottom: over(10) }}>10</span><span className="ten zero">0</span>
      {lost.map(({ year, k, dead }) => <span key={year} className={`toll${dead / top < seen ? ' small' : ''}`} style={{ left: `${across(year)}%`, bottom: over(Math.max(all[k] + dead, all[k - 1])) }}>{label(year)}</span>)}
      {wars.map((war) => <span key={`${war.from}-${war.places.join('-')}`} className="toll" style={{ left: `${across(middle(war))}%`, bottom: over(Math.max(...all.slice(war.from - first, war.to - first + 1))) }}>{label(middle(war))}</span>)}
      {stops !== null && stops < 2086 && <span className="void" style={{ left: `${across(stops) + 2}%` }}>No record after {stops}</span>}
      {children}
    </div>
  )
}
/** The years under the picture. */
export const Years = () => <div className="years" aria-hidden="true">{[2025, 2050, 2075, 2100].map((mark) => <span key={mark} style={mark === first ? { left: 0 } : mark === last ? { right: 0 } : { left: `${across(mark)}%`, translate: '-50% 0' }}>{mark}</span>)}</div>
