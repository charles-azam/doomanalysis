import { useState } from 'react'
import type { Atlas, Place, Result, Channel } from '../../cinema/model.ts'
import type { Scene } from '../../cinema/story.ts'
import { short } from '../../atlas/format.ts'
import { motifs } from '../../cinema/story.ts'
const num = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })
const pct = (v: number) => (v > 0 ? '+' : '') + (Math.abs(v) < 0.05 && v !== 0 ? (v < 0 ? '−' : '') + '<0.05' : num(v)) + '%'
type Select = (iso: string) => void
export function Receivers({ atlas, channel, scene, pick }: { atlas: Atlas; channel: Channel; scene: Scene; pick: Select }) {
  const [text, search] = useState('')
  const affected = channel.buyers.map(([iso, value, total]) => ({
    iso,
    value,
    total,
    name: atlas.places[iso]?.name ?? atlas.markets[iso] ?? iso,
  }))
  const filtered = affected.filter((r) => (r.name + ' ' + r.iso).toLowerCase().includes(text.toLowerCase().trim()))
  return (
    <details className="receivers">
      <summary>Where the change goes · All {affected.length} buyers</summary>
      <div className="between">
        <p className="note">2024 US$ · Shipment × {pct(scene.change)} ÷ all imports of this product · Select a place to follow it</p>
        <input
          type="search"
          aria-label="Filter destinations"
          placeholder="Find a buyer"
          value={text}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Buyer</th>
              <th>From {atlas.places[scene.iso].name}</th>
              <th>Total imports</th>
              <th>Change</th>
              <th>Of imports</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(({ iso, value, total, name }) => (
              <tr key={iso}>
                <td>
                  {atlas.places[iso] ? (
                    <button className="link" onClick={() => pick(iso)}>
                      {name}
                    </button>
                  ) : (
                    name
                  )}
                </td>
                <td>${short(value)}</td>
                <td>${short(total)}</td>
                <td>
                  {scene.change < 0 ? '−' : '+'}${short(Math.abs((value * scene.change) / 100))}
                </td>
                <td>{pct((value * scene.change) / total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <p>No matching buyers</p>}
      </div>
    </details>
  )
}
type PathProps = { frames: Result[]; scenes: Scene[]; place: Place; year: number; choose: (year: number) => void }
export function Paths({ frames, scenes, place, year, choose }: PathProps) {
  const rows = frames.map((f) => f.rows[place.iso])
  const indexed = ({ key }: { key: 'income' | 'diet' }) => {
    if (!place[key]) return
    let replay = 100,
      story = 100
    return frames.map((f, i) => {
      if (!i) return { story, replay }
      replay *= 1 + place[key]![f.source! - 2011] / 100
      story *= 1 + rows[i][key]! / 100
      return { story, replay }
    })
  }
  const charts = [
    {
      title: 'Population',
      unit: 'UN medium path',
      data: rows[0].pop ? rows.map((r) => ({ story: r.pop!, replay: r.pop! })) : undefined,
      key: 'population',
    },
    { title: 'Real GDP per person', unit: 'Index · 2026 = 100', data: indexed({ key: 'income' }), key: 'income' },
    { title: 'Food supply per person', unit: 'Index · 2026 = 100', data: indexed({ key: 'diet' }), key: 'diet' },
  ]
  return (
    <section className="paths-compare">
      <h3>{place.name} · 2026 to 2050</h3>
      <p className="note">
        Annual rates compounded from the same starting point · Green includes story changes · Dotted line uses the same historical draws
        alone
      </p>
      <div className="path-cards">
        {charts.map(({ title, unit, data, key }) => {
          if (!data)
            return (
              <div key={key}>
                <b>{title}</b>
                <p className="note">Full history unavailable</p>
              </div>
            )
          const all = data.flatMap((t) => [t.replay, t.story])
          const max = Math.max(...all),
            min = Math.min(...all)
          const y = (n: number) => 88 - (75 * (n - min)) / (max - min || 1)
          const fmt = (n: number) => (key === 'population' ? short(n) : num(n))
          const at = data[year - 2026]
          const poly = (k: 'story' | 'replay') => data.map((v, i) => [i * 12 + 6, y(v[k])].join(',')).join(' ')
          const changed = data.some((t) => t.story !== t.replay)
          return (
            <div key={key}>
              <b>{title}</b>
              <small>{unit}</small>
              <div className="path-result">
                {fmt(data[0].story)} → {fmt(data[24].story)}
              </div>
              <svg viewBox="0 0 300 102" role="img" aria-label={title + ' from 2026 to 2050. Each series has its own vertical scale.'}>
                <path d={'M6 ' + y(data[0].story) + ' h288'} stroke="#d7dddb" strokeWidth="1" />
                {changed && <polyline fill="none" stroke="#ad4926" strokeWidth="1.8" strokeDasharray="4 4" points={poly('replay')} />}
                <polyline fill="none" stroke="#0a776a" strokeWidth="2.4" points={poly('story')} />
                <circle cx={(year - 2026) * 12 + 6} cy={y(at.story)} r={4.5} fill="#0a776a" />
              </svg>
              <small>
                {year} · {fmt(at.story)} {changed && ' · Replay alone in 2050 ' + fmt(data[24].replay)}
              </small>
            </div>
          )
        })}
      </div>
      <p className="note">
        Different scales. Each index multiplies last year’s value by 1 plus the annual change. Trade changes stop at the buyer’s border.
        These paths ignore adaptation, supply limits and feedback.
      </p>
      <details>
        <summary>Annual draws and interventions · Download the path</summary>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Film year</th>
                <th>Source year</th>
                <th>GDP change</th>
                <th>Food change</th>
                <th>Population</th>
                <th>Story change here</th>
              </tr>
            </thead>
            <tbody>
              {frames.slice(1).map((f, i) => {
                const r = rows[i + 1],
                  e = scenes[i]
                return (
                  <tr key={f.year}>
                    <td>
                      <button className="link" onClick={() => choose(f.year)}>
                        {f.year} ↗
                      </button>
                    </td>
                    <td>{f.source}</td>
                    <td>{r.income !== undefined ? pct(r.income) : '—'}</td>
                    <td>{r.diet !== undefined ? pct(r.diet) : '—'}</td>
                    <td>{r.pop?.toLocaleString('en-US') ?? '—'}</td>
                    <td>{place.iso === e.iso ? e.headline : r.flow !== undefined ? 'Imports · HS ' + e.measure : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <a
          className="link"
          download={place.iso + '-fiction-2050.csv'}
          href={
            'data:text/csv;charset=utf-8,' +
            encodeURIComponent(
              [
                'iso,fiction_year,source_year,gdp_per_person_change_pct,food_per_person_change_pct,un_population_interpolated,story_location,assumption,assumed_change_pct,import_change_2024_usd',
                ...frames.slice(1).map((f, i) => {
                  const r = rows[i + 1],
                    s = scenes[i]
                  return [place.iso, f.year, f.source, r.income, r.diet, r.pop, s.iso, s.measure, s.change, r.flow].join(',')
                }),
              ].join('\n'),
            )
          }
        >
          Download annual path ↓
        </a>
      </details>
    </section>
  )
}

export function Threads({ scenes, year, select }: { scenes: Scene[]; year: number; select: (year: number) => void }) {
  const names = [...new Set(scenes.map((s) => s.thread))]
  return (
    <div className="thread-list">
      {names.map((name) => (
        <div key={name}>
          <h3>{name}</h3>
          <div>
            {scenes
              .filter((s) => s.thread === name)
              .map((s) => (
                <button key={s.year} onClick={() => select(s.year)} aria-current={s.year === year ? 'date' : undefined}>
                  <i style={{ background: motifs[s.motif][1] }} />
                  {s.year}
                  <small>{s.headline}</small>
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  )
}
