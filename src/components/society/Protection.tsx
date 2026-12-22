import TableScroll from './TableScroll.tsx'
import { useState } from 'react'
import { AtlasMap, type Mark } from '../AtlasMap.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import { published } from '../../model/atlas-sections.ts'
import { lebanonLink } from '../../model/society/links.ts'
import { useRanking } from '../useRanking.tsx'
import { share } from '../../model/society/figures.ts'
import {
  categories,
  recordLink,
  recordValue,
  sourcePlaces,
  refugeeScopeChange,
  protectionChoice,
  protectionScale,
  protectionMeasure,
  protectionText,
  protectionMethod,
  protectionDoc,
  protectionPeriod,
  relevantNotes,
  reportDate,
  type ProtectionKind,
  type ProtectionIndex,
  type ProtectionProfile,
  type ProtectionSelection,
  type ProtectionSide,
} from '../../model/society/protection.ts'
import { Series, Waiting } from './Series.tsx'
import { useData, useQuery, updateQuery } from './useData.ts'
import './displacement.css'

const kinds = Object.keys(categories) as ProtectionKind[]
type View = DeskProps &
  ProtectionSelection & {
    data: ProtectionIndex
    detail: ProtectionProfile
    bilateral: boolean
    countryShare: boolean
    names: Map<string, string>
  }
const number = (value?: number | null) => protectionText({ value, full: true })
const pct = (value?: number) => protectionText({ value, percent: true, full: false })
const alternate = (side: ProtectionSide): ProtectionSide => (side === 'hosts' ? 'origins' : 'hosts')
const changeYear = (year: number) => updateQuery({ asylumYear: year })
function selectPartner(code: string) {
  updateQuery({ partner: code || null, asylumMap: 'partners' })
}
function locationNames({ id, names, kind, side }: View) {
  const name = names.get(id) ?? id
  const home = kind === 'returns'
  const roles = { hosts: home ? 'Previous hosts' : 'Hosts', origins: home ? 'Return destinations' : 'Origins' }
  const world = { hosts: home ? 'Previous host' : 'Host', origins: home ? 'Returned to' : 'Origin' }
  const local = { hosts: home ? 'From ' + name : 'In ' + name, origins: home ? 'To ' + name : 'From ' + name }
  const contexts = { hosts: roles.origins + ' · ' + local.hosts, origins: roles.hosts + ' · ' + local.origins }
  return { name, roles, world, local, contexts, role: roles[side] }
}
function selectedRecords({ data, detail, id, side, partner, bilateral }: View) {
  return bilateral && partner ? detail[alternate(side)][partner] : data[side][id]
}

function GlobalList({
  rows,
  side,
  selected,
  preview,
  pick,
  worldShare,
  countryShare,
  country,
  title,
}: {
  rows: (Mark & { count?: number; part?: number; local?: number; href: string })[]
  selected: string
  side: ProtectionSide
  preview: (id?: string) => void
  pick: (id: string) => void
  worldShare: boolean
  countryShare: boolean
  country?: string
  title: string
}) {
  const rank = useRanking()
  const sorted = rank.sort(
    rows.filter((r) => r.value != null),
    { name: (r) => r.name, value: (r) => r.count, part: (r) => r.part, local: (r) => r.local },
  )
  return (
    <TableScroll
      label="refugee and asylum records"
      className="scroll displacement-table"
      onPointerLeave={() => preview()}
      resetOn={side + rank.key}
    >
      <table aria-label={title}>
        <thead>
          <tr>
            <th>{rank.heading('name', title, true)}</th>
            <th>{rank.heading('value', 'People')}</th>
            {country && <th>{rank.heading('local', '% ' + country)}</th>}
            <th>{rank.heading('part', '% world')}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={row.id}
              className={row.id === selected ? 'selected' : ''}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') preview(row.id)
              }}
            >
              <th scope="row">
                <button
                  type="button"
                  className="migration-back"
                  onClick={() => pick(row.id)}
                  aria-pressed={row.id === selected}
                  onFocus={() => preview(row.id)}
                  onBlur={() => preview()}
                >
                  {row.name}
                </button>
              </th>
              <td>
                <a href={row.href} className={!worldShare && !countryShare ? 'strong' : ''}>
                  {number(row.count)}
                </a>
              </td>
              {country && (
                <td>
                  <a href={row.href} className={countryShare ? 'strong' : ''}>
                    {pct(row.local)}
                  </a>
                </td>
              )}
              <td>
                <a href={row.href} className={worldShare ? 'strong' : ''}>
                  {pct(row.part)}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!sorted.length && <p className="soc-caption">No positive count in this selection.</p>}
    </TableScroll>
  )
}

