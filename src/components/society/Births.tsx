import TableScroll from './TableScroll.tsx'
import { useEffect, useRef, useState } from 'react'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import {
  bases,
  birthLabel,
  birthNote,
  birthOptions,
  birthRows,
  birthScale,
  birthSources as sources,
  birthValue,
  coverageFile,
  formatBirth,
  frenchGroups,
  measures,
  origins,
  rateLink,
  type BirthBook,
  type BirthMetric,
  type BirthPlace,
  type BirthRow,
  type BirthYear,
  type Origin,
} from '../../model/society/mothers.ts'
import { figure } from '../../model/society/figures.ts'
import { pairCamera, terms } from '../../model/society/flows.ts'
import { Series, Waiting } from './Series.tsx'
import { useData, useQuery, updateQuery } from './useData.ts'
import './births.css'

type Option = ReturnType<typeof birthOptions>
type View = DeskProps &
  Option & {
    name: string
    book: BirthBook
    place?: BirthPlace
    record?: BirthYear | null
  }
const keys = Object.keys(birthRows) as BirthRow[]
const groups = Object.keys(origins) as Origin[]
const link = (metric: BirthMetric) => (metric === 'rate' ? sources.method : sources.births)
const setYear = (birthYear: number) => updateQuery({ birthYear })
const title = 'Births by mother’s birthplace'
const number = (n?: number | null, decimals = 0) => figure({ value: n, decimals })
const pickGroup = (view: View, birthGroup: string) =>
  updateQuery({
    birthGroup,
    birthAges: null,
    birthYear: (birthGroup === 'eu' || birthGroup === 'outside') && view.year < 2020 ? 2020 : view.year,
  })
const frame = (project: (point: [number, number]) => [number, number] | null) =>
  pairCamera({ project, from: [-11, 36], to: [37, 69] })
function Controls({ view }: { view: View }) {
  const { metric, origin, year, years } = view
  return (
    <div className="migration-tools birth-options">
      <select value={origin} aria-label="Mother’s birthplace" onChange={(e) => pickGroup(view, e.target.value)}>
        {groups.map((key) => (
          <option key={key} value={key}>
            {origins[key]}
          </option>
        ))}
      </select>
      <select
        value={metric}
        aria-label="Birth map measure"
        onChange={(e) =>
          updateQuery({
            birthMetric: e.target.value,
            birthYear: e.target.value === 'rate' && year < 2010 ? 2010 : year,
          })
        }
      >
        {Object.entries(measures).map(([k, label]) => (
          <option key={k} value={k}>
            {label}
          </option>
        ))}
      </select>
      <select value={year} aria-label="Birth registration year" onChange={(e) => setYear(Number(e.target.value))}>
        {years
          .slice()
          .reverse()
          .map((y) => (
            <option key={y}>{y}</option>
          ))}
      </select>
    </div>
  )
}

type Datum = ReturnType<typeof birthValue>
function Cell({
  datum,
  metric,
  target,
  select,
}: {
  datum: Datum
  metric: BirthMetric
  target?: string
  select?: () => void
}) {
  if (datum[metric] == null) return <>—</>
  const detail =
    metric === 'share'
      ? number(datum.births) + ' ÷ ' + number(datum.total) + ' live births'
      : metric === 'rate'
        ? number(datum.ageBirths) + ' births in seven age groups · Sum of five times each age-specific rate'
        : number(datum.births) + ' live births'
  return (
    <a
      href={target ?? link(metric)}
      title={detail}
      onClick={
        select
          ? (event) => {
              if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
              event.preventDefault()
              select()
              history.replaceState(history.state, '', '#birth-method')
              window.dispatchEvent(new Event('hashchange'))
            }
          : undefined
      }
    >
      {birthLabel({ datum, metric })}
    </a>
  )
}

