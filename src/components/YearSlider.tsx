import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { nearestYear } from '../model/atlas-history.ts'

/** A slider laid over a chart whose horizontal axis is time. Point at a year to read it, press or drag to choose it.
 * Only the years in `years` can be chosen. */
export function YearSlider({
  label,
  years,
  from,
  to,
  year,
  text,
  inspect,
  drag = inspect,
  select,
  approach,
}: {
  label: string
  years: number[]
  from: number
  to: number
  year: number
  text: string
  inspect: (year?: number) => void
  drag?: (year: number) => void
  select: (year: number) => void
  approach?: () => void
}) {
  const pressed = useRef(false)
  function at(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    return nearestYear({ years, target: from + ((event.clientX - box.left) * (to - from)) / box.width })
  }
  function key(event: KeyboardEvent) {
    const i = years.indexOf(year)
    const steps: Record<string, number> = {
      ArrowLeft: i - 1,
      ArrowDown: i - 1,
      ArrowRight: i + 1,
      ArrowUp: i + 1,
      PageDown: i - 10,
      PageUp: i + 10,
      Home: 0,
      End: years.length - 1,
    }
    if (!(event.key in steps)) return
    event.preventDefault()
    select(years[Math.min(years.length - 1, Math.max(0, steps[event.key]))])
  }
  return (
    <div
      className="year-slider"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={years[0]}
      aria-valuemax={years.at(-1)}
      aria-valuenow={year}
      aria-valuetext={text}
      onFocus={approach}
      onKeyDown={key}
      onPointerEnter={approach}
      onPointerDown={(event) => {
        if (event.button) return
        pressed.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
        drag(at(event))
      }}
      onPointerMove={(event) => {
        if (pressed.current) drag(at(event))
        else if (event.pointerType === 'mouse') inspect(at(event))
      }}
      onPointerUp={(event) => {
        if (!pressed.current) return
        pressed.current = false
        select(at(event))
        if (event.pointerType !== 'mouse') inspect(undefined)
      }}
      onPointerCancel={() => {
        pressed.current = false
        inspect(undefined)
      }}
      onPointerLeave={() => {
        if (!pressed.current) inspect(undefined)
      }}
    />
  )
}
