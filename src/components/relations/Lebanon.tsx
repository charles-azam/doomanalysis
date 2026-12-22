import { useState, type ComponentType } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { LebanonDisplacement } from '../society/LebanonDisplacement.tsx'
import { published } from '../../model/atlas-sections.ts'
import { eu, references as links } from '../../data/atlas/relations/lebanon-history.ts'
import {
  citizens,
  residents,
  cohesion,
  fso,
  languagesByAge,
  lebanonCitizens,
  lebanonEstimate,
  lebanonSources,
} from '../../data/atlas/society/community-studies.ts'
import { censusSeries, populationMethod } from '../../model/society/population.ts'
import { ucdp } from '../../model/relations/conflict.ts'
import {
  ballotForYear,
  linkedActor,
  nearestObservation,
  nextActive,
  periodOf,
  reportedYears,
  totals,
  yearFor,
  years,
  type LebanonBook,
  type Session,
} from '../../model/relations/lebanon.ts'
import { Loading, YearChart, YearPicker } from './Common.tsx'
import { LebanonTimeline } from './LebanonTimeline.tsx'
import Incidents from './Incidents.tsx'
import { noEvent } from '../../model/relations/incidents.ts'
import { BallotMap } from './BallotMap.tsx'
import { count, param, update, useFile } from './hooks.ts'
import './lebanon.css'

type YearProps = { data: LebanonBook; year: number; chooseYear: (value: number) => void }
function Residents({ data, year, chooseYear, session }: YearProps & { session: Session }) {
  const at = data.population[year] ? year : 2023
  const elected = totals({ districts: data.districts, session })
  const syrians = years.filter((y) => y <= 2025).map((y) => ({ year: y, value: data.refugees[y] }))
  const refugeeYear = Math.min(year, 2025)
  const displaced = Object.entries(data.internal)
  return (
    <section>
      <div id="residents" className="chapter">
        <h2>Residents, registers and displacement</h2>
        <YearPicker year={year} years={years} pick={chooseYear} label="Population observation" />
      </div>
      <p className="sub">
        Each count covers a different population. A refugee can also be a citizen or a registered voter.
      </p>
      <div className="rl-pair">
        <div>
          <h3>Population and electorate</h3>
          <dl className="lb-population">
            <div>
              <dt>
                Residents · 1 July {at}
                <small>UN population estimate · all ages</small>
              </dt>
              <dd>
                <a href={censusSeries}>{count(data.population[at])}</a>
              </dd>
            </div>
            <div>
              <dt>
                Registered voters · {session}
                <small>Includes Lebanese voters abroad</small>
              </dt>
              <dd>
                <a href={eu(session, session === 2018 ? 79 : 70).href}>{count(elected.registered)}</a>
              </dd>
            </div>
            <div>
              <dt>
                Ballots cast · {session}
                <small>Includes blank and invalid ballots</small>
              </dt>
              <dd>
                <a href={eu(session, session === 2018 ? 79 : 75).href}>{count(elected.ballots)}</a>
              </dd>
            </div>
          </dl>
          <p className="rl-smallsub">
            <a href={populationMethod}>Historical estimates</a> end in 2023.{' '}
            <a href={eu(2022, 19).href}>Registration</a> generally follows family origin, even after a move.
            {published.includes('population') && (
              <>
                {' '}
                <a
                  href={
                    '/societies/?country=LBN&year=' +
                    at +
                    (year !== at ? '&referenceYear=' + year : '') +
                    '#age-profile'
                  }
                >
                  Age pyramid →
                </a>
              </>
            )}
          </p>
          <h3>Religious affiliation</h3>
          <div className="lb-surveys">
            <div>
              <strong>Residents · 2020</strong>
              <span>
                <a href={lebanonEstimate}>
                  {residents[0][1]}% Muslim · {residents[1][1]}% Christian
                </a>
              </span>
              <small>
                <a href={lebanonSources}>Pew</a> combined 2018–19 surveys with migrant studies.
              </small>
            </div>
            <div>
              <strong>Citizens · 2023 report</strong>
              <span>
                <a href={lebanonCitizens}>
                  {citizens[0][1]}% Muslim · {citizens[1][1]}% Christian
                </a>
              </span>
              <small>
                <a href={lebanonCitizens}>Statistics Lebanon</a> includes Druze in the Muslim figure. Field dates
                unavailable.
              </small>
            </div>
          </div>
          <p className="rl-smallsub">
            The groups and methods differ. Neither estimate measures change since the{' '}
            <a href={lebanonCitizens}>1932 census</a>.
            {published.includes('communities') && (
              <>
                {' '}
                <a href="/societies/communities/?country=LBN#lebanon">All estimates →</a>
              </>
            )}
          </p>
        </div>
        <div>
          <h3>Refugees and displaced people</h3>
          <YearChart
            name="Syrian refugees · 31 Dec"
            year={refugeeYear}
            points={syrians}
            href={links.syrian}
            pick={chooseYear}
            format={count}
          />
          <p className="rl-smallsub">
            <a
              href={
                '/societies/migration/?country=LBN&partner=SYR&asylumYear=' +
                refugeeYear +
                '&asylumUnit=people#refugees'
              }
            >
              Syria and Lebanon · {refugeeYear} →
            </a>
            {' · '}
            <a href={links.registrations}>New registrations stopped in May 2015.</a>{' '}
            <a href="/societies/migration/?country=LBN&partner=SYR&asylumYear=2026&asylumUnit=country#refugees">
              Wider coverage in June 2026 →
            </a>
          </p>
          <dl className="lb-population">
            <div>
              <dt>
                Palestinians verified in Lebanon<small>UNRWA · 30 June 2025</small>
              </dt>
              <dd>
                <a href={links.palestinian}>231,515</a>
              </dd>
            </div>
          </dl>
          <p className="rl-smallsub">
            <a href={links.palestinian}>UNRWA’s identity check</a> confirmed 204,420 refugees registered locally, 23,451
            registered elsewhere and 3,644 other Palestinians. Of the total,{' '}
            <a href={links.palestinian}>27,932 held Lebanese citizenship</a>.
          </p>
          <h3>Displaced within Lebanon</h3>
          <LebanonDisplacement />
          <div className="lb-idps">
            {displaced.map(([y, v]) => (
              <div key={y}>
                <button
                  type="button"
                  className="rl-link"
                  aria-pressed={Number(y) === year}
                  onClick={() => chooseYear(Number(y))}
                >
                  {y}
                </button>
                <a href={links.displacement}>{count(v)}</a>
              </div>
            ))}
          </div>
          <p className="rl-smallsub">
            <a href={links.definitions}>UNHCR</a> · People at year end. Four positive entries in 1975–2025. Other years
            are left blank.{' '}
            <a
              href={
                '/societies/migration/?country=LBN&cause=conflict&measure=moves&displacedYear=' +
                (year >= 2008 ? Math.min(year, 2025) : 2025) +
                '#displacement'
              }
            >
              IDMC · Moves during the year →
            </a>
          </p>
        </div>
      </div>
      <details className="rl-disclosure">
        <summary>Coverage and sources</summary>
        <p>
          <a href={censusSeries}>UN DESA · World Population Prospects 2024</a>. Historical mid-year estimates only. The
          war begins before the first annual UCDP death estimate for Lebanon.
        </p>
        <p>
          <a href="https://doi.org/10.58094/hffy-jz73">Hackett et al., The Future of World Religions Data Explorer</a> ·
          © 2026 Pew Research Center, Washington, D.C., 18 Nov 2026. Baseline only.{' '}
          <a href={lebanonCitizens}>US Department of State · Lebanon § I</a> reports the citizen estimates.
        </p>
        <p>
          <a href={links.definitions}>{data.displacementSource.source}</a> · Adapted under{' '}
          <a href={data.displacementSource.license}>CC BY 4.0</a> ·{' '}
          <a href={data.displacementSource.terms}>Terms of use</a>. We show year-end Syrian refugees from 1975 and
          positive internal displacement records. For{' '}
          <a href={data.displacementSource.internal}>
            {data.internalZeroFields[0]} and {data.internalZeroFields[1]}–{data.internalZeroFields.at(-1)}
          </a>
          , the internal displacement field reads zero on records for other populations. Those entries cannot establish
          that nobody was displaced. Remaining years have no row.{' '}
          <a href={links.palestinian.replace('#page=7', '#page=4')}>UNRWA’s mobile verification</a> ran from mid-2023 to
          mid-2025. It counted verified individuals and may miss unverified residents.
        </p>
      </details>
    </section>
  )
}