function CountryTable({ view }: { view: View }) {
  const { record, origin, place, year, id, name } = view
  const reason = birthNote({ id, record })
  const sorted = useRanking('default')
  const rows = sorted.sort(
    keys.map((group) => ({ group, ...birthValue({ record, group }) })),
    {
      name: (r) => birthRows[r.group],
      births: (r) => r.births,
      share: (r) => r.share,
      rate: (r) => r.rate,
    },
  )
  const rate = rows.some((r) => r.rate != null)
  if (!place)
    return (
      <p className="soc-caption">
        {name} has no report in this European series. Select a reporting country on the map or in the country table.
      </p>
    )
  return (
    <div className="birth-country">
      <h3>
        {name} · {year}
      </h3>
      {record && (
        <table>
          <thead>
            <tr>
              <th>{sorted.heading('name', 'Mother', true)}</th>
              <th>{sorted.heading('births', 'Births')}</th>
              <th>{sorted.heading('share', 'Share')}</th>
              {rate && <th>{sorted.heading('rate', 'Rate')}</th>}
            </tr>
          </thead>
          <tbody>
            {rows
              .filter((row) => (row.group !== 'eu' && row.group !== 'outside') || year >= 2020)
              .map((row) => (
                <tr key={row.group} className={row.group === origin ? 'selected' : ''}>
                  <th scope="row">
                    {row.group === 'all' || row.group === 'unknown' ? (
                      birthRows[row.group]
                    ) : (
                      <button
                        type="button"
                        className="migration-back"
                        onClick={() => pickGroup(view, row.group)}
                        aria-pressed={row.group === origin}
                      >
                        {row.group === 'eu' || row.group === 'outside' ? '↳ ' : ''}
                        {birthRows[row.group]}
                      </button>
                    )}
                  </th>
                  <td>
                    <Cell datum={row} metric="births" />
                  </td>
                  <td>
                    <Cell datum={row} metric="share" />
                  </td>
                  {rate && (
                    <td>
                      <Cell
                        datum={row}
                        metric="rate"
                        target={rateLink({ id, year, group: row.group })}
                        select={() => {
                          if (row.group === 'all') updateQuery({ birthAges: 'all' })
                          else pickGroup(view, row.group)
                        }}
                      />
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      )}
      <p className="soc-caption">
        {reason ? (
          <a href={coverageFile(place)}>{reason}</a>
        ) : (
          <>Rate · Estimated births per woman at this year’s age-specific rates, ages 15–49.</>
        )}
        {year >= 2020 && record?.counts.eu != null && ' EU27 and outside EU27 split births to mothers born abroad.'}
      </p>
      {record?.status || record?.bandStatus || rows.some((row) => row.small) ? (
        <p className="soc-caption">
          {flags(record?.status, record?.bandStatus)}{' '}
          {rows.some((row) => row.small) && '† Small group. See calculation.'}
        </p>
      ) : null}
    </div>
  )
}
function flags(...tags: (string | undefined)[]) {
  const text = tags.join('')
  return [
    text.includes('e') ? 'e · Estimated' : '',
    text.includes('p') ? 'p · Provisional' : '',
    text.includes('b') ? 'b · Series break' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

function History({ view }: { view: View }) {
  const { years: period, year, metric, origin, book, place } = view
  if (!place) return null
  const compare: Origin[] = metric === 'rate' ? [origin, origin === 'here' ? 'abroad' : 'here'] : [origin]
  const points = period.map((y) => place.records[book.years.indexOf(y)])
  const lines = compare.map((group) => ({
    values: points.map((record) => birthValue({ record, group })[metric]),
    label: origins[group],
    href: metric === 'rate' ? (y: number) => rateLink({ id: view.id, year: y, group }) : link(metric),
  }))
  const breaks = period.filter((_, i) => points[i]?.status.includes('b'))
  if (lines.every((l) => l.values.every((v) => v == null))) return null
  return (
    <Series
      title={title + ' · ' + measures[metric]}
      years={period}
      year={year}
      lines={lines}
      select={setYear}
      breaks={breaks}
      format={(value, exact) => formatBirth({ value, metric, brief: !exact })}
      ticks={period.length > 10 ? period.filter((y) => y % 4 === 0 || y === period[0]) : period}
      unit={metric === 'rate' ? 'Births per woman · 15–49' : metric === 'share' ? 'of all births' : 'births'}
      zero
    />
  )
}

function CountryRanks({ view }: { view: View }) {
  const { countries, id, choose, book, index, origin, year, metric } = view
  const rank = useRanking(metric)
  const rows = rank.sort(
    countries.flatMap((country) => {
      const record = book.places[country.id]?.records[index]
      return record ? [{ ...country, ...birthValue({ record, group: origin }) }] : []
    }),
    { name: (r) => r.name, births: (r) => r.births, share: (r) => r.share, rate: (r) => r.rate },
  )
  return (
    <details className="soc-notes">
      <summary>
        {rows.length} reporting countries · {origins[origin]} · {year}
      </summary>
      <TableScroll label="births by country" className="scroll community-list birth-all" key={rank.key}>
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Country', true)}</th>
              <th>{rank.heading('births', 'Births')}</th>
              <th>{rank.heading('share', 'Share')}</th>
              <th>{rank.heading('rate', 'Rate')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={row.id === id ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="migration-back"
                    onClick={() => choose(row.id)}
                    aria-pressed={row.id === id}
                  >
                    {row.name}
                  </button>
                </th>
                <td>
                  <Cell datum={row} metric="births" />
                </td>
                <td>
                  <Cell datum={row} metric="share" />
                </td>
                <td>
                  <Cell datum={row} metric="rate" target={rateLink({ id: row.id, year, group: origin })} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-caption">
        Rate · Calculated births per woman, ages 15–49 · e estimated · p provisional · b series break · † small group. A
        dash means no compatible value.
      </p>
    </details>
  )
}

function Calculation({ view }: { view: View }) {
  const { place, record, ageGroup, year, id } = view
  const datum = birthValue({ record, group: ageGroup })
  const reference = place?.benchmark
  const sameYear = reference && place?.records[view.book.years.indexOf(reference.year)]
  const basis = place?.meta
  return (
    <details className="soc-notes birth-method" id="birth-method">
      <summary>{datum.rate != null ? 'Age-specific rates, checks & sources' : 'Coverage, checks & sources'}</summary>
      {datum.rate != null && (
        <>
          <h3>
            {view.name} · {ageGroup === 'all' ? birthRows.all : origins[ageGroup]} · {year}
          </h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Age</th>
                  <th>Births</th>
                  <th>1 Jan {year}</th>
                  <th>1 Jan {year + 1}</th>
                  <th>Per 1k</th>
                </tr>
              </thead>
              <tbody>
                {datum.ages.map(({ age, name, births, start, end, average, rate }) => (
                  <tr key={age}>
                    <th scope="row">{name}</th>
                    <td>
                      <a href={sources.births}>{number(births)}</a>
                    </td>
                    <td>
                      <a href={sources.women}>{number(start)}</a>
                    </td>
                    <td>
                      <a href={sources.women}>{number(end)}</a>
                    </td>
                    <td>
                      <a href={sources.method} title={number(births) + ' ÷ ' + number(average, 1) + ' × 1,000'}>
                        {number(rate * 1000, 2)}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            <a href={sources.births}>{number(datum.ageBirths)} births to mothers aged 15–49</a>. Each row divides births
            by the mean number of women in that age band on the two January dates. Add the seven unrounded rates per
            thousand and multiply by 5 ÷ 1,000 for <b>{number(datum.rate, 3)} births per woman</b>.
          </p>
        </>
      )}
      {basis && place && (
        <p>
          <a href={coverageFile(place)}>National metadata · Tables 3.4.1, 13.1 &amp; 15.2</a> · Births by{' '}
          {bases[basis.births]}, population by {bases[basis.population]}.
          {id === 'POL' &&
            ' The Polish return excludes people under temporary protection from Ukraine from both series.'}
          {id === 'SWE' && ' In Sweden, eligible Ukrainians under temporary protection could register from June 2024.'}
          {id === 'DNK' && ' Denmark includes Ukrainians under temporary protection in both series.'}
          {id === 'DEU' && ' Germany estimates birthplace from its 2022 census distribution.'}
          {id === 'SVK' && ' Slovakia excludes births abroad to resident mothers from 2012.'}
          {id === 'FRA' &&
            ' Insee includes births in France to non-residents and excludes births abroad to residents of France.'}
        </p>
      )}
      <p>
        <a href={sources.births}>Eurostat · demo_facbc</a> counts all live births, including maternal ages outside 15–49
        and unknown birthplaces. The mother’s own birthplace differs from citizenship. EU27 uses the 2020 membership
        throughout and excludes the reporting country.
      </p>
      <p>
        We calculate period rates only for matching residence definitions. A break, missing input, non-positive
        population or inconsistent age total blocks the calculation. Five-year groups for mothers born here and abroad
        must agree with <a href={sources.single}>single-age populations</a> and births. Calculations using{' '}
        <a href={sources.women}>migr_pop3ctb</a> must reproduce all seven national{' '}
        <a href={sources.rates}>demo_frate</a> age rates within their published rounding.
      </p>
      <p>
        These checks cannot detect every difference in coverage within a group. † Fewer than 100 births to mothers aged
        15–49 or fewer than 100 women in any age band. The atlas estimates omit ages below 15 and above 49.{' '}
        <a href={sources.method}>Eurostat’s national indicator</a> covers a wider age range.
      </p>
      {reference && (
        <div className="birth-benchmark">
          <h3>
            {view.name} · {reference.year} · Ages 15–49
          </h3>
          <table>
            <thead>
              <tr>
                <th>Births per woman</th>
                <th>Born here</th>
                <th>Born abroad</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">OECD, published</th>
                {(['here', 'abroad'] as const).map((group) => (
                  <td key={group}>
                    <a href={sources.benchmark}>{number(reference[group], 2)}</a>
                  </td>
                ))}
              </tr>
              {sameYear?.bands.here && (
                <tr>
                  <th scope="row">Atlas, calculated</th>
                  {(['here', 'abroad'] as const).map((group) => (
                    <td key={group}>
                      <Cell
                        datum={birthValue({ record: sameYear, group })}
                        metric="rate"
                        target={rateLink({ id, group, year: reference.year })}
                      />
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
          <p>Separate estimates. Population revisions and age calculations can change the result.</p>
        </div>
      )}
      <p className="soc-credit">
        © European Union · <a href={terms}>Eurostat reuse terms</a> · Births updated 26 Nov, population and rates 10 Dec
        2026. Data accessed 22 Dec 2026. Eurostat is not responsible for atlas calculations.{' '}
        <a href="/atlas/society/mothers.json">Inputs ↓</a>
      </p>
      {reference && (
        <p className="soc-credit">
          OECD/European Commission (2023), <a href={sources.oecd}>Indicators of Immigrant Integration · Figure 2.5</a>,{' '}
          <a href={sources.benchmark}>StatLink</a>, accessed 22 Dec 2026. Retain the{' '}
          <a href={sources.oecdTerms}>OECD credit</a> on reuse.
        </p>
      )}
    </details>
  )
}

function Adjusted({ book }: { book: BirthBook }) {
  const years = book.france.abroad.map((_, i) => 2006 + i)
  const requested = Number(useQuery().get('frPeriod'))
  const year = years.includes(requested) ? requested : 2021
  const lines = [
    { label: 'Born abroad', values: book.france.abroad, href: sources.france },
    { label: 'Born in France', values: book.france.here, href: sources.france },
  ]
  const rank = useRanking('default')
  const rows = rank.sort(
    frenchGroups.map((label, i) => ({ label, value: book.france.regions[i] })),
    { name: (r) => r.label, value: (r) => r.value },
  )
  return (
    <details className="soc-notes births-insee" open={years.includes(requested)}>
      <summary>
        Insee · Adjusted births per woman in 2021 · France-born {number(book.france.here.at(-1), 1)} · Foreign-born{' '}
        {number(book.france.abroad.at(-1), 1)}
      </summary>
      <div className="soc-columns">
        <div>
          <Series
            years={years}
            year={year}
            select={(frPeriod) => updateQuery({ frPeriod })}
            title="France · Adjusted period fertility"
            lines={lines}
            unit="births per woman"
            format={(v) => number(v, 1)}
            ticks={[2006, 2009, 2012, 2015, 2018, 2021]}
            breaks={[2014]}
          />
          <p>
            Insee adjusts for lower fertility before migration. Mayotte enters the population in 2014.{' '}
            <a href={sources.france}>Insee, Figures 1 and 2</a> · <a href={sources.franceData}>Tables ↓</a>
          </p>
          <p>
            <a href="#fr-family">Completed family size by birth cohort →</a>
          </p>
        </div>
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Birthplace · 2021', true)}</th>
              <th>{rank.heading('value', 'Births per woman')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>
                  <a href={sources.france}>{row.value.toFixed(1)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

function Content({ book, desk }: { book: BirthBook; desk: DeskProps }) {
  const options = birthOptions({ book, query: useQuery() })
  const { id, countries, choose } = desk
  const { metric, origin, index, year } = options
  const place = book.places[id]
  const record = place?.records[index]
  const name = countries.find((c) => c.id === id)?.name ?? id
  const view: View = { ...desk, ...options, book, place, record, name }
  const marks: Mark[] = countries.map((country) => {
    const row = book.places[country.id]?.records[index]
    const datum = birthValue({ record: row, group: origin })
    const label = birthLabel({ datum, metric, brief: true })
    const detail =
      datum[metric] == null
        ? 'No compatible observation'
        : metric === 'share'
          ? number(datum.births) + ' of ' + number(datum.total) + ' live births'
          : metric === 'rate'
            ? 'Births per woman · Ages 15–49'
            : number(datum.births) + ' live births'
    return { ...country, value: datum[metric], label, detail }
  })
  const scale = birthScale({ metric, origin })
  const mapped = marks.filter((row) => row.value != null).length
  return (
    <>
      <div className="chapter">
        <h2>{title}</h2>
        <Controls view={view} />
      </div>
      <p className="sub">
        <a href={link(metric)}>{metric === 'rate' ? 'Atlas calculation from Eurostat' : 'Eurostat · Live births'}</a> ·{' '}
        {origins[origin]} · {mapped} countries · {year}
        {metric === 'rate' ? ' · Seven age groups, 15–49' : ' · All maternal ages'}
      </p>
      <div className="birth-grid">
        <div>
          <AtlasMap
            marks={marks}
            scale={scale}
            chosen={id}
            onPick={choose}
            title={title + ' · ' + origins[origin] + ' · ' + measures[metric] + ' · ' + year}
            interactive
            initialView={frame}
          />
        </div>
        <CountryTable view={view} />
      </div>
      <div className="birth-timeline">
        <History view={view} />
      </div>
      <p className="soc-caption">
        <a href={sources.oecd}>Births can cluster after migration.</a> A one-year rate can exceed completed family size.
        {id === 'DNK' && (
          <>
            {' '}
            <a href="#nordic-fertility">Denmark’s separate measure by family origin →</a>
          </>
        )}
      </p>
      {id === 'FRA' && <Adjusted book={book} />}
      <CountryRanks view={view} key={metric} />
      <Calculation view={view} />
    </>
  )
}

export default function Births(desk: DeskProps) {
  const ref = useRef<HTMLElement>(null)
  const [ready, load] = useState(
    () =>
      typeof window !== 'undefined' &&
      (!('IntersectionObserver' in window) || ['#births', '#birth-method'].includes(location.hash)),
  )
  useEffect(() => {
    if (ready || !ref.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          load(true)
          observer.disconnect()
        }
      },
      { rootMargin: '380px 0px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ready])
  const file = useData<BirthBook>(ready ? 'mothers' : undefined)
  return (
    <section id="births" className="soc-births" ref={ref}>
      {!ready ? (
        <h2>{title}</h2>
      ) : file.data ? (
        <Content book={file.data} desk={desk} />
      ) : (
        <Waiting {...file} label="birthplace and births" />
      )}
    </section>
  )
}
