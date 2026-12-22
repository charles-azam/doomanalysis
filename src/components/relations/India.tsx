import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { Loading } from './Common.tsx'
import { count, decimal, update, useFile } from './hooks.ts'
import { commission } from '../../data/atlas/relations/india.ts'
import {
  defaultSeat,
  indiaSelection,
  localSeats,
  partyList,
  partyName,
  stateName,
  stateReturns,
  type India,
  type Seat,
} from '../../model/relations/india.ts'
import './india.css'

const pct = (n?: number) => (n == null ? '—' : decimal(n, 2) + '%')
const qty = (n?: number) => (n == null ? '—' : count(n))

function ByState({
  data,
  party,
  state,
  pick,
  selectParty,
}: {
  data: India
  party: string
  state: string
  pick: (name: string) => void
  selectParty: (party: string) => void
}) {
  const rank = useRanking('wins')
  const rows = stateReturns({ data, party })
  const sorted = rank.sort(rows, {
    name: (r) => r.name,
    votes: (r) => r.votes,
    vote: (r) => r.voteShare,
    wins: (r) => (r.entered ? r.wins : undefined),
    share: (r) => r.seatShare,
    seats: (r) => r.seats,
    turnout: (r) => r.turnout,
  })
  const won = rows.reduce((n, r) => n + r.wins, 0)
  const entered = rows.reduce((n, r) => n + r.entered, 0)
  return (
    <>
      <div className="rl-heading">
        <h3>Lok Sabha · 2024 results by state</h3>
        <div className="rl-options">
          <select
            value={party}
            aria-label="Party in Indian parliamentary election"
            onChange={(e) => selectParty(e.target.value)}
          >
            {partyList.map((key) => (
              <option key={key} value={key}>
                {key} · {partyName(key)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="rl-smallsub">
        <a href={commission.detailed}>
          <b>{party}</b> won {won} {won === 1 ? 'seat' : 'seats'} · stood in {entered}{' '}
          {entered === 1 ? 'constituency' : 'constituencies'}
        </a>
        {' · '}
        <span className="political-vote">Vote share</span> uses all valid candidate votes in each state.{' '}
        <span className="political-seat">Seat share</span> includes <a href={commission.surat}>unopposed Surat</a>. A
        dash means no candidate.
      </p>
      <div className="scroll rl-scroller india-states">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'State or territory', true)}</th>
              <th className="rl-num india-wide">{rank.heading('votes', 'Votes')}</th>
              <th className="rl-num">{rank.heading('vote', 'Vote %')}</th>
              <th className="political-band india-wide">
                <span>0</span>
                <span>50</span>
                <span>100%</span>
              </th>
              <th className="rl-num">{rank.heading('wins', 'Won')}</th>
              <th className="rl-num">{rank.heading('share', 'Seat %')}</th>
              <th className="rl-num india-wide">{rank.heading('seats', 'Seats')}</th>
              <th className="rl-num india-wide">{rank.heading('turnout', 'Turnout')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.state} className={state === r.state ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="rl-link"
                    aria-pressed={state === r.state}
                    onClick={() => pick(r.state)}
                  >
                    {r.name}
                  </button>
                </th>
                <td className="rl-num india-wide">
                  <a href={r.source}>{qty(r.votes)}</a>
                </td>
                <td className="rl-num">
                  <a href={r.source} title={qty(r.votes) + ' ÷ ' + count(r.base)}>
                    {pct(r.voteShare)}
                    {r.votes != null && <small className="india-narrow">{count(r.votes)}</small>}
                  </a>
                </td>
                <td className="political-band india-wide">
                  {r.voteShare != null && (
                    <span className="political-bars" aria-hidden="true">
                      <i style={{ width: r.voteShare + '%' }} />
                      <b style={{ width: r.seatShare + '%' }} />
                    </span>
                  )}
                </td>
                <td className="rl-num">
                  <a href={r.source}>
                    {r.entered ? (
                      <>
                        <b>{r.wins}</b>
                        <span className="india-narrow">/{r.seats}</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </a>
                </td>
                <td className="rl-num">
                  <a href={r.source} title={r.wins + ' ÷ ' + r.seats}>
                    {pct(r.seatShare)}
                  </a>
                </td>
                <td className="rl-num india-wide">
                  <a href={r.source}>{r.seats}</a>
                </td>
                <td className="rl-num india-wide">
                  <a href={r.source} title={count(r.ballots) + ' ÷ ' + count(r.electors)}>
                    {pct(r.turnout)}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function BySeat({
  data,
  state,
  seat,
  pick,
  selectSeat,
}: {
  data: India
  state: string
  seat: Seat
  pick: (state: string) => void
  selectSeat: (n: number) => void
}) {
  const rank = useRanking('nearest')
  const rows = localSeats({ data, state }).sort((a, b) => (a.margin ?? Infinity) - (b.margin ?? Infinity))
  const list = Object.keys(data).sort((a, b) => a.localeCompare(b))
  const sorted = rank.sort(rows, {
    margin: (s) => s.margin,
    name: (s) => s.name,
    winner: (s) => s.winner,
    second: (s) => s.second,
  })
  return (
    <div>
      <div className="rl-heading">
        <h3>Constituencies</h3>
        <div className="rl-options">
          <select value={state} aria-label="State or union territory" onChange={(e) => pick(e.target.value)}>
            {list.map((key) => (
              <option value={key} key={key}>
                {stateName(key)} · {data[key].length + Number(key === 'Gujarat')}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="scroll rl-scroller india-districts">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Constituency', true)}</th>
              <th>{rank.heading('winner', 'Winner', true)}</th>
              <th>{rank.heading('second', 'Second', true)}</th>
              <th className="rl-num">{rank.heading('margin', 'Lead')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.number} className={r.number === seat.number ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="rl-link"
                    aria-pressed={r.number === seat.number}
                    onClick={() => selectSeat(r.number)}
                  >
                    {r.name}
                  </button>
                </th>
                <td>
                  <a href={r.source} title={partyName(r.winner)}>
                    {r.winner}
                  </a>
                </td>
                <td>
                  {r.second ? (
                    <a href={r.source} title={partyName(r.second)}>
                      {r.second}
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="rl-num">
                  <a href={r.source}>{r.margin == null ? 'Unopposed' : count(r.margin)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Candidates({ seat }: { seat: Seat }) {
  const rank = useRanking('votes')
  const { poll, name, source } = seat
  if (!poll)
    return (
      <div>
        <h3>
          <a href={source}>Surat · BJP</a>
        </h3>
        <p className="rl-smallsub">
          The only candidate won unopposed. The commission counts this seat separately from Gujarat’s contested
          constituencies.
        </p>
      </div>
    )
  const [number, , page, registered, ballots, valid, none, candidates] = poll
  const rows = candidates.map(([code, votes], i) => ({
    code,
    votes,
    i,
    party: code === 'IND' ? 'Independent' : partyName(code),
  }))
  const sorted = rank.sort(rows, {
    index: (r) => r.i,
    party: (r) => r.party,
    votes: (r) => r.votes,
    share: (r) => r.votes / valid,
  })
  return (
    <div>
      <h3>
        <a href={source}>
          {number} · {name}
        </a>
      </h3>
      <p className="rl-smallsub">
        <a href={source}>
          {count(ballots)} of {count(registered)} voted
        </a>{' '}
        · {pct((100 * ballots) / registered)}
        {' · '}
        <a href={source}>{count(valid)} candidate votes</a>
        {' · '}
        <a href={source}>{count(none)} chose none</a>
      </p>
      <div className="scroll rl-scroller india-candidates">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('index', 'No.', true)}</th>
              <th>{rank.heading('party', 'Party', true)}</th>
              <th className="rl-num">{rank.heading('votes', 'Votes')}</th>
              <th className="rl-num">{rank.heading('share', 'Vote %')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.i} className={r.i === 0 ? 'selected' : ''}>
                <td>{r.i + 1}</td>
                <th scope="row">
                  <a href={source} title={r.code}>
                    {r.party}
                  </a>
                  {r.party !== r.code && <small>{r.code}</small>}
                </th>
                <td className="rl-num">
                  <a href={source}>{count(r.votes)}</a>
                </td>
                <td className="rl-num">
                  <a href={source}>{pct((100 * r.votes) / valid)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rl-smallsub">
        <a href={source}>Commission · p. {page}</a> · One row per candidate. Party codes follow the count.
      </p>
    </div>
  )
}

function Study({ data }: { data: India }) {
  const [{ state, number, party }, set] = useState(() =>
    indiaSelection({ data, query: new URLSearchParams(typeof window === 'undefined' ? '' : location.search) }),
  )
  const seat = localSeats({ data, state }).find((r) => r.number === number)!
  function pick(state: string, number = defaultSeat({ data, state }).number) {
    set((s) => ({ ...s, state, number }))
    update({ indiaState: state, indiaSeat: number })
  }
  function selectParty(party: string) {
    set((s) => ({ ...s, party }))
    update({ indiaParty: party })
  }
  return (
    <>
      <ByState {...{ data, state, party, pick, selectParty }} />
      <p className="rl-smallsub">
        <button className="rl-link" type="button" onClick={() => pick('Maharashtra', 27)}>
          Mumbai North West · 48 votes
        </button>
        {' · '}
        <button className="rl-link" type="button" onClick={() => pick('Kerala', 14)}>
          Kottayam · two Kerala Congress candidates
        </button>
        {' · '}
        <button className="rl-link" type="button" onClick={() => pick('Gujarat', 24)}>
          Surat · no poll
        </button>
      </p>
      <div className="rl-pair india-local">
        <BySeat key={state} {...{ data, state, seat, pick }} selectSeat={(number) => pick(state, number)} />
        <Candidates key={state + number} seat={seat} />
      </div>
    </>
  )
}
export default function IndiaResults() {
  const request = useFile<India>('/atlas/relations/india.json')
  return (
    <section id="india" className="india-results">
      {request.data ? <Study data={request.data} /> : <Loading request={request} what="Indian constituency counts" />}
      <details className="rl-disclosure">
        <summary>Election Commission figures and party labels</summary>
        <dl>
          <dt>Votes</dt>
          <dd>
            <a href={commission.detailed}>Report 33</a> · 8,359 candidates in 542 constituencies. Votes for individual
            candidates sum to <a href={commission.national}>{count(commission.valid)}</a>. The commission counts{' '}
            <a href={commission.abstain}>{count(commission.none)} “None of the above” votes</a> separately. Turnout
            includes those choices and rejected ballots.
          </dd>
          <dt>Seats</dt>
          <dd>
            <a href={commission.national}>BJP won 239 contests</a> and <a href={commission.surat}>one seat unopposed</a>
            . The national table covers every represented party and pools independents. State figures count each
            constituency with an independent candidate once.
          </dd>
          <dt>Party names</dt>
          <dd>
            <a href={commission.counts}>Commission party names</a> distinguish the two Shiv Sena parties. In{' '}
            <a href={commission.detailed + '#page=175'}>Kottayam</a>,{' '}
            <a href={commission.kerala}>Kerala’s election office</a> records Kerala Congress beating Kerala Congress
            (M). <a href="https://data.ipu.org/parliament/IN/IN-LC01/election/IN-LC01-E20240419/">IPU</a> assigns that
            seat to the latter.
          </dd>
          <dt>Sources</dt>
          <dd>
            Calculated from{' '}
            <a href={commission.report}>Election Commission of India, General Election to Lok Sabha 2024</a>. The
            reports compile returns for research. Returning officers’ statutory forms are final.{' '}
            <a href={commission.licence}>Government Open Data License – India</a>.
          </dd>
        </dl>
      </details>
    </section>
  )
}
