import { Fragment, useEffect, useRef, useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  axes,
  lanes,
  measures,
  median,
  ratio,
  signed,
  type Dot,
  type Host,
  type Measure,
  type SameOriginView,
} from '../../model/society/same-origin.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Waiting } from './Series.tsx'
import './same-origin.css'

const labels: Record<Measure, string> = { crime: 'Crime', men: 'Men in work', women: 'Women in work' }
const lines: Record<Measure, string> = {
  crime: 'Registered crime of each group against that of the people of the host country · 1 is the same, 2 twice as much',
  men: 'Share of men in work, in points above or below the men of the host country',
  women: 'Share of women in work, in points above or below the women of the host country',
}
const markWidth = 20

type Row = { id: string; name: string; size: number; middle: number; dots: Dot[] }

function text({ measure, value }: { measure: Measure; value: number }): string {
  return measure === 'crime' ? ratio({ value }) : signed({ value: Math.round(value) })
}
const hostOf = ({ hosts, id }: { hosts: Host[]; id: string }) => hosts.find((host) => host.id === id)!

function Detail({ view, measure, row }: { view: SameOriginView; measure: Measure; row: Row }) {
  const crime = measure === 'crime'
  const hosts = view.hosts[measure]
  return (
    <div className="so-detail" role="status">
      <h3>{row.name}</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">Host</th>
            <th scope="col">{crime ? 'Ratio' : 'Points'}</th>
            <th scope="col">{crime ? 'In 1,000' : 'In work'}</th>
          </tr>
        </thead>
        <tbody>
          {hosts.map((host) => {
            const dot = row.dots.find(({ host: id }) => id === host.id)
            if (!dot) return null
            const { name, url } = view.sources[dot.source]
            return (
              <tr key={host.id}>
                <th scope="row">
                  <a href={url} title={name}>
                    {host.name}
                  </a>
                  <small>
                    {dot.people && dot.people.toLocaleString('en') + ' '}
                    {host.counted}, {host.years} · {host.of}
                    {dot.asked && `, ${dot.asked.toLocaleString('en')} asked`}
                    {crime && ', against ' + host.against}
                  </small>
                </th>
                <td>
                  <b>{text({ measure, value: dot.value })}</b>
                  {dot.low != null && dot.high != null && (
                    <small title="The range that chance in the count leaves, 95 times in 100">
                      {ratio({ value: dot.low })}–{ratio({ value: dot.high })}
                    </small>
                  )}
                </td>
                <td>{dot.rate == null ? '–' : crime ? Math.round(dot.rate) : Math.round(dot.rate) + '%'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="soc-caption">
        {crime
          ? 'In 1,000: people of the group counted in one year, before age is allowed for.'
          : 'In work: share of the group. The host country’s own share is under the chart.'}
      </p>
    </div>
  )
}

function Marks({
  row,
  hosts,
  measure,
  width,
  lit,
}: {
  row: Row
  hosts: Host[]
  measure: Measure
  width: number
  lit?: string
}) {
  const axis = measure === 'crime' ? axes.ratio : axes.gap
  const at = row.dots.map(({ value }) => axis.position(value))
  const lane = lanes({ at: at.map((share) => share * width), width: markWidth })
  const deep = Math.max(...lane) + 1
  return (
    <span className="so-track" style={{ height: 10 + 15 * deep }}>
      {axis.ticks.map((tick) => (
        <i key={tick} data-mark={tick === axis.mark || undefined} style={{ left: axis.position(tick) * 100 + '%' }} />
      ))}
      <s style={{ left: Math.min(...at) * 100 + '%', right: (1 - Math.max(...at)) * 100 + '%' }} />
      {row.dots.map((dot, index) => {
        const host = hostOf({ hosts, id: dot.host })
        return (
          <b
            key={dot.host}
            data-host={dot.host}
            data-open={!host.aged || undefined}
            data-faint={(lit != null && lit !== dot.host) || undefined}
            title={`${row.name}, ${host.name}: ${text({ measure, value: dot.value })} · ${host.counted}, ${host.years}`}
            style={{ left: at[index] * 100 + '%', top: 5 + 15 * lane[index] }}
          >
            {host.code}
          </b>
        )
      })}
    </span>
  )
}

function Notes({ view, measure }: { view: SameOriginView; measure: Measure }) {
  if (measure !== 'crime') {
    const own = view.hosts[measure].map(({ name, rate }) => `${name} ${Math.round(rate!)}%`).join(', ')
    return (
      <ul className="so-notes soc-caption">
        <li>
          At 0, the {measure} of the host country who are in work: {own}.
        </li>
        <li>
          Denmark, Finland, Norway and Sweden count one way, from registers. The Netherlands asks a sample, and England
          and Wales takes a census, where 0 is everyone born in the United Kingdom.
        </li>
        <li>Nothing is allowed for: age, schooling, years since arrival, or having come as a refugee.</li>
      </ul>
    )
  }
  const { highest, life, origins, hosts } = view
  const host = hostOf({ hosts: hosts.crime, id: highest.host })
  return (
    <ul className="so-notes soc-caption">
      <li>
        <b>A suspect is not a convict.</b> Finland, the Netherlands and Germany count suspects, Norway people charged,
        Switzerland people convicted, the United States men in prison or jail.
      </li>
      <li>
        <b>In one year, most of every group is neither.</b> The highest figure here is {Math.round(highest.rate)} in
        1,000: men from {origins.find(({ id }) => id === highest.origin)!.name}, {host.counted} in {host.name}. Over a
        life it is higher. In Denmark, of the men born in 1987, {life.host} in 100 of Danish origin and {life.group} in
        100 of immigrants from the Middle East, North Africa, Pakistan and Turkey had{' '}
        <a href={life.source.url}>been sentenced under the Penal Code by 37</a>.
      </li>
      <li>
        <b>Hosts count different people.</b> Switzerland, Finland and Germany go by citizenship, the others by
        birthplace. An outlined mark does not allow for age: groups with many young men stand higher there. The American
        figures cover men who came by age 15, and a think tank worked them out from the official survey. Italy is left out: its prisons hold
        people without papers, who are not counted among its residents.
      </li>
    </ul>
  )
}

function Finances({ view }: { view: SameOriginView }) {
  const { local, rows, source } = view.money
  const { position, mark, ticks, label } = axes.money
  const zero = position(mark) * 100
  return (
    <div className="so-money">
      <h3>Danish public finances by origin</h3>
      <p className="sub">
        Taxes paid less benefits and services received in 2019, 1,000 kroner a person · immigrants and their children ·
        origins with more than 5,000 people
      </p>
      <ul>
        {rows.map(({ id, name, value, people }) => {
          const end = position(value) * 100
          return (
            <li key={id} title={`${name}: ${signed({ value })},000 kroner a person · ${people.toLocaleString('en')} people`}>
              <span>{name}</span>
              <span className="so-bar">
                {ticks.map((tick) => (
                  <i key={tick} data-mark={tick === mark || undefined} style={{ left: position(tick) * 100 + '%' }} />
                ))}
                <u style={{ left: Math.min(zero, end) + '%', width: Math.abs(end - zero) + '%' }} />
                <em style={{ left: position(local) * 100 + '%' }} />
              </span>
              <b>{signed({ value })}</b>
            </li>
          )
        })}
      </ul>
      <p className="soc-caption">
        <em className="so-local" aria-hidden="true" /> People of Danish origin, {signed({ value: local })}. The grey lines
        stand at {ticks.map((tick) => label(tick)).join(', ')}. Groups differ in age, and children and pensioners receive
        more than they pay. Defence and other shared spending is divided equally among everyone.{' '}
        <a href={source.url}>{source.name}, table B2</a>
      </p>
    </div>
  )
}

export default function SameOrigin() {
  const result = useData<SameOriginView>('same-origin')
  const query = useQuery()
  const rank = useRanking('middle')
  const [over, look] = useState<string>()
  const [lit, light] = useState<string>()
  const axisRef = useRef<HTMLSpanElement>(null)
  const [width, setWidth] = useState(480)
  const ready = result.data != null
  useEffect(() => {
    if (!axisRef.current) return
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    watch.observe(axisRef.current)
    return () => watch.disconnect()
  }, [ready])
  if (!result.data)
    return (
      <section id="same-origin">
        <Waiting {...result} label="figures by origin" />
      </section>
    )
  const view = result.data
  const measure = measures.find((key) => key === query.get('same')) ?? 'crime'
  const hosts = view.hosts[measure]
  const axis = measure === 'crime' ? axes.ratio : axes.gap
  const rows = rank.sort(
    view.origins.map(({ id, name }, index): Row => {
      const dots = view.dots[measure][id]
      return { id, name, size: view.origins.length - index, middle: median({ values: dots.map(({ value }) => value) }), dots }
    }),
    { name: (row) => row.name, size: (row) => row.size, middle: (row) => row.middle },
  )
  const chosen = view.origins.find(({ id }) => id === query.get('sameOrigin'))?.id
  const shown = rows.find(({ id }) => id === (over ?? chosen ?? view.origins[0].id))!
  return (
    <section id="same-origin" className="same-origin">
      <h2>The same origin, in different countries</h2>
      <p className="sub">{lines[measure]}</p>
      <div className="so-measures" role="group" aria-label="Measure">
        {measures.map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={key === measure}
            onClick={() => updateQuery({ same: key === 'crime' ? null : key })}
          >
            {labels[key]}
          </button>
        ))}
      </div>
      <div className="so-columns">
        <div className="so-chart" onPointerLeave={() => look(undefined)}>
          <ul className="so-key" aria-label="Hosts" onPointerLeave={() => light(undefined)}>
            {hosts.map(({ id, code, name, counted, aged }) => (
              <li key={id} onPointerEnter={() => light(id)}>
                <b data-open={!aged || undefined}>{code}</b> {name}
                {measure === 'crime' && <small>, {counted}</small>}
              </li>
            ))}
          </ul>
          <div className="so-head">
            <span>
              {rank.heading('name', 'Origin', true)} {rank.heading('size', 'Size')}{' '}
              {rank.heading('middle', 'Middle')}
            </span>
            <span className="so-axis" ref={axisRef} aria-hidden="true">
              {axis.ticks.map((tick) => (
                <span key={tick} data-mark={tick === axis.mark || undefined} style={{ left: axis.position(tick) * 100 + '%' }}>
                  {axis.label(tick)}
                </span>
              ))}
            </span>
          </div>
          {rows.map((row) => (
            <Fragment key={row.id}>
              <button
                type="button"
                className="so-row"
                aria-expanded={row.id === chosen}
                aria-label={
                  row.name +
                  ': ' +
                  row.dots
                    .map(({ host, value }) => hostOf({ hosts, id: host }).name + ' ' + text({ measure, value }))
                    .join(', ')
                }
                data-shown={row.id === shown.id || undefined}
                onPointerEnter={(event) => event.pointerType === 'mouse' && look(row.id)}
                onClick={() => updateQuery({ sameOrigin: row.id === chosen ? null : row.id })}
              >
                <span>{row.name}</span>
                <Marks row={row} hosts={hosts} measure={measure} width={width} lit={lit} />
              </button>
              {row.id === chosen && (
                <div className="so-inline">
                  <Detail view={view} measure={measure} row={row} />
                </div>
              )}
            </Fragment>
          ))}
        </div>
        <aside className="so-side">
          <Detail view={view} measure={measure} row={shown} />
        </aside>
      </div>
      <Notes view={view} measure={measure} />
      <p className="soc-caption">
        The {view.origins.length} largest groups in these nine countries that at least three of them count for each
        measure. Size: a group’s share of everyone born abroad in each country, averaged ·{' '}
        <a href="#stocks">United Nations, 2024</a>. Middle: the middle figure of the hosts.
      </p>
      <Finances view={view} />
    </section>
  )
}
