import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { another, opening, playback, readVisit, report, total, visitURL, years, type Report, type Visit } from '../../simulation/stories.ts'
import { isGrain, products, type World, type Ledger } from '../../simulation/types.ts'
import { exact, amount, pct } from '../../simulation/readings.ts'
import Plate from './Plate.tsx'
import '../../styles/stories.css'

const subscribe = (fn: () => void) => {
  window.addEventListener('popstate', fn)
  return () => window.removeEventListener('popstate', fn)
}
function navigate(v: Visit, where: 'start' | 'here' | 'follow' = 'start') {
  history.pushState(null, '', visitURL(v))
  window.dispatchEvent(new Event('popstate'))
  if (where === 'start') window.scrollTo(0, 0)
  if (where === 'follow') requestAnimationFrame(() => document.getElementById('follow-country')?.scrollIntoView())
}
function Calculation({ data: d, before }: { data: Report; before?: Ledger }) {
  const { key: k, from, to, base, e, last, row, year } = d
  const grain = isGrain(k)
  const values = (n: number) => exact(k, n)
  const line = (name: string, field: keyof Omit<Ledger, 'iso'>) => (
    <tr>
      <td>{name}</td>
      <td>{values(last[field])}</td>
      <td>{values(row[field])}</td>
    </tr>
  )
  return (
    <>
      <h2>
        {to.name} · {products[k][0]}
      </h2>
      <h3>Starting data</h3>
      <p>
        <a href="/method/#trade">CEPII BACI · 2024</a> · {from.name} → {to.name}
        <br />
        {values(d.route)} {grain ? 'matched to grain balances' : 'in recorded trade'} · {pct(d.share)} of baseline imports.
      </p>
      {grain && (
        <p>
          <a href={'/reserves/?country=' + e.to + '&grain=' + k}>USDA · 2024/25</a> · Harvest {values(base.harvest)}, imports{' '}
          {values(base.imports)}, exports {values(base.exports)}, closing stocks {values(base.stock)}. Reported use was{' '}
          {values(base.reportedUse)}. The model starts with {values(base.use)} of use to keep starting stocks steady.
        </p>
      )}
      <h3>What we assumed</h3>
      <p>
        {d.changed ? 'Removed from this run · ' : ''}
        {e.premise} The export limit {d.changed ? 'would have run' : 'runs'} from {year - (year === 2050 ? 2 : 1)} to{' '}
        {year + (year === 2050 ? 0 : 1)}. Other events run in parallel.
      </p>
      <p>
        Buyers can increase orders from existing suppliers. Each seller can add at most 10% of baseline exports.{' '}
        {grain && (
          <>
            Domestic use comes first. Demand follows the <a href="/population/">UN medium population projection</a> where available. The
            harvest calendar replays {d.yearOfHarvest} this year. Extra planting and lost urea imports can change next year’s crop.
          </>
        )}
      </p>
      <h3>What the model calculated</h3>
      <p>
        In {year}, deliveries from {from.name} to {to.name} total {values(d.delivered)}, including replacement orders. Across the market,{' '}
        {d.impacts} of {d.hit} areas with positive targets have a gap.
      </p>
      <table>
        <thead>
          <tr>
            <th>{grain ? 'Tonnes' : 'At 2024 prices'}</th>
            <th>{year - 1}</th>
            <th>{year}</th>
          </tr>
        </thead>
        <tbody>
          {grain && (
            <>
              {line('Opening stocks', 'opening')}
              {line('Harvest', 'production')}
            </>
          )}
          {line('Orders lost', 'lost')}
          {line('Replacements', 'replaced')}
          {line('Imports received', 'imports')}
          {grain && (
            <>
              {line('Exports', 'exports')}
              {line('Closing stocks', 'closing')}
              {line('Unallocated', 'unallocated')}
              {line('Domestic use', 'use')}
            </>
          )}
          {line(grain ? 'Target use' : 'Usual imports', 'target')}
          {line('Gap', 'shortfall')}
        </tbody>
      </table>
      <p>
        {grain
          ? 'Use = opening stocks + harvest + imports − exports − closing stocks − unallocated surplus. Gap = target − use. Includes animal feed and industrial use.'
          : 'Gap = orders lost − replacements. Customs values measure exposure only. The model omits inventories, prices, domestic production and final use.'}{' '}
        Figures rounded separately.
      </p>
      {before && (
        <p>
          With the original cut, the {year} gap is {values(before.shortfall)}. The comparison holds every other choice fixed.
        </p>
      )}
      <p>
        <a href={d.main + '#account'}>All suppliers and years →</a> · <a href="/lab/#method">Equations and limits</a> ·{' '}
        <a href="/tests/">Historical tests</a> · <a href="/simulation.json">Inputs (JSON)</a>
      </p>
    </>
  )
}

