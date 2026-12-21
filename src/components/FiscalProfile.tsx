import { useEffect, useState } from 'react'
import { amount } from '../model/atlas-present.ts'
import { sourceFor } from '../data/atlas/metrics.ts'
import {
  external,
  fiscalFile,
  fiscalValue,
  fiscalYears,
  government,
  nominalGDP,
  serviceExports,
  serviceImports,
  weo,
  weoFile,
  weoNotes,
  type FiscalData,
  type FiscalPoint,
} from '../model/fiscal.ts'
import { useRanking } from './useRanking.tsx'
import './fiscal.css'

type Line = { code: string; label: string; history: FiscalPoint[] }
function Trend({ history, index }: { history: FiscalPoint[]; index: number }) {
  const points = history.map((p) => p.share)
  const values = points.filter((n): n is number => n != null)
  if (!values.length) return <span>—</span>
  const low = Math.min(...values),
    high = Math.max(...values)
  const x = (i: number) => 3 + (94 * i) / (points.length - 1)
  const y = (n: number) => (high === low ? 13 : 23 - (20 * (n - low)) / (high - low))
  const d = points.map((n, i) => (n == null ? '' : (points[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(n))).join(' ')
  return (
    <svg viewBox="0 0 100 26" aria-hidden="true">
      {low < 0 && high > 0 && <path d={'M0 ' + y(0) + 'H100'} stroke="#a3a99f" strokeDasharray="3 2" />}
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      {points.map(
        (n, i) =>
          n != null &&
          (i === index || (points[i - 1] == null && points[i + 1] == null)) && (
            <circle key={i} cx={x(i)} cy={y(n)} r={i === index ? 2.7 : 1.6} fill="currentColor" />
          ),
      )}
    </svg>
  )
}

function AccountTable({ data, budget }: { data: FiscalData; budget: boolean }) {
  const ranking = useRanking('')
  const [selected, select] = useState<number>()
  const title = budget ? 'Public finances' : 'External accounts'
  const lines: Line[] = Object.entries(budget ? government : external).map(([code, label]) => ({
    code,
    label,
    history: fiscalYears.map((_, index) => fiscalValue({ data, code, index })),
  }))
  const present = (p: FiscalPoint) => p.value != null || p.share != null
  const indices = fiscalYears.map((_, i) => i).filter((i) => lines.some((r) => present(r.history[i])))
  const balanceCode = budget ? 'GGXCNL' : 'BN.CAB.XOKA.CD'
  const balance = lines.find((line) => line.code === balanceCode)!
  const latest = indices.findLast((i) => present(balance.history[i])) ?? indices.at(-1)
  if (latest == null) return null
  const index = selected ?? latest
  const rows = ranking.sort(lines, {
    name: (r) => r.label,
    value: (r) => r.history[index].value,
    share: (r) => r.history[index].share,
  })
  return (
    <section>
      <div className="fiscal-title">
        <h3>{title}</h3>
        <select aria-label={title + ' year'} value={index} onChange={(e) => select(+e.target.value)}>
          {[...indices].reverse().map((i) => (
            <option key={i} value={i}>
              {fiscalYears[i]}
            </option>
          ))}
        </select>
      </div>
      <p className="sub">
        {budget ? (
          <>
            <a href={weo}>IMF · WEO ↗</a> · {data.currency}
          </>
        ) : (
          <>
            <a href={sourceFor({ code: 'BN.CAB.XOKA.CD', iso2: data.iso2 })}>World Bank · IMF ↗</a> · US dollar
          </>
        )}
      </p>
      <table aria-label={title + ' ' + fiscalYears[index]}>
        <thead>
          <tr>
            <th scope="col">{ranking.heading('name', 'Measure', true)}</th>
            <th scope="col" title="Annual share of GDP · Each line has its own scale">
              2015–25
            </th>
            <th scope="col">{ranking.heading('value', 'Amount')}</th>
            <th scope="col">{ranking.heading('share', '% GDP')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ code, label, history }) => {
            const { value, share } = history[index]
            const src = budget
              ? weoFile
              : sourceFor({ code: code === 'services' ? serviceExports : code, iso2: data.iso2 })
            const details = budget
              ? data.id + '.' + code + ' · IMF workbook'
              : code === 'services'
                ? 'Service exports less imports · Both sources below'
                : code
            return (
              <tr key={code} className={code === balanceCode ? 'fiscal-balance' : undefined}>
                <th scope="row">
                  <a href={src} title={details}>
                    {label}
                  </a>
                </th>
                <td>
                  <Trend history={history} index={index} />
                </td>
                <td>
                  <a href={src} title={amount({ value, full: true }) + ' · ' + details}>
                    {amount({ value })}
                  </a>
                </td>
                <td>
                  <a
                    href={budget ? weoFile : sourceFor({ code: nominalGDP, iso2: data.iso2 })}
                    title={budget ? code + '_NGDP' : 'Amount ÷ GDP · World Bank'}
                  >
                    {amount({ value: share, unit: '%' })}
                  </a>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

export function FiscalProfile({ id, name }: { id: string; name: string }) {
  const [loaded, setLoaded] = useState<{ id: string; data: FiscalData | null }>()
  useEffect(() => {
    const controller = new AbortController()
    fetch(fiscalFile(id), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error('Missing fiscal profile')
        return response.json() as Promise<FiscalData>
      })
      .then((data) => {
        if (!controller.signal.aborted) setLoaded({ id, data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ id, data: null })
      })
    return () => controller.abort()
  }, [id])
  if (loaded?.id !== id)
    return (
      <p id="accounts" className="sub">
        Loading {name}’s accounts…
      </p>
    )
  const { data } = loaded
  if (!data)
    return (
      <p className="sub" id="accounts">
        Could not load {name}’s accounts.
      </p>
    )
  const fiscal = Object.keys(data.latestActual).length > 0
  const foreign = Object.keys(external).some((k) => data.series[k])
  if (!fiscal && !foreign)
    return (
      <p className="sub" id="accounts">
        No published figures for {name} in the selected <a href={weo}>IMF</a> and{' '}
        <a href={sourceFor({ code: 'BN.CAB.XOKA.CD' })}>World Bank</a> series.
      </p>
    )
  return (
    <section className="fiscal" key={id} id="accounts">
      <div className="fiscal-title">
        <h2>{name} · National finances</h2>
        <a href={fiscalFile(id)} download>
          Data ↧
        </a>
      </div>
      <div className="fiscal-pair">
        {fiscal && <AccountTable data={data} budget />}
        {foreign && <AccountTable data={data} budget={false} />}
      </div>
      <p className="sub">
        Lines show % of GDP on individual scales. The dot marks the selected year. Dashes indicate missing data.
      </p>
      <details className="notes">
        <summary>Accounts, definitions & sources</summary>
        {fiscal && (
          <>
            <p>
              <a href={weoFile}>IMF World Economic Outlook · October 2026 workbook</a> · Current domestic currency.{' '}
              {data.scope && <>Coverage · {data.scope.replaceAll('; ', ', ')}. </>}
              {data.reportingPeriod && <>Reporting year · {data.reportingPeriod.replace('/', ' to ')}. </>}Coverage and
              debt definitions vary by economy.
            </p>
            <p>
              Each series ends at the earlier of 2025 and its <a href={weoNotes}>latest actual year</a>. For split
              fiscal years, we use the earlier year as a conservative cutoff. The budget balance measures net lending
              (+) or borrowing (−). The primary balance excludes net interest. Debt is a stock.
            </p>
          </>
        )}
        {foreign && (
          <>
            <p>
              The current account combines goods, services and net primary and secondary income. Published totals can
              differ slightly from the sum of components. Primary income includes earnings on investments. Secondary
              income includes current transfers. Balance of payments data can differ from customs trade. Reserves
              include gold and are a separate stock.
            </p>
            <p>
              World Bank World Development Indicators · IMF balance of payments data. Services ={' '}
              <a href={sourceFor({ code: serviceExports, iso2: data.iso2 })}>exports</a> −{' '}
              <a href={sourceFor({ code: serviceImports, iso2: data.iso2 })}>imports</a>. Shares divide current US
              dollars by the same year’s <a href={sourceFor({ code: nominalGDP, iso2: data.iso2 })}>GDP</a>. Adapted
              under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
            </p>
          </>
        )}
      </details>
    </section>
  )
}
