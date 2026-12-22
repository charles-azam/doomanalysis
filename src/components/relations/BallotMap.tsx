import { useState } from 'react'
import { published } from '../../model/atlas-sections.ts'
import { useRanking } from '../useRanking.tsx'
import { electionURL } from '../../model/relations/politics.ts'
import { eu, references as links } from '../../data/atlas/relations/lebanon-history.ts'
import {
  allocationGroups,
  districtKeys,
  districtMark,
  districtMeasures,
  linkedActor,
  parties,
  partyCodes,
  seats,
  sharedLists,
  sum,
  totals,
  type District,
  type DistrictKey,
  type DistrictMark,
  type LebanonBook,
  type PartyCode,
  type Session,
} from '../../model/relations/lebanon.ts'
import { count, decimal, param, stringChoice, update } from './hooks.ts'
import { YearPicker } from './Common.tsx'
import { DistrictChart } from './DistrictChart.tsx'

function SeatTable({ selected, national }: { selected: DistrictMark; national: ReturnType<typeof totals> }) {
  const rank = useRanking('statute')
  const rows = allocationGroups.flatMap(({ group, columns }) =>
    columns.map((i) => ({ i, name: seats[i], group, local: selected.quota[i], country: national.quota[i] })),
  )
  const ordered = rank.sort(rows, { name: (r) => r.name, local: (r) => r.local, country: (r) => r.country })
  return (
    <section>
      <h3>Reserved seats</h3>
      <p className="rl-smallsub">
        {allocationGroups.map(({ group, columns }, j) => (
          <span key={group}>
            {j ? ' · ' : ''}
            <a href={links.law + '#page=7'}>
              {sum(columns.map((i) => national.quota[i]))} {group}
            </a>
          </span>
        ))}{' '}
        nationally
      </p>
      <table className="rl-table lb-quota">
        <thead>
          <tr>
            <th>{rank.heading('name', 'Allocation', true)}</th>
            <th className="rl-num">{rank.heading('local', 'District')}</th>
            <th className="rl-num">{rank.heading('country', 'Lebanon')}</th>
          </tr>
        </thead>
        <tbody>
          {ordered.map((r) => (
            <tr key={r.i} className={r.local ? 'lb-included' : ''}>
              <th scope="row">{r.name}</th>
              <td className="rl-num">
                <a href={eu(2022, 68).href}>{r.local}</a>
              </td>
              <td className="rl-num">
                <a href={eu(2022, 69).href}>{r.country}</a>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">All seats</th>
            <td className="rl-num">
              <a href={eu(2022, 70).href}>{selected.seats}</a>
            </td>
            <td className="rl-num">
              <a href={eu(2022, 70).href}>{national.seats}</a>
            </td>
          </tr>
        </tfoot>
      </table>
      <p className="rl-smallsub">
        <a href={links.law + '#page=7'}>Constitution · Art. 24</a> distributes seats by denomination and region.{' '}
        <a href={links.law + '#page=23'}>Art. 95</a> sets out a transition away from political confessionalism.
      </p>
    </section>
  )
}
function ListResults({ d, session }: { d: DistrictMark; session: Session }) {
  const rank = useRanking('votes')
  const result = d.returns[session]
  const sorted = rank.sort(result.lists, {
    name: (r) => r.name,
    votes: (r) => r.votes,
    abroad: (r) => r.abroad,
    seats: (r) => r.seats,
    share: (r) => r.votes,
  })
  return (
    <section>
      <h3>Electoral lists · {session}</h3>
      <p className="rl-smallsub">
        <a href={eu(session, result.page).href}>
          {count(result.ballots)} ballots − {count(result.invalid)} invalid − {count(result.blank)} blank
        </a>{' '}
        = <a href={links.polling}>{count(d.votes)} list votes</a>
      </p>
      <table className="rl-table lb-results">
        <thead>
          <tr>
            <th>{rank.heading('name', 'List', true)}</th>
            <th className="rl-num">{rank.heading('votes', 'Votes')}</th>
            <th className="rl-num">{rank.heading('share', 'Share')}</th>
            <th className="rl-num">{rank.heading('abroad', 'Abroad')}</th>
            <th className="rl-num">{rank.heading('seats', 'Seats')}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.name}>
              <th scope="row">
                <span title={r.arabic}>{r.name}</span>
                <small>
                  <a href={eu(session, r.page).href}>{r.sponsors.join(' · ') || 'Label unresolved'}</a>
                </small>
              </th>
              <td className="rl-num">
                <a href={links.polling}>{count(r.votes)}</a>
              </td>
              <td className="rl-num">
                <a href={links.polling} title={count(r.votes) + ' ÷ ' + count(d.votes)}>
                  {decimal((100 * r.votes) / d.votes, 2)}%
                </a>
              </td>
              <td className="rl-num">
                <a href={links.polling}>{count(r.abroad)}</a>
              </td>
              <td className="rl-num">
                <a href={eu(session, r.page).href}>{r.seats}</a>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td className="rl-num">
              <a href={links.polling}>{count(d.votes)}</a>
            </td>
            <td className="rl-num">100%</td>
            <td className="rl-num">
              <a href={links.polling}>{count(d.abroad)}</a>
            </td>
            <td className="rl-num">
              <a href={eu(session, result.page).href}>{d.seats}</a>
            </td>
          </tr>
        </tfoot>
      </table>
      <p className="rl-smallsub">
        <a href={links.polling}>SAGE</a> includes overseas votes in each total.{' '}
        <a href={eu(session, result.page).href}>EU observers</a> identify the lists’ sponsors. Votes and seats belong to
        the entire list.
      </p>
      {session === 2022 && d.id === 'e3' && (
        <p className="rl-smallsub">
          <a href={eu(2022, 75).href}>The annex prints 143,358</a> for Hope and Loyalty.{' '}
          <a href={links.polling}>Polling stations sum to 154,358</a>, which reconciles to the district total.
        </p>
      )}
      <details className="rl-disclosure">
        <summary>
          Original list names · <span lang="ar">أسماء اللوائح</span>
        </summary>
        {sorted.map((r) => (
          <p key={r.name}>
            {r.name} ·{' '}
            <a href={links.polling}>
              <bdi lang="ar" dir="rtl">
                {r.arabic}
              </bdi>
            </a>
          </p>
        ))}
      </details>
    </section>
  )
}

function JointLists({
  districts,
  actor,
  select,
}: {
  districts: District[]
  actor: string
  select: (d: string, y: Session) => void
}) {
  const [party, setParty] = useState(() =>
    stringChoice({ key: 'party', allowed: partyCodes, initial: linkedActor[actor] ?? 'Amal' }),
  )
  const rank = useRanking('total')
  const records = sharedLists({ districts, party })
  const arranged = rank.sort(records, {
    name: (r) => parties[r.other],
    previous: (r) => r.previous.length,
    current: (r) => r.current.length,
    total: (r) => r.total,
  })
  function races(rows: District[], session: Session) {
    if (!rows.length) return <span className="lb-dash">—</span>
    return (
      <div className="lb-joints">
        <b>{rows.length}</b>
        <span>
          {rows.map((d, i) => (
            <span key={d.id}>
              {i ? ' · ' : ''}
              <button
                className="rl-link"
                title={d.label + ' · ' + session}
                type="button"
                onClick={() => select(d.id, session)}
              >
                {d.label.replace(' Lebanon', '')}
              </button>
            </span>
          ))}
        </span>
      </div>
    )
  }
  return (
    <section id="electoral-alliances">
      <div className="rl-heading">
        <h3>Shared lists by district</h3>
        <div className="rl-options">
          <select
            aria-label="Organization on a shared electoral list"
            value={party}
            onChange={(e) => {
              const p = e.target.value as PartyCode
              setParty(p)
              update({ party: p })
            }}
          >
            {partyCodes
              .slice()
              .sort((a, b) => parties[a].localeCompare(parties[b]))
              .map((id) => (
                <option key={id} value={id}>
                  {parties[id]}
                </option>
              ))}
          </select>
        </div>
      </div>
      <p className="rl-smallsub">
        Districts where observers named both parties on one list · <a href={eu(2018, 76).href}>2018</a> and{' '}
        <a href={eu(2022, 71).href}>2022</a> · Select a district to see the vote.
      </p>
      <table className="rl-table lb-sharing">
        <thead>
          <tr>
            <th>{rank.heading('name', 'With', true)}</th>
            <th>{rank.heading('previous', '2018')}</th>
            <th>{rank.heading('current', '2022')}</th>
          </tr>
        </thead>
        <tbody>
          {arranged.map((r) => (
            <tr key={r.other}>
              <th scope="row">
                <button
                  type="button"
                  className="rl-link"
                  onClick={() => {
                    setParty(r.other)
                    update({ party: r.other })
                  }}
                >
                  {parties[r.other]}
                </button>
              </th>
              <td>{races(r.previous, 2018)}</td>
              <td>{races(r.current, 2022)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="rl-smallsub">
        <a href={eu(2018, 74).href}>13 named organizations</a> · A dash means no joint listing found. District alliances
        can vary within one election.{' '}
        <a href={eu(2018, 11).href}>The FPM and Hezbollah both cooperated and competed in 2018.</a>
      </p>
    </section>
  )
}
function ReturnsNote() {
  return (
    <details className="rl-disclosure" id="district-sources">
      <summary>District boundaries, list names and corrections</summary>
      <dl>
        <dt>Electoral rolls</dt>
        <dd>
          <a href={eu(2022, 19).href}>Registration</a> follows civil registers, including people abroad. Electoral
          districts describe representation. The rolls do not measure where citizens live.
        </dd>
        <dt>Boundaries</dt>
        <dd>
          <a href={links.bounds}>Council for Development and Reconstruction / OCHA · Lebanon boundaries v01</a> ·{' '}
          <a href="https://creativecommons.org/licenses/by/3.0/igo/">CC BY 3.0 IGO</a>. We grouped and simplified 1,609
          cadastral units using <a href={eu(2022, 68).href}>the district schedule</a> and{' '}
          <a href={links.saida}>Saida’s cadastral description</a>. Two unmatched areas, Beirut Central District and
          Saida Litige, remain grey. The outlines are approximate. All election totals use the reported districts.
        </dd>
        <dt>Lists</dt>
        <dd>
          <a href={links.stationArchive}>Noah Dasanaike · Small-Area Global Elections (SAGE) · CC0</a>. We grouped{' '}
          <a href={links.polling}>132,510 polling-station rows</a> by election, district and list. Each district sum
          equals ballots less invalid and blank votes. <a href={links.pollingPaper}>Method</a>.
        </dd>
        <dt>Seats</dt>
        <dd>
          The <a href={eu(2018, 76).href}>2018</a> and <a href={eu(2022, 71).href}>2022 EU observation reports</a>{' '}
          identify seats won and list affiliations. We matched unique vote totals within districts. The{' '}
          <a href={eu(2022, 74).href}>South 1 annex</a> prints two malformed counts. Both lists won zero seats. Their
          sponsor labels remain unassigned.
        </dd>
        <dt>2022 turnout</dt>
        <dd>
          The <a href={eu(2022, 75).href}>annex</a> prints 3,697,507 registered and 41.04%. The{' '}
          <a href={eu(2022, 70).href}>15 districts sum to 3,967,507</a>. We divide ballots by the register in every
          district. The national result matches the <a href={eu(2022, 46).href}>revised 49.19%</a>.
        </dd>
        <dt>Blank ballots</dt>
        <dd>
          <a href={electionURL('LB-LC01-E20220515')}>IPU’s 1,893,983 voters</a> equal the ballot count after invalid
          votes are removed. We divide list shares by <a href={links.polling}>1,874,675 votes for lists</a> after also
          removing <a href={eu(2022, 75).href}>19,308 blank ballots</a>. This differs from{' '}
          <a href={eu(2022, 70).href}>the annex’s denominator</a> for votes without a seat.
        </dd>
        <dt>Bekaa 3</dt>
        <dd>
          The <a href={eu(2022, 75).href}>2022 report</a> prints 143,358 votes for the nine-seat list.{' '}
          <a href={links.polling}>The polling record gives 154,358</a>. Only the latter adds to the district total.
        </dd>
      </dl>
    </details>
  )
}
type Context = { data: LebanonBook; actor: string; session: Session; chooseYear: (value: number) => void }
export function BallotMap({ data, actor, session, chooseYear }: Context) {
  const [district, focus] = useState(() =>
    data.districts.some((d) => d.id === param('district')) ? param('district') : 'e3',
  )
  const [measure, change] = useState<DistrictKey>(() =>
    stringChoice({ key: 'measure', allowed: districtKeys, initial: 'weight' }),
  )
  const marks = data.districts
    .map((d) => districtMark({ district: d, session, key: measure }))
    .sort((a, b) => b.value - a.value)
  const selected = marks.find((d) => d.id === district)!
  const national = totals({ districts: data.districts, session })
  const highest = marks[0]
  const lowest = marks.at(-1)!
  const choose = (id: string) => {
    focus(id)
    update({ district: id })
  }
  return (
    <section>
      <div id="districts" className="chapter">
        <h2>Parliament by district</h2>
        <div className="rl-options">
          <select
            value={measure}
            aria-label="District measure"
            onChange={(e) => {
              const value = e.target.value as DistrictKey
              change(value)
              update({ measure: value })
            }}
          >
            {districtKeys.map((key) => (
              <option key={key} value={key}>
                {districtMeasures[key][0]}
              </option>
            ))}
          </select>
          <YearPicker year={session} years={[2018, 2022]} pick={chooseYear} label="Parliamentary election" />
        </div>
      </div>
      <p className="sub">
        {districtMeasures[measure][1]} ·{' '}
        <a href={eu(session, highest.returns[session].page).href}>
          {highest.label} {highest.display}
        </a>{' '}
        ·{' '}
        <a href={eu(session, lowest.returns[session].page).href}>
          {lowest.label} {lowest.display}
        </a>
      </p>
      <DistrictChart
        key={measure}
        data={data}
        marks={marks}
        selected={selected}
        keyName={measure}
        session={session}
        choose={choose}
      />
      <div className="rl-heading lb-elected" id="district-lists">
        <h3>
          {selected.label} · {selected.components}
        </h3>
        <div className="rl-options">
          <select aria-label="Electoral district" value={selected.id} onChange={(e) => choose(e.target.value)}>
            {data.districts.map((d) => (
              <option value={d.id} key={d.id}>
                {d.label}
              </option>
            ))}
          </select>
          <YearPicker year={session} years={[2018, 2022]} pick={chooseYear} label="Detailed election results" />
        </div>
      </div>
      <p className="rl-smallsub">
        <a href={eu(session, selected.returns[session].page).href}>
          {count(selected.registered)} registered · {decimal(selected.turnout, 2)}% turnout
        </a>{' '}
        · <a href={links.polling}>{count(selected.noSeats)} votes for lists winning no seats</a>
      </p>
      <div className="lb-inspector">
        <SeatTable selected={selected} national={national} />
        <ListResults d={selected} session={session} />
      </div>
      <p className="rl-smallsub">
        <a href={links.agreement + '#page=2'}>Taif proposed 108 seats</a> in 1989.{' '}
        <a href={links.allocation}>Lebanon’s 1996 report</a> records 128. The <a href={links.council}>2026 extension</a>{' '}
        left the 2022 chamber in office.
        {published.includes('politics') && (
          <>
            {' '}
            <a
              href={
                '/societies/politics/?country=LBN&ballot=LB-LC01-E' +
                (session === 2022 ? '20220515' : '20180506') +
                '#ballot'
              }
            >
              Parliamentary blocs →
            </a>
          </>
        )}
      </p>
      <JointLists
        key={actor}
        districts={data.districts}
        actor={actor}
        select={(d, y) => {
          chooseYear(y)
          choose(d)
          const url = new URL(location.href)
          url.hash = 'district-lists'
          history.replaceState(history.state, '', url)
          document.getElementById('district-lists')?.scrollIntoView({ block: 'start' })
        }}
      />
      <ReturnsNote />
    </section>
  )
}
