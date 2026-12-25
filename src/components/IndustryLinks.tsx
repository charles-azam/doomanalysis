import { useRanking } from './useRanking.tsx'
import { formatEnergy as fmt } from '../model/energy.ts'
import { amount } from '../model/atlas-present.ts'
import { baci } from '../model/trade-products.ts'
import {
  sectorPath,
  isPowerSector,
  series,
  type Metric,
  sources,
  sectorFile,
  type Row,
  type Sector,
  type SectorTrade,
  type Product,
} from '../model/sector.ts'

type Context = {
  slug: Sector
  id: string
  name: string
  row: Row
  trade: SectorTrade
  names: Map<string, string>
  extra: Record<string, string>
}
function destination(slug: Sector | 'agriculture', id: string, query: string) {
  return sectorPath(slug, id) + (id === 'WLD' ? '?' : '&') + query
}
function Merge() {
  return (
    <svg viewBox="0 0 42 46" aria-hidden="true">
      <path
        d="M0 10 C16 10 14 23 28 23 H40 M0 36 C16 36 14 23 28 23 M34 19 L40 23 L34 27"
        stroke="currentColor"
        fill="none"
        strokeWidth="1.25"
      />
    </svg>
  )
}

export function SteelRoutes({ id, row }: { id: string; row: Row }) {
  const paths = [
    {
      route: 'Oxygen furnace',
      share: row.routeOxygen,
      inputs: [
        ['Iron ore', destination('steel', id, 'product=2601#trade')],
        ['Coking coal', destination('coal', id, 'measure=cokingIn')],
      ],
    },
    {
      route: 'Electric furnace',
      share: row.routeElectric,
      inputs: [
        ['Metal scrap', destination('steel', id, 'product=7204#trade')],
        ['Electricity', destination('electricity', id, 'measure=power')],
      ],
    },
  ]
  return (
    <section className="mill-routes">
      <div className="en-line">
        <h3>Crude steel by process</h3>
        <a href={sources.worldsteel}>2024 ↗</a>
      </div>
      {paths.map(({ route, share, inputs }) => (
        <div className="mill-route" key={route}>
          <div>
            {inputs.map(([label, href]) => (
              <a key={label} href={href}>
                {label}
              </a>
            ))}
          </div>
          <Merge />
          <a href={sources.worldsteel}>
            <span>{route}</span>
            <b>{fmt(share, '%')}</b>
            <i>
              <em style={{ width: (share ?? 0) + '%' }} />
            </i>
          </a>
        </div>
      ))}
      <small>
        <a href="https://worldsteel.org/about-steel/raw-materials/">Typical inputs ↗</a> · Electric furnaces can also
        use <a href={destination('steel', id, 'product=7203#trade')}>reduced iron</a>.{' '}
        {row.routeOther > 0 && <a href={sources.worldsteel}>Other processes {fmt(row.routeOther, '%')}</a>}
      </small>
    </section>
  )
}

// This cross-section uses the same product and partner as the trade table below it.
function Origins({ context, items }: { context: Context; items: [Product, string][] }) {
  const { id, trade, names, extra } = context
  const global = id === 'WLD'
  const rank = useRanking('')
  const entries = items.map(([code, label]) => {
    const list = trade[code]?.[global ? 'exports' : 'imports'] ?? []
    const total = list.reduce((s, [, v]) => s + v, 0)
    const [peer, value] = list[0] ?? []
    return { code, label, peer, share: total ? (value * 100) / total : undefined }
  })
  return (
    <section className="origins">
      <div className="en-line">
        <h3>{global ? 'Leading exporters' : 'Leading suppliers'}</h3>
        <a href={baci}>By value · BACI ↗</a>
      </div>
      <div className="en-line rank-controls">
        {rank.heading('product', 'Product', true)}
        {rank.heading('leader', 'Leader', true)}
        {rank.heading('share', 'Share')}
      </div>
      {rank
        .sort(entries, {
          product: (r) => r.label,
          leader: (r) => names.get(r.peer) ?? extra[r.peer] ?? r.peer,
          share: (r) => r.share,
        })
        .map(({ code, label, peer, share }) => {
          const home = sectorPath(context.slug, id) + (global ? '?' : '&') + 'product=' + code + '#trade'
          const url = global
            ? sectorPath(context.slug, peer) + '&product=' + code + '#trade'
            : '/economy/?country=' + id + '&partner=' + peer + '&product=' + code.slice(0, 4) + '&flow=imports'
          return (
            <div key={code}>
              <a href={home}>{label}{'\u00a0'}→</a>
              {peer ? (
                <a href={extra[peer] ? baci : url}>
                  <span>{names.get(peer) ?? extra[peer] ?? peer}</span>
                  <i>
                    <em style={{ width: share + '%' }} />
                  </i>
                  <b>{fmt(share, '%')}</b>
                </a>
              ) : (
                <span>—</span>
              )}
            </div>
          )
        })}
    </section>
  )
}

