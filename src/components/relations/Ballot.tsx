import { lazy, useState } from 'react'
import { AtlasPart } from '../AtlasPart.tsx'
import { ballotProfile, profileCounts, profileHref, type Members } from '../../model/relations/representation.ts'
import { indianElection } from '../../data/atlas/relations/india.ts'
import { ballotMatches, coalitionHref, type CoalitionBook } from '../../model/relations/coalitions.ts'
import { useRanking } from '../useRanking.tsx'
import {
  asReturn,
  dateLabel,
  electionURL,
  politicalSources as links,
  target,
  voteDate,
  type Election,
} from '../../model/relations/politics.ts'
import { count, decimal, param, update } from './hooks.ts'

const IndiaResults = lazy(() => import('./India.tsx'))
const partyShare = (n: number | undefined) => (n == null ? '—' : decimal(n, 2) + '%')
const turnoutLabel = (n: number | undefined) => (n == null ? '—' : decimal(n, 2) + '%')
const tally = (n: number | undefined) => (n == null ? '—' : count(n))

export function ShareBars({ vote, seat }: { vote?: number; seat?: number }) {
  return (
    <span className="political-bars" aria-hidden="true">
      {vote != null && <i style={{ width: vote + '%' }} />}
      {seat != null && <b style={{ width: seat + '%' }} />}
    </span>
  )
}

function Participation({ row }: { row: Election }) {
  const election = asReturn(row)
  const { url, record, official, turnout, voters, registered, ipuTurnout } = election
  const participation = record?.turnout
  const disputed = participation && ipuTurnout != null && (row.voters !== voters || row.registered !== registered)
  const title =
    registered && voters != null ? count(voters) + ' ÷ ' + count(registered) + ' × 100' : participation?.note
  return (
    <>
      <dl className="political-numbers">
        <div>
          <dt>Registered</dt>
          <dd>
            <a href={target({ measure: 'registered', election })}>{tally(registered)}</a>
          </dd>
        </div>
        <div>
          <dt>Voters</dt>
          <dd>
            <a href={target({ measure: 'voters', election })}>{tally(voters)}</a>
          </dd>
        </div>
        <div>
          <dt>Turnout</dt>
          <dd>
            <a href={official ?? url} title={title}>
              {turnoutLabel(turnout)}
            </a>
          </dd>
        </div>
        <div>
          <dt>Women elected</dt>
          <dd>
            <a href={url}>
              {tally(row.women)}
              {row.members != null && <small> / {count(row.members)}</small>}
            </a>
          </dd>
        </div>
        <div>
          <dt>Seats at stake</dt>
          <dd>
            <a href={url}>{tally(row.atStake)}</a>
          </dd>
        </div>
        <div>
          <dt>First sitting</dt>
          <dd>
            <a href={url}>{row.session ? dateLabel(row.session) : '—'}</a>
          </dd>
        </div>
      </dl>
      {disputed && (
        <details className="political-dispute">
          <summary>
            {turnout != null ? 'Turnout' : 'Ballots cast'} · {participation.source}{' '}
            {turnout != null ? turnoutLabel(turnout) : tally(voters)} / IPU{' '}
            {turnout != null ? turnoutLabel(ipuTurnout) : tally(row.voters)}
          </summary>
          <p>
            <a href={participation.url}>{participation.source}</a> · {tally(voters)}
            {registered != null ? ' of ' + tally(registered) + ' registered' : ' votes'}. <a href={url}>IPU Parline</a>{' '}
            · {tally(row.voters)} of {tally(row.registered)}. {participation.note}
            {participation.secondary && (
              <>
                {' '}
                <a href={participation.secondary.url}>{participation.secondary.label} ↗</a>
              </>
            )}
          </p>
        </details>
      )}
      {!disputed && participation?.note && (
        <p className="rl-smallsub">
          <a href={participation.url}>{participation.source}</a> · {participation.note}
        </p>
      )}
    </>
  )
}