function MapView({ view }: { view: View }) {
  const { id, partner, kind, year, data, detail, names, bilateral, side, worldShare, countryShare, countries } = view
  const [preview, hover] = useState<string>()
  const options = locationNames(view)
  const world = recordValue({ records: data.world, year, kind })
  const total = recordValue({ records: data[side][id], year, kind })
  const reporting = bilateral ? detail[alternate(side)] : data[side]
  const role = bilateral ? alternate(side) : side
  const title = bilateral ? options.contexts[side] : options.roles[side]
  const rows = countries.map((country) => {
    const count = recordValue({ records: reporting[country.id], year, kind })
    const part = share({ count, total: world })
    const local = share({ count, total })
    const value = protectionMeasure({ count, total: countryShare ? total : world, percent: worldShare || countryShare })
    const places = sourcePlaces({ id: bilateral ? id : country.id, side, partner: bilateral ? country.id : undefined })
    return {
      ...country,
      count,
      part,
      local,
      value,
      href: recordLink({ ...places, year }),
      label:
        country.id === id && bilateral
          ? 'Selected country'
          : protectionText({ value, percent: worldShare || countryShare }),
      detail:
        count === undefined
          ? 'No separate figure'
          : number(count) +
            ' people · ' +
            (bilateral ? pct(local) + ' of ' + id + ' · ' : '') +
            reportDate({ year, kind }),
    }
  })
  const active = bilateral ? partner : id
  const name = options.name
  const local = rows.find((row) => row.id === id)
  const mapped = rows.filter((r) => r.value != null && (!bilateral || r.id !== id)).sort((a, b) => b.value! - a.value!)
  const offMap = Object.keys(reporting).filter((code) => !names.has(code) || !countries.some((c) => c.id === code))
  const other = offMap
    .map((code) => ({ code, n: recordValue({ records: reporting[code], year, kind }) }))
    .filter((row) => !!row.n)
  const incoming = (side === 'hosts') !== (kind === 'returns')
  const pick = (code: string) => {
    hover(undefined)
    if (bilateral) {
      selectPartner(code === partner || code === id ? '' : code)
    } else if (code !== id) {
      view.choose(code)
    }
  }
  const scope = (value: string) => {
    const [map, next] = value.split('-')
    hover(undefined)
    updateQuery({ asylumMap: map, asylumSide: next })
  }
  return (
    <>
      <div className="soc-row migration-heading">
        <h2>Refugees & asylum</h2>
        <div className="migration-tools asylum-options">
          <select
            aria-label="Protection category"
            value={kind}
            onChange={(event) =>
              updateQuery({
                protection: event.target.value,
                asylumYear: event.target.value === 'returns' && year === 2026 ? 2025 : year,
              })
            }
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {categories[k].label}
              </option>
            ))}
          </select>
          <select
            aria-label="Protection geography"
            value={(bilateral ? 'partners' : 'world') + '-' + side}
            onChange={(event) => scope(event.target.value)}
          >
            <option value="world-hosts">{options.roles.hosts} · World</option>
            <option value="world-origins">{options.roles.origins} · World</option>
            <option value="partners-hosts">{options.contexts.hosts}</option>
            <option value="partners-origins">{options.contexts.origins}</option>
          </select>
          <select
            aria-label="Protection units"
            value={countryShare ? 'country' : worldShare ? 'share' : 'people'}
            onChange={(e) => updateQuery({ asylumUnit: e.target.value })}
          >
            <option value="people">People</option>
            {bilateral && <option value="country">% of {id}</option>}
            <option value="share">% of world</option>
          </select>
          <select
            aria-label="Protection reporting period"
            value={year}
            onChange={(e) => changeYear(Number(e.target.value))}
          >
            {data.world
              .filter(([yr]) => yr >= categories[kind].from)
              .slice()
              .reverse()
              .map(([yr]) => (
                <option key={yr} value={yr}>
                  {reportDate({ kind, year: yr })}
                </option>
              ))}
          </select>
        </div>
      </div>
      <p className="sub">
        <a href={protectionMethod}>{categories[kind].label}</a> · {categories[kind].note}
      </p>
      <div className="migration-totals">
        <span>
          <a href={protectionPeriod}>{reportDate({ year, kind })}</a> · World{' '}
          <a href={recordLink({ year })}>
            <b>{number(world)}</b>
          </a>
        </span>
        {(['hosts', 'origins'] as const).map((s) => {
          const n = recordValue({ year, kind, records: data[s][id] })
          return (
            <span key={s}>
              {options.local[s]}{' '}
              <a href={recordLink({ year, ...sourcePlaces({ id, side: s }) })}>
                <b>{number(n)}</b>
              </a>
            </span>
          )
        })}
      </div>
      <div className="duo soc-map protection-map">
        <div>
          <AtlasMap
            title={title + ' · ' + categories[kind].label + ' · ' + reportDate({ year, kind })}
            marks={rows}
            scale={protectionScale({ worldShare, bilateral, country: countryShare ? id : undefined })}
            chosen={bilateral ? '' : id}
            preview={preview ?? active}
            interactive
            onPick={pick}
            origin={bilateral ? local : undefined}
            connections={
              bilateral ? (partner ? mapped.filter((row) => row.id === partner) : mapped.slice(0, 5)) : undefined
            }
            direction={bilateral ? (incoming ? 'imports' : 'exports') : undefined}
          />
          <p className="soc-caption">
            {bilateral ? (
              <button type="button" className="migration-back" onClick={() => scope('world-' + side)}>
                World {options.role.toLowerCase()} →
              </button>
            ) : (
              <button type="button" className="migration-back" onClick={() => scope('partners-' + side)}>
                {options.roles[alternate(side)]} · {name} →
              </button>
            )}
            {' · '}
            {mapped.length} mapped · Positive reports
            {bilateral &&
              mapped.length > 0 &&
              (!partner
                ? ' · Largest ' + Math.min(5, mapped.length) + ' links'
                : ' · ' + name + ' / ' + (names.get(partner) ?? partner))}
          </p>
          {!!other.length && (
            <p className="soc-caption">
              Outside map ·{' '}
              {other.map(({ code, n }) => (
                <span key={code}>
                  <a
                    href={recordLink({
                      year,
                      ...sourcePlaces({ id: bilateral ? id : code, side, partner: bilateral ? code : undefined }),
                    })}
                  >
                    {names.get(code) ?? code} {number(n)}
                  </a>{' '}
                </span>
              ))}
            </p>
          )}
        </div>
        <div>
          {bilateral && (
            <select
              aria-label="Protection partner"
              className="migration-picker"
              value={partner}
              onChange={(e) => selectPartner(e.target.value)}
            >
              <option value="">All {options.roles[role].toLowerCase()}</option>
              {[...names.entries()]
                .filter(([code]) => code !== id)
                .sort((a, b) => a[1].localeCompare(b[1], 'en'))
                .map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
            </select>
          )}
          <GlobalList
            rows={mapped}
            title={options.world[role]}
            side={role}
            worldShare={worldShare}
            countryShare={countryShare}
            country={bilateral ? id : undefined}
            selected={active}
            preview={hover}
            pick={pick}
          />
        </div>
      </div>
    </>
  )
}