export function IndustryLinks(context: Context) {
  const { slug, id, name, row: r } = context
  function to(slug: Sector | 'agriculture', query: string) {
    return destination(slug, id, query)
  }
  if (isPowerSector(slug)) {
    const items: [Product, string][] = (
      {
        nuclear: [
          ['284410', 'Natural uranium'],
          ['840130', 'Fuel elements'],
          ['840140', 'Reactor parts'],
        ],
        solar: [
          ['280461', 'Silicon ≥99.99%'],
          ['854142', 'PV cells'],
          ['854143', 'PV modules'],
          ['850440', 'Static converters'],
        ],
        wind: [
          ['850511', 'Metal magnets'],
          ['850300', 'Motor & generator parts'],
          ['850231', 'Wind sets'],
          ['850423', 'Large transformers'],
        ],
        batteries: [
          ['283691', 'Lithium carbonate'],
          ['282520', 'Li oxide & hydroxide'],
          ['2504', 'Natural graphite'],
          ['850760', 'Li-ion batteries'],
        ],
      } satisfies Record<string, [Product, string][]>
    )[slug]
    const inputs: [Sector, Metric, string][] = (
      {
        nuclear: [
          ['steel', 'crudeSteel', 'Crude steel'],
          ['cement', 'cement', 'Cement'],
          ['electricity', 'power', 'All electricity'],
        ],
        solar: [
          ['aluminium', 'aluminium', 'Primary aluminium'],
          ['copper', 'refCopper', 'Refined copper'],
          ['electricity', 'power', 'All electricity'],
          ['batteries', 'batteryOut', 'Li-ion exports'],
        ],
        wind: [
          ['steel', 'crudeSteel', 'Crude steel'],
          ['cement', 'cement', 'Cement'],
          ['copper', 'refCopper', 'Refined copper'],
          ['critical-minerals', 'rareEarth', 'Rare earths'],
        ],
        batteries: [
          ['critical-minerals', 'lithium', 'Lithium mined'],
          ['critical-minerals', 'graphite', 'Natural graphite'],
          ['critical-minerals', 'refCobalt', 'Refined cobalt'],
          ['copper', 'refCopper', 'Refined copper'],
        ],
      } satisfies Record<string, [Sector, Metric, string][]>
    )[slug]
    return (
      <section className="connections">
        <div className="en-line">
          <h2>{name} · Supply chain</h2>
          <a href={sectorFile(id)} download>
            2024 ↧
          </a>
        </div>
        <div className="en-pair">
          <section className="input-ledger">
            <h3>Related industries · All uses</h3>
            {inputs.map(([sector, key, label]) => (
              <a key={key} href={to(sector, 'measure=' + key)}>
                <span>{label}</span>
                <b>{series[key][1] === 'USD' ? amount({ value: r[key], unit: 'USD' }) : fmt(r[key], series[key][1])}</b>
                <span>{series[key][3].split(' ')[0]} →</span>
              </a>
            ))}
          </section>
          <Origins context={context} items={items} />
        </div>
        <p className="sub">
          Shares by trade value · {id === 'WLD' ? 'World exports' : 'Country imports'} ·{' '}
          {slug === 'wind'
            ? 'Only wind generating sets are specific to wind.'
            : slug === 'solar'
              ? 'Silicon and converters include other uses.'
              : slug === 'batteries'
                ? 'Mineral production and battery trade include all uses.'
                : 'Mining, fuel fabrication and reactor construction can take place in different countries.'}
        </p>
      </section>
    )
  }
  if (slug === 'steel')
    return (
      <section className="connections">
        <div className="en-line">
          <h2>{name} · Steel inputs</h2>
          <a href={sectorFile(id)} download>
            2024 ↧
          </a>
        </div>
        <div className="en-pair">
          <section className="input-ledger">
            <h3>Imports & energy use</h3>
            <a href={to('steel', 'product=2601#trade')}>
              <span>Iron ore imports</span>
              <b>{fmt(r.oreIn, 'Mt')}</b>
              <span>Ore trade →</span>
            </a>
            <a href={to('steel', 'product=7204#trade')}>
              <span>Scrap imports</span>
              <b>{fmt(r.scrapIn, 'Mt')}</b>
              <span>Scrap trade →</span>
            </a>
            <a href={to('coal', 'measure=cokingIn')}>
              <span>Coking coal imports</span>
              <b>{fmt(r.cokingIn, 'Mt')}</b>
              <span>Coal →</span>
            </a>
            <a href={to('electricity', 'measure=power')}>
              <span>Iron & steel power</span>
              <b>{fmt(r.steelPower, 'TWh')}</b>
              <span>Electricity →</span>
            </a>
            <a href={to('natural-gas', 'measure=gasUse')}>
              <span>Iron & steel gas</span>
              <b>{fmt(r.gasSteel, 'EJ')}</b>
              <span>Gas →</span>
            </a>
          </section>
          <Origins
            context={context}
            items={[
              ['2601', 'Iron ore'],
              ['7204', 'Scrap'],
              ['7201', 'Pig iron'],
              ['7203', 'Reduced iron'],
              ['7207', 'Semi-finished steel'],
            ]}
          />
        </div>
        <p className="sub">
          <a href={to('cement', 'measure=cement')}>Cement production · {fmt(r.cement, 'Mt')} →</a> · Imports cover all
          buyers. <a href={sources['worldsteel 2026']}>Ore ↗</a> · <a href={sources.worldsteel}>Scrap ↗</a> ·{' '}
          <a href={sources.UN}>Coal, electricity & gas ↗</a>
          {id === 'WLD' &&
            ' · UN totals omit unreported countries, including India for electricity and China and India for coking coal.'}
        </p>
      </section>
    )
  if (slug === 'fertilizers')
    return (
      <section className="connections">
        <div className="en-line">
          <h2>{name} · Farm inputs</h2>
          <a href={sources.FAOSTAT}>FAOSTAT · 2024 ↗</a>
        </div>
        <div className="en-pair">
          <section className="input-ledger">
            <h3>From feedstock to farm · kg/ha</h3>
            {(
              [
                [
                  'Natural gas',
                  to('natural-gas', 'measure=gasProd'),
                  'Ammonia',
                  to('fertilizers', 'product=2814#trade'),
                  'N',
                  '3102',
                  r.nHa,
                ],
                [
                  'Phosphate rock',
                  to('fertilizers', 'product=2510#trade'),
                  'Phosphates',
                  to('fertilizers', 'product=3103#trade'),
                  'P₂O₅',
                  '3103',
                  r.pHa,
                ],
                [
                  'Potash salts',
                  'https://pubs.usgs.gov/publication/sir20265081/full',
                  'Potash',
                  to('fertilizers', 'product=3104#trade'),
                  'K₂O',
                  '3104',
                  r.kHa,
                ],
              ] as const
            ).map(([input, upstream, label, product, unit, code, v]) => (
              <div className="farm-route" key={code}>
                <a href={upstream}>{input}</a>
                <span>→</span>
                <a href={product}>{label}</a>
                <span>→</span>
                <a
                  href={to('agriculture', 'product=' + code + '&view=imports#product')}
                  aria-label={label + ' · ' + fmt(v, 'kg/ha') + ' ' + unit + ' · Trade map'}
                >
                  {fmt(v)} {unit}
                </a>
              </div>
            ))}
            <div className="farm-path">
              <span>Harvests</span>
              {[
                ['1001', 'Wheat'],
                ['1005', 'Maize'],
                ['1006', 'Rice'],
              ].map(([code, crop]) => (
                <a key={code} href={to('agriculture', 'product=' + code + '&view=tonnes#product')}>
                  {crop} →
                </a>
              ))}
            </div>
          </section>
          <Origins
            context={context}
            items={[
              ['3102', 'Nitrogen'],
              ['3103', 'Phosphate'],
              ['3104', 'Potash'],
              ['3105', 'Mixed & other'],
            ]}
          />
        </div>
        <p className="sub">
          Typical production routes · Use per hectare of cropland includes blends. Trade lists blends and small packs
          separately under HS 3105.
        </p>
      </section>
    )
  if (slug === 'medicine') {
    const items: [Product, string][] = [
      ['3004', 'Packaged medicines'],
      ['3002', 'Vaccines & blood products'],
      ['2941', 'Antibiotics in bulk'],
      ['2937', 'Hormones in bulk'],
      ['9018', 'Medical instruments'],
      ['9022', 'X-ray apparatus'],
    ]
    const inputs: [Sector, Metric, string][] = [
      ['plastics', 'resinOut', 'Polymer exports'],
      ['semiconductors', '8542', 'Chip exports'],
      ['electricity', 'power', 'All electricity'],
    ]
    return (
      <section className="connections">
        <div className="en-line">
          <h2>{name} · Supply chain</h2>
          <a href={sectorFile(id)} download>
            2024 ↧
          </a>
        </div>
        <div className="en-pair">
          <section className="input-ledger">
            <h3>Related industries · All uses</h3>
            {inputs.map(([sector, key, label]) => (
              <a key={key} href={to(sector, 'measure=' + key)}>
                <span>{label}</span>
                <b>{series[key][1] === 'USD' ? amount({ value: r[key], unit: 'USD' }) : fmt(r[key], series[key][1])}</b>
                <span>{series[key][3].split(' ')[0]} →</span>
              </a>
            ))}
          </section>
          <Origins context={context} items={items} />
        </div>
        <p className="sub">
          Shares by trade value · {id === 'WLD' ? 'World exports' : 'Country imports'} · Bulk antibiotics and hormones
          sit outside chapter 30. Instruments and X-ray apparatus include veterinary and industrial use.
        </p>
      </section>
    )
  }
  const links: [string, string, string][] = []
  if (slug === 'automotive' || slug === 'railways' || slug === 'shipping')
    links.push(['Crude steel', fmt(r.crudeSteel, 'Mt'), to('steel', 'measure=crudeSteel')])
  if (slug === 'automotive' || slug === 'aviation')
    links.push(
      ['Primary aluminium', fmt(r.aluminium, 'Mt'), to('aluminium', 'measure=aluminium')],
      ['Chip exports', amount({ value: r['8542'], unit: 'USD' }), to('semiconductors', 'measure=8542')],
    )
  if (slug === 'automotive')
    links.push(['Li-ion exports', amount({ value: r.batteryOut, unit: 'USD' }), to('batteries', 'measure=batteryOut')])
  if (slug === 'railways')
    links.push(
      ['Electricity', fmt(r.power, 'TWh'), to('electricity', 'measure=power')],
      ['Refined copper', fmt(r.refCopper, 'kt'), to('copper', 'measure=refCopper')],
    )
  if (slug === 'shipping' || slug === 'aviation')
    links.push(
      ['International marine fuel', fmt(r.marineFuel, 'PJ'), to('shipping', 'measure=marineFuel')],
      ['International aviation fuel', fmt(r.jetFuel, 'PJ'), to('aviation', 'measure=jetFuel')],
    )
  if (slug === 'electricity')
    links.push(
      ['Solar', fmt(r.solar, 'TWh'), to('solar', 'measure=solar')],
      ['Wind', fmt(r.wind, 'TWh'), to('wind', 'measure=wind')],
      ['Nuclear', fmt(r.reactors, 'TWh'), to('nuclear', 'measure=reactors')],
      ['Li-ion exports', amount({ value: r.batteryOut, unit: 'USD' }), to('batteries', 'measure=batteryOut')],
    )
  if (slug === 'electricity')
    links.push(['Iron & steel consumption', fmt(r.steelPower, 'TWh'), to('steel', 'measure=steelPower')])
  if (slug === 'coal')
    links.push(['Steel · Oxygen furnace share', fmt(r.routeOxygen, '%'), to('steel', 'measure=crudeSteel')])
  if (slug === 'natural-gas' || slug === 'coal')
    links.push(['Nitrogen fertilizer output', fmt(r.nProd, 'Mt N'), to('fertilizers', 'measure=nProd')])
  if (slug === 'natural-gas')
    links.push(['Iron & steel · Direct gas use', fmt(r.gasSteel, 'EJ'), to('steel', 'measure=crudeSteel')])
  if (slug === 'electricity')
    links.push(
      ['Primary aluminium', fmt(r.aluminium, 'Mt'), to('aluminium', 'measure=aluminium')],
      ['Refined copper', fmt(r.refCopper, 'kt'), to('copper', 'measure=refCopper')],
    )
  if (slug === 'coal') links.push(['Cement production', fmt(r.cement, 'Mt'), to('cement', 'measure=cement')])
  if (slug === 'natural-gas')
    links.push([
      'Plastics · Polymer exports',
      amount({ value: r.resinOut, unit: 'USD' }),
      to('plastics', 'measure=resinOut'),
    ])
  if (!links.length) return null
  return (
    <section className="industry-cross">
      <span>Related industries · 2024</span>
      {links.map(([label, amount, href]) => (
        <a href={href} key={label}>
          {label} <b>{amount}</b> →
        </a>
      ))}
    </section>
  )
}
