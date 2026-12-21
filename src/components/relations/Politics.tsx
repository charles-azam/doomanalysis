import { useMemo, useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { published } from '../../model/atlas-sections.ts'
import {
  asReturn,
  eligible,
  electionYear,
  expertKeys,
  expertSource,
  indicators,
  isElection,
  isSurvey,
  periods,
  politicalScale,
  politicalSources as links,
  question,
  returnsKeys,
  series,
  surveyKeys,
  target,
  title,
  voteDate,
  yearFor,
  type Elections,
  type Expert,
  type ExpertKey,
  type Government,
  type Measure,
  type Survey,
  type SurveyKey,
} from '../../model/relations/politics.ts'
import { Ballot } from './Ballot.tsx'
import { Civic } from './Civic.tsx'
import {
  groups,
  groupKeys,
  isValues,
  valueGroup,
  valueKeys,
  values,
  type ValueKey,
} from '../../model/relations/values.ts'
import { Institutions, PoliticalMethods } from './Institutions.tsx'
import { Loading, RankedMap, YearChart, YearPicker } from './Common.tsx'
import { compact, count, decimal, param, stringChoice, update, useFile } from './hooks.ts'
import './politics.css'

const expertLabel = (n: number) => decimal(n, 3)
const trustLabel = (n?: number) => (n == null ? '—' : decimal(n, 2) + '%')
const surveys = Object.keys(surveyKeys) as SurveyKey[]
const now = (measure: Measure) => periods(measure).at(-1)!

function Comparison({
  id,
  countries,
  measure,
  year,
  expert,
  government,
  selectYear,
}: Pick<DeskProps, 'id' | 'countries'> & {
  measure: ExpertKey
  year: number
  expert: Expert
  government?: Government
  selectYear: (year: number) => void
}) {
  const [pair, pick] = useState(() => ({ id, other: param('peer') }))
  const others = countries.filter((c) => c.id !== id && c.id !== 'PSE' && expert[c.id])
  const chosen = pair.id === id ? pair.other : ''
  const peer =
    others.find((c) => c.id === chosen) ??
    (id === 'LBN' && chosen !== 'none' ? others.find((c) => c.id === 'CHE') : undefined)
  const name = countries.find((c) => c.id === id)?.name ?? id
  const max = measure === 'polarization' ? 4 : 1
  const href = expertSource(measure)
  const format = (place: string) => {
    const d = expert[place]?.[year]
    return d ? '68% interval ' + expertLabel(d[1]) + '–' + expertLabel(d[2]) : 'No estimate'
  }
  const chart = (code: string, label: string, muted = false) => {
    const points = series({ expert, id: code, measure }).map((r) => ({
      ...r,
      note: r.value != null ? expertLabel(r.low) + '–' + expertLabel(r.high) : undefined,
    }))
    return (
      <div key={code}>
        <YearChart
          name={label}
          points={points}
          pick={selectYear}
          year={year}
          format={expertLabel}
          peak={max}
          muted={muted}
          href={href}
        />
        <p className="rl-smallsub">
          <a href={href}>{format(code)}</a>
          {government?.units[code]?.[year] && government.units[code][year] !== label && (
            <> · {government.units[code][year]}</>
          )}
        </p>
      </div>
    )
  }
  return (
    <section className="political-trends">
      <div className="rl-heading">
        <h3>{title(measure)} · 1946–2025</h3>
        {id !== 'PSE' && (
          <div className="rl-options">
            <label>
              Compare with
              <select
                value={peer?.id ?? 'none'}
                onChange={(e) => {
                  pick({ id, other: e.target.value })
                  update({ peer: e.target.value === 'none' && id !== 'LBN' ? null : e.target.value })
                }}
              >
                <option value="none">No comparison</option>
                {others.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>
      {id === 'PSE' ? (
        <div className="rl-pair">
          {chart('PSE', 'West Bank')}
          {chart('PSG', 'Gaza Strip', true)}
        </div>
      ) : (
        <div className={peer ? 'rl-pair' : ''}>
          {chart(id, name)}
          {peer && chart(peer.id, peer.name, true)}
        </div>
      )}
    </section>
  )
}

function TrustPanel({
  id,
  book,
  name,
  measure,
  pick,
}: {
  id: string
  book: Survey
  name: string
  measure: SurveyKey
  pick: (next: Measure) => void
}) {
  const rank = useRanking('new')
  const data = book[id]
  if (!data) return <p className="rl-smallsub">No observations for {name} in the two published survey waves.</p>
  const rows = rank.sort(surveys, {
    question: (k) => title(k),
    old: (k) => data[2021]?.[k],
    new: (k) => data[2023]?.[k],
  })
  return (
    <section className="political-trust">
      <h3>{name} · Survey responses</h3>
      <div className="scroll">
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('question', 'Measure', true)}</th>
              <th className="rl-num">{rank.heading('old', '2021')}</th>
              <th className="rl-num">{rank.heading('new', '2023')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((key) => (
              <tr key={key} className={measure === key ? 'selected' : ''}>
                <th scope="row">
                  <button
                    title={question(key)}
                    type="button"
                    className="rl-link"
                    aria-pressed={key === measure}
                    onClick={() => pick(key)}
                  >
                    {title(key)}
                  </button>
                </th>
                {[2021, 2023].map((y) => (
                  <td className="rl-num" key={y}>
                    {data[y]?.[key] != null ? (
                      <a href={links.survey} title={question(key)}>
                        {trustLabel(data[y][key])}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rl-smallsub">
        Share of respondents in each wave. <a href={links.surveyMethod}>Sampling, field dates and wording</a> vary by
        country.
      </p>
    </section>
  )
}

type PoliticalMeasure = Measure | ValueKey
function Measures({ measure, pick }: { measure: PoliticalMeasure; pick: (next: PoliticalMeasure) => void }) {
  return (
    <select value={measure} aria-label="Political measure" onChange={(e) => pick(e.target.value as PoliticalMeasure)}>
      {(
        [
          ['Election results', Object.keys(returnsKeys)],
          ['Institutional assessments', Object.keys(expertKeys)],
          ['OECD Trust Survey', surveys],
        ] as const
      ).map(([group, keys]) => (
        <optgroup key={group} label={group}>
          {keys.map((k) => (
            <option key={k} value={k}>
              {title(k as Measure)}
            </option>
          ))}
        </optgroup>
      ))}
      {groupKeys.map((group) => (
        <optgroup key={group} label={'EVS/WVS · ' + groups[group]}>
          {valueGroup(group).map((k) => (
            <option key={k} value={k}>
              {values[k][4]}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

export default function Politics({ id, choose, countries }: DeskProps) {
  const [measure, pick] = useState(() =>
    stringChoice<PoliticalMeasure>({ key: 'measure', allowed: [...indicators, ...valueKeys], initial: 'turnout' }),
  )
  const [year, setYear] = useState(() =>
    isValues(measure) ? 0 : yearFor({ measure, requested: Number(param('year')) }),
  )
  const elections = useFile<Elections>('/atlas/relations/parline.json')
  const institutions = useFile<Government>('/atlas/relations/governments/' + id + '.json')
  const selectYear = (next: number) => {
    setYear(next)
    update({ measure, year: next, ballot: null })
  }
  const setMeasure = (next: PoliticalMeasure) => {
    const period = isValues(next)
      ? 0
      : isValues(measure) || year === now(measure)
        ? now(next)
        : yearFor({ measure: next, requested: year })
    pick(next)
    setYear(period)
    update({
      measure: next,
      year: period || null,
      ballot: null,
      ...(!isValues(next) ? { study: null, peerStudy: null, region: null } : {}),
    })
  }
  const controls = <Measures measure={measure} pick={setMeasure} />
  const name = countries.find((c) => c.id === id)?.name ?? id
  const list = elections.data?.[id] ?? []
  const current = !isValues(measure) && isElection(measure) ? eligible({ list, year }) : undefined
  return (
    <div className="relations politics">
      {isValues(measure) ? (
        <Civic id={id} choose={choose} countries={countries} measure={measure} pick={setMeasure} controls={controls} />
      ) : elections.data ? (
        <PoliticalMap
          id={id}
          choose={choose}
          countries={countries}
          name={name}
          measure={measure}
          year={year}
          selectYear={selectYear}
          setMeasure={setMeasure}
          controls={controls}
          elections={elections.data}
          government={institutions.data}
        />
      ) : (
        <Loading what="election records" request={elections} />
      )}
      <nav className="political-switch" aria-label="Compare political measures">
        <span>Map</span>
        {(['turnout', 'largest', 'women', 'polarization', 'people', 'members', 'government'] as const).map((k) => (
          <button type="button" key={k} className="rl-link" onClick={() => setMeasure(k)} aria-pressed={k === measure}>
            {k === 'largest'
              ? 'Largest group'
              : k === 'people'
                ? 'Social trust'
                : k === 'members'
                  ? 'Party membership'
                  : k === 'government'
                    ? 'Trust in government'
                    : title(k)}
          </button>
        ))}
        {published.includes('lebanon') && (id === 'LBN' || id === 'CHE') && (
          <a href="/societies/lebanon/">Lebanon and Switzerland →</a>
        )}
      </nav>
      {elections.data && <Ballot list={list} name={name} current={current} key={id + '-' + measure + '-' + year} />}
      {institutions.data ? (
        <Institutions data={institutions.data} key={id} />
      ) : (
        <Loading what="earlier governments" request={institutions} />
      )}
      <PoliticalMethods />
    </div>
  )
}

function PoliticalMap({
  id,
  choose,
  countries,
  name,
  elections,
  government,
  measure,
  year,
  selectYear,
  setMeasure,
  controls,
}: DeskProps & {
  name: string
  elections: Elections
  government?: Government
  measure: Measure
  year: number
  selectYear: (next: number) => void
  setMeasure: (next: Measure) => void
  controls: ReactNode
}) {
  const surveyed = isSurvey(measure)
  const measured = isElection(measure)
  const survey = useFile<Survey>(surveyed ? '/atlas/relations/trust.json' : '')
  const expert = useFile<Expert>(!measured && !surveyed ? '/atlas/relations/expert/' + measure + '.json' : '')
  const scale = useMemo(() => politicalScale({ measure, elections }), [measure, elections])
  const list = elections[id] ?? []
  const current = measured ? eligible({ list, year }) : undefined
  const election = current ? asReturn(current) : undefined
  const yearColumn: Record<string, number> = {}
  const format = (v: number, short = true) =>
    measured
      ? returnsKeys[measure][2].startsWith('%')
        ? decimal(v, 2) + '%'
        : short
          ? compact(v)
          : count(v)
      : surveyed
        ? trustLabel(v)
        : expertLabel(v)
  const marks = countries.map((c) => {
    const row = measured ? eligible({ list: elections[c.id], year }) : undefined
    if (row) yearColumn[c.id] = electionYear(row)
    const estimate = c.id !== 'PSE' ? expert.data?.[c.id]?.[year] : undefined
    const value = measured
      ? row
        ? asReturn(row).values[measure]
        : undefined
      : surveyed
        ? survey.data?.[c.id]?.[year]?.[measure]
        : estimate?.[0]
    const detail = row
      ? voteDate(row)
      : estimate
        ? '68% interval ' + expertLabel(estimate[1]) + '–' + expertLabel(estimate[2])
        : surveyed
          ? 'OECD survey · ' + year
          : ''
    return { ...c, value, detail, label: value != null ? format(value) : '—' }
  })
  const here = marks.find((c) => c.id === id)
  const source = measured
    ? election
      ? target({ measure, election })
      : links.ipu
    : surveyed
      ? links.oecd
      : expertSource(measure)
  const body = measured ? 'Parliamentary elections' : surveyed ? 'Public trust' : 'Political institutions'
  const subtitle = measured ? (
    <>
      {returnsKeys[measure][1]} · Latest full renewal ending in {year - 4}–{year} · <a href={links.ipu}>IPU Parline</a>{' '}
      and linked returns
    </>
  ) : surveyed ? (
    <>
      {question(measure)} · <a href={links.oecd}>OECD Trust Survey</a> {year}
    </>
  ) : (
    <>
      {expertKeys[measure][1]} · <a href={source}>V-Dem v16</a> · {year} expert-based index
    </>
  )
  const label = measured ? (current ? voteDate(current) : 'No full renewal in this window') : year
  const caption = (
    <p className="rl-selected">
      <strong>{name}</strong> · {label}{' '}
      {here?.value != null ? (
        <a href={source}>
          <b>{format(here.value, false)}</b>
        </a>
      ) : !measured && id === 'PSE' && !surveyed ? (
        ' · Separate Gaza and West Bank estimates below'
      ) : measured && !current ? (
        ''
      ) : (
        ' · No observation'
      )}
    </p>
  )
  const loaded = measured || (surveyed && survey.data) || expert.data
  return (
    <>
      <div className="rl-heading">
        <h2>{body}</h2>
        <div className="rl-options">
          {controls}
          <YearPicker
            year={year}
            years={periods(measure)}
            pick={selectYear}
            label={measured ? 'Last year of election window' : 'Observation year'}
          />
        </div>
      </div>
      <p className="sub">{subtitle}</p>
      {loaded ? (
        <RankedMap
          marks={marks}
          id={id}
          choose={choose}
          title={title(measure) + ' · ' + year}
          scale={scale}
          caption={caption}
          secondary={measured ? { name: 'Year', values: yearColumn } : undefined}
          valueTitle={measured && measure === 'turnout' ? 'Turnout' : surveyed ? 'Share' : measured ? 'Value' : 'Index'}
        />
      ) : (
        <Loading
          what={surveyed ? 'survey responses' : 'institutional estimates'}
          request={surveyed ? survey : expert}
        />
      )}
      {!measured && !surveyed && expert.data && (
        <Comparison
          id={id}
          countries={countries}
          measure={measure}
          year={year}
          expert={expert.data}
          government={government}
          selectYear={selectYear}
        />
      )}
      {surveyed && survey.data && (
        <TrustPanel id={id} book={survey.data} name={name} measure={measure} pick={setMeasure} />
      )}
    </>
  )
}