function ProtectionHistory({ view }: { view: View }) {
  const { data, detail, id, partner, kind, year, side, bilateral, worldShare, names } = view
  const selected = bilateral ? partner : ''
  const localShare = !!selected && view.countryShare
  const percent = worldShare || localShare
  const { name } = locationNames(view)
  const other = selected ? names.get(selected) : ''
  const country = selected ? name + ' / ' + other : name
  const records = selectedRecords(view)
  const coordinates = sourcePlaces({ id, side, partner: selected || undefined })
  const review = relevantNotes({ notes: detail.notes, year, kind, ...coordinates })
  const returns = kind === 'returns'
  const active = recordValue({ records, year, kind })
  const end = returns ? 2025 : 2026
  const years = data.world.map(([y]) => y).filter((y) => y >= categories[kind].from && y <= end)
  const selectedYear = Math.min(end, year)
  const transform = (y: number) => (y === 2026 ? 2025.5 : y)
  const calendar = (y: number) => Math.ceil(y)
  const lines = [side, alternate(side)].map((s) => {
    const loc = { ...view, side: s }
    const series = selectedRecords(loc)
    const positions = sourcePlaces({ id, side: s, partner: selected || undefined })
    const change = refugeeScopeChange({
      id,
      side: s,
      partner: selected || undefined,
      kind,
      countryShare: localShare,
      worldShare,
    })
    const inbound = (s === 'hosts') !== returns
    return {
      change,
      breaks: change ? [transform(2026)] : [],
      label: selected ? (inbound ? other + ' → ' + name : name + ' → ' + other) : locationNames(loc).local[s],
      href: (date: number) => recordLink({ year: calendar(date), ...positions }),
      values: years.map((date) =>
        protectionMeasure({
          count: recordValue({ records: series, year: date, kind }),
          total: recordValue({ records: localShare ? data[s][id] : data.world, year: date, kind }),
          percent,
        }),
      ),
    }
  })
  const note = lines.some((line) => line.change)
  const denominator = !lines.some((line) => line.change === 'count')
  return (
    <div className="migration-history">
      <div className="soc-row">
        <h3>
          {country} · {categories[kind].label}
        </h3>
        {selected && (
          <button type="button" className="migration-back" onClick={() => selectPartner('')}>
            All partners
          </button>
        )}
      </div>
      {note && (
        <p className="soc-caption">
          <a href={data.credit.data}>
            <b>Syrians in Lebanon · 2026 coverage change.</b>
          </a>{' '}
          UNHCR added people recorded for protection or assistance after May 2015.
          {denominator
            ? ' This changes the ' + (worldShare ? 'world' : 'country') + ' total used for shares.'
            : ' The increase in the reported count includes people already living in Lebanon.'}
        </p>
      )}
      {selected && (
        <div className="protection-pair">
          {kinds.map((k) => {
            const n = recordValue({ records, kind: k, year })
            return (
              <div key={k}>
                <small>
                  {categories[k].label} · {reportDate({ kind: k, year })}
                </small>
                <b>
                  <a href={recordLink({ ...coordinates, year })}>{number(n)}</a>
                </b>
              </div>
            )
          })}
        </div>
      )}
      {selected && (
        <p className="soc-caption">
          Origin · {names.get(coordinates.origin ?? '')}. Asylum · {names.get(coordinates.host ?? '')}. Returns run in
          the reverse direction.
        </p>
      )}
      {!active && selected && (
        <p className="soc-caption">
          No positive {categories[kind].label.toLowerCase()} count on this side of the pair.
        </p>
      )}
      <Series
        key={country + kind}
        years={years.map(transform)}
        lines={lines}
        year={transform(selectedYear)}
        breaks={kind === 'refugees' ? [2007] : undefined}
        title={country + ' · ' + categories[kind].label}
        unit={
          worldShare
            ? '% of world total'
            : localShare
              ? '% of ' + id + ' total in each direction'
              : returns
                ? 'Returns per year'
                : 'People'
        }
        select={(date) => changeYear(calendar(date))}
        dateLabel={(date) => reportDate({ year: calendar(date), kind })}
        tickLabel={(date) => (date === 2025.5 ? 'Jun 2026' : String(date))}
        format={(value, full) => (value === 0 ? '0' : protectionText({ value, percent, full }))}
        zero
      />
      <p className="soc-caption">
        {returns
          ? 'Complete calendar years through 2025. The separate 2026 return count covers January to June.'
          : 'Year-end counts through 2025, then 30 June 2026.'}{' '}
        Gaps mark periods without a positive report. 0* includes possible rounding of small counts. A dash means no
        separate figure.
      </p>
      {review.length > 0 && (
        <details className="soc-notes">
          <summary>UNHCR notes · {review.length}</summary>
          {review.map((n, i) => (
            <p key={i}>{n.body}</p>
          ))}
        </details>
      )}
      {(id === 'LBN' || selected === 'LBN') && published.includes('lebanon') && (
        <p className="soc-caption">
          {year >= 1975 && year !== 2025 && (
            <>
              <a href={lebanonLink({ year, section: 'residents' })}>Lebanon · Residents · {year} →</a> ·{' '}
            </>
          )}
          <a href={lebanonLink({ year: 2025, section: 'residents' })}>
            Lebanon · UNRWA register & verified residents · 2025 →
          </a>
        </p>
      )}
    </div>
  )
}

