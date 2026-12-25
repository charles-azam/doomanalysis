import { useEffect, useState } from 'react'
import { useRanking } from './useRanking.tsx'
import { AtlasMap } from './AtlasMap.tsx'
import { TaiwanNote } from './TaiwanNote.tsx'
import type { Place as Country } from '../model/atlas-sections.ts'
import { amount } from '../model/atlas-present.ts'
import { mapScale } from '../model/map-scale.ts'
import type { Account } from '../model/economy.ts'
import {
  balanceYear,
  concentration,
  priorShare,
  foodArchive,
  fbsSource,
  netRatio,
  type Reliance,
  type Side,
  type Summary,
  type Supply,
  type SeaRoute,
} from '../model/reliance.ts'
import { baci, industryFor, release, productYear, classification, taiwanEntry } from '../model/trade-products.ts'
import { productName, productMatches, long } from '../model/product-labels.ts'
import { unSource, coverage, formatEnergy as fmt } from '../model/energy.ts'
import { sources, sectorName } from '../model/sector.ts'
import { routeStudy } from '../model/shipping.ts'
import './dependencies.css'

type Props = { countries: Country[]; country: Country; extra: Record<string, string> }
const money = (value: number) => amount({ value, unit: 'USD' })
const pct = (v?: number) => (v == null ? '—' : (v > 0 && v < 0.05 ? '<0.1' : v.toFixed(1).replace('-', '−')) + '%')
const years = Array.from({ length: 10 }, (_, i) => 2015 + i)
const file = (id: string) => '/atlas/reliance/' + id + '.json'
const industry = (id: string, code: string, side: Side) => {
  const slug = industryFor(code)
  // These two pages compare industries. Neither has the trade of one product.
  if (!slug || slug === 'forestry' || slug === 'oil-gas-coal') return
  return (
    <a
      href={
        '/industries/' +
        slug +
        '/?country=' +
        id +
        '&product=' +
        code +
        (slug === 'agriculture' ? '&view=' + side + '#product' : '#trade')
      }
    >
      {sectorName(slug)} →
    </a>
  )
}

