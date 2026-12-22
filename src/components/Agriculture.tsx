import { activityLink } from '../model/atlas-connections.ts'
import { useRanking } from './useRanking.tsx'
import { cropHref } from '../model/earth/land.ts'
import { useEffect, useRef, useState } from 'react'
import { magnitudeScale } from '../model/map-scale.ts'
import { AtlasMap } from './AtlasMap.tsx'
import { amount } from '../model/atlas-present.ts'
import {
  ranking,
  crops,
  staples,
  firstHarvest,
  fao,
  measure,
  type Lens,
  type Market,
  type Geography,
  type Harvest,
} from '../model/agriculture.ts'
import { productYear, baci, classification } from '../model/trade-products.ts'
import { related } from '../data/atlas/farm-labels.ts'
import type { Product } from '../data/atlas/agriculture.ts'

const usd = (value?: number) => amount({ value, unit: 'USD' })
const pct = (value?: number) => (value == null ? '—' : value < 0.1 && value > 0 ? '<0.1%' : value.toFixed(1) + '%')
const qty = (value?: number | null) => (value == null ? '—' : amount({ value }) + ' t')
const format = (v: number, lens: Lens) => (lens === 'tonnes' ? qty(v) : usd(v))
const titles = { tonnes: 'Harvest', exports: 'Exports', imports: 'Imports' }
const lenses: Lens[] = ['tonnes', 'exports', 'imports']
type Places = Record<string, Geography>
type Selection = { code: string; lens: Lens; id: string }
const start: Selection = { code: '1001', lens: 'tonnes', id: '' }
const source = (lens: Lens) => (lens === 'tonnes' ? fao : baci)
const methods: Record<string, string> = { A: 'Official', I: 'Imputed', E: 'Estimate', X: 'External source' }
const path = (code: string) => '/atlas/agriculture/' + code + '.json'

function Trends({ harvest, place }: { harvest: Harvest; place: string }) {
  const [hover, setHover] = useState<number>()
  const index = hover ?? productYear - firstHarvest
  const columns = [
    ['tonnes', 'Harvest', 't'],
    ['ha', 'Harvested area', 'ha'],
    ['yield', 'Yield', 'kg/ha'],
  ] as const
  return (
    <section className="crop-trends">
      <h3>
        {place} · {firstHarvest}–{productYear}
      </h3>
      <div onPointerLeave={() => setHover(undefined)}>
        {columns.map(([key, title, unit], j) => {
          const series = harvest[key]
          const high = Math.max(0, ...series.map((v) => v ?? 0))
          const x = (i: number) => 4 + (292 * i) / (series.length - 1)
          const y = (v: number) => 75 - (68 * v) / (high || 1)
          const value = series[index]
          const change = series[0] && value != null ? 100 * (value / series[0] - 1) : null
          const segments = series
            .map((v, i) => (v == null ? '' : (series[i - 1] == null ? 'M' : 'L') + x(i) + ' ' + y(v)))
            .join(' ')
          return (
            <figure key={key}>
              <figcaption>
                {title} <a href={fao}>{value == null ? '—' : amount({ value }) + ' ' + unit}</a>
              </figcaption>
              <small>
                {change != null ? (
                  <span>
                    {change > 0 ? '+' : ''}
                    {change.toFixed(1)}% since {firstHarvest}
                  </span>
                ) : (
                  <span>—</span>
                )}
                <span>{firstHarvest + index}</span>
              </small>
              <svg
                viewBox="0 0 300 80"
                role="img"
                aria-label={title + ' in ' + place}
                onPointerMove={(e) => {
                  const box = e.currentTarget.getBoundingClientRect()
                  setHover(
                    Math.max(
                      0,
                      Math.min(
                        series.length - 1,
                        Math.round((((300 * (e.clientX - box.left)) / box.width - 4) * (series.length - 1)) / 292),
                      ),
                    ),
                  )
                }}
              >
                {[7, 41, 75].map((h) => (
                  <path key={h} d={'M4 ' + h + 'H296'} stroke="#deded9" strokeDasharray={h === 75 ? '' : '2 3'} />
                ))}
                <path d={segments} fill="none" stroke="#14685c" strokeWidth="1.8" />
                {series.map((v, i) => v != null && <circle key={i} cx={x(i)} cy={y(v)} r="1.5" fill="#14685c" />)}
                <path d={'M' + x(index) + ' 4V75'} stroke="#4e726d" />
                {value != null && <circle cx={x(index)} cy={y(value)} r="3.4" fill="#09493e" />}
              </svg>
              <small>
                <span>{firstHarvest}</span>
                <b>{hover == null || index === series.length - 1 ? methods[harvest.flags[j]] : null}</b>
                <span>{productYear}</span>
              </small>
            </figure>
          )
        })}
      </div>
    </section>
  )
}

