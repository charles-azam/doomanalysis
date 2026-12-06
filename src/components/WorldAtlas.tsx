import { useEffect, useMemo, useRef, useState } from 'react'
import { Globe, type GlobeMark } from './Globe.tsx'
import type { AtlasCategory, AtlasRow } from '../model/atlas.ts'

export type AtlasDomain = { id: string; name: string; color: string; line: string; categories: AtlasCategory[]; also: { key: string; title: string; domain: string }[] }

const percent = (share: number): string => (share >= 0.1 ? `${(share * 100).toFixed(0)}%` : share >= 0.001 ? `${Number((share * 100).toPrecision(2))}%` : 'under 0.1%')
const figure = (value: number): string => Number(value.toPrecision(4)).toLocaleString('en-US')
const shown = 8

/** The marks a category puts on the globe: one per country, its shares added up (two companies in Korea make one Korea). */
function marksOf({ category, points }: { category: AtlasCategory; points: Record<string, [number, number]> }): GlobeMark[] {
  const byPlace = new Map<string, { mark: GlobeMark; names: string[] }>()
  for (const row of category.rows) {
    const point = row.numeric === null ? undefined : points[row.numeric]
    if (row.numeric === null || point === undefined) continue
    const known = byPlace.get(row.numeric)
    const name = row.country ?? row.name
    if (known === undefined) byPlace.set(row.numeric, { mark: { place: row.numeric, point: point, share: row.share, label: '' }, names: [category.companies ? row.name : name] })
    else byPlace.set(row.numeric, { mark: { ...known.mark, share: row.share === null ? known.mark.share : (known.mark.share ?? 0) + row.share }, names: [...known.names, row.name] })
  }
  return [...byPlace.values()]
    .map(({ mark, names }) => ({ ...mark, label: `${names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ')}${mark.share === null ? '' : ` ${percent(mark.share)}`}` }))
    .sort((a, b) => (b.share ?? 0) - (a.share ?? 0))
}

/** One row of a ranked list: the holder, its bar against the largest, its share and its figure. */
function Row({ row, top, color }: { row: AtlasRow; top: number; color: string }) {
  return (
    <li className="atlas-row">
      <span className="truncate">
        {row.name}
        {row.country !== null && <span className="muted"> · {row.country}</span>}
      </span>
      <span className="atlas-bar">{row.share !== null && <span style={{ width: `${Math.max(0.5, (row.share / top) * 100)}%`, background: color }} />}</span>
      <b className="tabular">{row.share === null ? '' : percent(row.share)}</b>
      <span className="atlas-figure tabular muted">{row.value === null ? '' : figure(row.value)}</span>
    </li>
  )
}

/**
 * The world by category: every holder of every box, the largest first, and a globe shaded by the category in view.
 * Scrolling through the list turns the globe; a click on a country names its share.
 */