function Switzerland({ data, year, chooseYear }: YearProps) {
  const dates = years.filter((y) => y >= 1989 && y <= 2025)
  return (
    <section>
      <div className="chapter" id="switzerland">
        <h2>Power sharing in Switzerland and Lebanon</h2>
        {published.includes('politics') && (
          <a href="/societies/politics/?country=LBN&measure=polarization&peer=CHE&year=2025">Compare polarization →</a>
        )}
      </div>
      <p className="sub">
        Different institutions and histories. The comparison cannot isolate the effect of a language or religion on
        violence.
      </p>
      <div className="rl-pair">
        <div>
          <h3>Switzerland · Federal Council</h3>
          <p>
            Four parties agreed in <a href={links.swissExecutive}>1959</a> to divide seven cabinet seats{' '}
            <a href={links.swissExecutive}>2, 2, 2 and 1</a>. The <a href={links.swissLanguage}>1999 constitution</a>{' '}
            calls for geographical and language regions to be represented.{' '}
            {published.includes('politics') && (
              <a href="/societies/politics/?country=CHE#swiss">Cantonal votes and cabinet seats →</a>
            )}
          </p>
          <p className="rl-smallsub">
            <a href={fso + '9'}>{languagesByAge[0][3]}%</a> of residents aged 15+ in private households used at least
            three languages weekly. <a href={fso + '15'}>{cohesion[0][1]}%</a> agreed that knowing several national
            languages matters for cohesion. Swiss FSO · 2024.{' '}
            {published.includes('communities') && (
              <>
                {' '}
                <a href="/societies/communities/?country=CHE&topic=language#switzerland">Regions →</a>
              </>
            )}
          </p>
        </div>
        <div>
          <h3>Lebanon · Chamber of Deputies</h3>
          <p>
            <a href={links.law + '#page=7'}>Article 24</a> divides seats equally between Christian and Muslim
            representatives. Within each half, the distribution follows denominations and regions.
          </p>
          <p className="rl-smallsub">
            The <a href={links.law + '#page=23'}>cabinet</a> follows a separate rule of fair representation. Parties
            negotiated their own distribution of ministries in{' '}
            <a href="https://digitallibrary.un.org/record/636377/files/S_2008_578-EN.pdf#page=3">Doha in 2008</a>.{' '}
            {published.includes('communities') && (
              <>
                {' '}
                <a href={'/societies/communities/?country=LBN&accessYear=' + Math.min(year, 2021) + '#access'}>
                  Executive access · {Math.min(year, 2021)} →
                </a>
              </>
            )}
          </p>
        </div>
      </div>
      <div className="rl-heading">
        <h3>Years with recorded direct deaths, 1989–2025</h3>
        <small>
          <a href={ucdp.deathBook}>UCDP · best estimate above zero</a>
        </small>
      </div>
      <div className="lb-peace">
        {(['CHE', 'LBN'] as const).map((id) => {
          const deaths = data.deaths[id]
          const stats = reportedYears({ deaths })
          const name = id === 'CHE' ? 'Switzerland' : 'Lebanon'
          return (
            <div key={id}>
              <span>{name}</span>
              <div aria-label={'Recorded deaths in ' + name} role="img">
                {dates.map((y) => (
                  <i key={y} title={y + ' · ' + count(deaths[y][0])} className={deaths[y][0] ? 'lb-deaths' : ''} />
                ))}
              </div>
              <a href={ucdp.deaths}>
                {stats.positive} / {stats.observed}
              </a>
            </div>
          )
        })}
      </div>
      <p className="rl-smallsub">
        Each mark is one year. UCDP counts direct deaths in organized violence where they occurred, including
        cross-border fighting. A zero can reflect the reporting threshold.
      </p>
      {published.includes('conflict') && (
        <div className="foot">
          <a href="/societies/conflict/?country=CHE&year=2025">Switzerland · Conflict records →</a>
          <button
            type="button"
            onClick={() => {
              chooseYear(1989)
              location.hash = 'history'
            }}
          >
            Lebanon · Return to Taif ↑
          </button>
        </div>
      )}
    </section>
  )
}

