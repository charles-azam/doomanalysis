import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { RankedMap, YearPicker } from './Common.tsx'
import { count, param, update } from './hooks.ts'
import {
  dutyLabel,
  filed,
  monthCount,
  monthLabel,
  monthText,
  missionLink,
  missionScale,
  observedExamples,
  operationName,
  peacekeepingSources as links,
  rosterRecord,
  rosterYears,
  type Operation,
  type Operations,
  type Peacekeeping as RecordBook,
  type Shared,
} from '../../model/relations/peacekeeping.ts'
import './peacekeeping.css'

type Filter = {
  id: string
  partner: string
  year: number
  setYear: (next: number) => void
  choosePartner: (next: string) => void
  countries: DeskProps['countries']
}
type Schedule = Filter & { book: Operations; record: RecordBook }

function DirectReports({ id, partner, operation }: { id: string; partner: string; operation?: string }) {
  const pair = observedExamples({ id, partner })
  const example = pair.some((r) => r.operation === 'UNIFIL')
  if (!pair.length && operation !== 'UNIFIL' && id !== 'LBN' && partner !== 'LBN') return null
  return (
    <aside className="pko-notes">
      {pair.length > 0 && (
        <div>
          <b>31 Aug 2026</b>
          <p>
            UN uniformed personnel ·{' '}
            {pair.map((row, index) => (
              <span key={row.operation}>
                {index > 0 && ' · '}
                <a href={missionLink(row.operation)}>{row.operation}</a> ({row.area}){' '}
                <a href={links.august + '#page=' + row.details[id].page}>
                  {id} {row.details[id].count}
                </a>
                {' / '}
                <a href={links.august + '#page=' + row.details[partner].page}>
                  {partner} {row.details[partner].count}
                </a>
              </span>
            ))}
          </p>
        </div>
      )}
      {(example || operation === 'UNIFIL' || id === 'LBN' || partner === 'LBN') && (
        <div>
          <b>4 Nov 2026</b>
          <p>
            <a href={links.november}>UNIFIL in Lebanon</a> ·{' '}
            <a href={links.november}>7,485 peacekeepers from 45 countries</a>, including{' '}
            <a href={links.november}>608 from France and 198 from Germany</a>.
          </p>
        </div>
      )}
    </aside>
  )
}