function EnergyAndFood({ items, id, food = false }: { items: Summary[]; id: string; food?: boolean }) {
  const rank = useRanking(food ? 'supply' : '')
  const [term, search] = useState('')
  const rows = items
    .filter((r) =>
      r.title.toLowerCase().replaceAll('soya', 'soy').includes(term.toLowerCase().trim().replaceAll('soya', 'soy')),
    )
    .map((row) => {
      function ratio(r?: Supply) {
        if (!r) return
        // Match the UN energy pages for one-sided UN trade only. Surface that convention explicitly.
        if (!food && (r.imports != null) !== (r.exports != null))
          return netRatio({ ...r, imports: r.imports ?? 0, exports: r.exports ?? 0 })
        return netRatio(r)
      }
      const r = row.series[balanceYear]
      const values = years.map((y) => ratio(row.series[y]))
      const source = food ? fbsSource : row.unit === 'Mt' ? sources.FAOSTAT : unSource
      return {
        ...row,
        ...r,
        values,
        source,
        share: values.at(-1),
        estimated: !food && (r.imports == null || r.exports == null),
      }
    })
  const sorted = rank.sort(rows, {
    name: (r) => r.title,
    share: (r) => r.share,
    ...(food
      ? {
          production: (r: (typeof rows)[number]) => r.production,
          imports: (r: (typeof rows)[number]) => r.imports,
          exports: (r: (typeof rows)[number]) => r.exports,
          supply: (r: (typeof rows)[number]) => r.supply,
        }
      : {}),
  })
  const heading = (key: string, label: string) => (food ? rank.heading(key, label) : label)
  return (
    <section id={food ? 'food' : 'supply'}>
      <div className="chapter">
        <h2>{food ? 'Food supply' : 'Energy & fertilizers'}</h2>
        {food ? (
          <a href={fbsSource}>FAO Food Balances ↗</a>
        ) : (
          <span>
            <a href={unSource}>UN Energy ↗</a> · <a href={sources.FAOSTAT}>FAOSTAT ↗</a>
          </span>
        )}
      </div>
      <div className="foot sub">
        <span>2024 · Net imports ÷ domestic supply · Negative means net exports{food ? ' · Thousand tonnes' : ''}</span>
        {food && items.length > 0 ? (
          <input
            aria-label="Search food balances"
            type="search"
            placeholder={'Search ' + items.length + ' products'}
            value={term}
            onChange={(e) => search(e.target.value)}
          />
        ) : null}
      </div>
      {items.length ? (
        <>
          <div className="supply-line compare-head">
            {rank.heading('name', food ? 'Product' : 'Input', true)}
            <span>{heading('production', 'Output')}</span>
            <span>{heading('imports', 'Imports')}</span>
            <span>{heading('exports', 'Exports')}</span>
            <span>{heading('supply', 'Supply')}</span>
            <span>2015–24</span>
            {rank.heading('share', 'Net / supply')}
          </div>
          <div className={'scroll supply-list' + (food ? ' food-list' : '')} key={rank.key + term}>
            {sorted.map((r) => {
              const high = Math.max(1, ...r.values.map((v) => Math.abs(v ?? 0)))
              const linked = food && r.path ? 'Related customs category · Values and coverage differ' : undefined
              return (
                <details key={r.code}>
                  <summary className="supply-line">
                    <span>
                      {r.title}
                      {!food && (
                        <small>
                          {' '}
                          · {r.unit}
                          {r.imputed?.includes(balanceYear) ? ' · Output imputed' : ''}
                        </small>
                      )}
                    </span>
                    {[r.production, r.imports, r.exports, r.supply].map((n, i) => (
                      <span key={i}>{fmt(n)}</span>
                    ))}
                    <svg
                      viewBox="0 0 100 30"
                      role="img"
                      aria-label="Annual net imports relative to supply. Each row has its own scale."
                    >
                      <path d="M0 15H100" stroke="#ccc" />
                      {r.values.map((n, i) =>
                        n == null ? null : (
                          <rect
                            key={i}
                            x={i * 10}
                            width="8"
                            y={15 - (14 * Math.max(n, 0)) / high}
                            height={(14 * Math.abs(n)) / high}
                            fill={n < 0 ? '#377868' : '#a75e39'}
                          >
                            <title>
                              {years[i]} · {pct(n)}
                            </title>
                          </rect>
                        ),
                      )}
                    </svg>
                    <b className={(r.share ?? 0) > 0 ? 'imported' : 'exported'}>
                      {pct(r.share)}
                      {r.estimated && r.share != null ? '*' : ''}
                    </b>
                  </summary>
                  <div className="supply-detail">
                    <div className="foot">
                      <a href={r.source}>
                        {r.title} · {r.unit} ↗
                      </a>
                      {r.path && (
                        <a href={r.path} title={linked}>
                          {food ? 'Related trade' : 'Industry'} →
                        </a>
                      )}
                    </div>
                    <a className="supply-years" href={file(id)} download aria-label={r.title + ' annual data'}>
                      <span>
                        <b>Year</b>
                        <b>Output</b>
                        <b>Imports</b>
                        <b>Exports</b>
                        <b>Supply</b>
                        <b>Net / supply</b>
                      </span>
                      {years
                        .map((y, i) => {
                          const row = r.series[y]
                          return (
                            <span key={y}>
                              <b>{y}</b>
                              {[row?.production, row?.imports, row?.exports, row?.supply].map((v, j) => (
                                <span key={j}>
                                  {fmt(v)}
                                  {j === 0 && r.imputed?.includes(y) ? ' I' : ''}
                                </span>
                              ))}
                              <span>
                                {pct(r.values[i])}
                                {!food && r.values[i] != null && (row.imports == null || row.exports == null)
                                  ? '*'
                                  : ''}
                              </span>
                            </span>
                          )
                        })
                        .reverse()}
                    </a>
                  </div>
                </details>
              )
            })}
            {!rows.length && <p>No product matches this search.</p>}
          </div>
        </>
      ) : (
        <p className="sub">No observations in this series.</p>
      )}
      <details className="notes">
        <summary>{food ? 'Food balances & related trade' : 'Supply, units & missing flows'}</summary>
        {food ? (
          <p>
            <a href={foodArchive}>FAO food balance sheets</a> include estimated and imputed figures. Domestic supply
            accounts for stock movements and includes food, feed, processing and losses. Related customs headings can
            cover a narrower product. Missing flows remain blank.
          </p>
        ) : (
          <>
            <p>
              {coverage[id] && coverage[id] + '. '}Energy supply accounts for stock changes and international bunkers.
              Oil combines crude and other primary oils with refined products. Its output column counts primary
              production. * A single missing energy trade flow counts as zero in the ratio. If both are missing the
              ratio is blank.
            </p>
            <p>
              Electricity and fertilizer supply here equals output plus imports less exports, before losses or stock
              changes. Fertilizer figures measure nutrients in all blends. I marks output that FAO imputed because no
              country reported it. For Chinese potash in 2024 that is 1.1 Mt, while{' '}
              <a href="/planet/minerals/?country=CHN&mineral=potash&measure=mine&period=2024#mineral-map">
                USGS estimates 6.3 Mt
              </a>{' '}
              mined. Electricity is also generated from the fuels above. Rows overlap.
            </p>
            <p>
              EJ = exajoules · TWh = terawatt-hours · Mt = million tonnes. Volumes in different units cannot be ranked
              together.
            </p>
          </>
        )}
        <p>
          Ratios can exceed 100% when stocks or other adjustments reduce available supply. Bars scale separately for
          each row. Expand a row for annual ratios.{' '}
          <a href={file(id)} download>
            Annual data ↧
          </a>
        </p>
      </details>
    </section>
  )
}

