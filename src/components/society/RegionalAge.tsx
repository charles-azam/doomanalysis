import TableScroll from './TableScroll.tsx'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { areaOrigin, regionalCaveat, regionalSources } from '../../data/atlas/society/regional.ts'
import { localCountries, localTitle } from '../../data/atlas/society/local.ts'
import { published } from '../../model/atlas-sections.ts'
import { cantonVoteLink, regionalLink } from '../../model/society/regionalLinks.ts'
import { useRanking } from '../useRanking.tsx'
import {
  ageScale,
  areaText,
  availableAges,
  availableUnits,
  countyProfile,
  localReading,
  regionChoice,
  regionalMeasures,
  regionalUnits,
  type LocalReading,
  type RegionalSheet,
  type RegionSelection,
} from '../../model/society/regions.ts'
import type { MagnitudeScale } from '../../model/map-scale.ts'
import { Waiting } from './Series.tsx'
import RegionalDetail from './RegionalDetail.tsx'
import RegionalMap from './RegionalMap.tsx'
import { useQuery, updateQuery, useData } from './useData.ts'
import './regions.css'

type Props = { id: string; name: string }
type View = Props & { data: RegionalSheet; profile: string }
const anchors = (id: string, key: string) => id + '.' + key
const simplify = (input: string) => input.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