function Breakdown({ row }: { row: Election }) {
  const rank = useRanking('seats')
  const { record, breakdown, total, denominator, atStake, url, seatsURL, outsideVotes } = asReturn(row)
  const votes = record?.votes
  const sorted = rank.sort(breakdown, {
    name: (p) => p.name,
    votes: (p) => p.vote,
    count: (p) => p.raw,
    seats: (p) => p.seats,
    portion: (p) => p.share,
  })
  const caption = row.key.startsWith('LB-LC01-') ? 'Parliamentary bloc' : 'Party or group'
  if (!breakdown.length)
    return (
      <p className="rl-smallsub">
        <a href={url}>IPU Parline</a> gives no seat breakdown for this renewal.
      </p>
    )
  return (
    <>
      <p className="rl-smallsub">
        {votes && (
          <>
            <span className="political-vote">{votes.ballot}</span> ·{' '}
            <a href={votes.url}>{votes.valid ? count(votes.valid) + ' valid votes' : votes.source}</a>
            {outsideVotes != null && outsideVotes > 0 && (
              <>
                {' '}
                ·{' '}
                <a href={votes.url} title={count(votes.valid!) + ' valid votes less the sum of listed vote counts'}>
                  {count(outsideVotes)} outside these rows
                </a>
              </>
            )}{' '}
            &ensp;
          </>
        )}
        <span className="political-seat">Seats</span> ·{' '}
        <a href={seatsURL}>
          {record?.seats?.source ?? (row.key === 'DK-LC01-E20260324' ? 'Interior Ministry' : 'IPU Parline')}
        </a>
        {votes?.note && !record?.note && <> · {votes.note}</>}
        {record?.note && <> · {record.note}</>}
        {!denominator && (
          <>
            {' '}
            · Listed groups account for {count(total)} seats
            {atStake ? ' and IPU lists ' + count(atStake) + ' at stake' : ''}. Shares withheld.
          </>
        )}
      </p>
      <div className="scroll rl-scroller political-results">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', caption, true)}</th>
              {votes?.valid && <th className="rl-num political-vote-total">{rank.heading('count', 'Votes')}</th>}
              {votes && <th className="rl-num">{rank.heading('votes', 'Vote %')}</th>}
              {denominator && (
                <th className="political-band">
                  <span>0</span>
                  <span>50</span>
                  <span>100%</span>
                </th>
              )}
              <th className="rl-num">{rank.heading('seats', 'Seats')}</th>
              {denominator && <th className="rl-num">{rank.heading('portion', 'Seat %')}</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.key}>
                <th scope="row">
                  <a href={seatsURL} title={p.key}>
                    {p.name}
                  </a>
                </th>
                {votes?.valid && (
                  <td className="rl-num political-vote-total">
                    {p.raw == null ? '—' : <a href={votes.url}>{count(p.raw)}</a>}
                  </td>
                )}
                {votes && (
                  <td className="rl-num">
                    {p.vote != null ? (
                      <a
                        href={votes.url}
                        aria-label={
                          votes.valid && p.raw != null ? count(p.raw) + ' votes, ' + partyShare(p.vote) : undefined
                        }
                        title={
                          votes.valid && p.raw != null
                            ? count(p.raw) + ' ÷ ' + count(votes.valid) + ' valid votes'
                            : votes.source
                        }
                      >
                        {partyShare(p.vote)}
                        {votes.valid && p.raw != null && (
                          <small className="political-mobile-total">{count(p.raw)}</small>
                        )}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                )}
                {denominator && (
                  <td className="political-band">
                    <ShareBars vote={p.vote} seat={p.share} />
                  </td>
                )}
                <td className="rl-num">
                  <a href={seatsURL}>
                    <b>{count(p.seats)}</b>
                  </a>
                </td>
                {denominator && (
                  <td className="rl-num">
                    <a href={seatsURL} title={count(p.seats) + ' ÷ ' + count(denominator) + ' seats'}>
                      {partyShare(p.share)}
                    </a>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function Aftermath({ row }: { row: Election }) {
  if (row.inOffice == null && row.governing == null && row.change == null) return null
  const url = electionURL(row.key)
  return (
    <p className="political-government">
      {row.change != null && (
        <>
          <a href={url}>
            <strong>{row.change ? 'Change of government' : 'No change of government'}</strong>
          </a>{' '}
        </>
      )}
      {row.inOffice || row.governing ? (
        <>
          {row.change != null ? ' · ' : ''}
          <a href={url}>
            {row.governing != null
              ? row.governing + ' ' + (row.governing === 1 ? 'party' : 'parties') + ' in government'
              : 'Government after the election'}
          </a>
          {row.inOffice ? ' · ' + row.inOffice : ''}
        </>
      ) : null}
    </p>
  )
}
function Recent({ rows, current, pick }: { rows: Election[]; current: string; pick: (next: string) => void }) {
  const rank = useRanking('date')
  if (rows.length < 2) return null
  const entries = rows.map((r) => ({ ...asReturn(r), r }))
  const sorted = rank.sort(entries, {
    date: (x) => x.r.start,
    turnout: (x) => x.turnout,
    women: (x) => x.values.women,
    first: (x) => x.values.largest,
    government: (x) => x.r.governing,
    change: (x) => (x.r.change == null ? undefined : Number(x.r.change)),
  })
  return (
    <details className="rl-disclosure political-recent">
      <summary>Participation and changes of government · {rows.length} renewals</summary>
      <div className="scroll">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('date', 'Election')}</th>
              <th className="rl-num">{rank.heading('turnout', 'Turnout')}</th>
              <th className="rl-num">{rank.heading('women', 'Women')}</th>
              <th className="rl-num">{rank.heading('first', 'Largest group')}</th>
              <th className="rl-num">{rank.heading('government', 'Governing parties')}</th>
              <th>{rank.heading('change', 'Change')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ r, turnout, values, official, url, seatsURL }) => (
              <tr key={r.key} className={r.key === current ? 'selected' : ''}>
                <th>
                  <button
                    type="button"
                    className="rl-link"
                    aria-pressed={r.key === current}
                    onClick={() => pick(r.key)}
                  >
                    {dateLabel(r.start)}
                  </button>
                </th>
                <td className="rl-num">
                  <a href={official ?? url}>{turnoutLabel(turnout)}</a>
                </td>
                <td className="rl-num">
                  <a href={url}>{partyShare(values.women)}</a>
                </td>
                <td className="rl-num">
                  <a href={seatsURL}>{partyShare(values.largest)}</a>
                </td>
                <td className="rl-num">
                  <a href={url}>{tally(r.governing)}</a>
                </td>
                <td>
                  <a href={url}>{r.change == null ? '—' : r.change ? 'Yes' : 'No'}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Women and largest group show seat shares.{' '}
        <a href={links.ipuDictionary + 'alter_power_after_election/'}>Change</a> records IPU’s assessment after each
        election. A dash includes systems where the question does not apply.
      </p>
    </details>
  )
}
export function Ballot({
  id,
  members,
  coalitions,
  list,
  name,
  current,
}: {
  id: string
  members?: Members
  coalitions?: CoalitionBook
  list: Election[]
  name: string
  current?: Election
}) {
  const [chosen, setChosen] = useState(() => param('ballot'))
  const record = list.find((r) => r.key === chosen) ?? current ?? list[0]
  if (!record)
    return (
      <p className="rl-smallsub" id="ballot">
        No full lower or single chamber renewal with comparable data for {name} in <a href={links.ipu}>IPU Parline</a>.
      </p>
    )
  const profile = members && ballotProfile({ profiles: members.profiles, election: record })
  const match = coalitions?.polls.find((poll) => ballotMatches({ election: record, poll }))
  const age = profile && profileCounts(profile)
  const pick = (key: string) => {
    setChosen(key)
    update({ ballot: key })
  }
  return (
    <section id="ballot">
      <div className="rl-heading">
        <h2>{name} · Parliamentary election</h2>
        {list.length > 1 ? (
          <div className="rl-options">
            <select aria-label="Election result" value={record.key} onChange={(e) => pick(e.target.value)}>
              {list.map((r) => (
                <option key={r.key} value={r.key}>
                  {voteDate(r)}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <a href={electionURL(record.key)}>{voteDate(record)}</a>
        )}
      </div>
      <Participation row={record} />
      {profile && age && (
        <p className="rl-smallsub">
          <a href={profileHref({ id, profile, ballot: record.key })}>
            Age and sex at first sitting · {count(age.young)} of {count(age.members)} aged 45 or under →
          </a>
          {profile.missing ? <> · {count(profile.missing)} ages missing</> : null}
        </p>
      )}
      {record.key === indianElection && (
        <p className="rl-smallsub">
          <a href="#india">36 states and territories · constituency results ↓</a>
        </p>
      )}
      <Breakdown row={record} />
      <Aftermath row={record} />
      {match && match.cabinets.length > 0 && (
        <p className="rl-smallsub">
          <a href={coalitionHref({ id, poll: match.date })}>
            {match.cabinets.length} {match.cabinets.length === 1 ? 'cabinet' : 'cabinets'} after this election ·{' '}
            {match.cabinets.some((r) => r.posts != null) ? 'Ministerial posts and support' : 'Parties and alliances'} ↓
          </a>
        </p>
      )}
      {record.key === indianElection && (
        <AtlasPart title="Indian election results">
          <IndiaResults />
        </AtlasPart>
      )}
      <Recent rows={list} current={record.key} pick={pick} />
    </section>
  )
}