function Passages({ id, rows, side }: { id: string; rows: SeaRoute[]; side: Side }) {
  const rank = useRanking()
  if (!rows.length)
    return (
      <p id="passages" className="sub topic-only">
        No maritime passage data for this selection.
      </p>
    )
  return (
    <section id="passages">
      <div className="chapter">
        <h2>Maritime chokepoints</h2>
        <a href={routeStudy}>Verschuur & Hall ↗</a>
      </div>
      <p className="sub">Estimated {side} · 2022 · One shipment can cross several passages.</p>
      <div className="passage-line compare-head">
        {rank.heading('name', 'Passage', true)}
        {rank.heading('value', 'US$')}
        {rank.heading('share', 'By sea')}
        {rank.heading('all', 'All ' + side)}
      </div>
      <div className="scroll passage-list" key={rank.key + side}>
        {rank
          .sort(rows, { name: (r) => r.name, value: (r) => r.value, share: (r) => r.share, all: (r) => r.all })
          .map((r) => (
            <div key={r.gate} className="passage-line">
              <a href={'/industries/shipping/?country=' + id + '&passage=' + r.gate + '&direction=' + side}>
                {r.name} →
              </a>
              <a href={routeStudy}>{money(r.value)}</a>
              <span style={{ backgroundSize: r.share + '% 100%' }}>{pct(r.share)}</span>
              <span>{pct(r.all)}</span>
            </div>
          ))}
      </div>
    </section>
  )
}
function read() {
  const q = new URLSearchParams(location.search)
  return {
    side: q.get('flow') === 'exports' ? ('exports' as const) : ('imports' as const),
    peer: q.get('partner') ?? '',
    all: q.get('scope') === 'all',
  }
}
function TradeExposure({ country, countries, extra, account, data }: Props & { account: Account; data: Reliance }) {
  const { id, name } = country
  const [state, set] = useState(read)
  const { side, all } = state
  const [search, query] = useState('')
  const [limit, more] = useState(40)
  const [hover, preview] = useState('')
  const partners = useRanking()
  const products = useRanking()
  const { groups, rows, exposed, total } = concentration({ goods: account.goods, side, earlier: data.earlier })
  const names = new Map(countries.map((r) => [r.id, r.name]))
  const label = (k: string) => names.get(k) ?? extra[k] ?? k
  const peer = groups.some((g) => g.id === state.peer) ? state.peer : ''
  const imports = side === 'imports'
  const who = imports ? 'Supplier' : 'Buyer'
  const byId = new Map(groups.map((g) => [g.id, g]))
  const marks = countries.map((p) => {
    const group = byId.get(p.id)
    return {
      ...p,
      value: group?.value,
      label: group ? money(group.value) : p.id === id ? 'Selected' : '—',
      detail: group ? group.count + ' products · ' + productName(group.largest) : undefined,
    }
  })
  const scale = mapScale({ values: groups.map((g) => g.value), unit: 'USD' })
  const list = rows.filter(
    (r) =>
      (all || r.share > 50) && (!peer || peer === r.id) && (!search || productMatches({ code: r.code, query: search })),
  )
  const display = products.sort(list, {
    name: (r) => productName(r.code),
    partner: (r) => label(r.id),
    value: (r) => r.value,
    share: (r) => r.share,
    delta: (r) => r.delta,
    first: (r) => priorShare(r.prior[0]),
    second: (r) => priorShare(r.prior[1]),
  })
  function choose(next: typeof state) {
    const u = new URL(location.href)
    if (next.peer) u.searchParams.set('partner', next.peer)
    else u.searchParams.delete('partner')
    if (next.all) u.searchParams.set('scope', 'all')
    else u.searchParams.delete('scope')
    u.searchParams.set('flow', next.side)
    u.hash = ''
    history.replaceState(null, '', u)
    set(next)
    preview('')
    more(40)
    query('')
  }
  function pick(k: string) {
    if (!byId.has(k) && k !== id) return
    const selected = k === peer || k === id ? '' : k
    choose({ ...state, peer: selected, all: false })
    if (selected && window.innerWidth < 761)
      requestAnimationFrame(() => document.getElementById('links')?.scrollIntoView())
  }
  const sorted = partners.sort(groups, {
    name: (r) => label(r.id),
    count: (r) => r.count,
    value: (r) => r.value,
    largest: (r) => productName(r.largest),
  })
  return (
    <>
      <div className="dep-heading foot">
        <h2>{imports ? 'Majority suppliers' : 'Majority buyers'}</h2>
        <div className="dep-modes">
          {(['imports', 'exports'] as const).map((s) => (
            <button
              type="button"
              aria-pressed={side === s}
              key={s}
              onClick={() => choose({ side: s, all: false, peer: '' })}
            >
              {s === 'imports' ? 'Imports' : 'Exports'}
            </button>
          ))}
        </div>
        <a href={baci}>CEPII · BACI {productYear} ↗</a>
      </div>
      <div className="dep-jumps">
        {total > 0 && <a href="#links">Products ↓</a>}
        {data.inputs.length > 0 && <a href="#supply">Energy & fertilizers ↓</a>}
        {data.food.length > 0 && <a href="#food">Food ↓</a>}
        {data.sea[side].length > 0 && <a href="#passages">Sea routes ↓</a>}
      </div>
      {total ? (
        <>
          <p className="sub">
            {imports ? 'Purchases from suppliers providing' : 'Sales to buyers taking'} over 50% of a product’s {side} ·{' '}
            <a href={'/atlas/economy/' + id + '.json'} download>
              {money(exposed)}
            </a>{' '}
            of {money(total)} ({pct((100 * exposed) / total)})
          </p>
          <TaiwanNote ids={[id, peer]} />
          <div className="duo dep-map">
            <AtlasMap
              marks={marks}
              chosen={peer || id}
              interactive
              scale={scale}
              preview={hover}
              onPick={pick}
              title={name + ' · Majority ' + (imports ? 'suppliers' : 'buyers') + ' · US$'}
            />
            <div>
              <div className="lead-line compare-head">
                {partners.heading('name', who, true)}
                {partners.heading('count', 'Goods')}
                {partners.heading('value', 'Value')}
                {partners.heading('largest', 'Top product', true)}
              </div>
              <div className="scroll lead-list" key={partners.key + side}>
                {sorted.map((r) => (
                  <button
                    className="lead-line"
                    type="button"
                    key={r.id}
                    aria-pressed={peer === r.id}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') preview(r.id)
                    }}
                    onPointerLeave={() => preview('')}
                    onClick={() => pick(r.id)}
                  >
                    <span>{label(r.id)}</span>
                    <small>{r.count}</small>
                    <b style={{ backgroundSize: (r.value / groups[0].value) * 100 + '% 100%' }}>{money(r.value)}</b>
                    <span title={long[r.largest]}>{productName(r.largest)}</span>
                  </button>
                ))}
                {!groups.length && <p>No partner exceeds 50% for a product.</p>}
              </div>
            </div>
          </div>
          <section id="links">
            <div className="foot">
              <h3>{peer ? name + (imports ? ' ← ' : ' → ') + label(peer) : name + ' · ' + side + ' by product'}</h3>
              {peer && (
                <button type="button" onClick={() => pick(peer)}>
                  All partners ×
                </button>
              )}
              <select
                aria-label="Partner threshold"
                value={all ? 'all' : 'majority'}
                onChange={(e) => choose({ ...state, all: e.target.value === 'all' })}
              >
                <option value="majority">Over 50% of {side}</option>
                <option value="all">All leading {imports ? 'suppliers' : 'buyers'}</option>
              </select>
              <input
                type="search"
                placeholder={'Search ' + list.length + ' products'}
                aria-label="Search dependencies"
                value={search}
                onChange={(e) => {
                  query(e.target.value)
                  more(40)
                }}
              />
            </div>
            <p className="sub">
              2024 {imports ? 'supplier' : 'buyer'} · Share of each product’s {side} · Δ since 2022 in percentage points
            </p>
            <div className="relation-line compare-head">
              {products.heading('name', 'Product', true)}
              {products.heading('partner', who, true)}
              {products.heading('value', 'Value')}
              {products.heading('first', '2022')}
              {products.heading('second', '2023')}
              {products.heading('share', '2024')}
              {products.heading('delta', 'Δ pp')}
            </div>
            <div className="scroll relations" key={products.key + search + peer + side + all}>
              {display.slice(0, limit).map((r) => {
                const url = '/economy/?country=' + id + '&product=' + r.code + '&flow=' + side
                return (
                  <details key={r.code}>
                    <summary className="relation-line">
                      <span title={long[r.code]}>{productName(r.code)}</span>
                      <span>{label(r.id)}</span>
                      <b>{money(r.value)}</b>
                      {r.prior.map((pair, i) => (
                        <span key={i}>{pct(priorShare(pair))}</span>
                      ))}
                      <span style={{ backgroundSize: r.share + '% 100%' }}>{pct(r.share)}</span>
                      <span>
                        {r.delta == null ? '—' : (r.delta > 0 ? '+' : '') + r.delta.toFixed(1).replace('-', '−')}
                      </span>
                    </summary>
                    <div className="rel-detail">
                      <div>
                        <a href={classification}>HS {r.code}</a> · {long[r.code]}
                      </div>
                      <div>
                        {[...r.prior, [r.value, r.total] as const].map((pair, i) => (
                          <a key={i} href={release} title="BACI data archive">
                            {2022 + i} ·{' '}
                            {pair
                              ? money(pair[0]) + ' / ' + money(pair[1]) + ' = ' + pct(priorShare([pair[0], pair[1]]))
                              : '—'}
                          </a>
                        ))}
                      </div>
                      <div>
                        <a href={url}>All {imports ? 'suppliers' : 'buyers'} →</a>
                        {names.has(r.id) && (
                          <a href={url + '&partner=' + r.id}>
                            {name} ↔ {label(r.id)} →
                          </a>
                        )}
                        {names.has(r.id) && (
                          <a
                            href={
                              '/societies/relations/?country=' +
                              id +
                              '&partner=' +
                              r.id +
                              '&year=' +
                              productYear +
                              '&product=' +
                              r.code +
                              '&flow=' +
                              side
                            }
                          >
                            Alliances and treaties →
                          </a>
                        )}
                        {industry(id, r.code, side)}
                      </div>
                    </div>
                  </details>
                )
              })}
              {display.length > limit && (
                <button type="button" className="more-links" onClick={() => more(limit + 50)}>
                  More products ↓
                </button>
              )}
              {!display.length && <p>No matching products.</p>}
            </div>
          </section>
          <details className="notes">
            <summary>Trade concentration & domestic supply</summary>
            <p>
              A partner qualifies separately for each four-digit product. The map sums only trade with partners above
              50%. The table follows that same 2024 partner back to 2022. Δ is the change in percentage points. Neither
              domestic production nor stocks enter these customs values.
            </p>
            <p>
              <a href={baci}>CEPII · BACI HS22, 202601 release</a> · Gaulier & Zignago (2010),{' '}
              <a href="https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf">Etalab 2.0</a>. US
              dollars, current free-on-board values. A missing flow counts as zero when the country traded the product
              that year. Taiwan is BACI code 490, “Other Asia, nes”, where <a href={taiwanEntry}>UN Comtrade</a> reports
              its trade.{' '}
              <a href={'/atlas/economy/' + id + '.json'} download>
                2024 data ↧
              </a>{' '}
              ·{' '}
              <a href={file(id)} download>
                Earlier flows ↧
              </a>
            </p>
          </details>
        </>
      ) : (
        <p>No reported merchandise {side}.</p>
      )}
      <EnergyAndFood items={data.inputs} id={id} />
      <EnergyAndFood food items={data.food} id={id} />
      <Passages id={id} rows={data.sea[side]} side={side} />
    </>
  )
}
export default function Dependencies(props: Props) {
  const { id, name } = props.country
  const [record, save] = useState<{ account: Account; data: Reliance } | null>()
  useEffect(() => {
    const ctrl = new AbortController()
    Promise.all(
      ['/atlas/economy/' + id + '.json', file(id)].map(async (path) => {
        const response = await fetch(path, { signal: ctrl.signal })
        if (!response.ok) throw Error(path)
        return response.json()
      }),
    )
      .then(([account, data]) => {
        if (!ctrl.signal.aborted) save({ account, data })
      })
      .catch(() => {
        if (!ctrl.signal.aborted) save(null)
      })
    return () => ctrl.abort()
  }, [id])
  useEffect(() => {
    if (record && ['#supply', '#food', '#links', '#passages'].includes(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [record])
  if (!record)
    return <p className="sub">{record === null ? 'Data unavailable for ' + name : 'Loading ' + name + '…'}</p>
  return <TradeExposure {...props} {...record} />
}
