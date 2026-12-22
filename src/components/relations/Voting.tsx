import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { boundaries } from '../../data/atlas/relations/chronology.ts'
import { mapScale } from '../../model/map-scale.ts'
import {
  calendar,
  decisions,
  sources,
  tally,
  voteNames,
  voteTypes,
  type Votes,
  type Resolution,
  type Tally,
} from '../../model/relations/pairs.ts'
import { Loading, RankedMap, YearPicker } from './Common.tsx'
import { decimal, param, stringChoice, strip, update, useFile } from './hooks.ts'

type Filter = keyof typeof voteTypes
const filters = Object.keys(voteTypes) as Filter[]
const relevance = { opposed: 4, abstention: 3, nonvote: 2, same: 1 }

function ResolutionList({
  votes,
  id,
  partner,
  year,
  value,
}: {
  votes: Votes
  id: string
  partner: string
  year: number
  value: Tally
}) {
  const rank = useRanking('difference')
  const [filter, select] = useState<Filter>(() =>
    stringChoice<Filter>({ key: 'ballots', allowed: filters, initial: 'all' }),
  )
  const [query, search] = useState(() => param('vote').slice(0, 120))
  const lookup = useFile<Resolution[]>('/atlas/relations/resolutions/' + year + '.json')
  if (!lookup.data) return <Loading what="resolution titles" request={lookup} />
  const list = decisions({
    metadata: lookup.data,
    rolls: votes.years[year],
    from: votes.members.indexOf(id),
    to: votes.members.indexOf(partner),
  })
  if (list.length !== value.records)
    return (
      <p className="sub">
        Resolution details are unavailable. <a href={sources.un}>Open the source</a>
      </p>
    )
  const match = strip(query)
  const found = list.filter(
    (r) => (filter === 'all' || filter === r.category) && strip(r.title + ' ' + r.symbol).includes(match),
  )
  const rows = rank.sort(found, {
    date: (r) => r.date,
    issue: (r) => r.title,
    from: (r) => r.a,
    to: (r) => r.b,
    difference: (r) => relevance[r.category],
  })
  const counts = { all: value.records, ...value }
  return (
    <>
      <div className="rl-heading">
        <h3>Resolutions · {year}</h3>
        <div className="rl-options">
          <select
            aria-label="Filter by vote"
            value={filter}
            onChange={(e) => {
              select(e.target.value as Filter)
              update({ ballots: e.target.value === 'all' ? null : e.target.value })
            }}
          >
            {filters.map((key) => (
              <option key={key} value={key}>
                {voteTypes[key]} ({counts[key]})
              </option>
            ))}
          </select>
          <input
            aria-label="Search resolutions"
            placeholder="Subject or resolution number"
            type="search"
            maxLength={120}
            value={query}
            onChange={(e) => {
              search(e.target.value)
              update({ vote: e.target.value })
            }}
          />
        </div>
      </div>
      <div className="scroll rl-scroller" key={query + filter + rank.key + year}>
        <table className="rl-table pair-ballots">
          <thead>
            <tr>
              <th>{rank.heading('date', 'Date')}</th>
              <th>{rank.heading('issue', 'Resolution', true)}</th>
              <th className="rl-num">{rank.heading('from', id, true)}</th>
              <th className="rl-num">{rank.heading('to', partner, true)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={row.category === 'opposed' ? 'pair-disagree' : ''}>
                <td>
                  <a href={sources.unRecord + row.id} target="_blank" rel="noreferrer">
                    {row.date.slice(5)}
                  </a>
                  <small>{row.symbol.replace('A/RES/', '')}</small>
                </td>
                <td>
                  <a href={sources.unRecord + row.id} target="_blank" rel="noreferrer">
                    {row.title}
                  </a>
                  {row.note === 1 && <small>UN voting note attached</small>}
                </td>
                <td className="rl-num">{voteNames[row.a]}</td>
                <td className="rl-num">{voteNames[row.b]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="rl-smallsub">No decisions match this filter.</p>}
      </div>
      <p className="rl-smallsub">
        Dates use month–day. <a href={sources.un}>UN Dag Hammarskjöld Library · v6</a> · Recorded votes on adopted
        resolutions. Non-voting gives no reason for the missing vote.
      </p>
    </>
  )
}

export default function Voting({
  votes,
  year,
  setYear,
  countries,
  id,
  partner,
  choosePartner,
}: {
  votes: Votes
  year: number
  setYear: (next: number) => void
  countries: DeskProps['countries']
  id: string
  partner: string
  choosePartner: (next: string) => void
}) {
  const from = votes.members.indexOf(id)
  const totals = Object.fromEntries(
    countries.map((p) => [p.id, tally({ rolls: votes.years[year], from, to: votes.members.indexOf(p.id) })]),
  )
  const sample = Object.fromEntries(countries.map((p) => [p.id, totals[p.id].comparable]))
  const marks = countries.map((p) => {
    const t = totals[p.id]
    const detail =
      p.id === id
        ? 'Selected member'
        : t.comparable
          ? t.same + ' of ' + t.comparable + (t.comparable === 1 ? ' decision' : ' decisions')
          : 'No shared yes/no vote'
    return {
      ...p,
      value: t.agreement ?? undefined,
      label: t.agreement == null ? '—' : decimal(t.agreement) + '%',
      detail,
    }
  })
  const value = totals[partner]
  const home = countries.find((p) => p.id === id)?.name,
    peer = countries.find((p) => p.id === partner)?.name
  const any = marks.some((m) => m.value != null)
  const selected = (
    <div className="pair-compare" aria-live="polite">
      <b>
        {home} · {peer} · {year}
      </b>
      {value.records ? (
        <>
          <p>
            <a href="#resolution-register">{value.same} same</a> +{' '}
            <a href="#resolution-register">{value.opposed} opposite</a> = {value.comparable} common yes/no{' '}
            {value.comparable === 1 ? 'vote' : 'votes'}
          </p>
          <p>
            {value.abstention} with an abstention · {value.nonvote} with a non-vote
          </p>
        </>
      ) : (
        <p>No shared member record in this year.</p>
      )}
      {boundaries({ id, partner, year })
        .filter((n) => n.voting)
        .map((note) => (
          <p key={note.text} className="rl-smallsub">
            {note.text} <a href={note.source}>Record ↗</a>
          </p>
        ))}
    </div>
  )
  return (
    <section id="votes">
      <div className="chapter">
        <h2>UN voting with {home}</h2>
        <YearPicker year={year} years={calendar} pick={setYear} label="UN voting year" />
      </div>
      <p className="sub">
        Share of identical votes when both voted yes or no · <a href={sources.un}>General Assembly</a>
        {year === 2026 && ' · Through 17 September'}
      </p>
      {any ? (
        <RankedMap
          marks={marks}
          id={partner}
          origin={marks.find((p) => p.id === id)}
          choose={choosePartner}
          title={'Agreement with ' + home + ' · ' + year}
          scale={mapScale({ values: [100], unit: '% agreement' })}
          valueTitle="Same"
          secondary={{ name: 'Votes', values: sample }}
          caption={selected}
        />
      ) : (
        <p className="rl-smallsub">
          {votes.years[year]
            ? 'The selected place has no comparable yes/no record under its current code this year.'
            : 'No recorded vote in this release for the selected year.'}
        </p>
      )}
      <div id="resolution-register">
        {value.records > 0 && <ResolutionList votes={votes} id={id} partner={partner} year={year} value={value} />}
      </div>
    </section>
  )
}
