import type { ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { politicalSources } from '../../model/relations/politics.ts'
import {
  actions,
  actionNames,
  figure,
  firstSurvey,
  gaps,
  gapNames,
  gapValue,
  isAction,
  isGap,
  isTrust,
  opinionDefinition,
  opinionScale,
  questionTitle,
  response,
  trustNames,
  trustReport,
  waveChoices,
  waves,
  workbook,
  type GapKey,
  type OpinionBook,
  type OpinionKey,
  type Wave,
} from '../../model/relations/opinion.ts'
import { Loading, RankedMap, YearPicker } from './Common.tsx'
import { count, decimal, useFile } from './hooks.ts'
import './opinion.css'

const pct = (v: number) => decimal(v, 2) + '%'
const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + decimal(Math.abs(v), 2)
type SurveyView = {
  book: OpinionBook
  id: string
  name: string
  measure: OpinionKey
  year: number
  pick: (k: OpinionKey) => void
}

function SampleLabel({ book, id, year }: { book: OpinionBook; id: string; year: number }) {
  const sample = book.samples[id]?.[year]
  if (!sample) return null
  return (
    <a href={(year === 2021 ? firstSurvey : trustReport[year]) + '#page=' + sample.page}>
      {sample.field} · {count(sample.count)} surveyed
    </a>
  )
}

function SurveyCell({ book, id, year, measure }: { book: OpinionBook; id: string; year: number; measure: OpinionKey }) {
  const value = response({ wave: book.places[id]?.[year], key: measure })
  return (
    <td className="rl-num">
      {value == null ? (
        '—'
      ) : (
        <a href={workbook({ book, key: measure, year })} title={opinionDefinition(measure) + ' · ' + year}>
          {isGap(measure) ? signed(value) : pct(value)}
        </a>
      )}
    </td>
  )
}
function TrustTable({ book, id, name, measure, year, pick }: SurveyView) {
  const rank = useRanking(String(year))
  const wave = book.places[id]
  const order = rank.sort(trustNames, {
    question: (k) => questionTitle(k),
    '2021': (k) => wave[2021]?.[k],
    '2023': (k) => wave[2023]?.[k],
    '2025': (k) => wave[2025]?.[k],
  })
  return (
    <section className="opinion-series">
      <h3>{name} · Survey responses</h3>
      <p className="sub">
        Share of respondents in each wave · <a href={politicalSources.oecd}>OECD Trust Survey</a>
      </p>
      <div className="scroll">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('question', 'Measure', true)}</th>
              {waves.map((y) => (
                <th key={y} className="rl-num">
                  {rank.heading(String(y), String(y))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {order.map((key) => (
              <tr key={key} className={key === measure ? 'selected' : ''}>
                <th scope="row">
                  <button
                    title={opinionDefinition(key)}
                    className="rl-link"
                    type="button"
                    aria-pressed={key === measure}
                    onClick={() => pick(key)}
                  >
                    {questionTitle(key)}
                  </button>
                </th>
                {waves.map((y) => (
                  <SurveyCell key={y} year={y} book={book} id={id} measure={key} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rl-smallsub">Samples and field periods vary. A dash means no comparable figure in these tables.</p>
    </section>
  )
}

function CompareGroups({ book, id, measure, year, pick }: SurveyView) {
  const rank = useRanking('default')
  const target = book.places[id][year]
  const rows = gapNames
    .filter((key) => waveChoices(key).includes(year))
    .map((key) => ({ key, data: gapValue({ wave: target, key }) }))
    .filter((row) => row.data)
  const ordered = rank.sort(rows, {
    name: (r) => gaps[r.key][0],
    first: (r) => r.data?.first,
    second: (r) => r.data?.second,
    gap: (r) => r.data?.gap,
  })
  const point = (key: GapKey, label: string, value: number, style: string) => (
    <td className={'rl-num ' + style}>
      <span>{label}</span>
      <a href={workbook({ book, key, year })}>{pct(value)}</a>
    </td>
  )
  if (!rows.length) return null
  return (
    <section className="opinion-groups">
      <h3>Trust by group · {year}</h3>
      <p className="sub">National government unless specified · 6–10 on a 0–10 scale</p>
      <div className="scroll">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Group', true)}</th>
              <th className="rl-num">{rank.heading('first', 'A')}</th>
              <th className="opinion-axis">
                <div>
                  <span>0</span>
                  <span>100%</span>
                </div>
              </th>
              <th className="rl-num">{rank.heading('second', 'B')}</th>
              <th className="rl-num">{rank.heading('gap', 'A − B')}</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map(
              ({ key, data }) =>
                data && (
                  <tr key={key} className={key === measure ? 'selected' : ''}>
                    <th scope="row">
                      <button
                        type="button"
                        className="rl-link"
                        title={gaps[key][5]}
                        aria-pressed={measure === key}
                        onClick={() => pick(key)}
                      >
                        {gaps[key][0]}
                      </button>
                    </th>
                    {point(key, data.a, data.first, 'op-first')}
                    <td className="opinion-axis">
                      <div className="opinion-track" aria-hidden="true">
                        <i style={{ left: Math.min(data.first, data.second) + '%', width: Math.abs(data.gap) + '%' }} />
                        <b style={{ left: data.first + '%' }} />
                        <em style={{ left: data.second + '%' }} />
                      </div>
                    </td>
                    {point(key, data.b, data.second, 'op-second')}
                    <td className="rl-num">
                      <a href={workbook({ book, key, year })}>{signed(data.gap)}</a>
                    </td>
                  </tr>
                ),
            )}
          </tbody>
        </table>
      </div>
      <p className="rl-smallsub">
        A minus B in percentage points. The groups can differ in age, income and other characteristics.
      </p>
      {isGap(measure) && (
        <p className="rl-smallsub">
          <a href={figure({ book, key: measure, year })}>{gaps[measure][0]}</a> · {gaps[measure][5]}
        </p>
      )}
      {isGap(measure) && waveChoices(measure).length > 1 && (
        <p className="rl-smallsub">
          Gap by wave
          {waveChoices(measure).map((y) => {
            const v = response({ wave: book.places[id][y], key: measure })
            return (
              <span key={y}>
                {' '}
                · {y} {v == null ? '—' : <a href={workbook({ book, key: measure, year: y })}>{signed(v)} pp</a>}
              </span>
            )
          })}
        </p>
      )}
    </section>
  )
}

function Activities({ book, id, name, measure, pick }: SurveyView) {
  const rank = useRanking('current')
  const all = book.places[id]
  if (!all[2023] && !all[2025]) return null
  const rows = actionNames
    .map((key) => ({
      key,
      text: actions[key],
      past: all[2023]?.[key],
      current: all[2025]?.[key],
      influence: all[2025]?.['influence.' + key],
    }))
    .filter((r) => r.past != null || r.current != null || r.influence != null)
  const ordered = rank.sort(rows, {
    name: (r) => r.text,
    past: (r) => r.past,
    current: (r) => r.current,
    influence: (r) => r.influence,
  })
  return (
    <section className="opinion-actions">
      <h3>{name} · Civic participation</h3>
      <p className="sub">Reported activity in the preceding 12 months and perceived influence on government</p>
      <div className="scroll">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Activity', true)}</th>
              <th className="rl-num">{rank.heading('past', '2023')}</th>
              <th className="rl-num">{rank.heading('current', '2025')}</th>
              <th className="rl-num">
                {rank.heading('influence', 'Influence')}
                <small>2025</small>
              </th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((r) => (
              <tr key={r.key} className={r.key === measure ? 'selected' : ''}>
                <th scope="row">
                  <button
                    className="rl-link"
                    type="button"
                    aria-pressed={r.key === measure}
                    onClick={() => pick(r.key)}
                  >
                    {r.text}
                  </button>
                </th>
                {[2023, 2025].map((y) => (
                  <SurveyCell key={y} year={y} book={book} id={id} measure={r.key} />
                ))}
                <td className="rl-num">
                  {r.influence == null ? (
                    '—'
                  ) : (
                    <a href={workbook({ book, key: `influence.${r.key}`, year: 2025 })}>{pct(r.influence)}</a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rl-smallsub">
        <a href={trustReport[2025] + '#page=134'}>Influence</a> is the share who think this kind of action by people
        like them can influence government moderately or significantly. It includes people who took no such action.
      </p>
      <p className="rl-smallsub">
        A <a href={trustReport[2023] + '#page=112'}>meeting</a> could be a union or party event. Elections depend on the
        local calendar. The two surveys published different activity lists.
      </p>
    </section>
  )
}

function Sources({ book, id }: Pick<SurveyView, 'book' | 'id'>) {
  return (
    <details className="opinion-method">
      <summary>Samples, wording and missing comparisons</summary>
      {waves.map((year) =>
        book.samples[id]?.[year] ? (
          <p key={year}>
            <b>{year} wave</b> · <SampleLabel book={book} id={id} year={year} />
          </p>
        ) : null,
      )}
      <p>
        OECD Survey on Drivers of Trust in Public Institutions · <a href={trustReport[2021]}>2021</a>,{' '}
        <a href={trustReport[2023]}>2023</a> and <a href={trustReport[2025]}>2025</a>. Country estimates use survey
        weights. Sample counts refer to the whole survey in each country. The 2021 wave includes interviews in 2020–22.
      </p>
      <p>
        The age comparison for 2025 covers parliament. <a href={trustReport[2025] + '#page=61'}>Figure 2.11</a> on
        national government names a different survey question in its note, so the corresponding age estimates are
        withheld. The 2021 comparison omits{' '}
        <a href={trustReport[2021] + '#page=54'}>Ireland’s wider age band and civil service substitutes</a>.
      </p>
      <p>
        Survey groups reflect what respondents reported. A difference between groups cannot establish cause. Rankings do
        not account for sampling uncertainty. Figures link to the OECD’s{' '}
        <a href={politicalSources.survey}>statistical tables</a> or supporting spreadsheets.
      </p>
    </details>
  )
}

export function Opinion({
  id,
  countries,
  choose,
  measure,
  year,
  pick,
  controls,
  selectYear,
}: DeskProps & {
  measure: OpinionKey
  year: number
  pick: (k: OpinionKey) => void
  controls: ReactNode
  selectYear: (y: number) => void
}) {
  const request = useFile<OpinionBook>('/atlas/relations/opinion.json')
  const book = request.data
  const years = waveChoices(measure)
  const title = questionTitle(measure)
  const heading = (
    <div className="rl-heading">
      <h2>{isGap(measure) ? 'Trust by group' : isAction(measure) ? 'Civic participation' : 'Public trust'}</h2>
      <div className="rl-options">
        {controls}
        {years.length > 1 ? (
          <YearPicker years={years} year={year} pick={selectYear} label="OECD wave" />
        ) : (
          <span>{year}</span>
        )}
      </div>
    </div>
  )
  if (!book)
    return (
      <>
        {heading}
        <Loading what="OECD survey tables" request={request} />
      </>
    )
  const place = book.places[id]
  const name = countries.find((c) => c.id === id)?.name ?? id
  const format = (v: number) => (isGap(measure) ? signed(v) + ' pp' : pct(v))
  const detail = (wave?: Wave) => {
    const g = isGap(measure) ? gapValue({ wave, key: measure }) : undefined
    return g ? g.a + ' ' + pct(g.first) + ' · ' + g.b + ' ' + pct(g.second) : 'OECD · ' + year
  }
  const marks = countries.map((c) => {
    const wave = book.places[c.id]?.[year]
    const value = response({ wave, key: measure })
    return { ...c, value, detail: detail(wave), label: value == null ? '—' : format(value) }
  })
  const here = marks.find((c) => c.id === id)
  const link = figure({ book, key: measure, year })
  const view = { book, id, measure, year, pick, name }
  return (
    <>
      {heading}
      <p className="sub">
        <strong className="civic-title-mobile">{title}</strong>
        {opinionDefinition(measure)} · <a href={link}>OECD Trust Survey</a> {year}
      </p>
      <RankedMap
        id={id}
        choose={choose}
        title={title + ' · ' + year}
        marks={marks}
        valueTitle={isGap(measure) ? 'Gap' : 'Share'}
        scale={opinionScale({ book, key: measure })}
        caption={
          <>
            <p className="rl-selected">
              <strong>{name}</strong> ·{' '}
              {here?.value != null ? (
                <a href={workbook({ book, key: measure, year })}>
                  <b>{format(here.value)}</b>
                </a>
              ) : (
                'No published estimate for this selection'
              )}
            </p>
            {here?.value != null && isGap(measure) && <p className="rl-smallsub">{here.detail}</p>}
            {place?.[year] && (
              <p className="rl-smallsub">
                <SampleLabel book={book} id={id} year={year} />
              </p>
            )}
          </>
        }
      />
      {place && (
        <div className="opinion">
          {isAction(measure) && <Activities {...view} />}
          <div className={place[year]?.government != null ? 'opinion-split' : ''}>
            {isTrust(measure) || isAction(measure) ? (
              <>
                <TrustTable {...view} />
                <CompareGroups {...view} />
              </>
            ) : (
              <>
                <CompareGroups {...view} />
                <TrustTable {...view} />
              </>
            )}
          </div>
          {!isAction(measure) && <Activities {...view} />}
        </div>
      )}
      <Sources book={book} id={id} />
    </>
  )
}
