import TableScroll from './TableScroll.tsx'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { divisions, localSources, localTitle } from '../../data/atlas/society/local.ts'
import { acsDivisions, acsSources, localGeography, localAgeLink } from '../../data/atlas/society/us-local.ts'
import { indiaDivisions, indiaSources } from '../../data/atlas/society/india-local.ts'
import { regionalSources } from '../../data/atlas/society/regional.ts'
import { published } from '../../model/atlas-sections.ts'
import { cantonVoteLink, regionalLink } from '../../model/society/regionalLinks.ts'
import { figure } from '../../model/society/figures.ts'
import {
  divisionQuery,
  localScope,
  localView,
  type LocalBook,
  type LocalBoundaries,
} from '../../model/society/local.ts'
import type { LocalReading } from '../../model/society/regions.ts'
import { Waiting, Series } from './Series.tsx'
import { useData, useQuery, updateQuery } from './useData.ts'
import RegionalMap from './RegionalMap.tsx'
import './regions.css'
import './local.css'

type View = ReturnType<typeof localView>
const chooseDistrict = (district: string) => updateQuery({ district })
const chooseGroup = (localGroup: number) => updateQuery({ localGroup })
const scrollUp = () => document.querySelector('#local')?.scrollIntoView({ block: 'start' })
const number = (value?: number | null, brief = false) => figure({ value, abbreviated: brief })
const percent = (value?: number | null) => figure({ value, decimals: 2, suffix: '%' })
const approximate = (view: View) => (view.scope === 'sc' || view.sheet.precision || view.measure.estimate ? '≈' : '')
const surveyPercent = (value?: number | null) => figure({ value, decimals: 1, suffix: '%' })
const comparison = (view: View, datum: ReturnType<View['value']>) =>
  (view.sheet.precision ? surveyPercent : percent)(datum.pct)
const marginText = (view: View, datum: ReturnType<View['value']>) =>
  datum.margin == null
    ? ''
    : '±' + (view.sheet.precision?.relative ? surveyPercent(datum.margin) : number(datum.margin))
function Options({ view, options, change }: { view: View; options: string[]; change: (division: string) => void }) {
  const { scope, config, topic, topics, sheet, groups, group, count, base, households } = view
  const us = Object.hasOwn(acsDivisions, scope)
  const india = Object.hasOwn(indiaDivisions, scope)
  return (
    <div className="community-options local-options">
      {options.length > 1 && (
        <select aria-label="Census jurisdiction" value={scope} onChange={(e) => change(e.target.value)}>
          {options.map((k) => (
            <option key={k} value={k}>
              {divisions[k].heading} ·{' '}
              {us
                ? k === 'usa'
                  ? 'States'
                  : 'Counties'
                : india
                  ? k === 'ind'
                    ? 'States and territories'
                    : 'Districts'
                  : divisions[k].date}
            </option>
          ))}
        </select>
      )}
      <select
        value={topic}
        aria-label="Local census question"
        onChange={(e) => updateQuery({ localTopic: e.target.value, localGroup: null, localBase: null })}
      >
        {topics.map((k) => (
          <option value={k} key={k}>
            {config.topics[k].name}
          </option>
        ))}
      </select>
      {sheet.strata.length > 1 && (
        <select
          aria-label={sheet.annual ? 'Regional survey year' : 'Local census base'}
          value={base}
          onChange={(e) =>
            updateQuery(
              sheet.annual ? { localYear: sheet.strata[Number(e.target.value)] } : { localBase: e.target.value },
            )
          }
        >
          {sheet.strata.map((s, i) => (
            <option value={i} key={s}>
              {s === 'Total - Age' ? 'All ages' : s}
            </option>
          ))}
        </select>
      )}
      <select
        className="local-choice"
        value={group}
        aria-label="Local map category"
        onChange={(e) => chooseGroup(Number(e.target.value))}
      >
        {groups.map(({ i, short }) => (
          <option key={i} value={i}>
            {short}
          </option>
        ))}
      </select>
      <select
        aria-label="Local map units"
        value={count ? 'count' : 'share'}
        onChange={(e) => updateQuery({ localUnit: e.target.value })}
      >
        <option value="share">Share</option>
        <option value="count">{households ? 'Households' : 'People'}</option>
      </select>
    </div>
  )
}

