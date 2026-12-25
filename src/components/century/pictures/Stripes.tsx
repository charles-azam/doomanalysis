import { blank } from '../../../model/century/grades.ts'
import { toneOf } from './tones.ts'

/** A stripe a year in the colour of a life score, of the world or of one country. Its height is its container's. */
export function Stripes({ scores, from = 2025, year = null, marks = [], label }: {
  /** Out of 100, a year each. Null where there is no record. */ scores: (number | null)[]; from?: number
  /** The year that is being read. */ year?: number | null
  /** Years to point at, with a few words or none. */ marks?: { year: number; text?: string }[]
  /** What the stripes show, for a reader who cannot see them. */ label: string
}) {
  const count = scores.length, across = (at: number): string => `${((at - from + 0.5) / count) * 100}%`
  return (
    <div className="stripes" role="img" aria-label={label}>
      <svg viewBox={`0 0 ${count} 1`} preserveAspectRatio="none" aria-hidden="true">{scores.map((score, k) => <rect key={k} x={k} y="0" width="1.04" height="1" style={{ fill: score === null ? blank : toneOf({ score: score }) }} />)}</svg>
      {marks.map((mark) => <i key={mark.year} style={{ left: across(mark.year) }}>{mark.text && <span>{mark.text}</span>}</i>)}
      {year !== null && year >= from && year < from + count && <b style={{ left: across(year) }} />}
    </div>
  )
}