function Corridors({ data, places, id }: { data: Market; places: Places; id: string }) {
  const incoming = useRanking(),
    outgoing = useRanking()
  const country = data.countries.find((r) => r.id === id)
  const lists = country ? (['imports', 'exports'] as const) : (['world'] as const)
  return (
    <div className="crop-routes">
      {lists.map((side) => {
        const inbound = side === 'imports',
          world = side === 'world'
        const flows = world ? data.routes : data.routes.filter((r) => r[inbound ? 1 : 0] === id)
        const rank = inbound ? incoming : outgoing
        const title = ([seller, buyer]: Market['routes'][number]) =>
          world ? places[seller].name + ' → ' + places[buyer].name : places[inbound ? seller : buyer].name
        const total = world ? data.trade : country?.[side]
        return (
          <section key={side}>
            <div className="crop-line">
              <h3>{world ? 'Largest trade flows' : inbound ? 'Suppliers' : 'Destinations'}</h3>
              <a href={baci}>
                {world ? 'World trade' : inbound ? 'Imports' : 'Exports'} · {usd(total)}
              </a>
            </div>
            <div className="rank-controls">
              {rank.heading('name', world ? 'Route' : 'Country', true)}
              {rank.heading('value', 'US$')}
              {rank.heading('share', 'Share')}
            </div>
            <div className="scroll" key={id + data.code + rank.key}>
              {rank
                .sort(flows, { name: title, value: (r) => r[2], share: (r) => r[2] })
                .map(([seller, buyer, value]) => {
                  const text = world
                    ? places[seller].name + ' → ' + places[buyer].name
                    : places[inbound ? seller : buyer].name
                  const url =
                    places[seller].inAtlas && places[buyer].inAtlas
                      ? '/economy/?country=' +
                        (id || buyer) +
                        '&partner=' +
                        (id === seller ? buyer : seller) +
                        '&product=' +
                        data.code +
                        '#products'
                      : baci
                  return (
                    <a
                      key={seller + buyer}
                      href={url}
                      title={
                        places[seller].name +
                        ' → ' +
                        places[buyer].name +
                        ' · ' +
                        amount({ value, unit: 'USD', full: true })
                      }
                    >
                      <span>{text} ↗</span>
                      <b>{usd(value)}</b>
                      <span style={{ backgroundSize: (100 * value) / (total || 1) + '% 100%' }}>
                        {pct((100 * value) / (total || 1))}
                      </span>
                    </a>
                  )
                })}
              {!flows.length && <p className="sub">No recorded flows.</p>}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function Detail({
  data,
  places,
  view,
  select,
}: {
  data: Market
  places: Places
  view: Selection
  select: (v: Selection) => void
}) {
  const { id, lens } = view
  const [preview, setPreview] = useState('')
  const rank = useRanking()
  const ordered = ranking({ data, lens })
  const top = ordered[0]?.value || 1
  const scale = magnitudeScale({ peak: top, unit: titles[lens] + (lens === 'tonnes' ? ' · tonnes' : ' · US$') })
  const positions = new Map(ordered.map((r, i) => [r.id, '#' + (i + 1) + ' · ' + pct(r.share) + ' of world']))
  const rows = new Map(data.countries.map((r) => [r.id, r]))
  const marks = Object.values(places)
    .filter((p) => p.inAtlas || p.id === id || rows.has(p.id))
    .map((p) => {
      const row = rows.get(p.id)
      const value = row ? (measure({ row, lens }) ?? undefined) : undefined
      return {
        ...p,
        value,
        label: value == null ? '—' : format(value, lens),
        detail: positions.get(p.id) ?? titles[lens] + ' ' + productYear,
      }
    })
  const pick = (key: string) => {
    setPreview('')
    select({ ...view, id: key })
  }
  const harvest = id ? rows.get(id)?.harvest : data.world
  const name = id ? places[id].name : 'World'
  const activity =
    id && places[id].inAtlas && data.code === '1006' && activityLink({ slug: 'rice', id, year: productYear })
  return (
    <>
      <div className="crop-map duo">
        <AtlasMap
          interactive
          scale={scale}
          title={titles[lens] + ' by country'}
          marks={marks}
          chosen={id}
          onPick={pick}
          preview={preview}
        />
        <div>
          <div className="crop-line">
            <b>
              {titles[lens]} · {ordered.length} economies
            </b>
            <a href={source(lens)}>{lens === 'tonnes' ? 'FAO · tonnes' : 'BACI · US$'} ↗</a>
          </div>
          <div className="rank-controls">
            {rank.heading('name', 'Country', true)}
            {rank.heading('value', lens === 'tonnes' ? 'Tonnes' : 'US$')}
            {rank.heading('share', 'Share')}
          </div>
          <div className="scroll" key={lens + rank.key} onPointerLeave={() => setPreview('')}>
            {rank
              .sort(ordered, { name: (r) => places[r.id].name, value: (r) => r.value, share: (r) => r.share })
              .map((row) => (
                <button
                  type="button"
                  className={'rankline ' + (row.id === id ? 'selected' : '')}
                  key={row.id}
                  onClick={() => pick(row.id)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setPreview(row.id)
                  }}
                >
                  <small>{ordered.indexOf(row) + 1}</small>
                  <span>{places[row.id].name}</span>
                  <i>
                    <em style={{ width: (row.value / top) * 100 + '%', background: scale.shade(row.value) }} />
                  </i>
                  <b>{format(row.value, lens)}</b>
                  <small>{pct(row.share)}</small>
                </button>
              ))}
          </div>
        </div>
      </div>
      <div className="crop-country crop-line">
        <label>
          <span>{name}</span>
          <select aria-label="Country for this product" value={id} onChange={(e) => pick(e.target.value)}>
            <option value="">World</option>
            {marks
              .sort((a, b) => a.name.localeCompare(b.name, 'en'))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </label>
        {id ? (
          <div>
            {places[id].inAtlas && <a href={'/economy/?country=' + id}>Economy & trade ↗</a>}{' '}
            <button type="button" onClick={() => pick('')}>
              World totals ↑
            </button>
          </div>
        ) : (
          <small>Choose a country for its suppliers and buyers.</small>
        )}
      </div>
      <div className="crop-line farm-input-link">
        <span>
          {name} · Farm {activity ? 'inputs & emissions' : 'inputs'}
        </span>
        {id && places[id].inAtlas && <a href={cropHref({ id, product: data.code })}>Land & crops →</a>}
        {id && places[id].inAtlas && (
          <a href={'/planet/water/?country=' + id + '&measure=4250#account'}>Water account →</a>
        )}
        <a
          href={
            '/industries/fertilizers/?measure=' +
            ({ '3103': 'pUse', '3104': 'kUse' }[data.code] ?? 'nUse') +
            (id && places[id].inAtlas ? '&country=' + id : '') +
            (/^310[2-5]$/.test(data.code) ? '&product=' + data.code : '')
          }
        >
          Fertilizer use per hectare →
        </a>
        {activity && <a href={activity.href}>{activity.label} →</a>}
      </div>
      <Corridors data={data} id={id} places={places} />
      {harvest ? (
        <Trends harvest={harvest} place={name} />
      ) : (
        data.world && <p className="sub">No harvest series for {name}.</p>
      )}
    </>
  )
}

export function Agriculture({ goods, places, initial }: { goods: Product[]; places: Places; initial: Market }) {
  const [query, search] = useState('')
  const [view, setView] = useState<Selection>(start)
  const [loaded, setLoaded] = useState(initial)
  const [failed, fail] = useState('')
  const detail = useRef<HTMLDivElement>(null)
  const { code, id, lens } = view
  const product = goods.find((p) => p.code === code)!
  const data = code === initial.code ? initial : loaded.code === code ? loaded : undefined
  useEffect(() => {
    function read() {
      const q = new URL(location.href).searchParams
      const item = goods.find((g) => g.code === q.get('product')) ?? goods[0]
      const role = q.get('view'),
        key = q.get('country') ?? ''
      setView({
        code: item.code,
        id: Object.hasOwn(places, key) ? key : '',
        lens: role === 'imports' || role === 'exports' ? role : item.producer ? 'tonnes' : 'exports',
      })
    }
    function followRoute(event: Event) {
      const code = (event as CustomEvent<string>).detail
      if (!goods.some((g) => g.code === code)) return
      search('')
      fail('')
      setView((current) => ({ ...current, code }))
    }
    read()
    window.addEventListener('process-crop', followRoute)
    window.addEventListener('popstate', read)
    return () => {
      window.removeEventListener('process-crop', followRoute)
      window.removeEventListener('popstate', read)
    }
  }, [goods, places])
  useEffect(() => {
    if (data) return
    const req = new AbortController()
    fetch(path(code), { signal: req.signal })
      .then((response) => {
        if (!response.ok) throw Error()
        return response.json()
      })
      .then((market: Market) => {
        if (!req.signal.aborted) setLoaded(market)
      })
      .catch(() => {
        if (!req.signal.aborted) fail(code)
      })
    return () => req.abort()
  }, [code, data])
  function select(next: Selection) {
    setView(next)
    window.dispatchEvent(new CustomEvent('market-crop', { detail: next.code }))
    fail('')
    const url = new URL(location.href)
    url.searchParams.set('product', next.code)
    url.searchParams.set('view', next.lens)
    if (next.id) url.searchParams.set('country', next.id)
    else url.searchParams.delete('country')
    url.hash = 'product'
    history.replaceState(null, '', url)
  }
  function open(g: Product, focus?: Lens, place?: string) {
    select({ code: g.code, id: place ?? id, lens: focus ?? (g.producer ? 'tonnes' : 'exports') })
    search('')
    if (query || window.innerWidth < 780) requestAnimationFrame(() => detail.current?.scrollIntoView())
  }
  const main = goods.filter((g) => staples.includes(g.code))
  const group = [...new Set(related.filter((codes) => codes.includes(code)).flat())].map((c) =>
    goods.find((g) => g.code === c)!,
  )
  const peak = Math.max(1, ...group.map((g) => g.trade))
  const term = query.trim().toLowerCase()
  function match(g: Product) {
    const name = g.name.toLowerCase()
    if (name === term || g.code === term) return 0
    if (name.startsWith(term) || g.code.startsWith(term)) return 1
    if (name.includes(term)) return 2
    if (g.full.toLowerCase().includes(term)) return 3
    return 4
  }
  const rank = useRanking('')
  const matching = term
    ? goods.filter((g) => match(g) < 4).sort((a, b) => match(a) - match(b))
    : staples.includes(code)
      ? main
      : [product, ...main]
  const results = rank.sort(matching, {
    name: (r) => r.name,
    harvest: (r) => r.tonnes,
    trade: (r) => r.trade,
    producer: (r) => r.producer?.share,
    seller: (r) => r.seller?.share,
    buyer: (r) => r.buyer?.share,
  })
  return (
    <div className="farm">
      <div className="crop-line crop-search">
        <span>
          {productYear} · Leading countries by world share · <a href={fao}>FAO ↗</a> · <a href={baci}>BACI ↗</a>
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          aria-label="Search agricultural products"
          placeholder={'Search ' + goods.length + ' products or HS codes'}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results.length) open(results[0])
          }}
        />
      </div>
      <div className={term ? 'crop-matrix searching' : 'crop-matrix'}>
        <div className="crop-row labels">
          <span>{rank.heading('name', 'Product', true)}</span>
          <span>{rank.heading('harvest', 'Harvest')}</span>
          <span>{rank.heading('trade', 'Trade')}</span>
          <span>{rank.heading('producer', 'Producer')}</span>
          <span>{rank.heading('seller', 'Exporter')}</span>
          <span>{rank.heading('buyer', 'Importer')}</span>
        </div>
        <div className="scroll" key={query + rank.key}>
          {results.map((g) => (
            <div key={g.code} className={'crop-row ' + (g.code === code ? 'selected' : '')}>
              <button type="button" title={g.full} onClick={() => open(g)}>
                {g.name}
              </button>
              <button type="button" disabled={!g.producer} onClick={() => open(g, 'tonnes')}>
                {qty(g.tonnes)}
              </button>
              <button type="button" onClick={() => open(g, 'exports')}>
                {usd(g.trade)}
              </button>
              {[g.producer, g.seller, g.buyer].map((r, i) => (
                <button type="button" key={i} disabled={!r} onClick={() => r && open(g, lenses[i], r.id)}>
                  {r ? (
                    <>
                      <span>{places[r.id].name}</span>
                      <b style={{ backgroundSize: r.share + '% 100%' }}>{pct(r.share)}</b>
                    </>
                  ) : (
                    '—'
                  )}
                </button>
              ))}
            </div>
          ))}
          {!results.length && <p>No matching product.</p>}
        </div>
      </div>
      <div className="crop-detail" ref={detail} id="product">
        <div className="crop-line">
          <h2>
            <label>
              <span>{product.name}</span>
              <select
                aria-label="Agricultural product"
                value={code}
                onChange={(e) => open(goods.find((g) => g.code === e.target.value)!)}
              >
                {goods.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.name} · {g.code}
                  </option>
                ))}
              </select>
            </label>
          </h2>
          <div className="crop-tabs">
            {lenses
              .filter((l) => l !== 'tonnes' || product.producer)
              .map((l) => (
                <button type="button" key={l} aria-pressed={l === lens} onClick={() => select({ ...view, lens: l })}>
                  {titles[l]}
                </button>
              ))}
          </div>
        </div>
        <div className="crop-meta">
          <span>{productYear} · World</span>
          {product.producer && <a href={fao}>Harvest {qty(product.tonnes)} ↗</a>}
          <a href={baci}>Trade {usd(product.trade)} ↗</a>
          <a href={path(code)} download>
            Data ↧
          </a>
        </div>
        <details key={code + 'hs'} className="sub">
          <summary>
            HS {code} · {crops[code]?.[2] ?? 'Customs definition'}
          </summary>
          <a href={classification}>{product.full} ↗</a>
        </details>
        {data ? (
          <Detail key={code} data={data} view={view} places={places} select={select} />
        ) : (
          <p className="crop-wait">
            {failed === code ? 'Could not load this product. Reload to retry.' : 'Loading ' + product.name + '…'}
          </p>
        )}
      </div>
      {group.length > 0 && (
        <section className="crop-related">
          <h3>Related markets · {productYear}</h3>
          <div className="market-row">
            <span>Product</span>
            <a href={baci}>World exports ↗</a>
            <span>Top exporter</span>
          </div>
          {group.map((g) => (
            <button
              type="button"
              className={'market-row ' + (code === g.code ? 'selected' : '')}
              key={g.code}
              title={g.full}
              onClick={() => {
                open(g, 'exports')
                requestAnimationFrame(() => detail.current?.scrollIntoView())
              }}
            >
              <span>{g.name}</span>
              <span style={{ backgroundSize: (g.trade / peak) * 100 + '% 100%' }}>{usd(g.trade)}</span>
              <span>
                {places[g.seller.id].name} <b>{pct(g.seller.share)}</b>
              </span>
            </button>
          ))}
        </section>
      )}
    </div>
  )
}
