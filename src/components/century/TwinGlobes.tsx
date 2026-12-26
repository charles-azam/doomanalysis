import { useEffect, useRef, useState } from 'react'
import { geoDistance, geoGraticule, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import type { GeometryCollection, Topology } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'
import { blank, grades } from '../../model/century/grades.ts'
import { crowded, type Spot } from './facing.ts'

type Shape = Feature<Geometry, { name: string }>
const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const shapes = (feature(topology, topology.objects.countries) as FeatureCollection<Geometry, { name: string }>).features as Shape[]
const lines = geoGraticule().step([30, 30])()
const size = 400
/** The half width of a ring, for so many million people. Its area grows with their number. */
const ring = (millions: number): number => 1.25 * Math.sqrt(millions)
/** From so many millions on, the people missing from a country are a ring. Fewer are a dot. */
export const ringed = 200
/** The width of the smallest ring, as a share of a globe: for a legend. */
export const smallest = (2 * ring(ringed)) / size
/** People missing against the other globe: a country, and how many millions. */
export type Missing = readonly (readonly [country: number, millions: number])[]

/** Two globes that turn together. Countries in another grade on the other globe are outlined, unless they are so many that the colour says it all.
 * Before an event is taken out they lie on each other and look like one. Drawn as text, so the page shows them before any script has run. */
export function TwinGlobes({ spots, here, there, ended, turn, place, one, outline = 'both', missing }: { spots: Spot[]; here: string; there: string; /** Whether civilisation has ended in each history: its countries are then black. */ ended: { here: boolean; there: boolean }; turn: [number, number]; place: string | undefined; one: boolean; /** The globes that outline what differs. */ outline?: 'both' | 'second' | 'none'; /** Drawn as rings and dots over the countries, whose colours stay whole. */ missing?: { here: Missing; there: Missing } }) {
  const [rotation, setRotation] = useState(turn)
  const now = useRef(turn)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [toLongitude, toLatitude] = turn
  // Turns smoothly to a new view.
  useEffect(() => {
    let frame = 0
    const step = (): void => {
      const across = ((toLongitude - now.current[0] + 540) % 360) - 180, up = toLatitude - now.current[1]
      if (drag.current !== null || Math.abs(across) + Math.abs(up) < 0.3) return
      now.current = [now.current[0] + across * 0.12, now.current[1] + up * 0.12]
      setRotation(now.current)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [toLongitude, toLatitude])

  const projection = geoOrthographic().clipAngle(90).precision(0.6).translate([size / 2, size / 2]).scale(size / 2 - 3).rotate(rotation)
  const path = geoPath(projection).digits(1)
  const at = new Map(spots.map((spot, i) => [spot.numeric, i]))
  const drawn = shapes.flatMap((shape, k) => { const d = path(shape); return d === null ? [] : [{ k: k, i: at.get(String(shape.id)), d: d }] })
  const net = path(lines) ?? ''
  const many = crowded({ here: here, there: there })
  const middle: [number, number] = [-rotation[0], -rotation[1]]
  const spot = spots.find((entry) => entry.iso3 === place)
  const mark = spot !== undefined && geoDistance(spot.point, middle) < 1.45 ? projection(spot.point) : null
  /** The marks on the near side, the largest first. A ring that would lie over a larger one is a dot, so that the countries stay in sight. */
  const marksOf = (gone: Missing): { i: number; r: number | null; at: [number, number] }[] => {
    const marks: { i: number; r: number | null; at: [number, number] }[] = []
    for (const [i, millions] of [...gone].sort((a, b) => b[1] - a[1])) {
      const at = geoDistance(spots[i].point, middle) < 1.45 ? projection(spots[i].point) : null
      if (at === null) continue
      const r = ring(millions), over = marks.some((mark) => mark.r !== null && Math.hypot(mark.at[0] - at[0], mark.at[1] - at[1]) < 0.85 * (mark.r + r))
      marks.push({ i: i, r: millions < ringed || over ? null : r, at: at })
    }
    return marks
  }
  const move = (event: React.PointerEvent<SVGSVGElement>): void => {
    if (drag.current === null) return
    const wide = event.currentTarget.getBoundingClientRect().width
    now.current = [now.current[0] + ((event.clientX - drag.current.x) * 110) / wide, Math.max(-75, Math.min(75, now.current[1] - ((event.clientY - drag.current.y) * 110) / wide))]
    drag.current = { x: event.clientX, y: event.clientY }
    setRotation(now.current)
  }
  return (
    <>
      <svg className="hinge-shapes" width="0" height="0" aria-hidden="true"><defs>{drawn.map(({ k, d }) => <path key={k} id={`land-${k}`} d={d} />)}</defs></svg>
      {([['with', here, there, ended.here, missing?.here ?? []], ['without', there, here, ended.there, missing?.there ?? []]] as const).map(([side, own, other, over, gone]) => (
        <svg key={side} className={`hinge-globe ${side}`} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={side === 'with' ? 'The world with the event' : 'The world without it'} aria-hidden={one && side === 'without'}
          onPointerDown={(event) => { drag.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId) }} onPointerMove={move} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
          <circle className="sea" cx={size / 2} cy={size / 2} r={size / 2 - 3} />
          <path className="net" d={net} />
          {drawn.map(({ k, i }) => <use key={k} href={`#land-${k}`} className="land" style={{ fill: i === undefined ? '#e4e4de' : over ? blank : grades[Number(own[i])].color }}>{i === undefined ? null : <title>{`${spots[i].name}: ${over ? 'the record has stopped' : grades[Number(own[i])].name.toLowerCase()}`}</title>}</use>)}
          {(outline === 'both' ? !many : outline === 'second' && side === 'without') && !ended.here && !ended.there && drawn.map(({ k, i }) => (i === undefined || own[i] === other[i] ? null : <use key={k} href={`#land-${k}`} className="other" />))}
          {!over && marksOf(gone).map(({ i, r, at }) => (r === null
            ? <circle key={i} className="few" cx={at[0].toFixed(1)} cy={at[1].toFixed(1)} />
            : <g key={i} className="lost"><circle cx={at[0].toFixed(1)} cy={at[1].toFixed(1)} r={r.toFixed(1)} /><circle cx={at[0].toFixed(1)} cy={at[1].toFixed(1)} r={r.toFixed(1)} /></g>))}
          {(one || side === 'with') && mark ? <circle className="spot" cx={mark[0].toFixed(1)} cy={mark[1].toFixed(1)} r="9" /> : null}
          <circle className="rim" cx={size / 2} cy={size / 2} r={size / 2 - 3} />
        </svg>
      ))}
    </>
  )
}