export default function Protection(desk: DeskProps) {
  const query = useQuery()
  const index = useData<ProtectionIndex>('protection')
  const local = useData<ProtectionProfile>('protection/' + desk.id)
  if (!index.data || !local.data)
    return (
      <section className="displacement" id="refugees">
        <Waiting {...(!index.data ? index : local)} label="refugee statistics" />
      </section>
    )
  const data = index.data
  const names = new Map(Object.entries(data.names))
  for (const country of desk.countries) names.set(country.id, country.name)
  const settings = protectionChoice({ id: desk.id, query, known: new Set(names.keys()) })
  const bilateral = query.get('asylumMap') === 'partners' || (!!settings.partner && query.get('asylumMap') !== 'world')
  const countryShare = bilateral && query.get('asylumUnit') === 'country'
  const view: View = { ...desk, ...settings, bilateral, countryShare, names, data, detail: local.data }
  const { credit } = data
  return (
    <section className="displacement" id="refugees">
      <MapView view={view} />
      <ProtectionHistory view={view} />
      <p className="soc-credit">
        <a href={protectionMethod}>{credit.source}</a> · 17 Nov 2026 release ·{' '}
        <a href={credit.data}>Population & footnotes ↓</a> · <a href={protectionDoc}>API</a> ·{' '}
        <a href={credit.terms}>Terms</a> · <a href={credit.license}>CC BY 4.0</a>. Selected categories, regrouped by
        country. These counts can overlap the UN migrant stock.
      </p>
    </section>
  )
}
