import TableScroll from './TableScroll.tsx'
import { useState, type ReactNode } from 'react'
import { useRanking } from '../useRanking.tsx'
import { figure } from '../../model/society/figures.ts'
import {
  nationalWork,
  nordicSources as links,
  permitIntervals,
  residentSex,
  settlementGrounds,
  swedishEducation,
  type WorkBook,
} from '../../model/society/nordic.ts'
import type { RegistryId } from '../../model/society/registers.ts'
import { Series, Waiting } from './Series.tsx'
import { useData, useQuery, updateQuery } from './useData.ts'
import DanishBirths from './DanishBirths.tsx'
import './nordic.css'

type Selection = ReturnType<typeof nationalWork> & { book: WorkBook }
const perc = (value?: number | null) => figure({ value, decimals: 1, suffix: '%' })
const people = (value?: number | null) => figure({ value })
function Controls({ view }: { view: Selection }) {
  const { dk, id, subset, year, sex, duration, params, book, education } = view
  return (
    <div className={'migration-tools nordic-controls ' + (dk ? 'nordic-dk' : 'nordic-se')}>
      <select
        aria-label={dk ? 'Danish employment register year' : 'Swedish income year'}
        value={year}
        onChange={(e) => updateQuery({ [params.date]: e.target.value })}
      >
        {book.years.toReversed().map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>
      <select
        aria-label="National register sex"
        value={sex}
        onChange={(e) => updateQuery({ residentSex: e.target.value })}
      >
        {Object.entries(residentSex).map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </select>
      {dk ? (
        <select
          aria-label="Danish register age group"
          value={subset}
          onChange={(e) => updateQuery({ dkAge: e.target.value })}
        >
          <option value="25">Ages 25–64</option>
          <option value="16">Ages 16–64</option>
        </select>
      ) : (
        <select
          aria-label="Swedish permit grounds or education"
          value={subset}
          onChange={(e) =>
            updateQuery({ seSubset: e.target.value, seYears: e.target.value.startsWith('education') ? null : duration })
          }
        >
          <optgroup label="Grounds for settlement">
            {Object.entries(settlementGrounds).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </optgroup>
          <optgroup label="Education · all durations & grounds">
            {Object.entries(swedishEducation).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </optgroup>
        </select>
      )}
      {!education && (
        <select
          aria-label={dk ? 'Period of Danish residence permit' : 'Years in Sweden'}
          value={duration}
          onChange={(e) => updateQuery({ [params.stay]: e.target.value })}
        >
          {permitIntervals[id].map((n, i) => (
            <option value={i} key={n}>
              {n}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

function DanishFootnote() {
  return (
    <p className="soc-caption">
      <a href={links.status}>Statistics Denmark</a> · Resident employment in the last week of November, including
      self-employment. <a href={links.employment}>RAS208</a> · <a href={links.permits}>RAS206</a> · Rates divide
      employed people by all residents in the same row. The country rows cover immigrants only.
    </p>
  )
}
function SwedishFootnote({ view }: { view: Selection }) {
  return (
    <p className="soc-caption">
      <a href={links.definition}>Statistics Sweden</a> · Individuals registered at both ends of the year. Income before
      tax includes wages, business and capital income, earnings-related pensions and certain work-related benefits.{' '}
      {view.education ? (
        <a href={links.education}>Education at year-end</a>
      ) : (
        <a href={links.stay}>Latest registered grounds and cumulative years in Sweden</a>
      )}
      . SCB protects individual records. Counts can differ slightly from their subtotals.
    </p>
  )
}

function Trend({ view }: { view: Selection }) {
  const { dk, book, active, baseline, params, year, names, dates, row, url, threshold } = view
  const selected = row(active)
  const title = dk ? 'Employment rate' : 'Income at or above the threshold'
  const lines = [...new Set([active, baseline])].map((code) => ({
    label: names[code],
    values: dates(code),
    href: url(code),
  }))
  return (
    <div>
      <h3>{title}</h3>
      <p className="soc-caption">
        {dk ? 'Last week of November' : 'Ages 20–64'} ·{' '}
        {selected.rate != null ? (
          <a href={selected.href}>
            {people(selected.positive)} of {people(selected.total)}
          </a>
        ) : (
          'No separate figure'
        )}
        {!dk && (
          <>
            {' '}
            ·{' '}
            <a href={links.thresholds}>
              SEK {people(threshold)} in {year}
            </a>
          </>
        )}
      </p>
      <Series
        {...{ year, title, lines }}
        years={book.years}
        select={(y) => updateQuery({ [params.date]: y })}
        format={perc}
        unit=""
        zero
        ticks={dk ? [2008, 2012, 2016, 2020, 2025] : [2013, 2016, 2019, 2022, 2024]}
      />
    </div>
  )
}

function OrderedOrigins({ view }: { view: Selection }) {
  const { dk, names, origins, params, active, row, book } = view
  const rank = useRanking('default')
  const sorted = rank.sort(
    origins.map((k) => row(k)),
    { name: (r) => r.name, total: (r) => r.total, positive: (r) => r.positive, rate: (r) => r.rate },
  )
  const numbered = (n: number | undefined, href: string) =>
    n == null ? (
      '—'
    ) : (
      <a title={people(n)} href={href}>
        {figure({ value: n, abbreviated: true })}
      </a>
    )
  const first = Object.keys(book.labels ?? {})[0]
  const inOrder = rank.key === 'defaultfalse'
  const title = dk ? 'Origin' : 'Birthplace'
  return (
    <div>
      <div className="nordic-picker">
        <select
          aria-label={dk ? 'Danish employment origin' : 'Swedish income birthplace'}
          value={active}
          onChange={(e) => updateQuery({ [params.origin]: e.target.value })}
        >
          {origins.map((k) => (
            <option key={k} value={k}>
              {dk && book.labels?.[k] ? 'Immigrants · ' : ''}
              {names[k]}
            </option>
          ))}
        </select>
      </div>
      <TableScroll label="employment and income records" className="scroll nordic-list" resetOn={rank.key}>
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', title, true)}</th>
              <th>{rank.heading('total', 'People')}</th>
              <th>{rank.heading('positive', dk ? 'In work' : 'At or above')}</th>
              <th>{rank.heading('rate', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <Rows
                key={r.key}
                label={
                  inOrder && r.key === first
                    ? 'Immigrants by origin'
                    : inOrder && r.key === 'nexs'
                      ? 'Foreign-born by region'
                      : undefined
                }
              >
                <tr className={r.key === active ? 'selected' : ''}>
                  <th scope="row">
                    <button
                      type="button"
                      className="migration-back"
                      onClick={() => updateQuery({ [params.origin]: r.key })}
                      aria-pressed={r.key === active}
                    >
                      {r.name}
                    </button>
                  </th>
                  <td>{numbered(r.total, r.href)}</td>
                  <td>{numbered(r.positive, r.href)}</td>
                  <td>
                    {r.rate == null ? (
                      '—'
                    ) : (
                      <a href={r.href} title={people(r.positive) + ' of ' + people(r.total)}>
                        {perc(r.rate)}
                      </a>
                    )}
                  </td>
                </tr>
              </Rows>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-caption">Rows overlap. A dash means no estimate or fewer than 100 people.</p>
    </div>
  )
}
function Rows({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <>
      {label && (
        <tr className="nordic-group">
          <th colSpan={4} scope="rowgroup">
            {label}
          </th>
        </tr>
      )}
      {children}
    </>
  )
}

function DurationTable({ view }: { view: Selection }) {
  const { dk, id, duration, row, abroad, active, names, year, education, params, book, subset, sex } = view
  const rank = useRanking('default')
  if (education) return null
  const group = book.rows[[active, subset, sex, 1].join('.')] ? active : abroad
  const rows = permitIntervals[id].map((duration, i) => ({ ...row(group, i), duration, index: i }))
  const order = rank.sort(rows, {
    name: (r) => r.index,
    total: (r) => r.total,
    positive: (r) => r.positive,
    rate: (r) => r.rate,
  })
  const header = dk ? 'Period of residence permit' : 'Cumulative years in Sweden'
  return (
    <div className="nordic-duration">
      <div className="soc-row">
        <h3>{header}</h3>
        <small>
          {names[group]} · {year}
        </small>
      </div>
      <table>
        <thead>
          <tr>
            <th>{rank.heading('name', 'Duration', true)}</th>
            <th>{rank.heading('total', 'People')}</th>
            <th>{rank.heading('positive', dk ? 'In work' : 'At or above')}</th>
            <th>{rank.heading('rate', 'Share')}</th>
          </tr>
        </thead>
        <tbody>
          {order.map((r) => (
            <tr key={r.index} className={r.index === duration ? 'selected' : ''}>
              <th scope="row">
                <button
                  type="button"
                  className="migration-back"
                  onClick={() => updateQuery({ [params.stay]: r.index, [params.origin]: group })}
                >
                  {r.duration}
                </button>
              </th>
              <td>
                <a href={r.href}>{people(r.total)}</a>
              </td>
              <td>
                <a href={r.href}>{people(r.positive)}</a>
              </td>
              <td>
                <a className="nordic-bar" style={{ backgroundSize: (r.rate ?? 0) + '% 2px' }} href={r.href}>
                  {perc(r.rate)}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="soc-caption">Each row describes a different group in the same year.</p>
    </div>
  )
}

function Panel({ book, id }: { book: WorkBook; id: RegistryId }) {
  const query = useQuery()
  const view = { ...nationalWork({ book, id, query }), book }
  return (
    <div className="nordic-content">
      <Controls view={view} />
      <div className="soc-columns">
        <Trend view={view} />
        <OrderedOrigins view={view} />
      </div>
      <div className={'soc-columns ' + (view.education ? 'nordic-one' : '')}>
        <DurationTable view={view} />
        <div>
          {view.dk ? (
            <>
              <h3>Register definitions</h3>
              <DanishFootnote />
              <OriginNote />
            </>
          ) : (
            <>
              <h3>Annual income · Three base amounts</h3>
              <SwedishFootnote view={view} />
              <p className="soc-caption">
                <a href={links.thresholds}>Swedish Pensions Agency</a> · The threshold equals three income base amounts
                in each year. Full-time students and conscripts below the threshold remain in the denominator.{' '}
                <a href={links.income}>Duration</a> · <a href={links.education}>Education</a> ·{' '}
                <a href={links.revision}>2024 revision</a>.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function OriginNote() {
  return (
    <p className="soc-caption">
      <a href={links.origins}>Assigned origin</a> generally follows the mother’s birthplace when both parents are known.
      Western includes the EU, the UK, Iceland, Norway, Switzerland, European microstates, Canada, the US, Australia and
      New Zealand. Other countries are grouped as non-Western.
    </p>
  )
}

function RegisterPanel({ id }: { id: RegistryId }) {
  const result = useData<WorkBook>(id === 'DNK' ? 'nordic-dk' : 'nordic-se')
  if (!result.data) return <Waiting {...result} label="national register statistics" />
  return <Panel book={result.data} id={id} />
}

function LazyDetails({ anchor, title, children }: { anchor: string; title: string; children: ReactNode }) {
  const [ready, set] = useState(false)
  return (
    <details
      className="soc-notes nordic-notes"
      id={anchor}
      onToggle={(e) => {
        if (e.currentTarget.open) set(true)
      }}
    >
      <summary>{title}</summary>
      {ready && children}
    </details>
  )
}

export default function Nordic({ id }: { id: RegistryId }) {
  const dk = id === 'DNK'
  return (
    <>
      <LazyDetails
        anchor="nordic-register"
        title={
          dk
            ? 'Denmark · Employment by origin & length of residence permit · 2008–25'
            : 'Sweden · Income by birthplace, education & years in Sweden · 2013–24'
        }
      >
        <RegisterPanel id={id} />
      </LazyDetails>
      {!dk && (
        <p className="soc-caption">
          <a href="/societies/communities/?country=SWE&voteBody=municipality#representation">
            Swedish municipal elections · Turnout and elected representatives by birthplace →
          </a>
        </p>
      )}
      {dk && (
        <LazyDetails anchor="nordic-fertility" title="Denmark · Births & fertility by mother’s origin · 1986–2025">
          <DanishBirths />
          <OriginNote />
        </LazyDetails>
      )}
    </>
  )
}
