import { activityLink } from '../model/atlas-connections.ts'
import { useRanking } from './useRanking.tsx'
import { useEffect, useLayoutEffect, useState } from 'react'
import { coverage, formatEnergy as fmt } from '../model/energy.ts'
import { amount } from '../model/atlas-present.ts'
import { baci } from '../model/trade-products.ts'
import {
  amountBehind,
  products,
  isProcess,
  isPowerSector,
  metricYear,
  measureYear,
  worldTotals,
  isTransportSector,
  sectorQuantity,
  sectors,
  series,
  marketMetric,
  linkedProduct,
  sectorFile,
  sectorName,
  sectorPath,
  sectorSelection,
  mineralPath,
  sources,
  type Annual,
  type Row,
  type Sector,
  type Metric,
  type Product,
  type SectorTrade,
} from '../model/sector.ts'
import { SeaAtlas } from './SeaAtlas.tsx'
import type { Shipping } from '../model/shipping.ts'
import { GridWeek } from './GridWeek.tsx'
import { ProcessScale, ProcessLedger, ProcessComparison } from './ProcessLedger.tsx'
import { IndustryLinks, SteelRoutes } from './IndustryLinks.tsx'
import { Breakdown, RankedMap, SeriesChart } from './IndustryCharts.tsx'
type Place = { id: string; name: string; numeric: string; point?: [number, number]; current: Row; imputed: string[] }
type Detail = { history: Annual; trade: SectorTrade }
type View = { id: string; metric: Metric; product: Product }
const usd = (v?: number) => amount({ value: v, unit: 'USD' })
const display = (v: number | undefined, u: string) => (u === 'USD' ? usd(v) : sectorQuantity(v, u))
const years = Array.from({ length: 25 }, (_, i) => 2000 + i)
function Related({ slug, r, world, metric }: { slug: Sector; r: Row; world: Row; metric: Metric }) {
  if (isTransportSector(slug)) {
    const items: Record<string, [string, number][]> = {
      automotive: [
        ['Passenger vehicles', r.carOut],
        ['Of which electric-only', r.evOut],
        ['Vehicle parts', r.partOut],
      ],
      railways: [
        ['Railcar exports', r.railOut],
        ['Railcar imports', r.railIn],
        ['Parts exports', r.railParts],
      ],
      aviation: [
        ['Exports', r.planeOut],
        ['Imports', r.planeIn],
      ],
      shipping: [
        ['Passenger & cargo', r.shipOut],
        ['Of which tankers', r.tankerOut],
        ['Other cargo & mixed', r.cargoOut],
      ],
    }
    return (
      <Breakdown
        title={
          {
            aviation: 'Aircraft over 15 t',
            automotive: 'Vehicle exports',
            railways: 'Rolling stock trade',
            shipping: 'Vessel exports',
          }[slug] + ' · 2024'
        }
        units="USD"
        source={baci}
        items={items[slug]}
      />
    )
  }
  if (slug === 'fertilizers') {
    const k = metric[0]
    return (
      <Breakdown
        title={{ n: 'Nitrogen · N', p: 'Phosphate · P₂O₅', k: 'Potash · K₂O' }[k]!}
        units="Mt"
        source={sources.FAOSTAT}
        items={[
          ['Production', r[k + 'Prod']],
          ['Imports', r[k + 'In']],
          ['Exports', r[k + 'Out']],
          ['Farm use', r[k + 'Use']],
        ]}
      />
    )
  }
  if (slug === 'natural-gas' || slug === 'coal') {
    const f = slug === 'coal' ? 'coal' : 'gas'
    return (
      <Breakdown
        title="Selected uses · 2024"
        units="EJ"
        items={[
          ['Power & heat plants', r[f + 'Grid']],
          ...(f === 'coal' ? [['Coke ovens', r.coalCoke] as [string, number]] : []),
          ['Industry · direct use', r[f + 'Industry']],
          ['Households', r[f + 'Homes']],
          ['Material feedstocks', r[f + 'Material']],
        ]}
      />
    )
  }
  if (slug === 'batteries') {
    const net = r.batteryIn != null && r.batteryOut != null ? r.batteryOut - r.batteryIn : undefined
    return (
      <Breakdown
        title="Lithium-ion trade"
        units="USD"
        source={baci}
        items={[
          ['Exports', r.batteryOut],
          ['Imports', r.batteryIn],
          ...(r === world ? [] : [['Balance', net] as [string, number | undefined]]),
        ]}
      />
    )
  }
  if (slug === 'electricity' || slug === 'solar' || slug === 'wind') {
    const cap = metric === 'capacity'
    return (
      <Breakdown
        title={cap ? 'Installed capacity' : 'Gross generation'}
        units={cap ? 'GW' : 'TWh'}
        base={cap ? undefined : r.power}
        sources={cap ? { Solar: sources['IRENA · solar'], Wind: sources['IRENA · wind'] } : undefined}
        items={(
          [
            ['Thermal', cap ? r.thermalGW : r.thermal],
            ['Hydro', cap ? r.hydroGW : r.hydro],
            ['Solar', cap ? r.solarCapacity : r.solar],
            ['Wind', cap ? r.windCapacity : r.wind],
            ['Nuclear', cap ? r.reactorGW : r.reactors],
          ] as [string, number][]
        ).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))}
      />
    )
  }
  if (slug === 'medicine') {
    const net = r.medIn != null && r.medOut != null ? r.medOut - r.medIn : undefined
    return (
      <Breakdown
        title="Medicine trade · 2024"
        units="USD"
        source={baci}
        items={[
          ['Exports · HS 30', r.medOut],
          ['Imports · HS 30', r.medIn],
          ...(r === world ? [] : [['Balance', net] as [string, number | undefined]]),
        ]}
      />
    )
  }
  if (slug === 'semiconductors') {
    return (
      <Breakdown
        title="IC exports"
        units="USD"
        base={r['8542']}
        source={baci}
        items={[
          ['Processors', r['854231']],
          ['Memory', r['854232']],
          ['Other ICs & parts', r['8542'] == null ? undefined : r['8542'] - (r['854231'] ?? 0) - (r['854232'] ?? 0)],
        ]}
      />
    )
  }
  const keys: Metric[] =
    slug === 'nuclear'
      ? ['uranium', 'reactorGW', 'reactors']
      : ['cobalt', 'refCobalt', 'nickel', 'lithium', 'copper', 'refCopper', 'graphite', 'rareEarth']
  if (r === world) {
    const items: [string, number][] =
      slug === 'nuclear'
        ? [
            ['Nuclear', r.reactors],
            ['Other sources', r.power - r.reactors],
          ]
        : keys.filter((k) => k !== 'refCobalt').map((k) => [series[k][0], r[k]])
    return (
      <Breakdown
        title={slug === 'nuclear' ? 'Electricity generated' : 'Mining & processing'}
        units={slug === 'nuclear' ? 'TWh' : 'kt'}
        base={slug === 'nuclear' ? r.power : undefined}
        source={sources[series[keys[2]][3]]}
        items={items}
      />
    )
  }
  return (
    <section className="en-break">
      <div className="en-line">
        <h3>Share of reported totals</h3>
        <small>2024</small>
      </div>
      {keys.map((k) => {
        const [title, u, , source] = series[k],
          pct = r[k] == null ? undefined : (100 * r[k]) / world[k]
        return (
          <a key={k} href={sources[source]}>
            <span>{title}</span>
            <i>
              <em style={{ width: (pct ?? 0) + '%' }} />
            </i>
            <b>{fmt(r[k], u)}</b>
            <small>{fmt(pct, '%')}</small>
          </a>
        )
      })}
    </section>
  )
}
function Markets({
  slug,
  view,
  change,
  markets,
  names,
  extra,
}: {
  slug: Sector
  view: View
  change: (p: Product) => void
  markets: SectorTrade
  names: Map<string, string>
  extra: Record<string, string>
}) {
  const exportsRank = useRanking(),
    importsRank = useRanking()
  const { id, product } = view
  const list = sectors[slug].goods
  const global = id === 'WLD'
  const heading = product.slice(0, 4)
  const home = global ? 'World' : names.get(id)
  return (
    <section className="oil-links" id="trade">
      <div className="en-line">
        <h3>{home} · Trade by value</h3>
        <a href={baci}>CEPII · BACI 2024 ↗</a>
      </div>
      <div className="en-line sector-choice">
        <select aria-label="Traded product" value={product} onChange={(e) => change(e.target.value as Product)}>
          {list.map((k) => (
            <option key={k} value={k}>
              {products[k]}
              {slug === 'steel' || slug === 'fertilizers' ? '' : ' · HS ' + k}
            </option>
          ))}
        </select>
        <small>
          Current US$ · {product.length === 6 ? 'Economy opens the wider HS ' + heading + ' category' : 'HS ' + heading}
        </small>
      </div>
      {slug === 'steel' && (
        <p className="sub">Trade covers the selected product. Crude steel output includes all grades.</p>
      )}
      <div className="en-pair">
        {(['exports', 'imports'] as const).map((flow) => {
          const data = markets[product]?.[flow] ?? []
          const total = data.reduce((s, [, v]) => s + v, 0)
          const out = flow === 'exports'
          const rank = out ? exportsRank : importsRank
          const url = '/economy/?country=' + id + '&product=' + heading + '&flow=' + flow
          return (
            <section key={flow}>
              <div className="market-line">
                <b>
                  {rank.heading(
                    'name',
                    global ? (out ? 'Exporters' : 'Importers') : out ? 'Customers' : 'Suppliers',
                    true,
                  )}
                </b>
                <i />
                <b>{data.length ? rank.heading('value', usd(total)) : '—'}</b>
                <small>{rank.heading('share', 'Share')}</small>
              </div>
              <div className="scroll market-rows" key={rank.key + product + id}>
                {rank
                  .sort(data, { name: ([p]) => names.get(p) ?? extra[p] ?? p, value: (r) => r[1], share: (r) => r[1] })
                  .map(([p, v]) => {
                    const href = global
                      ? names.has(p)
                        ? '?country=' + p + '&measure=' + view.metric + '&product=' + product + '#trade'
                        : baci
                      : extra[p] || extra[id]
                        ? baci
                        : url + '&partner=' + p
                    return (
                      <a className="market-line" key={p} href={href}>
                        <span>{names.get(p) ?? extra[p] ?? p}</span>
                        <i>
                          <em style={{ width: (100 * v) / data[0][1] + '%' }} />
                        </i>
                        <span>{usd(v)}</span>
                        <span>{fmt((100 * v) / total, '%')}</span>
                      </a>
                    )
                  })}
              </div>
              {!data.length ? (
                <p className="sub">No reported flows</p>
              ) : !global && !extra[id] ? (
                <a href={url}>
                  All {flow} · HS {heading} →
                </a>
              ) : null}
            </section>
          )
        })}
      </div>
    </section>
  )
}
export function SectorAtlas({
  ocean,
  slug,
  places,
  world,
  extra,
}: {
  slug: Sector
  places: Place[]
  ocean?: Shipping
  world: Detail
  extra: Record<string, string>
}) {
  const section = sectors[slug],
    keys: readonly Metric[] = section.metrics,
    goods: readonly Product[] = section.goods
  const chips = slug === 'semiconductors'
  const initial: View = { id: 'WLD', metric: keys[0], product: goods[0] }
  const [selection, set] = useState<View>()
  const view = selection ?? initial
  const { id, metric, product } = view
  const [loaded, save] = useState<{ id: string; detail: Detail | null }>()
  useLayoutEffect(() => {
    function restore() {
      set(sectorSelection({ slug, places, query: new URLSearchParams(location.search) }))
    }
    restore()
    addEventListener('popstate', restore)
    return () => removeEventListener('popstate', restore)
  }, [slug, places])
  useEffect(() => {
    if (id === 'WLD') return
    const controller = new AbortController()
    fetch(sectorFile(id), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error('Missing series')
        return response.json()
      })
      .then((detail) => {
        if (!controller.signal.aborted) save({ id, detail })
      })
      .catch(() => {
        if (!controller.signal.aborted) save({ id, detail: null })
      })
    return () => controller.abort()
  }, [id])
  function show(next: View) {
    const u = new URL(location.href)
    if (next.id === 'WLD') u.searchParams.delete('country')
    else u.searchParams.set('country', next.id)
    u.searchParams.set('measure', next.metric)
    u.searchParams.set('product', next.product)
    u.hash = ''
    if (next.id !== id) history.pushState(null, '', u)
    else history.replaceState(null, '', u)
    set(next)
  }
  const detail = id === 'WLD' ? world : loaded?.id === id ? loaded.detail : undefined
  const place = places.find((p) => p.id === id),
    name = place?.name ?? 'World'
  const row = place
    ? place.current
    : Object.fromEntries(keys.map((k) => [k, world.history[measureYear({ metric: k, id })]?.[k]]))
  const year = metricYear(metric)
  const mixedYears = new Set(keys.map((k) => measureYear({ metric: k, id }))).size > 1
  const [title, unit, definition, reports] = series[metric]
  const total = worldTotals[metric]
  const source = (!place && total?.source) || reports
  const marks = places.map((p) => {
    const whole = p.current[metric] == null ? undefined : amountBehind({ row: p.current, metric })
    return { ...p, value: p.current[metric], label: display(p.current[metric], unit) + (whole ? ' · ' + display(whole.value, whole.unit) : '') }
  })
  const time = total
    ? years.filter((y) => (place ? y <= total.countriesTo : y >= total.from))
    : year !== 2024
      ? years.filter((y) => y <= year)
      : metric === 'vehicles'
        ? years.slice(-6)
        : metric === 'evShare'
          ? years.slice(-15)
          : source === 'USGS Yearbook'
            ? years.slice(-4)
            : source === 'BACI' || ['crudeSteel', 'scrapIn'].includes(metric)
              ? years.slice(-3)
              : source.startsWith('USGS') || ['steelUse', 'steelPerson'].includes(metric)
                ? years.slice(-5)
                : years
  const names = new Map(places.map((p) => [p.id, p.name]))
  const target = extra[id] ? 'WLD' : id
  const activity = place && activityLink({ slug, id: target, year })
  const mineral = (
    {
      copper: 'copper',
      nuclear: 'uranium',
      steel: 'iron',
      aluminium: 'bauxite',
      batteries: 'lithium',
      fertilizers: metric.startsWith('k') ? 'potash' : 'phosphate',
      'critical-minerals':
        (
          {
            cobalt: 'cobalt',
            refCobalt: 'cobalt',
            nickel: 'nickel',
            lithium: 'lithium',
            copper: 'copper',
            refCopper: 'copper',
            graphite: 'graphite',
          } as Record<string, string>
        )[metric] ?? 'lithium',
    } as Record<string, string>
  )[slug]
  const related = slug === 'natural-gas' || slug === 'electricity' || slug === 'coal' || slug === 'nuclear'
  return (
    <section className="energy-atlas" id="balance" data-restored={selection ? '' : undefined}>
      <div className="en-line en-top">
        <h2>
          <label>
            {name}
            <select value={id} aria-label="Industry country" onChange={(e) => show({ ...view, id: e.target.value })}>
              <option value="WLD">World</option>
              {places.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </h2>
        <div>
          {place && (
            <button type="button" onClick={() => show({ ...view, id: 'WLD' })}>
              World
            </button>
          )}
          {place && !extra[id] && <a href={'/world/?country=' + id}>Country statistics →</a>}
          {slug !== 'critical-minerals' && slug !== 'semiconductors' && (
            <a
              href={
                '/industries/?focus=' +
                (slug === 'electricity' ? 'Grid+electricity' : slug) +
                (target === 'WLD' ? '' : '&country=' + target) +
                '#connections'
              }
            >
              Supply chains →
            </a>
          )}
          {mineral && (
            <a href={mineralPath({ mineral, id: target })}>
              {mineral === 'uranium' ? 'Uranium by recovery cost' : 'Mineral reserves'} →
            </a>
          )}
          {(slug === 'natural-gas' || slug === 'coal') && (
            <a
              href={
                '/planet/fuels/?fuel=' +
                (slug === 'coal' ? 'coal' : 'gas') +
                '&measure=reserves' +
                (target === 'WLD' ? '' : '&country=' + target)
              }
            >
              Reserves →
            </a>
          )}
          {(slug === 'wind' || slug === 'solar' || slug === 'electricity') && (
            <a
              href={
                '/planet/energy/?layer=' +
                (slug === 'wind' ? 'wind' : 'pv') +
                (target === 'WLD' ? '' : '&country=' + target)
              }
            >
              Costs and potential →
            </a>
          )}
          {(isPowerSector(slug) || slug === 'electricity') && <a href="#grid-week">Hourly grid ↓</a>}
          {activity && <a href={activity.href}>{activity.label} →</a>}
          {related && <a href={sectorPath('energy', target)}>All energy →</a>}
        </div>
      </div>
      {ocean && (
        <>
          <SeaAtlas ocean={ocean} id={id} places={places} choose={(next) => show({ ...view, id: next })} />
          <div className="chapter">
            <h2>Ports, fuel & shipbuilding</h2>
            <a href="#trade">Vessel trade ↓</a>
          </div>
        </>
      )}
      <div
        className={
          'en-metrics' + (isProcess(slug) ? ' process-metrics' : '') + (keys.length === 8 ? ' mineral-metrics' : '')
        }
      >
        {keys.map((k) => (
          <button
            type="button"
            key={k}
            title={series[k][2]}
            aria-pressed={metric === k}
            onClick={() => show({ ...view, metric: k, product: linkedProduct({ slug, metric: k, current: product }) })}
          >
            <span>
              {series[k][0]}
              {mixedYears && <small> · {measureYear({ metric: k, id })}</small>}
            </span>
            <b>{!place && k === 'gasRatio' ? 'By country' : display(row[k], series[k][1])}</b>
          </button>
        ))}
      </div>
      <div className="en-line sub">
        <span>
          {definition} · {unit}
          {source === 'USGS Yearbook' && !place ? ' · Reporting countries' : ''}
          {metric === 'cementPerson' && (
            <>
              {' '}
              · <a href="https://data.worldbank.org/indicator/SP.POP.TOTL">Population ↗</a>
            </>
          )}
          {place?.imputed.includes(metric) ? ' · Imputed by FAO, not reported' : ''}
          {source === 'BACI' && unit !== 'USD' ? ' · Reported weight' : ''}
          {!place && metric === 'steelPower' ? ' · Reporting areas only, India missing' : ''}
          {source === 'UN' && coverage[id] ? ' · ' + coverage[id] : ''}
          {!place && ['coking', 'cokingIn'].includes(metric) ? ' · Partial coverage, China and India missing' : ''}
        </span>
        {source === 'USGS Yearbook' ? (
          <span>
            <a href={sources['USGS Yearbook']}>USGS Yearbook</a> · <a href={sources.USGS}>US figures</a> · 2024 ↗
          </span>
        ) : (
          <a href={sources[source]}>
            {source === 'UN' ? 'UN Statistics' : source} · {measureYear({ metric, id })} ↗
          </a>
        )}
      </div>
      {!place && slug === 'coal' && !['coking', 'cokingIn'].includes(metric) && (
        <p className="sub">Coking coal totals exclude China and India, which lack separate entries.</p>
      )}
      {!place && slug === 'nuclear' && metric !== 'uranium' && (
        <p className="sub">Uranium production covers reporting countries outside the US.</p>
      )}
      {!place && slug === 'critical-minerals' && metric !== 'refCobalt' && (
        <p className="sub">Refined cobalt covers reporting countries outside the US.</p>
      )}
      {slug === 'plastics' && (
        <p className="sub">
          In = imports · Out = exports · Primary forms include resins, powders and pellets.{' '}
          <a href="#output">World production by feedstock ↓</a>
        </p>
      )}
      {chips && (
        <p className="sub">
          Exports include re-exports. “Other Asia, nes” is often used as a proxy for Taiwan and is unshaded on the map.
        </p>
      )}
      {!place && total && (
        <p className="sub">
          Map and ranking ·{' '}
          <a href={sources[reports]}>
            World Bank · {marks.filter((m) => m.value != null).length} economies in {year} ↗
          </a>{' '}
          {total.gap}
        </p>
      )}
      {metric === 'vehicles' && (
        <p className="sub">
          Germany and Finland report cars only. France and Argentina include light commercial vehicles.
        </p>
      )}
      <RankedMap
        year={year}
        marks={marks}
        id={id}
        metric={definition}
        units={unit}
        pick={(next) => show({ ...view, id: next })}
      />
      {detail ? (
        <>
          <div className="en-history">
            {slug === 'medicine' && source === 'BACI' ? (
              <Breakdown
                title={(metric === 'medIn' ? 'Imports' : 'Exports') + ' by heading · 2024'}
                units="USD"
                base={metric === 'medIn' ? row.medIn : row.medOut}
                source={baci}
                items={(['3004', '3002', '3006', '3003', '3005', '3001'] as Product[]).map((code) => [
                  products[code],
                  (detail.trade[code]?.[metric === 'medIn' ? 'imports' : 'exports'] ?? []).reduce(
                    (sum, [, v]) => sum + v,
                    0,
                  ),
                ])}
              />
            ) : !place && metric === 'gasRatio' ? (
              <section>
                <h3>Net gas imports</h3>
                <p className="sub">
                  Select a country for its import history. A ratio above 100% can reflect storage injections and
                  international bunkers.
                </p>
              </section>
            ) : (
              <SeriesChart
                key={id + metric}
                years={time}
                vals={time.map((y) => detail.history[y]?.[metric])}
                name={name}
                title={title}
                file={sectorFile(id)}
                units={unit}
                source={source === 'UN' ? 'UN Statistics' : source}
              />
            )}
            {isProcess(slug) ? (
              <ProcessComparison
                slug={slug}
                row={detail.history[2024] ?? {}}
                id={id}
                world={world.history[2024]}
                places={places}
              />
            ) : slug === 'steel' ? (
              <SteelRoutes id={id} row={detail.history[2024] ?? {}} />
            ) : (
              <Related slug={slug} r={detail.history[2024] ?? {}} metric={metric} world={world.history[2024]} />
            )}
          </div>
          {place && slug === 'natural-gas' && row.gasRatio != null && (
            <p className="en-ratio">
              <a href={sectorFile(id)} download>
                {fmt((row.gasIn ?? 0) - (row.gasOut ?? 0), 'EJ')} net imports ÷ {fmt(detail.history[2024].gas, 'EJ')}{' '}
                supply = {fmt(row.gasRatio, '%')}
              </a>
            </p>
          )}
          {isProcess(slug) && (
            <ProcessScale slug={slug} id={id} name={name} row={detail.history[2024] ?? {}} trade={detail.trade} />
          )}
          {isProcess(slug) && (
            <ProcessLedger
              slug={slug}
              id={id}
              name={name}
              trade={detail.trade}
              names={names}
              extra={extra}
              product={product}
            />
          )}
          <IndustryLinks
            slug={slug}
            id={id}
            name={name}
            row={detail.history[2024] ?? {}}
            trade={detail.trade}
            names={names}
            extra={extra}
          />
          <Markets
            slug={slug}
            view={view}
            names={names}
            extra={extra}
            markets={detail.trade}
            change={(p) => {
              const next = marketMetric({ slug, product: p })
              const use = slug === 'fertilizers' && metric.endsWith('Use')
              const nextUse = keys.find((k) => k === next?.[0] + 'Use')
              show({ ...view, product: p, metric: (use ? nextUse : next) ?? metric })
            }}
          />
        </>
      ) : (
        <p id="trade">
          {detail === null ? 'Data unavailable. Reload to retry.' : 'Loading country history and trade…'}
        </p>
      )}
      <div className="en-line sub en-foot">
        <div className="en-trade">
          {section.links.map((sl) => (
            <a href={sectorPath(sl, target)} key={sl}>
              {sectorName(sl)} →
            </a>
          ))}
        </div>
        <a href={sectorFile(id)} download>
          {name} · Data ↧
        </a>
      </div>
      {(isPowerSector(slug) || slug === 'electricity') && <GridWeek key={id} country={id} />}
    </section>
  )
}
