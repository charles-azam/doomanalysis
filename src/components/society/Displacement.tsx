import TableScroll from './TableScroll.tsx'
import { useState } from 'react'
import { LebanonDisplacement } from './LebanonDisplacement.tsx'
import { AtlasMap } from '../AtlasMap.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { published, chapterPath } from '../../model/atlas-sections.ts'
import { lebanonLink } from '../../model/society/links.ts'
import { useRanking } from '../useRanking.tsx'
import { figure } from '../../model/society/figures.ts'
import {
  annualCell,
  disasterScale,
  displacementFilter,
  hazardMatches,
  hazardLink,
  hazards,
  internalData,
  internalText,
  populationLink,
  type Hazard,
  type HazardProfile,
  type InternalFilters,
  type InternalIndex,
} from '../../model/society/displacement.ts'
import { Series, Waiting } from './Series.tsx'
import { useData, useQuery, updateQuery } from './useData.ts'
import './displacement.css'

type View = DeskProps & { data: InternalIndex; name: string; filter: InternalFilters; years: number[] }
const archiveUrl = internalData.xlsx
const full = (value?: number | null) => figure({ value })
const change = (year: number) => updateQuery({ displacedYear: year })
function selectCause({ next, year }: { next: string; year: number }) {
  const archive = Object.hasOwn(hazards, next)
  updateQuery({
    cause: archive ? 'disaster' : next,
    hazard: archive ? next : null,
    displacedYear: archive ? Math.min(year, 2024) : year,
    ...(archive ? { measure: 'moves' } : {}),
  })
}
function Hazards({ view }: { view: View }) {
  const { id, filter, data, name } = view
  const { year, hazard } = filter
  const raw = useData<HazardProfile>(hazard ? 'hazards/' + id : undefined)
  const rank = useRanking()
  if (!hazard) {
    const years = Object.keys(data.archived[id] ?? {}).map(Number)
    const target = years.includes(year) ? year : Math.max(...years.filter((y) => y <= year))
    const date = Number.isFinite(target) ? target : (years[0] ?? Math.min(2024, year))
    return (
      <p className="soc-caption">
        <button type="button" className="migration-back" onClick={() => selectCause({ next: 'all', year: date })}>
          Disaster event archive · {name} · {date} →
        </button>{' '}
        · Reports from 2008 to 2024
      </p>
    )
  }
  if (!raw.data) return <Waiting {...raw} label="disaster reports" />
  const events = hazardMatches({ events: raw.data, year, hazard })
  const sorted = rank.sort(events, {
    date: (r) => r[2],
    name: (r) => r[1],
    kind: (r) => r[4] + r[5],
    value: (r) => r[0],
  })
  const cell = annualCell({ data, id, filter })
  const all = data.archived[id]?.[year]?.all
  const revision = cell.current != null && all != null && cell.current !== all
  return (
    <>
      <div className="soc-row">
        <h3>
          {name} · {year} · {events.length} {events.length === 1 ? 'entry' : 'entries'}
        </h3>
        <button type="button" className="migration-back" onClick={() => selectCause({ next: 'disaster', year })}>
          Revised annual totals →
        </button>
      </div>
      {revision && (
        <p className="soc-caption">
          All disaster moves · <a href={archiveUrl}>{full(all)} in the event file</a> ·{' '}
          <a href={internalData.csv}>{full(cell.current)} after revision</a>
        </p>
      )}
      {!!events.length && (
        <>
          <TableScroll
            label="disaster records"
            className="scroll displacement-table hazard-detail"
            resetOn={rank.key + year + hazard}
          >
            <table aria-label={name + ' disaster movements in ' + year}>
              <thead>
                <tr>
                  <th>{rank.heading('date', 'Start date', true)}</th>
                  <th>{rank.heading('name', 'Event or area', true)}</th>
                  <th>{rank.heading('kind', 'Hazard', true)}</th>
                  <th>{rank.heading('value', 'Moves')}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map(([n, event, start, group, type, subtype, line]) => (
                  <tr key={line}>
                    <td>{start}</td>
                    <th scope="row">{event}</th>
                    <td title={group}>
                      {type}
                      {type !== subtype && ' · ' + subtype}
                    </td>
                    <td>
                      <a title={'Disaster workbook · row ' + line} href={archiveUrl}>
                        {full(n)}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          <p className="soc-caption">
            Reporting year and event start can differ. Several rows can describe one disaster. The table counts moves,
            including evacuations.
          </p>
        </>
      )}
    </>
  )
}

function AnnualMap({ view }: { view: View }) {
  const { countries, id, name, filter, data, years, choose } = view
  const { year, cause, hazard, measure, rate } = filter
  const moves = measure === 'moves'
  const [preview, hover] = useState<string>()
  const rank = useRanking()
  const href = hazard ? archiveUrl : internalData.csv
  const title = hazard ? hazards[hazard] : cause === 'disaster' ? 'Disasters' : 'Conflict & violence'
  const kind = moves ? 'Moves' : 'People'
  const unit = rate ? 'Per 1,000 residents' : kind
  const scale = { ...disasterScale(rate), unit }
  const current = annualCell({ id, data, filter })
  const marks = countries.map((country) => {
    const result = annualCell({ id: country.id, data, filter })
    const { count, value, population } = result
    return {
      ...country,
      ...result,
      label: internalText({ value, rate }),
      detail:
        count == null
          ? 'No published figure'
          : full(count) +
            ' ' +
            kind.toLowerCase() +
            ' · ' +
            year +
            (rate ? (population ? ' · Population ' + full(population) : ' · No population base') : ''),
    }
  })
  const mapped = marks.filter((row) => row.value != null)
  const sorted = rank.sort(mapped, {
    name: (r) => r.name,
    value: (r) => r.value,
    number: (r) => r.count,
    rate: (r) => r.normalized,
  })
  const external = Object.entries(data.names)
    .filter(([code]) => !countries.some((c) => c.id === code))
    .map(([code, place]) => ({ place, entry: annualCell({ id: code, data, filter }) }))
    .filter((row) => row.entry.count != null)
  const period = moves ? 'Jan–Dec ' + year : '31 Dec ' + year
  return (
    <>
      <div className="soc-row migration-heading">
        <h2>Internal displacement</h2>
        <div className="migration-tools">
          <select
            aria-label="Internal displacement cause"
            value={hazard ?? cause}
            onChange={(e) => selectCause({ next: e.target.value, year })}
          >
            <optgroup label="IDMC · 2008–25">
              <option value="conflict">Conflict & violence</option>
              <option value="disaster">Disasters</option>
            </optgroup>
            <optgroup label="Event archive · 2008–24">
              {Object.entries(hazards).map(([key, title]) => (
                <option key={key} value={key}>
                  {title} · archive
                </option>
              ))}
            </optgroup>
          </select>
          {!hazard && (
            <select
              aria-label="Internal displacement measure"
              value={measure}
              onChange={(e) => updateQuery({ measure: e.target.value })}
            >
              <option value="moves">Moves during year</option>
              <option value="people">People at year-end</option>
            </select>
          )}
          <select
            aria-label="Internal displacement units"
            value={rate ? 'rate' : 'number'}
            onChange={(e) => updateQuery({ displacedUnit: e.target.value })}
          >
            <option value="number">{kind}</option>
            <option value="rate">Per 1,000</option>
          </select>
          <select aria-label="Internal displacement year" value={year} onChange={(e) => change(Number(e.target.value))}>
            {years
              .slice()
              .reverse()
              .map((yr) => (
                <option key={yr}>{yr}</option>
              ))}
          </select>
        </div>
      </div>
      <p className="sub">
        <a href={hazard ? internalData.events : internalData.producer}>
          {hazard ? 'IDMC event file · May 2025' : 'IDMC · October 2026 data'}
        </a>{' '}
        · {period} ·{' '}
        {moves
          ? 'Moves within a country. The same person can move more than once.'
          : 'People still displaced inside their own country.'}
      </p>
      <div className="migration-totals">
        <span>
          {name} · {title}{' '}
          <a href={href}>
            <b>{full(current.count)}</b>
          </a>{' '}
          {kind.toLowerCase()}
        </span>
        {current.normalized != null && (
          <span>
            <a href={href}>
              <b>{internalText({ value: current.normalized, rate: true })}</b>
            </a>{' '}
            per 1,000 · Population <a href={populationLink({ id, year })}>{full(current.population)}</a>
          </span>
        )}
        <small>
          {mapped.length} of {countries.length} places mapped
        </small>
      </div>
      <div className="duo soc-map protection-map">
        <div>
          <AtlasMap
            marks={marks}
            chosen={id}
            onPick={choose}
            title={title + ' · ' + kind + ' · ' + period}
            scale={scale}
            interactive
            preview={preview}
          />
          <p className="soc-caption">
            Grey includes gaps in reporting.{rate && ' Rates use the same year’s midyear population.'}
            {hazard
              ? ' This archive predates revisions to annual counts.'
              : !moves && cause === 'disaster'
                ? ' Before 2019, year-end coverage never exceeds 32 places.'
                : ''}
            {cause === 'disaster' && moves && year === 2015 && !hazard && (
              <>
                {' '}
                Vanuatu’s <a href={internalData.csv}>600,250</a> moves differ sharply from the earlier{' '}
                <a href={archiveUrl}>65,000</a>. Treat this outlier with caution.
              </>
            )}
          </p>
          {!!external.length && (
            <details className="soc-notes">
              <summary>Separate territories outside this map · {external.length}</summary>
              <p>
                {external.map(({ place, entry }) => (
                  <span key={place}>
                    {place} <a href={href}>{full(entry.count)}</a>{' '}
                  </span>
                ))}
              </p>
            </details>
          )}
        </div>
        <TableScroll
          label="internal displacement by country"
          className="scroll displacement-table"
          onPointerLeave={() => hover(undefined)}
          resetOn={rank.key + year + cause + measure + rate + hazard}
        >
          <table aria-label={title + ' · internal displacement'}>
            <thead>
              <tr>
                <th>{rank.heading('name', 'Country', true)}</th>
                <th>{rank.heading(rate ? 'number' : 'value', kind)}</th>
                <th>{rank.heading(rate ? 'value' : 'rate', '/1,000')}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr
                  key={row.id}
                  className={row.id === id ? 'selected' : ''}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') hover(row.id)
                  }}
                >
                  <th scope="row">
                    <button
                      type="button"
                      className="migration-back"
                      onClick={() => choose(row.id)}
                      aria-pressed={row.id === id}
                      onFocus={() => hover(row.id)}
                      onBlur={() => hover(undefined)}
                    >
                      {row.name}
                    </button>
                  </th>
                  <td>
                    <a className={rate ? '' : 'strong'} href={href}>
                      {full(row.count)}
                    </a>
                  </td>
                  <td>
                    {row.normalized == null ? (
                      '—'
                    ) : (
                      <a
                        className={rate ? 'strong' : ''}
                        href={populationLink({ id: row.id, year })}
                        title={full(row.count) + ' ÷ ' + full(row.population) + ' × 1,000'}
                      >
                        {internalText({ value: row.normalized, rate: true })}
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!mapped.length && <p className="soc-caption">No matching reports for {year}.</p>}
        </TableScroll>
      </div>
    </>
  )
}

function LocalHistory({ view }: { view: View }) {
  const { data, filter, name, id, years } = view
  const { hazard, year, measure, rate } = filter
  const lines = hazard
    ? (hazard === 'all' ? ['all'] : [hazard, 'all']).map((key) => ({
        label: hazards[key as Hazard],
        values: years.map(
          (date) => annualCell({ id, data, filter: { ...filter, year: date, hazard: key as Hazard } }).value,
        ),
        href: archiveUrl,
      }))
    : (['conflict', 'disaster'] as const).map((cause) => ({
        label: cause === 'conflict' ? 'Conflict & violence' : 'Disasters',
        values: years.map((date) => annualCell({ id, data, filter: { ...filter, year: date, cause } }).value),
        href: internalData.csv,
      }))
  const kind = measure === 'moves' ? 'Moves during year' : 'People at year-end'
  const exposure = hazardLink({ id, filter })
  return (
    <div className="migration-history">
      <div className="soc-row">
        <h3>
          {name} · {kind}
        </h3>
        <div className="migration-links">
          {published.includes('conflict') && (
            <a href={chapterPath({ key: 'conflict', id }) + '&year=' + year}>Conflict · {year} →</a>
          )}
          {published.includes('climate') && (
            <a href={chapterPath({ key: 'climate', id }) + '&year=' + year}>Climate · {year} →</a>
          )}
          {exposure && published.includes('exposure') && <a href={exposure.href}>{exposure.label} →</a>}
          {id === 'LBN' && published.includes('lebanon') && (
            <a href={lebanonLink({ year, section: 'residents' })}>Lebanon · Residents →</a>
          )}
        </div>
      </div>
      <Series
        key={id + measure + hazard}
        lines={lines}
        year={year}
        years={years}
        title={name + ' · ' + kind}
        unit={rate ? 'Per 1,000 residents' : measure === 'moves' ? 'Moves' : 'People'}
        select={change}
        zero
        format={(value, full) => internalText({ value, rate, full })}
      />
      {id === 'LBN' && filter.cause === 'conflict' && <LebanonDisplacement />}
      <Hazards view={view} />
    </div>
  )
}

export default function Displacement(desk: DeskProps) {
  const result = useData<InternalIndex>('displacement')
  const query = useQuery()
  if (!result.data)
    return (
      <section className="displacement" id="displacement">
        <Waiting {...result} label="internal displacement" />
      </section>
    )
  const data = result.data
  const filter = displacementFilter(query)
  const years = data.years.filter((yr) => !filter.hazard || yr <= 2024)
  const view = { ...desk, data, filter, name: desk.countries.find((c) => c.id === desk.id)?.name ?? desk.id, years }
  return (
    <section className="displacement" id="displacement">
      <AnnualMap view={view} />
      <LocalHistory view={view} />
      <p className="soc-credit">
        <a href={internalData.producer}>Internal Displacement Monitoring Centre · GIDD</a> ·{' '}
        <a href={internalData.terms}>Terms</a> · <a href={internalData.license}>CC BY 3.0 IGO</a>. Unrounded estimates
        regrouped here.{' '}
        {filter.hazard ? (
          <>
            <a href={internalData.events}>HDX archive · CC BY</a> · <a href={archiveUrl}>Disaster workbook ↓</a>
          </>
        ) : (
          <>
            <a href={internalData.release}>27 Oct 2026 snapshot via Our World in Data</a> ·{' '}
            <a href={internalData.csv}>CSV ↓</a>
          </>
        )}{' '}
        · <a href={internalData.revisions}>Historical revisions</a> · Population rates calculated with{' '}
        <a href={internalData.population}>World Bank WDI</a>, 16 Dec 2026.
      </p>
    </section>
  )
}
