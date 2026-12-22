import TableScroll from './TableScroll.tsx'
import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import { figure, share } from '../../model/society/figures.ts'
import {
  areas,
  availableTopics,
  countLabel,
  kindOfReport,
  latestScale,
  reportFor,
  reportLabel,
  sexes,
  tableFacts,
  topics,
  topicNames,
  unDownload,
  unTable,
  type CensusIndex,
  type CensusRecord,
  type CountryCensus,
  type Topic,
} from '../../model/society/communities.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Waiting } from './Series.tsx'

type Slice = NonNullable<ReturnType<typeof reportFor>>
const clearScope = { year: null, edition: null, area: null, sex: null }

function Notes({ report, codes }: { report: CensusRecord; codes: number[] }) {
  if (!codes.length) return null
  return (
    <details className="source-notes">
      <summary>UN notes {codes.join(', ')}</summary>
      {codes.map((code) => (
        <p key={code}>
          <b>{code}</b> {report.notes[code]}
        </p>
      ))}
    </details>
  )
}

function Distribution({
  id,
  topic,
  current,
  labels,
  label,
}: {
  id: string
  topic: Topic
  current: Slice
  labels: Map<string, number>
  label: string
}) {
  const [filter, search] = useState('')
  const { group, report, slice } = current
  const facts = tableFacts({ group, id, topic, year: report.year })
  const rank = useRanking()
  const matches = group.rows.filter(([name]) => name.toLowerCase().includes(filter.trim().toLowerCase()))
  const sorted = rank.sort(matches, { name: (r) => r[0], value: (r) => r[1], share: (r) => r[1] })
  const href = unTable(topic)
  const notes = [...group.notes, ...(group.basis?.[3] ?? [])]
  const residual = facts.note && facts.coverage != null
  const mixed = report.editions.length > 1
  return (
    <>
      <p className="soc-caption">
        <a href={href}>{report.date}</a> · {kindOfReport({ report })}
        {report.status !== 'Final figure, complete' && ' · ' + report.status}
        {facts.total != null && (
          <>
            {' '}
            · Base{' '}
            <a href={href} title={String(facts.total)}>
              {countLabel(facts.total)}
            </a>
            {facts.household ? ' households' : ''}
          </>
        )}
      </p>
      {facts.note && (
        <p className="soc-caption">
          {residual && <>Rows sum to {figure({ value: facts.coverage, decimals: 1, suffix: '%' })} of base. </>}
          {facts.note}
        </p>
      )}
      {notes.length > 0 && <Notes report={report} codes={notes} />}
      {group.rows.length > 16 && (
        <input
          type="search"
          aria-label="Filter census rows"
          placeholder={'Find among ' + group.rows.length + ' labels'}
          value={filter}
          onChange={(e) => search(e.target.value)}
        />
      )}
      <TableScroll
        label="census categories"
        className="scroll community-list census-list"
        key={rank.key + filter + label}
      >
        <table aria-label={report.place + ', ' + topicNames[topic] + ', ' + report.year}>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Label', true)}</th>
              <th>{rank.heading('value', 'Count')}</th>
              {facts.denominator != null && <th>{rank.heading('share', '% base')}</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map(([name, value, edition, footnotes], i) => {
              const percent = share({ count: value, total: facts.denominator })
              const matching = labels.get(name) ?? 0
              const active = name === label
              const sourceTitle = value.toLocaleString('en-US', { maximumFractionDigits: 9 }) + ' · UNdata · ' + edition
              return (
                <tr key={name + i} className={active ? 'selected' : ''}>
                  <th scope="row">
                    {matching > 1 && slice === '00' ? (
                      <button
                        type="button"
                        className="census-term"
                        aria-pressed={active}
                        title={'Show the ' + matching + ' latest returns using this exact label'}
                        onClick={() => updateQuery({ label: active ? null : name, topic, first: 'census' })}
                      >
                        {name}
                        <sup>{matching}</sup>
                      </button>
                    ) : (
                      name
                    )}
                    {mixed && <small> · {edition}</small>}
                    <Notes report={report} codes={footnotes} />
                  </th>
                  <td>
                    <a href={href} title={sourceTitle}>
                      {countLabel(value)}
                    </a>
                  </td>
                  {percent != null && (
                    <td className="census-pct">
                      <i aria-hidden="true" style={{ width: percent + '%' }} />
                      <a href={href} title={countLabel(value) + ' ÷ ' + countLabel(facts.denominator)}>
                        {figure({ value: percent, decimals: 2, suffix: '%' })}
                      </a>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
        {!matches.length && (
          <p className="soc-caption">{filter ? 'No matching labels.' : 'No categories in this slice.'}</p>
        )}
      </TableScroll>
      <p className="soc-credit">
        {report.place} · <a href={href}>UNdata</a> · Source {mixed ? 'years' : 'year'} {report.editions.join(' & ')}
        {group.rows.some(([, n]) => !Number.isInteger(n)) && ' · Fractional estimates rounded for display'}
      </p>
    </>
  )
}

function Report({
  reports,
  id,
  topic,
  label,
  labels,
}: {
  reports: CensusRecord[]
  id: string
  topic: Topic
  label: string
  labels: Map<string, number>
}) {
  const query = useQuery()
  const current = reportFor({ reports, query })
  if (!current) return null
  const { report, slice } = current
  const options = Object.keys(report.groups).sort()
  const dates = reports.length > 1
  return (
    <>
      {(dates || options.length > 1) && (
        <div className="community-options">
          {dates && (
            <select
              aria-label="Census year and edition"
              value={report.code}
              onChange={(e) => {
                const entry = reports.find((r) => r.code === e.target.value)
                if (entry) updateQuery({ year: entry.year, edition: entry.code, topic, first: 'census' })
              }}
            >
              {reports.map((r) => (
                <option key={r.code} value={r.code}>
                  {reportLabel({ report: r, reports })}
                </option>
              ))}
            </select>
          )}
          {options.length > 1 && (
            <select
              aria-label="Census area and sex"
              value={slice}
              onChange={(e) => {
                const [a, s] = e.target.value
                updateQuery({
                  area: a === '0' ? null : areas[Number(a)].toLowerCase(),
                  sex: s === '0' ? null : sexes[Number(s)].toLowerCase(),
                  topic,
                  first: 'census',
                })
              }}
            >
              {options.map((key) => (
                <option value={key} key={key}>
                  {areas[Number(key[0])]} · {sexes[Number(key[1])].toLowerCase()}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      <Distribution key={report.code + slice} current={current} id={id} topic={topic} labels={labels} label={label} />
    </>
  )
}

function TermFilter({ labels, label, topic }: { labels: Map<string, number>; label: string; topic: Topic }) {
  const repeated = [...labels.entries()]
    .filter(([name, n]) => n > 1 || name === label)
    .sort((a, b) => a[0].localeCompare(b[0], 'en'))
  return (
    <select
      className="census-filter"
      aria-label="Find an exact label in the latest national tables"
      value={label}
      onChange={(e) => updateQuery({ topic, label: e.target.value, first: 'census' })}
    >
      <option value="">All labels</option>
      {repeated.map(([name, n]) => (
        <option key={name} value={name}>
          {name} · {n}
        </option>
      ))}
    </select>
  )
}

export default function Census({ desk, index }: { desk: DeskProps; index: CensusIndex }) {
  const query = useQuery()
  const { id, countries } = desk
  const { topic, label, labels } = availableTopics({ index, id, query })
  const country = countries.find((c) => c.id === id)?.name ?? id
  const local = index[id]
  const file = useData<CountryCensus>(local ? 'census/' + id : undefined)
  const reports = file.data?.[topic]
  const year = local?.[topic]?.dates[0]
  const [preview, show] = useState<string>()
  const select = (next: string) => {
    if (next === id) return
    desk.choose(next)
    updateQuery({ ...clearScope, topic, first: 'census' })
  }
  const marks: Mark[] = countries.map((country) => {
    const data = index[country.id]?.[topic]
    const match = data && (!label || data.labels.includes(label))
    return {
      ...country,
      value: match ? data.dates[0] : undefined,
      label: match ? String(data.dates[0]) : data ? 'No matching label' : 'No return',
      detail: data ? data.labels.length + ' labels · ' + data.dates.join(' · ') : undefined,
    }
  })
  const list = marks.filter((m) => m.value != null)
  const changeTopic = (topic: string) => updateQuery({ ...clearScope, topic, label: null, first: 'census' })
  return (
    <section id="census" className="community-block">
      <div className="soc-row">
        <h2>National tables</h2>
        <div className="community-options">
          <select aria-label="National table subject" value={topic} onChange={(e) => changeTopic(e.target.value)}>
            {topics.map((item) => (
              <option key={item} value={item}>
                {topicNames[item]} · {Object.values(index).filter((p) => p[item]).length} places
              </option>
            ))}
          </select>
          <TermFilter label={label} labels={labels} topic={topic} />
        </div>
      </div>
      <p className="sub">
        <a href={unTable(topic)}>UN Statistics Division</a> · Latest census or survey year · {list.length} of{' '}
        {countries.length} places
        {label && (
          <>
            {' '}
            with “{label}”{' '}
            <button type="button" className="census-term" onClick={() => updateQuery({ label: null })}>
              Clear
            </button>
          </>
        )}
      </p>
      <div className="census-columns">
        <div>
          <AtlasMap
            marks={marks}
            title={topicNames[topic] + ' · latest year in UNdata'}
            scale={latestScale()}
            interactive
            chosen={id}
            onPick={select}
            preview={preview}
          />
          <p className="soc-caption">
            {label
              ? 'Grey includes places without this exact wording. A missing label cannot establish a zero count.'
              : 'Superscripts count places using that exact label in their latest return. Select a label to find them.'}
          </p>
          <details className="soc-notes" open={Boolean(label)}>
            <summary>
              {label ? 'Places reporting “' + label + '”' : 'Browse by place and year'} · {list.length}
            </summary>
            <TableScroll
              label="countries with census records"
              className="scroll census-places"
              onPointerLeave={() => show(undefined)}
            >
              {list.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => select(m.id)}
                  aria-pressed={id === m.id}
                  onPointerEnter={() => show(m.id)}
                  onFocus={() => show(m.id)}
                  onBlur={() => show(undefined)}
                >
                  <span>{m.name}</span>
                  <small>{m.label}</small>
                </button>
              ))}
            </TableScroll>
          </details>
          <p className="soc-credit">
            Survey populations and questions vary.{' '}
            {topic === 'ethnicity'
              ? 'National terms include ancestry, race and citizenship.'
              : topic === 'language'
                ? 'Questions can cover language at home, mother tongue, literacy or languages spoken.'
                : 'Affiliation can be reported by respondents or recorded in a register.'}{' '}
            Source labels retain historical wording. <a href={unDownload(topic)}>Source table ↓</a> ·{' '}
            <a href="https://unstats.un.org/unsd/demographic-social/Standards-and-Methods/files/Principles_and_Recommendations/Population-and-Housing-Censuses/Series_M67rev3-E.pdf#page=220">
              UN census guidance
            </a>
          </p>
        </div>
        <div className="census-country">
          <h3>
            {country} · {topicNames[topic]}
          </h3>
          {year && !file.data ? (
            <Waiting {...file} label={country + ' census tables'} />
          ) : reports ? (
            <Report key={id + topic} reports={reports} id={id} topic={topic} label={label} labels={labels} />
          ) : (
            <p className="soc-caption">
              No {topicNames[topic].toLowerCase()} table for {country} in this UN release.
            </p>
          )}
          {local && topics.some((t) => t !== topic && local[t]) && (
            <div className="census-also">
              {topics
                .filter((t) => t !== topic && local[t])
                .map((t) => (
                  <button type="button" className="census-term" key={t} onClick={() => changeTopic(t)}>
                    {topicNames[t]} · {local[t]?.dates[0]}
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
