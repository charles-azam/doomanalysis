import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { baci, classification, release } from '../../model/trade-products.ts'
import { dollars, fraction, mass, param, share, total, valid } from '../../model/resources/format.ts'
import {
  calendars,
  calendarScale,
  fishProducts,
  monthCode,
  monthColour,
  monthMove,
  monthNames,
  markets,
  partnerList,
  peruSalesLink,
  peruSources as sources,
  readMonth,
  series,
  type Calendar,
  type Exports,
  type FishingYear,
  type FishProduct,
} from '../../model/resources/peru.ts'
import './peru.css'

const monthText = (v: number) => (v > 0 ? '+' : '') + v.toFixed(2) + ' °C'
const date = (i: number) => monthNames[i % 12] + ' ' + series[Math.floor(i / 12)].year
const annualLink = (year: number) =>
  '/planet/oceans/?country=PER&area=87&sea=catch&fish=catch&sample=' + year + '&year=' + year + '#fleet'
const shock = series.find((row) => row.year === 2023)!
const previous = series.find((row) => row.year === 2022)!

function Months({ at, select }: { at: number; select: (i: number) => void }) {
  const [mode, show] = useState<Calendar>(() => valid({ key: 'peru', labels: calendars, fallback: 'catch' }))
  const [hover, preview] = useState<number>()
  const current = hover ?? at
  const row = series[Math.floor(current / 12)]
  const [tonnes, celsius, anomaly] = row.months[current % 12]
  return (
    <div className="peru-grid">
      <div className="res-line">
        <select
          aria-label="Monthly measure for Peru"
          value={mode}
          onChange={(e) => {
            const next = e.currentTarget.value as Calendar
            show(next)
            share({ values: { peru: next }, section: 'anchoveta' })
          }}
        >
          {Object.entries(calendars).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {mode === 'catch' ? <a href={sources.monthly}>BCRP</a> : <a href={sources.climatology}>NOAA</a>}
      </div>
      <div className="peru-key" aria-label="Lower edge of each colour range">
        {calendarScale(mode).map(([n, colour, label]) => (
          <span key={n}>
            <i style={{ background: colour }} />
            {label}
          </span>
        ))}
      </div>
      <div className="peru-strip" aria-hidden="true">
        <span />{' '}
        {monthNames.map((m) => (
          <span key={m}>{m.slice(0, 1)}</span>
        ))}
        <span>Mt/yr</span>
      </div>
      <div
        role="group"
        aria-label="Monthly values, arrows move by month or year"
        onPointerLeave={() => preview(undefined)}
      >
        {series.map((row, y) => (
          <div
            key={row.year}
            className={'peru-strip' + (row.year === series[Math.floor(at / 12)].year ? ' current' : '')}
          >
            <span>{row.year}</span>
            {row.months.map((reading, m) => {
              const i = y * 12 + m
              const title = date(i) + ' · ' + total(reading[0]) + ' t · ' + monthText(reading[2])
              return (
                <button
                  id={'anchoveta-' + i}
                  key={m}
                  type="button"
                  aria-label={title}
                  aria-pressed={i === at}
                  title={title}
                  style={{ background: monthColour({ mode, reading }) }}
                  tabIndex={i === at ? 0 : -1}
                  onPointerEnter={(event) => event.pointerType === 'mouse' && preview(i)}
                  onClick={() => {
                    preview(undefined)
                    select(i)
                  }}
                  onKeyDown={(e) => {
                    const next = monthMove({ index: i, key: e.key })
                    if (next == null) return
                    e.preventDefault()
                    preview(undefined)
                    select(next)
                    document.getElementById('anchoveta-' + next)?.focus()
                  }}
                />
              )
            })}
            <a
              href={sources.annual}
              tabIndex={Math.floor(at / 12) === y ? 0 : -1}
              title={total(row.tonnes) + ' t of industrial anchoveta'}
            >
              {(row.tonnes / 1e6).toFixed(2)}
            </a>
          </div>
        ))}
      </div>
      <div className="peru-tip">
        <b>{date(current)}</b> <a href={sources.monthly}>{mass(tonnes)}</a>{' '}
        <a href={sources.sea}>{celsius.toFixed(2)} °C</a>
        <a href={sources.climatology} title="Difference from the monthly mean in 1991–2020">
          {monthText(anomaly)}
        </a>
      </div>
      <p className="res-foot">
        Peru · Industrial catch in tonnes. <a href={sources.climatology}>Niño 1+2</a> · Sea surface temperature in the
        eastern Pacific, relative to each month in 1991–2020.
      </p>
    </div>
  )
}

function Quotas({ row }: { row: FishingYear }) {
  const source = row.year < 2017 ? sources.log23 : sources.quota
  const rank = useRanking('season', true)
  const rows = rank.sort(
    (row.seasons ?? []).map(([biomass, quota, percent, catchMt], i) => ({
      season: i,
      biomass,
      quota,
      percent,
      catchMt,
    })),
    {
      season: (r) => r.season,
      biomass: (r) => r.biomass,
      quota: (r) => r.quota,
      percent: (r) => r.percent,
      catch: (r) => r.catchMt,
    },
  )
  return (
    <div className="peru-quota">
      <div className="res-line">
        <h3>North-central stock</h3>
        <span>
          <a href={source}>IMARPE · PRODUCE</a> · Mt
        </span>
      </div>
      {row.seasons ? (
        <div className="scroll">
          <table className="res-table">
            <thead>
              <tr>
                <th>{rank.heading('season', 'Season', true)}</th>
                <th>{rank.heading('biomass', 'Biomass')}</th>
                <th>{rank.heading('quota', 'Limit')}</th>
                <th>{rank.heading('catch', 'Catch')}</th>
                <th>{rank.heading('percent', 'Taken')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.season}>
                  <th scope="row">{s.season === 0 ? 'First' : 'Second'}</th>
                  <td>
                    <a href={source}>{s.biomass.toFixed(1)}</a>
                  </td>
                  <td>
                    <a href={source}>{s.quota.toFixed(1)}</a>
                  </td>
                  <td>
                    <a href={source}>{s.catchMt.toFixed(1)}</a>
                  </td>
                  <td>
                    <a href={source}>{s.percent}%</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="sub">Seasons shown for 2015–25.</p>
      )}
      <p className="res-foot">
        {row.year === 2023 && (
          <>
            The regular first season was cancelled. <a href={sources.log23}>Exploratory fishing in June and August</a>{' '}
            accounts for the 0.2 Mt.{' '}
          </>
        )}
        {row.year === 2025 && (
          <>
            <a href={sources.log25}>The first season closed early</a> as fish matured and the juvenile catch neared its
            limit.{' '}
          </>
        )}
        The second season can extend into the next calendar year.
      </p>
    </div>
  )
}
function ExportTable({ sales, monthly = false }: { sales: Exports; monthly?: boolean }) {
  const ranking = useRanking('value')
  const rows = ranking.sort(
    sales.map(([value, tonnes, price], i) => ({ name: i === 0 ? 'Fishmeal' : 'Fish oil', value, tonnes, price })),
    { name: (r) => r.name, value: (r) => r.value, tonnes: (r) => r.tonnes, price: (r) => r.price },
  )
  const source = monthly ? sources.monthlyExports : sources.exports
  return (
    <div className="scroll">
      <table className="res-table">
        <thead>
          <tr>
            <th>{ranking.heading('name', 'Product', true)}</th>
            <th>{ranking.heading('tonnes', 'Tonnes')}</th>
            <th>{ranking.heading('price', 'US$/t')}</th>
            <th>{ranking.heading('value', 'FOB')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th>
              <td>
                <a href={source} title={total(r.tonnes)}>
                  {total(Math.round(r.tonnes))}
                </a>
              </td>
              <td>
                <a href={source} title={total(r.price)}>
                  {total(Math.round(r.price))}
                </a>
              </td>
              <td>
                <a href={source} title={'US$' + total(r.value)}>
                  {dollars(r.value)}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function Account({ at }: { at: number }) {
  const row = series[Math.floor(at / 12)]
  const month = row.monthlySales?.[at % 12]
  return (
    <div className="peru-account">
      <div className="res-line">
        <h3>Peru · {row.year}</h3>
        {row.fao != null && <a href={annualLink(row.year)}>FAO country profile ↑</a>}
      </div>
      <dl className="peru-pair">
        <div>
          <dt>Anchoveta · Industrial use</dt>
          <dd>
            <a href={sources.annual} title={total(row.tonnes) + ' t'}>
              {mass(row.tonnes)}
            </a>
          </dd>
        </div>
        <div>
          <dt>All uses · Peruvian fleet</dt>
          <dd>
            {row.fao != null ? (
              <a href="/atlas/resources/oceans/PER.json" title={'FAO VET · ' + total(row.fao) + ' t'}>
                {mass(row.fao)}
              </a>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>
      <Quotas row={row} />
      <div className="res-line">
        <h3>Annual exports · all fish</h3>
        <a href={sources.exports}>BCRP · US$</a>
      </div>
      {row.sales && month ? (
        <>
          <ExportTable sales={row.sales} />
          <p className="res-foot">
            The exports lack species and catch dates. Dividing shipped tonnes by the year’s anchoveta catch cannot give
            a processing yield.
          </p>
          <details>
            <summary>Exports in {date(at)}</summary>
            <ExportTable sales={month} monthly />
          </details>
        </>
      ) : (
        <p className="sub">Product exports shown for 2012–25.</p>
      )}
    </div>
  )
}

function Buyers({ countries }: Pick<DeskProps, 'countries'>) {
  const [product, pick] = useState<FishProduct>(() =>
    valid({ key: 'seafood', labels: fishProducts, fallback: '230120' }),
  )
  const rank = useRanking('usd')
  const data = markets[product]
  const places = new Map(countries.map((r) => [r.id, r.name]))
  const partners = partnerList({ product, place: (id) => places.get(id) ?? (id === 'S19' ? 'Other Asia, nes' : id) })
  const ordered = rank.sort(partners, {
    name: (r) => r.name,
    usd: (r) => r.values[2]?.usd,
    tonnes: (r) => r.values[2]?.tonnes,
    total: (r) => r.values[2]?.total,
    2022: (r) => r.values[0]?.share,
    2023: (r) => r.values[1]?.share,
    2024: (r) => r.values[2]?.share,
  })
  const latest = data[2]
  const leader = Object.entries(latest.buyers).sort((a, b) => b[1][0] - a[1][0])[0]
  return (
    <div className="peru-buyers res-rule">
      <div className="res-line">
        <h3>Peru’s share of world exports</h3>
        <select
          aria-label="Export product from Peru"
          value={product}
          onChange={(e) => {
            const next = e.target.value as FishProduct
            pick(next)
            share({
              values: { seafood: next },
              section: document.getElementById('sea-buyers')?.hasAttribute('open') ? 'sea-buyers' : 'anchoveta',
            })
          }}
        >
          {Object.entries(fishProducts).map(([k, n]) => (
            <option key={k} value={k}>
              {n} · HS {k}
            </option>
          ))}
        </select>
      </div>
      <p className="sub">
        <a href={baci}>CEPII BACI</a> · Current US$ ·{' '}
        <a href={classification}>
          {product === '230120'
            ? 'Meals and pellets of fish, shellfish and other aquatic invertebrates'
            : 'Fish fats and oils, excluding liver oils'}
        </a>
      </p>
      <div className="peru-share">
        {data.map((m) => (
          <a href={release} key={m.year} title={'US$' + total(m.peru) + ' / US$' + total(m.world)}>
            <span>{m.year}</span>
            <b>{fraction({ value: m.peru, sum: m.world })}</b>
            <i>
              <span style={{ width: (100 * m.peru) / m.world + '%' }} />
            </i>
            <small>
              {dollars(m.peru)} / {dollars(m.world)}
            </small>
          </a>
        ))}
      </div>
      <details id="sea-buyers">
        <summary>
          {partners.length} destinations · {places.get(leader[0])} led in 2024 with {dollars(leader[1][0])}
        </summary>
        <p>
          Each percentage is the share of the destination’s import bill paid to Peru. Values and tonnes refer to 2024.
          Destination links open the broader four-digit heading in Trade.
        </p>
        <div className="scroll res-table-wrap">
          <table className="res-table">
            <thead>
              <tr>
                <th>{rank.heading('name', 'Buyer', true)}</th>
                {data.map((m) => (
                  <th key={m.year}>{rank.heading(String(m.year), m.year + ' %')}</th>
                ))}
                <th>{rank.heading('usd', 'From Peru')}</th>
                <th>{rank.heading('total', 'All origins')}</th>
                <th>{rank.heading('tonnes', 'Peru · t')}</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map(({ id, name, values }) => {
                const row = values[2]
                return (
                  <tr key={id}>
                    <th scope="row">
                      {row && id !== 'S19' ? <a href={peruSalesLink({ product, partner: id })}>{name} ↗</a> : name}
                    </th>
                    {values.map((entry, i) => (
                      <td key={i}>
                        {entry ? (
                          <a href={release} title={'US$' + total(entry.usd) + ' / US$' + total(entry.total)}>
                            {fraction({ value: entry.usd, sum: entry.total })}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    ))}
                    <td>
                      {row ? (
                        <a href={release} title={'US$' + total(row.usd)}>
                          {dollars(row.usd)}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {row ? (
                        <a href={release} title={'US$' + total(row.total)}>
                          {dollars(row.total)}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{row?.tonnes != null ? <a href={release}>{total(row.tonnes)}</a> : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p>
          Only buyers recorded in at least one of the three years appear. A dash means no bilateral record here. The{' '}
          <a href={release}>January 2026 BACI release</a> reconciles partner reports and uses different product groups
          from BCRP. These flows cannot identify the fishing vessel or the final use.
        </p>
        <a href={peruSalesLink({ product })}>Peru · HS {product.slice(0, 4)} in Trade ↗</a> ·{' '}
        <a href="#feed-origins">Norway · Feed ingredients ↓</a>
      </details>
    </div>
  )
}

export function Peru({ countries }: Pick<DeskProps, 'countries'>) {
  const [at, setAt] = useState(() => readMonth(param('anchovy')))
  return (
    <section id="anchoveta" className="res-chapter peru">
      <div className="res-head">
        <h2>Peru · Anchoveta, fishmeal & oil</h2>
        <a href="#feed-origins">Norway · Feed ingredients ↓</a>
      </div>
      <p className="sub">
        Peru’s industrial anchoveta catch fell{' '}
        <a href={sources.annual}>{fraction({ value: previous.tonnes - shock.tonnes, sum: previous.tonnes })} in 2023</a>
        . The north-central fishery took <a href={sources.log23}>21% of its first-season limit</a>.
      </p>
      <div className="res-split">
        <Months
          at={at}
          select={(index) => {
            setAt(index)
            share({ values: { anchovy: monthCode(index) }, section: 'anchoveta' })
          }}
        />
        <Account at={at} />
      </div>
      <details>
        <summary>Area, periods & measurement differences</summary>
        <p>
          <a href={sources.monthly}>BCRP’s industrial catch</a> covers all of Peru. Annual totals agree with all twelve
          months before rounding. <a href={sources.statistics}>INEI’s first report for December 2025</a> gives 703,034
          t. BCRP’s later series gives 702,425 t.
        </p>
        <p>
          <a href="/atlas/resources/oceans/PER.json">FAO’s anchoveta series</a> counts all uses under the Peruvian flag
          in the Southeast Pacific. Subtracting the industrial series would mix reporting systems. The gap cannot be
          assigned to food.
        </p>
        <p>
          <a href={sources.log23}>IMARPE and PRODUCE · 2015–16</a> and <a href={sources.quota}>2017–25</a> report
          biomass, catch limits and extraction for the north-central stock. The table retains their published
          percentages. Tonnes are rounded separately. For the first season of 2025 the table gives 83% and the{' '}
          <a href={sources.log25}>accompanying text</a> gives 82.3%.
        </p>
        <p>
          <a href={sources.sea}>NOAA OISST v2.1</a> averages 0–10° S, 90–80° W. This offshore region covers only part of
          the fishery. The anomaly describes temperature, without isolating its effect on catch from closures, fishing
          effort or stock movements.
        </p>
        <p>
          <a href={sources.exports}>BCRP annual exports</a> and <a href={sources.monthlyExports}>monthly exports</a>{' '}
          give free-on-board values. Average US$/t equals export value divided by product tonnes.{' '}
          <a href={sources.terms}>BCRP terms</a>
        </p>
      </details>
      <Buyers countries={countries} />
    </section>
  )
}
