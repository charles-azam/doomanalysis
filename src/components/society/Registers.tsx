import TableScroll from './TableScroll.tsx'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import {
  birthSeries,
  citizenshipSeries,
  columns,
  comparable,
  denmark,
  nationalLabels,
  nationalSource,
  nationalView,
  registerComparison,
  registerPlaces,
  sweden,
  type RegistryId,
  type Register,
  type Registers as NationalData,
} from '../../model/society/registers.ts'
import { figure, share } from '../../model/society/figures.ts'
import { stockFigure, type Unit } from '../../model/society/migration.ts'
import { yearIn } from '../../model/society/population.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Series, Waiting } from './Series.tsx'

const FranceProfile = lazy(() => import('./FranceProfile.tsx'))
const Nordic = lazy(() => import('./Nordic.tsx'))

const yearFor = (n: number) => updateQuery({ registerYear: n })

function RegistryTable({
  data,
  id,
  year,
  unit,
  parents,
}: {
  data: Register
  id: RegistryId
  year: number
  unit: Unit
  parents: boolean
}) {
  const [search, find] = useState('')
  const index = data.years.indexOf(year)
  const total = data.summary.residents[index]
  const specs = columns({ id, year, parents })
  const rank = useRanking(specs[0].field)
  const codes = Object.keys(data.names).filter(
    (code) =>
      data.names[code].toLowerCase().includes(search.trim().toLowerCase()) &&
      specs.some(({ field }) => data.rows[code][field]?.[index] != null),
  )
  const rows = rank.sort(
    codes,
    Object.fromEntries([
      ['name', (code: string) => data.names[code]],
      ...specs.map(({ field }) => [field, (code: string) => data.rows[code][field]?.[index]]),
    ]),
  )
  return (
    <>
      <div className="soc-row">
        <h3>{nationalLabels[id]} · Country detail</h3>
        <div className="migration-tools">
          <input
            type="search"
            placeholder="Country or category"
            aria-label="Filter national categories"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
          {id === 'SWE' && (
            <select
              aria-label="Swedish origin categories"
              value={parents ? 'parents' : 'people'}
              onChange={(e) => updateQuery({ background: e.target.value })}
            >
              <option value="people">Individuals</option>
              <option value="parents">Parents</option>
            </select>
          )}
        </div>
      </div>
      <p className="soc-caption">
        {id === 'DNK'
          ? 'Immigrants and descendants use Statistics Denmark’s assigned origin.'
          : parents
            ? 'Born in Sweden · “Two” repeats each person under both parents’ different birthplaces. “One” counts people with one foreign-born parent.'
            : '“Both parents” counts people born in Sweden whose parents were both born in the named country.'}{' '}
        Columns overlap. A dash means no separate category.
      </p>
      <TableScroll
        label="national register table"
        className="scroll migration-table registry-table"
        resetOn={rank.key + search}
      >
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Country', true)}</th>
              {specs.map((col) => (
                <th key={col.field}>{rank.heading(col.field, col.label)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((code) => (
              <tr key={code}>
                <th scope="row">{data.names[code]}</th>
                {specs.map(({ field, href }) => {
                  const count = data.rows[code][field]?.[index]
                  const pct = share({ count, total })
                  return (
                    <td key={field}>
                      {count == null ? (
                        '—'
                      ) : (
                        <a
                          href={href}
                          title={
                            figure({ value: count }) +
                            ' ÷ ' +
                            figure({ value: total }) +
                            ' = ' +
                            stockFigure(pct, 'share', true)
                          }
                        >
                          {stockFigure(unit === 'share' ? pct : count, unit, unit === 'people')}
                        </a>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="sub">No matches.</p>}
      </TableScroll>
    </>
  )
}

function National({ id, data }: { id: RegistryId; data: Register }) {
  const params = useQuery()
  const year = yearIn({ requested: params.get('registerYear'), available: data.years })
  const index = data.years.indexOf(year)
  const unit = params.get('registerUnit') === 'share' ? 'share' : 'people'
  const parents = id === 'SWE' && params.get('background') === 'parents'
  const specs = columns({ id, year, parents, aggregate: true })
  const metric = specs.find((col) => col.field === params.get('registerMetric')) ?? specs[id === 'SWE' ? 1 : 3]
  const summary = data.summary
  const total = summary.residents[index]
  const values = summary[metric.field].map((n, i) =>
    unit === 'people' ? n : share({ count: n, total: summary.residents[i] }),
  )
  const rank = useRanking('source')
  const sorted = rank.sort(specs, {
    name: (col) => col.label,
    count: (col) => summary[col.field][index],
    share: (col) => summary[col.field][index],
  })
  const date = id === 'DNK' ? '1 January ' : '31 December '
  return (
    <>
      <div className="soc-row registry-title">
        <h3>{nationalLabels[id]} · National register</h3>
        <div className="migration-tools">
          <select
            aria-label="National register"
            value={id}
            onChange={(e) => updateQuery({ registry: e.target.value, registerYear: null, registerMetric: null })}
          >
            <option value="DNK">Denmark</option>
            <option value="SWE">Sweden</option>
          </select>
          <select aria-label="National register year" value={year} onChange={(e) => yearFor(Number(e.target.value))}>
            {data.years
              .slice()
              .reverse()
              .map((yr) => (
                <option value={yr} key={yr}>
                  {date}
                  {yr}
                </option>
              ))}
          </select>
          <select
            aria-label="National register units"
            value={unit}
            onChange={(e) => updateQuery({ registerUnit: e.target.value })}
          >
            <option value="people">People</option>
            <option value="share">% of residents</option>
          </select>
        </div>
      </div>
      <p className="soc-caption">
        Rows can overlap. “Foreign citizens” includes stateless people and people with unknown citizenship.{' '}
        {id === 'SWE' && '“Foreign-born” includes unknown birthplaces. '}
        <a href="#euro-register">Eurostat lists unknowns separately.</a>
      </p>
      <div className="soc-columns">
        <table className="registry-totals">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Measure', true)}</th>
              <th>{rank.heading('count', 'People')}</th>
              <th>{rank.heading('share', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ field, href, label }) => (
              <tr key={field} className={metric.field === field ? 'selected' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    aria-pressed={metric.field === field}
                    onClick={() => updateQuery({ registerMetric: field })}
                  >
                    {label}
                  </button>
                </th>
                <td>
                  <a href={href}>{figure({ value: summary[field][index] })}</a>
                </td>
                <td>
                  <a href={href}>{stockFigure(share({ count: summary[field][index], total }), 'share')}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Series
          title={metric.label}
          year={year}
          years={data.years}
          select={yearFor}
          unit={unit === 'share' ? '% of residents' : 'people'}
          lines={[
            { label: metric.label, values, href: (date) => nationalSource({ id, year: date, field: metric.field }) },
          ]}
          dateLabel={(y) => date + y}
          format={(v, full) => stockFigure(v, unit, full)}
        />
      </div>
      <p className="soc-caption">
        {id === 'DNK' ? (
          <>
            BEF5 records Greenland and the Faroe Islands separately. <a href={denmark}>Statistics Denmark</a> uses
            parents’ birthplaces and citizenship to assign origin. Without parental information it uses the person’s own
            data.
          </>
        ) : (
          <>
            Swedish dual citizens are excluded from foreign citizens. From 2025,{' '}
            <a href="https://www.scb.se/en/documentation/statististical-methods/protection-methods-for-disclosure-control/">
              Statistics Sweden protects counts
            </a>{' '}
            with small random changes. Totals can differ from sums.
          </>
        )}
      </p>
      <RegistryTable key={id + String(parents)} data={data} year={year} unit={unit} parents={parents} id={id} />
      <p className="soc-credit">
        {id === 'DNK' ? (
          <>
            Statistics Denmark · <a href="https://www.statbank.dk/FOLK1C?lang=en">FOLK1C</a> · FOLK1B · FOLK1D · BEF5 ·{' '}
            <a href="https://www.dst.dk/en/presse/kildeangivelse">CC BY 4.0</a>
          </>
        ) : (
          <>
            Statistics Sweden · <a href={sweden}>TAB6772</a> ·{' '}
            {year === 2025 ? 'TAB6648 · TAB6647' : 'TAB4824 · TAB4012'} ·{' '}
            <a href="https://www.scb.se/vara-tjanster/oppna-data/">CC0</a>
          </>
        )}{' '}
        · Shares calculated by Doom Analysis.
      </p>
    </>
  )
}

function EuropeanComparison({ desk, data }: { desk: DeskProps; data: NationalData }) {
  const params = useQuery()
  const rank = useRanking('foreignShare')
  const { europe } = data
  const year = yearIn({ requested: params.get('euroYear'), available: europe.years })
  const options = desk.countries.flatMap(({ id, name }) => {
    const record = comparable({ record: europe.places[id]?.[year] })
    return record ? [{ ...record, id, name }] : []
  })
  const rows = rank.sort(options, {
    name: (r) => r.name,
    foreign: (r) => r.foreign,
    foreignShare: (r) => r.foreignShare,
    nonCitizen: (r) => r.nonCitizen,
    nonCitizenShare: (r) => r.nonCitizenShare,
    total: (r) => r.total,
  })
  const local = options.find((r) => r.id === desk.id)
  const observation = europe.places[desk.id]?.[year]
  const check = registerComparison({ id: desk.id, year, data })
  return (
    <section id="euro-register" className="euro-register">
      <div className="soc-row">
        <h3>Europe · Same date, two definitions</h3>
        <select
          aria-label="Eurostat comparison year"
          value={year}
          onChange={(e) => updateQuery({ euroYear: e.target.value })}
        >
          {europe.years
            .slice()
            .reverse()
            .map((yr) => (
              <option key={yr} value={yr}>
                1 January {yr}
              </option>
            ))}
        </select>
      </div>
      <p className="soc-caption">
        <a href={birthSeries}>Born abroad</a> · <a href={citizenshipSeries}>Foreign citizens and stateless people</a> ·{' '}
        {rows.length} places with matching resident totals
      </p>
      {local && check ? (
        <p className="soc-caption">
          <b>{local.name}</b> · <a href={check.href}>Register {check.date}</a> and{' '}
          <a href={citizenshipSeries}>Eurostat 1 Jan {year}</a> ·{' '}
          <a href={check.href}>{figure({ value: check.residents })} residents</a> in both
          <br />
          <a href={check.citizenship.href}>{figure({ value: check.citizenship.national })} “foreign citizens”</a> ={' '}
          <a href={citizenshipSeries}>
            {figure({ value: check.citizenship.reported })} foreign or stateless
            {observation?.stateless != null && ' (' + figure({ value: observation.stateless }) + ' stateless)'}
          </a>{' '}
          + <a href={citizenshipSeries}>{figure({ value: check.citizenship.unknown })} unknown citizenship</a>
          {check.birthplace ? (
            <>
              <br />
              <a href={check.birthplace.href}>{figure({ value: check.birthplace.national })} “foreign-born”</a> ={' '}
              <a href={birthSeries}>{figure({ value: check.birthplace.reported })} born abroad</a> +{' '}
              <a href={birthSeries}>{figure({ value: check.birthplace.unknown })} unknown birthplace</a>
            </>
          ) : (
            <>
              {' '}
              · <a href={birthSeries}>{figure({ value: observation?.unknownBirth })} unknown birthplace</a>
            </>
          )}
        </p>
      ) : (
        local && (
          <p className="soc-caption">
            {local.name} · Unknown birthplace {figure({ value: observation?.unknownBirth })} · Unknown citizenship{' '}
            {figure({ value: observation?.unknownCitizen })} · Stateless {figure({ value: observation?.stateless })}
          </p>
        )
      )}
      <TableScroll
        label="European population comparison"
        className="scroll migration-table euro-table"
        resetOn={rank.key + year}
      >
        <table>
          <thead>
            <tr>
              <td colSpan={2} />
              <th colSpan={2}>Born abroad</th>
              <th colSpan={2}>Foreign or stateless</th>
            </tr>
            <tr>
              <th>{rank.heading('name', 'Country', true)}</th>
              <th>{rank.heading('total', 'Residents')}</th>
              <th>{rank.heading('foreign', 'People')}</th>
              <th>{rank.heading('foreignShare', 'Share')}</th>
              <th>{rank.heading('nonCitizen', 'People')}</th>
              <th>{rank.heading('nonCitizenShare', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={row.id === desk.id ? 'selected' : ''}>
                <th scope="row">
                  <button type="button" onClick={() => desk.choose(row.id)}>
                    {row.name}
                  </button>
                  {row.notes && <small>{row.notes}</small>}
                </th>
                <td>
                  <a href={birthSeries}>{figure({ value: row.total })}</a>
                </td>
                <td>
                  <a href={birthSeries}>{figure({ value: row.foreign })}</a>
                </td>
                <td>
                  <a href={birthSeries}>{stockFigure(row.foreignShare, 'share')}</a>
                </td>
                <td>
                  <a href={citizenshipSeries}>{figure({ value: row.nonCitizen })}</a>
                </td>
                <td>
                  <a href={citizenshipSeries}>{stockFigure(row.nonCitizenShare, 'share')}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-credit">
        Eurostat · <a href={birthSeries}>migr_pop3ctb</a> & <a href={citizenshipSeries}>migr_pop1ctz</a> ·{' '}
        {europe.releases[0].slice(0, 10)} · Accessed 21 Dec 2026 · EU, EFTA & Türkiye. Each share divides the reported
        count by all residents, including unknowns. Doom Analysis is responsible for these calculations.{' '}
        <a href="https://ec.europa.eu/eurostat/help/copyright-notice">Eurostat accepts no responsibility for them.</a>
      </p>
    </section>
  )
}

function Comparison({ initial, children }: { initial: boolean; children: ReactNode }) {
  const [unfolded, display] = useState(initial)
  return (
    <details className="soc-notes" open={unfolded} onToggle={(e) => display(e.currentTarget.open)}>
      <summary>Denmark & Sweden · Parents’ birthplace and national definitions</summary>
      {unfolded && children}
    </details>
  )
}
function Content({ desk, anchor }: { desk: DeskProps; anchor: string }) {
  const result = useData<NationalData>('registers')
  const query = useQuery()
  const { active, nordic, expanded } = nationalView({ id: desk.id, query, anchor })
  if (!result.data) return <Waiting {...result} label="registry data" />
  const register = (
    <>
      <div className="registry-definitions">
        <p>
          <b>
            <a href={denmark}>Denmark</a>
          </b>{' '}
          · With neither parent both Danish-born and a Danish citizen, a person born abroad is an immigrant and a person
          born in Denmark a descendant. Separate rules apply for missing parent records.
        </p>
        <p>
          <b>
            <a href="https://statistikdatabasen2.scb.se/en/table/TAB6648">Sweden</a>
          </b>{' '}
          · Foreign background includes people born abroad and Swedish-born children of two foreign-born parents. One
          foreign-born parent is a separate category.
        </p>
      </div>
      <National key={active} id={active} data={result.data[active]} />
      <Suspense fallback={null}>
        <Nordic key={'extra-' + active} id={active} />
      </Suspense>
    </>
  )
  return (
    <>
      {nordic && register}
      {desk.id === 'FRA' && (
        <Suspense fallback={<p className="soc-caption">French national statistics…</p>}>
          <FranceProfile {...desk} />
        </Suspense>
      )}
      <EuropeanComparison desk={desk} data={result.data} />
      {!nordic && (
        <Comparison initial={expanded} key={desk.id}>
          {register}
        </Comparison>
      )}
    </>
  )
}

export default function Registers(desk: DeskProps) {
  const query = useQuery()
  const [opened, open] = useState(false)
  const anchor = typeof window === 'undefined' ? '' : location.hash
  const { display } = nationalView({ id: desk.id, query, anchor })
  return (
    <section id="registers">
      <div className="chapter">
        <h2 id={desk.id === 'FRA' ? 'france' : undefined}>
          {registerPlaces.includes(desk.id) ? 'Birthplace & citizenship' : 'European registers'}
        </h2>
      </div>
      {display || opened ? (
        <Content desk={desk} anchor={anchor} />
      ) : (
        <button className="migration-back" type="button" onClick={() => open(true)}>
          Compare European registers →
        </button>
      )}
    </section>
  )
}
