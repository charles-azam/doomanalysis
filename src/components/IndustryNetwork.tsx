import { useEffect, useState } from 'react'
import { supplyPath, traceSupply, applications } from '../model/industry-network.ts'
import { sectors, sectorName, series, sectorQuantity, type Row } from '../model/sector.ts'
import { amount } from '../model/atlas-present.ts'

type Place = { id: string; name: string; values: Row }
function Lines({ left, active }: { left: boolean; active: string }) {
  const { selected, input, use, inputs, uses, routes } = traceSupply(active)
  const ends = left ? inputs.map((i) => i[0]) : uses
  const lines = routes
    .flatMap((r, i) => {
      const edges: readonly string[] = left ? r.feed : r.uses
      return ends.flatMap((name, j) => {
        if (!edges.includes(name)) return []
        const a = (100 * (i + 0.5)) / routes.length,
          b = (100 * (j + 0.5)) / ends.length
        const [start, end] = left ? [b, a] : [a, b]
        return [
          {
            id: i + '-' + j,
            lit: selected.includes(r) && (left ? !input || name === input[0] : !use || name === use),
            d: 'M0 ' + start + ' C45 ' + start + ' 55 ' + end + ' 100 ' + end,
          },
        ]
      })
    })
    .sort((a, b) => Number(a.lit) - Number(b.lit))
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {lines.map((l) => (
        <path
          key={l.id}
          d={l.d}
          vectorEffect="non-scaling-stroke"
          fill="none"
          stroke={l.lit ? '#026658' : '#d6dad6'}
          strokeWidth={l.lit ? 2 : 1.15}
        />
      ))}
    </svg>
  )
}

export function IndustryNetwork({ places }: { places: Place[] }) {
  const [id, pick] = useState('WLD')
  const [focus, choose] = useState('steel')
  const [hover, preview] = useState<string>()
  const active = hover ?? focus
  const { input, use, selected, material, inputs, uses, routes, power, transport } = traceSupply(active)
  const place = places.find((p) => p.id === id) ?? places[0]
  useEffect(() => {
    function read() {
      const params = new URLSearchParams(location.search)
      pick(places.find((p) => p.id === params.get('country'))?.id ?? 'WLD')
      choose(params.get('focus') ?? 'steel')
      preview(undefined)
    }
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [places])
  function show(next: string, index: string) {
    const url = new URL(location.href)
    if (next === 'WLD') url.searchParams.delete('country')
    else url.searchParams.set('country', next)
    url.searchParams.set('focus', index)
    history.replaceState(null, '', url)
    pick(next)
    choose(index)
    preview(undefined)
  }
  useEffect(() => {
    for (const a of document.querySelectorAll<HTMLAnchorElement>('.directory [data-sector], .industry-index [data-sector]')) {
      a.href = supplyPath({ slug: a.dataset.sector!, id })
    }
  }, [id])
  const href = material
    ? supplyPath({ slug: material.slug, metric: material.metric, id })
    : input
      ? supplyPath({ slug: input[2], metric: input[3], id }) +
        (input[0] === 'limestone'
          ? '#kiln'
          : input[0] === 'pvSilicon'
            ? (id === 'WLD' ? '?' : '&') + 'product=280461#trade'
            : '')
      : supplyPath({ slug: applications[use!][0], id })
  const label =
    use && use !== 'Agriculture' && use !== 'Transport'
      ? sectorName(applications[use][0])
      : material
        ? sectors[material.slug].name
        : input
          ? input[1]
          : use
  const note =
    material?.note ??
    (use ? applications[use][1] : 'Selected uses · ' + selected.map((r) => sectors[r.slug].name).join(', '))
  const source = material?.source ?? (use ? applications[use][2] : undefined)
  function events(key: string) {
    return {
      onPointerEnter: (e: React.PointerEvent) => {
        if (e.pointerType === 'mouse') preview(key)
      },
      onFocus: () => preview(key),
      onBlur: () => preview(undefined),
      onClick: () => show(id, key),
      'aria-pressed': key === focus,
    }
  }

  return (
    <section className="network" id="connections">
      <div className="mast">
        <h2>Supply chains</h2>
        <select aria-label="Supply chain country" value={id} onChange={(e) => show(e.target.value, focus)}>
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="supply-switch">
        <button type="button" aria-pressed={!power && !transport} onClick={() => show(id, 'steel')}>
          Materials
        </button>
        <button type="button" aria-pressed={power} onClick={() => show(id, 'Grid electricity')}>
          Power & storage
        </button>
        <button type="button" aria-pressed={transport} onClick={() => show(id, 'shipping')}>
          Transport
        </button>
        <span className="sub">
          {transport ? (
            <>{id === 'WLD' ? '' : 'Rail 2021 · '}Aviation 2023 · Other figures 2024</>
          ) : (
            <>{power ? 'Generation and Li-ion exports' : 'Output unless marked'} · 2024</>
          )}{' '}
          · Typical routes
        </span>
      </div>
      <div className="supply-grid" onPointerLeave={() => preview(undefined)}>
        <h3>Inputs</h3>
        <h3>{transport ? 'Transport' : power ? 'Power & storage' : 'Materials'}</h3>
        <h3>Uses</h3>
        <div className="supply-inputs">
          {inputs.map(([key, label]) => (
            <button
              type="button"
              key={key}
              {...events(key)}
              data-lit={input ? key === input[0] : selected.some((r) => r.feed.includes(key))}
            >
              {label}
            </button>
          ))}
        </div>
        <Lines left active={active} />
        <div className="supply-material">
          {routes.map(({ slug, metric }) => {
            const n = place.values[metric],
              unit = series[metric][1]
            return (
              <button key={slug} type="button" {...events(slug)} data-lit={selected.some((r) => r.slug === slug)}>
                <b>{slug === 'shipping' ? 'Shipping' : sectors[slug].name}</b>
                <span>
                  {unit === 'USD' ? amount({ value: n, unit }) : sectorQuantity(n, unit)}
                  {n == null
                    ? ''
                    : slug === 'plastics' || slug === 'batteries' || slug === 'medicine'
                      ? ' exports'
                      : slug === 'fertilizers'
                        ? ' N'
                        : slug === 'copper'
                          ? ' refined'
                          : ''}
                </span>
              </button>
            )
          })}
        </div>
        <Lines left={false} active={active} />
        <div className="supply-uses">
          {uses.map((label) => (
            <button
              type="button"
              key={label}
              {...events(label)}
              data-lit={use ? use === label : selected.some((r) => r.uses.includes(label))}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="supply-note">
        <a href={href}>
          {label}
          {use === 'Transport' ? '' : ' · ' + place.name} →
        </a>
        <span>
          {note} {source && <a href={source}>Source ↗</a>}
        </span>
      </div>
    </section>
  )
}
