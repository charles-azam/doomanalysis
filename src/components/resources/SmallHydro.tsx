import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { useRanking } from '../useRanking.tsx'
import { useFile } from './useFile.ts'
import { param, share as saveSection, total, valid } from '../../model/resources/format.ts'
import {
  type CapitalFilter,
  type NetworkReach,
  type SmallProject,
  budget,
  costSteps,
  distances,
  hydroSources as sources,
  inside,
  outputHours,
  projectLink,
  screenProjects,
} from '../../model/resources/hydropower.ts'
import { HydroMap, type Rivers } from './HydroMap.tsx'

const xAt = (v: number) => v * 12.5 + '%'
const yAt = (gwh: number) => 100 * (1 - gwh / 6000) + '%'
const ticksX = [0, 2, 4, 6, 8]
const ticksY = [0, 2000, 4000, 6000]
function path(sites: SmallProject[], reach: NetworkReach) {
  const steps = costSteps({ sites, reach })
  return (
    'M0 180' +
    steps.map((step) => 'H' + (step.price * 45).toFixed(2) + 'V' + (180 - step.gwh * 0.03).toFixed(2)).join('') +
    'H360'
  )
}

function CapitalCurve({
  sites,
  choice,
  change,
}: {
  sites: SmallProject[]
  choice: CapitalFilter
  change: (n: CapitalFilter) => void
}) {
  const { reach, limit } = choice
  const [cursor, hover] = useState<number>()
  const current = cursor ?? limit
  const selected = screenProjects({ sites, reach, limit: current })
  const base = useMemo(() => path(sites, 'all'), [sites])
  const series = useMemo(() => path(sites, reach), [sites, reach])
  const direct = useRef(false)
  function at(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.round(100 * Math.min(8, Math.max(0, (8 * (event.clientX - box.left)) / box.width))) / 100
  }
  function pin(n: number) {
    hover(undefined)
    change({ reach, limit: n })
  }
  return (
    <>
      <div className="hydro-limits">
        <label>
          Line distance{' '}
          <select
            value={reach}
            onChange={(event) => change({ reach: event.currentTarget.value as NetworkReach, limit })}
          >
            {Object.entries(distances).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <span>
          Up to <b>{current.toFixed(2)}</b> NOK/kWh
        </span>
      </div>
      <div className="hydro-cost-graph">
        <div
          role="slider"
          aria-label="Investment per kWh of annual generation"
          aria-valuemin={0}
          aria-valuemax={8}
          aria-valuenow={limit}
          aria-valuetext={limit.toFixed(2) + ' Norwegian kroner per kWh of annual output'}
          tabIndex={0}
          onPointerMove={(e) => {
            if (e.pointerType !== 'touch' || direct.current) hover(at(e))
          }}
          onPointerDown={(e) => {
            if (e.button === 0) {
              direct.current = true
              hover(at(e))
            }
          }}
          onPointerLeave={() => {
            direct.current = false
            hover(undefined)
          }}
          onPointerCancel={() => {
            direct.current = false
            hover(undefined)
          }}
          onPointerUp={(e) => {
            if (direct.current) {
              pin(at(e))
              direct.current = false
            }
          }}
          onKeyDown={(e) => {
            const delta = e.shiftKey ? 1 : 0.1
            if (e.key === 'Home') pin(0)
            else if (e.key === 'End') pin(8)
            else if (e.key === 'ArrowRight' || e.key === 'ArrowUp')
              pin(Math.round(100 * Math.min(8, limit + delta)) / 100)
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown')
              pin(Math.round(100 * Math.max(0, limit - delta)) / 100)
            else return
            e.preventDefault()
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 360 180" preserveAspectRatio="none">
            {ticksY.map((v) => (
              <path key={v} d={'M0 ' + (180 - 0.03 * v) + 'h360'} stroke="#d3dbd7" strokeWidth="1" />
            ))}
            {reach !== 'all' && <path d={base} fill="none" stroke="#9eaaa5" strokeDasharray="4 3" strokeWidth="1.75" />}
            <path d={series} fill="none" stroke="#075858" strokeWidth="2" />
            <path d={'M' + 45 * current + ' 0V180'} stroke="#7f491d" strokeWidth="1.15" />
          </svg>
          <i style={{ left: xAt(current), top: yAt(selected.gwh) }} />
          {ticksY.map((v) => (
            <span className="hydro-cost-y" key={v} style={{ top: yAt(v) }}>
              {v / 1000}
            </span>
          ))}
          {ticksX.map((v) => (
            <span className="hydro-cost-x" key={v} style={{ left: xAt(v) }}>
              {v}
            </span>
          ))}
          <b>TWh/year</b>
          <small>NOK per annual kWh</small>
        </div>
      </div>
      <div className="hydro-score" aria-live="polite">
        {[
          ['Sites', String(selected.included.length)],
          ['TWh/yr', (selected.gwh / 1000).toFixed(3)],
          ['GW', (selected.kw / 1e6).toFixed(3)],
          ['bn NOK', (selected.cost / 1e6).toFixed(2)],
        ].map(([label, v]) => (
          <div key={label}>
            <small>{label}</small>
            <a href={sources.projectFile}>{v}</a>
          </div>
        ))}
      </div>
      <p className="res-foot">
        Select a limit on the curve to filter the map.{' '}
        {reach !== 'all' && 'The dashed line includes all line distances. '}The horizontal axis divides upfront
        investment by one year’s expected output.
      </p>
    </>
  )
}

function SiteReading({ site, choice }: { site: SmallProject; choice: CapitalFilter }) {
  const source = projectLink(site)
  return (
    <div className="hydro-inspect">
      <div>
        <h3>
          {site.name} · <a href={source}>{site.id}</a>
        </h3>
        <p className="res-foot">
          {site.county} · {inside({ site, ...choice }) ? 'Within both limits' : 'Outside selected limits'}
        </p>
      </div>
      <div>
        <p>
          <a href={source}>{total(site.cost / 1000)} million NOK</a> ÷{' '}
          <a href={source}>{total(site.gwh)} million kWh</a> ≈ <strong>{site.price.toFixed(2)} NOK/kWh</strong>
        </p>
        <p className="res-foot">
          NVE rounds cost, annual output and the ratio independently. The ratio uses a single year of expected
          production.
        </p>
      </div>
      <dl>
        {[
          ['Gross head', total(site.head) + ' m'],
          ['Mean flow', total(site.flow) + ' m³/s'],
          ['Intake distance', total(site.intake) + ' m'],
          ['Power line', total(site.line) + ' m'],
          ['Road', total(site.road) + ' m'],
          ['Capacity', total(site.kw / 1000) + ' MW'],
          ['Annual output', total(site.gwh) + ' GWh'],
          ['Full-load hours', total(outputHours(site)) + ' h'],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <a href={source}>{value}</a>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Projects({
  sites,
  pick,
  active,
}: {
  sites: SmallProject[]
  pick: (entry: SmallProject) => void
  active: SmallProject
}) {
  const [phrase, search] = useState('')
  const [open, expand] = useState(false)
  const rank = useRanking('gwh')
  const rows = open
    ? rank.sort(
        sites.filter((site) =>
          [site.name, site.county, site.id].join(' ').toLowerCase().includes(phrase.toLowerCase().trim()),
        ),
        {
          name: (r) => r.name,
          kw: (r) => r.kw,
          gwh: (r) => r.gwh,
          cost: (r) => r.cost,
          price: (r) => r.price,
          head: (r) => r.head,
          line: (r) => r.line,
          road: (r) => r.road,
        },
      )
    : []
  return (
    <details onToggle={(event) => expand(event.currentTarget.open)}>
      <summary>Compare {sites.length} projects within the selected limits</summary>
      <label className="hydro-search">
        Search{' '}
        <input
          value={phrase}
          type="search"
          placeholder="Municipality, county or ID"
          onChange={(event) => search(event.currentTarget.value)}
        />
      </label>
      <div className="res-table-wrap scroll" key={phrase + rank.key}>
        <table className="res-table hydro-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Project', true)}</th>
              <th>{rank.heading('price', 'NOK/kWh')}</th>
              <th>{rank.heading('gwh', 'GWh/yr')}</th>
              <th>{rank.heading('cost', 'NOK m')}</th>
              <th>{rank.heading('kw', 'MW')}</th>
              <th>{rank.heading('head', 'Head · m')}</th>
              <th>{rank.heading('line', 'Line · m')}</th>
              <th>{rank.heading('road', 'Road · m')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((site) => (
              <tr key={site.id} className={site.id === active.id ? 'hydro-current' : undefined}>
                <th scope="row">
                  <button
                    type="button"
                    onClick={() => {
                      pick(site)
                      document.getElementById('small-hydro')?.scrollIntoView()
                    }}
                  >
                    {site.name} · {site.id} ↑
                  </button>
                </th>
                {[
                  site.price.toFixed(2),
                  total(site.gwh),
                  total(site.cost / 1000),
                  total(site.kw / 1000),
                  total(site.head),
                  total(site.line),
                  total(site.road),
                ].map((v, i) => (
                  <td key={i}>
                    <a href={projectLink(site)}>{v}</a>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {open && !rows.length && <p>No project matches these limits and this search.</p>}
      </div>
      <p className="res-foot">
        <a href={sources.projectFile}>All mapped projects ↓</a> · <a href={sources.projects}>Original NVE fields</a> ·
        Capital in millions of kroner. Line and road distances are straight-line measures. Full-load hours divide annual
        energy by capacity.
      </p>
    </details>
  )
}
export function SmallHydro({ ready, rivers }: { ready: boolean; rivers?: Rivers | null }) {
  const sites = useFile<SmallProject[]>(ready ? sources.projectFile : undefined)
  const [choice, filter] = useState<CapitalFilter>(() => ({
    limit: budget(param('kr')),
    reach: valid({ key: 'line', labels: distances, fallback: 'all' }),
  }))
  const [requested, select] = useState(() => param('project'))
  const insideLimit = sites && screenProjects({ sites, ...choice })
  const active = sites?.find((r) => r.id === requested) ?? insideLimit?.included[0] ?? sites?.[0]
  function pick(site: SmallProject) {
    select(site.id)
    saveSection({ section: 'small-hydro', values: { project: site.id } })
  }
  function change(next: CapitalFilter) {
    const selection = active && inside({ site: active, ...next }) ? active.id : null
    select(selection)
    filter(next)
    saveSection({ section: 'small-hydro', values: { line: next.reach, kr: next.limit, project: selection } })
  }
  return (
    <div className="res-rule" id="small-hydro">
      <h3>Norway · small hydro near the grid</h3>
      <p className="sub">
        <a href={sources.projects}>680 modelled sites · NVE, January 2026</a> · Capital per kWh of annual output ·{' '}
        <a href={sources.terms}>NLOD</a>
      </p>
      {sites && active && insideLimit ? (
        <>
          <div className="res-split hydro-small">
            <div>
              <CapitalCurve sites={sites} choice={choice} change={change} />
            </div>
            <div>
              <HydroMap
                rows={sites}
                active={active}
                pick={pick}
                eligible={(site) => inside({ site, ...choice })}
                label="Norwegian small hydropower projects"
                numeric="578"
                rivers={rivers}
              />
              <p className="res-foot">
                <i className="hydro-symbol" /> Within limits · <i className="hydro-symbol muted" /> Outside ·{' '}
                <a href={sources.nve}>NVE</a> measured proximity to lines. Available grid capacity and permits remain
                untested.
              </p>
            </div>
          </div>
          <SiteReading site={active} choice={choice} />
          <Projects sites={insideLimit.included} pick={pick} active={active} />
          <p className="res-foot">
            The mapped sites form part of <a href={sources.nve}>Norway’s 14 TWh/year small hydro estimate</a>. Their
            construction cost per annual kWh cannot be compared directly with lifetime costs in USD/MWh.
          </p>
        </>
      ) : (
        <p className="res-foot">{sites === null ? 'NVE site data unavailable.' : 'Loading the mapped sites…'}</p>
      )}
    </div>
  )
}
