import { useState, type KeyboardEvent } from 'react'
import { useRanking } from '../useRanking.tsx'
import { count } from './hooks.ts'
import {
  districtMeasures,
  districtScale,
  districtValue,
  totals,
  type DistrictKey,
  type DistrictMark,
  type LebanonBook,
  type Session,
} from '../../model/relations/lebanon.ts'
import { eu } from '../../data/atlas/relations/lebanon-history.ts'

type Context = {
  data: LebanonBook
  marks: DistrictMark[]
  selected: DistrictMark
  keyName: DistrictKey
  session: Session
  choose: (d: string) => void
}

function Map({
  data,
  marks,
  selected,
  keyName,
  session,
  choose,
  look,
  shown,
}: Context & {
  look: (d?: string) => void
  shown: DistrictMark
}) {
  const map = data.map
  const scale = districtScale(keyName)
  const label = (d: DistrictMark) => d.label + ' · ' + d.display
  function keyboard(e: KeyboardEvent<SVGPathElement>, row: DistrictMark) {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      choose(row.id)
      return
    }
    const i = marks.indexOf(row)
    const next = (
      {
        ArrowDown: i + 1,
        ArrowRight: i + 1,
        ArrowLeft: i - 1,
        ArrowUp: i - 1,
        Home: 0,
        End: marks.length - 1,
      } as Record<string, number>
    )[e.key]
    if (next === undefined) return
    e.preventDefault()
    const node = e.currentTarget
      .closest('figure')
      ?.querySelector<SVGPathElement>('[data-district="' + marks[(next + marks.length) % marks.length].id + '"]')
    node?.focus({ preventScroll: true })
  }
  function districts(rows: DistrictMark[], inset = false) {
    const code = 'b'
    return (
      <>
        <path d={map.paths.gap} fill="#b9b9b5" stroke="none" fillRule="evenodd" />
        {rows.map((d) => {
          const primary = inset || !d.id.startsWith(code)
          return (
            <path
              key={d.id}
              d={map.paths[d.id]}
              fillRule="evenodd"
              vectorEffect="non-scaling-stroke"
              fill={scale.shade(d.value)}
              stroke="#fff"
              strokeWidth={0.85}
              tabIndex={primary && selected.id === d.id ? 0 : -1}
              role={primary ? 'button' : undefined}
              aria-hidden={!primary}
              aria-label={label(d)}
              aria-pressed={primary ? d.id === selected.id : undefined}
              data-district={primary ? d.id : undefined}
              onFocus={() => look(d.id)}
              onBlur={() => look(undefined)}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') look(d.id)
              }}
              onPointerLeave={() => look()}
              onClick={() => choose(d.id)}
              onKeyDown={(e) => keyboard(e, d)}
            >
              <title>{label(d) + ' · ' + d.components}</title>
            </path>
          )
        })}
        {[...new Set([selected.id, shown.id])].map(
          (id) =>
            rows.some((d) => d.id === id) && (
              <g key={id} pointerEvents="none">
                <path d={map.paths[id]} fill="none" stroke="#fff" strokeWidth={3} vectorEffect="non-scaling-stroke" />
                <path
                  d={map.paths[id]}
                  fill="none"
                  stroke="#131714"
                  strokeWidth={1.8}
                  strokeDasharray={selected.id !== id ? '4 2' : undefined}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ),
        )}
        {rows
          .filter((d) => inset || !d.id.startsWith(code))
          .map((d) => {
            const [x, y, radius] = map.labels[d.id]
            const fs = inset ? Math.min(radius * 1.35, 3.35) : Math.min(17, radius * 1.37)
            return (
              <text
                aria-hidden="true"
                x={x}
                y={y}
                dy=".34em"
                textAnchor="middle"
                key={d.id}
                fontSize={fs}
                fontWeight="bold"
                fill={scale.position(d.value) > 0.42 ? 'white' : '#18201e'}
                pointerEvents="none"
              >
                {marks.indexOf(d) + 1}
              </text>
            )
          })}
      </>
    )
  }
  return (
    <figure className="lb-cartogram" onPointerLeave={() => look()}>
      <figcaption className="lb-card" aria-live="polite">
        <strong>{shown.label}</strong> · <a href={eu(session, shown.returns[session].page).href}>{shown.display}</a>
        <small>{shown.components}</small>
      </figcaption>
      <svg
        viewBox={map.view}
        role="group"
        aria-label={'Lebanese electoral districts · ' + districtMeasures[keyName][0] + ' · ' + session}
      >
        {districts(marks)}
        <text x="12" y="46" fontSize="17">
          Beirut
        </text>
        <rect x="10" y="54" width="118" height="92" fill="#fafbf9" stroke="#ccd4cd" />
        <svg x="10" y="54" width="118" height="92" viewBox={map.beirut}>
          {districts(
            marks.filter((d) => d.id.startsWith('b')),
            true,
          )}
        </svg>
        <path
          d="M66,146 L66,200 L106,251"
          fill="none"
          stroke="#889b94"
          strokeWidth="1.15"
          strokeDasharray="3,3"
          pointerEvents="none"
        />
        <text
          x="32"
          y="289"
          fontSize="16"
          fontStyle="italic"
          fill="#758680"
          transform="rotate(-67 32 289)"
          pointerEvents="none"
        >
          Mediterranean Sea
        </text>
      </svg>
      <div className="lb-key" aria-label={districtMeasures[keyName][0]}>
        <div style={{ background: scale.gradient }} />
        <div>
          {scale.ticks.map((t) => (
            <small key={t.value}>{t.label}</small>
          ))}
        </div>
      </div>
    </figure>
  )
}

