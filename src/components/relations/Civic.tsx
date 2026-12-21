import { useState, type ReactNode } from 'react'
import { useRanking } from '../useRanking.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { dateLabel } from '../../model/relations/politics.ts'
import { mapScale } from '../../model/map-scale.ts'
import {
  answer,
  groups,
  groupKeys,
  questionAt,
  responses,
  sampleFor,
  studyAt,
  studyNames,
  valueGroup,
  values,
  valuesSources,
  type Sample,
  type Study,
  type ValueKey,
  type ValuesBook,
} from '../../model/relations/values.ts'
import { Loading, RankedMap } from './Common.tsx'
import { count, decimal, param, stringChoice, update, useFile } from './hooks.ts'
import './civic.css'

const format = (n?: number | null) => (n != null ? decimal(n) + '%' : '—')
const yr = (s: Sample) => Number(s.end.slice(0, 4))
const period = (s: Sample) =>
  s.start.slice(0, 4) === s.end.slice(0, 4) ? String(yr(s)) : s.start.slice(0, 4) + '–' + s.end.slice(2, 4)
const serial = (s: Sample) => s.place + s.source
const regions: Record<string, string> = { GBN: 'Great Britain', NIR: 'Northern Ireland' }

type AnswerRow = {
  id: string
  text: string
  first?: number | null
  second?: number | null
  url?: string
  other?: string
  active: boolean
  pick?: () => void
}
function Pairs({
  rows,
  first,
  second,
  heading,
}: {
  rows: AnswerRow[]
  first: string
  second?: string
  heading: string
}) {
  const rank = useRanking('source')
  const ordered = rank.sort(rows, { name: (r) => r.text, first: (r) => r.first, second: (r) => r.second })
  return (
    <div className="scroll">
      <table className="rl-table civic-table">
        <thead>
          <tr>
            <th>{rank.heading('name', heading, true)}</th>
            <th className="civic-scale">
              <div>
                <span>0</span>
                <span>50</span>
                <span>100%</span>
              </div>
            </th>
            <th className="rl-num">{rank.heading('first', first)}</th>
            {second && <th className="rl-num">{rank.heading('second', second)}</th>}
          </tr>
        </thead>
        <tbody>
          {ordered.map((row) => (
            <tr key={row.id} className={row.active ? 'selected' : ''}>
              <th scope="row">
                {row.pick ? (
                  <button className="rl-link" type="button" onClick={row.pick} aria-pressed={row.active}>
                    {row.text}
                  </button>
                ) : (
                  row.text
                )}
              </th>
              <td>
                <span className="civic-bars" aria-hidden="true">
                  {row.first != null && <b style={{ width: row.first + '%' }} />}
                  {second && row.second != null && <i style={{ width: row.second + '%' }} />}
                </span>
              </td>
              <td className="rl-num">{row.first != null ? <a href={row.url}>{format(row.first)}</a> : '—'}</td>
              {second && (
                <td className="rl-num">{row.second != null ? <a href={row.other}>{format(row.second)}</a> : '—'}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SampleNote({ sample, name, secondary = false }: { sample: Sample; name: string; secondary?: boolean }) {
  return (
    <span className={secondary ? 'civic-note second' : 'civic-note'}>
      <strong>{name}</strong> ·{' '}
      <a href={valuesSources.documentation + '#page=' + sample.page}>
        {sample.source} · {dateLabel(sample.start)} – {dateLabel(sample.end)}
      </a>{' '}
      · <a href={studyAt({ sample, key: 'people' })}>Base {count(sample.total)}</a>
    </span>
  )
}

function Breakdown({
  book,
  id,
  chosen,
  sample,
  label,
  measure,
  pick,
}: {
  book: ValuesBook
  id: string
  chosen: string
  sample: Sample
  label: (id: string) => string
  measure: ValueKey
  pick: (key: ValueKey) => void
}) {
  const [compared, set] = useState(() => ({ id, place: param('peer'), wave: param('peerStudy') }))
  const options = Object.values(book.places)
    .flat()
    .filter((s) => serial(s) !== serial(sample))
    .sort((a, b) => label(a.place).localeCompare(label(b.place)))
  const selected = compared.id === id ? compared.place : ''
  const requested = selected || (id === 'FRA' || id === 'LBN' ? 'CHE' : id === 'CHE' ? 'LBN' : '')
  const peer =
    options.find((s) => s.place === requested && s.source === compared.wave) ??
    options.find((s) => s.place === requested)
  const [group, kind, , , title] = values[measure]
  const first = answer({ sample, key: measure })
  const second = answer({ sample: peer, key: measure })
  const pairNames = {
    first: peer?.place === chosen ? sample.source : chosen,
    second: peer?.place === chosen ? peer.source : peer?.place,
  }
  const items = valueGroup(group).map((key) => ({
    id: key,
    text: values[key][3],
    first: answer({ sample, key })?.value,
    second: answer({ sample: peer, key })?.value,
    url: studyAt({ sample, key }),
    other: studyAt({ sample: peer, key }),
    active: key === measure,
    pick: () => pick(key),
  }))
  const rows =
    (first ?? second)?.rows.map((entry, i) => ({
      id: entry.label,
      text: entry.label,
      first: first?.rows[i].value,
      second: second?.rows[i].value,
      active: entry.counts,
      url: studyAt({ sample, key: measure }),
      other: studyAt({ sample: peer, key: measure }),
    })) ?? []
  return (
    <section className="civic-section">
      <div className="rl-heading">
        <h3>{groups[group]}</h3>
        <div className="rl-options">
          <label>
            Compare with
            <select
              value={peer ? serial(peer) : 'none'}
              onChange={(event) => {
                const next = options.find((s) => serial(s) === event.target.value)
                set({ id, place: next?.place ?? 'none', wave: next?.source ?? '' })
                update({ peer: next?.place ?? 'none', peerStudy: next?.source ?? null })
              }}
            >
              <option value="none">No comparison</option>
              {options.map((s) => (
                <option key={serial(s)} value={serial(s)}>
                  {label(s.place)} · {s.source} {period(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="civic-samples">
        <SampleNote name={label(chosen)} sample={sample} />
        {peer && <SampleNote name={label(peer.place)} sample={peer} secondary />}
      </div>
      <div className="rl-pair">
        <div>
          <Pairs rows={items} {...pairNames} heading="Measure" key={group} />
          <p className="rl-smallsub">
            {group === 'trust'
              ? '“Most people” is a choice between trust and caution. The other questions have four levels of trust. People of another faith or nationality are the subject of the question.'
              : group === 'membership'
                ? 'EVS asks which groups people belong to. WVS includes active and inactive members. A person can belong to several groups.'
                : group === 'action'
                  ? 'Interest is a separate attitude. Participation refers to actions ever taken. The demonstration item specifies lawful or peaceful events.'
                  : group === 'systems'
                    ? 'Each system is rated independently. An unchecked leader can bypass parliament and elections. Leadership by gender is a separate question.'
                    : 'Each institution has a four-point confidence scale. The OECD survey uses a different question and scale.'}
          </p>
        </div>
        <div>
          {rows.length ? (
            <Pairs rows={rows} {...pairNames} heading="Answer" key={kind} />
          ) : (
            <p className="sub">No response breakdown available for this question.</p>
          )}
          <p className="rl-smallsub">
            <a href={questionAt({ book, key: measure })}>{title}</a> · Shaded answers count towards the mapped share.
            The denominator includes nonresponse. Rounding can affect totals.
          </p>
        </div>
      </div>
    </section>
  )
}

export function Civic({
  id,
  countries,
  choose,
  measure,
  pick,
  controls,
}: DeskProps & {
  measure: ValueKey
  pick: (key: ValueKey) => void
  controls: ReactNode
}) {
  const [study, setStudy] = useState(() =>
    stringChoice<Study>({ key: 'study', allowed: ['EVS', 'WVS', 'latest'], initial: 'latest' }),
  )
  const [uk, region] = useState(() => stringChoice({ key: 'region', allowed: ['GBN', 'NIR'] as const, initial: 'GBN' }))
  const req = useFile<ValuesBook>('/atlas/relations/values.json')
  const book = req.data
  const head = (
    <div className="rl-heading">
      <h2>Trust and participation</h2>
      <div className="rl-options civic-controls">
        {controls}
        <select
          aria-label="Survey coverage"
          value={study}
          onChange={(e) => {
            const next = e.target.value as Study
            setStudy(next)
            update({ study: next === 'latest' ? null : next })
          }}
        >
          {Object.entries(studyNames).map(([v, text]) => (
            <option key={v} value={v}>
              {text}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
  if (!book)
    return (
      <>
        {head}
        <Loading what="survey tables" request={req} />
      </>
    )
  const names: Record<string, string> = Object.fromEntries(countries.map((c) => [c.id, c.name]))
  const label = (code: string) => regions[code] ?? names[code] ?? code
  const chosen = id === 'GBR' ? uk : id
  const at = (code: string) => sampleFor({ book, id: code, study })
  const sample = at(chosen)
  const value = answer({ sample, key: measure })?.value
  const years: Record<string, number> = {}
  const marks = countries.map((c) => {
    const row = at(c.id)
    const v = answer({ sample: row, key: measure })?.value
    if (row) years[c.id] = yr(row)
    return {
      ...c,
      value: v,
      label: format(v),
      detail: row
        ? row.source + ' · ' + period(row)
        : c.id === 'GBR'
          ? 'Separate surveys for Great Britain and Northern Ireland'
          : '',
    }
  })
  const [, kind, , , title] = values[measure]
  const scale = mapScale({
    values: marks.flatMap((m) => (m.value == null ? [] : [m.value])),
    unit: '% of weighted responses',
  })
  return (
    <>
      {head}
      <p className="sub">
        <strong className="civic-title-mobile">{title}</strong>
        {responses[kind].rule} · <a href={questionAt({ book, key: measure })}>EVS/WVS</a> · Final fieldwork year shown
      </p>
      <RankedMap
        id={id}
        choose={choose}
        title={title}
        marks={marks}
        scale={scale}
        valueTitle="Share"
        secondary={{ name: 'Year', values: years }}
        caption={
          <>
            {id === 'GBR' && (
              <div className="rl-options">
                <label>
                  Separate samples
                  <select
                    value={uk}
                    onChange={(event) => {
                      const code = event.target.value as 'GBN' | 'NIR'
                      region(code)
                      update({ region: code })
                    }}
                  >
                    <option value="GBN">Great Britain</option>
                    <option value="NIR">Northern Ireland</option>
                  </select>
                </label>
              </div>
            )}
            <p className="rl-selected">
              <strong>{label(chosen)}</strong>
              {sample ? (
                <>
                  {' '}
                  · {sample.source} {period(sample)} ·{' '}
                  {value != null ? (
                    <a href={studyAt({ sample, key: measure })}>
                      <b>{format(value)}</b>
                    </a>
                  ) : (
                    'No published response'
                  )}
                </>
              ) : (
                ' · No sample in this selection'
              )}
            </p>
          </>
        }
      />
      <nav className="civic-nav" aria-label="Survey topics">
        {groupKeys.map((key) => (
          <button
            type="button"
            key={key}
            className="rl-link"
            aria-pressed={values[measure][0] === key}
            onClick={() => pick(valueGroup(key)[0])}
          >
            {groups[key]}
          </button>
        ))}
      </nav>
      {sample && (
        <Breakdown book={book} id={id} chosen={chosen} sample={sample} label={label} measure={measure} pick={pick} />
      )}
      <details className="civic-method">
        <summary>Survey samples, questions and sources</summary>
        <p>
          EVS/WVS (2024).{' '}
          <a href={valuesSources.source}>
            European Values Study and World Values Survey, Joint EVS/WVS 2017–2022 Dataset
          </a>{' '}
          · Variable Report, June 2024, v5. GESIS Data Archive, Cologne and JD Systems Institute, Madrid.{' '}
          <a href={valuesSources.documentation}>Documentation</a> · <a href={valuesSources.tables}>Tables</a> ·{' '}
          <a href={valuesSources.attribution}>Source archive</a>.
        </p>
        <p>
          The map uses the sample ending last in each place, or only the selected study. Choose another sample in the
          comparison. Great Britain and Northern Ireland appear separately. India’s fieldwork was in{' '}
          <a href={valuesSources.documentation + '#page=10'}>June and July 2023</a>.
        </p>
        <p>
          Percentages use each study’s <a href={valuesSources.documentation + '#page=19'}>demographic weights</a>. A
          base is the weighted total printed in the table. The{' '}
          <a href={valuesSources.documentation + '#page=12'}>target population</a> is generally adults in private
          households. Age limits, translations, interview modes and dates vary. Small differences may reflect sampling
          error. A dash in the response table means no percentage was printed.
        </p>
      </details>
    </>
  )
}
