import { inputExample, supplyPath } from '../model/industry-network.ts'
import { amount } from '../model/atlas-present.ts'
import { formatEnergy as fmt } from '../model/energy.ts'
import { baci } from '../model/trade-products.ts'
import {
  series,
  sources,
  sectorQuantity,
  sectorFile,
  sectorPath,
  sectors,
  type Product,
  type SectorTrade,
  type Metric,
  type Row,
  type Process,
} from '../model/sector.ts'

type Place = { id: string; name: string; current: Row }
export function ProcessComparison({
  slug,
  id,
  row,
  world,
  places,
}: {
  slug: Process
  id: string
  row: Row
  world: Row
  places: Place[]
}) {
  const global = id === 'WLD'
  const keys: Metric[] = sectors[slug].metrics.filter((k) => k !== 'cementPerson')
  return (
    <section className="stage-share">
      <h3>{global ? 'Largest share by stage' : 'Share of world total'} · 2024</h3>
      {keys.map((k) => {
        const [label, u, definition, provider] = series[k]
        const lead = global ? places.reduce((a, b) => ((a.current[k] ?? -1) > (b.current[k] ?? -1) ? a : b)) : undefined
        const n = (lead?.current ?? row)[k]
        const pct = n != null && world[k] > 0 ? (n * 100) / world[k] : undefined
        return (
          <div key={k}>
            <a href={sectorPath(slug, lead?.id ?? id) + '&measure=' + k} title={definition}>
              {label}
            </a>
            <span>{lead?.name ?? (u === 'USD' ? amount({ value: n, unit: u }) : sectorQuantity(n, u))}</span>
            <i>
              <em style={{ width: (pct ?? 0) + '%' }} />
            </i>
            <a
              href={sources[provider]}
              title={(u === 'USD' ? amount({ value: n, unit: u }) : sectorQuantity(n, u)) + ' · ' + provider}
            >
              {sectorQuantity(pct, '%')}
            </a>
          </div>
        )
      })}
    </section>
  )
}

const stages: Record<Process, [Product, string][]> = {
  cement: [
    ['2520', 'Gypsum & plasters'],
    ['252310', 'Clinker'],
    ['252329', 'Portland, non-white'],
    ['252321', 'White Portland'],
    ['6810', 'Concrete & stone articles'],
  ],
  aluminium: [
    ['2606', 'Ores'],
    ['2818', 'Oxides & hydroxide'],
    ['7601', 'Unwrought metal'],
    ['7602', 'Scrap'],
    ['7606', 'Sheet & plate'],
    ['7607', 'Foil'],
  ],
  copper: [
    ['2603', 'Ore & concentrates'],
    ['7402', 'Unrefined & anodes'],
    ['740311', 'Cathodes'],
    ['7404', 'Scrap'],
    ['7408', 'Wire'],
    ['7411', 'Tubes & pipes'],
  ],
  plastics: [
    ['3901', 'Ethylene polymers'],
    ['3902', 'Propylene & others'],
    ['3904', 'Vinyl chloride & others'],
    ['3907', 'Polyesters & others'],
    ['3923', 'Packaging'],
    ['3915', 'Scrap'],
  ],
}
export function ProcessLedger({
  slug,
  id,
  name,
  trade,
  names,
  extra,
  product,
}: {
  slug: Process
  id: string
  name: string
  trade: SectorTrade
  names: Map<string, string>
  extra: Record<string, string>
  product: Product
}) {
  const global = id === 'WLD'
  const usd = (v?: number) => amount({ value: v, unit: 'USD' })
  return (
    <section className="process-ledger">
      <div className="en-line">
        <h2>{name} · Trade by stage</h2>
        <a href={baci}>BACI · 2024 ↗</a>
      </div>
      <div className="ledger-row">
        <span>Product</span>
        <span>{global ? 'Trade' : 'Imports'}</span>
        <span>{global ? 'Top buyer' : 'Exports'}</span>
        <span>{global ? 'Top seller' : 'Top supplier'}</span>
        <span>Share</span>
      </div>
      {stages[slug].map(([code, label]) => {
        const book = trade[code]
        const flow = global ? 'exports' : 'imports'
        const total = (direction: 'imports' | 'exports') =>
          book?.[direction].length ? book[direction].reduce((s, [, v]) => s + v, 0) : undefined
        const [peer, v] = book?.[flow][0] ?? []
        const basis = total(flow)
        const share = basis && v ? (v * 100) / basis : undefined
        const url = sectorPath(slug, id) + (global ? '?' : '&') + 'product=' + code + '#trade'
        const who = (p?: string) => (p ? (names.get(p) ?? extra[p] ?? p) : '—')
        const to = (p: string) => (extra[p] ? baci : sectorPath(slug, p) + '&product=' + code + '#trade')
        const buyer = book?.imports[0]?.[0]
        const partner =
          global && peer
            ? to(peer)
            : peer && !extra[peer] && !extra[id]
              ? '/economy/?country=' + id + '&partner=' + peer + '&product=' + code.slice(0, 4) + '&flow=imports'
              : baci
        return (
          <div key={code} className="ledger-row" data-current={product === code}>
            <a href={url}>{label} →</a>
            <a href={url}>{usd(total('imports'))}</a>
            <a href={global && buyer ? to(buyer) : url}>{global ? who(buyer) : usd(total('exports'))}</a>
            <a href={partner}>
              <small>{global ? 'Seller' : 'Supplier'} · </small>
              {who(peer)}
            </a>
            <a href={partner} style={{ backgroundSize: (share ?? 0) + '% 100%' }}>
              {sectorQuantity(share, '%')}
            </a>
          </div>
        )
      })}
      <p className="sub">
        {slug === 'cement' || slug === 'copper' ? 'Partner links open the broader four-digit heading in Economy. ' : ''}
        {global ? 'Seller share of world exports' : 'Supplier share of imports'} · Each row covers a different product.
        A material can cross borders at several stages.
      </p>
    </section>
  )
}