type People = { year: number; population: number; migration: number; births: number; deaths: number }
type Props = { people: Record<string, People[]>; first: Report; places: { iso: string; name: string }[] }
export default function Story({ first, places, people }: Props) {
  const query = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  )
  const visit = useMemo(() => readVisit(query), [query])
  const { step, id, choices } = visit
  const [world, setWorld] = useState<World>()
  const [failed, setFailed] = useState(false)
  const [copy, setCopy] = useState('')
  const panel = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    let alive = true
    fetch('/simulation.json')
      .then((r) => {
        if (!r.ok) throw Error('Missing world')
        return r.json() as Promise<World>
      })
      .then((w) => {
        if (!alive) return
        if (!new URLSearchParams(location.search).has('future')) {
          let previous = 0
          try {
            previous = Number(sessionStorage.getItem('last-story'))
          } catch {
            /* Storage is optional. */
          }
          const next = previous > 0 && previous <= total ? another({ id: previous, step: 0, random: Math.random() }) : 1
          history.replaceState(null, '', location.pathname + '?future=' + next + location.hash)
          window.dispatchEvent(new Event('popstate'))
        }
        setWorld(w)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => {
    if (world || failed) document.documentElement.classList.remove('dealing')
    if (world) {
      try {
        sessionStorage.setItem('last-story', String(id))
      } catch {
        /* No storage in private embeds. */
      }
    }
  }, [world, failed, id])
  const play = useMemo(() => (world ? playback({ world, visit: { id, choices, step: 0 } }) : undefined), [world, id, choices])
  const d = useMemo(() => (play && world ? report({ world, visit, play }) : first), [first, world, visit, play])
  const { e, from, to, key: k, year, row, last, changed } = d
  const before = useMemo(() => {
    if (!world || !changed) return
    const prev = { id, step, choices: choices ^ (1 << step) }
    return report({ world, visit: prev, play: playback({ world, visit: prev }) }).row
  }, [world, changed, id, step, choices])
  const grain = isGrain(k)
  const surprise = grain && row.production > last.production && last.shortfall > 0 && row.shortfall > 3 * last.shortfall
  const country = (['USA', 'PHL'].includes(e.to) ? 'the ' : '') + to.name
  const subject = country[0].toUpperCase() + country.slice(1)
  const difference = before ? before.shortfall - row.shortfall : 0
  const population = people[d.local.iso]
  const follow = (iso: string) => navigate({ ...visit, follow: iso }, 'follow')
  const fresh = () => navigate({ ...opening, id: another({ id, step, random: Math.random() }), follow: visit.follow })
  const link = async () => {
    const url = new URL(visitURL(visit), location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setCopy('Copied')
    } catch {
      setCopy(url)
    }
    setTimeout(() => setCopy(''), 5500)
  }
  if (failed)
    return (
      <div className="story-error">
        The simulation couldn’t load. <button onClick={() => location.reload()}>Retry</button> · <a href="/lab/">Open the full model</a>
      </div>
    )
  return (
    <article className="story">
      <div className="story-head">
        <span className="folio">Fictional future {String(id).padStart(3, '0')}</span>
        <button onClick={fresh} disabled={!world} className="deal">
          <span aria-hidden="true">⤨</span> Generate another
        </button>
        <button className="story-share" onClick={link} disabled={!world}>
          {copy === 'Copied' ? copy : 'Copy link'}
        </button>
      </div>
      {copy.startsWith('http') && <input aria-label="Share this link" readOnly value={copy} onFocus={(ev) => ev.target.select()} />}
      <div className="stage" key={id + '-' + step}>
        <div className="story-copy">
          <div className="folio">
            {year} &nbsp; / &nbsp; {products[k][0]}
          </div>
          <div aria-live="polite">
            <h1>
              {changed ? (
                <>
                  {subject} <em>without the cut.</em>
                </>
              ) : surprise ? (
                <>
                  {subject} grows more {products[k][0].toLowerCase()}. <em>Its shortfall more than triples.</em>
                </>
              ) : (
                e.title
              )}
            </h1>
            <p className="story-intro">
              {changed
                ? 'You removed the ' +
                  e.cut +
                  '% cut in ' +
                  (e.cut === 100 ? 'global' : 'exports from ' + from.name) +
                  (e.cut === 100 ? ' exports. ' : '. ') +
                  'All other assumptions stay the same.'
                : id === 1 && step === 0 && row.opening === 0
                  ? 'India cuts rice exports by 67%. Thailand cuts its own by 35%. Kenya enters the year with empty rice reserves.'
                  : e.premise}
            </p>
            <p className="outcome">
              {before ? (
                <>
                  In {country}, {grain ? 'the gap in planned use' : 'unfilled orders'}
                  {Math.abs(difference) < 0.01 ? (
                    (grain ? ' stays at ' : ' stay at ') + exact(k, row.shortfall)
                  ) : (
                    <>
                      {' '}
                      {difference > 0 ? (grain ? 'falls' : 'fall') : grain ? 'rises' : 'rise'} from{' '}
                      {grain ? exact(k, before.shortfall) : amount(k, before.shortfall)} to{' '}
                      <strong>{grain ? exact(k, row.shortfall) : amount(k, row.shortfall)}</strong>
                    </>
                  )}
                  .
                </>
              ) : grain ? (
                <>
                  {subject}{' '}
                  {row.shortfall > 0 ? (
                    <>
                      falls <strong>{exact(k, row.shortfall)}</strong> short of planned use
                      {last.shortfall > 0 ? ', compared with ' + exact(k, last.shortfall) + ' last year' : ''}.
                    </>
                  ) : (
                    <>
                      meets planned use with <strong>{exact(k, row.closing)}</strong> left in stock.
                    </>
                  )}
                </>
              ) : (
                <>
                  {subject} has <strong>{amount(k, row.shortfall)}</strong> in unfilled orders at 2024 prices.
                </>
              )}
            </p>
          </div>
          {k === 'oil' && (
            <p className="story-limit">
              Crude imports only. Domestic production, stocks and refineries are outside the model.{' '}
              <a className="link" href="/oil/">
                Test a world without liquid fuels →
              </a>
            </p>
          )}
          <div className="story-options">
            <button className="decide" disabled={!world} onClick={() => navigate({ ...visit, choices: choices ^ (1 << step) }, 'here')}>
              {changed ? 'Undo decision' : e.choice}
            </button>
            <button className="advance" disabled={!world} onClick={() => (step === 4 ? fresh() : navigate({ ...visit, step: step + 1 }))}>
              {step === 4 ? 'New future' : 'Next · ' + years[step + 1]} →
            </button>
          </div>
          <div className="story-source">
            <button disabled={!world} onClick={() => panel.current?.showModal()}>
              See the calculation
            </button>{' '}
            · CEPII 2024{grain ? ' / USDA 2024–25' : ''}
          </div>
        </div>
        <figure>
          <Plate data={d} inspect={follow} />
          <figcaption>
            {from.name} → {to.name} &nbsp;·&nbsp; {pct(d.share)} of {grain ? 'baseline' : '2024'} imports
          </figcaption>
        </figure>
      </div>
      <nav className="story-years" aria-label="Chapters">
        {d.list.map((item, i) => (
          <button
            key={i}
            aria-current={step === i ? 'step' : undefined}
            aria-label={years[i] + ' ' + item.name}
            disabled={!world}
            onClick={() => navigate({ ...visit, step: i })}
          >
            <span>
              {years[i]}
              {choices & (1 << i) ? ' ✓' : ''}
            </span>
            <small>{item.name}</small>
          </button>
        ))}
      </nav>
      <div className="story-deep">
        <section>
          <div className="folio">Concurrent assumptions</div>
          <h2>Elsewhere in {year}</h2>
          {d.others.map((s, i) => (
            <a className="thread" key={i} href={s.url + '#account'}>
              <span>
                {s.label}
                <small>{s.description}</small>
              </span>
              <small>{s.dates} ↗</small>
            </a>
          ))}
          <a className="story-more" href={d.main + '#years'}>
            Open all 24 years in the lab →
          </a>
        </section>
        <section id="follow-country">
          <div className="folio">Follow a country · {year}</div>
          <div className="pick-country">
            <select
              aria-label="Follow a country"
              value={d.local.iso}
              disabled={!world}
              onChange={(ev) => navigate({ ...visit, follow: ev.target.value }, 'here')}
            >
              {places.map((p) => (
                <option key={p.iso} value={p.iso}>
                  {p.name}
                </option>
              ))}
            </select>
            {visit.follow ? (
              <button onClick={() => navigate({ ...visit, follow: undefined }, 'here')}>Unpin</button>
            ) : (
              <button onClick={() => navigate({ ...visit, follow: d.local.iso }, 'here')}>Pin</button>
            )}
          </div>
          <p>
            {visit.follow ? 'Pinned across chapters. ' : ''}Grain shows unmet use. Other goods show unfilled import orders.{' '}
            {d.activity.some((a) => a.code !== d.local.iso) && 'Grain covers the EU as a whole.'}
          </p>
          {d.activity.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Market</th>
                  <th>Target</th>
                  <th>Gap</th>
                  <th>Share</th>
                </tr>
              </thead>
              <tbody>
                {d.activity.map((a) => (
                  <tr key={a.market}>
                    <td>
                      <a href={a.link + '#account'}>{products[a.market][0]}</a>
                    </td>
                    <td>{amount(a.market, a.target)}</td>
                    <td>{amount(a.market, a.gap)}</td>
                    <td>{pct(a.gap / a.target)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No positive import or use target in these markets.</p>
          )}
          <small>Only positive targets are shown. Select a market for the full account.</small>
          {population && (
            <details className="story-people">
              <summary>Population and migration in {d.local.name}</summary>
              <table>
                <thead>
                  <tr>
                    <th>People</th>
                    <th>{population[0].year} estimate</th>
                    <th>2050 projection</th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ['Population', 'population'],
                      ['Births', 'births'],
                      ['Deaths', 'deaths'],
                      ['Net migration', 'migration'],
                    ] as const
                  ).map(([label, field]) => (
                    <tr key={field}>
                      <td>{label}</td>
                      {population.map((r) => (
                        <td key={r.year}>{r[field].toLocaleString('en-US')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                At unchanged use per person, total demand would be {pct(population[1].population / population[0].population)} of the{' '}
                {population[0].year} level in 2050.
              </p>
              <p>
                <a className="link" href={'/population/#' + d.local.iso}>
                  UN World Population Prospects · medium projection
                </a>
                . Population on 1 July. Annual net migration counts arrivals minus departures across all origins. These data cannot identify
                a particular route or its economic effects.
              </p>
            </details>
          )}
          {d.local.url && (
            <a className="story-more" href={d.local.url}>
              Explore {d.local.name} in the atlas →
            </a>
          )}
        </section>
      </div>
      <section className="story-tail">
        <h2>Test another question</h2>
        <a href="/oil/">How much fuel would we have to replace? →</a>
        <a href="/simulate/?future=14">What if crude exports stopped worldwide? →</a>
        <a href="/population/">How do births, deaths and migration change the population? →</a>
        <a href="/power/">Can the grid keep up with data centres? →</a>
        <a href="/pressure/">Does a food shock precede political unrest? →</a>
        <a href="/atlas/">Explore the measured world →</a>
      </section>
      <dialog className="story-proof" ref={panel} aria-label="Sources and calculation">
        <form method="dialog">
          <button>Close ×</button>
        </form>
        <Calculation data={d} before={before} />
      </dialog>
    </article>
  )
}
