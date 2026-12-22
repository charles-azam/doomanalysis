import TableScroll from './TableScroll.tsx'
import { useState } from 'react'
import { geoAzimuthalEqualArea, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json'
import { missingColor } from '../../model/map-scale.ts'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { figure } from '../../model/society/figures.ts'
import {
  contactScale,
  eligibility,
  interviews,
  percentage,
  points,
  surveyFile,
  surveyLabels,
  type Eurobarometer,
  type Survey,
  type Answer,
  type TopicOfContact,
  type Topic,
} from '../../model/society/communities.ts'
import { updateQuery, useQuery } from './useData.ts'

const world = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const land = feature(world, world.objects.countries)
const projection = geoAzimuthalEqualArea()
  .rotate([-13, -53])
  .translate([232, 205])
  .scale(588)
  .clipExtent([
    [0, 0],
    [464, 405],
  ])
const path = geoPath(projection).digits(1)
const shapes = land.features
  .map((f) => ({ name: f.properties?.name, numeric: String(f.id), d: path(f) }))
  .filter((s) => s.d)

type Props = { desk: DeskProps; surveys: Eurobarometer }
type Result = DeskProps['countries'][number] & {
  sample: number
  yes: Answer
  no: Answer
  unknown: Answer
  amount: number
}
const offsets: Record<string, [number, number]> = {
  BEL: [-18, 0],
  NLD: [-14, -9],
  LUX: [7, 12],
  MLT: [17, 5],
  CYP: [2, 15],
  SVN: [-13, 6],
  SVK: [7, -3],
  AUT: [-9, 0],
  HRV: [4, -4],
  PRT: [-4, 0],
}

function ContactMap({
  rows,
  selected,
  change,
  question,
  choose,
  preview,
  hover,
}: {
  rows: Result[]
  selected: string
  change: boolean
  question: TopicOfContact
  choose: (id: string) => void
  preview?: string
  hover: (id?: string) => void
}) {
  const scale = contactScale({ change })
  const lookup = new Map(rows.map((item) => [item.numeric, item]))
  const current = rows.find((item) => item.id === (preview || selected))
  const unit = change ? 'Change since 2019 · pp' : 'Yes · %'
  return (
    <figure className="contact-map">
      <figcaption className="soc-row">
        <h3>{current?.name ?? 'European Union'}</h3>
        {current && (
          <a href={surveyFile(current.yes)}>
            <b>{percentage(current.yes.percent)}</b> yes · {points(current.yes.change)} since 2019
          </a>
        )}
      </figcaption>
      <svg
        viewBox="0 0 464 405"
        role="img"
        aria-label={surveyLabels[question] + ', ' + unit + '. Values also available in the country table.'}
        onPointerLeave={() => hover(undefined)}
        onPointerCancel={() => hover(undefined)}
      >
        {shapes.map((shape) => {
          const item = lookup.get(shape.numeric)
          return (
            <path
              key={shape.name}
              d={shape.d ?? ''}
              className={item ? 'pickable' : ''}
              fill={scale.shade(item?.amount)}
              stroke="white"
              strokeWidth="0.8"
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch') hover(item?.id)
              }}
              onClick={() => {
                if (item) choose(item.id)
              }}
            />
          )
        })}
        {shapes
          .filter((shape) => lookup.get(shape.numeric)?.id === current?.id && !!current)
          .map((shape) => (
            <path
              key={shape.name}
              d={shape.d ?? ''}
              fill="none"
              stroke="#122d27"
              strokeWidth="1.7"
              pointerEvents="none"
            />
          ))}
        {rows.map((item) => {
          const xy = item.point && projection(item.point)
          if (!xy) return null
          const [dx, dy] = offsets[item.id] ?? [0, 0]
          const small = Math.abs(dx) + Math.abs(dy) >= 12
          const text = figure({ value: item.amount, signed: change })
          const active = item.id === current?.id
          const dark = !small && (change ? item.amount > 7 || item.amount < -7 : item.amount > 56)
          return (
            <g
              key={item.id}
              transform={'translate(' + xy.join(',') + ')'}
              className="pickable"
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch') hover(item.id)
              }}
              onClick={() => choose(item.id)}
            >
              {small && (
                <>
                  <line x2={dx} y2={dy} stroke="#466058" strokeWidth="0.75" />
                  <circle r={active ? 4.7 : 3.3} fill={scale.shade(item.amount)} stroke="#253a34" strokeWidth="0.8" />
                </>
              )}
              <circle r={9} fill="transparent" />
              <text
                x={dx}
                y={dy + 3.7}
                fontSize={active ? 13 : 11.5}
                fontWeight="bold"
                textAnchor="middle"
                fill={dark ? 'white' : '#15231e'}
                stroke={dark ? scale.shade(item.amount) : 'white'}
                strokeWidth="2.4"
                paintOrder="stroke"
              >
                {text}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="magnitude-key">
        <div className="scale-caption">
          <span>{unit}</span>
          <span>
            {current && (
              <>
                {current.name} <b>{change ? points(current.amount) : percentage(current.amount)}</b>
              </>
            )}
          </span>
          <span>
            <i style={{ background: missingColor }} />
            Outside survey
          </span>
        </div>
        <div className="scale-strip" style={{ background: scale.gradient }}>
          {scale.ticks.map((tick) => (
            <span key={tick.value} style={{ left: tick.at * 100 + '%' }}>
              {tick.label}
            </span>
          ))}
          {current && <i style={{ left: scale.position(current.amount) * 100 + '%' }} />}
        </div>
      </div>
    </figure>
  )
}

function ContactRows({
  rows,
  selected,
  preview,
  hover,
  choose,
  question,
  surveys,
  change,
}: {
  rows: Result[]
  selected: string
  preview?: string
  hover: (id?: string) => void
  choose: (id: string) => void
  question: TopicOfContact
  surveys: Eurobarometer
  change: boolean
}) {
  const rank = useRanking(change ? 'change' : 'yes')
  const sorted = rank.sort(rows, {
    name: (r) => r.name,
    yes: (r) => r.yes.percent,
    no: (r) => r.no.percent,
    unknown: (r) => r.unknown.percent,
    change: (r) => r.yes.change,
    sample: (r) => r.sample,
  })
  const [yes, no, unknown] = surveys.EU.answers[question]
  const values = (yes: Answer, no: Answer, unknown: Answer, sample: number) => (
    <>
      <td className="census-pct">
        <i aria-hidden="true" style={{ width: yes.percent + '%' }} />
        <a href={surveyFile(yes)}>
          <b>{percentage(yes.percent)}</b>
        </a>
      </td>
      <td>
        <a href={surveyFile(yes)}>{figure({ value: yes.change, signed: true })}</a>
      </td>
      <td>
        <a href={surveyFile(no)}>{percentage(no.percent)}</a>
      </td>
      <td>
        <a href={surveyFile(unknown)}>{percentage(unknown.percent)}</a>
      </td>
      <td>
        <a href={interviews(535)}>{figure({ value: sample })}</a>
      </td>
    </>
  )
  return (
    <div className="contact-totals">
      <TableScroll
        label="contact survey countries"
        className="scroll community-list contact-list"
        resetOn={rank.key}
        onPointerLeave={() => hover(undefined)}
      >
        <table aria-label={surveyLabels[question] + ' · EU member states'}>
          <thead>
            <tr>
              <th>{rank.heading('name', 'Country', true)}</th>
              <th>{rank.heading('yes', 'Yes')}</th>
              <th title="Change in yes since 2019, percentage points">{rank.heading('change', 'Δ pp')}</th>
              <th>{rank.heading('no', 'No')}</th>
              <th title="Don’t know">{rank.heading('unknown', 'DK')}</th>
              <th>{rank.heading('sample', 'Sample')}</th>
            </tr>
            <tr className="eu-result">
              <th scope="row">EU 27</th>
              {values(yes, no, unknown, surveys.EU.samples[535])}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr
                key={r.id}
                className={r.id === (preview || selected) ? 'selected' : ''}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') hover(r.id)
                }}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="census-term"
                    onFocus={() => hover(r.id)}
                    onBlur={() => hover(undefined)}
                    aria-pressed={r.id === selected}
                    onClick={() => choose(r.id)}
                  >
                    {r.name}
                  </button>
                </th>
                {values(r.yes, r.no, r.unknown, r.sample)}
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="soc-caption">
        Δ pp · Change in “yes” from May 2019 to spring 2023. DK · Don’t know. Percentages are weighted and rounded.
      </p>
    </div>
  )
}