export function DistrictChart(props: Context) {
  const { data, marks, selected, session, choose, keyName } = props
  const [preview, look] = useState<string>()
  const [expanded, expand] = useState(false)
  const shown = marks.find((d) => d.id === preview) ?? selected
  const rank = useRanking()
  const ordered = rank.sort(marks, {
    district: (d) => d.label,
    seats: (d) => d.seats,
    value: (d) => d.value,
    old: (d) => d.returns[2018].registered,
    registered: (d) => d.registered,
    turnout: (d) => d.turnout,
  })
  const counts = totals({ districts: data.districts, session })
  const largest = Math.max(...marks.map((d) => d.value))
  const previous = session === 2018 ? 2022 : 2018
  const scale = districtScale(keyName)
  const allNumbers = keyName === 'registered' || keyName === 'turnout'
  return (
    <div className="lb-geography">
      <Map {...props} look={look} shown={shown} />
      <div className="lb-rank">
        <button className="lb-mobile-toggle" aria-expanded={expanded} type="button" onClick={() => expand(!expanded)}>
          {expanded ? '▾' : '▸'} All 15 districts · {session}
        </button>
        <div className={expanded ? '' : 'lb-narrow-hide'}>
          <div className="lb-comparison">
            <strong>Lebanon · {session}</strong>
            <a href={eu(session, session === 2018 ? 79 : 70).href}>
              {districtValue({ key: keyName, value: counts[keyName] })}
            </a>
          </div>
          <div className="lb-ranking" role="group" aria-label="District ranking">
            <div className="lb-row lb-ranking-header">
              <small>#</small>
              {rank.heading('district', 'District', true)}
              {rank.heading('seats', 'Seats')}
              {allNumbers ? (
                <span />
              ) : (
                rank.heading(
                  keyName === 'weight' ? 'registered' : 'turnout',
                  keyName === 'weight' ? 'Registered' : 'Turnout',
                )
              )}
              <span />
              {rank.heading('value', String(session))}
            </div>
            {ordered.map((d) => (
              <button
                type="button"
                key={d.id}
                aria-pressed={selected.id === d.id}
                className={'lb-row' + (shown.id === d.id ? ' lb-active' : '')}
                onClick={() => choose(d.id)}
                onFocus={() => look(d.id)}
                onBlur={() => look(undefined)}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') look(d.id)
                }}
                onPointerLeave={() => look(undefined)}
                title={
                  d.components +
                  ' · ' +
                  previous +
                  ' · ' +
                  districtValue({ key: keyName, value: totals({ districts: [d], session: previous })[keyName] })
                }
              >
                <small>{marks.indexOf(d) + 1}</small>
                <span>{d.label}</span>
                <span>{d.seats}</span>
                <small>
                  {allNumbers
                    ? ''
                    : keyName === 'weight'
                      ? count(d.registered)
                      : districtValue({ key: 'turnout', value: d.turnout })}
                </small>
                <i>
                  <em style={{ width: (100 * d.value) / largest + '%', background: scale.shade(d.value) }} />
                </i>
                <b>{d.display}</b>
              </button>
            ))}
          </div>
          <p className="lb-rank-note">
            Map numbers give rank by {districtMeasures[keyName][0].toLowerCase()}. Bar lengths start at zero.
          </p>
        </div>
      </div>
    </div>
  )
}