function AreaList({
  rows,
  pick,
  selected,
  show,
  settings,
  scale,
  survey,
}: {
  rows: LocalReading[]
  pick: (id: string) => void
  selected: LocalReading
  show: (id?: string) => void
  settings: RegionSelection
  scale: MagnitudeScale
  survey: boolean
}) {
  const [filter, search] = useState('')
  const [limit, setLimit] = useState(100)
  const sort = useRanking()
  const term = simplify(filter)
  const { unit, year, prior } = settings
  const share = unit === 'share' || unit === 'change'
  const measure = share ? 'share' : 'people'
  const difference = share ? 'change' : 'growth'
  const current = (row: LocalReading) => (share ? row.current?.percent : row.current?.count)
  const earlier = (row: LocalReading) => (share ? row.earlier?.percent : row.earlier?.count)
  const matched = term ? rows.filter((r) => simplify(r.area.name + ' ' + r.area.id).includes(term)) : rows
  const ordered = sort.sort(matched, {
    name: (r) => r.area.name,
    value: (r) => r.value,
    current,
    earlier,
    change: (r) => r.difference,
    sample: (r) => r.current?.sample,
  })
  const max = ordered.length
  return (
    <div className="regional-ranking">
      {rows.length > 10 && (
        <input
          type="search"
          aria-label="Find a local area"
          placeholder="Find an area"
          value={filter}
          onChange={(e) => {
            search(e.target.value)
            setLimit(100)
          }}
        />
      )}
      <TableScroll
        label="regional age table"
        className="scroll regional-scroll"
        key={term + sort.key}
        onPointerLeave={() => show()}
      >
        <table aria-label="Areas by selected measure">
          <thead>
            <tr>
              <th>{sort.heading('name', 'Area', true)}</th>
              {survey && !prior && <th>{sort.heading('sample', 'Sample')}</th>}
              {prior && <th>{sort.heading('earlier', String(prior))}</th>}
              <th>{sort.heading(unit === measure ? 'value' : 'current', String(year))}</th>
              {prior && <th>{sort.heading(unit === difference ? 'value' : 'change', share ? 'Δ pp' : '%/yr')}</th>}
            </tr>
          </thead>
          <tbody>
            {ordered.slice(0, limit).map((r) => (
              <tr
                key={r.area.id}
                className={selected === r ? 'selected' : ''}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') show(r.area.id)
                }}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="area-pick"
                    aria-pressed={selected === r}
                    title={r.area.name + ' · ' + r.area.id}
                    onClick={() => pick(r.area.id)}
                    onFocus={() => show(r.area.id)}
                    onBlur={() => show()}
                  >
                    <i style={{ background: scale.shade(r.value) }} />
                    {r.area.name}
                  </button>
                </th>
                {survey && !prior && <td>{r.current?.sample?.toLocaleString('en-US') ?? '—'}</td>}
                {prior && <td>{areaText({ value: earlier(r), unit: measure, short: true })}</td>}
                <td>
                  <a
                    className={unit === measure ? 'strong' : ''}
                    href="#regional-method"
                    onClick={() => pick(r.area.id)}
                  >
                    {areaText({ value: current(r), unit: measure, short: true })}
                  </a>
                </td>
                {prior && (
                  <td>
                    <a
                      className={unit === difference ? 'strong' : ''}
                      href="#regional-method"
                      onClick={() => pick(r.area.id)}
                    >
                      {areaText({ value: r.difference, unit: difference, short: true }).replace(' pp', '')}
                    </a>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!max && <p className="soc-caption">No matching areas.</p>}
        {limit < max && (
          <button type="button" className="area-pick" onClick={() => setLimit((n) => n + 100)}>
            More areas · {limit.toLocaleString('en-US')} of {max.toLocaleString('en-US')}
          </button>
        )}
      </TableScroll>
    </div>
  )
}

function Notes({ data, profile, id, selected }: View & { selected: LocalReading }) {
  const origin = areaOrigin({ id, source: data.sources.at(-1)! })
  const source = regionalSources
  const domestic = ['FRA', 'USA', 'PRI'].includes(id)
  return (
    <>
      <details className="soc-notes" id="regional-method">
        <summary>Regional figures · sources and calculations</summary>
        <p>
          <a href={'/atlas/society/regions/' + profile + '.json'}>Local data ↓</a> · {selected.area.name} · Code{' '}
          {selected.area.id} · <a href={origin.href}>{origin.name}</a> ·{' '}
          <a href={origin.download}>{domestic ? 'Source table ↓' : 'Full country archive ↓'}</a>
        </p>
        <p>
          {data.kind === 'survey'
            ? 'The survey counts people in sampled households. Shares divide each weighted age group by all weighted age groups in the area. Sampling uncertainty can be large in small areas.'
            : 'Age shares divide each group by all residents with recorded age. Population totals include residents with unreported age.'}
        </p>
        {data.years.length > 1 && (
          <p>
            Δ pp subtracts the earlier share from the later share, in percentage points.
            {data.kind === 'count' &&
              ' Annual growth compounds over the interval. Divide the later count by the earlier count, take the root for the number of years and subtract one.'}
            {!domestic &&
              ' Earlier observations require the same area code, name, geometry, age bands and source series.'}
          </p>
        )}
        {id === 'FRA' && (
          <p>
            January estimates by department. The four older overseas departments enter in 1990 and Mayotte in 2014.
            Figures for 2024–26 are provisional. Mayotte’s estimates exclude its 2025–26 census.{' '}
            <a href={source.frenchBalance}>Change by period ↓</a>
          </p>
        )}
        {(id === 'USA' || id === 'PRI') && (
          <p>
            Vintage 2025 · 1 July population on January 2025 boundaries.{' '}
            {id === 'USA' && (
              <>
                States sum their counties and county equivalents. The residual is change outside births, deaths and net
                migration. <a href={source.usChange}>Components ↓</a>
              </>
            )}
          </p>
        )}
        {!domestic && (
          <>
            <p>
              <a href={source.guide}>GHS-SPAS · Methods, questions 7–8</a> · Statistical boundaries follow each source.
              A year names the selected release’s observation or survey round. Fieldwork can span more than one year.
            </p>
            <p>{data.sources.join(' · ')}</p>
          </>
        )}
        <p>Equal-area projection. Simplified boundaries. Each inset has its own scale.</p>
      </details>
      <p className="soc-credit">
        {id === 'FRA' ? (
          <>
            <a href={source.insee}>Source: Insee</a> · Tables updated 23 Dec 2025 ·{' '}
            <a href={source.ign}>IGN ADMIN EXPRESS COG CARTO PE 2026</a> · <a href={source.open}>Licence Ouverte 2.0</a>
          </>
        ) : id === 'USA' || id === 'PRI' ? (
          <>
            <a href={source.census}>US Census Bureau · {data.sources[0]}</a> ·{' '}
            <a href={source.usMap}>Cartographic boundaries 2025</a>
          </>
        ) : (
          <>
            <a href={source.jrc}>Montgomery et al. · EC Joint Research Centre · GHS-SPAS R2026</a> · © European Union
            1995–2026 · <a href={source.license}>CC BY 4.0</a> · Regrouped ages and simplified boundaries
            {data.sources[0].includes('_USCB_') &&
              ' · US Census Bureau, Population Division, International Programs Center'}
            {id === 'GBR' &&
              ' · Contains public sector information licensed under the Open Government Licence v3.0 · ONS Crown copyright'}
            {id === 'CAN' &&
              ' · Adapted from Statistics Canada census division estimates. This does not constitute endorsement by Statistics Canada.'}
            {id === 'HKG' && ' · Government of the Hong Kong SAR, Census and Statistics Department and DATA.GOV.HK'}
          </>
        )}
      </p>
    </>
  )
}

function Content(view: View) {
  const { name, profile, data, id } = view
  const query = useQuery()
  const [hover, show] = useState<string>()
  const { measure, year, prior, unit } = regionChoice({ query, data })
  const settings = useMemo(() => ({ measure, year, prior, unit }), [measure, year, prior, unit])
  const rows = useMemo(() => data.areas.map((area) => localReading({ data, area, settings })), [data, settings])
  const scale = useMemo(() => ageScale(settings), [settings])
  const pick = useCallback((key: string) => updateQuery({ area: anchors(profile, key) }), [profile])
  const preview = rows.find((r) => r.area.id === hover)
  const active = query.get('area')
  const size = (r: LocalReading) => r.current?.total ?? r.current?.sample ?? 0
  const selected =
    rows.find((r) => active === anchors(profile, r.area.id)) ??
    rows.reduce((first, next) => (size(next) > size(first) ? next : first))
  const source = data.sources[data.years.indexOf(year)]
  const ballot = cantonVoteLink({ id, district: selected.area.id, query })
  const origin = areaOrigin({ id, source })
  const change = unit === 'change' || unit === 'growth'
  const title = regionalMeasures[measure] + ' · ' + (change ? prior + '–' : '') + year
  const groups = availableUnits({ data, measure, prior })
  const counties = profile !== id
  const areaCount = rows.filter((r) => r.value != null).length
  const brief = data.kind === 'survey' ? 'Weighted household survey' : 'Population'
  return (
    <>
      <div className="chapter">
        <h2>
          {name} · Age by {counties ? 'county' : id === 'FRA' ? 'department' : id === 'USA' ? 'state' : 'area'}
        </h2>
        <div className="regional-options">
          <select
            aria-label="Regional age group"
            value={measure}
            onChange={(e) => updateQuery({ regional: e.target.value })}
          >
            {availableAges(data).map((m) => (
              <option value={m} key={m}>
                {regionalMeasures[m]}
              </option>
            ))}
          </select>
          {groups.length > 1 && (
            <select
              aria-label="Regional unit"
              value={unit}
              onChange={(e) => updateQuery({ regionalUnit: e.target.value })}
            >
              {groups.map((u) => (
                <option value={u} key={u}>
                  {regionalUnits[u]}
                </option>
              ))}
            </select>
          )}
          {prior != null && (
            <label>
              From{' '}
              <select
                aria-label="Earlier regional year"
                value={prior}
                onChange={(e) => updateQuery({ areaFrom: e.target.value })}
              >
                {data.years
                  .filter((y) => y < year)
                  .map((y) => (
                    <option key={y}>{y}</option>
                  ))}
              </select>
            </label>
          )}
          {data.years.length > 1 && (
            <label>
              {prior ? 'To' : 'Year'}{' '}
              <select
                aria-label="Regional observation year"
                value={year}
                onChange={(e) => updateQuery({ areaYear: e.target.value })}
              >
                {data.years
                  .slice()
                  .reverse()
                  .map((y) => (
                    <option key={y}>{y}</option>
                  ))}
              </select>
            </label>
          )}
        </div>
      </div>
      <p className="sub">
        <a href={origin.href}>{origin.name}</a> · {origin.date} {year}
        {id === 'FRA' && year >= 2024 ? ' (provisional)' : ''} · {areaCount.toLocaleString('en-US')} areas · {brief}
        {regionalCaveat[id] ? ' · ' + regionalCaveat[id] : ''}
      </p>
      {id === 'USA' && (
        <p className="soc-caption">
          {counties ? (
            <button
              type="button"
              className="area-pick"
              onClick={() => updateQuery({ state: null, area: anchors('USA', profile.slice(2)) })}
            >
              ← United States · All states
            </button>
          ) : selected.area.id !== '11' ? (
            <button
              type="button"
              className="area-pick"
              onClick={() => updateQuery({ state: selected.area.id, area: null })}
            >
              {selected.area.name} · Counties →
            </button>
          ) : (
            'District of Columbia · Single county equivalent'
          )}
        </p>
      )}
      <div className="regional-panels" key={title + unit}>
        <RegionalMap {...{ rows, pick, selected, preview, scale, settings, title }} labels={data.labels} />
        <AreaList {...{ rows, pick, selected, show, scale, settings }} survey={data.kind === 'survey'} />
      </div>
      <RegionalDetail {...{ data, id, selected, settings }} />
      {id === 'IND' ? (
        <p className="soc-caption">
          <a href="/societies/communities/?country=IND#local">
            2011 census · Religion and mother tongue on historical boundaries →
          </a>
        </p>
      ) : (
        localCountries[id] && (
          <p className="soc-caption">
            <a
              href={regionalLink({
                id,
                query,
                href: '/societies/communities/?country=' + id + '&district=' + selected.area.id + '#local',
              })}
            >
              {selected.area.name} · {localTitle({ id })} →
            </a>
            {ballot && published.includes('politics') && (
              <>
                {' '}
                · <a href={ballot}>Federal votes →</a>
              </>
            )}
          </p>
        )
      )}
      <Notes {...view} selected={selected} />
    </>
  )
}

function DeferredArea({ id, name }: Props) {
  const query = useQuery()
  const nation = useData<RegionalSheet>('regions/' + id)
  const state = countyProfile({ id, data: nation.data, state: query.get('state') })
  const counties = useData<RegionalSheet>(state && 'regions/' + state.path)
  const current = state ? counties : nation
  if (!current.data) return <Waiting {...current} label="regional observations" />
  if (!current.data.areas)
    return (
      <>
        <h2>{name} · Regional age profiles</h2>
        <p className="sub">
          No verified regional age table in this edition. <a href={regionalSources.jrc}>GHS-SPAS coverage</a>
        </p>
      </>
    )
  return (
    <Content
      id={id}
      profile={state?.path ?? id}
      key={state?.path ?? id}
      name={state?.name ?? name}
      data={current.data}
    />
  )
}

export default function RegionalAge(props: Props) {
  const ref = useRef<HTMLElement>(null)
  const [ready, begin] = useState(
    () => typeof window !== 'undefined' && (!('IntersectionObserver' in window) || location.hash.startsWith('#region')),
  )
  useEffect(() => {
    if (!ref.current || ready) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          begin(true)
          observer.disconnect()
        }
      },
      { rootMargin: '350px 0px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ready])
  return (
    <section id="regions" className="regional-profiles" ref={ref}>
      {ready ? <DeferredArea {...props} /> : <h2>{props.name} · Regional age profiles</h2>}
    </section>
  )
}
