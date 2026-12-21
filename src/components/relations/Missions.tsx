import { useState, type KeyboardEvent } from 'react'
import { AtlasMap } from '../AtlasMap.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { calendar } from '../../model/relations/pairs.ts'
import {
  diplomaticPosts,
  missionHistory,
  missionSource,
  networkCategory,
  networkKey,
  networkScale,
  periodLabel,
  postColor,
  rankDetail,
  rankTitle,
  type Missions as Directory,
  type Post,
} from '../../model/relations/missions.ts'
import { YearPicker } from './Common.tsx'
import { strip } from './hooks.ts'
import './missions.css'

function PostLabel({ post, full = false }: { post?: Post; full?: boolean }) {
  if (!post) return <>—</>
  return (
    <span className="post-name" title={rankDetail(post)}>
      <i style={{ backgroundColor: postColor(post) }} aria-hidden="true" />
      {rankTitle(post)}
      {full && post[3] === 2 && <small>Multiple accreditation</small>}
    </span>
  )
}
function PostHistory({
  missions,
  id,
  partner,
  year,
  pick,
}: {
  missions: Directory
  id: string
  partner: string
  year: number
  pick: (n: number) => void
}) {
  const rank = useRanking('date')
  const periods = missionHistory({ missions, partner })
  const sorted = rank.sort(periods, {
    date: (r) => r.last,
    sent: (r) => r.sent && rankTitle(r.sent),
    received: (r) => r.received && rankTitle(r.received),
  })
  if (!periods.length) return <p className="rl-smallsub">No entry for this pair in the 1960–2025 directory.</p>
  return (
    <div className="scroll rl-scroller post-history">
      <table className="rl-table">
        <thead>
          <tr>
            <th>{rank.heading('date', 'Annual entries')}</th>
            <th>{rank.heading('sent', id + ' → ' + partner, true)}</th>
            <th>{rank.heading('received', partner + ' → ' + id, true)}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => (
            <tr key={p.last} className={p.first <= year && p.last >= year ? 'post-current' : ''}>
              <td>
                <button type="button" className="rl-link" title={'Select ' + p.last} onClick={() => pick(p.last)}>
                  {periodLabel(p)}
                </button>
              </td>
              <td>
                <a href={missionSource.series}>
                  <PostLabel post={p.sent} full />
                </a>
              </td>
              <td>
                <a href={missionSource.series}>
                  <PostLabel post={p.received} full />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Missions({
  missions,
  year,
  setYear,
  countries,
  id,
  partner,
  choosePartner,
}: {
  missions: Directory
  year: number
  setYear: (next: number) => void
  countries: DeskProps['countries']
  id: string
  partner: string
  choosePartner: (next: string) => void
}) {
  const [query, search] = useState('')
  const [preview, setPreview] = useState<string>()
  const [opened, open] = useState(false)
  const rank = useRanking('interruptions')
  const marks = countries.map((place) => {
    const posts = diplomaticPosts({ missions, partner: place.id, year })
    const value = networkCategory(posts)
    return {
      ...place,
      ...posts,
      value,
      label: value == null ? '—' : networkKey[value].name,
      detail:
        place.id === id
          ? 'Selected place'
          : value == null
            ? 'No directory entry'
            : id +
              ' → ' +
              place.id +
              ' · ' +
              rankTitle(posts.sent) +
              '   /   ' +
              place.id +
              ' → ' +
              id +
              ' · ' +
              rankTitle(posts.received),
    }
  })
  const active = marks.filter((m) => m.value != null).sort((a, b) => a.name.localeCompare(b.name))
  const counts = networkKey.map((_, i) => active.filter((m) => m.value === i).length)
  const term = strip(query)
  const ordered = rank.sort(
    active.filter((p) => strip(p.name + ' ' + p.id).includes(term)),
    {
      interruptions: (p) => Number(p.value === 3),
      place: (p) => p.name,
      sent: (p) => p.sent && rankTitle(p.sent),
      received: (p) => p.received && rankTitle(p.received),
    },
  )
  function navigate(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const next = ({ ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: ordered.length - 1 } as Record<string, number>)[
      e.key
    ]
    if (next === undefined) return
    e.preventDefault()
    e.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
  }
  const origin = marks.find((p) => p.id === id)!
  const other = marks.find((p) => p.id === partner)!
  const covered = year >= 1960 && year <= 2025
  return (
    <section id="missions" className="post-book">
      <div className="chapter">
        <h2>Diplomatic representation</h2>
        <YearPicker year={year} years={calendar} pick={setYear} label="Diplomatic directory year" />
      </div>
      <p className="sub">
        Missions sent and received by {origin.name} · Annual listings in{' '}
        <a href={missionSource.series}>Diplometrics, 1960–2025</a>
      </p>
      {active.length > 0 ? (
        <div className="duo rl-map">
          <div>
            <AtlasMap
              marks={marks}
              chosen={partner}
              onPick={choosePartner}
              title={origin.name + ' · Diplomatic representation · ' + year}
              scale={networkScale}
              interactive
              preview={preview}
            />
            <div className="post-legend">
              {networkKey.map((kind, i) => (
                <a key={kind.name} href={missionSource.series}>
                  <i style={{ backgroundColor: kind.color }} />
                  {kind.name} <b>{counts[i]}</b>
                </a>
              ))}
            </div>
            <p className="rl-smallsub">
              “Only” means the other direction has no entry. An interruption can be a recall, expulsion, severance or
              withdrawal.
            </p>
            <div className="pair-compare" aria-live="polite">
              <b>
                {origin.name} · {other.name} · {year}
              </b>
              <p>
                {id} → {partner} &ensp;<a href={missionSource.series}>{rankDetail(other.sent)}</a>
              </p>
              <p>
                {partner} → {id} &ensp;<a href={missionSource.series}>{rankDetail(other.received)}</a>
              </p>
            </div>
          </div>
          <div className="rl-rank">
            <button type="button" className="rl-expand" aria-expanded={opened} onClick={() => open(!opened)}>
              {opened ? '▾' : '▸'} Directory · {active.length} places
            </button>
            <div className={opened ? '' : 'rl-collapse'}>
              <input
                type="search"
                aria-label="Search diplomatic partners"
                placeholder="Find a diplomatic partner"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <div className="post-line rl-head">
                {rank.heading('place', 'Place', true)}
                {rank.heading('sent', id + ' sends', true)}
                {rank.heading('received', id + ' hosts', true)}
              </div>
              <div className="scroll rl-rankbody" key={term + rank.key + year + id}>
                {ordered.map((p, i) => (
                  <button
                    type="button"
                    key={p.id}
                    className={'post-line' + (partner === p.id ? ' selected' : '')}
                    aria-pressed={partner === p.id}
                    tabIndex={i === 0 ? 0 : -1}
                    title={p.detail}
                    onKeyDown={(e) => navigate(e, i)}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') setPreview(p.id)
                    }}
                    onPointerLeave={() => setPreview(undefined)}
                    onFocus={() => setPreview(p.id)}
                    onBlur={() => setPreview(undefined)}
                    onClick={() => choosePartner(p.id)}
                  >
                    <span>{p.name}</span>
                    <span>
                      <PostLabel post={p.sent} />
                    </span>
                    <span>
                      <PostLabel post={p.received} />
                    </span>
                  </button>
                ))}
                {!ordered.length && <p className="rl-smallsub">No matching entry.</p>}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p className="rl-smallsub">
          {covered ? (
            'No directory entry for this place in ' + year + '.'
          ) : (
            <>
              The directory covers 1960–2025.{' '}
              <button className="rl-link" type="button" onClick={() => setYear(2025)}>
                View 2025
              </button>
            </>
          )}
        </p>
      )}
      <h3>
        {origin.name} and {other.name} · 1960–2025
      </h3>
      <PostHistory missions={missions} id={id} partner={partner} year={year} pick={setYear} />
      <p className="rl-smallsub">
        <a href={missionSource.manual + '#page=7'}>Post rank</a> can include a vacancy. A chargé can be interim. Gaps
        can reflect omissions in the yearbooks.
        {(id === 'DEU' || partner === 'DEU') && ' Germany before reunification refers to the Federal Republic.'}
        {(id === 'PSE' || partner === 'PSE') && ' Diplometrics omits Palestine.'}
        {(id === 'VAT' || partner === 'VAT') && ' The Vatican entry represents the Holy See.'}
      </p>
    </section>
  )
}
