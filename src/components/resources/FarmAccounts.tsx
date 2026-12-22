import { useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { fraction, mass, total } from '../../model/resources/format.ts'
import { type OceanData, last, fleetSource } from '../../model/resources/oceans.ts'
import {
  type CoastalZone,
  type SalmonSite,
  type FarmLayer,
  type StockKind,
  marineSources as sources,
  siteUrl,
  sampleName,
  coastPoint,
} from '../../model/resources/aquaculture.ts'
import type { Coordinate } from '../../model/earth/field.ts'
import sourceProduction from '../../data/atlas/resources/oceans.json'
import { ProducerCosts } from './FarmEconomics.tsx'
import costing from '../../data/atlas/resources/salmon-costs.json'

const production: OceanData = sourceProduction
const products: StockKind[] = ['finfish', 'bivalves']
const names = { finfish: 'Finfish', bivalves: 'Bivalves' }
const km2 = (n: number) =>
  n > 0 && n < 0.01 ? '<0.01' : n > 0 && n < 1 ? total(Math.round(n * 100) / 100) : total(Math.round(n))
type Locate = (id: string, layer?: FarmLayer) => void

export function ZoneAccount({
  id,
  countries,
  zones,
  locate,
}: DeskProps & { zones: Record<string, CoastalZone>; locate: Locate }) {
  const zone = zones[id]
  const country = countries.find((c) => c.id === id)!.name
  const rank = useRanking('finfish')
  const [phrase, filter] = useState('')
  const [open, expand] = useState(false)
  const entries = countries
    .filter((c) => zones[c.id] && c.name.toLowerCase().includes(phrase.toLowerCase().trim()))
    .map((c) => ({ ...c, zone: zones[c.id], production: production.countries[c.id] }))
  const rows = rank.sort(entries, {
    name: (r) => r.name,
    finfish: (r) => r.zone.finfish,
    bivalves: (r) => r.zone.bivalves,
    fishT: (r) => r.production?.finfish,
    bivalveT: (r) => r.production?.bivalves,
  })
  return (
    <div className="res-rule">
      <div className="res-split">
        <div>
          <h3>{country} · Marine farms</h3>
          <p className="sub">
            <a href={sources.country}>2017 · modelled km²</a> and <a href={fleetSource}>{last} · live weight</a>
          </p>
          <table className="res-table aqua-national">
            <thead>
              <tr>
                <th>Farm</th>
                <th>Area</th>
                <th>Of zone</th>
                <th>Output</th>
              </tr>
            </thead>
            <tbody>
              {products.map((k) => {
                const v = zone?.[k]
                const measured = production.countries[id]?.[k]
                return (
                  <tr key={k}>
                    <td>
                      {zone?.pins?.[k] ? (
                        <button type="button" className="res-link" onClick={() => locate(id, k)}>
                          {names[k]} ↑
                        </button>
                      ) : (
                        names[k]
                      )}
                    </td>
                    <td>{v != null ? <a href={sources.country}>{km2(v)} km²</a> : '—'}</td>
                    <td>{zone ? <a href={sources.country}>{fraction({ value: v, sum: zone.zone })}</a> : '—'}</td>
                    <td>
                      {measured != null ? (
                        <a href={'/planet/oceans/?country=' + id + '&fish=' + k + '#fleet'}>{mass(measured)}</a>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="res-foot">
            {zone ? (
              <>
                Study zone{' '}
                <a href={sources.country}>
                  {zone.key} · {zone.label} · {km2(zone.zone)} km²
                </a>
                .
              </>
            ) : (
              'No matching study zone.'
            )}{' '}
            A dash means no observation.
          </p>
        </div>
        <div>
          <h3>Area and production</h3>
          <p className="res-foot">
            Gentry et al. screened coastal conditions. FAO reports what farms produced across all marine sites,
            including places the model excluded. The two areas can overlap. Neither measures spare capacity.
          </p>
          <p className="res-foot">
            The pin starts near a <a href={sources.coordinates}>listed port</a> when possible. It illustrates the coast
            and can cross a maritime boundary. Study areas come directly from the authors’ zone table.
          </p>
          <p className="res-foot">
            Compare{' '}
            <button type="button" className="res-link" onClick={() => locate('PER', 'bivalves')}>
              Peru · bivalves
            </button>{' '}
            and{' '}
            <button type="button" className="res-link" onClick={() => locate('CHL', 'finfish')}>
              Chile · finfish
            </button>{' '}
            · <a href="#supply">Global supply at different prices ↓</a>
          </p>
        </div>
      </div>
      <details onToggle={(event) => expand(event.currentTarget.open)}>
        <summary>Compare {Object.keys(zones).length} coastal economies · area and production</summary>
        <label className="aqua-find">
          Country{' '}
          <input
            type="search"
            value={phrase}
            onChange={(event) => filter(event.currentTarget.value)}
            placeholder="Search countries"
          />
        </label>
        <div className="res-table-wrap scroll" key={rank.key + phrase}>
          <table className="res-table aqua-list">
            <thead>
              <tr>
                <th>{rank.heading('name', 'Country', true)}</th>
                <th>{rank.heading('finfish', 'Finfish km²')}</th>
                <th>{rank.heading('fishT', 'Finfish t')}</th>
                <th>{rank.heading('bivalves', 'Bivalve km²')}</th>
                <th>{rank.heading('bivalveT', 'Bivalve t')}</th>
              </tr>
            </thead>
            <tbody>
              {open &&
                rows.map((r) => (
                  <tr key={r.id} className={id === r.id ? 'aqua-current' : undefined}>
                    <td>
                      <button className="res-link" type="button" onClick={() => locate(r.id)}>
                        {r.name}
                        {coastPoint({ zone: r.zone, layer: 'finfish' }) ? ' ↑' : ''}
                      </button>
                    </td>
                    {products.flatMap((k) => {
                      const t = r.production?.[k]
                      return [
                        <td key={k}>
                          <a href={sources.country}>{km2(r.zone[k])}</a>
                        </td>,
                        <td key={k + 't'}>
                          {t != null ? (
                            <a href={'/planet/oceans/?country=' + r.id + '&fish=' + k + '#fleet'}>
                              {t > 0 && t < 1 ? '<1' : total(Math.round(t))}
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>,
                      ]
                    })}
                  </tr>
                ))}
            </tbody>
          </table>
          {!rows.length && <p>No matching study zone.</p>}
        </div>
        <p className="res-foot">
          Historical study zones, excluding joint and unassigned waters. Arrows mark a nearby sample.{' '}
          <a href={sources.country}>Gentry et al. · km²</a> · <a href={fleetSource}>FAO · tonnes in {last}</a>.
        </p>
      </details>
    </div>
  )
}

type ShowSite = (point: Coordinate) => void
function SiteRegister({ sites, locate }: { sites: SalmonSite[]; locate: ShowSite }) {
  const [phrase, filter] = useState('')
  const [open, expand] = useState(false)
  const rank = useRanking('cap')
  const rows = rank.sort(
    sites.filter((site) =>
      [site.name, site.id, site.municipality, site.county, 'Area ' + site.area, sampleName[site.sample]]
        .join(' ')
        .toLowerCase()
        .includes(phrase.trim().toLowerCase()),
    ),
    {
      name: (r) => r.name,
      area: (r) => r.area,
      county: (r) => r.county,
      municipality: (r) => r.municipality,
      cap: (r) => r.cap,
      model: (r) => sampleName[r.sample],
    },
  )
  return (
    <details onToggle={(event) => expand(event.currentTarget.open)}>
      <summary>{sites.length} registered sites · location, biomass limit and model result</summary>
      <label className="aqua-find">
        Site{' '}
        <input
          type="search"
          value={phrase}
          onChange={(event) => filter(event.currentTarget.value)}
          placeholder="Name, ID, county or result"
        />
      </label>
      <div className="res-table-wrap scroll" key={rank.key + phrase}>
        <table className="res-table aqua-list">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Site', true)}</th>
              <th>{rank.heading('area', 'Area')}</th>
              <th>{rank.heading('county', 'County', true)}</th>
              <th>{rank.heading('municipality', 'Municipality', true)}</th>
              <th>{rank.heading('cap', 'Limit · t')}</th>
              <th>{rank.heading('model', '30″ cell', true)}</th>
            </tr>
          </thead>
          <tbody>
            {open &&
              rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <button type="button" className="res-link" onClick={() => locate(r.point)}>
                      {r.name} ↑
                    </button>{' '}
                    <small>{r.id}</small>
                  </td>
                  <td>
                    <a href={siteUrl}>{r.area}</a>
                  </td>
                  <td>{r.county}</td>
                  <td>{r.municipality}</td>
                  <td>
                    <a href={siteUrl}>{total(r.cap)}</a>
                  </td>
                  <td>
                    <a href={sources.archive}>{sampleName[r.sample]}</a>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {!rows.length && <p>No matching site.</p>}
      </div>
      <p className="res-foot">
        <a href={siteUrl}>Site extract ↓</a> · Commercial salmon grow-out in salt water, one record per site. Site and
        company biomass limits apply separately. Summing site limits would overstate what companies can hold.
      </p>
    </details>
  )
}
export function NorwegianFarms({ sites, locate }: { sites?: SalmonSite[] | null; locate: ShowSite }) {
  const largest = (a: SalmonSite, b: SalmonSite) => b.cap - a.cap
  const kept = sites?.filter((site) => site.sample === 'kept').sort(largest)
  const outside = sites?.filter((site) => site.sample === 'depth')
  const other = sites?.filter((site) => site.sample === 'other').sort(largest)
  const examples = [kept?.[0], other?.[0]]
  const groups = [
    { rows: kept, title: 'Retained' },
    { rows: outside, title: 'Outside depth mask' },
    { rows: other, title: 'Other exclusions' },
  ]
  return (
    <div id="salmon" className="res-rule">
      <div className="res-line">
        <h3>Norway · salmon sites</h3>
        <span>
          <a href="#rights">Permit auctions</a> · <a href="#farm-costs">Production costs</a> · <a href="#feed">Feed</a>
        </span>
      </div>
      <p className="sub">
        <a href={sources.sites}>21 December 2026 register</a> · One coordinate per commercial marine site ·{' '}
        <a href={sources.license}>Kilde: Fiskeridirektoratet</a>
      </p>
      {sites && kept && outside && other ? (
        <>
          <div className="res-split">
            <div>
              <div className="aqua-sites-count">
                <a href={siteUrl}>
                  {kept.length} of {sites.length}
                </a>{' '}
                site coordinates fall in a 30″ cell the 2017 finfish model retained.
              </div>
              <div className="aqua-site-bar" aria-hidden="true">
                {[kept, outside, other].map((group, i) => (
                  <i key={i} style={{ width: (100 * group.length) / sites.length + '%' }} />
                ))}
              </div>
              <div className="aqua-site-keys">
                {groups.map(({ rows, title }) => (
                  <span key={title}>
                    <i />
                    <a href={siteUrl}>{rows?.length}</a> {title}
                  </span>
                ))}
              </div>
              <p className="res-foot">
                A site can span several cells. The study screens many species globally. It cannot decide whether a
                specific salmon farm will work.
              </p>
            </div>
            <div>
              <table className="res-table aqua-national">
                <thead>
                  <tr>
                    <th>Largest site</th>
                    <th>Limit</th>
                    <th>30″ cell</th>
                  </tr>
                </thead>
                <tbody>
                  {examples.map(
                    (site) =>
                      site && (
                        <tr key={site.id}>
                          <td>
                            <button type="button" className="res-link" onClick={() => locate(site.point)}>
                              {site.name} ↑
                            </button>
                          </td>
                          <td>
                            <a href={siteUrl}>{total(site.cap)} t</a>
                          </td>
                          <td>{sampleName[site.sample]}</td>
                        </tr>
                      ),
                  )}
                </tbody>
              </table>
              <p className="res-foot">
                Largest <a href={sources.limits}>permitted standing biomass</a> in each of these two groups. A permit
                alone gives no harvest or operating status. The map shows a larger 5′ block.
              </p>
            </div>
          </div>
          <SiteRegister sites={sites} locate={locate} />
        </>
      ) : (
        <p className="res-foot">{sites === null ? 'Site register unavailable.' : 'Reading the site register…'}</p>
      )}
    </div>
  )
}

const report = (page: number) => costing.report + '#page=' + page
const years = [2023, 2024, 2025]
const inputs = Object.entries(costing.annual)
  .filter(([name]) => name !== 'Total' && name !== 'Before slaughter')
  .map(([name, values]) => ({ name, values }))
const bands = costing.bands.map((r, i) => ({ ...r, index: i }))
export function SalmonCosts() {
  const share = useRanking('band')
  const breakdown = useRanking('2025')
  const ranked = breakdown.sort(inputs, {
    name: (r) => r.name,
    '2023': (r) => r.values[0],
    '2024': (r) => r.values[1],
    '2025': (r) => r.values[2],
  })
  const byCost = share.sort(bands, {
    band: (r) => r.index,
    firms: (r) => r.firms,
    average: (r) => r.average,
    harvest: (r) => r.harvest,
  })
  return (
    <div id="farm-costs" className="res-rule farm-economics">
      <h3>Norway · cost of raising salmon and rainbow trout</h3>
      <p className="sub">
        <a href={report(26)}>NOK per kg of whole fish produced</a> · National grow-out survey ·{' '}
        <a href={sources.license}>Kilde: Fiskeridirektoratet</a>
      </p>
      <div className="res-split">
        <div>
          <ProducerCosts />
          <details>
            <summary>2025 harvest shares by cost band</summary>
            <table className="res-table aqua-national">
              <thead>
                <tr>
                  <th>{share.heading('band', '2025 cost')}</th>
                  <th>{share.heading('firms', 'Firms')}</th>
                  <th>{share.heading('average', 'Avg.')}</th>
                  <th>{share.heading('harvest', 'Harvest share')}</th>
                </tr>
              </thead>
              <tbody>
                {byCost.map((r) => (
                  <tr key={r.label}>
                    <td>
                      <a href={report(22)}>{r.label}</a>
                    </td>
                    <td>
                      <a href={report(22)}>{r.firms}</a>
                    </td>
                    <td>
                      <a href={report(22)}>{r.average.toFixed(2)}</a>
                    </td>
                    <td>
                      <a href={report(22)} className="aqua-share">
                        <span aria-hidden="true">
                          <i style={{ width: r.harvest + '%' }} />
                        </span>
                        {r.harvest.toFixed(1)}%
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="res-foot">
              <a href={report(58)}>
                {costing.firms.length} firms · {costing.firms[0].toFixed(2)}–{costing.firms.at(-1)?.toFixed(2)} NOK/kg
              </a>
              . Each row groups firms by average cost. Shares refer to the weight they harvested in the survey.
            </p>
            <p className="res-foot">
              These costs apply to two species combined. The survey does not identify individual sites. Rounded harvest
              shares sum to 99.9%.
            </p>
          </details>
        </div>
        <div>
          <h4>Costs per kg · national sample</h4>
          <table className="res-table aqua-national">
            <thead>
              <tr>
                <th>{breakdown.heading('name', 'Cost per kg', true)}</th>
                {years.map((year) => (
                  <th key={year}>{breakdown.heading(String(year), String(year))}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ranked.map((r) => (
                <tr key={r.name}>
                  <td>{r.name}</td>
                  {r.values.map((value, i) => (
                    <td key={years[i]}>
                      <a href={report(45)}>{value.toFixed(2)}</a>
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="total">
                <td>Total</td>
                {costing.annual.Total.map((value, i) => (
                  <td key={years[i]}>
                    <a href={report(45)}>{value.toFixed(2)}</a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="res-foot">
            <a href={report(45)}>E.1.6 · annual averages</a> in current kroner. Rounding affects the sums.
          </p>
          <details>
            <summary>Survey coverage · permits, firms and output</summary>
            <p>
              In 2025 the sample covered <a href={report(15)}>1,085 of 1,238 eligible permits</a>. Operators working in
              several counties held 64% of sampled permits. The directorate therefore withheld regional accounts. Sample
              membership can change each year.
            </p>
            <p>
              The <a href={report(28)}>size groups</a> follow common ownership. One owner can report several firms. We
              multiply firm counts by average production per firm. Rounding leaves gaps of at most 41 kg against totals
              calculated from the national average.
            </p>
            <p>
              <a href={report(26)}>Whole fish produced</a> includes sales, frozen stocks and live biomass changes
              adjusted for juvenile fish. <a href="#feed">Feed accounts ↓</a>
            </p>
          </details>
        </div>
      </div>
    </div>
  )
}
