import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Globe } from '../Globe.tsx'
import { blank, gradeOf, grades, gradesAlong } from '../../model/century/grades.ts'
import type { Figures, Life } from '../../model/century/life.ts'
import type { Century } from '../../model/century/setup.ts'
import { still } from './useReading.ts'

/** A country as the globe finds it: its number on the map and a point to turn to. */
export type Places = Record<string, { numeric: string; point: [number, number] }>

/** The year of the line of ages that stands at the height where one reads: an entry holds its own, and a stretch between two is counted through. Every piece of the line carries its years. */
export function useYear({ line, first, last, of }: { line: RefObject<HTMLElement | null>; first: number; last: number; /** What the line tells: another text is measured anew. */ of: unknown }): number {
  const [year, setYear] = useState(first)
  useEffect(() => {
    let waits = 0
    const read = (): void => {
      waits = 0
      const height = window.innerHeight * 0.36
      let found = first
      for (const piece of line.current?.querySelectorAll<HTMLElement>('[data-year]') ?? []) {
        const { top, bottom } = piece.getBoundingClientRect()
        if (top > height) break
        const to = Number(piece.dataset.year), from = Number(piece.dataset.since ?? to)
        found = bottom <= height ? to : Math.round(from + ((to - from) * (height - top)) / Math.max(1, bottom - top))
      }
      setYear(Math.max(first, Math.min(last, found)))
    }
    const ask = (): void => { if (waits === 0) waits = requestAnimationFrame(read) }
    read()
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    return () => { window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); cancelAnimationFrame(waits) }
  }, [line, first, last, of])
  return year
}

/** The colour of every country in one year. In the year in which the record stops the last colours stay, and after it there are none. */
export function fillsIn({ run, year, places }: { run: Century; year: number; places: Places }): Record<string, string> {
  const over = run.stopped !== null && year > run.stopped, row = ((run.stopped === year ? year - 1 : year) - run.from) * run.ids.length, { health, safety, comfort, surroundings } = run.series
  return Object.fromEntries(run.ids.flatMap((iso3, i) => (places[iso3] ? [[places[iso3].numeric, over ? blank : grades[gradeOf({ share: Math.round(25 * (health[row + i] + safety[row + i] + comfort[row + i] + surroundings[row + i])) / 100 })].color]] : [])))
}

/** What stands beside the line of ages and follows it: the world of that year with the reader's country in the middle, and how the country was doing. On a phone it is a strip over the text. */
export function YouBeside({ life, run, places, year, figures, keys, children }: {
  life: Life; /** Null until the century has been run. */ run: Century | null; places: Places; year: number; figures: Figures | null; keys: (keyof Figures)[]; children: ReactNode
}) {
  const own = places[life.iso3], fills = useMemo(() => (run === null ? {} : fillsIn({ run: run, year: year, places: places })), [run, year, places])
  const [reduced, setReduced] = useState(false)
  useEffect(() => setReduced(still()), [])
  const along = useMemo(() => gradesAlong({ shares: life.course.well }), [life]), at = Math.max(0, Math.min(along.length - 1, year - life.first.year)), well = life.course.well[at], grade = grades[along[at]]
  const over = life.stopped !== null && year >= life.stopped, name = life.place[0].toUpperCase() + life.place.slice(1)
  return (
    <aside className="you-beside" aria-label="The world at that age">
      <div className="you-now" aria-hidden="true">
        <div className="ball">{own && <Globe serif marks={[]} arcs={[]} color="#111111" focus={own.point} spin={false} still ease={reduced ? 1 : 0.07} land="#e4e4de" fills={{ ...fills, ...(over ? {} : { [own.numeric]: grade.color }) }} picked={own.numeric} />}</div>
        <div className="you-then">
          <p className="you-when"><b>{year}</b>{year >= life.born && <span>at {year - life.born}</span>}</p>
          <p className="you-state">{over ? 'The history breaks off.' : <><i style={{ background: grade.color }} />{name}: {grade.name.toLowerCase()}, <span className="held">{Math.round(well * 100)} of 100</span></>}</p>
          {figures && !over && <dl>{keys.map((key) => <div key={key}><dt>{named[key]}</dt><dd>{said[key](figures[key])}</dd></div>)}</dl>}
        </div>
      </div>
      {children}
    </aside>
  )
}
export const dollars = (value: number): string => `$${value < 10 ? value.toFixed(1).replace(/\.0$/, '') : Math.round(value).toLocaleString('en-US')}`
export const said: Record<keyof Figures, (value: number) => string> = {
  income: (value) => `${dollars(value)} a day`, life: (value) => `${Math.round(value)} years`, safe: (value) => `${Math.round(value * 100)} in 100`, air: (value) => `${Math.round(value * 100)} in 100`,
}
/** What each figure is. */
export const named: Record<keyof Figures, string> = { income: 'Middle income', life: 'Life expectancy', safe: 'Feel safe at night', air: 'Free of smog and desert heat' }
