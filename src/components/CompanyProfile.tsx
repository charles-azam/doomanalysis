import { useEffect, useRef } from 'react'
import { activities, companyRows, companySource, global500, grouping, type Company } from '../model/company-profile.ts'
import { useRanking } from './useRanking.tsx'
import './company-profile.css'

function amount({ millions }: { millions: number | null }) {
  if (millions == null) return '—'
  const value = Math.abs(millions)
  return (
    (millions < 0 ? '−' : '') +
    '$' +
    (value < 1000 ? value.toLocaleString('en-US') + 'm' : (value / 1000).toFixed(1) + 'bn')
  )
}

function margin([, , , revenue, profit]: Company) {
  return profit == null ? null : (profit / revenue) * 100
}

export function CompanyProfile({ id, name }: { id: string; name: string }) {
  const firms = companyRows({ id })
  const { sort, heading, key } = useRanking('revenue')
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (container.current) container.current.scrollTop = 0
  }, [id, key])
  if (!firms.length)
    return (
      <p id="companies" className="sub topic-only">
        No company listed here in the <a href={global500}>Fortune Global 500</a>.
      </p>
    )
  const rows = sort(firms, {
    company: (r) => r[1],
    activity: (r) => activities[r[2]],
    revenue: (r) => r[3],
    profit: (r) => r[4],
    margin,
    rank: (r) => r[0],
  })
  const header = (field: string, label: string, ascending = false) =>
    firms.length === 1 ? label : heading(field, label, ascending)
  return (
    <section id="companies" className="company-profile">
      <div className="chapter">
        <h2>Leading companies</h2>
        <a href={global500} title="Fiscal years ending on or before 31 March 2026">
          Fortune Global 500 · 2026 ↗
        </a>
      </div>
      <p className="sub">
        {id === 'CHN' ? <a href={grouping}>China including Hong Kong</a> : name} · {firms.length}{' '}
        {firms.length === 1 ? 'company' : 'companies'} · Worldwide results for fiscal 2025 · USD
      </p>
      <div
        ref={container}
        className="company-scroll"
        role="region"
        aria-label={'Global 500 companies in ' + name}
        tabIndex={firms.length > 7 ? 0 : undefined}
      >
        <div className="company-line company-head" role="group" aria-label="Company columns">
          <span>{header('company', 'Company', true)}</span>
          <span>{header('activity', 'Sector', true)}</span>
          <span>{header('revenue', 'Revenue')}</span>
          <span>{header('profit', 'Profit')}</span>
          <span>{header('margin', 'Margin')}</span>
          <span>{header('rank', 'World', true)}</span>
        </div>
        {rows.map((row) => {
          const [rank, company, industry, revenue, profit] = row
          const source = companySource({ name: company })
          const ratio = margin(row)
          return (
            <div className="company-line" key={rank}>
              <a href={source}>{company}</a>
              <a href={companySource({ name: company, industry })}>{activities[industry]}</a>
              <a href={source} title={'$' + revenue.toLocaleString('en-US') + ' million'}>
                <b>{amount({ millions: revenue })}</b>
              </a>
              <a href={source} title={profit == null ? undefined : profit.toLocaleString('en-US') + ' million USD'}>
                {amount({ millions: profit })}
              </a>
              <a href={source} title="Profit divided by revenue">
                {ratio === null ? '—' : ratio.toFixed(Math.abs(ratio) < 0.1 ? 2 : 1).replace('-', '−') + '%'}
              </a>
              <a href={source} title="World rank by revenue">
                #{rank}
              </a>
            </div>
          )
        })}
      </div>
    </section>
  )
}
