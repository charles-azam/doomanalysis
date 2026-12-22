import { useEffect, useRef, useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { published } from '../../model/atlas-sections.ts'
import { figure } from '../../model/society/figures.ts'
import type { RegionalSheet } from '../../model/society/regions.ts'
import {
  ballotKeys,
  ballots,
  voteGroups,
  voteMaps,
  voteOptions,
  voteSexes,
  voteSources,
  voteTable,
  voteView,
  voteYears,
  type SeatShare,
  type VoteArea,
  type VoteData,
  type VoteOptions,
  type VoteView,
} from '../../model/society/votes.ts'
import { regionalSources } from '../../data/atlas/society/regional.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Waiting } from './Series.tsx'
import RegionalMap from './RegionalMap.tsx'
import TableScroll from './TableScroll.tsx'
import './regions.css'
import './votes.css'

type Props = { view: VoteView }
const n = (value?: number | null) => figure({ value })
const pct = (value?: number | null) => figure({ value, decimals: 1, suffix: '%' })
const points = (value?: number | null) => figure({ value, decimals: 1, signed: true, suffix: ' pp' })
const pick = (voteArea: string) => updateQuery({ voteArea: voteArea === '00' ? null : voteArea })

function Filters({ options }: { options: VoteOptions }) {
  const { ballot, year, group, sex, groups } = options
  return (
    <div className="community-options election-options">
      <select
        aria-label="Swedish election"
        value={ballot}
        onChange={(e) => {
          const next = e.target.value
          updateQuery({
            voteBody: next,
            ...(next === 'parliament' && voteGroups[group].base === 8 ? { voteGroup: 'abroad' } : {}),
            ...(next === 'region' && new URLSearchParams(location.search).get('voteArea')?.startsWith('09')
              ? { voteArea: null }
              : {}),
          })
        }}
      >
        {ballotKeys.map((k) => (
          <option key={k} value={k}>
            {ballots[k].title}
          </option>
        ))}
      </select>
      <select
        aria-label="Swedish election year"
        value={year}
        onChange={(e) =>
          updateQuery({
            voteYear: e.target.value,
            ...(e.target.value === '2018' && options.measure === 'change' ? { voteMap: null } : {}),
          })
        }
      >
        {voteYears.map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>
      <select
        aria-label="Swedish electorate group"
        value={group}
        onChange={(e) => updateQuery({ voteGroup: e.target.value })}
      >
        {groups.map((key) => (
          <option key={key} value={key}>
            {voteGroups[key].label}
          </option>
        ))}
      </select>
      <select
        aria-label="Swedish electorate sex"
        value={sex}
        onChange={(e) => updateQuery({ voteSex: e.target.value })}
      >
        {Object.entries(voteSexes).map(([k, label]) => (
          <option key={k} value={k}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}

function Composition({ view, row }: Props & { row: VoteArea }) {
  const { selected, sex, turnoutUrl, officeUrl, partyUrl } = view
  const source = row.code === '00' ? partyUrl : officeUrl
  const rows: [string, SeatShare, string][] = [['Eligible', row.eligible, turnoutUrl]]
  if (row.office) rows.push(['Nominated', row.nominated, source], ['Elected', row.elected, source])
  const max = Math.min(100, Math.max(10, Math.ceil(Math.max(...rows.map(([, r]) => r.pct ?? 0)) / 5) * 5))
  return (
    <div className="election-composition">
      <h3>
        {row.name} · {selected.label}
      </h3>
      <p className="soc-caption">
        Share of {sex === 'T' ? 'people' : voteSexes[sex].toLowerCase()} at each stage · {view.year}
      </p>
      {rows.map(([stage, part, url]) => (
        <a key={stage} href={url}>
          <span>{stage}</span>
          <span>
            {n(part.count)} <small>of {n(part.total)}</small>
          </span>
          <b>{pct(part.pct)}</b>
          <i>
            <i style={{ width: ((part.pct ?? 0) * 100) / max + '%' }} />
          </i>
        </a>
      ))}
      <div className="soc-row">
        <small>0%</small>
        <small>{max}%</small>
      </div>
    </div>
  )
}

function Participation({ view }: Props) {
  const rank = useRanking()
  const { country, year, group, sex, body, data, turnoutUrl, ballot } = view
  const values = rank.sort(view.countryGroups, {
    name: (r) => r.label,
    count: (r) => r.eligible.count,
    older: (r) => r.previous,
    recent: (r) => r.recent,
  })
  return (
    <>
      <p className="soc-caption">
        {ballot === 'parliament' ? (
          <>
            Swedish citizens aged 18+ · <a href={voteSources.law}>Current or past registration</a> · Only residents in
            the group study
          </>
        ) : (
          <>
            Residents aged 18+ · <a href={voteSources.law}>Swedish, EU, Icelandic and Norwegian citizens</a> · Others
            after three consecutive years on the register
          </>
        )}
      </p>
      <div className="case-columns election-main">
        <div>
          <Composition view={view} row={country} />
          <p className="soc-caption">
            <a href={turnoutUrl}>{pct(country.turnout)}</a> turnout among eligible voters in this group in {year}.{' '}
            {view.hasOffice ? (
              <>Elected counts precede replacements.</>
            ) : (
              <>SCB separates citizenship for turnout only in these tables.</>
            )}
          </p>
          <details className="soc-notes">
            <summary>
              Full roll · 2026 turnout <a href={voteTable(2707)}>{pct(data.official['2026'][1])}</a>
            </summary>
            <table aria-label="Official election results across all eligible voters">
              <thead>
                <tr>
                  <th>All groups</th>
                  <th>Eligible</th>
                  <th>Turnout</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(data.official).map(([y, [total, rate]]) => (
                  <tr key={y}>
                    <th scope="row">{y}</th>
                    <td>
                      <a href={voteTable(body.roll)}>{n(total)}</a>
                    </td>
                    <td>
                      <a href={voteTable(2707)}>{pct(rate)}</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              {ballot === 'parliament'
                ? 'The full roll includes eligible citizens living abroad. The group study covers residents.'
                : 'The published election results and the register study can differ slightly.'}{' '}
              Group comparisons end in 2022.
            </p>
          </details>
        </div>
        <div>
          <h3>Sweden · Turnout among eligible voters</h3>
          <p className="soc-caption">
            {voteSexes[sex]} ·{' '}
            {ballot === 'parliament' ? 'Age and birthplace overlap' : 'Age, birthplace and citizenship overlap'}
          </p>
          <TableScroll label="Swedish electorate groups" className="scroll community-list">
            <table aria-label="Swedish electorate and turnout by group">
              <thead>
                <tr>
                  <th>{rank.heading('name', 'Group', true)}</th>
                  <th>{rank.heading('count', 'Roll ' + year)}</th>
                  <th>{rank.heading('older', '2018')}</th>
                  <th>{rank.heading('recent', '2022')}</th>
                </tr>
              </thead>
              <tbody>
                {values.map((r) => (
                  <tr key={r.choice} className={r.choice === group ? 'selected' : ''}>
                    <th scope="row">
                      <button
                        type="button"
                        className="census-term"
                        aria-pressed={r.choice === group}
                        onClick={() => updateQuery({ voteGroup: r.choice })}
                      >
                        {r.label}
                      </button>
                    </th>
                    <td>
                      <a href={turnoutUrl}>{n(r.eligible.count)}</a>
                    </td>
                    <td>
                      <a href={turnoutUrl}>{pct(r.previous)}</a>
                    </td>
                    <td>
                      <a href={turnoutUrl}>{pct(r.recent)}</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </div>
      </div>
    </>
  )
}

function PartyTable({ view, history = false }: Props & { history?: boolean }) {
  const { partyUrl, parties, series } = view
  const rank = useRanking(history ? 'label' : 'n')
  const rows: { label: string; name: string; nominated: SeatShare; elected: SeatShare }[] = history
    ? series.map((r) => ({ ...r, label: r.year, name: r.year }))
    : parties.map((r) => ({ ...r, label: r.code }))
  const values = rank.sort(rows, {
    label: (r) => r.label,
    n: (r) => r.nominated.count,
    p: (r) => r.nominated.pct,
    e: (r) => r.elected.count,
    s: (r) => r.elected.pct,
  })
  return (
    <div>
      <h3>{history ? 'Elections since 1991' : 'Party lists · ' + view.year}</h3>
      <TableScroll className="scroll community-list" label={history ? 'candidate history' : 'party nominations'}>
        <table
          aria-label={history ? 'Nominees and elected candidates by year' : 'Nominees and elected candidates by party'}
        >
          <thead>
            <tr>
              <th>{rank.heading('label', history ? 'Year' : 'Party', !history)}</th>
              <th>{rank.heading('n', 'Stood')}</th>
              <th>{rank.heading('p', 'Share')}</th>
              <th>{rank.heading('e', 'Elected')}</th>
              <th>{rank.heading('s', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {values.map((r) => (
              <tr key={r.label} className={r.label === view.year ? 'selected' : ''}>
                <th scope="row" title={r.name}>
                  {history ? r.label : <abbr title={r.name}>{r.label}</abbr>}
                </th>
                {[r.nominated, r.elected].flatMap((share, i) => [
                  <td className="election-number" key={'n' + i}>
                    <a href={partyUrl} title={r.name + ' · ' + n(share.count) + ' of ' + n(share.total)}>
                      {n(share.count)}
                      <small>/{n(share.total)}</small>
                    </a>
                  </td>,
                  <td key={'p' + i}>
                    <a href={partyUrl}>{pct(share.pct)}</a>
                  </td>,
                ])}
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </div>
  )
}

function AreaTable({
  view,
  rows,
  local = false,
  preview,
}: Props & {
  rows: VoteArea[]
  local?: boolean
  preview?: (code?: string) => void
}) {
  const rank = useRanking()
  const { active, county, turnoutUrl, year, scale, measure } = view
  const sorted = rank.sort(rows, {
    name: (r) => r.name,
    count: (r) => r.eligible.count,
    value: (r) => r.value,
    change: (r) => r.change,
    turnout: (r) => r.turnout,
  })
  const delta = measure !== 'change' && measure !== 'share'
  const caption = local ? 'Municipality' : 'County'
  return (
    <TableScroll
      label={local ? 'municipal turnout' : 'county turnout'}
      className="scroll community-list election-areas"
      onPointerLeave={() => preview?.()}
    >
      <table aria-label={caption + ' ranking · ' + view.selected.label}>
        <thead>
          <tr>
            <th>{rank.heading('name', caption, true)}</th>
            <th>{rank.heading('count', 'Eligible')}</th>
            <th>{rank.heading('value', measure === 'share' ? 'Share' : measure === 'change' ? 'Δ pp' : year)}</th>
            <th>{delta ? rank.heading('change', 'Δ pp') : rank.heading('turnout', year)}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => {
            const selected = active !== '00' && r.code === (local ? active : county)
            const mark = measure === 'change' ? points(r.value) : pct(r.value)
            return (
              <tr
                key={r.code}
                className={selected ? 'selected' : ''}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') preview?.(r.code)
                }}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="census-term"
                    onClick={() => pick(r.code)}
                    aria-pressed={selected}
                    onFocus={() => preview?.(r.code)}
                    onBlur={() => preview?.()}
                  >
                    <i aria-hidden="true" style={{ backgroundColor: scale.shade(r.value) }} />
                    {r.name.replace(/ län$/, '')}
                  </button>
                </th>
                <td>
                  <a href={turnoutUrl}>{n(r.eligible.count)}</a>
                </td>
                <td>
                  <a href={turnoutUrl}>{mark}</a>
                </td>
                <td>
                  <a href={turnoutUrl}>{delta ? points(r.change) : pct(r.turnout)}</a>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </TableScroll>
  )
}

function LocalView({ view }: Props) {
  const {
    year,
    sex,
    active,
    selected,
    ballot,
    data,
    counties,
    county,
    scale,
    rows,
    mapFocus,
    measure,
    municipalities,
  } = view
  const [preview, show] = useState<string>()
  const [unfolded, expand] = useState(active.length === 4)
  const [search, find] = useState('')
  const term = search.trim().toLocaleLowerCase('sv')
  const matches = term
    ? municipalities.filter((r) => (r.name + ' ' + r.code).toLocaleLowerCase('sv').includes(term))
    : municipalities
  return (
    <>
      <div className="soc-row election-map-title">
        <h3>
          Counties · {selected.label} · {year}
        </h3>
        <select
          aria-label="Swedish county map measure"
          value={measure}
          onChange={(e) => updateQuery({ voteMap: e.target.value })}
        >
          {Object.entries(voteMaps)
            .filter(([k]) => k !== 'change' || year === '2022')
            .map(([k, title]) => (
              <option value={k} key={k}>
                {title}
              </option>
            ))}
        </select>
      </div>
      <p className="soc-caption">
        {voteSexes[sex]} ·{' '}
        {measure === 'share' ? 'Group share of eligible voters' : 'Turnout among eligible voters in the group'} · Δ in
        percentage points, 2018 to 2022
        {ballot === 'region' && (
          <>
            {' '}
            · <a href={voteTable(2707)}>Gotland has no separate regional election</a>
          </>
        )}
      </p>
      <div className="regional-panels election-panels">
        <RegionalMap
          rows={rows}
          pick={pick}
          selected={mapFocus}
          preview={rows.find((r) => r.area.id === preview)}
          scale={scale}
          settings={{ unit: measure === 'change' ? 'change' : 'share' }}
          labels={[]}
          title={year}
          source={view.turnoutUrl}
        />
        <AreaTable
          view={view}
          key={measure}
          rows={counties.filter((r) => ballot !== 'region' || r.code !== '09')}
          preview={show}
        />
      </div>
      <div className="soc-row election-region-link">
        <span>
          {active !== '00' && (
            <button className="census-term" type="button" onClick={() => pick('00')}>
              All Sweden
            </button>
          )}
          {active !== '00' && ' · '}
          <strong>{view.focus.name}</strong>
          {' · '}
          <a href={view.turnoutUrl}>{pct(view.focus.turnout)}</a> turnout
        </span>
        <a href={'/societies/?country=SWE&area=' + data.nuts[county] + '#regions'}>
          {data.names[county]} · Age profile →
        </a>
      </div>
      {active !== '00' && view.focus.office && (
        <div className="election-assembly">
          <span>{view.selected.label}</span>
          <span>
            Nominated{' '}
            <a href={view.officeUrl}>
              {n(view.focus.nominated.count)} of {n(view.focus.nominated.total)}
            </a>
          </span>
          <span>
            Elected{' '}
            <a href={view.officeUrl}>
              {n(view.focus.elected.count)} of {n(view.focus.elected.total)}
            </a>
          </span>
        </div>
      )}
      <details className="soc-notes" open={unfolded} onToggle={(e) => expand(e.currentTarget.open)}>
        <summary>
          {active === '00' ? 'All counties' : data.names[county]} · {municipalities.length} municipalities
        </summary>
        {unfolded && (
          <div className="case-columns">
            <div>
              <div className="soc-row">
                <input
                  type="search"
                  value={search}
                  placeholder="Find a municipality"
                  aria-label="Filter Swedish municipalities"
                  onChange={(e) => find(e.target.value)}
                />
                {active !== '00' && (
                  <button className="census-term" type="button" onClick={() => pick('00')}>
                    All counties
                  </button>
                )}
              </div>
              {matches.length ? (
                <AreaTable view={view} rows={matches} local key={measure} />
              ) : (
                <p>No matching municipality in this selection.</p>
              )}
            </div>
            <div>
              {active.length === 4 && <Composition row={view.focus} view={view} />}
              <p>
                <a href={view.turnoutUrl}>SCB</a> leaves 2022 group turnout blank for Klippan, Oxelösund and Vaggeryd.
                Published national and county totals stand on their own.
              </p>
            </div>
          </div>
        )}
      </details>
    </>
  )
}

function Residence({ view }: Props) {
  const { active, focus, supplement, decemberUrl, sex, year } = view
  const rank = useRanking()
  const rows = rank.sort(supplement, {
    label: (r) => r.label,
    earlier: (r) => r.earlier,
    later: (r) => r.later,
    national: (r) => r.national,
  })
  return (
    <details className="soc-notes election-residence">
      <summary>Turnout by birth region, reason for migration and years in Sweden · {focus.name}</summary>
      <div className="case-columns">
        <div>
          <h3>
            {focus.name} · {voteSexes[sex]}
          </h3>
          <TableScroll className="scroll community-list" label="Swedish turnout by residence">
            <table aria-label="Voter turnout by residence on 31 December">
              <thead>
                <tr>
                  <th>{rank.heading('label', 'Eligible group', true)}</th>
                  <th>{rank.heading('earlier', '2018')}</th>
                  <th>{rank.heading('later', '2022')}</th>
                  {active !== '00' && <th>{rank.heading('national', 'SE ' + year)}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.i}>
                    <th scope="row">{r.label}</th>
                    <td>
                      <a href={decemberUrl}>{pct(r.earlier)}</a>
                    </td>
                    <td>
                      <a href={decemberUrl}>{pct(r.later)}</a>
                    </td>
                    {active !== '00' && (
                      <td>
                        <a href={voteTable(4255)}>{pct(r.national)}</a>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </div>
        <div>
          <h3>Year-end address</h3>
          <p>
            These percentages use <a href={decemberUrl}>SCB’s integration register</a>. It assigns voters to their 31
            December address and excludes those who died or moved abroad by then. The election register above uses their
            address at the election.
          </p>
          <p>
            Only foreign-born voters appear in the breakdowns by migration grounds and length of residence. Protection
            includes family members. The UK moved from the EU group to the rest of the world in 2021.
          </p>
          <p>
            Age and citizenship also differ across these groups. Differences in turnout cannot establish the effect of
            spending more time in Sweden.
          </p>
        </div>
      </div>
    </details>
  )
}

function Method({ view }: Props) {
  const { body, ballot } = view
  return (
    <>
      <details className="soc-notes">
        <summary>Register coverage, suppressed counts and sources</summary>
        <p>
          Age refers to <a href={voteSources.register + '#page=89'}>31 December</a> in the election year. SCB uses{' '}
          <a href={voteSources.definitions}>registered birthplace</a>. Some birth records lack a country. The full
          eligible count remains the denominator.
        </p>
        <p>
          <a href={voteSources.register + '#page=95'}>In 2022</a>, around 0.6% of voting records were missing. SCB used
          regional votes for some unreadable municipal entries. Changes use published, rounded turnout percentages. A
          dash means SCB withholds a value, lacks a record or has no applicable result.
        </p>
        <p>
          <a href={voteSources.candidates + '#page=4'}>From 2018</a> candidates had to consent. SCB{' '}
          <a href={voteSources.candidates + '#page=5'}>counts each once</a> per assembly, even on multiple lists.
          Elected counts are at the result, before replacements. Ballots are secret. Candidate tables reveal no voter
          preferences.
        </p>
        {ballot === 'region' && (
          <p>
            <a href={voteTable(2144)}>Party</a> and <a href={voteTable(2153)}>council</a> records agree on 1,384
            foreign-born nominees in 2018 and 1,283 in 2014. <a href={voteTable(697)}>SCB’s separate sex breakdown</a>{' '}
            gives 1,400 and 1,285 respectively. The charts use the party series throughout.
          </p>
        )}
        {ballot === 'municipality' && (
          <p>
            After the Haninge recount, the <a href={voteTable(5597)}>party</a> and <a href={voteTable(5598)}>council</a>{' '}
            tables agree on 1,043 foreign-born candidates elected in 2022. The{' '}
            <a href={voteTable(697)}>earlier sex breakdown</a> totals 1,042.
          </p>
        )}
        <p>
          SCB · <a href={voteTable(body.turnout)}>Participation</a> · <a href={voteTable(body.parties)}>Candidates</a>
          {body.assembly && (
            <>
              {' '}
              · <a href={voteTable(body.assembly)}>Local office</a>
            </>
          )}{' '}
          · <a href={voteTable(body.roll)}>Eligible voters</a> · <a href={voteTable(2707)}>Final results</a> ·{' '}
          <a href={voteSources.scb}>Open data</a> · 22 Dec 2026 ·{' '}
          <a href={'/atlas/society/elections/' + ballot + '.json'}>Extract ↓</a>
        </p>
        <p>
          <a href={regionalSources.jrc}>Montgomery et al. · EC Joint Research Centre · GHS-SPAS R2026</a> · © European
          Union 1995–2026 · <a href={regionalSources.license}>CC BY 4.0</a> · Simplified county boundaries
        </p>
      </details>
      <div className="community-links">
        {published.includes('migration') && (
          <a href="/societies/migration/?country=SWE#registers">Birthplace & citizenship →</a>
        )}
        {published.includes('politics') && <a href="/societies/politics/?country=SWE">Party results →</a>}
      </div>
    </>
  )
}

function Content({ options }: { options: VoteOptions }) {
  const query = useQuery()
  const stats = useData<VoteData>('elections/' + options.ballot)
  const shapes = useData<RegionalSheet>('regions/SWE')
  if (!stats.data) return <Waiting {...stats} label="Swedish elections" />
  if (!shapes.data) return <Waiting {...shapes} label="Swedish counties" />
  const view = voteView({ options, query, data: stats.data, shapes: shapes.data })
  return (
    <>
      <Participation view={view} />
      <LocalView view={view} />
      <Residence view={view} />
      {view.hasOffice && (
        <details className="soc-notes election-lists">
          <summary>
            Party lists & historical representation · {view.selected.label} · {voteSexes[view.sex]}
          </summary>
          <p>
            Each share divides the selected group by all{' '}
            {view.sex === 'T' ? 'people' : voteSexes[view.sex].toLowerCase()} in the same column and row. Candidate
            consent became mandatory in 2018.
          </p>
          <div className="case-columns">
            <PartyTable view={view} />
            <PartyTable view={view} history />
          </div>
          <p>
            {Object.entries(view.data.parties)
              .filter(([key]) => key !== 'ÖVRIGA')
              .map(([key, name]) => key + ' · ' + name)
              .join('  ')}
          </p>
        </details>
      )}
      <Method view={view} />
    </>
  )
}

export default function SwedenVotes() {
  const host = useRef<HTMLElement>(null)
  const [visible, ready] = useState(
    () => typeof window !== 'undefined' && (!('IntersectionObserver' in window) || location.hash === '#representation'),
  )
  const options = voteOptions({ query: useQuery() })
  useEffect(() => {
    if (!host.current || visible) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) ready(true)
      },
      { rootMargin: '500px' },
    )
    observer.observe(host.current)
    return () => observer.disconnect()
  }, [visible])
  return (
    <section id="representation" ref={host} className="community-block elections">
      <div className="chapter">
        <h2>Sweden · Voters and representatives</h2>
      </div>
      <Filters options={options} />
      {visible && <Content options={options} />}
    </section>
  )
}
