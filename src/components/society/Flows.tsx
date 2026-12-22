import TableScroll from './TableScroll.tsx'
import { useEffect, useRef, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import { useRanking } from '../useRanking.tsx'
import { published } from '../../model/atlas-sections.ts'
import {
  annualSettings,
  columns,
  danishPopulation,
  flowFile,
  flowFlags,
  flowText,
  localSide,
  movementMethod,
  movementScale,
  pairCamera,
  releases,
  splitCoverage,
  swedishPopulation,
  terms,
  valueOf,
  type FlowBook,
  type FlowDirection,
  type FlowPair,
  type FlowSource,
  type FlowUnit,
  type PairColumn,
  type Side,
} from '../../model/society/flows.ts'
import { tradeSelection } from '../../model/society/migration.ts'
import { flowRelationLink } from '../../model/society/links.ts'
import { frSources, frText, type FranceBook } from '../../model/society/france.ts'
import { figure } from '../../model/society/figures.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Series, Waiting } from './Series.tsx'
import './flows.css'

type Settings = ReturnType<typeof annualSettings>
type View = DeskProps & Settings & { name: string; names: Map<string, string> }
const number = (value?: number | null) => figure({ value })
const setYear = (movesYear: number) => updateQuery({ movesYear })
const setPartner = (partner: string) => updateQuery({ partner, scope: null })
const dense = (value?: number | null) => flowText({ value, unit: 'share' })
const reportNames: Record<FlowDirection, string> = { arrivals: 'Arrivals', departures: 'Departures' }

function Cell({
  side,
  source,
  index,
  year,
  unit = 'people',
  short = false,
}: {
  side: Side
  source: FlowSource
  index: number
  year: number
  unit?: FlowUnit
  short?: boolean
}) {
  const entry = side.values?.[index]
  if (!entry) return <span aria-label="No separate observation">—</span>
  const [count, flags] = entry
  const value = valueOf({ side, index, unit })
  const title =
    number(count) +
    (unit === 'share' ? ' ÷ ' + number(side.totals?.[index]?.[0]) : '') +
    (flags ? ' · ' + flowFlags(flags) : '')
  return (
    <a href={flowFile({ source, side, year, flags })} title={title}>
      {flowText({ value, unit, full: !short })}
      {flags && <sup>{flags}</sup>}
    </a>
  )
}

function SettingsBar({ view }: { view: View }) {
  const { name, source, world, direction, by, data, year, register, unit } = view
  return (
    <div className="migration-tools moves-filter">
      {register && (
        <select
          aria-label="Annual migration source"
          value={source}
          onChange={(e) =>
            updateQuery({
              movesSource: e.target.value,
              movesYear: null,
              movesScope: null,
              reportBy: null,
            })
          }
        >
          <option value="register">{view.id === 'SWE' ? 'Statistics Sweden' : 'Statistics Denmark'}</option>
          <option value="eurostat">Eurostat</option>
        </select>
      )}
      <select
        aria-label="Annual migration map"
        value={(world ? 'all-' : '') + direction}
        onChange={(e) => {
          const key = e.target.value
          const global = key.startsWith('all-')
          updateQuery({
            moves: key.replace('all-', ''),
            movesScope: global ? 'totals' : null,
            reportBy: null,
            partner: global ? null : view.partner,
          })
        }}
      >
        <option value="arrivals">Into {name}</option>
        <option value="departures">From {name}</option>
        {source === 'eurostat' && (
          <>
            <option value="all-arrivals">All reporters · arrivals</option>
            <option value="all-departures">All reporters · departures</option>
          </>
        )}
      </select>
      {!world && (
        <>
          <select
            aria-label="Annual migration reporting side"
            value={by}
            onChange={(e) => updateQuery({ reportBy: e.target.value })}
          >
            <option value="local">{name} reports</option>
            <option value="partner">Partners report</option>
          </select>
          <select
            aria-label="Annual migration units"
            value={unit}
            onChange={(e) => updateQuery({ movesUnit: e.target.value })}
          >
            <option value="people">Moves</option>
            <option value="share">% of reporter’s total</option>
          </select>
        </>
      )}
      <select aria-label="Annual migration year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
        {data.years
          .slice()
          .reverse()
          .map((date) => (
            <option key={date}>{date}</option>
          ))}
      </select>
    </div>
  )
}

function LocalSummary({ view }: { view: View }) {
  const { name, data, id, index, year, source } = view
  const record = data.places[id]
  const arrivals = splitCoverage({ report: record?.arrivals, index })
  const departures = splitCoverage({ report: record?.departures, index })
  const parts: [string, string][] = [['total', 'All moves']]
  if (source === 'eurostat' && (record?.arrivals.eu?.[index] || record?.departures.eu?.[index]))
    parts.push(['eu', 'EU27'], ['outside', 'Outside EU27'])
  parts.push(['unknown', 'Unknown'])
  const difference = arrivals.gap || departures.gap
  const present = arrivals.total != null || departures.total != null
  return (
    <>
      <div className="soc-row">
        <h3>
          {name} · {year}
        </h3>
        <small>{releases[source]}</small>
      </div>
      {!present ? (
        <p className="sub">
          No national total for {name} in this release. Partner records cover reporting countries only.
        </p>
      ) : (
        <>
          <table className="arrival-summary">
            <thead>
              <tr>
                <th>Residence</th>
                <th>Arrivals</th>
                <th>Departures</th>
              </tr>
            </thead>
            <tbody>
              {parts.map(([key, label]) => (
                <tr key={key}>
                  <th scope="row">{label}</th>
                  {(['arrivals', 'departures'] as const).map((direction) => (
                    <td key={direction}>
                      <Cell side={localSide({ data, id, direction, partner: key })} {...{ source, index, year }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {difference != null && difference !== 0 && (
            <p className="soc-caption">
              Total less displayed groups · {number(arrivals.gap)} in · {number(departures.gap)} out.
            </p>
          )}
          <p className="soc-caption">
            {source === 'eurostat' ? 'Individual country rows' : 'Named register rows'} · {arrivals.partners} origins ·{' '}
            {departures.partners} destinations.
          </p>
          {(arrivals.count != null || departures.count != null) && (
            <p className="soc-caption">
              {arrivals.count != null && (
                <>
                  Arrivals · {number(arrivals.count)} ({dense(arrivals.share)})
                </>
              )}
              {arrivals.count != null && departures.count != null && ' · '}
              {departures.count != null && (
                <>
                  Departures · {number(departures.count)} ({dense(departures.share)})
                </>
              )}
            </p>
          )}
        </>
      )}
    </>
  )
}

function FrancePair({ view, pair }: { view: View; pair: FlowPair }) {
  const data = useData<FranceBook>('france')
  const query = useQuery()
  const foreign = view.id === 'FRA' ? pair : { id: view.id, name: view.name }
  const record = data.data?.arrivals[foreign.id]
  const url = view.id === 'FRA' ? '' : '?country=FRA&partner=' + foreign.id + tradeSelection({ query })
  if (!data.data) return null
  const birth = record?.birth?.[0]
  const nationality = record?.nationality?.[0]
  return (
    <p className="soc-caption">
      {(birth != null || nationality != null) && (
        <>
          Entries to France in 2024 · {foreign.name}
          {birth != null && (
            <>
              {' '}
              · <a href={frSources.entries}>{frText({ value: birth })}</a> by immigrant birthplace
            </>
          )}
          {nationality != null && (
            <>
              {' '}
              · <a href={frSources.entries}>{frText({ value: nationality })}</a> by nationality
            </>
          )}
          .{' '}
        </>
      )}
      <a href={url + '#france'}>French definitions →</a> <a href={url + '#france-areas'}>Departments →</a>
    </p>
  )
}

function Comparison({ view, pair }: { view: View; pair: FlowPair }) {
  const { name, index, source, year, partner, id, countries, unit } = view
  const query = useQuery()
  const inAtlas = countries.some((c) => c.id === partner)
  const annual = columns.some((k) => pair[k].values?.[index] != null)
  const url = flowRelationLink({ id, query, year, countries })
  return (
    <>
      <div className="soc-row">
        <h3>
          {pair.name} · {year}
        </h3>
        <button type="button" className="migration-back" onClick={() => setPartner('')}>
          All partners
        </button>
      </div>
      <table className="arrival-summary">
        <thead>
          <tr>
            <th>{unit === 'share' ? 'Share' : 'Moves'}</th>
            <th>{name} reports</th>
            <th>{pair.name} reports</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              {pair.name} → {name}
            </th>
            <td>
              <Cell {...{ source, index, year, unit }} side={pair.arrivals} />
            </td>
            <td>
              <Cell {...{ source, index, year, unit }} side={pair.inward} />
            </td>
          </tr>
          <tr>
            <th scope="row">
              {name} → {pair.name}
            </th>
            <td>
              <Cell {...{ source, index, year, unit }} side={pair.departures} />
            </td>
            <td>
              <Cell {...{ source, index, year, unit }} side={pair.outward} />
            </td>
          </tr>
        </tbody>
      </table>
      <p className="soc-caption">
        {annual
          ? unit === 'share'
            ? 'Each side uses its own total arrivals or departures as denominator.'
            : 'Each row compares arrivals and departures for the same direction.'
          : 'No separate report for this pair in ' + year + '.'}
      </p>
      {inAtlas && (id === 'FRA' || partner === 'FRA') && <FrancePair view={view} pair={pair} />}
      {inAtlas && (
        <p className="migration-links">
          <a href="#stocks">Migrant stock ↑</a>
          {published.includes('relations') && <a href={url}>Relations · {year} →</a>}
          <button
            type="button"
            className="migration-back"
            onClick={() => {
              view.choose(partner)
              setPartner(id)
            }}
          >
            Open {pair.name} →
          </button>
        </p>
      )}
    </>
  )
}

function FlowMap({ view, show, preview }: { view: View; show: (id?: string) => void; preview?: string }) {
  const { data, world, partner, id, rows, name, countries, by, direction, year, unit, index, selected, key } = view
  const lookup = new Map(rows.map((r) => [r.id, r]))
  const extras = rows.filter((r) => !countries.some((c) => c.id === r.id))
  const scale = movementScale({ unit, world })
  const marks: Mark[] = countries.map((country) => {
    const side = world ? localSide({ data, id: country.id, direction }) : lookup.get(country.id)?.[key]
    const value = valueOf({ side, index, unit })
    const flags = side?.values?.[index]?.[1]
    const reporter = side && view.names.get(side.reporter)
    const detail =
      value != null && side
        ? [
            reporter,
            reportNames[side.direction],
            number(side.values?.[index]?.[0]),
            unit === 'share' ? '÷ ' + number(side.totals?.[index]?.[0]) : '',
            flowFlags(flags),
          ]
            .filter(Boolean)
            .join(' · ')
        : 'No separate report'
    return {
      ...country,
      value,
      label: !world && country.id === id ? 'Selected country' : flowText({ value, unit }),
      detail,
    }
  })
  const origin = marks.find((m) => m.id === id)
  const endpoint = marks.find((m) => m.id === partner)
  const points = marks.filter((m) => m.value != null && m.value > 0).sort((a, b) => b.value! - a.value!)
  const coverage = marks.filter((m) => m.value != null).length
  const into = direction === 'arrivals'
  const title = world ? reportNames[direction] + ' by reporting country' : (into ? 'Into ' : 'From ') + name
  const pick = (key: string) => {
    show(undefined)
    if (world) view.choose(key)
    else setPartner(key === id || key === partner ? '' : key)
  }
  const sideName = world
    ? 'Total'
    : by === 'local'
      ? name + ' reports'
      : into
        ? 'Departures reported by origins'
        : 'Arrivals reported by destinations'
  const hasAlternative = by === 'local' ? view.counterpart : view.local
  return (
    <div className="duo soc-map">
      <div>
        <AtlasMap
          key={partner ? id + '-' + partner : 'all'}
          initialView={(project) => pairCamera({ project, from: origin?.point, to: endpoint?.point })}
          {...{ marks, scale, preview }}
          chosen={world ? id : partner}
          interactive
          origin={world ? undefined : origin}
          connections={world ? undefined : points.slice(0, 5)}
          direction={world ? undefined : into ? 'imports' : 'exports'}
          onPick={pick}
          title={title + ' · ' + year}
        />
        <p className="soc-caption">
          {title} · {sideName} · {coverage} mapped
          {world ? (
            <>
              {' '}
              ·{' '}
              <button
                type="button"
                className="migration-back"
                onClick={() => updateQuery({ movesScope: null, reportBy: null })}
              >
                View partners →
              </button>
            </>
          ) : !coverage && hasAlternative ? (
            <>
              {' '}
              ·{' '}
              <button
                type="button"
                className="migration-back"
                onClick={() => updateQuery({ reportBy: by === 'local' ? 'partner' : 'local' })}
              >
                Switch reporting side →
              </button>
            </>
          ) : !coverage ? (
            ' · No individual country reports for this direction.'
          ) : partner ? (
            ' · ' + selected?.name
          ) : (
            ' · Select a pair'
          )}
        </p>
      </div>
      <aside>
        {!world && (
          <select
            className="migration-picker"
            aria-label="Annual migration partner"
            value={partner}
            onChange={(e) => setPartner(e.target.value)}
          >
            <option value="">All partners</option>
            {countries
              .filter((c) => c.id !== id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            {extras.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        )}
        {selected ? <Comparison view={view} pair={selected} /> : <LocalSummary view={view} />}
        <p className="soc-caption">
          {view.source === 'register'
            ? 'r · Disclosure protection in Sweden, 2025'
            : 'e · Estimate · p · Provisional · b · Break'}{' '}
          · <a href="#moves-method">Sources</a>
        </p>
      </aside>
    </div>
  )
}

function History({ view, title, sides }: { view: View; title: string; sides: Side[] }) {
  const { year, index, data, source } = view
  const lines = sides
    .filter((side) => side.values?.some((v) => v != null))
    .map((side) => ({
      label: reportNames[side.direction],
      values: data.years.map((_, i) => side.values?.[i]?.[0]),
      href: (date: number) =>
        flowFile({ source, side, year: date, flags: side.values?.[data.years.indexOf(date)]?.[1] }),
    }))
  const present = lines.some((line) => line.values.some((n) => n != null))
  return (
    <div>
      <h3>{title}</h3>
      {present ? (
        <>
          <Series
            years={data.years}
            lines={lines}
            year={year}
            select={setYear}
            title={title}
            unit="moves"
            format={(value, full) => flowText({ value, full })}
            zero
          />
          <p className="soc-caption">
            {sides.map((side, i) => (
              <span key={side.direction}>
                {i ? ' · ' : ''}
                {view.names.get(side.reporter) ?? side.reporter} · <Cell {...{ side, source, index, year }} />
              </span>
            ))}
          </p>
        </>
      ) : (
        <p className="sub">No annual series for this direction.</p>
      )}
    </div>
  )
}

function FlowTable({ view, show }: { view: View; show: (id?: string) => void }) {
  const { world, countries, data, year, index, id, direction, key, unit, source, name } = view
  const [term, search] = useState('')
  const rank = useRanking(world ? direction : key)
  const first: PairColumn = direction === 'arrivals' ? 'arrivals' : 'departures'
  const second: PairColumn = first === 'arrivals' ? 'inward' : 'outward'
  const order: PairColumn[] = world ? ['arrivals', 'departures'] : [first, second]
  const list = world
    ? countries.map((c) => ({
        id: c.id,
        name: c.name,
        arrivals: localSide({ data, id: c.id, direction: 'arrivals' }),
        departures: localSide({ data, id: c.id, direction: 'departures' }),
        inward: undefined,
        outward: undefined,
      }))
    : view.rows
  const subset = list.filter((r) => order.some((k) => r[k]?.values?.[index] != null))
  const wanted = term.trim().toLowerCase()
  const current = subset.filter((r) => (r.name + ' ' + r.id).toLowerCase().includes(wanted))
  const sorted = rank.sort(current, {
    name: (r) => r.name,
    arrivals: (r) => valueOf({ side: r.arrivals, index, unit }),
    departures: (r) => valueOf({ side: r.departures, index, unit }),
    inward: (r) => valueOf({ side: r.inward, index, unit }),
    outward: (r) => valueOf({ side: r.outward, index, unit }),
  })
  return (
    <div className="annual-list">
      <div className="soc-row">
        <h3>{world ? 'Reporting countries' : (direction === 'arrivals' ? 'Into ' : 'From ') + name}</h3>
        <small>
          {year} · {unit === 'share' ? '% of each reporter’s total' : 'moves'}
        </small>
      </div>
      <input
        type="search"
        aria-label="Filter annual migration"
        placeholder={world ? 'Find a reporter' : 'Find a partner'}
        value={term}
        onChange={(e) => search(e.target.value)}
      />
      <TableScroll
        label="annual migration records"
        className="scroll annual-scroll"
        key={term + rank.key}
        onPointerLeave={() => show()}
      >
        <table>
          <thead>
            <tr>
              <th>{rank.heading('name', world ? 'Country' : 'Partner', true)}</th>
              <th>{rank.heading(order[0], world ? 'Arrivals' : name + ' reports')}</th>
              <th>{rank.heading(order[1], world ? 'Departures' : 'Partner reports')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id} className={world && r.id === id ? 'selected' : ''} onPointerEnter={() => show(r.id)}>
                <th scope="row">
                  <button
                    type="button"
                    className="migration-back"
                    onFocus={() => show(r.id)}
                    onBlur={() => show()}
                    onClick={() => {
                      show(undefined)
                      if (world) view.choose(r.id)
                      else setPartner(r.id)
                    }}
                  >
                    {r.name}
                  </button>
                </th>
                {order.map((field) => {
                  const side = r[field]
                  return <td key={field}>{side && <Cell {...{ side, source, index, year, unit }} />}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!sorted.length && <p className="sub">{term ? 'No matches.' : 'No partners reported individually.'}</p>}
      </TableScroll>
    </div>
  )
}

function Notes({ view }: { view: View }) {
  const side = (direction: FlowDirection, id: string, year: number, flags?: string) =>
    flowFile({ source: view.source, side: { reporter: id, direction }, year, flags })
  return (
    <details className="soc-notes" id="moves-method">
      <summary>Annual moves · Definitions & sources</summary>
      {view.source === 'eurostat' ? (
        <>
          <p>
            <a href={movementMethod}>Eurostat definitions</a> · A change of usual residence lasting or expected to last
            at least 12 months. Countries differ in their use of registers, surveys and estimates. Arrival and departure
            records can fall in different years. We show them separately.
          </p>
          <p>
            <a href={side('arrivals', view.id, view.year)}>migr_imm5prv · previous residence</a> ·{' '}
            <a href={side('departures', view.id, view.year)}>migr_emi3nxt · next residence</a>. All ages, both sexes,
            age reached in the year. EU27 uses the 2020 membership throughout. Some countries report groups of partners
            only.
          </p>
          <p>
            t · Additional country totals from <a href={side('arrivals', view.id, view.year, 't')}>migr_imm8</a> and{' '}
            <a href={side('departures', view.id, view.year, 't')}>migr_emi2</a>. A dash covers missing or withheld
            figures. Published zeroes stay zero.
          </p>
          <p>
            © European Union · <a href={terms}>Eurostat reuse terms</a> · Released 28 Nov 2026, accessed 22 Dec 2026.
            EU, EFTA and candidate reporters. We matched reporting sides and calculated shares. Eurostat is not
            responsible for this use.
          </p>
        </>
      ) : (
        <>
          <p>
            <a href={danishPopulation}>Statistics Denmark</a> · Civil registration ·{' '}
            <a href={side('arrivals', 'DNK', 2025)}>VAN1AAR</a> and{' '}
            <a href={side('departures', 'DNK', 2025)}>VAN2AAR</a>. Last residence and destination. The same person can
            register several moves.
          </p>
          <p>
            <a href={swedishPopulation}>Statistics Sweden</a> · Population register ·{' '}
            <a href={side('arrivals', 'SWE', 2024)}>TAB6039 through 2024</a> ·{' '}
            <a href={side('arrivals', 'SWE', 2025)}>TAB6656 in 2025</a>. Sweden adds random differences in 2025 to
            protect confidentiality. Totals and individual rows may differ.
          </p>
          <p>
            National registration rules differ from Eurostat’s 12-month measure. Partner reports in this view cover the
            two registers only. Earlier country names remain in the lists under their reported boundaries.
          </p>
        </>
      )}
      <p>
        Partner shares divide each move count by all moves in the same direction for the reporting country. Each column
        can use a different denominator. Unknown residence is included in totals.
      </p>
    </details>
  )
}

function Content({ desk, book }: { desk: DeskProps; book: FlowBook }) {
  const [preview, show] = useState<string>()
  const query = useQuery()
  const names = new Map(Object.entries(book.names))
  for (const country of desk.countries) names.set(country.id, country.name)
  const id = desk.id,
    name = names.get(id) ?? id
  const view: View = { ...desk, ...annualSettings({ book, id, names, query }), name, names }
  const { selected, data, world, year, key, unit } = view
  const local = localSide({ data, id, direction: 'arrivals' }),
    leaving = localSide({ data, id, direction: 'departures' })
  return (
    <>
      <div className="chapter">
        <h2>Annual migration</h2>
        <SettingsBar view={view} />
      </div>
      <p className="sub">
        {year} · Previous and next country of residence · {releases[view.source]}
      </p>
      <FlowMap {...{ view, show, preview }} />
      <div className="soc-columns migration-history">
        {selected ? (
          <>
            <History view={view} title={selected.name + ' → ' + name} sides={[selected.arrivals, selected.inward]} />
            <History view={view} title={name + ' → ' + selected.name} sides={[selected.outward, selected.departures]} />
          </>
        ) : (
          <>
            {(local.values || leaving.values) && (
              <History view={view} title={name + ' · All moves'} sides={[local, leaving]} />
            )}
            <FlowTable key={id + key + unit + world} view={view} show={show} />
          </>
        )}
      </div>
      <Notes view={view} />
    </>
  )
}

export default function Flows(desk: DeskProps) {
  const ref = useRef<HTMLElement>(null)
  const [ready, load] = useState(
    () =>
      typeof window !== 'undefined' &&
      (!('IntersectionObserver' in window) || ['#flows', '#moves-method'].includes(location.hash)),
  )
  useEffect(() => {
    if (!ref.current || ready) return
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          load(true)
          watch.disconnect()
        }
      },
      { rootMargin: '320px 0px' },
    )
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [ready])
  const records = useData<FlowBook>(ready ? 'flows' : undefined)
  return (
    <section id="flows" ref={ref} className="annual-moves">
      {!ready ? (
        <h2>Annual migration</h2>
      ) : records.data ? (
        <Content desk={desk} book={records.data} />
      ) : (
        <Waiting {...records} label="annual migration reports" />
      )}
    </section>
  )
}
