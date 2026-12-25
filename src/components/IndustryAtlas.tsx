import { useRanking } from './useRanking.tsx'
import { useState, useEffect, useRef } from 'react'
import { mapScale } from '../model/map-scale.ts'
import { AtlasMap } from './AtlasMap.tsx'
import { amount, unitAfter } from '../model/atlas-present.ts'
import type { Measure } from '../model/industry-present.ts'

function format({ measure: m, value, share }: { measure: Measure; value: number; share?: number }) {
  if (share != null) return amount({ value: share, unit: '%' })
  return amount({ value, unit: m.company ? '%' : m.unit })
}
// The year of a figure whose source row gives another year than the world total.
function Year({ year }: { year?: string }) {
  return year ? <small> {year}</small> : null
}

export function IndustryAtlas({ measures }: { measures: Measure[] }) {
  const [index, setIndex] = useState(0)
  const [country, select] = useState('')
  const detail = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const params = new URL(location.href).searchParams
    const id = params.get('country')
    const measure = params.get('measure')
    if (!id) return
    const frame = requestAnimationFrame(() => {
      const stage = measures.findIndex((m) => (!measure || measure === m.code) && m.places.some((p) => p.id === id))
      if (stage !== -1) {
        setIndex(stage)
        select(id)
        if (measure && location.hash === '#ranking' && detail.current) {
          const parent = detail.current.closest('details')
          if (parent) parent.open = true
          detail.current.scrollIntoView()
        }
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [measures])
  const rank = useRanking()
  const m = measures[index]
  const marks = m.places.map((row) => ({
    ...row,
    label: format({ measure: m, value: row.value }) + (row.year ? ' · ' + row.year : ''),
  }))
  const scale = mapScale({ values: marks.map((p) => p.value), unit: m.company ? '% of revenue' : m.unit })
  // No country stands out until the reader picks one.
  const active = marks.find((r) => r.id === country)
  const peak = Math.max(...m.entries.map((e) => Math.abs(e.value)))
  function open({ i, id }: { i: number; id?: string }) {
    setIndex(i)
    select(id ?? '')
    if (window.innerWidth < 800) detail.current?.scrollIntoView()
  }
  return (
    <>
      <div className="boards">
        {measures.map((item, i) => {
          const high = Math.max(...item.entries.map((e) => Math.abs(e.value)))
          return (
            <section key={item.code} className={index === i ? 'current' : ''}>
              <button type="button" className="board-title" aria-pressed={index === i} onClick={() => open({ i })}>
                {item.title} ↓
              </button>
              <a className="citation" href={item.source}>
                {item.period} ·{' '}
                {item.company
                  ? item.code === 'compute-foundries'
                    ? 'top ten revenue share'
                    : 'revenue share'
                  : item.total
                    ? 'world share'
                    : item.unit}{' '}
                ↗
              </a>
              {item.entries.slice(0, 5).map((e) => (
                <button type="button" className="leader" key={e.name} onClick={() => open({ i, id: e.id })}>
                  <span>
                    {e.name}
                    <Year year={e.year} />
                  </span>
                  <b>{format({ measure: item, ...e })}</b>
                  <i style={{ width: (100 * Math.abs(e.value)) / high + '%' }} />
                </button>
              ))}
            </section>
          )
        })}
      </div>
      <div className="breakdown" ref={detail} id="ranking">
        <div className="chapter">
          <h2>{m.title}</h2>
          <a href={m.source}>
            {m.publisher} · {m.period} · {m.unit} ↗
          </a>
        </div>
        <p className="sub">
          {m.company
            ? 'Map by company origin · shares of listed firms grouped by country'
            : m.total
              ? (m.totalYear ? 'World total ' + m.totalYear : 'World total') +
                ' · ' +
                amount({ value: m.total, unit: m.unit, full: true }) +
                unitAfter({ unit: m.unit }) +
                (m.totalYear ? ' · Shares divide each country’s latest year by this total' : '')
              : 'Countries with data · ' + m.entries.length}
        </p>
        <div className="duo">
          <div>
            <AtlasMap
              scale={scale}
              marks={marks}
              chosen={active?.id ?? ''}
              onPick={select}
              title={m.title + ' · ' + m.period}
            />
            {active && (
              <>
                <div className="focus-row">
                  <a
                    href={
                      '/world/?country=' +
                      active.id +
                      (m.publisher === 'World Bank'
                        ? '&metric=' +
                          (m.code === 'forest-change' ? 'AG.LND.FRST.K2' : m.code) +
                          '&year=' +
                          m.period.slice(-4)
                        : '')
                    }
                  >
                    {active.name} →
                  </a>
                  {measures[0].code === 'AG.LND.FRST.K2' && (
                    <a href={'/planet/forests/?country=' + active.id}>Forests →</a>
                  )}
                  {measures[0].code === 'materials-water' && (
                    <a href={'/planet/water/?country=' + active.id}>Fresh water →</a>
                  )}
                  <a href={'/economy/?country=' + active.id}>Trade →</a>
                </div>
                <div className="cross">
                  {measures.map((m, i) => {
                    const row = m.places.find((p) => p.id === active.id)
                    return (
                      <button key={m.code} type="button" disabled={!row} onClick={() => open({ i, id: active.id })}>
                        <small>
                          {m.title}
                          {row?.year ? ' · ' + row.year : ''}
                        </small>
                        <b>{row ? format({ measure: m, value: row.value }) : '—'}</b>
                        {m.company ? '' : unitAfter({ unit: m.unit })}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
          <div>
            <div className="foot">
              <b>{rank.heading('name', m.company ? 'Manufacturer' : 'Country or territory', true)}</b>
              <small>
                {rank.heading(
                  'value',
                  m.total && m.unit[0] !== '%' ? (m.company ? 'Revenue · share' : 'Output · share') : m.unit,
                )}
              </small>
            </div>
            <div className="scroll leaders" key={m.code + rank.key}>
              {rank.sort(m.entries, { name: (e) => e.name, value: (e) => e.value }).map((e) => (
                <div className={'rankline ' + (active && e.id === active.id ? 'selected' : '')} key={e.name}>
                  <small>{m.entries.indexOf(e) + 1}</small>
                  <button type="button" disabled={!marks.some((p) => p.id === e.id)} onClick={() => select(e.id!)}>
                    {e.name}
                    <Year year={e.year} />
                  </button>
                  <i>
                    <em
                      style={{
                        width: (Math.abs(e.value) / peak) * 100 + '%',
                        background: m.company ? undefined : scale.shade(e.value),
                      }}
                    />
                  </i>
                  <a
                    href={m.source}
                    title={
                      amount({ value: e.value, unit: m.unit, full: true }) +
                      unitAfter({ unit: m.unit }) +
                      (e.year ? ' · ' + e.year : '')
                    }
                  >
                    {m.total && m.unit[0] !== '%' && <small>{amount({ value: e.value })} </small>}
                    {format({ measure: m, ...e })}
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
