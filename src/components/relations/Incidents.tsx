import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  dateQuality,
  expandIncidents,
  hasEventChoice,
  incidentFile,
  incidentSelection,
  namesActor,
  noEvent,
  parseChoice,
  partyLabel,
  timeWindow,
  withinRecord,
  type Filters,
  type IncidentFile,
  type Occurrence,
  type YearFile,
} from '../../model/relations/incidents.ts'
import { kinds, rangeLabel, ucdp } from '../../model/relations/conflict.ts'
import { count, update, useFile } from './hooks.ts'
import { Loading, YearPicker } from './Common.tsx'
import './incidents.css'

type Selection = ReturnType<typeof incidentSelection>
type Actor = { name: string; id: number; clear: () => void }
type Props = {
  id: string
  name: string
  year: number
  eventYears: number[]
  pickYear: (year: number) => void
  actor?: Actor
}
const query = () => new URLSearchParams(typeof window === 'undefined' ? '' : location.search)
const direct = () => typeof window !== 'undefined' && (location.hash === '#incidents' || hasEventChoice(query()))

function Months({ selection, pick }: { selection: Selection; pick: (month?: number) => void }) {
  const [preview, hover] = useState<number>()
  const { months, month } = selection
  const list = months.slice(1, months[13].records || month === 13 ? 14 : 13)
  const peak = Math.max(1, ...list.map((r) => r.total))
  const value = months[preview ?? month]
  const label = (r: typeof value) =>
    r.name +
    ' · ' +
    count(r.total) +
    (r.total === 1 ? ' death · ' : ' deaths · ') +
    count(r.records) +
    (r.records === 1 ? ' record' : ' records')
  return (
    <figure className="ged-months">
      <figcaption>
        <span>{label(value)}</span>
        {month > 0 && (
          <button
            className="rl-link"
            type="button"
            onClick={() => {
              hover(undefined)
              pick()
            }}
          >
            All dates
          </button>
        )}
      </figcaption>
      <div className="ged-plot">
        <span className="ged-scale">
          <span>{count(peak)}</span>
          <span>0</span>
        </span>
        <div className="ged-bins" role="group" aria-label="Recorded deaths by month">
          {list.map((r) => (
            <button
              type="button"
              key={r.month}
              aria-pressed={month === r.month}
              aria-label={label(r)}
              title={label(r)}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') hover(r.month)
              }}
              onPointerLeave={() => hover(undefined)}
              onFocus={() => hover(r.month)}
              onBlur={() => hover(undefined)}
              onClick={() => {
                hover(undefined)
                pick(month === r.month ? undefined : r.month)
              }}
            >
              <span>
                {r.records > 0 && (
                  <i
                    className={r.total === 0 ? 'ged-zero' : r.month === 13 ? 'ged-multiple' : ''}
                    style={{ height: (100 * r.total) / peak + '%', minHeight: '2px' }}
                  />
                )}
              </span>
              <small>{r.month === 13 ? 'Span' : r.name.slice(0, 3)}</small>
            </button>
          ))}
        </div>
      </div>
    </figure>
  )
}

function Reference({ row: r, year }: { row: Occurrence; year: number }) {
  const odd = r.low > r.best || r.high < r.best
  const fighters = r.pair[0] !== 3
  return (
    <div className="ged-reference">
      <div>
        <b>
          <a href={ucdp.events} title="UCDP GED global source · zipped CSV">
            GED ID {r.id}
          </a>{' '}
          ·{' '}
          <a href="#incidents" title="Link to this record">
            {timeWindow(r)} {year}
          </a>
        </b>
        {' · '}
        {r.region}
        <small>
          <a href={ucdp.eventBook + '#page=25'}>{dateQuality[r.precision]}</a>
          {' · '}
          {r.clarity === 2 ? 'Combined report' : 'Individual record'} · {kinds[r.pair[0]]} ·{' '}
          <a href={ucdp.eventBook + '#page=17'}>Pair {r.dyad}</a>
        </small>
      </div>
      <div>
        {fighters ? (
          <>
            {r.pair[4]} {count(r.first)} + {r.pair[5]} {count(r.second)} +{' '}
          </>
        ) : (
          r.pair[4] + ' → '
        )}
        Civilians {count(r.civil)} + unknown status {count(r.unknown)} = <b>{count(r.best)} total</b>
        <small>
          Low {count(r.low)} · high {count(r.high)}
          {odd ? ' · Best estimate outside published bounds' : ''}
        </small>
      </div>
    </div>
  )
}

