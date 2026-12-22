import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { boundaries } from '../../data/atlas/relations/chronology.ts'
import { mapScale } from '../../model/map-scale.ts'
import {
  calendar,
  decisions,
  sharedRolls,
  type DecisionRow,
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

const alignments = ['all', 'both', 'partner', 'other', 'neither'] as const
type JointFilter = (typeof alignments)[number]
function agreement(same: number, total: number) {
  return total ? (
    <a href={sources.un} title="Same votes / comparable votes">
      {same} / {total} <small>{decimal((100 * same) / total)}%</small>
    </a>
  ) : (
    '—'
  )
}

function ResolutionList({
  countries,
  rollPeer,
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
  countries: DeskProps['countries']
  rollPeer: string
  value: Tally
}) {
  const rank = useRanking('difference')
  const [filter, select] = useState<Filter>(() =>
    stringChoice<Filter>({ key: 'ballots', allowed: filters, initial: 'all' }),
  )
  const [alignment, setAlignment] = useState<JointFilter>(() =>
    stringChoice<JointFilter>({ key: 'matchVotes', allowed: alignments, initial: 'all' }),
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
  const options = countries.filter((p) => p.id !== id && p.id !== partner && votes.members.includes(p.id))
  const peer = options.find((p) => p.id === rollPeer)
  const home = countries.find((p) => p.id === id)?.name ?? id
  const other = countries.find((p) => p.id === partner)?.name ?? partner
  const third = peer ? votes.members.indexOf(peer.id) : -1
  const rolls = votes.years[year]
  const joint = peer ? sharedRolls({ list, rolls, third }) : undefined
  const comparison = tally({ rolls, from: votes.members.indexOf(id), to: third })
  const match = strip(query)
  const labels = {
    all: 'All shared',
    both: 'Both match',
    partner: partner + ' only',
    other: peer?.id + ' only',
    neither: 'Neither',
  }
  const visible: DecisionRow[] = joint?.aligned ?? list
  const found = visible.filter(
    (r) =>
      (joint ? alignment === 'all' || r.alignment === alignment : filter === 'all' || filter === r.category) &&
      strip(r.title + ' ' + r.symbol).includes(match),
  )
  const rows = rank.sort(found, {
    date: (r) => r.date,
    issue: (r) => r.title,
    from: (r) => r.a,
    to: (r) => r.b,
    peer: (r) => r.c,
    difference: (r) =>
      r.alignment ? (r.alignment === 'both' ? 1 : r.alignment === 'neither' ? 3 : 2) : relevance[r.category],
  })
  const counts = { all: value.records, ...value }
  return (
    <>
      <div className="rl-heading">
        <h3>Resolutions · {year}</h3>
        <div className="rl-options pair-ballot-filters">
          <select
            aria-label="Compare on the same votes"
            value={peer?.id ?? ''}
            onChange={(e) => {
              setAlignment('all')
              if (!e.target.value) rank.set({ field: 'difference', ascending: false })
              update({ country: id, partner, year, rollPeer: e.target.value, matchVotes: null })
            }}
          >
            <option value="">Third country</option>
            {options.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {joint ? (
            <select
              aria-label="Filter common votes"
              title={'Votes matching ' + home}
              value={alignment}
              onChange={(e) => {
                setAlignment(e.target.value as JointFilter)
                update({ matchVotes: e.target.value === 'all' ? null : e.target.value })
              }}
            >
              {alignments.map((key) => (
                <option key={key} value={key}>
                  {labels[key]} ({joint.counts[key]})
                </option>
              ))}
            </select>
          ) : (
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
          )}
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
      {peer && joint && (
        <div className="pair-common" aria-live="polite">
          <table className="rl-table" aria-label={'Votes matching ' + home + ' in ' + year}>
            <thead>
              <tr>
                <th>Same as {home}</th>
                <th className="rl-num">Each pair</th>
                <th className="rl-num">Same resolutions</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{other}</th>
                <td className="rl-num">{agreement(value.same, value.comparable)}</td>
                <td className="rl-num">{agreement(joint.withPartner, joint.counts.all)}</td>
              </tr>
              <tr>
                <th scope="row">{peer.name}</th>
                <td className="rl-num">{agreement(comparison.same, comparison.comparable)}</td>
                <td className="rl-num">{agreement(joint.withOther, joint.counts.all)}</td>
              </tr>
            </tbody>
          </table>
          <p className="rl-smallsub">
            {joint.counts.all ? (
              <>
                All three voted yes or no on {joint.counts.all} of {rolls.length} recorded resolutions.
              </>
            ) : (
              <>No shared yes/no votes for these three countries.</>
            )}
            {year === 2026 && ' Through 17 September.'} Filter the list by who matched {home}.
          </p>
          {boundaries({ id, partner: peer.id, year })
            .filter((n) => n.voting && !boundaries({ id, partner, year }).some((b) => b.voting && n.text === b.text))
            .map((note) => (
              <p key={note.text} className="rl-smallsub">
                {note.text} <a href={note.source}>Record ↗</a>
              </p>
            ))}
        </div>
      )}
      <div className="scroll rl-scroller" key={[query, filter, year, alignment, partner, rollPeer].join('|')}>
        <table className={'rl-table pair-ballots' + (peer ? ' pair-triple' : '')}>
          <thead>
            <tr>
              <th>{rank.heading('date', 'Date')}</th>
              <th>{rank.heading('issue', 'Resolution', true)}</th>
              <th className="rl-num">{rank.heading('from', id, true)}</th>
              <th className="rl-num">{rank.heading('to', partner, true)}</th>
              {peer && <th className="rl-num">{rank.heading('peer', peer.id, true)}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className={(joint ? row.alignment !== 'both' : row.category === 'opposed') ? 'pair-disagree' : ''}
              >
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
                {row.c && <td className="rl-num">{voteNames[row.c]}</td>}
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
  rollPeer,
  choosePartner,
}: {
  votes: Votes
  year: number
  setYear: (next: number) => void
  countries: DeskProps['countries']
  id: string
  partner: string
  rollPeer: string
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
          reference={id}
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
        {value.records === 0 ? (
          <p className="rl-smallsub">
            No joint resolution record for {home} and {peer} in {year}. <a href="#votes">Change year ↑</a>
          </p>
        ) : (
          <ResolutionList
            countries={countries}
            rollPeer={rollPeer}
            votes={votes}
            id={id}
            partner={partner}
            year={year}
            value={value}
          />
        )}
      </div>
    </section>
  )
}
