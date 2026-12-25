import TableScroll from './TableScroll.tsx'
import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import { faithNames, type NamedFaith, type Faith } from '../../data/atlas/society/affiliation.ts'
import {
  archiveRoot,
  archiveCredit,
  dates,
  faithFilter,
  faithScale,
  labelNotes,
  subtotal,
  type Affiliations,
  type Profile,
  type FaithFilter,
  type Subtotal,
} from '../../model/society/affiliation.ts'
import { countLabel, unTable } from '../../model/society/communities.ts'
import { figure } from '../../model/society/figures.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Waiting } from './Series.tsx'
import './affiliation.css'

const filters = (options: Record<string, string | number | null>) => updateQuery({ ...options, first: 'affiliation' })
const percent = (value?: number) => figure({ value, decimals: 2, suffix: '%' })
const label = (s: Subtotal, counts: boolean) => (s.value == null ? '—' : counts ? countLabel(s.count) : percent(s.pct))
type Place = Mark & { profile?: Profile; result: Subtotal }

function ProfileRows({ place, filter }: { place: Place; filter: FaithFilter }) {
  const rank = useRanking()
  const { profile, result } = place
  const census = filter.source === 'un'
  if (!profile?.rows.length) return null
  const { base, href } = profile
  const sorted = rank.sort(profile.rows, { name: (r) => r.name, value: (r) => r.count ?? r.pct, count: (r) => r.count })
  return (
    <TableScroll label="reported categories" className="scroll community-list faith-rows" resetOn={rank.key}>
      <table aria-label={place.name + ' · reported categories'}>
        <thead>
          <tr>
            <th>{rank.heading('name', 'Source label', true)}</th>
            {census && <th>{rank.heading('count', 'People')}</th>}
            {(!census || base != null) && <th>{rank.heading('value', 'Share')}</th>}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, i) => {
            const active = result.selected.includes(r)
            const key = r.faith
            return (
              <tr key={r.name + i} className={active ? 'selected' : ''}>
                <th scope="row">
                  {key ? (
                    <button
                      type="button"
                      className="census-term"
                      title={'Map ' + faithNames[key] + ' rows'}
                      aria-pressed={key === filter.faith}
                      onClick={() => filters({ faith: key === filter.faith ? 'largest' : key })}
                    >
                      {r.name}
                    </button>
                  ) : (
                    r.name
                  )}
                </th>
                {census && (
                  <td>
                    <a href={href} title={String(r.count)}>
                      {countLabel(r.count)}
                    </a>
                  </td>
                )}
                {(!census || base != null) && (
                  <td className="census-pct">
                    {r.pct != null && <i aria-hidden="true" style={{ width: r.pct + '%' }} />}
                    <a
                      href={href}
                      title={base ? countLabel(r.count) + ' ÷ ' + countLabel(base) : 'The World Factbook · Religions'}
                    >
                      {r.bounded ?? percent(r.pct)}
                    </a>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </TableScroll>
  )
}

function Local({ place, filter, other }: { place: Place; filter: FaithFilter; other?: Profile }) {
  const { result, profile } = place
  const { selected } = result
  const census = filter.source === 'un'
  const { base, scope, href } = profile ?? {}
  const math = selected.map((row) => (census ? countLabel(row.count) : percent(row.pct))).join(' + ')
  return (
    <div className="census-country">
      <h3>
        {place.name}
        {profile?.date && (
          <>
            {' '}
            · <a href={href}>{profile.date}</a>
          </>
        )}
      </h3>
      {base != null && (
        <p className="soc-caption">
          National table · Base <a href={href}>{countLabel(base)}</a>
        </p>
      )}
      {result.reason ? (
        <p className="soc-caption" role="status">
          Unmapped · {result.reason}
        </p>
      ) : (
        <>
          <p className="soc-caption faith-total" role="status">
            <b>{result.name}</b>
            {filter.faith !== 'largest' && selected.length > 1 && ' subtotal'} ·{' '}
            <a href={href}>
              <b>{percent(result.pct)}</b>
              {result.count != null && ' · ' + countLabel(result.count) + ' people'}
            </a>
          </p>
          {selected.length > 1 && selected.length <= 5 && (
            <p className="soc-caption">
              {math}
              {census && ' people'}
            </p>
          )}
          {selected.length > 5 && <p className="soc-caption">{selected.length} highlighted rows</p>}
          {labelNotes({ place: place.id, selected, faith: filter.faith }).map((group) => (
            <p className="soc-caption" key={group.note}>
              {group.note} <a href={group.href}>{group.source}</a>
            </p>
          ))}
        </>
      )}
      <ProfileRows place={place} filter={filter} />
      {scope &&
        (scope.length < 140 ? (
          <p className="soc-caption">{scope}</p>
        ) : (
          <details className="source-notes">
            <summary>Coverage & method</summary>
            <p>{scope}</p>
          </details>
        ))}
      <div className="census-also">
        {href && <a href={href}>{census ? 'UNdata · Table 28' : 'World Factbook · Religions'} ↗</a>}
        {other?.year && (
          <button
            type="button"
            className="census-term"
            onClick={() => filters({ faithSource: census ? 'archive' : 'un' })}
          >
            {census ? 'World Factbook' : 'National table'} · {other.year}
          </button>
        )}
        {place.id === 'LBN' && <a href="#lebanon">Residents & citizens ↓</a>}
        {place.id === 'FRA' && <a href="#france">TeO2 survey ↓</a>}
      </div>
    </div>
  )
}

function Positions({
  places,
  filter,
  select,
  hover,
  id,
}: {
  places: Place[]
  filter: FaithFilter
  select: (id: string) => void
  hover: (id?: string) => void
  id: string
}) {
  const rank = useRanking()
  const mapped = places.filter((p) => p.result.value != null)
  const sorted = rank.sort(mapped, {
    name: (p) => p.name,
    value: (p) => p.result.value,
    year: (p) => p.profile?.year,
    response: (p) => p.result.name,
  })
  const largest = filter.faith === 'largest'
  return (
    <details className="soc-notes">
      <summary>Countries & dates · {mapped.length} mapped</summary>
      <TableScroll
        label="religion map observations"
        className="scroll community-list faith-list"
        onPointerLeave={() => hover()}
        resetOn={rank.key}
      >
        <table aria-label="Mapped places, dates and values">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Place', true)}</th>
              {largest && <th>{rank.heading('response', 'Largest row', true)}</th>}
              <th>{rank.heading('year', 'Year')}</th>
              <th>{rank.heading('value', filter.counts ? 'People' : 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr
                key={row.id}
                className={id === row.id ? 'selected' : ''}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') hover(row.id)
                }}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="census-term"
                    aria-pressed={row.id === id}
                    onClick={() => select(row.id)}
                    onFocus={() => hover(row.id)}
                    onBlur={() => hover()}
                  >
                    {row.name}
                  </button>
                </th>
                {largest && <td>{row.result.name}</td>}
                <td>{row.profile?.year}</td>
                <td>
                  <a href={row.profile?.href}>{label(row.result, filter.counts)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </details>
  )
}

function Method({ data, filter }: { data: Affiliations; filter: FaithFilter }) {
  const census = filter.source === 'un'
  const terms = (faith: NamedFaith) =>
    [
      ...new Set(
        Object.values(data[filter.source]).flatMap((profile) =>
          profile.rows.filter((row) => row.faith === faith).map((row) => row.name),
        ),
      ),
    ].sort((a, b) => a.localeCompare(b, 'en'))
  return (
    <details className="soc-notes">
      <summary>Sources, exclusions & group definitions</summary>
      <p>
        {census ? (
          <>
            Latest national religion table returned to the <a href={unTable('religion')}>UN Statistics Division</a>. All
            areas, both sexes, original total. Some sources restrict age, citizenship or residence. See{' '}
            <a href="#census">National tables</a> for earlier years, breakdowns and footnotes.
          </>
        ) : (
          <>
            <a href={archiveCredit}>CIA · The World Factbook</a>,{' '}
            <a href={archiveRoot + '/tree/' + data.version}>22 January 2026 archive</a> ·{' '}
            <a href={archiveRoot + '/blob/' + data.version + '/LICENSE.md'}>CC0</a>. Fieldwork dates, populations and
            methods vary and are often unspecified. The displayed date is the one attached to the estimate. No
            headcounts are inferred.
          </>
        )}
      </p>
      <p>
        Each map uses one source. The date filter uses the first year of a range. Grey covers missing entries, unmatched
        labels, ranges, conflicting totals and excluded populations. A gap does not mean zero.
      </p>
      <p>
        “Largest reported row” keeps the original categories, including “Other” and nonresponse. Named subtotals add
        selected labels only. They can miss people counted under broader or ambiguous headings.
      </p>
      {census ? (
        <p>
          South Korea and Singapore report a Christian total equal to two subgroups combined. We count the total once.
          We exclude shares without a base, multiple answers and remaining differences above half a percentage point.
        </p>
      ) : (
        <p>
          The archive gives some denominations inside larger groups. We use only the top level, and skip point estimates
          for selections with bounds or ranges. Grouping and punctuation edits are ours.
        </p>
      )}
      {filter.faith !== 'largest' && (
        <p>
          <b>{faithNames[filter.faith]}</b> · {terms(filter.faith).join(' · ')}
        </p>
      )}
    </details>
  )
}

export default function Affiliation(desk: DeskProps) {
  const result = useData<Affiliations>('affiliation')
  const query = useQuery()
  const [preview, hover] = useState<string>()
  if (!result.data)
    return (
      <section className="community-block" id="affiliation">
        <Waiting {...result} label="religious composition" />
      </section>
    )
  const data = result.data
  const filter = faithFilter(query)
  const { source, faith, since, counts } = filter
  const census = source === 'un'
  const places: Place[] = desk.countries.map((country) => {
    const profile = data[source][country.id]
    const result = subtotal({ profile, filter })
    const date = profile?.date
    const summary =
      result.reason ?? result.name + (result.selected.length > 1 ? ' · ' + result.selected.length + ' rows' : '')
    return {
      ...country,
      profile,
      result,
      value: result.value,
      label: counts ? figure({ value: result.value, abbreviated: true }) : percent(result.pct),
      detail: [summary, date].filter(Boolean).join(' · '),
    }
  })
  const current = places.find((p) => p.id === desk.id)
  const count = places.filter((p) => p.value != null).length
  const select = (id: string) => {
    hover(undefined)
    if (id !== desk.id) {
      desk.choose(id)
      filters({})
    }
  }
  return (
    <section id="affiliation" className="community-block affiliation">
      <div className="soc-row">
        <h2>Religious composition</h2>
        <div className="community-options">
          <select
            aria-label="Religion source and units"
            value={census ? (counts ? 'count' : 'un') : 'archive'}
            onChange={(event) =>
              filters({
                faithSource: event.target.value === 'archive' ? 'archive' : 'un',
                faithUnit: event.target.value === 'count' ? 'count' : null,
              })
            }
          >
            <option value="archive">Factbook · %</option>
            <option value="un">UN national tables · %</option>
            <option value="count">UN national tables · people</option>
          </select>
          <select
            aria-label="Religious affiliation"
            value={faith}
            onChange={(event) => filters({ faith: event.target.value })}
          >
            {(Object.keys(faithNames) as Faith[]).map((key) => (
              <option key={key} value={key}>
                {faithNames[key]}
              </option>
            ))}
          </select>
          <select
            aria-label="Earliest religion observation"
            value={since}
            onChange={(event) => filters({ since: event.target.value === '0' ? null : event.target.value })}
          >
            {dates.map((year) => (
              <option key={year} value={year}>
                {year ? 'Since ' + year : 'All dates'}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="sub">
        {census ? (
          <a href={unTable('religion')}>UNdata · Latest national tables</a>
        ) : (
          <a href={archiveRoot + '/tree/' + data.version}>World Factbook · January 2026 archive</a>
        )}
        {' · '}
        {count} of {places.length} places · Different dates & population bases
      </p>
      <div className="census-columns">
        <div>
          <AtlasMap
            marks={places}
            title={faithNames[faith] + ' · ' + (counts ? 'people' : 'percent')}
            scale={faithScale(filter)}
            interactive
            chosen={desk.id}
            onPick={select}
            preview={preview}
          />
          <p className="soc-caption">
            {faith === 'largest'
              ? 'The largest row can be a denomination, a whole religion or a nonresponse category.'
              : 'Only named rows enter each subtotal. Unlisted groups and ranges stay grey.'}
          </p>
          <Positions places={places} filter={filter} id={desk.id} select={select} hover={hover} />
          <Method data={data} filter={filter} />
        </div>
        {current && (
          <Local
            key={current.id + source}
            place={current}
            filter={filter}
            other={data[census ? 'archive' : 'un'][current.id]}
          />
        )}
      </div>
    </section>
  )
}