const size = 40
function Details({ selection, year, choose }: { selection: Selection; year: number; choose: (id?: number) => void }) {
  const { matching, selected } = selection
  const rank = useRanking('best')
  const [requested, setPage] = useState(0)
  const scroller = useRef<HTMLDivElement>(null)
  const previous = useRef('')
  const sorted = rank.sort(matching, {
    id: (r) => r.id,
    date: (r) => r.start * 10000 + r.end,
    region: (r) => r.region,
    parties: (r) => partyLabel(r.pair),
    civil: (r) => r.civil,
    unknown: (r) => r.unknown,
    best: (r) => r.best,
    low: (r) => r.low,
    high: (r) => r.high,
  })
  const pages = Math.ceil(sorted.length / size)
  const current = selected ? Math.floor(sorted.indexOf(selected) / size) : Math.min(requested, Math.max(0, pages - 1))
  const start = current * size
  const visible = sorted.slice(start, start + size)
  const sequence = (n: number) => count(n * size + 1) + '–' + count(Math.min((n + 1) * size, sorted.length))
  const odd = visible.some((r) => r.low > r.best || r.high < r.best)
  useEffect(() => {
    const box = scroller.current
    if (!box) return
    const position = rank.key + '-' + current
    if (position !== previous.current) box.scrollTop = 0
    previous.current = position
    const row = box.querySelector<HTMLTableRowElement>('tr.selected')
    const panel = row?.nextElementSibling
    if (!row || !panel) return
    const top = box.getBoundingClientRect().top + (box.querySelector('thead')?.getBoundingClientRect().height ?? 0)
    const offset = row.getBoundingClientRect().top - top
    if (offset < 0 || panel.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom) box.scrollTop += offset
  }, [selected, rank.key, current])
  if (!matching.length) return <p className="rl-smallsub">No matching record for this selection.</p>
  return (
    <>
      {pages > 1 && (
        <div className="ged-page rl-options">
          <label>
            Rows{' '}
            <select
              aria-label="Page of dated records"
              value={current}
              onChange={(e) => {
                choose()
                setPage(Number(e.target.value))
              }}
            >
              {Array.from({ length: pages }, (_, i) => (
                <option value={i} key={i}>
                  {sequence(i)}
                </option>
              ))}
            </select>{' '}
            of {count(sorted.length)}
          </label>
        </div>
      )}
      <div ref={scroller} className="scroll rl-scroller">
        <table className="rl-table ged-records">
          <thead>
            <tr>
              <th>{rank.heading('date', 'Date', true)}</th>
              <th className="ged-wide">{rank.heading('region', 'Area', true)}</th>
              <th>{rank.heading('parties', 'Parties', true)}</th>
              <th className="rl-num ged-wide">{rank.heading('civil', 'Civilian')}</th>
              <th className="rl-num ged-wide">{rank.heading('unknown', 'Unknown')}</th>
              <th className="rl-num">{rank.heading('best', 'Deaths')}</th>
              <th className="rl-num ged-extra">{rank.heading('low', 'Low')}</th>
              <th className="rl-num ged-extra">{rank.heading('high', 'High')}</th>
              <th className="rl-num ged-extra">{rank.heading('id', 'GED ID')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const active = selected?.id === r.id
              const show = () => {
                setPage(current)
                choose(active ? undefined : r.id)
              }
              const range = r.low !== r.best || r.high !== r.best
              return (
                <Fragment key={r.id}>
                  <tr className={active ? 'selected' : ''}>
                    <th scope="row">
                      <button
                        className="rl-link"
                        type="button"
                        aria-expanded={active}
                        onClick={show}
                        title={'GED ID ' + r.id}
                      >
                        {timeWindow(r)}
                      </button>
                      {r.clarity === 2 && <small>Combined</small>}
                      <small className="ged-narrow">{r.region}</small>
                    </th>
                    <td className="ged-wide">{r.region}</td>
                    <td>
                      {partyLabel(r.pair)}
                      <small className="ged-narrow">
                        {count(r.civil)} civilian · {count(r.unknown)} unknown
                      </small>
                    </td>
                    <td className="rl-num ged-wide">{count(r.civil)}</td>
                    <td className="rl-num ged-wide">{count(r.unknown)}</td>
                    <td className="rl-num">
                      <button
                        className="rl-link"
                        type="button"
                        aria-expanded={active}
                        onClick={show}
                        title={'Source · GED ID ' + r.id}
                      >
                        <b>{count(r.best)}</b>
                        {r.low > r.best || r.high < r.best ? '¹' : ''}
                      </button>
                      {range && <small className="ged-compact">{rangeLabel(r)}</small>}
                    </td>
                    <td className="rl-num ged-extra">{count(r.low)}</td>
                    <td className="rl-num ged-extra">{count(r.high)}</td>
                    <td className="rl-num ged-extra">
                      <a title="UCDP GED · zipped CSV" href={ucdp.events}>
                        {r.id}
                      </a>
                    </td>
                  </tr>
                  {active && (
                    <tr>
                      <td colSpan={9}>
                        <Reference row={r} year={year} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      {odd && (
        <p className="rl-smallsub">
          ¹ The estimate falls outside the two published bounds.{' '}
          <a href={ucdp.eventBook + '#page=25'}>UCDP adjusts overlapping reports.</a>
        </p>
      )}
    </>
  )
}

function Ledger({ file, year, actor }: { file: YearFile; year: number; actor?: Actor }) {
  const [filters, set] = useState<Filters>(() => parseChoice(query()))
  function change(next: Filters) {
    set(next)
    update({ ...noEvent, ...next })
  }
  const rows = useMemo(() => expandIncidents(file), [file])
  const selection = useMemo(() => incidentSelection({ rows, filters, actor: actor?.id }), [rows, filters, actor?.id])
  const { months, month, area, pair, eligible, selected } = selection
  const total = months[month]
  const active = !!(area || pair || month || filters.event)
  const parties = file.actors.filter((p) => namesActor({ pair: p, actor: actor?.id }))
  const names = parties
    .map((r) => ({ value: r[1], label: partyLabel(r) }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const regions = [...new Set(eligible.map((r) => r.region))].sort((a, b) => a.localeCompare(b))
  const choose = (event?: number) => change({ event, eventPair: pair, eventArea: area, eventMonth: month || undefined })
  const unmatched = Boolean((area && !regions.includes(area)) || (pair && !parties.some((p) => p[1] === pair)))
  return (
    <>
      {actor && (
        <p className="rl-smallsub">
          <b>{actor.name}</b> ·{' '}
          {eligible.length
            ? count(eligible.length) + ' of ' + count(rows.length) + (rows.length === 1 ? ' record' : ' records')
            : 'No UCDP event here names this actor in ' + year + '.'}{' '}
          <button
            type="button"
            className="rl-link"
            onClick={() => {
              change({})
              actor.clear()
            }}
          >
            All actors
          </button>
        </p>
      )}
      {eligible.length > 0 && (
        <>
          <div className="ged-selectors">
            <select
              aria-label="Recorded parties"
              value={pair ?? ''}
              onChange={(e) => change({ eventPair: Number(e.target.value) || undefined, eventArea: area })}
            >
              <option value="">All parties</option>
              {pair && !parties.some((p) => p[1] === pair) && <option value={pair}>No such pair</option>}
              {names.map((n) => (
                <option key={n.value} value={n.value}>
                  {n.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Recorded first-level area"
              value={area ?? ''}
              onChange={(e) => change({ eventArea: e.target.value || undefined, eventPair: pair })}
            >
              <option value="">All areas</option>
              {area && !regions.includes(area) && <option value={area}>No such area</option>}
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {active && (
              <button type="button" className="rl-link" onClick={() => change({})}>
                Clear filters
              </button>
            )}
          </div>
          {(unmatched || (filters.event && !selected)) && (
            <p className="rl-smallsub">The linked record falls outside this selection.</p>
          )}
          {months[0].records > 0 && (
            <>
              <div className="ged-compare">
                <Months
                  key={String(area) + pair}
                  selection={selection}
                  pick={(eventMonth) => change({ eventMonth, eventPair: pair, eventArea: area })}
                />
                <div className="ged-breakdown">
                  <b>
                    {total.name} · {year}
                  </b>
                  <dl>
                    <dt>Deaths of fighting parties</dt>
                    <dd>{count(total.total - total.unknown - total.civil)}</dd>
                    <dt>Identified civilians</dt>
                    <dd>{count(total.civil)}</dd>
                    <dt>Status unknown</dt>
                    <dd>{count(total.unknown)}</dd>
                  </dl>
                </div>
              </div>
              {months[13].records > 0 && (
                <p className="rl-smallsub">
                  <b>Span</b> · Date ranges across several months count here once.
                </p>
              )}
            </>
          )}
          <Details key={[month, area, pair].join('|')} year={year} selection={selection} choose={choose} />
        </>
      )}
      <p className="rl-smallsub">
        {eligible.length > 0 && (
          <>
            Select a date for its precision and <a href={ucdp.eventBook + '#page=16'}>source ID</a>.{' '}
          </>
        )}
        A combined report can cover multiple incidents. Totals use UCDP’s best estimates of direct deaths.{' '}
        <a href={ucdp.events}>UCDP GED 26.1 · global CSV, 37 MB zipped</a>. Sundberg &amp; Melander (2013), Davies,
        Pettersson &amp; Öberg (2026) · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
      </p>
    </>
  )
}

export default function Incidents({ id, name, year, eventYears, pickYear, actor }: Props) {
  const [open, expand] = useState(direct)
  const dates = eventYears.filter(withinRecord).sort((a, b) => a - b)
  const available = dates.includes(year)
  const payload = useFile<IncidentFile>(open && available ? incidentFile({ id, year }) : '')
  useEffect(() => {
    const reveal = () => {
      if (location.hash === '#incidents') expand(true)
    }
    window.addEventListener('hashchange', reveal)
    return () => window.removeEventListener('hashchange', reveal)
  }, [])
  if (!available && !open) return null
  return (
    <section id="incidents" className="ged-ledger">
      <details className="rl-disclosure" open={open} onToggle={(e) => expand(e.currentTarget.open)}>
        <summary>
          Event records · {name}, {year}
        </summary>
        <div className="rl-heading">
          <h3>Reported deaths · {name}</h3>
          {dates.length > 0 && (
            <div className="rl-options">
              <YearPicker
                label="Year with recorded events"
                years={available ? dates : [...dates, year].sort((a, b) => a - b)}
                year={year}
                pick={(value) => {
                  update(noEvent)
                  pickYear(value)
                }}
              />
            </div>
          )}
        </div>
        {!available ? (
          <p className="rl-smallsub">
            No event file for this place and year in <a href={ucdp.eventBook}>GED 26.1</a>. The series covers 1989–2025.
          </p>
        ) : payload.data?.[year] ? (
          <Ledger key={[id, year, actor?.id].join('|')} file={payload.data[year]} year={year} actor={actor} />
        ) : (
          <Loading request={{ ...payload, failed: payload.failed || !!payload.data }} what="dated UCDP records" />
        )}
      </details>
    </section>
  )
}
