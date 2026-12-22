import TableScroll from './TableScroll.tsx'
import { useState, useRef, useEffect } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { figure } from '../../model/society/figures.ts'
import {
  abroad,
  birthplace,
  difference,
  education,
  enrollment,
  explanation,
  groupName,
  groupShort,
  hostLanguage,
  levelLabels,
  measure,
  migrantModule,
  outcomeMethod,
  outcomeScope,
  parents,
  reasonLabels,
  reliability,
  resultLink,
  resultText,
  settings,
  surveyCell,
  type Datum,
  type Group,
  type Indicator,
  type Module,
  type OutcomeBook,
  type OutcomeTable,
  type Result,
} from '../../model/society/outcomes.ts'
import { terms } from '../../model/society/flows.ts'
import { useQuery, updateQuery, useData } from './useData.ts'
import { Waiting } from './Series.tsx'
import './outcomes.css'

type View = DeskProps &
  ReturnType<typeof settings> & {
    book: OutcomeBook
    name: string
    area: string
    local: OutcomeBook['places'][string]['T']
  }
const selectYear = (workYear: number) => updateQuery({ workYear })
const selectGroup = (born: Group) => updateQuery({ born, surveyOrigin: null })
const detailed = (group: Group) =>
  parents.some((p) => p === group) ? 'Born locally · ' + groupName[group].toLowerCase() : groupName[group]
const computed = (row: Result | null | undefined, group: Group, field: Indicator, level = 0) =>
  measure({ row, group, field, level })
const percent = (value?: number) => resultText({ value, percent: true })

function Fact({
  book,
  item,
  bar,
  compact = false,
}: {
  book: OutcomeBook
  item?: Datum
  bar?: boolean
  compact?: boolean
}) {
  if (!item) return <span aria-label="Missing or withheld">—</span>
  const { value, flags, percent, formula, table } = item
  const definition = explanation(flags)
  const title = [formula, resultText({ value, percent }), definition, book.tables[table]].filter(Boolean).join(' · ')
  const active = bar && reliability(item) != null
  return (
    <a
      className="outcome-number"
      title={title}
      aria-label={title}
      href={resultLink({ book, table })}
      style={active ? { backgroundSize: value + '% 2px' } : undefined}
      data-mark={active ? 'yes' : undefined}
    >
      {compact && !percent ? (
        <>
          <span className="work-full">{resultText({ value })}</span>
          <span className="work-short">{resultText({ value, compact })}</span>
        </>
      ) : (
        resultText({ value, percent })
      )}
      {flags && <sup>{flags}</sup>}
    </a>
  )
}

function People({ view }: { view: View }) {
  const { book, year, local, group, index, name } = view
  const rank = useRanking('default')
  const rows = (groups: readonly Group[]) =>
    rank.sort(
      groups.map((key) => ({
        key,
        name: groupShort[key],
        p: computed(local[key][index], key, 'population'),
        w: computed(local[key][index], key, 'employed'),
        rate: computed(local[key][index], key, 'rate'),
      })),
      { name: (r) => r.name, p: (r) => reliability(r.p), w: (r) => reliability(r.w), rate: (r) => reliability(r.rate) },
    )
  const section = (choices: readonly Group[]) =>
    rows(choices).map((r) => (
      <tr key={r.key} className={r.key === group ? 'selected' : ''}>
        <th scope="row">
          <button
            type="button"
            className={'migration-back' + (r.key === 'eu' || r.key === 'outside' ? ' sub-birth' : '')}
            aria-label={detailed(r.key)}
            aria-pressed={group === r.key}
            onClick={() => selectGroup(r.key)}
          >
            {r.name}
          </button>
        </th>
        <td>
          <Fact book={book} item={r.p} compact />
        </td>
        <td>
          <Fact book={book} item={r.w} compact />
        </td>
        <td>
          <Fact book={book} item={r.rate} bar />
        </td>
      </tr>
    ))
  return (
    <div>
      <h3>
        {name} · {year}
      </h3>
      <table className="work-people">
        <thead>
          <tr>
            <th>{rank.heading('name', 'Birthplace', true)}</th>
            <th>{rank.heading('p', 'Residents')}</th>
            <th>{rank.heading('w', 'Employed')}</th>
            <th>{rank.heading('rate', 'Rate')}</th>
          </tr>
        </thead>
        <tbody>{section(birthplace)}</tbody>
        <tbody>
          <tr>
            <th colSpan={4}>Born locally · parents born abroad</th>
          </tr>
          {section(parents)}
        </tbody>
      </table>
      <p className="soc-caption">
        EU27 and outside EU27 divide the foreign-born group. Parent rows cover locally born residents with known parent
        origins.
      </p>
      <p className="soc-caption">b · Series break · d · Temporary lay-offs · u · Low reliability</p>
    </div>
  )
}

