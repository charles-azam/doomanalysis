import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  ausSources as refs,
  operationMap,
  states,
  statusNames,
  statusOf,
  surveyNames,
  type AustralianSite,
  type AustralianSurvey,
  type AustralianView,
  type Status,
} from '../../model/resources/australia.ts'
import data from '../../data/atlas/resources/australia.json'

type Props = { view: AustralianView; select: (request: Partial<AustralianView['focus']>) => void }
const nameOf = (m: AustralianSite) => m.name + ' · ' + m.state + ' · ' + statusNames[statusOf(m)]

function LegendMark({ status }: { status: Status }) {
  return <i aria-hidden="true" className={'au-symbol ' + status} />
}
function SiteMap({
  view,
  select,
  site,
  inspect,
}: Props & { site: AustralianSite; inspect: (s?: AustralianSite) => void }) {
  const { sites, focus } = view
  const { viewBox, kmPerUnit: unit, width, bar } = operationMap({ view, data })
  const location = focus.state
  const shapes = Object.entries(data.paths)
  const operation = statusOf(site)
  return (
    <div>
      <div className="au-map">
        <svg
          viewBox={viewBox}
          aria-label={
            view.item.name +
            ' · ' +
            sites.length +
            ' related records. Choose a site or state from the controls beside the map.'
          }
          role="img"
        >
          {shapes.map(([code, path]) => {
            const active = code === site.state
            const canSelect = view.choices.includes(code)
            return (
              <path
                key={code}
                fillRule="evenodd"
                vectorEffect="non-scaling-stroke"
                d={path}
                className={
                  'au-state' +
                  (active ? ' active' : '') +
                  (canSelect ? ' in-use' : '') +
                  (code === location ? ' focused' : '')
                }
                onClick={() => {
                  if (canSelect) select({ state: code === location ? undefined : code })
                }}
              >
                <title>
                  {states[code]}
                  {canSelect ? (code === location ? ' · All states' : ' · Zoom in') : ''}
                </title>
              </path>
            )
          })}
          {[...sites].reverse().map((m) => {
            const status = statusOf(m)
            return (
              <g
                key={m.id}
                transform={'translate(' + m.x + ' ' + m.y + ') scale(' + unit + ')'}
                className={'au-spot ' + status}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') inspect(m)
                }}
                onPointerLeave={() => inspect()}
                onClick={() => select({ site: m.id })}
              >
                <title>{nameOf(m)}</title>
                <circle r={6.8} fill="transparent" />
                {status === 'developing' ? (
                  <path className="au-mark" d="M0 -5.3L5.3 0L0 5.3L-5.3 0Z" />
                ) : status === 'suspended' ? (
                  <path className="au-mark" d="M-3.5 -3.5L3.5 3.5M-3.5 3.5L3.5 -3.5" />
                ) : (
                  <circle className="au-mark" r={status === 'deposit' ? 2.35 : 4.15} />
                )}
              </g>
            )
          })}
          <g transform={'translate(' + site.x + ' ' + site.y + ') scale(' + unit + ')'} className="au-focus">
            <circle r="9" stroke="#fff" strokeWidth="4" fill="none" />
            <circle r="9" stroke="#182927" strokeWidth="1.6" fill="none" />
          </g>
        </svg>
        <div className="au-distance" aria-hidden="true">
          <i style={{ width: (100 * bar) / width + '%' }} />
          {bar} km
        </div>
      </div>
      <div className="au-legend">
        {view.counts
          .filter((c) => c.n)
          .map((c) => (
            <span key={c.status}>
              <LegendMark status={c.status} />
              {c.n} {statusNames[c.status]}
            </span>
          ))}
      </div>
      <div className="au-selected">
        <div className="res-line">
          <strong>
            {site.name} · {site.state}
          </strong>
          <span>
            <LegendMark status={operation} />
            {statusNames[operation]}
          </span>
        </div>
        <p className="res-foot">
          {data[focus.survey].groups[site.group].name.replaceAll('+/-', '±')} ·{' '}
          <a href={refs[focus.survey]} title={'Source record ' + site.id}>
            {Math.abs(site.lat).toFixed(2)}°S {site.lon.toFixed(2)}°E ↗
          </a>
        </p>
      </div>
    </div>
  )
}
function SiteTable({
  view,
  inspect,
  select,
  selected,
}: Props & { inspect: (p?: AustralianSite) => void; selected: AustralianSite }) {
  const ranking = useRanking('status')
  const rows = ranking.sort(view.sites, {
    name: (m) => m.name,
    status: (m) => ({ operating: 4, developing: 3, suspended: 2, deposit: 1 })[statusOf(m)],
    state: (m) => m.state,
  })
  const { state, survey } = view.focus
  const link = survey === 'critical' ? refs.criticalLayers : refs.minesLayers
  return (
    <div>
      <div className="res-line">
        <select
          aria-label="State or territory"
          value={state ?? ''}
          onChange={(e) => select({ state: e.target.value || undefined })}
        >
          <option value="">All states &amp; territories</option>
          {view.choices.map((code) => (
            <option key={code} value={code}>
              {states[code]}
            </option>
          ))}
        </select>
        <a href={link}>{view.sites.length} mapped ↗</a>
      </div>
      <div
        className="scroll res-table-wrap au-sites"
        key={ranking.key + survey + state + view.item.id}
        onPointerLeave={() => inspect()}
      >
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Project', true)}</th>
              <th>{ranking.heading('state', 'State', true)}</th>
              <th>{ranking.heading('status', 'Status')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr
                key={m.id}
                className={selected.id === m.id ? 'selected' : ''}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') inspect(m)
                }}
              >
                <th scope="row">
                  <button type="button" aria-pressed={m.id === view.focus.site} onClick={() => select({ site: m.id })}>
                    {m.name}
                  </button>
                </th>
                <td>{m.state}</td>
                <td>
                  <a href={refs[survey]} title={nameOf(m)}>
                    <LegendMark status={statusOf(m)} />
                    {m.status === 'suspended' ? 'Suspended' : statusNames[statusOf(m)]}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
export function AustralianSites({ view, select }: Props) {
  const [hover, inspect] = useState<AustralianSite>()
  const site = hover ?? view.active
  const { survey } = view.focus
  const heading = view.item.name
  return (
    <section id="australian-sites" className="res-rule au-locations">
      <div className="res-head">
        <div>
          <h3>{heading} · mapped sites</h3>
          {view.dual && (
            <select
              aria-label="Geoscience Australia map"
              value={survey}
              onChange={(e) =>
                select({ survey: e.target.value as AustralianSurvey, state: undefined, site: undefined })
              }
            >
              {Object.entries(surveyNames).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
        <a href="#australia">All minerals ↑</a>
      </div>
      {site ? (
        <>
          <p className="sub">
            December 2025 ·{' '}
            <a href={refs[survey]}>
              {survey === 'critical' ? 'Australian Critical Minerals' : 'Australian Operating Mines'}
            </a>{' '}
            ·{' '}
            {survey === 'critical'
              ? 'Groups include possible by-products. A pin need not produce this mineral.'
              : 'Site status applies to the whole project. Groups can include several minerals.'}
          </p>
          <div className="res-split">
            <SiteMap view={view} select={select} site={site} inspect={inspect} />
            <SiteTable view={view} select={select} selected={site} inspect={inspect} />
          </div>
          <details>
            <summary>Reading site counts and commodity groups</summary>
            <p>
              Each map uses its own classifications. The <a href={refs.minesLayers}>mines survey</a> groups operations
              by principal commodities, such as lithium and tantalum together. The{' '}
              <a href={refs.criticalLayers}>critical minerals survey</a> also maps deposits and possible associated
              minerals. A site may appear in both surveys under different groups. Never add their counts.
            </p>
            <p>
              For example, Beta Hunt is a precious-metals operation in the mines survey. The second survey also
              associates it with the nickel group. Neither point reports tonnage. The national resource tables apply
              separate criteria for mines reporting reserves or contributing to annual production.
            </p>
            <p>
              A development label can follow a positive feasibility study, the start of development or receipt of all
              approvals. It supplies no opening date. Care and maintenance means operations are suspended. Points keep
              the status at the survey date.
            </p>
            <p>
              State boundaries from <a href={refs.boundaries}>the Australian Bureau of Statistics via geoBoundaries</a>,
              2021 · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Simplified in Australian
              Albers. The site list separates nearby points.
            </p>
          </details>
        </>
      ) : (
        <p className="sub">No dedicated commodity group for {heading.toLowerCase()} in these two surveys.</p>
      )}
    </section>
  )
}
