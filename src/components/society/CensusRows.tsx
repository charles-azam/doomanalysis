import { archiveRoot } from '../../model/society/affiliation.ts'
import { censusHistory, censusValue, type CensusMatch, type CensusUnit } from '../../model/society/censusRows.ts'
import {
  countLabel,
  reportLabel,
  unTable,
  type CensusRecord,
  type CensusSources,
  type Topic,
} from '../../model/society/communities.ts'
import type { Mark } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import { updateQuery } from './useData.ts'
import TableScroll from './TableScroll.tsx'
import './censusRows.css'

type Match = Mark & { reading: CensusMatch }
type Selection = { topic: Topic; label: string; unit: CensusUnit }
type Choice = { id: string; select: (id: string) => void; show: (id?: string) => void }

export function CensusUnits({ unit }: { unit: CensusUnit }) {
  return (
    <select
      value={unit}
      aria-label="National table map measure"
      onChange={(event) => updateQuery({ censusUnit: event.target.value })}
    >
      <option value="count">Reported count</option>
      <option value="share">Share of base</option>
      <option value="year">Latest year</option>
    </select>
  )
}

function Values({ item, topic }: { item: Pick<CensusMatch, 'count' | 'base' | 'share'>; topic: Topic }) {
  const { count, base, share } = item
  const url = unTable(topic)
  const cell = (n?: number) =>
    n == null ? (
      '—'
    ) : (
      <a href={url} aria-label={countLabel(n) + ' · Source'} title={countLabel(n)}>
        {censusValue({ value: n, unit: 'count' })}
      </a>
    )
  return (
    <>
      <td>{cell(count)}</td>
      <td>{cell(base)}</td>
      <td>
        {share == null ? (
          '—'
        ) : (
          <a href={url} title={countLabel(count) + ' ÷ ' + countLabel(base)}>
            {censusValue({ value: share, unit: 'share' })}
          </a>
        )}
      </td>
    </>
  )
}

export function MatchCountries({ rows, topic, id, select, show, unit, label }: Selection & Choice & { rows: Match[] }) {
  const rank = useRanking(unit)
  const sorted = rank.sort(rows, {
    name: (r) => r.name,
    count: (r) => r.reading.count,
    year: (r) => r.reading.year,
    base: (r) => r.reading.base,
    share: (r) => r.reading.share,
  })
  return (
    <>
      <TableScroll
        label="places reporting the selected label"
        className="scroll community-list census-matches"
        resetOn={label + rank.key}
        onPointerLeave={() => show()}
      >
        <table aria-label={'Latest returns using the label ' + label}>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Place', true)}</th>
              <th>{rank.heading('year', 'Year')}</th>
              <th>{rank.heading('count', 'Count')}</th>
              <th>{rank.heading('base', 'Base')}</th>
              <th>{rank.heading('share', '% base')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr
                key={row.id}
                className={id === row.id ? 'selected' : ''}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') show(row.id)
                }}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="census-term"
                    aria-pressed={id === row.id}
                    onClick={() => select(row.id)}
                    onFocus={() => show(row.id)}
                    onBlur={() => show()}
                  >
                    {row.name}
                  </button>
                  <small>{[row.reading.scope, row.reading.caution].filter(Boolean).join(' · ')}</small>
                </th>
                <td>
                  <a href={unTable(topic)}>{row.reading.year}</a>
                </td>
                <Values item={row.reading} topic={topic} />
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-credit">Whole area · Both sexes · Each row uses that source’s own population and question.</p>
      <details className="soc-notes">
        <summary>Matching rules & omitted shares</summary>
        <p>
          Only identical labels in the latest return for each place. The wording can refer to different populations.
          Selecting a place opens its source notes. No gaps are filled from other dates. Fiji has two different
          population definitions in its latest ethnicity return.
        </p>
        <p>
          Count uses the published row. The map omits household counts and competing editions. Share divides the row by
          the reported base. We omit it for overlapping or partial totals beyond 0.5%, documented multiple answers and
          missing or disputed denominators. The country table retains the original rows.
        </p>
      </details>
    </>
  )
}

export function MatchDates({
  reports,
  id,
  topic,
  label,
  selected,
}: {
  reports: CensusRecord[]
  id: string
  topic: Topic
  label: string
  selected: string
}) {
  const rank = useRanking('year')
  const rows = censusHistory({ reports, id, topic, label })
  if (rows.length < 2 || rows.every((row) => row.caution === 'No exact row')) return null
  const sorted = rank.sort(rows, {
    year: (r) => r.report.year,
    count: (r) => r.count,
    base: (r) => r.base,
    share: (r) => r.share,
  })
  return (
    <div className="census-history">
      <p className="soc-caption">
        <b>{label}</b> · All areas · Both sexes
      </p>
      <div className="scroll community-list census-matches">
        <table aria-label={label + ' across census returns'}>
          <thead>
            <tr>
              <th>{rank.heading('year', 'Return')}</th>
              <th>{rank.heading('count', 'Count')}</th>
              <th>{rank.heading('base', 'Base')}</th>
              <th>{rank.heading('share', '% base')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.report.code} className={selected === r.report.code ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="census-term"
                    aria-pressed={selected === r.report.code}
                    onClick={() =>
                      updateQuery({
                        year: r.report.year,
                        edition: r.report.code,
                        area: null,
                        sex: null,
                        topic,
                        first: 'census',
                      })
                    }
                  >
                    {reportLabel({ report: r.report, reports })}
                  </button>
                  <small>{[r.scope, r.caution].filter(Boolean).join(' · ')}</small>
                </th>
                <Values topic={topic} item={r} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="soc-credit">Definitions and boundaries can change between returns.</p>
    </div>
  )
}

export function ArchivedField({ id, topic, sources }: { id: string; topic: Topic; sources: CensusSources }) {
  if (topic === 'religion') return null
  const fields = sources?.countries[id]?.[topic]
  if (!fields?.length) return null
  return (
    <div className="census-sources">
      {fields.map((item) => (
        <p className="soc-credit" key={item.url}>
          <a href={archiveRoot + '/blob/' + sources.version + '/' + item.url}>
            {item.territory && item.territory + ' · '}World Factbook · {item.question} ↗
          </a>
          {' · '}
          {item.date ?? 'No overall reference year'}
        </p>
      ))}
    </div>
  )
}
