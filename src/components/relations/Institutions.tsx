import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  cabinetRoles,
  dateLabel,
  percent,
  politicalSources as links,
  type Government,
  type HistoryEntry,
  type Office,
  type Party,
} from '../../model/relations/politics.ts'
import { ShareBars } from './Ballot.tsx'
import { count, decimal, param, update } from './hooks.ts'

const range = (dates: { date: string }[]) => {
  const oldest = dates.at(-1)?.date.slice(0, 4)
  const newest = dates[0].date.slice(0, 4)
  return oldest === newest ? newest : oldest + '–' + newest
}
const seatRate = (row: Party) => percent(row.seats, row.total)
const share = (n?: number) => (n == null ? '—' : decimal(n, 2) + '%')

function Parties({ entry, parl }: { entry: HistoryEntry; parl: boolean }) {
  const rank = useRanking('seats')
  const source = parl ? links.parlgov : links.vparty
  const who = parl ? 'ParlGov' : 'V-Party'
  const hasRoles = !parl && entry.rows.some((r) => r.support != null)
  const hasVotes = entry.rows.some((r) => r.vote != null)
  const sorted = rank.sort(entry.rows, {
    name: (r) => r.name,
    vote: (r) => r.vote,
    seats: (r) => r.seats,
    seat: seatRate,
    role: (r) => (r.support == null ? undefined : cabinetRoles[r.support]),
  })
  return (
    <>
      <p className="rl-smallsub">
        <a href={source}>{who}</a> ·{' '}
        {hasVotes && (
          <>
            <span className="political-vote">Vote</span> &ensp;
          </>
        )}
        <span className="political-seat">Seats</span> ·{' '}
        {parl
          ? 'The archive may group a coalition under its leading party.'
          : 'Selected parties. Alliance and member rows can overlap.'}
        {hasRoles && (
          <>
            {' '}
            <a href={links.vpbook + '#page=25'}>Support</a> refers to the first government formed after the election.
          </>
        )}
      </p>
      <div className="scroll rl-scroller political-results">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Party or bloc', true)}</th>
              {hasVotes && <th className="rl-num">{rank.heading('vote', 'Vote %')}</th>}
              <th className="political-band">
                <span>0</span>
                <span>50</span>
                <span>100%</span>
              </th>
              <th className="rl-num">{rank.heading('seats', 'Seats')}</th>
              <th className="rl-num">{rank.heading('seat', 'Seat %')}</th>
              {hasRoles && <th>{rank.heading('role', 'Support', true)}</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const seat = seatRate(r)
              const identifier = who + ' · ' + entry.date + ' · party ' + r.key
              return (
                <tr key={r.key}>
                  <th scope="row">
                    <a href={source} title={identifier}>
                      {r.name}
                    </a>
                    {r.alliance === 1 ? (
                      <small>Member of {r.bloc ?? 'an alliance'}</small>
                    ) : r.alliance === 2 ? (
                      <small>Electoral alliance</small>
                    ) : null}
                  </th>
                  {hasVotes && (
                    <td className="rl-num">
                      <a href={source} title={identifier}>
                        {share(r.vote)}
                      </a>
                    </td>
                  )}
                  <td className="political-band">
                    <ShareBars vote={r.vote} seat={seat} />
                  </td>
                  <td className="rl-num">
                    <a href={source} title={identifier}>
                      {r.seats != null ? count(r.seats) : '—'}
                    </a>
                  </td>
                  <td className="rl-num">
                    <a
                      href={source}
                      title={
                        r.total && r.seats != null ? count(r.seats) + ' ÷ ' + count(r.total) + ' seats' : identifier
                      }
                    >
                      {share(seat)}
                    </a>
                  </td>
                  {hasRoles && (
                    <td>
                      <a href={source} title={identifier}>
                        {r.support == null ? '—' : cabinetRoles[r.support]}
                      </a>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function Earlier({ data }: { data: Government }) {
  const options = [
    ...data.parlgov.map((entry) => ({ entry, id: 'pg-' + entry.date, parl: true })),
    ...data.vparty.map((entry) => ({ entry, id: 'vp-' + entry.date, parl: false })),
  ]
  const [choice, select] = useState(() => param('past'))
  const selected = options.find((o) => o.id === choice) ?? options[0]
  if (!selected) return null
  const list = options.map((o) => o.entry).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <details className="rl-disclosure" id="earlier" open={options.some((o) => o.id === choice) || undefined}>
      <summary>Historical elections · {range(list)}</summary>
      <div className="rl-options">
        <label>
          Election
          <select
            value={selected.id}
            aria-label="Historical election"
            onChange={(e) => {
              select(e.target.value)
              update({ past: e.target.value })
            }}
          >
            {[true, false].map(
              (parl) =>
                (parl ? data.parlgov : data.vparty).length > 0 && (
                  <optgroup key={String(parl)} label={parl ? 'ParlGov' : 'V-Party'}>
                    {options
                      .filter((o) => o.parl === parl)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {dateLabel(o.entry.date)} · {parl ? 'ParlGov' : 'V-Party'}
                        </option>
                      ))}
                  </optgroup>
                ),
            )}
          </select>
        </label>
      </div>
      <Parties entry={selected.entry} parl={selected.parl} />
    </details>
  )
}
function Cabinets({ list }: { list: Office[] }) {
  const rank = useRanking('date')
  if (!list.length) return null
  const sorted = rank.sort(list, {
    date: (r) => r.date,
    cabinet: (r) => r.name,
    count: (r) => r.rows.length,
    party: (r) => r.rows[0].name,
  })
  return (
    <details className="rl-disclosure" id="cabinets">
      <summary>Cabinets and coalitions · {range(list)}</summary>
      <p>
        <a href={links.parlgov}>ParlGov 2024</a> · Cabinet start dates in the archive. Bold marks the prime minister’s
        party when identified.
      </p>
      <div className="scroll rl-scroller">
        <table className="rl-table political-cabinets">
          <thead>
            <tr>
              <th>{rank.heading('date', 'Start')}</th>
              <th>{rank.heading('cabinet', 'Cabinet', true)}</th>
              <th className="rl-num">{rank.heading('count', 'Parties')}</th>
              <th>{rank.heading('party', 'In office', true)}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.key}>
                <td>
                  <a href={links.parlgov} title={'Cabinet ' + row.key}>
                    {dateLabel(row.date)}
                  </a>
                </td>
                <th scope="row">
                  {row.name}
                  {row.caretaker && <small>Caretaker</small>}
                </th>
                <td className="rl-num">
                  <a href={links.parlgov} title={'Cabinet ' + row.key}>
                    {row.rows.length}
                  </a>
                </td>
                <td>
                  {row.rows.map((r, i) => (
                    <span key={r.key} title={'Party ' + r.key + ' · ' + r.short}>
                      {i ? ' · ' : ''}
                      {r.pm ? <strong>{r.name}</strong> : r.name}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
export function Institutions({ data }: { data: Government }) {
  return (
    <>
      <Earlier data={data} />
      <Cabinets list={data.cabinets} />
    </>
  )
}
export function PoliticalMethods() {
  return (
    <details className="rl-disclosure" id="sources">
      <summary>Definitions, sources and reuse</summary>
      <dl>
        <dt>Parliament</dt>
        <dd>
          <a href={links.ipu}>IPU Parline</a> · Lower and single chambers coded as full renewals, retrieved 21 December
          2026. A five-year map window uses the last completed renewal in each place. The year refers to its final
          round. Missing figures stay blank even when an earlier election has one. Some{' '}
          <a href={links.ipuDictionary + 'scope_of_elections/'}>renewals</a> include indirect selection. High turnout
          alone says little about electoral competition.
        </dd>
        <dt>Turnout</dt>
        <dd>
          <a href={links.ipuDictionary + 'turnout/'}>IPU</a> uses voters divided by registered electors. Linked national
          results and the EU election observation report take precedence where shown. Sources can differ on rounds,
          overseas voters, invalid ballots and the final register.
        </dd>
        <dt>Seats</dt>
        <dd>
          Shares use a party breakdown only if it reconciles to seats at stake, members in the return or a separately
          documented ballot. Categories can include coalitions, independent members as a group, and post-election blocs.
          The share of <a href={links.ipuDictionary + 'percentage_women_elected/'}>women elected</a> uses every member
          in IPU’s count by sex, including other reported categories. That count can differ from seats at stake. Blanks
          include cases with no party system.
        </dd>
        <dt>Government</dt>
        <dd>
          <a href={links.ipuDictionary + 'alter_power_after_election/'}>IPU</a> records changes it attributes to the
          election. A first sitting is a parliamentary date. <a href={links.parlgov}>Döring and Manow, ParlGov 2024</a>{' '}
          gives separate <a href={links.parlbook}>cabinet dates</a> and party results through June 2023 for 37
          countries, CC0. Names can cover a party’s successive labels.
        </dd>
        <dt>Past elections</dt>
        <dd>
          <a href={links.vparty}>Lindberg et al., V-Party v2</a> · Elections through 2019.{' '}
          <a href={links.vpbook + '#page=23'}>Votes and seats</a> are factual series. The initial government role
          combines party experts with a research check. Each source uses its own party codes. Their rows are never added
          together.
        </dd>
        <dt>Trust</dt>
        <dd>
          <a href={links.oecd}>OECD, Government at a Glance 2025</a> and the{' '}
          <a href="https://doi.org/10.1787/9eb63fec-en">OECD Trust Survey reports</a> · Waves 2021, 2023 and 2025.
          Weighted shares of respondents. Fieldwork dates and question coverage vary.{' '}
          <a href={links.surveyMethod}>Sampling and wording</a> · <a href={links.survey}>Data</a> ·{' '}
          <a href={links.oecdTerms}>OECD terms</a>.
        </dd>
        <dt>Indices</dt>
        <dd>
          <a href={links.vdem}>Coppedge et al., V-Dem v16</a> · 1946–2025. Expert assessments and factual inputs vary by
          indicator. The pale range holds <a href={links.vbook + '#page=32'}>68% of the model’s probability mass</a>.
          Polarization uses the original response scale. Historical labels follow the source. Maps use present-day
          outlines. The West Bank and Gaza Strip have separate series.
        </dd>
        <dt>Reuse</dt>
        <dd>
          Extracted, matched and reformatted for the atlas. IPU election records and party names remain{' '}
          <a href={links.ipuLicence}>CC BY-NC-SA 4.0</a>. The <a href={links.vrelease}>V-Dem and V-Party extracts</a>{' '}
          remain <a href={links.sa}>CC BY-SA 4.0</a> under the <a href={links.vterms}>V-Dem terms</a>. Other figures
          retain their original terms. UK election data © House of Commons,{' '}
          <a href="https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/">
            Open Parliament Licence
          </a>
          .
        </dd>
      </dl>
    </details>
  )
}
