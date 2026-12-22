import { useState } from 'react'
import type { MagnitudeScale } from '../../model/map-scale.ts'
import type { Mark } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import TableScroll from './TableScroll.tsx'

export default function Ranking({
  rows,
  chosen,
  onPick,
  caption,
  heading,
  href,
  scale,
  onPreview,
}: {
  rows: Mark[]
  chosen: string
  onPick: (id: string) => void
  caption: string
  heading: string
  href: string
  scale?: MagnitudeScale
  onPreview?: (id?: string) => void
}) {
  const [filter, search] = useState('')
  const rank = useRanking()
  const available = rows.filter((m) => m.value != null).sort((a, b) => b.value! - a.value!)
  const ranked = available.map((row, i) => ({ ...row, rank: i + 1 }))
  const selected = ranked.find((r) => chosen === r.id)
  const term = filter.trim().toLowerCase()
  const matches = term ? ranked.filter((r) => (r.name + ' ' + r.id).toLowerCase().includes(term)) : ranked
  const sorted = rank.sort(matches, { name: (m) => m.name, value: (m) => m.value })
  return (
    <div className="soc-ranking">
      <div className="soc-rank-current">
        <h3>{selected ? selected.name : heading}</h3>
        {selected && (
          <a href={href} title={selected.detail} aria-label={selected.name + ' · ' + selected.label + ' · Source'}>
            {selected.label}
          </a>
        )}
        <small>
          {selected
            ? '№ ' + selected.rank + ' of ' + ranked.length
            : chosen
              ? 'No observation'
              : ranked.length + ' mapped'}
        </small>
      </div>
      <p className="soc-caption">{caption}</p>
      <input
        type="search"
        aria-label={'Filter countries · ' + caption}
        placeholder="Find a country"
        value={filter}
        onChange={(e) => search(e.target.value)}
      />
      <div className="soc-rank-head">
        {rank.heading('name', 'Country', true)}
        {rank.heading('value', heading)}
      </div>
      <TableScroll
        label="country ranking"
        className="scroll soc-rank-scroll"
        resetOn={term + rank.key}
        onPointerLeave={() => onPreview?.()}
      >
        {sorted.map((row) => (
          <div
            key={row.id}
            className={'soc-rank-row' + (row.id === chosen ? ' selected' : '')}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') onPreview?.(row.id)
            }}
          >
            <button
              type="button"
              onClick={() => onPick(row.id)}
              aria-pressed={row.id === chosen}
              aria-label={row.rank + ' · ' + row.name + ' · ' + row.label}
              onFocus={() => onPreview?.(row.id)}
              onBlur={() => onPreview?.()}
            >
              <small>{row.rank}</small> {row.name}
            </button>
            {scale && <i aria-hidden="true" style={{ backgroundColor: scale.shade(row.value) }} />}
            <a href={href} title={row.detail} aria-label={row.name + ' · ' + row.label + ' · Source'}>
              {row.label}
            </a>
          </div>
        ))}
        {!matches.length && <p className="sub">No matches.</p>}
      </TableScroll>
    </div>
  )
}
