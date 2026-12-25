import { useState } from 'react'
import { Peacemaking } from './Peacemaking.tsx'
import Incidents from './Incidents.tsx'
import { eventHref, noEvent } from '../../model/relations/incidents.ts'
import { dimensions, facets, isPeace, peaceKeys, type PeaceKey } from '../../model/relations/peacemaking.ts'
import { published } from '../../model/atlas-sections.ts'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import {
  deathScale,
  deathValue,
  kinds,
  measures,
  rangeLabel,
  ucdp,
  type DeathKey,
  type Dossier,
  type Total,
  type Totals,
} from '../../model/relations/conflict.ts'
import { asYear, count, decimal, param, stringChoice, update, useFile, years } from './hooks.ts'
import { Loading, RankedMap, YearChart, YearPicker } from './Common.tsx'
import { Actor, ConflictSources, Records } from './Records.tsx'

const calendar = years({ first: 1989, last: 2025 })
const rates = calendar.filter((y) => y >= 2015)
const keys = Object.keys(measures) as DeathKey[]
type Choice = DeathKey | PeaceKey
const explanation: Record<DeathKey, string> = {
  deaths: 'Deaths at the place of the event, including combatants and civilians',
  rate: 'Direct deaths divided by the World Bank population in the same year',
  state: 'Battle deaths in fighting involving at least one government',
  nonstate: 'Battle deaths in fighting between organized non-state groups',
  target: 'Civilians deliberately killed by a state or formally organized group',
  civil: 'Identified civilians across all three kinds of violence',
  unknown: 'Deaths without a civilian or combatant classification',
}
function rateLabel(v: number) {
  return v > 0 && v < 0.01 ? '<0.01' : decimal(v, 2)
}

function Breakdown({ name, row, href, claim }: { name: string; row: Total; href: string; claim: boolean }) {
  const [best, low, high, state, nonstate, one, civil, unknown] = row
  function group(items: [string, number][]) {
    return (
      <dl className="rl-breakdown">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <i>
                <em style={{ width: (best ? (value / best) * 100 : 0) + '%' }} />
              </i>
              <a href={href}>{count(value)}</a>
            </dd>
          </div>
        ))}
      </dl>
    )
  }
  return (
    <section className="rl-breaks">
      <div className="rl-heading">
        <h3>
          {name} · <a href={href}>{count(best)}</a>
        </h3>
        <small>{low === high && low === best ? '' : <a href={href}>{rangeLabel({ best, low, high })}</a>}</small>
      </div>
      {best > 0 ? (
        <>
          {group([
            ['State-based fighting', state],
            ['Non-state fighting', nonstate],
            ['Attacks on civilians', one],
          ])}
          {group([
            ['Identified civilians', civil],
            ['Fighting parties', best - civil - unknown],
            ['Status unknown', unknown],
          ])}
        </>
      ) : (
        <p className="rl-smallsub">No direct deaths recorded{claim ? ' in these districts' : ''}.</p>
      )}
      {(low > best || high < best) && <small>¹ The two source bounds do not bracket UCDP’s best estimate.</small>}
    </section>
  )
}