function SampleTable({
  country,
  short,
  topic,
  local,
  eu,
}: {
  country: string
  short: string
  topic: Topic
  local: Survey
  eu: Survey
}) {
  const [all, display] = useState(false)
  const rank = useRanking()
  const rows = local.answers[topic].map((answer, i) => ({ answer, comparison: eu.answers[topic][i] }))
  const survey = topic === 'language' ? 540 : 535
  const [title, legend] = {
    language: ['Mother tongue', 'D48a · Sep–Oct 2023'],
    religion: ['Religious identity', 'QSD3 · Apr–May 2023'],
    ethnicity: ['Minority identity', 'QSD1 · Multiple answers · Selected items'],
  }[topic]
  const repeated =
    topic === 'ethnicity' ? [] : rows.filter((item) => item.answer.percent === 0 && item.comparison.percent === 0)
  const sorted = rank.sort(all ? rows : rows.filter((item) => !repeated.includes(item)), {
    value: (r) => r.answer.percent,
    label: (r) => r.answer.label,
    comparison: (r) => r.comparison.percent,
  })
  const second = local.answers.second[0]
  return (
    <div className="sample-table">
      <h3>{title}</h3>
      <p className="soc-caption">
        <a href={surveyFile(rows[0].answer)}>{legend}</a>
      </p>
      <TableScroll label="survey estimates" className="scroll community-list">
        <table aria-label={title + ' in ' + country + ' and EU 27'}>
          <thead>
            <tr>
              <th>{rank.heading('label', 'Answer', true)}</th>
              <th title={country}>{rank.heading('value', short)}</th>
              <th>{rank.heading('comparison', 'EU 27')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ answer, comparison }) => (
              <tr key={answer.label}>
                <th scope="row">{answer.label}</th>
                <td className="census-pct">
                  <i aria-hidden="true" style={{ width: answer.percent + '%' }} />
                  <a href={surveyFile(answer)}>{percentage(answer.percent)}</a>
                </td>
                <td>
                  <a href={surveyFile(comparison)}>{percentage(comparison.percent)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      {repeated.length > 0 && (
        <button type="button" className="census-term sample-zeros" aria-expanded={all} onClick={() => display(!all)}>
          {all ? 'Hide' : 'Show'} {repeated.length} labels rounded to 0% in both columns
        </button>
      )}
      {topic === 'language' && (
        <p className="soc-caption">
          <a href={surveyFile(second)}>Second mother tongue</a> · {short} {second.percent}% · EU{' '}
          {eu.answers.second[0].percent}%
        </p>
      )}
      {topic !== 'ethnicity' && (
        <p className="soc-credit">
          <a href={interviews(survey)}>{figure({ value: local.samples[survey] })} interviews</a> · {country}
        </p>
      )}
    </div>
  )
}

export default function Contacts({ desk, surveys }: Props) {
  const query = useQuery()
  const [preview, hover] = useState<string>()
  const question: TopicOfContact = query.get('contact') === 'origin' ? 'origin' : 'belief'
  const change = query.get('compare') === 'change'
  const choose = (id: string) => {
    hover(undefined)
    if (id === desk.id) return
    desk.choose(id)
    updateQuery({ first: 'contacts' })
  }
  const selected = surveys[desk.id] ? desk.id : ''
  const rows: Result[] = desk.countries.flatMap((c) => {
    const response = surveys[c.id]
    if (!response) return []
    const [yes, no, unknown] = response.answers[question]
    return [{ ...c, sample: response.samples[535], yes, no, unknown, amount: change ? yes.change! : yes.percent }]
  })
  const local = rows.find((r) => r.id === selected)
  const details = { rows, selected, change, question, choose, preview, hover }
  return (
    <section id="contacts" className="community-block">
      <div className="soc-row">
        <h2>Friends & acquaintances</h2>
        <div className="community-options">
          <select
            aria-label="Friends and acquaintances of a different background"
            value={question}
            onChange={(e) => updateQuery({ contact: e.target.value })}
          >
            <option value="belief">{surveyLabels.belief}</option>
            <option value="origin">{surveyLabels.origin}</option>
          </select>
          <select
            aria-label="Contact map measure"
            value={change ? 'change' : 'level'}
            onChange={(e) => updateQuery({ compare: e.target.value })}
          >
            <option value="level">Yes · 2023</option>
            <option value="change">Change · 2019–23</option>
          </select>
        </div>
      </div>
      <p className="sub">
        Share reporting a friend or acquaintance of a{' '}
        {question === 'origin' ? 'different ethnic origin' : 'different religion or belief'} ·{' '}
        <a href={surveyFile(rows[0].yes)}>Eurobarometer 535</a> · EU citizens aged 15+ · Apr–May 2023
      </p>
      <div className="contact-grid">
        <ContactMap {...details} />
        <ContactRows key={String(change) + question} surveys={surveys} {...details} />
      </div>
      {local && (
        <div className="survey-result">
          <h3>{local.name} · Survey responses</h3>
          <p className="soc-caption">
            <a href={eligibility(535)}>Residents aged 15+ with EU citizenship</a> · Other residents excluded · Small
            differences may reflect sampling error. Zeroes are rounded.
          </p>
          <div className="sample-grid">
            {(['religion', 'language', 'ethnicity'] as Topic[]).map((topic) => (
              <SampleTable
                topic={topic}
                key={topic + selected}
                short={selected}
                country={local.name}
                local={surveys[selected]}
                eu={surveys.EU}
              />
            ))}
          </div>
        </div>
      )}
      <p className="soc-credit">
        European Commission ·{' '}
        <a href="https://europa.eu/eurobarometer/surveys/detail/2972">Special Eurobarometer 535</a> © European Union,
        2023 · <a href="https://europa.eu/eurobarometer/surveys/detail/2979">Special Eurobarometer 540</a> © European
        Union, 2024. <a href={eligibility(540)}>Both samples</a> cover EU citizens living in the survey country. Cyprus
        covers the government-controlled area.
      </p>
    </section>
  )
}
