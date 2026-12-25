import { useMemo, type CSSProperties } from 'react'
import { grades, gradesAlong } from '../../model/century/grades.ts'
import { calls, rowsOf, short, type Shown } from './youTwo.ts'

/** Three lives on one scale of years: a strip for each, one under the other, and under them what each year was to those who were there. */
export function YouThree({ lives }: { lives: Shown[] }) {
  const rows = useMemo(() => rowsOf({ lives: lives.map(({ life }) => life), alone: 2 }), [lives])
  const first = Math.min(...lives.map(({ life }) => life.first.year)), last = Math.max(...lives.map(({ life }) => life.last.year)), wide = last - first + 1
  const decades = Array.from({ length: 9 }, (_, k) => 2020 + 10 * k).filter((year) => year >= first && year <= last)
  return (
    <section className="you-three" aria-label="Three lives, side by side">
      <p className="you-key"><span>One stripe is one year, in the colour of the life score of the country: {grades.map(({ name, color }) => <span key={name} className="held"><i style={{ background: color }} />{name}</span>)}</span></p>
      <ol className="you-strips">
        {lives.map((shown) => {
          const { life } = shown
          return (
            <li key={`${life.born} ${life.iso3}`}>
              <h3>{calls(shown)}</h3>
              <div style={{ '--from': (life.first.year - first) / wide, '--to': (last - life.last.year) / wide } as CSSProperties}>
                <b>{life.first.age}</b><b>{life.last.age}</b>
                <svg viewBox={`0 0 ${life.course.well.length} 1`} preserveAspectRatio="none" aria-hidden="true">{gradesAlong({ shares: life.course.well }).map((grade, k) => <rect key={k} x={k} width="1.05" height="1" fill={grades[grade].color} />)}</svg>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="you-years" aria-hidden="true">{decades.map((year) => <span key={year} style={{ '--from': (year - first) / wide } as CSSProperties}>{year}</span>)}</p>
      <ol className="you-rows">
        {rows.map((row, at) => {
          const there = lives.flatMap((shown, side) => { const said = row.sides[side], text = said === null ? '' : [said.text, said.you].filter(Boolean).join(' '); return said === null ? [] : [{ shown: shown, age: row.year - shown.life.born, text: text }] })
          if (row.what === '' && there.every(({ text }) => text === '')) return null
          return (
            <li key={`${row.year} ${at}`}>
              <b>{row.year}</b>
              <div>
                {row.what !== '' && <p className="you-what">{row.what}</p>}
                {there.filter(({ text }) => text !== '').map(({ shown, age, text }) => <p key={shown.life.born + shown.life.iso3}><span className="grey">{short(shown)}, {age}.</span> {text}</p>)}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
