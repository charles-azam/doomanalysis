import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import type { Place } from '../../model/atlas-sections.ts'
import { nameKey, formatSite, type Reservoir, type Aquifer } from '../../model/earth/storage.ts'
type Named = Reservoir | Aquifer
type Column<T> = { label: string; value: (s: T) => number | undefined; format: (x: number) => string; source: string }
export default function SiteList<T extends Named>({
  title,
  sites,
  id,
  countries,
  selected,
  pick,
  anchor,
  columns,
  order,
  period,
}: {
  title: string
  sites: T[]
  id: string
  countries: Place[]
  selected?: T
  pick: (s: T) => void
  anchor: string
  columns: Record<string, Column<T>>
  order: string
  period: string
}) {
  const [phrase, search] = useState('')
  const [expanded, expand] = useState(false)
  const [n, more] = useState(80)
  const [wide, world] = useState(false)
  const rank = useRanking(order)
  const local = sites.filter((s) => s.iso.includes(id))
  const full = wide || !local.length
  const labels: Record<string, string> = {
    ...Object.fromEntries(countries.map((c) => [c.id, c.name])),
    GUF: 'French Guiana',
    MTQ: 'Martinique',
  }
  const all = full ? sites : local
  const q = nameKey(phrase)
  const matches =
    expanded && q
      ? all.filter((s) =>
          nameKey(
            [
              s.idx,
              formatSite(s),
              ...s.iso,
              ...s.iso.map((c) => labels[c]),
              'parent' in s ? s.parent : '',
              'dam' in s ? s.dam : '',
              'river' in s ? s.river : '',
              'use' in s ? s.use : '',
            ].join(' '),
          ).includes(q),
        )
      : all
  const sorters: Record<string, (row: T) => string | number | undefined> = {
    name: formatSite,
    country: (s) => s.iso[0],
  }
  for (const [k, c] of Object.entries(columns)) sorters[k] = c.value
  const rows = expanded ? rank.sort(matches, sorters).slice(0, n) : []
  return (
    <details className="store-more" onToggle={(e) => expand(e.currentTarget.open)}>
      <summary>
        {title} · {labels[id]} {local.length.toLocaleString('en')} / World {sites.length.toLocaleString('en')}
      </summary>
      {expanded && (
        <>
          <div className="store-search">
            <select
              aria-label={title + ' search area'}
              value={full ? 'world' : id}
              onChange={(e) => {
                world(e.target.value === 'world')
                more(80)
              }}
            >
              {!!local.length && <option value={id}>{labels[id]}</option>}
              <option value="world">World</option>
            </select>
            <input
              type="search"
              aria-label={'Search ' + title.toLowerCase()}
              placeholder="Name, place or ID"
              value={phrase}
              onChange={(e) => {
                search(e.target.value)
                more(80)
              }}
            />
            <span>
              {matches.length.toLocaleString('en')} sites · {period}
            </span>
          </div>
          <div className="store-list scroll" key={phrase + rank.key + full}>
            <table>
              <thead>
                <tr>
                  <th>{rank.heading('name', 'Name', true)}</th>
                  <th>{rank.heading('country', 'Place', true)}</th>
                  {Object.entries(columns).map(([k, c]) => (
                    <th key={k}>{rank.heading(k, c.label)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.idx} className={s.idx === selected?.idx ? 'store-chosen' : ''}>
                    <th>
                      <button
                        type="button"
                        onClick={() => {
                          pick(s)
                          document.getElementById(anchor)?.scrollIntoView()
                        }}
                      >
                        {formatSite(s)} ↑
                      </button>
                    </th>
                    <td title={s.iso.map((k) => labels[k]).join(' / ')}>{s.iso.join(' / ')}</td>
                    {Object.entries(columns).map(([key, col]) => {
                      const v = col.value(s)
                      return <td key={key}>{v == null ? '—' : <a href={col.source}>{col.format(v)}</a>}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {n < matches.length && (
              <button type="button" onClick={() => more(n + 120)}>
                Next {Math.min(120, matches.length - n)} ↓
              </button>
            )}
          </div>
        </>
      )}
    </details>
  )
}
