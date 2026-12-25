import { useMemo, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { param, updateSearch } from '../../model/earth/field.ts'
import {
  type Aquifer,
  type WellMode,
  aquiferMeasures,
  depth,
  depthScale,
  selectedSite,
  storageCredit,
  csvLink,
  storageRoot,
  signed,
} from '../../model/earth/storage.ts'
import { useJSON } from './useGrid.ts'
import SiteList from './SiteList.tsx'
import StorageMap from './StorageMap.tsx'
const aqUrl = storageRoot + 'aquifers.json'
const src = storageCredit.wells
const count = (n: number) => n.toLocaleString('en')
const trend = (n: number) => signed(n, 3)
const share = (n: number) => n.toLocaleString('en', { maximumFractionDigits: 2 }) + '%'
function Detail({ site }: { site: Aquifer }) {
  const earlier = site.earlier
  return (
    <>
      <h3>
        <a href={src + '#Fig2'}>{site.name}</a>
      </h3>
      <div className="store-light">{[site.parent, site.iso.join(' / ')].filter(Boolean).join(' · ')}</div>
      <div className="store-pair">
        <span>2000–22 · depth</span>
        <strong>
          <a href={src + '#Fig2'}>{trend(site.rate)} m/yr</a>
        </strong>
      </div>
      <div className="store-pair">
        <span>1980–2000</span>
        {earlier != null ? <a href={src + '#Fig3'}>{trend(earlier)} m/yr</a> : '—'}
      </div>
      <div className="store-pair">
        <span>Monitoring wells</span>
        <a href={storageCredit.tables}>{count(site.n)}</a>
      </div>
      <div className="store-pair">
        <span>Water got deeper</span>
        <a href={storageCredit.tables}>{share(site.deep)}</a>
      </div>
      <div className="store-pair">
        <span>Deeper by &gt;0.5 m/yr</span>
        <a href={storageCredit.tables}>{share(site.fast)}</a>
      </div>
      <div className="store-pair">
        <span>Aquifer system</span>
        <a href={storageCredit.tables}>{count(site.area)} km²</a>
      </div>
      <div className="store-pair">
        <span>Cropland · 2015</span>
        <a href={src + '#Fig4'}>{share(site.crop)}</a>
      </div>
      <div className="store-pair">
        <span>Rain / potential ET</span>
        <a href={src + '#Fig4'}>{site.aridity.toLocaleString('en', { maximumSignificantDigits: 3 })}</a>
      </div>
      <p className="store-light">
        Well counts and shares cover the later period. {site.n < 10 && <strong>Fewer than ten wells.</strong>}
      </p>
    </>
  )
}
function Prior({ sites, select }: { sites: Aquifer[]; select: (s: Aquifer) => void }) {
  const both = sites.filter((s): s is Aquifer & { earlier: number } => s.earlier != null)
  const cases: [string, typeof both][] = [
    ['Falling faster', both.filter((s) => s.earlier > 0 && s.rate > s.earlier)],
    ['Falling more slowly', both.filter((s) => s.earlier > s.rate && s.rate > 0)],
    ['Fall to rise', both.filter((s) => s.earlier > 0 && s.rate < 0)],
    ['Rise to fall', both.filter((s) => s.earlier < 0 && s.rate > 0)],
    ['Rising in both', both.filter((s) => s.rate < 0 && s.earlier < 0)],
    ['Flat or tied', both.filter((s) => s.rate === 0 || s.earlier === 0 || (s.earlier > 0 && s.rate === s.earlier))],
  ]
  if (!both.length) return null
  return (
    <details className="store-more">
      <summary>{both.length} systems in both periods · water levels</summary>
      <p>
        1980–2000 → 2000–22. Select a row to map its best-sampled recent example. The signs describe groundwater levels.
        When levels fall, depth increases.
      </p>
      <table>
        <thead>
          <tr>
            <th>Water level</th>
            <th>Systems</th>
            <th>Example</th>
          </tr>
        </thead>
        <tbody>
          {cases
            .filter(([, a]) => a.length)
            .map(([k, a]) => {
              const lead = a.sort((a, b) => b.n - a.n)[0]
              return (
                <tr key={k}>
                  <th>{k}</th>
                  <td>
                    <a href={src + '#Fig3'}>{a.length}</a>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => {
                        select(lead)
                        document.getElementById('aquifers')?.scrollIntoView()
                      }}
                    >
                      {lead.name} ↑
                    </button>
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
      <p>
        These are counts of sampled systems, unweighted by area. We use published values as rounded, with exact zeros
        kept separate.
      </p>
    </details>
  )
}
export default function Aquifers({ id, choose, countries }: DeskProps) {
  const result = useJSON<Omit<Aquifer, 'idx'>[]>(aqUrl)
  const all = useMemo(() => result?.value?.map((row, idx) => ({ ...row, idx })) ?? [], [result])
  const [mode, show] = useState(() =>
    param<WellMode>({ key: 'aquiferMap', values: ['rate', 'earlier', 'acceleration'], fallback: 'rate' }),
  )
  const [minimum, threshold] = useState(() =>
    param({ key: 'wells', values: ['1', '10', '50'] as const, fallback: '1' }),
  )
  const [, recheck] = useState(0)
  const sites = useMemo(() => all.filter((s) => s.n >= Number(minimum)), [all, minimum])
  const values = useMemo(() => {
    const v = new Map<number, number>()
    for (const record of sites) {
      const value = depth({ record, mode })
      if (value != null) v.set(record.idx, value)
    }
    return v
  }, [sites, mode])
  const wanted = new URL(location.href).searchParams.get('aquifer')
  const index = sites.find((s) => s.name === wanted)?.idx
  const active = selectedSite({ sites, id, index, wanted: (s) => s.n + (values.has(s.idx) ? 10000 : 0) })
  const here = countries.find((c) => c.id === id)
  function pick(s: Aquifer) {
    if (!s.iso.includes(id)) choose(s.iso[0])
    updateSearch({ aquifer: s.name })
    recheck((n) => n + 1)
  }
  const download = useMemo(
    () =>
      csvLink([
        [
          'Aquifer',
          'Wider system',
          'Map intersections',
          'Wells',
          'Area km2',
          'Median depth trend 2000-22 m/year',
          '1980-2000 m/year',
          'Wells with deeper water %',
          'Wells with >0.5 m/year %',
          'Crop share 2015 %',
          'Aridity index',
        ],
        ...sites.map((s) => [
          s.name,
          s.parent,
          s.iso.join('/'),
          s.n,
          s.area,
          s.rate,
          s.earlier,
          s.deep,
          s.fast,
          s.crop,
          s.aridity,
        ]),
      ]),
    [sites],
  )
  if (!result?.value)
    return <p className="sub">{result?.failed ? 'Aquifer data unavailable.' : 'Loading aquifer systems…'}</p>
  return (
    <>
      <div className="earth-field-title">
        <div>
          <h2>Depth to groundwater</h2>
          <p className="sub">
            <a href={src}>{count(values.size)} systems</a> ·{' '}
            {mode === 'acceleration' ? '2000–22 trend minus 1980–2000 trend' : 'Median well trend'} ·{' '}
            {mode === 'acceleration'
              ? 'Positive means faster deepening or slower recovery'
              : 'Positive means deeper water'}
          </p>
        </div>
        <div className="earth-field-tools">
          <select
            value={mode}
            aria-label="Aquifer period"
            onChange={(e) => {
              show(e.target.value as WellMode)
              updateSearch({ aquiferMap: e.target.value })
            }}
          >
            {Object.entries(aquiferMeasures).map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
          <select
            aria-label="Minimum recent monitoring wells"
            value={minimum}
            onChange={(e) => {
              const v = e.target.value as typeof minimum
              threshold(v)
              updateSearch({ wells: v, aquifer: active && active.n >= +v ? active.name : undefined })
            }}
          >
            <option value="1">All samples</option>
            <option value="10">≥ 10 wells</option>
            <option value="50">≥ 50 wells</option>
          </select>
        </div>
      </div>
      <div className="earth-layout has-info">
        <div>
          <StorageMap
            areas
            active={active}
            pick={pick}
            sites={sites}
            stops={depthScale}
            values={values}
            name={(s) => s.name}
            unit="m/yr"
            format={(x) => trend(x) + ' m/yr'}
            title="Aquifer systems"
            country={here?.numeric ?? ''}
          />
          <div className="store-nav store-examples">
            {['Central High Plains', 'Bangkok Basin', 'Albuquerque Basin', 'Ascoy-Soplamo Aquifer'].map((name) => {
              const s = sites.find((s) => s.name === name)
              return (
                s && (
                  <button type="button" onClick={() => pick(s)} key={s.idx} aria-pressed={s.idx === active?.idx}>
                    {name}
                  </button>
                )
              )
            })}
          </div>
        </div>
        <aside>
          {active ? (
            <>
              <Detail site={active} />
              <div className="store-nav">
                <a
                  href={'/planet/land/?country=' + id + '&lon=' + active.point[0] + '&lat=' + active.point[1] + '#plot'}
                >
                  Where crops grow →
                </a>
                <a
                  href={
                    '/planet/exposure/?country=' +
                    id +
                    '&lon=' +
                    active.point[0] +
                    '&lat=' +
                    active.point[1] +
                    '&risk=spei12'
                  }
                >
                  Drought →
                </a>
              </div>
            </>
          ) : (
            <>
              <h3>{here?.name} · No match</h3>
              <p className="sub">
                No mapped system meets this filter. The map shows where well records are available. Blank land can still
                hold groundwater.
              </p>
            </>
          )}
        </aside>
      </div>
      <div className="store-meta">
        <SiteList
          title="Find an aquifer"
          columns={{
            n: { label: 'Wells', value: (s) => s.n, format: count, source: storageCredit.tables },
            rate: { label: '2000–22', value: (s) => s.rate, format: trend, source: src + '#Fig2' },
            earlier: { label: '1980–2000', value: (s) => s.earlier, format: trend, source: src + '#Fig3' },
            crop: { label: 'Crop %', value: (s) => s.crop, format: share, source: src + '#Fig4' },
          }}
          order="n"
          anchor="aquifers"
          selected={active}
          {...{ id, sites, pick, countries }}
          period="Depth trend · m/yr"
        />
        <Prior sites={sites} select={pick} />
        <details className="store-more">
          <summary>Coverage and measurement</summary>
          <p>
            <a href={src + '#Fig2'}>Jasechko et al.</a> take a median of well trends per system. Records span at least
            eight years within the recent window. A change in depth gives no volume without an aquifer’s storage
            properties.
          </p>
          <p>
            Labels use geographical intersections with the largest country overlap plus any others covering 5% or more
            of that system’s mapped area. The dots mark aquifers, not precise well locations. We show no country
            averages.
          </p>
          <p>
            The map uses the slopes in Figure 2. They give 616 systems over 0.1 m/yr, compared with 617 in the paper.
            Two printed values are exactly 0.1. Both sources give 210 systems over 0.5 m/yr.
          </p>
          <p>
            Rain divided by potential evapotranspiration (ET) is the study’s aridity index. Monitor counts and well
            shares come from <a href={storageCredit.tables}>Supplementary Table 16</a>. A matched boundary does not
            guarantee the same wells in each period.
          </p>
        </details>
      </div>
      <div className="earth-credit">
        <a href={src}>Jasechko et al. (2024) ↗</a>
        <a href={storageCredit.figures}>Source figures ↓</a>
        <a href={storageCredit.tables}>Supplementary tables ↗</a>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        <a href={download} download="aquifer-systems.csv">
          Selected sample CSV ↓
        </a>
        <a href="https://www.naturalearthdata.com/">Natural Earth</a>
      </div>
    </>
  )
}