function Study({ data }: { data: LebanonBook }) {
  const [actor, pickActor] = useState(() => (Object.hasOwn(data.names, param('actor')) ? param('actor') : ''))
  const [year, pickYear] = useState(() =>
    yearFor({ requested: Number(param('year')), period: param('period'), actor, ties: data.ties }),
  )
  const [session, pickSession] = useState<Session>(() =>
    ballotForYear({ year, fallback: param('ballot') === '2018' ? 2018 : 2022 }),
  )
  const period = periodOf(year)!
  function chooseYear(value: number) {
    const next = periodOf(value)
    if (!next) return
    pickYear(value)
    const ballot = ballotForYear({ year: value, fallback: session })
    pickSession(ballot)
    update({
      year: value,
      period: next.id,
      ballot: ballot === 2018 ? ballot : null,
      ...(year !== value ? noEvent : {}),
    })
  }
  function chooseActor(value: string) {
    const next = nextActive({ actor: value, period, ties: data.ties })
    const active = nearestObservation({
      actor: value,
      rows: data.ties[next.id],
      year: next === period ? year : next.snapshot,
    })
    if (active !== year) chooseYear(active)
    pickActor(value)
    update({ actor: value || null, party: linkedActor[value] ?? null, ...noEvent })
  }
  const context = { data, year, chooseYear }
  return (
    <div className="relations lb-study">
      <LebanonTimeline {...context} actor={actor} period={period} chooseActor={chooseActor} />
      {(!actor || data.actorIds[actor]) && (
        <Incidents
          id="LBN"
          name="Lebanon"
          year={year}
          eventYears={data.eventYears}
          pickYear={chooseYear}
          actor={
            actor ? { name: data.names[actor], id: data.actorIds[actor], clear: () => chooseActor('') } : undefined
          }
        />
      )}
      <BallotMap data={data} actor={actor} session={session} chooseYear={chooseYear} />
      <Residents {...context} session={session} />
      <Switzerland {...context} />
    </div>
  )
}
const Lebanon: ComponentType<DeskProps> = () => {
  const request = useFile<LebanonBook>('/atlas/relations/lebanon.json')
  return request.data ? <Study data={request.data} /> : <Loading request={request} what="Lebanon’s records" />
}
export default Lebanon
