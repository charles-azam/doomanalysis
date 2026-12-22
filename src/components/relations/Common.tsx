import { useState, type ReactNode, type KeyboardEvent } from 'react'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import { rankingScale } from '../../model/relations/ranking.ts'
import { useRanking } from '../useRanking.tsx'
import type { MagnitudeScale } from '../../model/map-scale.ts'
import { compact, strip } from './hooks.ts'
import './relations.css'

export function Loading({ request, what }: { request: { failed: boolean; reload: () => void }; what: string }) {
  return (
    <p className="sub rl-loading" role="status">
      {request.failed ? (
        <>
          Couldn’t load {what}.{' '}
          <button onClick={request.reload} type="button">
            Retry
          </button>
        </>
      ) : (
        <>Loading {what}…</>
      )}
    </p>
  )
}

export function YearPicker({
  year,
  years,
  pick,
  label = 'Year',
}: {
  year: number
  years: number[]
  pick: (year: number) => void
  label?: string
}) {
  return (
    <select value={year} aria-label={label} onChange={(e) => pick(Number(e.target.value))}>
      {years
        .slice()
        .reverse()
        .map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
    </select>
  )
}

export function RankedMap({
  marks,
  id,
  choose,
  title,
  scale,
  caption,
  valueTitle = 'Value',
  origin,
  logarithmic,
  reference,
  secondary,
  regionalMap,
}: {
  marks: Mark[]
  id: string
  choose: (id: string) => void
  title: string
  scale: MagnitudeScale
  caption?: ReactNode
  valueTitle?: string
  origin?: Mark
  reference?: string
  logarithmic?: boolean
  secondary?: { name: string; values: Record<string, number> }
  regionalMap?: (preview?: string) => ReactNode
}) {
  const [needle, find] = useState('')
  const [preview, setPreview] = useState<string>()
  const [opened, open] = useState(false)
  const rank = useRanking()
  const active = marks.filter((row) => row.value != null && row.id !== origin?.id)
  const available = active.slice().sort((a, b) => b.value! - a.value! || a.name.localeCompare(b.name))
  const valueRank = new Map(available.map((r, i) => [r.id, i + 1]))
  const query = strip(needle)
  const ordered = rank.sort(
    available.filter((r) => strip(r.name + ' ' + r.id).includes(query)),
    { name: (r) => r.name, value: (r) => r.value, extra: (r) => secondary?.values[r.id] },
  )
  const bars = rankingScale({ scale, logarithmic })
  function navigate(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const index = ({ ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: ordered.length - 1 } as Record<string, number>)[
      e.key
    ]
    if (index === undefined) return
    e.preventDefault()
    e.currentTarget.parentElement?.querySelectorAll('button')[index]?.focus()
  }
  return (
    <div className="duo rl-map">
      <div>
        {regionalMap ? (
          regionalMap(preview)
        ) : (
          <AtlasMap
            marks={marks}
            chosen={id}
            onPick={choose}
            title={title}
            scale={scale}
            interactive
            preview={preview}
            reference={reference}
          />
        )}
        {caption}
      </div>
      <div className="rl-rank">
        <button type="button" className="rl-expand" aria-expanded={opened} onClick={() => open(!opened)}>
          {opened ? '▾' : '▸'} Ranking · {available.length} places
        </button>
        <div className={opened ? '' : 'rl-collapse'}>
          <input
            type="search"
            aria-label="Search ranking"
            placeholder="Find a country"
            value={needle}
            onChange={(e) => find(e.target.value)}
          />
          <div className={'rl-rankline rl-head' + (secondary ? ' rl-extra' : '')}>
            <span>#</span>
            {rank.heading('name', 'Place', true)}
            {secondary ? (
              rank.heading('extra', secondary.name)
            ) : (
              <span title={logarithmic ? 'Bar length follows the logarithmic map key' : undefined}>
                {logarithmic ? 'Log scale' : ''}
              </span>
            )}
            {rank.heading('value', valueTitle)}
          </div>
          <div className="scroll rl-rankbody" key={rank.key + '-' + query}>
            {ordered.map((m, i) => (
              <button
                type="button"
                className={'rl-rankline' + (secondary ? ' rl-extra' : '') + (m.id === id ? ' selected' : '')}
                key={m.id}
                tabIndex={i === 0 ? 0 : -1}
                onKeyDown={(e) => navigate(e, i)}
                aria-pressed={m.id === id}
                title={m.detail}
                onClick={() => choose(m.id)}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') setPreview(m.id)
                }}
                onPointerLeave={() => setPreview(undefined)}
                onFocus={() => setPreview(m.id)}
                onBlur={() => setPreview(undefined)}
              >
                <small>{valueRank.get(m.id)}</small>
                <span>{m.name}</span>
                {secondary ? (
                  <small>{secondary.values[m.id] ?? '—'}</small>
                ) : (
                  <i aria-hidden="true" className={bars.signed ? 'rl-signed-bar' : undefined}>
                    <em
                      style={{
                        width: 100 * bars.length(m.value!) + '%',
                        marginLeft: bars.signed
                          ? (0.5 - (m.value! < 0 ? bars.length(m.value!) : 0)) * 100 + '%'
                          : undefined,
                        backgroundColor: scale.shade(m.value),
                      }}
                    />
                  </i>
                )}
                <b>{m.label}</b>
              </button>
            ))}
            {!ordered.length && (
              <p className="sub">{query ? 'No match in the ranking.' : 'No comparable observations.'}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

type Point = { year: number; value?: number | null; low?: number | null; high?: number | null; note?: string }
export function YearChart({
  name,
  points,
  pick,
  year,
  href,
  format = compact,
  peak: fixed,
  aggregate,
  muted = false,
}: {
  name: string
  points: Point[]
  year: number
  pick: (y: number) => void
  href: string
  format?: (n: number) => string
  peak?: number
  aggregate?: { label: string; value?: number }
  muted?: boolean
}) {
  const [over, hover] = useState<number>()
  const actual = points.find((p) => p.year === (over ?? year))
  const high = Math.max(0, ...points.flatMap((p) => [p.value ?? 0, p.high ?? 0]))
  const peak = fixed ?? (high > 0 ? high : 1)
  const selected = points.findIndex((p) => p.year === year)
  const offset = (v: number) => Math.max(0, Math.min(1, v / peak)) * 100 + '%'
  function navigate(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const index = ({ ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: points.length - 1 } as Record<string, number>)[
      e.key
    ]
    if (index === undefined) return
    e.preventDefault()
    if (!points[index]) return
    const next = e.currentTarget.parentElement?.querySelectorAll('button')[index]
    next?.focus({ preventScroll: true })
    hover(undefined)
    pick(points[index].year)
  }
  return (
    <figure className={'rl-chart' + (muted ? ' rl-muted' : '')}>
      <figcaption>
        <span>{name}</span>
        <a href={href} target="_blank" rel="noreferrer">
          {!actual && aggregate ? (
            <>
              {aggregate.label}&ensp;<b>{aggregate.value != null ? format(aggregate.value) : '—'}</b>
            </>
          ) : (
            <>
              {actual?.year ?? year}&ensp;<b>{actual?.value != null ? format(actual.value) : '—'}</b>
            </>
          )}
        </a>
      </figcaption>
      <div className="rl-plot" role="group" aria-label={name}>
        {high > 0 && <small className="rl-maximum">{compact(peak)}</small>}
        <small className="rl-zero">0</small>
        {points.map((p, i) => {
          const label =
            p.year + ' · ' + (p.value != null ? format(p.value) : 'No data') + (p.note ? ' · ' + p.note : '')
          const marker =
            i === 0 ||
            i === points.length - 1 ||
            ((points.length < 25
              ? i === Math.floor(points.length / 2)
              : p.year % (points.length > 50 ? 20 : 10) === 0) &&
              i >= points.length * 0.16 &&
              i < points.length * 0.83)
          return (
            <button
              type="button"
              key={p.year}
              className={p.value == null ? 'rl-gap' : ''}
              title={label}
              aria-label={label}
              aria-pressed={p.year === year}
              tabIndex={i === (selected < 0 ? points.length - 1 : selected) ? 0 : -1}
              onClick={() => pick(p.year)}
              onKeyDown={(e) => navigate(e, i)}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') hover(p.year)
              }}
              onPointerLeave={() => hover(undefined)}
            >
              {p.value != null && <i style={{ height: offset(p.value), minHeight: p.value > 0 ? '1.5px' : 0 }} />}
              {p.low != null && p.high != null && p.low < p.high && (
                <em style={{ bottom: offset(p.low), height: offset(p.high - p.low) }} />
              )}
              {marker && <span>{p.year}</span>}
            </button>
          )
        })}
      </div>
    </figure>
  )
}