export function WorldAtlas({ domains, points }: { domains: AtlasDomain[]; points: Record<string, [number, number]> }) {
  const all = useMemo(() => domains.flatMap((domain) => domain.categories.map((category) => ({ category: category, domain: domain }))), [domains])
  const [activeKey, setActiveKey] = useState(all[0]?.category.key ?? '')
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null)
  // The rows past the first few are drawn only once their list is opened, so the page stays light.
  const [opened, setOpened] = useState<Set<string>>(new Set())
  const list = useRef<HTMLDivElement>(null)
  const active = all.find((entry) => entry.category.key === activeKey) ?? all[0]

  // The category whose card crosses a band a third of the way down the screen is the one on the globe.
  useEffect(() => {
    const root = list.current
    if (root === null) return
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        const key = hit?.target.getAttribute('data-key')
        if (key !== null && key !== undefined) setActiveKey(key)
      },
      { rootMargin: '-30% 0px -60% 0px' },
    )
    for (const card of root.querySelectorAll('[data-key]')) observer.observe(card)
    return () => observer.disconnect()
  }, [])

  const marks = useMemo(() => (active === undefined ? [] : marksOf({ category: active.category, points: points })), [active, points])
  if (active === undefined) return null
  const { category, domain } = active
  const top = Math.max(...marks.map((mark) => mark.share ?? 0), 0.0001)
  const pickedMark = picked === null ? undefined : marks.find((mark) => mark.place === picked.id)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="sticky top-[6.5rem] z-10 self-start bg-white pb-2 md:top-16 lg:pb-0">
        <div className="card grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 p-3 lg:flex lg:flex-col lg:items-stretch lg:gap-1 lg:p-5">
          <div className="w-full lg:order-2 lg:mx-auto lg:max-w-[460px]">
            <Globe marks={marks} arcs={[]} color={domain.color} focus={marks[0]?.point ?? null} spin={false} scale={top} dots={5} picked={picked?.id ?? null} onPick={setPicked} />
          </div>
          <div className="min-w-0 lg:contents">
            <h2 className="card-title lg:order-1">
              <span className="square" style={{ background: domain.color }} />
              {category.title}
            </h2>
            <p className="text-xs muted lg:order-1 lg:min-h-8">{category.line}</p>
            <div className="mt-1 hidden items-center gap-2 text-xs muted sm:flex lg:order-3">
              <span>Smaller share</span>
              <span className="h-2 w-24 rounded" style={{ background: `linear-gradient(to right, ${domain.color}24, ${domain.color})` }} />
              <span>Larger</span>
              <span className="ml-3 inline-block h-2 w-3 rounded" style={{ background: '#dfdfda' }} />
              <span>Not named</span>
            </div>
            <p className="hidden h-5 text-sm lg:order-3 lg:block">
              {picked === null ? <span className="muted">Pick a country on the globe</span> : pickedMark === undefined ? `${picked.name}: not named` : `${pickedMark.label}`}
            </p>
          </div>
        </div>
      </aside>

      <div ref={list} className="flex min-w-0 flex-col gap-10">
        {domains.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-28">
            <h2 className="section-title">
              <span className="square" style={{ background: section.color }} />
              {section.name}
            </h2>
            <p className="mb-4 mt-1 text-xs muted">{section.line}</p>
            <div className="flex flex-col gap-4">
              {section.categories.map((entry) => {
                const rows = entry.rows
                const largest = Math.max(...rows.map((row) => row.share ?? 0), 0.0001)
                const isActive = entry.key === activeKey
                return (
                  <article
                    key={entry.key}
                    id={entry.key}
                    data-key={entry.key}
                    className="card flex min-w-0 scroll-mt-28 flex-col gap-1 p-5"
                    style={isActive ? { boxShadow: `inset 3px 0 0 ${section.color}` } : undefined}
                    onClick={() => setActiveKey(entry.key)}
                  >
                    <h3 className="card-title">
                      <span className="square" style={{ background: section.color }} />
                      {entry.title}
                    </h3>
                    <p className="text-xs muted">
                      {entry.line}
                      {entry.unit === '' ? '' : ` · Figures in ${entry.unit}`}
                    </p>
                    <ol className="mt-3 flex flex-col gap-1.5">
                      {rows.slice(0, shown).map((row) => (
                        <Row key={`${row.name}-${row.country ?? ''}`} row={row} top={largest} color={section.color} />
                      ))}
                    </ol>
                    {rows.length > shown && (
                      <details className="mt-1.5" onToggle={(event) => event.currentTarget.open && setOpened((before) => new Set([...before, entry.key]))}>
                        <summary className="cursor-pointer text-xs muted">All {rows.length} {entry.companies ? 'holders' : 'countries'}</summary>
                        {opened.has(entry.key) && (
                          <ol className="mt-1.5 flex flex-col gap-1.5">
                            {rows.slice(shown).map((row) => (
                              <Row key={`${row.name}-${row.country ?? ''}`} row={row} top={largest} color={section.color} />
                            ))}
                          </ol>
                        )}
                      </details>
                    )}
                    {entry.rest >= 0.005 && <p className="mt-1.5 text-xs muted">Not named: {percent(entry.rest)}</p>}
                    {entry.quotes.length > 0 && (
                      <details className="mt-1.5">
                        <summary className="cursor-pointer text-xs muted">The sentences</summary>
                        <ul className="mt-1.5 flex flex-col gap-1.5 text-xs">
                          {entry.quotes.map((quote) => (
                            <li key={quote.text} className="ink-2">
                              “{quote.text}” <a className="underline muted" href={quote.url}>Wikipedia</a>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    <p className="mt-2 text-xs muted">
                      {entry.sources.map((source, index) => (
                        <span key={source.url}>
                          {index > 0 ? ' · ' : ''}
                          <a className="underline" href={source.url}>
                            {source.article}
                          </a>
                          , {source.date}
                        </span>
                      ))}
                    </p>
                  </article>
                )
              })}
              {section.also.length > 0 && (
                <p className="text-xs muted">
                  Also in {section.name}:{' '}
                  {section.also.map((item, index) => (
                    <span key={item.key}>
                      {index > 0 ? ', ' : ''}
                      <a className="underline" href={`#${item.key}`}>
                        {item.title}
                      </a>{' '}
                      ({item.domain})
                    </span>
                  ))}
                </p>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