function ActorsAndRegions({ data, year, id, measure }: { data: Dossier; year: number; id: string; measure: DeathKey }) {
  const incidentRank = useRanking('best')
  const areas = useRanking()
  const detail = data.events[year]
  if (!detail?.actors.length) return null
  const rows = incidentRank.sort(detail.actors, {
    names: (r) => r[4] + r[5],
    type: (r) => r[0],
    best: (r) => r[6],
    civil: (r) => r[9],
  })
  const conflictBounds = rows.some((r) => r[6] < r[7] || r[6] > r[8])
  return (
    <section className="rl-events">
      <div>
        <h3>Recorded parties · {year}</h3>
        <div className="scroll rl-scroller">
          <table className="rl-table">
            <thead>
              <tr>
                <th>{incidentRank.heading('names', 'Parties', true)}</th>
                <th>{incidentRank.heading('type', 'Violence', true)}</th>
                <th className="rl-num">{incidentRank.heading('civil', 'Civilian')}</th>
                <th className="rl-num">{incidentRank.heading('best', 'Total')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([kind, dyad, a, b, first, second, best, low, high, civil]) => (
                <tr key={[kind, dyad, a, b, first, second].join('|')}>
                  <td>
                    <Actor id={a} name={first} actors={data.actors} />{' '}
                    <span className="rl-versus">{kind === 3 ? '→' : 'vs'}</span>{' '}
                    <Actor id={b} name={second} actors={data.actors} />
                  </td>
                  <td>{kinds[kind]}</td>
                  <td className="rl-num">
                    <a href={ucdp.events}>{count(civil)}</a>
                  </td>
                  <td className="rl-num">
                    <a
                      href={eventHref({ id, year, measure, eventPair: dyad })}
                      title={'Dated UCDP records · pair ' + dyad}
                    >
                      {count(best)}
                    </a>
                    {(low !== high || low !== best) && <small>{rangeLabel({ best, low, high })}</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {conflictBounds && <small>¹ Published bounds fall outside the usual order.</small>}
      </div>
      <div>
        <h3>Location · {year}</h3>
        <div className="scroll rl-scroller">
          <table className="rl-table">
            <thead>
              <tr>
                <th>{areas.heading('place', 'First-level area', true)}</th>
                <th className="rl-num">{areas.heading('value', 'Deaths')}</th>
              </tr>
            </thead>
            <tbody>
              {areas.sort(detail.regions, { place: (r) => r[0], value: (r) => r[1] }).map(([region, v]) => (
                <tr key={region}>
                  <td>{region}</td>
                  <td className="rl-num">
                    <a
                      href={eventHref({ id, year, measure, eventArea: region })}
                      title={'Dated UCDP records · ' + region}
                    >
                      {count(v)}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function Timeline({
  totals,
  id,
  name,
  year,
  setYear,
  metric,
}: {
  totals: Totals
  id: string
  name: string
  year: number
  setYear: (y: number) => void
  metric: DeathKey
}) {
  const range = metric === 'rate' ? rates : calendar
  const chart = (key: string, label: string) => {
    const points = range.map((date) => {
      const row = totals[key]?.[date]
      const value = deathValue({ key: metric, row })
      if (metric === 'deaths' && row && row[1] <= row[0] && row[0] <= row[2])
        return { year: date, value, low: row[1], high: row[2] }
      return { year: date, value }
    })
    return (
      <YearChart
        name={label}
        points={points}
        pick={setYear}
        year={year}
        href={key === 'ISR' || key === 'PSE' ? ucdp.events : ucdp.deaths}
        format={metric === 'rate' ? rateLabel : count}
        muted={key === 'WLD'}
      />
    )
  }
  return (
    <div className="rl-pair">
      {chart(id, name)}
      {chart('WLD', 'World')}
    </div>
  )
}

export default function Conflict({ id, choose, countries, divides }: DeskProps) {
  const [metric, changeMetric] = useState<Choice>(() =>
    stringChoice<Choice>({ key: 'measure', allowed: [...keys, ...peaceKeys], initial: 'deaths' }),
  )
  const [year, changeYear] = useState(() =>
    isPeace(metric)
      ? asYear({ min: 1990, max: 2025, initial: 0 })
      : asYear({ min: metric === 'rate' ? 2015 : 1989, max: 2025 }),
  )
  const [date, archiveYear] = useState(() =>
    asYear({
      key: 'records',
      min: 1946,
      max: 2025,
      initial: param('records') === 'all' ? 0 : asYear({ min: 1946, max: 1988, initial: 0 }),
    }),
  )
  const request = useFile<Totals>(isPeace(metric) ? '' : '/atlas/relations/deaths.json')
  const country = useFile<Dossier>('/atlas/relations/conflict/' + id + '.json')
  function setMeasure(next: Choice) {
    const fromPeace = isPeace(metric)
    const toPeace = isPeace(next)
    const period = toPeace ? (fromPeace ? year : 0) : next === 'rate' ? Math.max(2015, year || 2025) : year || 2025
    changeMetric(next)
    changeYear(period)
    if (fromPeace !== toPeace) archiveYear(0)
    else if (date && period !== year) archiveYear(period)
    update({
      measure: next,
      year: period || 'all',
      ...(period !== year || fromPeace !== toPeace ? noEvent : {}),
      ...(fromPeace !== toPeace ? { records: null, unit: null } : date && period !== year ? { records: period } : {}),
    })
  }
  const controls = (
    <select value={metric} aria-label="Conflict measure" onChange={(e) => setMeasure(e.target.value as Choice)}>
      <optgroup label="UCDP · Organized violence">
        {keys.map((key) => (
          <option key={key} value={key}>
            {measures[key]}
          </option>
        ))}
      </optgroup>
      <optgroup label="PA-X · Peace agreements">
        <option value="peace">All peace documents</option>
      </optgroup>
      {dimensions.map(([name, group]) => (
        <optgroup key={name} label={'PA-X · ' + name}>
          {group.map((key) => (
            <option key={key} value={key}>
              {facets[key][0]}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
  if (isPeace(metric))
    return (
      <Peacemaking
        id={id}
        choose={choose}
        countries={countries}
        measure={metric}
        year={year}
        selectYear={(y) => {
          changeYear(y)
          update({ year: y || 'all' })
        }}
        setMeasure={setMeasure}
        controls={controls}
        dossier={country}
      />
    )
  const totals = request.data
  if (!totals) return <Loading what="conflict estimates" request={request} />
  const names = Object.fromEntries(countries.map((p) => [p.id, p.name]))
  const rate = metric === 'rate'
  const format = rate ? rateLabel : count
  const title = measures[metric]
  const marks = countries.map((p) => {
    const row = totals[p.id]?.[year]
    const value = deathValue({ key: metric, row })
    const detail =
      p.id === 'PSE'
        ? 'Gaza Strip and West Bank'
        : p.id === 'ISR'
          ? 'Six named districts in UCDP area 666'
          : row && metric === 'deaths' && row[1] !== row[2]
            ? 'Low ' + count(row[1]) + ' · high ' + count(row[2])
            : row && rate
              ? count(row[0]) + (row[0] === 1 ? ' death' : ' deaths')
              : ''
    return { ...p, value, label: value != null ? format(value) : '—', detail }
  })
  const scale = deathScale({ rate })
  const selected = totals[id]?.[year]
  const selectYear = (next: number) => {
    changeYear(next)
    if (date) archiveYear(next)
    update({ year: next, records: date ? next : null, ...(next !== year ? noEvent : {}) })
  }
  const setDate = (next: number) => {
    archiveYear(next)
    if (next >= 1989) {
      changeYear(next)
      if (next < 2015 && rate) changeMetric('deaths')
    }
    update({
      records: next || 'all',
      year: next >= 1989 ? next : year,
      ...(next >= 1989 && next !== year ? noEvent : {}),
      measure: next >= 1989 && next < 2015 && rate ? 'deaths' : metric,
    })
  }
  const district = id === 'PSE' || id === 'ISR'
  const unassigned = totals.GW666[year][0] - totals.ISR[year][0] - totals.PSE[year][0]
  return (
    <div className="relations">
      <div className="rl-heading">
        <h2>Organized violence</h2>
        <div className="rl-options">
          {controls}
          <YearPicker year={year} years={rate ? rates : calendar} pick={selectYear} />
        </div>
      </div>
      <p className="sub">
        {explanation[metric]} · <a href={ucdp.source}>UCDP 26.1</a> ·{' '}
        <button type="button" className="rl-link" onClick={() => setMeasure('peace')}>
          Peace agreements →
        </button>
        {divides && (
          <>
            {' · '}
            <a href={divides}>{names[id]} · What divides it →</a>
          </>
        )}
      </p>
      <RankedMap
        id={id}
        choose={choose}
        marks={marks}
        title={title + ' · ' + year}
        scale={scale}
        valueTitle={rate ? 'Rate' : 'Deaths'}
        logarithmic
        caption={
          <div className="rl-selected" aria-live="polite">
            <span>
              {names[id]} · {year}&ensp;
            </span>
            {selected && (!rate || selected[8]) ? (
              <>
                <a href={district ? ucdp.events : ucdp.deaths}>
                  <b>{format(deathValue({ row: selected, key: metric })!)}</b>
                </a>
                {rate ? (
                  <>
                    {' '}
                    per 100,000&ensp;
                    <span className="rl-subtle">
                      <a href={district ? ucdp.events : ucdp.deaths}>{count(selected[0])}</a>{' '}
                      {selected[0] === 1 ? 'death' : 'deaths'} /{' '}
                      <a href={ucdp.population + '?locations=' + id}>{count(selected[8]!)}</a> people
                    </span>
                  </>
                ) : (
                  <>
                    {' '}
                    {deathValue({ row: selected, key: metric }) === 1 ? 'death' : 'deaths'}
                    {metric === 'deaths' && selected[1] !== selected[2] && (
                      <span className="rl-subtle">
                        &ensp;·&ensp;{rangeLabel({ best: selected[0], low: selected[1], high: selected[2] })}
                      </span>
                    )}
                  </>
                )}
              </>
            ) : (
              <span className="rl-subtle">
                {rate && selected ? 'No comparable population denominator' : 'Outside this series'}
              </span>
            )}
            {district && (
              <p className="rl-smallsub">
                {id === 'PSE' ? 'Gaza Strip and West Bank' : 'Six named districts including Jerusalem'} ·{' '}
                <a href={ucdp.events}>UCDP area 666</a> · {count(unassigned)} unassigned{' '}
                {unassigned === 1 ? 'death' : 'deaths'} excluded
              </p>
            )}
          </div>
        }
      />
      <div className="rl-heading">
        <h3>
          {title} · {rate ? '2015' : '1989'}–2025
        </h3>
        <small>
          Separate scales{metric === 'deaths' ? ' · Black bars show low to high' : ''} · Hatching marks gaps
        </small>
      </div>
      <Timeline totals={totals} year={year} setYear={selectYear} metric={metric} name={names[id]} id={id} />
      <div className="chapter">
        <h2>Deaths in {year}</h2>
        <a href={ucdp.events}>UCDP event file ↗</a>
      </div>
      <p className="sub">
        The same deaths by kind of violence and by victim status. Civilian counts exclude people of unknown status.
      </p>
      <div className="rl-pair">
        {selected ? (
          <Breakdown name={names[id]} row={selected} href={district ? ucdp.events : ucdp.deaths} claim={district} />
        ) : (
          <p className="rl-smallsub">
            {names[id]} has no comparable entry for {year}.
          </p>
        )}
        <Breakdown name="World" row={totals.WLD[year]} href={ucdp.deaths} claim={false} />
      </div>
      {country.data ? (
        <>
          <ActorsAndRegions id={id} year={year} data={country.data} measure={metric} />
          <Incidents
            id={id}
            name={names[id]}
            year={year}
            eventYears={Object.keys(country.data.events).map(Number)}
            pickYear={(y) => (rate && y < 2015 ? setDate(y) : selectYear(y))}
          />
          <Records data={country.data} id={id} names={names} date={date} setDate={setDate} />
        </>
      ) : (
        <Loading request={country} what="the country archive" />
      )}
      <ConflictSources events />
      <div className="foot">
        <a href={'/societies/migration/?country=' + id + '&asylumYear=' + year + '#refugees'}>Refugees in {year} →</a>
        {year >= 2008 && (
          <a
            href={
              '/societies/migration/?country=' +
              id +
              '&cause=conflict&measure=moves&displacedYear=' +
              year +
              '#displacement'
            }
          >
            Internal displacement →
          </a>
        )}
        {published.includes('relations') && (
          <a href={'/societies/relations/?country=' + id + '&year=' + (date || year)}>
            Alliances and treaties →
          </a>
        )}
        {published.includes('lebanon') &&
          (id === 'LBN' && (date || year) >= 1975 ? (
            <a href={'/societies/lebanon/?country=LBN&year=' + (date || year) + '#history'}>
              Lebanon · {date || year} →
            </a>
          ) : (
            <a href="/societies/lebanon/">Lebanon · 1975 onwards →</a>
          ))}
      </div>
    </div>
  )
}
