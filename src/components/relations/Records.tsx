import { useState } from 'react'
import { published } from '../../model/atlas-sections.ts'
import { useRanking } from '../useRanking.tsx'
import {
  actorName,
  aidGroups,
  aidLabels,
  archiveHref,
  campaignTypes,
  govt,
  groupYears,
  roleLabel,
  spans,
  supportId,
  ucdp,
  type Actors,
  type Agreement,
  type Campaign,
  type Dossier,
  type Support,
} from '../../model/relations/conflict.ts'
import { YearChart } from './Common.tsx'
import { count, param, strip, update, years } from './hooks.ts'

const timeline = years({ first: 1946, last: 2025 })
const original: Record<string, string> = {
  DDR: 'East Germany',
  FRG: 'West Germany',
  CSK: 'Czechoslovakia',
  SUN: 'Soviet Union',
  YUG: 'Yugoslavia',
  HYD: 'Hyderabad',
  YAR: 'North Yemen',
  YMD: 'South Yemen',
  DRV: 'North Vietnam',
  RVN: 'South Vietnam',
}

export function Actor({ id, name, actors }: { id: number; name: string; actors: Actors }) {
  if (id <= 1 || name === 'Civilians') return <>{name}</>
  const full = actorName({ actors, id, name })
  return (
    <a className="rl-actor" href={ucdp.actor + id} target="_blank" rel="noreferrer" title={full}>
      {govt(name)}
    </a>
  )
}

export function ActorPair({ row, actors }: { row: Campaign; actors: Actors }) {
  const entity = (name: string, ids: number[]) =>
    ids.length === 1 ? <Actor name={name} id={ids[0]} actors={actors} /> : govt(name)
  return (
    <>
      {entity(row.first, row.aIds)} <span className="rl-versus">vs</span> {entity(row.second, row.bIds)}
    </>
  )
}

function Troops({ row, id, names }: { row: Campaign; id: string; names: Record<string, string> }) {
  const [open, setOpen] = useState(false)
  const show = (keys: string[], title: string) => (
    <div>
      For {govt(title)} ·{' '}
      {keys.map((key, index) => (
        <span key={key}>
          {index ? ', ' : ''}
          {names[key] && key !== id && published.includes('relations') ? (
            <a href={'/societies/relations/?country=' + id + '&partner=' + key + '&year=' + row.year}>{names[key]}</a>
          ) : (
            (names[key] ?? original[key] ?? key)
          )}
        </span>
      ))}
    </div>
  )
  const n = row.aTroops.length + row.bTroops.length
  if (!n) return null
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)} className="rl-troops">
      <summary>
        {row.year} · {n} troop contributor{n === 1 ? '' : 's'}
      </summary>
      {open && (
        <>
          {row.aTroops.length ? show(row.aTroops, row.first) : null}
          {row.bTroops.length ? show(row.bTroops, row.second) : null}
        </>
      )}
    </details>
  )
}

function CampaignRecords({
  rows,
  id,
  actors,
  names,
}: {
  rows: Campaign[]
  id: string
  actors: Actors
  names: Record<string, string>
}) {
  const rank = useRanking('year')
  const groups = groupYears({
    rows,
    key: (r) => [r.id, r.type, r.first, r.second, r.subject, roleLabel({ row: r, id })].join('|'),
  })
  const sorted = rank.sort(groups, {
    year: (g) => g.row.year,
    pair: (g) => g.row.first + g.row.second,
    location: (g) => g.row.location,
    role: (g) => roleLabel({ row: g.row, id }),
  })
  return (
    <>
      <h3>State-based fighting</h3>
      <p className="rl-smallsub">
        <a href={ucdp.dyad}>UCDP Dyadic 26.1</a> · 1946–2025 · 25+ battle deaths per active pair and year. Troop
        contributors shown for each row’s last year.
      </p>
      {rows.length ? (
        <div className="scroll rl-scroller">
          <table className="rl-table rl-campaigns">
            <thead>
              <tr>
                <th>{rank.heading('year', 'Years')}</th>
                <th>{rank.heading('pair', 'Primary parties', true)}</th>
                <th>{rank.heading('location', 'At issue', true)}</th>
                <th>{rank.heading('role', names[id] + '’s role', true)}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ key, row, years: dates }) => (
                <tr key={key}>
                  <td>
                    <a href={ucdp.clash + row.conflict} target="_blank" rel="noreferrer">
                      {spans(dates)}
                    </a>
                  </td>
                  <td>
                    <ActorPair row={row} actors={actors} />
                    <Troops row={row} id={id} names={names} />
                  </td>
                  <td>
                    {row.location === row.subject ? row.subject : row.location + ' · ' + row.subject}
                    <small>{campaignTypes[row.type]}</small>
                  </td>
                  <td>{roleLabel({ id, row })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rl-smallsub">No matching record in this release.</p>
      )}
    </>
  )
}