function SharedTable({
  record,
  year,
  operation,
  select,
}: {
  record: RecordBook
  year: number
  operation?: string
  select: (row: Shared) => void
}) {
  const rank = useRanking('count')
  const rows = rank.sort(record.rows, {
    mission: (r) => r.code,
    area: (r) => r.area,
    count: (r) => r.count,
    first: (r) => r.first,
    last: (r) => r.last,
    year: (r) => (r.common[year] ? monthCount(r.common[year]) : undefined),
  })
  const covered = rosterYears.includes(year)
  return (
    <div className="scroll pko-scroll">
      <table className="rl-table">
        <thead>
          <tr>
            <th>{rank.heading('mission', 'Mission', true)}</th>
            <th className="pko-place">{rank.heading('area', 'Area', true)}</th>
            <th className="pko-interval">
              <div>
                <span>1990</span>
                <span>2000</span>
                <span>2010</span>
                <span>2020</span>
              </div>
            </th>
            <th className="rl-num">{rank.heading('count', 'Months')}</th>
            <th className="rl-num pko-start">{rank.heading('first', 'First')}</th>
            <th className="rl-num pko-end">{rank.heading('last', 'Last')}</th>
            {covered && <th className="rl-num pko-span">{rank.heading('year', String(year))}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.code} className={r.code === operation ? 'selected' : r.common[year] ? 'pko-in-year' : ''}>
              <th scope="row">
                <button
                  type="button"
                  className="rl-link"
                  title={'View contributing countries · ' + r.area}
                  onClick={() => select(r)}
                >
                  {operationName(r.code)}
                </button>
                <small className="pko-thin">{r.area}</small>
              </th>
              <td className="pko-place">
                <a href={missionLink(r.code)}>{r.area}</a>
              </td>
              <td>
                <div
                  className="pko-strip"
                  aria-label={'Recorded months, ' + monthLabel(r.first) + ' to ' + monthLabel(r.last)}
                >
                  {rosterYears.map((y) => (
                    <span
                      key={y}
                      className={year === y ? 'chosen' : ''}
                      title={y + ' · ' + (monthText(r.common[y] ?? 0) || 'No shared record')}
                    >
                      {r.common[y] && <i style={{ height: (monthCount(r.common[y]) * 100) / 12 + '%' }} />}
                    </span>
                  ))}
                </div>
              </td>
              <td className="rl-num">
                <a href={links.book} title={monthLabel(r.first) + ' to ' + monthLabel(r.last) + ' · Gaps excluded'}>
                  {count(r.count)}
                </a>
              </td>
              <td className="rl-num pko-start">{monthLabel(r.first)}</td>
              <td className="rl-num pko-end">{monthLabel(r.last)}</td>
              {covered && (
                <td className="rl-num pko-span">
                  {r.common[year] ? <a href={links.book}>{monthText(r.common[year])}</a> : '—'}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Participant({ code, year, mission }: { code: string; year: number; mission: Operation }) {
  const row = rosterRecord({ mission, id: code, year })
  return (
    <span>
      <b>{code}</b> {row ? <a href={links.book}>{row.label}</a> : 'No entry'}
    </span>
  )
}
function Roster({ view, operation, select }: { view: Schedule; operation: string; select: (next: string) => void }) {
  const { book, id, partner, year, setYear, countries, choosePartner } = view
  const mission = book[operation]
  const available = rosterYears.filter((y) => mission.members[y])
  const latest = available.at(-1)!
  const months = filed({ mission, year })
  const marks = countries.map((c) => {
    const row = rosterRecord({ mission, id: c.id, year })
    return {
      ...c,
      value: row?.count,
      label: row ? row.count + (row.count === 1 ? ' month' : ' months') : '—',
      detail: row?.label,
    }
  })
  const title = operationName(operation) + ' · ' + mission.area + ' · ' + year
  const sorted = Object.entries(book).toSorted(
    ([a, first], [b, second]) => first.area.localeCompare(second.area) || a.localeCompare(b),
  )
  return (
    <div className="pko-roster">
      <div className="rl-heading">
        <h3>
          {operationName(operation)} · {mission.area}
        </h3>
        <div className="rl-options">
          <select value={operation} aria-label="UN peacekeeping operation" onChange={(e) => select(e.target.value)}>
            {sorted.map(([key, r]) => (
              <option key={key} value={key}>
                {r.area} · {operationName(key)}
              </option>
            ))}
          </select>
          <YearPicker
            year={year}
            years={[...new Set([...available, year])].sort((a, b) => a - b)}
            pick={setYear}
            label="Contributor map year"
          />
        </div>
      </div>
      {months ? (
        <>
          <p className="sub">
            Months with a recorded contribution · {year} · <a href={missionLink(operation)}>UN mandate</a>
            {months !== 4095 && (
              <>
                {' '}
                · Months in archive <a href={links.book}>{monthText(months)}</a>
              </>
            )}
          </p>
          <RankedMap
            marks={marks}
            id={partner}
            choose={choosePartner}
            title={title}
            scale={missionScale}
            valueTitle="Months"
            origin={marks.find((m) => m.id === id)}
            caption={
              <div className="pko-pair">
                <Participant code={id} year={year} mission={mission} />
                <Participant code={partner} year={year} mission={mission} />
              </div>
            }
          />
        </>
      ) : (
        <p className="sub">
          No entry for {operationName(operation)} in {year}.{' '}
          <button type="button" className="rl-link" onClick={() => setYear(latest)}>
            Last record · {latest}
          </button>
        </p>
      )}
    </div>
  )
}

export default function Peacekeeping(view: Schedule) {
  const { book, id, partner, year, setYear, record } = view
  const [picked, pick] = useState(() => param('mission'))
  const valid = Object.hasOwn(book, picked)
  const [expanded, expand] = useState(
    () => valid || (typeof window !== 'undefined' && location.hash === '#contingents'),
  )
  const latest = record.latest
  const falling = year > 2020 || year < 1990
  const current = record.byYear[year]
  const selected = valid
    ? picked
    : id === 'LBN' || partner === 'LBN' || observedExamples({ id, partner }).some((r) => r.operation === 'UNIFIL')
      ? 'UNIFIL'
      : (record.rows.find((row) => row.common[year])?.code ?? record.rows[0]?.code ?? 'UNIFIL')
  function show(next: string) {
    pick(next)
    update({ mission: next })
    expand(true)
  }
  function select(row: Shared) {
    if (!row.common[year]) setYear(Math.floor(row.last / 12))
    show(row.code)
    requestAnimationFrame(() => document.getElementById('contingents')?.scrollIntoView({ block: 'start' }))
  }
  return (
    <section id="peacekeeping" className="pko">
      <div className="chapter">
        <h2>UN peacekeeping</h2>
        <YearPicker
          year={year}
          years={[...new Set([...rosterYears, year])].sort((a, b) => a - b)}
          pick={setYear}
          label="Common UN mission year"
        />
      </div>
      <p className="sub">
        {id} and {partner} listed in the same operation and month · <a href={links.book}>Nov 1990 – Feb 2020</a> · Up to
        12 shared months per bar
      </p>
      {latest ? (
        <>
          <p className="pko-status">
            <strong>{year}</strong> · {falling ? 'Outside the monthly archive' : dutyLabel({ record, year })}
            {!current && (
              <>
                {' '}
                ·{' '}
                <button type="button" className="rl-link" onClick={() => setYear(latest)}>
                  Last shared record · {latest}
                </button>
              </>
            )}
          </p>
          <SharedTable record={record} year={year} operation={expanded ? selected : undefined} select={select} />
        </>
      ) : (
        <p className="pko-status">
          No common month recorded for {id} and {partner}.
        </p>
      )}
      <details
        id="contingents"
        open={expanded}
        onToggle={(e) => {
          const next = e.currentTarget.open
          if (next === expanded) return
          expand(next)
          if (next) show(selected)
          else {
            pick('')
            update({ mission: null })
          }
        }}
      >
        <summary>
          Contributing countries · {operationName(selected)} · {book[selected].area}
        </summary>
        {expanded && (
          <Roster
            view={view}
            operation={selected}
            select={(next) => {
              if (!book[next].members[year]) setYear(rosterYears.findLast((y) => book[next].members[y])!)
              show(next)
            }}
          />
        )}
      </details>
      <DirectReports id={id} partner={partner} operation={expanded ? selected : undefined} />
      <details className="rl-disclosure">
        <summary>How the UN records differ</summary>
        <p>
          The atlas counts a shared month once per operation where both contributors have a positive record. The two
          contingents could serve in separate units or different parts of the mission area. Each bar covers one year.
          Missing months remain gaps, including November 2016 for UNIFIL. No current posting or alliance follows from an
          overlap.
        </p>
        <p>
          <a href={links.study}>Burak Giray (2023)</a> · <a href={links.book}>Harvard Dataverse, CC0</a> ·{' '}
          <a href={links.file}>PKOivc.csv</a>. We retain contributor names, operations and months in the{' '}
          <a href={links.dates}>UN Library’s peacekeeping windows</a>. Other UN field offices and predecessor states are
          excluded. UNAVEM and UNOSOM each combine successive phases. The map counts reporting months and preserves
          explicit zeros.
        </p>
        <p>
          <a href={links.series}>UN monthly reports</a> and <a href={links.november}>UNIFIL’s own roster</a> supply
          separate, dated personnel counts where cited. Their dates and definitions differ from the historical archive.
        </p>
      </details>
    </section>
  )
}
