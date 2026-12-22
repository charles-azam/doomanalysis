import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { sources } from '../../model/relations/pairs.ts'
import {
  allocation,
  bankState,
  banks,
  lenders,
  rightsMap,
  sameOffice,
  joinDate,
  governanceSources as src,
  type Allocation,
  type Bank,
  type Governance,
  type Seat,
} from '../../model/relations/governance.ts'
import { RankedMap, YearPicker, YearChart } from './Common.tsx'
import { count, decimal, param, update } from './hooks.ts'
import './governance.css'

type Props = Pick<DeskProps, 'countries' | 'id'> & {
  book: Governance
  partner: string
  choosePartner: (id: string) => void
}
type Focus = Props & { record: Allocation; bank: Bank }

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const human = (iso: string) => dateFormat.format(new Date(iso))
const percent = (n: number) => (n < 0.005 ? '<0.005%' : decimal(n, n < 0.1 ? 3 : 2) + '%')
const showVotes = (n: number) => count(n) + ' votes'

function Overview({ view, choose }: { view: Focus; choose: (k: Bank) => void }) {
  const { id, partner, book, bank, record } = view
  const rank = useRanking('none')
  const rows = banks.map((key) => {
    const slice = key === bank ? record : book.annual[key][2026]
    return { key, slice, home: allocation({ record: slice, id }), peer: allocation({ record: slice, id: partner }) }
  })
  const sorted = rank.sort(rows, {
    name: (r) => r.key,
    date: (r) => r.slice.date,
    home: (r) => r.home?.share,
    peer: (r) => r.peer?.share,
  })
  const cell = (key: Bank, data: ReturnType<typeof allocation>) => (
    <td className="rl-num">
      {data ? (
        <a href={data.source} title={lenders[key] + ' · ' + showVotes(data.value)}>
          <span>{count(data.value)}</span> <b>{data.share != null ? percent(data.share) : '—'}</b>
        </a>
      ) : (
        '—'
      )}
    </td>
  )
  return (
    <table className="rl-table funds-list">
      <thead>
        <tr>
          <th>{rank.heading('name', 'Institution', true)}</th>
          <th className="funds-date">{rank.heading('date', 'As of')}</th>
          <th className="rl-num">{rank.heading('home', id + ' share')}</th>
          <th className="rl-num">{rank.heading('peer', partner + ' share')}</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(({ key, slice, home, peer }) => (
          <tr key={key} className={bank === key ? 'selected' : ''}>
            <th scope="row">
              <button type="button" className="rl-link" aria-pressed={bank === key} onClick={() => choose(key)}>
                <b>{key}</b> <span>{lenders[key]}</span>
              </button>
              <small>
                <a href={slice.source}>{human(slice.date)}</a>
              </small>
            </th>
            <td className="funds-date">
              <a href={slice.source}>{human(slice.date)}</a>
            </td>
            {cell(key, home)}
            {cell(key, peer)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Within({ view, seat }: { view: Focus; seat: Seat }) {
  const rank = useRanking('votes')
  const { record, id, partner, choosePartner, countries } = view
  const source = record.source.split('#')[0] + '#page=' + seat.page
  const names = Object.fromEntries(countries.map((p) => [p.id, p.name]))
  const sum = seat.members.reduce((n, k) => n + record.votes[k], 0)
  const rows = rank.sort(seat.members, { name: (k) => names[k], votes: (k) => record.votes[k] })
  return (
    <section className="funds-seat">
      <h4>
        <a href={source}>{seat.name === 'Vacant' ? 'Vacant seat' : seat.name}</a> <span>{showVotes(sum)}</span>
      </h4>
      <table className="rl-table">
        <thead>
          <tr>
            <th>{rank.heading('name', 'Member', true)}</th>
            <th className="rl-num">{rank.heading('votes', 'Votes')}</th>
            <th className="rl-num">Of seat</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((key) => {
            const share = (record.votes[key] * 100) / sum
            return (
              <tr key={key} className={key === id || key === partner ? 'selected' : ''}>
                <th scope="row">
                  {key === id || key === partner ? (
                    <b>{names[key]}</b>
                  ) : (
                    <button className="rl-link" type="button" onClick={() => choosePartner(key)}>
                      {names[key]}
                    </button>
                  )}
                </th>
                <td className="rl-num">
                  <a href={source}>{count(record.votes[key])}</a>
                </td>
                <td className="rl-num funds-slice">
                  <a href={source} title={count(record.votes[key]) + ' ÷ ' + count(sum)}>
                    {percent(share)}
                  </a>
                  <i>
                    <span style={{ width: share + '%' }} />
                  </i>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

function Representation({ view }: { view: Focus }) {
  const { id, partner, record } = view
  const shared = sameOffice({ record, id, partner })
  const groups = record.seats
    ?.filter((s) => s.members.includes(id) || s.members.includes(partner))
    .sort((a, b) => Number(b.members.includes(id)) - Number(a.members.includes(id)))
  if (!groups?.length) return null
  return (
    <div className="funds-board">
      <div className="rl-heading">
        <h3>IMF executive directors · {human(record.date)}</h3>
        {shared != null && <span>{shared ? 'One constituency' : 'Separate constituencies'}</span>}
      </div>
      <p className="sub">
        <a href={src.charter}>Article XII §3(i)(ii)</a> · In a formal vote each director casts the whole constituency’s
        votes together.
      </p>
      <div className="rl-pair">
        {groups.map((seat) => (
          <Within key={seat.members[0]} view={view} seat={seat} />
        ))}
      </div>
    </div>
  )
}

function Details({ view }: { view: Focus }) {
  const { bank, book, record, id, partner, countries } = view
  const names = Object.fromEntries(countries.map((c) => [c.id, c.name]))
  const common = bank === 'IMF' || bank === 'AIIB'
  const card = (code: string) => {
    const data = allocation({ record, id: code })
    const joined = joinDate({ book, id: code, record, bank })
    return (
      <div>
        <b>{names[code]}</b>{' '}
        {data ? (
          <a href={data.source}>
            {showVotes(data.value)}
            {data.share != null ? ' · ' + percent(data.share) : ''}
          </a>
        ) : (
          <span>{joined?.prior && bank === 'IMF' ? 'Outside this election' : 'No entry'}</span>
        )}
        {common && joined && (
          <small>
            {joined.prior ? 'Member since' : 'Joined later'} <a href={joined.source}>{human(joined.date)}</a>
          </small>
        )}
      </div>
    )
  }
  return (
    <div className="funds-pair">
      {card(id)}
      {card(partner)}
    </div>
  )
}

function CapitalHistory({ view, absolute, pick }: { view: Focus; absolute: boolean; pick: (y: number) => void }) {
  const { book, id, partner, record, countries } = view
  const series = book.annual.IFC
  const all = Object.values(series)
  const value = (r: Allocation, key: string) => {
    const row = allocation({ record: r, id: key })
    return absolute ? row?.value : row?.share
  }
  const peak = Math.max(0, ...all.flatMap((r) => [value(r, id) ?? 0, value(r, partner) ?? 0]))
  const chart = (key: string) => (
    <YearChart
      name={countries.find((c) => c.id === key)?.name ?? key}
      year={Number(record.date.slice(0, 4))}
      pick={pick}
      href={record.source}
      format={absolute ? count : percent}
      muted={key === partner}
      peak={peak || 1}
      points={all.map((r) => ({ year: Number(r.date.slice(0, 4)), value: value(r, key) }))}
    />
  )
  return (
    <>
      <h3>International Finance Corporation · {absolute ? 'Votes' : 'Share of votes'}</h3>
      <p className="sub">
        <a href={src.history}>Fiscal 2010–25</a> · <a href={series[2026].source}>June 2026</a> · Total votes rose from{' '}
        <a href={src.history}>{count(series[2019].total!)}</a> to <a href={src.history}>{count(series[2020].total!)}</a>{' '}
        in 2020.
      </p>
      <div className="rl-pair">
        {chart(id)}
        {chart(partner)}
      </div>
    </>
  )
}

function Sources({ view }: { view: Focus }) {
  const { book } = view
  return (
    <details className="rl-disclosure">
      <summary>Voting rules, publication dates and coverage</summary>
      <dl>
        <dt>Membership</dt>
        <dd>
          <a href={src.members}>IMF effective dates</a> include readmission and legal succession. The five successors
          listed from 14 December 1992 include Serbia. <a href={src.aiib}>AIIB dates</a> exclude prospective members.
          The <a href={src.worldBankMembers}>World Bank register</a> lists entry dates for each affiliate.
        </dd>
        <dt>IMF</dt>
        <dd>
          Annual Reports · Appendix IV · 30 April · Each member’s count divided by total Fund votes. For{' '}
          <a href={book.annual.IMF[2021].source.split('#')[0] + '#page=39'}>2021</a> the denominator repeats the
          represented total while the table reports 99.23% coverage. Only counts appear. Venezuela missed the 2020
          election. Afghanistan, Myanmar and Venezuela did not participate in 2022 or 2024. The{' '}
          <a href={src.charter}>Articles</a> allow adjustments in some votes. Figures adapted from the International
          Monetary Fund under its <a href={sources.imfTerms}>statistical terms</a>.
        </dd>
        <dt>World Bank Group</dt>
        <dd>
          <a href={src.votes}>Voting rules</a> vary by institution. IBRD and IFC add basic votes to capital shares. IDA
          uses subscriptions and membership votes. MIGA adds parity votes. Shares here use the sum of the{' '}
          <a href={src.api}>Finances One</a> member records. The <a href={book.annual.IDA[2026].source}>IDA rows</a> sum
          to 33,296,189 votes, two below the <a href={src.votes}>published grand total</a>. Vote counts are unchanged.
          Adapted under <a href={src.bankLicense}>CC BY 4.0</a>.
        </dd>
        <dt>AIIB</dt>
        <dd>
          <a href={src.aiibCharter}>Article 28</a> · Basic, share and founding-member votes. The denominator includes
          the Cook Islands, outside this atlas. Data adapted from the{' '}
          <a href={src.aiib}>Asian Infrastructure Investment Bank</a> · <a href={src.aiibTerms}>Terms</a>.
        </dd>
        <dt>Data</dt>
        <dd>
          <a href="/atlas/relations/governance.json">Allocations by date</a> · A blank means no entry in that voting
          table. Individual ballots and voting decisions are outside these records.
        </dd>
      </dl>
    </details>
  )
}
export default function GovernancePanel(props: Props) {
  const { book, countries, id, partner, choosePartner } = props
  const [state, change] = useState(() =>
    bankState({ requested: param('bank'), year: Number(param('bankYear')), unit: param('rights') }),
  )
  const { year, bank, absolute } = state
  const { record, scale, reading } = rightsMap({ book, state })
  const view = { ...props, bank, record }
  const years = Object.keys(book.annual[bank]).map(Number)
  function choose(next: typeof state) {
    change(next)
    update({ bank: next.bank, bankYear: next.year === 2026 ? null : next.year, rights: next.absolute ? 'votes' : null })
  }
  function pick(next: number) {
    choose({ ...state, year: next })
  }
  function select(next: Bank) {
    choose({ ...state, bank: next, year: next === bank ? year : 2026 })
    document.getElementById('vote-rights')?.scrollIntoView({ block: 'start' })
  }
  const marks = countries.map((c) => {
    const { row, value } = reading(c.id)
    return {
      ...c,
      value,
      label: value != null ? (absolute ? count(value) : percent(value)) : '—',
      detail: row
        ? [showVotes(row.value), row.share != null && percent(row.share), row.seat?.name].filter(Boolean).join(' · ')
        : 'No entry in this table',
    }
  })
  const represented = Object.values(record.votes).reduce((a, b) => a + b, 0)
  const date = human(record.date)
  return (
    <section id="institutions" className="funds">
      <div className="chapter">
        <h2>Economic institutions</h2>
        <span>
          {id} and {partner}
        </span>
      </div>
      <p className="sub">Votes and shares of total voting power · Each row carries its own date</p>
      <Overview view={view} choose={select} />
      <div className="rl-heading" id="vote-rights">
        <h3>
          {bank} · {date}
        </h3>
        <div className="rl-options">
          <select aria-label="Voting institution" value={bank} onChange={(e) => select(e.target.value as Bank)}>
            {banks.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <select
            aria-label="Vote unit"
            value={absolute ? 'votes' : 'share'}
            onChange={(e) => choose({ ...state, absolute: e.target.value === 'votes' })}
          >
            <option value="share">Share (%)</option>
            <option value="votes">Votes</option>
          </select>
          {years.length > 1 && <YearPicker label="Allocation year" year={year} years={years} pick={pick} />}
        </div>
      </div>
      <p className="sub">
        {lenders[bank]} ·{' '}
        <a href={record.source}>
          {showVotes(represented)}
          {bank === 'IMF' ? ' represented' + (record.total ? ' out of ' + count(record.total) : '') : ''}
        </a>
        {record.seats && (
          <>
            {' '}
            · <a href={record.source}>{record.seats.length} seats</a>
          </>
        )}
        {!record.total && (
          <>
            {' · '}
            <a href={record.source.split('#')[0] + '#page=39'}>The IMF’s 2021 totals disagree.</a> Shares unavailable.{' '}
            {!absolute && (
              <button type="button" className="rl-link" onClick={() => choose({ ...state, absolute: true })}>
                Show vote counts
              </button>
            )}
          </>
        )}
      </p>
      <RankedMap
        id={partner}
        choose={choosePartner}
        title={bank + ' · ' + date}
        marks={marks}
        scale={scale}
        valueTitle={absolute ? 'Votes' : 'Share'}
        caption={<Details view={view} />}
      />
      {bank === 'IMF' && <Representation view={view} />}
      {bank === 'IFC' && <CapitalHistory view={view} absolute={absolute} pick={pick} />}
      <Sources view={view} />
    </section>
  )
}