export function ProcessScale({
  slug,
  id,
  name,
  row,
  trade,
}: {
  slug: Process
  id: string
  name: string
  row: Row
  trade: SectorTrade
}) {
  const example = inputExample({ slug, row })
  if (example) {
    const aluminium = slug === 'aluminium'
    return (
      <section className="process-scale">
        <h3>
          {name} · {aluminium ? 'Smelting electricity' : 'Kiln heat'} at reference intensity
        </h3>
        <div>
          <a href={sectorFile(id)} download>
            {fmt(row[slug], 'Mt')} {aluminium ? 'metal' : 'cement'}
          </a>
          <a href={example.source}>× {aluminium ? '13.448 MWh/t' : '0.71 t clinker/t × 3.6 GJ/t'}</a>
          <b>≈ {fmt(example.quantity, example.unit)}</b>
          {aluminium && row.power > 0 && (
            <a href={supplyPath({ id, slug: 'electricity', metric: 'power' })}>
              {fmt((example.quantity * 100) / row.power, '%')} of {fmt(row.power, 'TWh')} generated →
            </a>
          )}
        </div>
        <small>
          Illustrative ·{' '}
          {aluminium
            ? 'China’s 2022 smelter intensity applied to 2024 output. Actual power use varies by plant.'
            : '2022 world averages applied to 2024 output. Imported clinker moves part of the heat demand abroad.'}
        </small>
      </section>
    )
  }
  if (slug === 'plastics' && id !== 'WLD' && row.resinIn != null && row.resinOut != null) {
    const net = row.resinOut - row.resinIn
    return (
      <section className="process-scale">
        <h3>{name} · Primary polymer balance</h3>
        <div>
          <a href={sectorFile(id)} download>
            {amount({ value: row.resinOut, unit: 'USD' })} exports − {amount({ value: row.resinIn, unit: 'USD' })}{' '}
            imports
          </a>
          <b>
            ≈ {amount({ value: Math.abs(net), unit: 'USD' })} {net >= 0 ? 'surplus' : 'deficit'}
          </b>
          <a href={sectorPath('oil', id)}>Oil →</a>
          <a href={sectorPath('natural-gas', id)}>Natural gas →</a>
        </div>
        <small>2024 · HS 3901–3914 · Excludes finished plastic goods and scrap.</small>
      </section>
    )
  }
  if (slug === 'copper' && row.refCopper > 0 && row.copper > 0 && id !== 'WLD')
    return (
      <section className="process-scale">
        <h3>{name} · Refining relative to mining</h3>
        <div>
          <a href={sources.USGS}>
            {fmt(row.refCopper, 'kt')} refined ÷ {fmt(row.copper, 'kt')} mined
          </a>
          <b>≈ {fmt(row.refCopper / row.copper)}×</b>
          {trade['2603']?.imports.length ? (
            <a href={sectorPath(slug, id) + '&product=2603#trade'}>Ore suppliers →</a>
          ) : null}
        </div>
        <small>2024 · Metal content. Imports, scrap and inventories can all feed refineries.</small>
      </section>
    )
  return null
}