function Observation({
  view,
  datum,
  asCount,
  small = false,
}: {
  view: View
  datum: ReturnType<View['value']>
  asCount: boolean
  small?: boolean
}) {
  if (datum.n == null || (!asCount && datum.pct == null)) return <>—</>
  const prefix = approximate(view)
  return (
    <a
      href={datum.national && view.measure.national ? view.measure.national : view.measure.url}
      title={
        datum.pct == null
          ? 'No people in the selected base'
          : prefix +
            number(datum.n) +
            ' ÷ ' +
            number(datum.total) +
            ' = ' +
            comparison(view, datum) +
            (datum.margin != null ? ' · Count ' + marginText(view, datum) : '')
      }
    >
      {prefix}
      {asCount ? number(datum.n, small) : comparison(view, datum)}
      {datum.caution && !asCount && '†'}
    </a>
  )
}

function AreasList({ view, code }: { view: View; code: string }) {
  const rank = useRanking(view.count ? 'count' : 'pct')
  const { rows, measure, config, households } = view
  const order = rank.sort(rows, {
    name: (r) => r.area.name,
    count: (r) => r.n,
    total: (r) => r.total,
    pct: (r) => r.pct,
  })
  return (
    <details className="soc-notes local-ranks">
      <summary>
        {config.count} areas · {view.selected.short}
      </summary>
      <TableScroll label="local areas" className="scroll community-list local-all" key={rank.key}>
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', config.region, true)}</th>
              <th>{rank.heading('count', households ? 'Count' : 'People')}</th>
              <th>{rank.heading('total', 'Base')}</th>
              <th>{rank.heading('pct', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {order.map((r) => (
              <tr key={r.area.id} className={r.area.id === code ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="census-term"
                    aria-pressed={r.area.id === code}
                    onClick={() => {
                      chooseDistrict(r.area.id)
                      scrollUp()
                    }}
                  >
                    {r.area.name}
                  </button>
                </th>
                <td>
                  <Observation view={view} datum={r} asCount small />
                </td>
                <td>
                  <a href={measure.denominator ?? measure.url} title={number(r.total)}>
                    {approximate(view)}
                    {number(r.total, true)}
                  </a>
                </td>
                <td>
                  <Observation view={view} datum={r} asCount={false} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </details>
  )
}

function Profile({ id, view, code }: { id: string; view: View; code: string }) {
  const [term, set] = useState('')
  const query = useQuery()
  const rank = useRanking('default')
  const { config, rows, group, place, sheet, count, value, groups, measure, households } = view
  const current = rows.find((r) => r.area.id === code) ?? place
  const ballot = cantonVoteLink({ id, district: place.area.id, query })
  const selected = value(current.area.id)
  const base = selected.total
  const quality = sheet.quality?.[current.area.id]
  const filtered = groups.filter((r) => r.label.toLocaleLowerCase('en').includes(term.toLocaleLowerCase('en').trim()))
  const data = rank.sort(
    filtered.map((r) => ({ ...r, local: value(current.area.id, r.i), nation: value('total', r.i) })),
    {
      label: (r) => r.short,
      count: (r) => r.local.n,
      share: (r) => r.local.pct,
      reference: (r) => r.nation.pct,
    },
  )
  const names = useMemo(() => [...rows].sort((a, b) => a.area.name.localeCompare(b.area.name)), [rows])
  return (
    <div className="local-profile">
      <div className="local-title">
        <select aria-label="Local census area" value={place.area.id} onChange={(e) => chooseDistrict(e.target.value)}>
          {names.map((r) => (
            <option key={r.area.id} value={r.area.id}>
              {r.area.name}
            </option>
          ))}
        </select>
        {id === 'IND' ? (
          <a href="/societies/?country=IND#regions">2019 age map →</a>
        ) : (
          <a href={regionalLink({ id, query, href: localAgeLink({ scope: view.scope, id, district: place.area.id }) })}>
            Age profile →
          </a>
        )}
        {ballot && published.includes('politics') && <a href={ballot}>Federal votes →</a>}
      </div>
      <h3>
        {current.area.name} ·{' '}
        <a href={measure.denominator ?? measure.url}>
          {base != null && approximate(view)}
          {number(base)}
        </a>{' '}
        {households ? 'households' : 'people'}
      </h3>
      {sheet.precision && (
        <p className="soc-caption local-confidence">
          {view.selected.short} ·{' '}
          {selected.n == null ? (
            'Suppressed'
          ) : (
            <a href={measure.url}>
              {number(selected.n)} {marginText(view, selected)} {selected.caution ? '†' : ''}
              {sheet.precision.relative === false && selected.margin == null && ' · Controlled'}
            </a>
          )}
        </p>
      )}
      {quality && (
        <p className="soc-caption">
          <a href={measure.url}>Non-response {percent(quality[0])}</a>
          {quality[1] ? ' · Incomplete reserve or settlement coverage' : ''}
        </p>
      )}
      {groups.length > 24 && (
        <input
          type="search"
          value={term}
          aria-label="Find a local census category"
          placeholder={'Search ' + groups.length + ' categories'}
          onChange={(e) => set(e.target.value)}
        />
      )}
      <TableScroll label="local census categories" className="scroll community-list local-grid" key={rank.key}>
        <table>
          <thead>
            <tr>
              <th>{rank.heading('label', measure.name, true)}</th>
              <th>{rank.heading('count', households ? 'Count' : 'People')}</th>
              <th>{rank.heading('share', 'Local')}</th>
              <th title={config.reference}>
                {rank.heading('reference', config.reference.length > 10 ? 'Overall' : config.reference)}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.i} className={r.i === group ? 'selected' : ''}>
                <th scope="row">
                  <button
                    title={r.label}
                    className="census-term"
                    type="button"
                    aria-pressed={r.i === group}
                    onClick={() => {
                      chooseGroup(r.i)
                      if (window.matchMedia('(max-width: 840px)').matches) scrollUp()
                    }}
                  >
                    {r.short}
                  </button>
                </th>
                <td>
                  <Observation view={view} datum={r.local} asCount small={!count || !!sheet.precision} />
                </td>
                <td>
                  <Observation view={view} datum={r.local} asCount={false} />
                </td>
                <td>
                  <Observation view={view} datum={r.nation} asCount={false} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.length && <p className="soc-caption">No matching category.</p>}
      </TableScroll>
    </div>
  )
}

function Credit({ view }: { view: View }) {
  const { scope, measure } = view
  const refs = localSources
  if (Object.hasOwn(indiaDivisions, scope))
    return (
      <>
        <p className="soc-credit">
          Office of the Registrar General &amp; Census Commissioner, India · Census 2011 · Open Government Data Platform
          India · <a href={indiaSources.religion}>C-01 Religious community, catalogue 13 Jan 2017</a> ·{' '}
          <a href={indiaSources.language}>C-16 Mother tongue, catalogue 16 Sep 2020</a> ·{' '}
          <a href={indiaSources.licence}>Government Open Data License – India</a>.
        </p>
        <p className="soc-credit">
          {view.topic === 'language' ? (
            <a href={indiaSources.extract}>C-16 extract by Choudhary &amp; Shetwe · censusindia 0.3.0</a>
          ) : (
            <a href={indiaSources.sheets}>C-01 spreadsheets archived by Mady356</a>
          )}{' '}
          · <a href={indiaSources.geography}>DataMeet · 2011 districts</a>, simplified and grouped by state ·{' '}
          <a href={indiaSources.shapeLicence}>CC BY 2.5 India</a> ·{' '}
          <a href={'/atlas/society/local/' + scope + '.json'}>Tables ↓</a>
        </p>
      </>
    )
  if (Object.hasOwn(acsDivisions, scope))
    return (
      <p className="soc-credit">
        <a href={acsSources.files}>
          US Census Bureau · {scope === 'pri' ? 'Puerto Rico' : 'American'} Community Survey
        </a>{' '}
        · 2020–24 five-year estimates. Shares use the selected survey base.{' '}
        <a href={acsSources.controls}>Controlled estimates</a> have no published margin.{' '}
        <a href={regionalSources.usMap}>2025 boundaries</a> · <a href={acsSources.reuse}>Reuse</a> ·{' '}
        <a href={'/atlas/society/local/' + scope + '.json'}>Tables ↓</a>
      </p>
    )
  return (
    <>
      {scope === 'bra' ? (
        <p className="soc-credit">
          IBGE · Censo Demográfico 2022 · <a href={refs.brazilReuse}>Federal open data policy</a> · 26 states and the
          Federal District.{' '}
          {measure.estimate ? (
            <a href={refs.brazilSample}>Religion sample</a>
          ) : view.topic === 'colour' ? (
            <a href={refs.brazilRace}>Five groups and non-response</a>
          ) : view.topic === 'indigenous' ? (
            <a href={refs.brazilQuestions}>Two census questions</a>
          ) : (
            <a href={refs.brazilEthnic}>Peoples and languages</a>
          )}
          .
        </p>
      ) : scope === 'che' ? (
        <p className="soc-credit">
          <a href={measure.url}>Swiss Federal Statistical Office · Structural Survey</a>
          {measure.national && (
            <>
              {' '}
              · <a href={measure.national}>Swiss reference table</a> ·{' '}
              <a href={refs.swissMigration}>Migration background</a>
            </>
          )}
          . Permanent residents aged 15+ in private households, excluding diplomats, international officials and their
          families. Counts rounded to people. <a href={refs.swissReuse}>© FSO 2026</a>.
        </p>
      ) : scope === 'can' ? (
        <p className="soc-credit">
          Adapted from Statistics Canada, 2021 Census of Population,{' '}
          <a href={measure.url}>{measure.source.split(' · ').at(-1)}</a>. This does not constitute an endorsement by
          Statistics Canada of this product. <a href={refs.canada}>Open Licence</a>. Published counts are rounded. The
          table excludes incompletely enumerated reserves and settlements.
        </p>
      ) : (
        <p className="soc-credit">
          {scope === 'sc' ? (
            <>
              <a href={refs.nrs}>National Records of Scotland</a> · <a href={refs.nrsIndex}>2022 Census Index</a> ·{' '}
              <a href={refs.nrsDisclosure}>Statistical disclosure control</a>.{' '}
              <a href={refs.nrsReuse}>Contains NRS data © Crown copyright and database right 2022–25.</a>
            </>
          ) : scope === 'ew' ? (
            <>
              <a href={refs.ons}>Office for National Statistics · Nomis</a> ·{' '}
              <a href={measure.file}>{measure.source} tables ↓</a>. Upper-tier local authorities on the 2021 geography,
              including undivided Cumbria.
            </>
          ) : (
            <>
              <a href={refs.ni}>NISRA · 2021 Census, phase 1</a> · <a href={refs.niReuse}>Crown copyright</a>.
            </>
          )}{' '}
          Contains public sector information licensed under the <a href={refs.crown}>Open Government Licence v3.0</a>.
          Statistical protection can change totals slightly between tables.
        </p>
      )}
      <p className="soc-credit">
        <a href={regionalSources.jrc}>Montgomery et al. · EC Joint Research Centre · GHS-SPAS R2026</a> · © European
        Union 1995–2026 · <a href={regionalSources.license}>CC BY 4.0</a> · Simplified boundaries ·{' '}
        <a href={'/atlas/society/local/' + scope + '.json'}>Tables ↓</a>
      </p>
    </>
  )
}
function History({ view }: { view: View }) {
  const { place, count, value, group, sheet, measure, year, selected } = view
  const years = sheet.strata.map(Number).reverse()
  const series = (area: string) => sheet.strata.map((_, i) => value(area, group, i).value).reverse()
  const lines = [{ label: place.area.name, values: series(place.area.id), href: measure.url }]
  if (!count)
    lines.push({ label: view.config.reference, values: series('total'), href: measure.national ?? measure.url })
  const caution = sheet.strata.some((_, i) => value(place.area.id, group, i).caution)
  return (
    <div className="local-history">
      <Series
        year={year}
        years={years}
        lines={lines}
        select={(localYear) => updateQuery({ localYear })}
        title={selected.short}
        unit={count ? 'people' : 'share'}
        format={(v, exact) => (count ? number(v, !exact) : surveyPercent(v))}
        ticks={years.filter((y, i) => !i || i === years.length - 1 || y % 5 === 0)}
      />
      {caution && (
        <p className="soc-caption">
          Some annual estimates use fewer than 50 responses. Select a year to check its count interval.
        </p>
      )}
    </div>
  )
}

function Content({
  book,
  regions,
  scope,
  options,
  id,
  district,
}: {
  book: LocalBook
  regions: LocalBoundaries
  scope: string
  options: string[]
  id: string
  district: string
}) {
  const key = useQuery().toString()
  const [preview, show] = useState<string>()
  const inspect = useCallback((row?: LocalReading) => show(row?.area.id), [])
  const view = useMemo(
    () => localView({ scope, book, regions, district, query: new URLSearchParams(key) }),
    [scope, book, regions, district, key],
  )
  const { config, measure, rows, scale, count, households, selected, national, place } = view
  const code = preview ?? place.area.id
  const acs = Object.hasOwn(acsDivisions, scope)
  const next = scope === 'usa' ? 'us' + place.area.id : 'usa'
  const change = (division: string) => updateQuery(divisionQuery({ division, view, book }))
  return (
    <>
      <Options {...{ view, options, change }} />
      <p className="soc-caption">
        <a href={measure.url}>{measure.source}</a> · {acs ? '2020–24' : view.year} ·{' '}
        {scope === 'che' ? 'Ages 15+ · ' : ''}
        {measure.detail}
        {measure.denominator && (
          <>
            {' '}
            <a href={measure.denominator}>Population base</a>
          </>
        )}
      </p>
      {scope === 'sc' && (
        <p className="soc-caption">
          Approximate sums across <a href={localSources.nrs}>7,392 protected data zones</a>, rounded to hundreds. Sums
          below 500 are hidden.
        </p>
      )}
      {scope === 'che' && (
        <p className="soc-caption">
          <a href={localSources.swissConfidence}>± relative confidence interval for the count</a> · † 5–49 observations
          · 4 or fewer withheld
        </p>
      )}
      {acs && (
        <p className="soc-caption">
          <a href={acsSources.uncertainty}>± 90% margin of error for the count</a> · † Margin at least as large as the
          count or base.
        </p>
      )}
      {id === 'USA' && (
        <p className="soc-caption">
          {Object.hasOwn(acsDivisions, next) ? (
            <button type="button" className="area-pick" onClick={() => change(next)}>
              {scope === 'usa' ? place.area.name + ' · Counties →' : '← United States · All states'}
            </button>
          ) : (
            'District of Columbia · Single county equivalent'
          )}
        </p>
      )}
      {id === 'IND' && (
        <p className="soc-caption">
          <button
            type="button"
            className="area-pick"
            onClick={() => change(scope === 'ind' ? 'in' + place.area.id : 'ind')}
          >
            {scope === 'ind' ? place.area.name + ' · Districts →' : '← India · States and territories'}
          </button>{' '}
          · Historical boundaries from the 2011 census
        </p>
      )}
      <div className="soc-row local-current">
        <h3>{selected.short}</h3>
        <span>
          {config.reference} · <Observation view={view} datum={national} asCount />{' '}
          {households ? 'households' : 'people'} · <Observation view={view} datum={national} asCount={false} />
        </span>
      </div>
      <div className="regional-panels local-panels">
        <div className="local-chart">
          <RegionalMap
            key={[view.topic, view.base, view.group, count].join('-')}
            {...{ rows, scale }}
            labels={regions.labels}
            initial={config.initial}
            source={measure.url}
            title={measure.name}
            settings={{ unit: count ? 'people' : 'share' }}
            selected={place}
            pick={chooseDistrict}
            onInspect={inspect}
          />
          {view.sheet.annual && <History view={view} />}
        </div>
        <Profile {...{ view, code, id }} key={view.topic} />
      </div>
      <AreasList view={view} code={place.area.id} key={String(count)} />
      <Credit view={view} />
    </>
  )
}

function Loader({ id, scope, district, options }: { id: string; scope: string; district: string; options: string[] }) {
  const records = useData<LocalBook>('local/' + scope)
  const shapes = useData<LocalBoundaries>(
    id === 'IND' ? 'historic/' + scope : 'regions/' + localGeography({ id, scope }),
  )
  if (!records.data) return <Waiting {...records} label="regional census tables" />
  if (!shapes.data) return <Waiting {...shapes} label="local boundaries" />
  return <Content {...{ id, scope, district, options }} book={records.data} regions={shapes.data} />
}

export default function CommunityLocal({ id }: { id: string }) {
  const host = useRef<HTMLElement>(null)
  const [visible, ready] = useState(
    () => typeof window !== 'undefined' && (!('IntersectionObserver' in window) || location.hash === '#local'),
  )
  const query = useQuery()
  const scope = localScope({ id, query })
  useEffect(() => {
    if (!host.current || visible) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) ready(true)
      },
      { rootMargin: '500px' },
    )
    observer.observe(host.current)
    return () => observer.disconnect()
  }, [visible])
  return (
    <section id="local" ref={host} className="community-block local-census">
      <div className="chapter">
        <h2>
          {localTitle({ id })} · {divisions[scope.scope].heading}
        </h2>
      </div>
      {visible ? (
        <Loader id={id} {...scope} key={scope.scope} />
      ) : (
        <p className="soc-caption">Local geography and census tables</p>
      )}
    </section>
  )
}
