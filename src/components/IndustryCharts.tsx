import { useRanking } from './useRanking.tsx'
import { useState, type PointerEvent } from 'react'
import { formatEnergy as fmt, unSource } from '../model/energy.ts'
import { amount } from '../model/atlas-present.ts'
import { AtlasMap, type Mark } from './AtlasMap.tsx'
import { mapScale } from '../model/map-scale.ts'
export function SeriesChart({
  years,
  vals,
  name,
  title,
  file,
  units,
  source,
}: {
  years: number[]
  vals: (number | undefined)[]
  name: string
  title: string
  file: string
  units: string
  source: string
}) {
  const [hover, set] = useState<number>()
  const present = vals.filter((v): v is number => v != null)
  const display = (v?: number) => (units === 'USD' ? amount({ value: v, unit: units }) : fmt(v, units))
  const high = Math.max(0, ...present),
    low = Math.min(0, ...present)
  const left = 91,
    right = 555
  const x = (i: number) => left + (i * (right - left)) / (years.length - 1)
  const y = (v: number) => 12 + (117 * (high - v)) / (high - low || 1)
  const d = vals.map((v, i) => (v == null ? '' : (vals[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(v))).join(' ')
  const i = hover ?? years.length - 1
  const v = vals[i]

  function inspect(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const t = (((e.clientX - box.left) * 580) / box.width - left) / (right - left)
    set(Math.max(0, Math.min(years.length - 1, Math.round(t * (years.length - 1)))))
  }
  return (
    <section className="en-trend">
      <div className="en-line">
        <h3>
          {name} · {title}
        </h3>
        <a href={file} download>
          {years[i]} &nbsp; {display(v)} ↧
        </a>
      </div>
      {!present.length ? (
        <p className="sub">No observations for this series.</p>
      ) : (
        <svg
          viewBox="0 0 580 158"
          role="img"
          aria-label={name + ' · ' + title + ' from ' + years[0] + ' to ' + years.at(-1)}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') set(undefined)
          }}
          onPointerMove={inspect}
          onPointerDown={inspect}
        >
          {[...new Set([high, (high + low) / 2, low, 0])].map((t) => (
            <g key={t}>
              <path stroke={t === 0 ? '#88938f' : '#ddd'} d={'M' + left + ' ' + y(t) + 'H' + right} />
              {(t === low || t === high || low === 0) && (
                <text x={left - 7} y={y(t) + 5} textAnchor="end">
                  {units === 'USD' ? display(t) : fmt(t)}
                </text>
              )}
            </g>
          ))}
          <path d={d} stroke="#12675e" strokeWidth="2.25" fill="none" />
          {years.map((yr, j) => (
            <g key={yr}>
              {vals[j] != null && <circle cx={x(j)} cy={y(vals[j]!)} r={j === i ? 4.8 : 2.1} fill="#12675e" />}
              {(years.length <= 5 || j % 6 === 0 || j === years.length - 1) && (
                <text x={x(j)} y="151" textAnchor="middle">
                  {yr}
                </text>
              )}
            </g>
          ))}
          <path d={'M' + x(i) + ' 8V130'} stroke="#806a43" strokeDasharray="3,3" />
        </svg>
      )}
      <small>
        {units} · {source}
      </small>
    </section>
  )
}

type Item = [string, number | undefined]
export function Breakdown({
  items,
  title,
  units,
  base,
  sources,
  source = unSource,
}: {
  items: Item[]
  title: string
  units: string
  base?: number
  sources?: Record<string, string>
  source?: string
}) {
  const peak = base || Math.max(...items.map(([, v]) => Math.abs(v ?? 0)), 1)
  return (
    <section className="en-break">
      <div className="en-line">
        <h3>{title}</h3>
        <small>{units}</small>
      </div>
      {items.map(([name, v]) => (
        <a href={sources?.[name] ?? source} key={name}>
          <span>{name}</span>
          <i>
            <em
              style={{
                width: Math.min(100, (100 * Math.abs(v ?? 0)) / peak) + '%',
                background: v != null && v < 0 ? '#a16c37' : undefined,
              }}
            />
          </i>
          <b>{units === 'USD' ? amount({ value: v, unit: units }) : fmt(v)}</b>
          {base != null && <small>{fmt(v != null && base ? (100 * v) / base : undefined, '%')}</small>}
        </a>
      ))}
    </section>
  )
}

export function RankedMap({
  year = 2024,
  marks,
  metric,
  id,
  units,
  pick,
}: {
  year?: number
  marks: Mark[]
  metric: string
  id: string
  units: string
  pick: (next: string) => void
}) {
  const rank = useRanking()
  const ranked = marks
    .filter((p): p is typeof p & { value: number } => p.value != null)
    .sort((a, b) => b.value - a.value)
  const scale = mapScale({ values: ranked.map((p) => p.value), unit: units })
  const peak = Math.max(0, ...ranked.map((p) => Math.abs(p.value))) || 1

  return (
    <div className="duo energy-map">
      <div>
        <AtlasMap
          marks={marks}
          chosen={id}
          interactive
          scale={scale}
          onPick={(next) => pick(next)}
          title={metric + ' by country · ' + year}
        />
      </div>
      <div>
        <div className="en-line">
          <b>{rank.heading('name', 'Country or territory', true)}</b>
          <small>
            {rank.heading('value', units || 'Value')} · {ranked.length}
          </small>
        </div>
        <div key={metric + rank.key} className={'scroll en-ranking' + (ranked.some((p) => p.label.includes(' · ')) ? ' paired' : '')}>
          {rank.sort(ranked, { name: (r) => r.name, value: (r) => r.value }).map((p) => (
            <button type="button" key={p.id} aria-pressed={id === p.id} onClick={() => pick(p.id)}>
              <small>{ranked.indexOf(p) + 1}</small>
              <span>{p.name}</span>
              <i>
                <em style={{ width: (100 * Math.abs(p.value)) / peak + '%', background: scale.shade(p.value) }} />
              </i>
              <b>{p.label}</b>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
