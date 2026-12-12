import { useMemo } from 'react'
import { geoOrthographic, geoPath, geoGraticule, geoInterpolate } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json'
import type { Report } from '../../simulation/stories.ts'
import type { Point } from '../../atlas/format.ts'
const sphere = { type: 'Sphere' } as const
const shape = feature(geography as unknown as Topology, geography.objects.countries as unknown as GeometryCollection)
const graticule = geoGraticule().step([15, 15])()
const ticks = Array.from({ length: 120 }, (_, i) => (
  <path
    key={i}
    d={'M300 37v' + (i % 5 === 0 ? '-7' : '-3')}
    strokeWidth={i % 5 === 0 ? 1 : 0.6}
    transform={'rotate(' + 3 * i + ' 300 288)'}
  />
))
function geometry(from: Point, to: Point) {
  const centre = geoInterpolate(from, to)(0.5)
  const proj = geoOrthographic().translate([300, 288]).scale(241).rotate([-centre[0], -centre[1]]).precision(0.35)
  const path = geoPath(proj).digits(1)
  const land = shape.features.flatMap((f) => {
    const d = path(f)
    return d ? [{ id: String(f.id), d }] : []
  })
  return { proj, path, land, outline: path(sphere)!, grid: path(graticule)! }
}
export default function Plate({ data, inspect }: { data: Report; inspect: (iso: string) => void }) {
  const { from, to, links, changed } = data
  const { proj, path, land, outline, grid } = useMemo(() => geometry(from.point, to.point), [from.point, to.point])
  const project = (p: Point) => proj(p)!.map((x) => Number(x.toFixed(2)))
  const a = project(from.point),
    b = project(to.point)
  const right = a[0] >= b[0]
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point
  const h = Math.min(65, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.28)
  const bend = Math.abs(a[0] - b[0]) < Math.abs(a[1] - b[1]) ? [mid[0] + h, mid[1]] : [mid[0], mid[1] - h]
  const arc = 'M' + a.join(' ') + ' Q' + bend.join(' ') + ' ' + b.join(' ')
  const label = (source: boolean) => {
    const point = source ? a : b
    const origin = source ? from : to
    const [x, y] = point
    const east = source ? right : !right
    const name = origin.name
    const len = 34 + name.length * 13
    const tx = east ? 588 - len : 12
    const ty = source
      ? a[1] <= b[1]
        ? Math.max(58, y - 57)
        : Math.min(499, y + 57)
      : a[1] <= b[1]
        ? Math.min(499, y + 57)
        : Math.max(58, y - 57)
    const end = east ? tx : tx + len
    const click = () => inspect(source ? data.e.from : data.e.to)
    return (
      <g key={origin.name}>
        <path d={'M' + x + ' ' + y + ' L' + (x + (east ? 22 : -22)) + ' ' + ty + ' H' + end} stroke="#fff9e8" strokeWidth="3" fill="none" />
        <path
          d={'M' + x + ' ' + y + ' L' + (x + (east ? 22 : -22)) + ' ' + ty + ' H' + end}
          stroke="#193c38"
          strokeWidth="1.2"
          fill="none"
        />
        <circle cx={x} cy={y} r={13} fill="none" stroke="#fffbe9" strokeWidth="1.1" />
        <circle cx={x} cy={y} r={7} fill={source ? '#aa3e20' : '#122e30'} stroke="#fffbe9" strokeWidth="3" />
        <g
          role="button"
          tabIndex={0}
          aria-label={'Follow ' + name}
          onClick={click}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              click()
            }
          }}
          className="story-place"
        >
          <rect x={tx} y={ty - 23} width={len} height="46" fill="#faf7ec" stroke="#143733" strokeWidth="1.1" />
          <text x={tx + len / 2} y={ty + 8.5} fontFamily="Georgia,serif" textAnchor="middle" fontSize="25" fill="#112d2b">
            {name}
          </text>
        </g>
      </g>
    )
  }
  return (
    <svg
      className="story-globe"
      viewBox="0 0 600 558"
      aria-label={from.name + ' to ' + to.name + ' · select a label to follow a country'}
      role="group"
    >
      <defs>
        <pattern id="wave" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#f3f2e7" />
          <path d="M0 1H4" stroke="#b3c9bd" strokeWidth=".55" />
        </pattern>
        <pattern id="etch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <path d="M1 0V5" stroke="#0f443c" strokeOpacity=".18" />
        </pattern>
        <radialGradient id="edge" cx=".40" cy=".35" r=".65">
          <stop offset=".43" stopColor="#e9ecd2" stopOpacity="0" />
          <stop offset="1" stopColor="#123e3c" stopOpacity=".17" />
        </radialGradient>
      </defs>
      <g fill="none" stroke="#577870">
        {ticks}
        <circle cx="300" cy="288" r="248" strokeWidth=".8" />
      </g>
      <path d={outline} fill="url(#wave)" stroke="#173735" strokeWidth="1.4" />
      <g stroke="#f4f4e9" strokeWidth=".7" strokeLinejoin="round">
        {land.map(({ id, d }, i) => (
          <path key={i} d={d} fill={id === from.numeric ? '#bc4e28' : id === to.numeric ? '#0c3737' : '#86aca0'} />
        ))}
      </g>
      <path d={land.map((l) => l.d).join(' ')} fill="url(#etch)" fillRule="evenodd" />
      <path d={grid} stroke="#234940" opacity=".27" strokeWidth=".7" fill="none" />
      <path d={outline} fill="url(#edge)" stroke="#314e46" />
      <g fill="none" stroke="#224943" strokeOpacity=".45" strokeWidth="1.1" strokeDasharray="1 3">
        {links.map((p, i) => (
          <path key={i} d={path({ type: 'LineString', coordinates: [from.point, p] }) ?? ''} />
        ))}
      </g>
      <path d={arc} fill="none" stroke="#fff9ec" strokeWidth="5" />
      <path d={arc} fill="none" stroke={changed ? '#12594c' : '#af3e18'} strokeWidth="3" strokeDasharray={changed ? undefined : '6 4'} />
      {label(true)}
      {label(false)}
    </svg>
  )
}
