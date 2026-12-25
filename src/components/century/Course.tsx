import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import type { Volume } from './film.ts'
import { People, Years } from './pictures/People.tsx'
import type { BookData } from '../../model/century/telling.ts'

const first = 2025, last = 2100
const x = (year: number): number => ((year - first) / (last - first)) * 100

/**
 * The whole century in one figure: everyone alive by how they live, the great losses, and the year being read. A press or a drag moves through the years, and the
 * text goes to the year where the hand lets go. The small strokes under the picture are the events of the text.
 */
export function Course({ volume, before, year, onDrag, onRead }: {
  volume: Volume; /** The history as it was before an event was taken out. */ before: BookData | null; year: number
  onDrag: (year: number) => void; onRead: (year: number) => void
}) {
  const { data, crowds, tolls, wars } = volume
  const plot = useRef<HTMLDivElement>(null)
  const press = useRef<{ x: number; moved: boolean } | null>(null)
  const yearAt = (event: PointerEvent): number => {
    const box = plot.current?.getBoundingClientRect()
    return box ? Math.round(first + Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * (last - first)) : year
  }
  const down = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    // Without this a drag selects the text beside the chart.
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    press.current = { x: event.clientX, moved: false }
    onDrag(yearAt(event))
  }
  const move = (event: PointerEvent<HTMLDivElement>): void => {
    if (press.current === null) return
    if (Math.abs(event.clientX - press.current.x) > 4) press.current.moved = true
    if (press.current.moved) onDrag(yearAt(event))
  }
  const up = (event: PointerEvent<HTMLDivElement>): void => {
    const pressed = press.current
    press.current = null
    if (pressed) onRead(yearAt(event))
  }
  const key = (event: KeyboardEvent): void => {
    const asked = { ArrowRight: year + 1, ArrowUp: year + 1, ArrowLeft: year - 1, ArrowDown: year - 1, PageUp: year + 10, PageDown: year - 10, Home: first, End: last }[event.key]
    if (asked !== undefined) { event.preventDefault(); onDrag(Math.min(last, Math.max(first, asked))) }
    if (event.key === 'Enter') onRead(year)
  }
  const at = year - first, stopped = data.stops !== null && year > data.stops
  return (
    <figure className="course">
      <figcaption>People alive, in billions, by how they live{before ? <span className="as-was">as it was</span> : (tolls.length > 0 || wars.length > 0) && <span className="cut-out">killed</span>}</figcaption>
      <div ref={plot} className="plot" role="slider" tabIndex={0} aria-label="Year" aria-valuemin={first} aria-valuemax={last} aria-valuenow={year} aria-valuetext={stopped ? `${year}, no record` : `${year}, ${data.world.people[at].toFixed(1)} billion people alive`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null }} onKeyDown={key}>
        <People crowds={crowds} stops={data.stops} tolls={tolls} wars={wars} before={before && before.world.people.slice(0, before.stops === null ? undefined : before.stops - first + 1)}>
          <span className="now" style={{ left: `${x(year)}%` }} />
        </People>
        {[...new Map(data.scenes.map((scene) => [scene.n, scene])).values()].map((scene) => <i key={scene.n} className="tick" style={{ left: `${x(scene.year)}%` }} />)}
      </div>
      <Years />
    </figure>
  )
}
