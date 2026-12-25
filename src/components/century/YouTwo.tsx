import { useMemo, type CSSProperties } from 'react'
import { grades } from '../../model/century/grades.ts'
import { dollars } from './YouBeside.tsx'
import { markedIn, RoadAt, RoadBetween, roadOf, type Road } from './YouRoad.tsx'
import { agesTogether, calls, rowsOf, sharedIn, type Shown } from './youTwo.ts'

/** Both lives on one line of years: the ages on either side of a band whose halves are the two countries, and what the years were to each. */
export function YouTwo({ lives: shown }: { lives: [Shown, Shown] }) {
  const [a, b] = shown, lives = useMemo(() => [a.life, b.life] as const, [a.life, b.life]), rows = useMemo(() => rowsOf({ lives: [...lives] }), [lives])
  const most = Math.max(...lives.flatMap((life) => life.course.income)), roads = lives.map((life) => roadOf({ life: life, most: most }))
  const there = (side: 0 | 1, year: number): boolean => year >= lives[side].first.year && year <= lives[side].last.year
  const half = (side: 0 | 1): 'left' | 'right' => (side === 0 ? 'left' : 'right')
  const marked = markedIn({ road: { marks: roads.flatMap(({ marks }) => marks) } }), least = Math.min(...roads.flatMap((road: Road) => road.income))
  return (
    <section className="you-two" aria-label="Both lives, side by side">
      {agesTogether({ lives: shown }).map(({ year, ages, what }) => <p key={`${year} ${what}`} className="you-together"><b>{ages}</b> <span>{what}</span></p>)}
      <p className="you-key"><span>{sharedIn([...lives])}</span> <span>One stripe is one year, as wide as what the person in the middle lives on, {dollars(least)} to {dollars(most)} a day, and in the colour of the life score: {grades.map(({ name, color }) => <span key={name} className="held"><i style={{ background: color }} />{name}</span>)}</span>{marked.lasts !== '' && <> <span className="held"><i className="thin" />{marked.lasts}</span></>}{marked.once !== '' && <> <span className="held"><i className="once" />{marked.once}</span></>}</p>
      <div className="you-heads"><h3>{calls(a)}</h3><h3>{calls(b)}</h3></div>
      <ol>
        {rows.map((row, k) => {
          const before = rows[k - 1]
          return [
            before && row.year > before.year && (
              <li key={`gap ${row.year} ${k}`} className="you-between" style={{ '--years': row.year - before.year } as CSSProperties} aria-hidden="true">
                {([0, 1] as const).map((side) => (there(side, before.year) && there(side, row.year) ? <RoadBetween key={side} road={roads[side]} from={before.year} to={row.year} side={half(side)} /> : null))}
              </li>
            ),
            <li key={`${row.year} ${k}`} className={`you-row${row.sides.some((said) => said?.edge) ? ' edge' : ''}`}>
              <p className="you-what"><b>{row.year}</b> {row.what}</p>
              {([0, 1] as const).map((side) => {
                const said = row.sides[side], here = there(side, row.year)
                return (
                  <div key={side} className={half(side)}>
                    {here && <RoadAt road={roads[side]} year={row.year} side={half(side)} />}
                    {here && <b className={said === null ? 'quiet' : ''}>{row.year - lives[side].born}</b>}
                    {said !== null && (said.text !== '' || said.you !== '') && <p>{said.text}{said.you && (said.text === '' ? said.you : <span> {said.you}</span>)}</p>}
                  </div>
                )
              })}
            </li>,
          ]
        })}
      </ol>
    </section>
  )
}
