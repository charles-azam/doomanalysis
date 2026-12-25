import { useEffect, useState } from 'react'
import { StructureProfile } from './StructureProfile.tsx'
import { FiscalProfile } from './FiscalProfile.tsx'
import { companyRows } from '../model/company-profile.ts'
import { CompanyProfile } from './CompanyProfile.tsx'
import { useRanking } from './useRanking.tsx'
import { amount, latest } from '../model/atlas-present.ts'
import { firstYear, sourceFor, type Economy } from '../data/atlas/metrics.ts'
import type { Output } from '../model/reliance.ts'
import { formatEnergy as fmt } from '../model/energy.ts'
import { profileStats } from '../model/reliance.ts'
type CountryData = { country: Pick<Economy, 'id' | 'iso2' | 'series'>; rows: Output[] }
function Indicators({ country }: Pick<CountryData, 'country'>) {
  const { id } = country
  return (
    <div className="profile-figures">
      {profileStats.map(([code, label, unit]) => {
        const series = country.series[code] ?? []
        const current = latest({ series })
        const values = series.filter((x): x is number => x != null)
        const top = Math.max(0, ...values),
          bottom = Math.min(0, ...values)
        const y = (n: number) => 40 - ((n - bottom) * 38) / (top - bottom || 1)
        const height = (n: number) => Math.abs(y(n) - y(0))
        return (
          <section key={code}>
            <div className="foot">
              <a href={'/world/?country=' + id + '&metric=' + code + (current ? '&year=' + current.year : '')}>
                {label}
              </a>
              <small>{current?.year}</small>
            </div>
            {current ? (
              <a className="profile-values" href={sourceFor({ code, iso2: country.iso2 })}>
                <b>{amount({ value: current.value, unit })}</b>
                <svg viewBox="0 0 110 42" role="img" aria-label={label + ' since ' + firstYear}>
                  <path d={'M0 ' + y(0) + 'H110'} stroke="#bfcac6" />
                  {series.map((n, i) =>
                    n == null ? null : (
                      <rect
                        key={i}
                        x={i * 10}
                        width="7.5"
                        y={Math.min(y(n), y(0))}
                        height={height(n)}
                        fill={n < 0 ? '#ab573b' : i + firstYear === current.year ? '#115c54' : '#8cb3a8'}
                      >
                        <title>
                          {firstYear + i} · {amount({ value: n, unit })}
                        </title>
                      </rect>
                    ),
                  )}
                </svg>
              </a>
            ) : (
              <small>Unavailable</small>
            )}
          </section>
        )
      })}
    </div>
  )
}
function OutputTable({ id, rows, file }: { id: string; rows?: Output[] | null; file: string }) {
  const rank = useRanking('share')
  const list = rows?.map((r) => ({ ...r, change: r.prior ? 100 * (r.value / r.prior - 1) : undefined })) ?? []
  const peak = Math.max(1, ...list.map((r) => r.share ?? 0))
  return (
    <section id="production">
      <div className="chapter">
        <h2>Production & port traffic</h2>
        <a href={'/industries/?country=' + id + '#connections'}>Supply chains →</a>
      </div>
      <div className="foot sub">
        <span>2024 · Share of world output · Change since 2019</span>
        {rows?.length ? (
          <a href={file} download>
            Data ↧
          </a>
        ) : null}
      </div>
      {list.length ? (
        <>
          <div className="output-row compare-head">
            {rank.heading('name', 'Product', true)}
            <span>Volume</span>
            {rank.heading('change', 'Change')}
            <span />
            {rank.heading('share', 'World share')}
            {rank.heading('rank', 'Rank', true)}
          </div>
          <div className="scroll output-list" key={rank.key}>
            {rank
              .sort(list, { share: (r) => r.share, change: (r) => r.change, name: (r) => r.label, rank: (r) => r.rank })
              .map((r) => (
                <div className="output-row" key={r.label}>
                  <a href={r.path}>{r.label} →</a>
                  <a href={r.source} title={r.value + ' ' + r.unit}>
                    {fmt(r.value, r.unit)}
                    {r.imputed && <small> imputed</small>}
                  </a>
                  <a
                    href={r.source}
                    title={
                      r.prior != null
                        ? '2019 · ' + fmt(r.prior, r.unit)
                        : r.imputed
                          ? 'No reported change · FAO imputed this output'
                          : 'No comparable baseline'
                    }
                  >
                    {(r.change ?? 0) > 0 ? '+' : ''}
                    {fmt(r.change, '%')}
                  </a>
                  <i>
                    <em style={{ width: (100 * (r.share ?? 0)) / peak + '%' }} />
                  </i>
                  <a href={r.source}>{fmt(r.share, '%')}</a>
                  <a href={r.path} title={'Among ' + r.reporters + ' economies in the source'}>
                    #{r.rank}
                  </a>
                </div>
              ))}
          </div>
        </>
      ) : (
        <p className="sub">
          {rows === undefined
            ? 'Loading production…'
            : rows === null
              ? 'Production data unavailable.'
              : 'No reported output in this selection.'}
        </p>
      )}
      <details className="notes">
        <summary>Coverage & units</summary>
        <p>
          Each row links to the industry and its source. Rank compares the economies in each source, with equal output
          tied. Shares use the published world total or the industry’s sum of reporting areas. Only positive
          observations appear. Port traffic counts containers handled, including transshipments. Crop quantities measure
          harvests.
        </p>
        <p>
          Iron ore, bauxite and potash come from USGS, including its estimates. Bauxite counts dry weight where
          reported. Indonesia reports wet weight only. The US withholds its bauxite output. Potash ranks the 12
          countries in the{' '}
          <a href="/planet/minerals/?mineral=potash&measure=mine&period=2024#mineral-map">USGS table</a>.
        </p>
        <p>
          Imputed = filled in by FAO because no country reported it. These rows show no change since 2019, and neither
          do fertilizer rows whose 2019 output is imputed.
        </p>
        <p>
          EJ = exajoules · TWh = terawatt-hours · Mt = million tonnes · kt = thousand tonnes · M TEU = million
          twenty-foot container equivalents. A change requires a positive 2019 baseline.
        </p>
      </details>
    </section>
  )
}
export default function NationalProfile({ id, name }: { id: string; name: string }) {
  const [data, set] = useState<CountryData | null>()
  const file = '/atlas/output/' + id + '.json'
  useEffect(() => {
    const ctrl = new AbortController()
    fetch(file, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then((data) => {
        if (!ctrl.signal.aborted) set(data)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) set(null)
      })
    return () => ctrl.abort()
  }, [file])
  useEffect(() => {
    const target = location.hash.slice(1)
    if (!['structure', 'production', 'companies', 'accounts'].includes(target)) return
    const node = document.getElementById(target)
    if (!node) return
    const align = () => {
      if (location.hash === '#' + target) document.getElementById(target)?.scrollIntoView()
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(node.parentElement!)
    const stop = () => observer.disconnect()
    window.addEventListener('pointerdown', stop)
    window.addEventListener('wheel', stop)
    window.addEventListener('keydown', stop)
    return () => {
      stop()
      window.removeEventListener('pointerdown', stop)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [id])
  return (
    <div className="national-profile">
      {data ? (
        <Indicators country={data.country} />
      ) : (
        <p className="sub">{data === null ? 'Indicators unavailable.' : 'Loading indicators…'}</p>
      )}
      <div className="profile-jumps">
        <span>World Bank · 2015–25</span>
        <a href="#production">Production ↓</a>
        {companyRows({ id }).length > 0 && <a href="#companies">Companies ↓</a>}
        <a href="#accounts">Finances ↓</a>
        <a href={'/planet/?country=' + id}>Planet →</a>
        <a href={'/societies/?country=' + id}>Societies →</a>
        {id === 'FRA' && <a href="/economy/?country=FRA#economy">INSEE branch accounts →</a>}
      </div>
      <StructureProfile id={id} name={name} />
      <OutputTable id={id} rows={data === null ? null : data?.rows} file={file} />
      <CompanyProfile id={id} name={name} />
      <FiscalProfile id={id} name={name} />
      <div className="chapter">
        <a href={'/economy/dependencies/?country=' + id}>Suppliers, buyers & domestic supply →</a>
        <a href={'/economy/?country=' + id}>All trade partners →</a>
      </div>
    </div>
  )
}