function Education({ view }: { view: View }) {
  const { book, group, level, index, local } = view
  const row = local[group][index]
  return (
    <>
      <h3>{detailed(group)}</h3>
      <table className="work-levels">
        <thead>
          <tr>
            <th>Highest level</th>
            <th>Share</th>
            <th>Employed</th>
          </tr>
        </thead>
        <tbody>
          {(['lower', 'upper', 'tertiary'] as const).map((field, i) => (
            <tr key={field} className={level === i + 1 ? 'selected' : ''}>
              <th scope="row">{education[i + 1]}</th>
              <td>
                <Fact book={book} item={computed(row, group, field)} bar />
              </td>
              <td>
                <Fact book={book} item={computed(row, group, 'rate', i + 1)} bar />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="soc-caption">Share with each qualification · Employment within that level</p>
    </>
  )
}

function Annual({ view }: { view: View }) {
  const { book, local, group, reference, level, year } = view
  return (
    <>
      <div className="soc-row">
        <h3>Employment</h3>
        <select
          aria-label="Compare employment by education"
          value={level}
          onChange={(e) => updateQuery({ workLevel: e.target.value })}
        >
          {education.map((label, i) => (
            <option key={label} value={i}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <table className="work-annual">
        <thead>
          <tr>
            <th>Year</th>
            <th>{groupShort[group]}</th>
            <th>{groupShort[reference]}</th>
            <th>Δ pp</th>
          </tr>
        </thead>
        <tbody>
          {book.years.map((date, i) => {
            const left = computed(local[group][i], group, 'rate', level)
            const right = computed(local[reference][i], reference, 'rate', level)
            const value = difference({ left, right })
            return (
              <tr key={date} className={date === year ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" className="migration-back" onClick={() => selectYear(date)}>
                    {date}
                  </button>
                </th>
                <td>
                  <Fact book={book} item={left} bar />
                </td>
                <td>
                  <Fact book={book} item={right} bar />
                </td>
                <td>
                  {value == null ? (
                    '—'
                  ) : (
                    <a href="#work-method" title={percent(left?.value) + ' − ' + percent(right?.value)}>
                      {figure({ value, decimals: 1, signed: true })}
                    </a>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

function Nations({ view }: { view: View }) {
  const { book, countries, sex, index, year, group, area, choose } = view
  const rank = useRanking('rate')
  const all = countries.filter((c) => book.places[c.id]).map(({ id, name }) => ({ id, name }))
  const rows = rank.sort(
    [...all, { id: 'EU27', name: 'EU27' }].map(({ id, name }) => {
      const r = book.places[id][sex][group][index]
      return {
        id,
        name,
        n: computed(r, group, 'population'),
        workers: computed(r, group, 'employed'),
        rate: computed(r, group, 'rate'),
        degree: computed(r, group, 'tertiary'),
      }
    }),
    {
      name: (r) => r.name,
      n: (r) => reliability(r.n),
      workers: (r) => reliability(r.workers),
      rate: (r) => reliability(r.rate),
      degree: (r) => reliability(r.degree),
    },
  )
  return (
    <details className="soc-notes" id="compare-work">
      <summary>
        Compare {all.length} countries · {detailed(group)} · {year}
      </summary>
      <p>
        {enrollment[sex]} · Ages 25–54 · All education levels. Low-reliability estimates stay outside numeric rankings.
      </p>
      <TableScroll label="national comparisons" className="scroll work-scroll">
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Residence', true)}</th>
              <th>{rank.heading('n', 'Population')}</th>
              <th>{rank.heading('workers', 'Employed')}</th>
              <th>{rank.heading('rate', 'Rate')}</th>
              <th>{rank.heading('degree', 'Tertiary')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.id === area ? 'selected' : ''}>
                <th scope="row">
                  {r.id === 'EU27' ? (
                    r.name
                  ) : (
                    <button type="button" className="migration-back" onClick={() => choose(r.id)}>
                      {r.name}
                    </button>
                  )}
                </th>
                <td>
                  <Fact book={book} item={r.n} />
                </td>
                <td>
                  <Fact book={book} item={r.workers} />
                </td>
                <td>
                  <Fact book={book} item={r.rate} bar />
                </td>
                <td>
                  <Fact book={book} item={r.degree} bar />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </details>
  )
}

function ModuleTable({ view, language = false }: { view: View; language?: boolean }) {
  const { book, area, origin, sex, count } = view
  const survey = book.survey[area][sex][origin]
  const columns: Module[] = language ? ['before', 'interview'] : ['2021', '2023', '2025']
  const labels = language ? levelLabels : reasonLabels
  const title = language ? 'Main local language' : 'Main reason for moving'
  const present = columns.some((k) => survey?.[k])
  return (
    <div>
      <h3>{title}</h3>
      {!present ? (
        <p className="sub">No observations for this group in {view.name}.</p>
      ) : (
        <>
          <table className="work-module">
            <thead>
              <tr>
                <th>{language ? 'Skill' : 'Reason'}</th>
                {columns.map((k) => (
                  <th key={k}>{k === 'before' ? 'Before moving' : k === 'interview' ? '2021 interview' : k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((label, i) => (
                <tr key={label} className={!language && i > 5 ? 'module-branch' : ''}>
                  <th scope="row">{label}</th>
                  {columns.map((column) => {
                    if (language && i === 6 && column === 'interview')
                      return (
                        <td key={column} aria-label="Not applicable">
                          ·
                        </td>
                      )
                    const item = surveyCell({ survey, column, row: i, count })
                    const raw = surveyCell({ survey, column, row: i, count: true })
                    const low = !count && !item && raw?.flags.includes('u')
                    return (
                      <td key={column}>
                        {low && raw ? (
                          <a title="Low reliability · switch to counts" href={resultLink({ book, table: raw.table })}>
                            u
                          </a>
                        ) : (
                          <Fact book={book} item={item} compact />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="soc-caption">
            {language
              ? 'In 2021 respondents described their current skills and recalled their skills before moving.'
              : 'The last three rows give detail within work and education. The survey covers residents who moved at any date.'}
          </p>
        </>
      )}
    </div>
  )
}

function Surveys({ view }: { view: View }) {
  return (
    <details className="soc-notes work-surveys" id="journeys">
      <summary>Reasons for moving & language · {view.name}</summary>
      <div className="soc-row">
        <span>{enrollment[view.sex]} · Ages 25–54</span>
        <div className="migration-tools">
          <select
            aria-label="Birthplace in migrant surveys"
            value={view.origin}
            onChange={(e) => updateQuery({ surveyOrigin: e.target.value })}
          >
            {abroad.map((key) => (
              <option key={key} value={key}>
                {groupName[key]}
              </option>
            ))}
          </select>
          <select
            aria-label="Migrant survey units"
            value={view.count ? 'count' : 'share'}
            onChange={(e) => updateQuery({ surveyUnit: e.target.value })}
          >
            <option value="share">% of total</option>
            <option value="count">People</option>
          </select>
        </div>
      </div>
      <div className="soc-columns">
        <ModuleTable view={view} />
        <ModuleTable view={view} language />
      </div>
      <p className="soc-caption">
        Each column uses its own weighted population, including nonresponses. Survey totals can differ from annual
        estimates. An unavailable row never becomes zero. <a href={hostLanguage}>Eurostat’s language article</a> uses
        other ages and excludes nonresponse.
      </p>
    </details>
  )
}

function Notes({ view }: { view: View }) {
  function link(table: OutcomeTable) {
    return <a href={resultLink({ book: view.book, table })}>{view.book.tables[table]}</a>
  }
  return (
    <details className="soc-notes" id="work-method">
      <summary>EU Labour Force Survey · Definitions & sources</summary>
      <p>
        <a href={outcomeMethod}>Employment</a> includes at least an hour of work for pay or profit in the reference
        week, contributing family work and certain temporary absences. Rates divide employment by the population of each
        group. Counts are weighted estimates rounded to hundreds. Eurostat calculates rates before rounding.
      </p>
      <p>
        <a href={outcomeScope}>Coverage</a> · Private households. In France, Mayotte enters in 2024. France and Spain
        use different rules for temporary lay-offs (d). A break (b) limits comparisons with earlier years. Low
        reliability (u) precludes calculated shares and gaps. Dashes include unavailable figures. Differences subtract
        the right rate from the left in percentage points.
      </p>
      <p>
        Birthplace · {link('BirthWorkers')} · {link('BirthEmp')} · {link('BirthEdu')}. Other EU27 countries and places
        outside the EU both exclude the country of residence. Unknown birthplaces can affect totals.
      </p>
      <p>
        Parents · {link('ParentsEdu')} · {link('ParentWorkers')} · {link('ParentsEmp')}. The survey groups locally born
        residents by their parents’ birthplaces. The Danish and Swedish registers use separate definitions.
      </p>
      <p>
        Education · ISCED 0–2, 3–4 (non-tertiary), 5–8. For parent groups we divide the count at each level by the sum
        of the three known levels when all are available and reliable. Birthplace shares come directly from Eurostat.
        The comparison keeps age bands fixed. Experience, time in the country and other differences remain.
      </p>
      <p>
        <a href={migrantModule}>2021 survey</a> · {link('Lang')} · {link('Language')}. Reason for migration ·{' '}
        {link('BirthReason')}. Shares divide each category by its survey total. Values may leave a gap where Eurostat
        withholds cells.
      </p>
      <p>
        © European Union · <a href={terms}>Eurostat reuse terms</a> · Updated 10–11 Dec 2026, accessed 22 Dec 2026.
        Eurostat is not responsible for these calculations.
      </p>
    </details>
  )
}

function Loaded({ desk, book }: { desk: DeskProps; book: OutcomeBook }) {
  const query = useQuery()
  const options = settings({ book, query })
  const area = book.places[desk.id] ? desk.id : 'EU27'
  const title = desk.countries.find((c) => c.id === desk.id)?.name ?? desk.id
  const name = area === 'EU27' ? 'EU27 benchmark' : title
  const view: View = { ...desk, ...options, book, area, name, local: book.places[area][options.sex] }
  return (
    <>
      <div className="chapter">
        <h2>Employment & education</h2>
        <div className="migration-tools">
          <select
            value={view.sex}
            aria-label="Labour survey sex"
            onChange={(e) => updateQuery({ workSex: e.target.value })}
          >
            {Object.entries(enrollment).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={view.year}
            aria-label="Labour survey year"
            onChange={(e) => selectYear(Number(e.target.value))}
          >
            {book.years
              .slice()
              .reverse()
              .map((year) => (
                <option key={year}>{year}</option>
              ))}
          </select>
        </div>
      </div>
      <p className="sub">
        {area === 'EU27' && (
          <>
            <b>{title} is outside this survey.</b> Showing the EU27 benchmark.{' '}
          </>
        )}
        <a href={outcomeMethod}>EU Labour Force Survey</a> · Ages 25–54 · Private households
      </p>
      <div className="soc-columns work-view">
        <People view={view} />
        <div>
          <Education view={view} />
          <Annual view={view} />
        </div>
      </div>
      <Nations view={view} />
      <Surveys view={view} />
      <Notes view={view} />
    </>
  )
}

export default function Outcomes(desk: DeskProps) {
  const ref = useRef<HTMLElement>(null)
  const [ready, load] = useState(
    () =>
      typeof window !== 'undefined' &&
      (!('IntersectionObserver' in window) ||
        ['#outcomes', '#work-method', '#journeys', '#compare-work'].includes(location.hash)),
  )
  useEffect(() => {
    if (!ref.current || ready) return
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          load(true)
          watch.disconnect()
        }
      },
      { rootMargin: '320px 0px' },
    )
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [ready])
  const record = useData<OutcomeBook>(ready ? 'outcomes' : undefined)
  return (
    <section id="outcomes" className="soc-outcomes" ref={ref}>
      {!ready ? (
        <h2>Employment & education</h2>
      ) : record.data ? (
        <Loaded desk={desk} book={record.data} />
      ) : (
        <Waiting {...record} label="labour survey data" />
      )}
    </section>
  )
}