export function AidDates({ records, year, id }: { records: Support[]; year?: number; id?: string }) {
  const active = records.find((r) => r.year === year)
  const cite = (r: Support) => (
    <small key={r.id}>
      {id && published.includes('conflict') ? (
        <a href={archiveHref({ id, year: r.year, support: r.id })}>{r.year}</a>
      ) : (
        r.year
      )}
      {' · '}
      <a href={ucdp.support} title="UCDP External Support · record ID">
        ESD {r.id}
      </a>
    </small>
  )
  if (records.length === 1) return cite(records[0])
  return (
    <>
      <details className="rl-record-years">
        <summary>{spans(records.map((r) => r.year))}</summary>
        {records.map(cite)}
      </details>
      {active && cite(active)}
    </>
  )
}

function AidRecords({ rows }: { rows: Support[] }) {
  const rank = useRanking('year')
  const groups = aidGroups(rows)
  const sorted = rank.sort(groups, {
    year: (g) => g.row.year,
    from: (g) => g.row.from,
    to: (g) => g.row.to,
    kinds: (g) => aidLabels(g.row.kinds),
  })
  return (
    <>
      <h3>External support</h3>
      <p className="rl-smallsub">
        <a href={ucdp.support}>UCDP ESD 18.1</a> · 1975–2017 · Support UCDP codes as confirmed in active conflict years.
        Coalition missions are named separately.
      </p>
      {rows.length ? (
        <div className="scroll rl-scroller">
          <table className="rl-table rl-campaigns">
            <thead>
              <tr>
                <th>{rank.heading('year', 'Years')}</th>
                <th>{rank.heading('from', 'Provider', true)}</th>
                <th>{rank.heading('to', 'Recipient', true)}</th>
                <th>{rank.heading('kinds', 'Support', true)}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ key, row, records }) => (
                <tr key={key}>
                  <td>
                    <AidDates records={records} />
                  </td>
                  <td>
                    {govt(row.from)}
                    {row.coalition && <small>{row.coalition}</small>}
                  </td>
                  <td>
                    {govt(row.to)}
                    <small>Against {govt(row.against)}</small>
                  </td>
                  <td>
                    {aidLabels(row.kinds)}
                    <small>{row.location}</small>
                    {published.includes('lebanon') && records.some((r) => r.id === 8638) && (
                      <small>
                        <a href="/societies/lebanon/?year=2006&actor=ucdp-505">Disputed account →</a>
                      </small>
                    )}
                    {published.includes('lebanon') && records.some((r) => r.id === 10249) && (
                      <small>
                        <a href="/societies/lebanon/?year=2014&actor=ucdp-6815">Later group name →</a>
                      </small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rl-smallsub">No matching record in this release.</p>
      )}
    </>
  )
}

export function Agreements({ rows, heading = 'Peace agreements' }: { rows: Agreement[]; heading?: string }) {
  const rank = useRanking('date')
  return (
    <>
      <h3>{heading}</h3>
      <p className="rl-smallsub">
        <a href={ucdp.agreements}>UCDP Peace Agreements 22.2</a> · 1975–2021 · Signature dates in this release
      </p>
      {rows.length ? (
        <div className="scroll rl-scroller">
          <table className="rl-table rl-treaties">
            <thead>
              <tr>
                <th>{rank.heading('date', 'Date')}</th>
                <th>{rank.heading('name', 'Agreement', true)}</th>
                <th>{rank.heading('actors', 'Parties', true)}</th>
              </tr>
            </thead>
            <tbody>
              {rank
                .sort(rows, { date: (r) => r.date, name: (r) => r.name, actors: (r) => r.signatories })
                .map((row) => (
                  <tr key={row.id}>
                    <td>
                      <a href={ucdp.agreements}>{row.date}</a>
                    </td>
                    <td>
                      <a href={row.text || ucdp.agreements} target="_blank" rel="noreferrer">
                        {row.name}
                      </a>
                      {row.id === 1640 && (
                        <small>
                          {published.includes('lebanon') ? (
                            <a href="/societies/lebanon/?year=1989">Taif text adopted in 1989 →</a>
                          ) : (
                            <a href="https://peacemaker.un.org/en/node/9412">Taif text adopted in 1989 ↗</a>
                          )}
                        </small>
                      )}
                    </td>
                    <td>{row.signatories}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rl-smallsub">No matching agreement in this release.</p>
      )}
    </>
  )
}

export function Records({
  data,
  id,
  names,
  date,
  setDate,
}: {
  data: Dossier
  id: string
  names: Record<string, string>
  date: number
  setDate: (value: number) => void
}) {
  const [query, search] = useState(() => param('find').slice(0, 100))
  const needle = strip(query)
  const exact = supportId(query)
  const match = (...words: string[]) => !needle || strip(words.join(' ')).includes(needle)
  const campaignRows = data.campaigns.filter(
    (row) =>
      exact === undefined &&
      match(
        row.location,
        row.subject,
        row.first,
        row.second,
        ...row.aIds.concat(row.bIds).map((k) => data.actors[k]?.[1] ?? ''),
        ...row.aTroops.concat(row.bTroops).map((key) => names[key] ?? original[key] ?? key),
      ),
  )
  const counts = new Map<number, number>()
  for (const row of campaignRows) counts.set(row.year, 1 + (counts.get(row.year) ?? 0))
  const campaigns = campaignRows.filter((row) => !date || row.year === date)
  const support = data.support.filter(
    (r) =>
      (!date || r.year === date) &&
      (exact !== undefined
        ? r.id === exact
        : match(r.location, r.from, r.to, r.against, r.coalition, aidLabels(r.kinds))),
  )
  const treaties = data.treaties.filter(
    (r) => exact === undefined && (!date || Number(r.date.slice(0, 4)) === date) && match(r.signatories, r.name),
  )
  return (
    <section id="records">
      <div className="chapter">
        <h2>Participants and agreements</h2>
        <div className="rl-options">
          <input
            type="search"
            aria-label="Filter conflict archive by party, place or ESD record ID"
            placeholder="Party or place"
            value={query}
            maxLength={100}
            onChange={(e) => {
              search(e.target.value)
              update({ find: e.target.value })
            }}
          />
          <select aria-label="Conflict archive period" value={date} onChange={(e) => setDate(Number(e.target.value))}>
            <option value={0}>All years</option>
            {timeline
              .slice()
              .reverse()
              .map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
          </select>
        </div>
      </div>
      <p className="sub">
        {names[id]} · Primary parties, troop contributions and territory at issue, including conflicts abroad
      </p>
      {exact === undefined && data.campaigns.length > 0 && (
        <YearChart
          name="Active conflict pairs"
          points={timeline.map((year) => ({ year, value: counts.get(year) ?? 0 }))}
          year={date || 2025}
          href={ucdp.dyad}
          format={count}
          pick={setDate}
        />
      )}
      {(date > 0 || exact !== undefined) && (
        <p className="rl-smallsub">
          {date > 0 && (
            <>
              <b>{date}</b>&ensp;·&ensp;
              <button className="rl-link" type="button" onClick={() => setDate(0)}>
                Show all years
              </button>{' '}
            </>
          )}
          {exact !== undefined && (
            <button
              className="rl-link"
              type="button"
              onClick={() => {
                search('')
                update({ find: null })
              }}
            >
              Clear ESD filter
            </button>
          )}
        </p>
      )}
      {exact === undefined && <CampaignRecords rows={campaigns} id={id} actors={data.actors} names={names} />}
      {exact !== undefined ? null : !date || (date >= 1975 && date <= 2021) ? (
        <Agreements rows={treaties} />
      ) : (
        <p className="rl-smallsub">Peace agreements cover 1975–2021.</p>
      )}
      {!date || (date >= 1975 && date <= 2017) ? (
        <AidRecords rows={support} />
      ) : (
        <p className="rl-smallsub">Confirmed external support covers 1975–2017.</p>
      )}
    </section>
  )
}

export function ConflictSources({ events = false }: { events?: boolean }) {
  return (
    <details className="rl-disclosure">
      <summary>Uppsala Conflict Data Program · scope and sources</summary>
      <dl>
        {events && (
          <>
            <dt>Deaths</dt>
            <dd>
              <a href={ucdp.eventBook}>GED 26.1</a> and <a href={ucdp.deathBook}>OrganizedViolenceCY 26.1</a> ·
              1989–2025. Direct deaths in organized violence, including events in years below an actor pair’s threshold.
              Zero means no deaths recorded. Reporting can miss events and indirect deaths from hunger or disease are
              outside the series. Sundberg &amp; Melander (2013).
            </dd>
            <dt>Map scale</dt>
            <dd>
              Colors follow log(1 + deaths) or log(1 + 100 × rate). The same key applies every year. Ranking bars and
              both timelines are linear.
            </dd>
            <dt>Geography</dt>
            <dd>
              Present-day outlines. The world total includes historic states, unassigned districts and transition years.
              Predecessors such as the USSR, Yugoslavia and the two German states stay outside successor totals. Earlier
              borders can differ, particularly in Sudan before South Sudan and Ethiopia before Eritrea.
            </dd>
            <dt>Districts</dt>
            <dd>
              For UCDP area 666, the Palestinian series combines events labeled Gaza Strip and West Bank. The Israeli
              series uses six other named districts, including Jerusalem. Unassigned events remain in the world total.
              No rates for these two subsets.
            </dd>
            <dt>Uncertainty</dt>
            <dd>
              UCDP low and high estimates describe reports of the same deaths. They carry no stated confidence level.
              When the best estimate falls outside them, the source values are marked ¹ and the range is omitted from
              the chart.
            </dd>
          </>
        )}
        <dt>Fighting</dt>
        <dd>
          <a href={ucdp.dyadBook}>Dyadic 26.1</a> · Government or territory contested by two parties, at least one a
          state. Other states can send troops on either side. A shared entry can reflect a multinational mission.
          Harbom, Melander &amp; Wallensteen (2008), Davies, Pettersson &amp; Öberg (2026).
        </dd>
        <dt>Support</dt>
        <dd>
          <a href={ucdp.supportBook}>External Support Dataset 18.1</a> · Active years only, excluding unconfirmed
          allegations and assistance attributed to elements within a state. Each type comes from its own field. Meier,
          Karlén, Pettersson &amp; Croicu (2022).
        </dd>
        {events && (
          <>
            <dt>Agreements</dt>
            <dd>
              <a href={ucdp.agreementBook}>Peace Agreement Dataset</a> · Release 22.2 records agreements addressing a
              conflict over government or territory. A signature alone tells us little about implementation. Pettersson,
              Högbladh &amp; Öberg (2019).
            </dd>
          </>
        )}
        <dt>Attribution</dt>
        <dd>
          <a href={ucdp.source}>UCDP, Uppsala University</a> · Adapted and grouped by place, actor and year under{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Country names in party lists denote
          governments.
        </dd>
      </dl>
    </details>
  )
}
