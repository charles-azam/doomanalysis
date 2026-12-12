import { useState, useSyncExternalStore, useMemo, useRef } from 'react'
import { short } from '../../atlas/format.ts'
import {
  adaptive,
  reference,
  calendar,
  firstYear,
  lastYear,
  isGrain,
  keys,
  type World,
  type Plan,
  type Product,
  type Rules,
  type Run,
} from '../../simulation/types.ts'
import { readSetup, initial, regionFor, address, editions, expand, type Setup } from '../../simulation/editions.ts'
import { simulate, demographics } from '../../simulation/solve.ts'
import { placeName, pct, dates, signed, changeName, labelOf, amount, localEvents } from '../../simulation/readings.ts'
import type { historiesForWorld } from '../../simulation/contexts.ts'
import { Grid, Choice, Chronicle } from './Paths.tsx'
import { vintage } from '../../simulation/seasons.ts'
import type { PowerBase } from '../../simulation/power.ts'
import { Chart } from './Chart.tsx'
import { Editor } from './Editor.tsx'
import { Account, Ledger, Countries } from './Ledger.tsx'
import '../../styles/simulation.css'
type Politics = ReturnType<typeof historiesForWorld>
const listen = (cb: () => void) => {
  window.addEventListener('popstate', cb)
  return () => window.removeEventListener('popstate', cb)
}
function comparison({ plan }: { plan: Plan }): Plan {
  // Keep population and input-channel assumptions constant to isolate policy.
  return { ...plan, rules: { ...reference, nutrition: plan.rules.nutrition, fertilizer: plan.rules.fertilizer } }
}
function runSet({ world, text }: { world: World; text: string }) {
  const plan = JSON.parse(text) as Plan
  const expanded = expand({ plan, world })
  return { run: simulate({ world, plan: expanded }), control: simulate({ world, plan: comparison({ plan: expanded }) }) }
}
function Topline({ world, run, setup, show }: { world: World; run: Run; setup: Setup; show: (market: Product, focus?: string) => void }) {
  const { market, year, focus } = setup
  const activity = localEvents({ run, focus, year })
  const index = year - firstYear
  const changes = setup.plan.shocks.filter((s) => s.start <= year && s.end >= year)
  const forced = keys.flatMap((key) =>
    Object.values(run[key][index].rows)
      .filter((r) => r.brake > 0)
      .map((r) => ({ key, iso: r.iso })),
  )
  const effects = keys.flatMap((key) => {
    const f = run[key][index]
    const short = Object.values(f.rows)
      .filter((r) => r.shortfall > 0)
      .sort((a, b) => b.shortfall - a.shortfall)
    const reserves = isGrain(key) ? Object.values(f.rows).filter((r) => r.closing + 0.001 < world.books[key].nodes[r.iso].stock) : []
    const next = Object.values(f.rows).filter((r) => r.sown > 0)
    return f.lost || f.shortfall || reserves.length || next.length ? [{ key, short, reserves, next }] : []
  })
  const p = world.places[focus]
  return (
    <section className="sim-section" id="dispatch">
      <div className="sim-line">
        <h2>Meanwhile, in {year}</h2>
        <span className="sim-fine">All twelve markets · Same experiment</span>
      </div>
      <div className="sim-press">
        <div>
          <h3>Assumed changes</h3>
          {setup.plan.seed && (
            <a href="#years" className="sim-link">
              Replay the {vintage({ seed: setup.plan.seed, year })} harvest pattern ↓
            </a>
          )}
          {changes.map((s, i) => (
            <button key={i} onClick={() => show(s.key, s.iso === 'ALL' ? focus : s.iso)}>
              <span>
                <b>{placeName(world, s.iso)}</b> · {labelOf(s.key)}
              </span>
              <strong>{signed(s.pct)}</strong>
              <small>
                {changeName[s.kind]} · {dates(s)}
              </small>
            </button>
          ))}
          {!changes.length && <p>No direct change this year.</p>}
        </div>
        <div>
          <h3>Calculated effects</h3>
          {effects.map(({ key, short, reserves, next }) => (
            <button key={key} onClick={() => show(key, short[0]?.iso ?? reserves[0]?.iso)}>
              <span>
                <b>{labelOf(key)}</b>
              </span>
              <strong>
                {short.length} {short.length === 1 ? 'gap' : 'gaps'}
              </strong>
              {short[0] && (
                <small>
                  Largest by amount · {placeName(world, short[0].iso)} · {amount(key, short[0].shortfall)}
                </small>
              )}
              {reserves.length > 0 && (
                <small>
                  {reserves.length} below starting stocks · {next.length} planning extra output
                </small>
              )}
            </button>
          ))}
          {forced.length > 0 && <p>{forced.length} automatic grain export limits under the selected rule.</p>}
          {!effects.length && <p>No current gaps or reserve deficits.</p>}
        </div>
        <div>
          <h3>{p.name}</h3>
          {activity.map(({ key, news, here }) => (
            <button key={key} onClick={() => show(key)}>
              <span>
                <b>{labelOf(key)}</b> {here !== focus && '· EU total'}
              </span>
              <strong>{key === market ? 'Selected' : '↗'}</strong>
              <small>{news.join(' · ')}</small>
            </button>
          ))}
          {!activity.length && <p>No changes shown in the available accounts.</p>}
          {p.url && (
            <a href={p.url} className="sim-link">
              Explore {p.name} →
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
function People({ world, politics, setup }: { world: World; politics: Politics; setup: Setup }) {
  const { year, focus } = setup
  const history = politics[focus]
  const p = world.places[focus],
    now = demographics({ place: p, year }),
    start = demographics({ place: p, year: 2024 })
  const share = (n?: number) => (n === undefined ? '—' : pct(n))
  return (
    <section className="sim-section">
      <h2>People and political power · {p.name}</h2>
      <div className="sim-ledger">
        <div>
          <h3>UN projection · {year}</h3>
          {now && start ? (
            <dl>
              <div>
                <dt>Population in 2024</dt>
                <dd>{short(start.population)}</dd>
              </div>
              <div>
                <dt>Population in {year}</dt>
                <dd>{short(now.population)}</dd>
              </div>
              <div>
                <dt>Under 15</dt>
                <dd>{share(now.children / now.population)}</dd>
              </div>
              <div>
                <dt>65 and over</dt>
                <dd>{share(now.older / now.population)}</dd>
              </div>
            </dl>
          ) : (
            <p>No comparable projection.</p>
          )}
          <a className="sim-link" href="/population/">
            UN medium path →
          </a>
        </div>
        <div>
          <h3>Regime opposition · 2025</h3>
          <dl>
            <div>
              <dt>Governing-party elites</dt>
              <dd>{share(history?.party)}</dd>
            </div>
            <div>
              <dt>Business elites</dt>
              <dd>{share(history?.business)}</dd>
            </div>
            <div>
              <dt>Anti-system activity · 0–4</dt>
              <dd>{history?.activity ?? '—'}</dd>
            </div>
          </dl>
          <p className="sim-fine">Share of V-Dem experts identifying opponents in each group. Fewer than five responses excluded.</p>
          <a className="sim-link" href={history?.activity === undefined ? '/society/' : '/society/#' + focus}>
            Test elite opposition →
          </a>
        </div>
        <div>
          <h3>Internal conflict · 2025</h3>
          <dl>
            <div>
              <dt>Intrastate fighting deaths</dt>
              <dd>{history?.intra?.toLocaleString('en-US') ?? '—'}</dd>
            </div>
            <div>
              <dt>Opposing community pairs</dt>
              <dd>{history?.communal ?? '—'}</dd>
            </div>
          </dl>
          <p className="sim-fine">UCDP estimates for the location of fighting. A dash means no comparable series.</p>
          <a className="sim-link" href={'/struggles/?country=' + (['ISR', 'PSE'].includes(focus) ? 'GW666' : focus) + '&year=2025'}>
            See the parties →
          </a>
        </div>
      </div>
      <p className="sim-caption">
        <a className="sim-link" href={history ? '/mobilization/#' + focus : '/mobilization/'}>
          High anti-system activity in 2027 ·{' '}
          {history?.benchmark === undefined ? 'forecast test' : pct(history.benchmark) + ' historical group rate'} ↗
        </a>{' '}
        &nbsp; The 2027 benchmark groups places by their last activity rating. These movements can be peaceful.{' '}
        <a className="sim-link" href="/pressure/">
          Do food supply declines help predict mobilization? →
        </a>
      </p>
    </section>
  )
}
export default function Report({ world, politics, power }: { world: World; politics: Politics; power: Record<string, PowerBase> }) {
  const query = useSyncExternalStore(
    listen,
    () => location.search,
    () => '',
  )
  const setup = useMemo(() => readSetup({ query, world }), [world, query])
  const { edition, plan, market, focus, year } = setup
  const text = JSON.stringify(plan)
  const { run, control } = useMemo(() => runSet({ world, text }), [world, text])
  const index = year - firstYear,
    path = run[market],
    frame = path[index],
    here = regionFor({ market, focus })
  const [editing, edit] = useState<number | null>(null)
  const [copy, setCopy] = useState('')
  const anchor = useRef<HTMLElement>(null)
  const toTop = () => anchor.current?.scrollIntoView({ block: 'start' })
  const navigate = (patch: Partial<Setup>, push = false, scroll = false) => {
    history[push ? 'pushState' : 'replaceState'](null, '', address({ ...setup, ...patch }))
    edit(null)
    setCopy('')
    window.dispatchEvent(new Event('popstate'))
    if (scroll) toTop()
  }
  const choose = (year: number) => navigate({ year }, false, true)
  const select = (focus: string) => navigate({ focus }, false, true)
  const show = (market: Product, place?: string) => navigate({ market, focus: place ?? focus }, false, true)
  const shared = { world, setup, path, control: control[market], choose, select }
  const names = useMemo(() => Object.values(world.places).sort((a, b) => a.name.localeCompare(b.name, 'en')), [world])
  const update = (patch: Partial<Rules>) => navigate({ plan: { ...plan, rules: { ...plan.rules, ...patch } } }, true)
  const active = plan.shocks.filter((s) => s.start <= year && s.end >= year)
  const jump = (p: Partial<Setup>) => navigate(p, false, true)
  const apply = (plan: Plan) => navigate({ plan }, true, true)
  const rules = plan.rules
  const options = editions.map((e) => (
    <option key={e.id} value={e.id}>
      {e.name}
    </option>
  ))
  return (
    <article className="simulation">
      <div className="sim-mast">
        <div>
          <span className="sim-status">Scenario</span>
          <select
            aria-label="Choose an experiment"
            value={edition.id}
            onChange={(e) => {
              const ed = editions.find((t) => t.id === e.target.value)!
              navigate({ edition: ed, plan: initial({ edition: ed }), focus: ed.focus, year: ed.year, market: ed.market }, true)
              if (ed.id === 'blank') edit(-1)
            }}
          >
            {options}
          </select>
        </div>
        <div>
          <a href="#decision">Choices</a>
          <a href="#method">Method</a>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.origin + location.pathname + address(setup))
                setCopy('Link copied')
              } catch {
                setCopy('Copy address above')
              }
            }}
          >
            {copy || 'Share'}
          </button>
          <button className="sim-ink" onClick={() => edit(editing === null ? -1 : null)}>
            {editing === null ? 'Edit future' : 'Return to map'}
          </button>
        </div>
      </div>
      {setup.warning && <p role="alert">{setup.warning}</p>}
      {editing !== null ? (
        <Editor
          key={query}
          world={world}
          setup={setup}
          edit={editing}
          close={() => edit(null)}
          save={(p, s) =>
            navigate({ plan: p, year: s?.start ?? year, market: s?.key ?? market, focus: s && s.iso !== 'ALL' ? s.iso : focus }, true)
          }
        />
      ) : (
        <>
          <section ref={anchor} id="experiment">
            <div className="sim-head">
              <div>
                <h1>{setup.custom ? 'A future of your own' : edition.title}</h1>
                <p>
                  {setup.custom
                    ? 'Your edited assumptions · ' +
                      plan.shocks.length +
                      (plan.shocks.length === 1 ? ' change' : ' changes') +
                      ' across 2027–2050.'
                    : edition.description}
                </p>
              </div>
              <div className="sim-date">
                <button aria-label="Previous year" disabled={year === firstYear} onClick={() => navigate({ year: year - 1 })}>
                  ‹
                </button>
                <b aria-live="polite">{year}</b>
                <button aria-label="Next year" disabled={year === lastYear} onClick={() => navigate({ year: year + 1 })}>
                  ›
                </button>
              </div>
            </div>
            <div className="sim-time" aria-label="Year of experiment">
              {calendar.map((y) => {
                const n = plan.shocks.filter((s) => s.start <= y && s.end >= y).length
                return (
                  <button
                    key={y}
                    aria-current={y === year ? 'date' : undefined}
                    aria-label={'Year ' + y}
                    title={y + ' · ' + n + ' assumed changes'}
                    onClick={() => navigate({ year: y })}
                  >
                    <i style={{ height: Math.min(26, n * 2 + 3) }} />
                    <span>{y === firstYear || y % 5 === 0 ? y : ''}</span>
                  </button>
                )
              })}
            </div>
            <div className="sim-replay">
              <div>
                <select
                  aria-label="Harvest calendar"
                  value={plan.seed ?? 0}
                  onChange={(e) => apply({ ...plan, seed: Number(e.target.value) || undefined })}
                >
                  <option value="0">No historical replay</option>
                  {Array.from({ length: 100 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      Harvest calendar {i + 1}
                    </option>
                  ))}
                </select>
                <button
                  className="sim-link"
                  onClick={() => apply({ ...plan, seed: 1 + (((plan.seed ?? 0) + Math.floor(Math.random() * 99)) % 100) })}
                >
                  Shuffle ↻
                </button>
              </div>
              <a className="sim-link" href="#years">
                {plan.seed ? vintage({ seed: plan.seed, year }) + ' harvest pattern · ' : ''}All 24 years ↓
              </a>
              {(setup.custom || query.includes('response=') || plan.seed !== edition.plan.seed) && (
                <button className="sim-link" onClick={() => apply(initial({ edition }))}>
                  Reset experiment
                </button>
              )}
            </div>
            <div className="sim-display">
              <div className="sim-map">
                <div className="sim-line">
                  <select
                    className="sim-big"
                    aria-label="Market"
                    value={market}
                    onChange={(e) => navigate({ market: e.target.value as Product })}
                  >
                    {keys.map((k) => (
                      <option key={k} value={k}>
                        {labelOf(k)}
                      </option>
                    ))}
                  </select>
                  <a className="sim-link" href="#dispatch">
                    {active.length} active {active.length === 1 ? 'change' : 'changes'} ↓
                  </a>
                </div>
                <Chart world={world} frame={frame} market={market} focus={focus} pick={(focus) => navigate({ focus })} />
              </div>
              <aside>
                <div className="sim-line">
                  <select
                    className="sim-big"
                    aria-label="Follow a place"
                    value={focus}
                    onChange={(e) => navigate({ focus: e.target.value })}
                  >
                    {names.map((p) => (
                      <option key={p.iso} value={p.iso}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                {here !== focus && <small>Grain balance for the EU as a whole</small>}
                <Ledger {...shared} />
              </aside>
            </div>
          </section>
          <div className="sim-response">
            <div>
              <h3>Change the response</h3>
              <span className="sim-fine">Same shocks, all years</span>
            </div>
            <div>
              <label>Serve first</label>
              <div className="preset">
                <button aria-pressed={rules.priority === 'contracts'} onClick={() => update({ priority: 'contracts' })}>
                  Contracts
                </button>
                <button aria-pressed={rules.priority === 'home'} onClick={() => update({ priority: 'home' })}>
                  Home
                </button>
              </div>
            </div>
            <div>
              <label>Replacement orders</label>
              <div className="preset">
                <button aria-pressed={!rules.reroute} onClick={() => update({ reroute: 0 })}>
                  Off
                </button>
                <button aria-pressed={!!rules.reroute} onClick={() => update({ reroute: rules.reroute || adaptive.reroute })}>
                  Up to {pct(rules.reroute || adaptive.reroute)}
                </button>
              </div>
            </div>
            <div>
              <label>Grain export limits at low stocks</label>
              <div className="preset">
                <button aria-pressed={!rules.brake} onClick={() => update({ brake: 0 })}>
                  Off
                </button>
                <button aria-pressed={!!rules.brake} onClick={() => update({ brake: rules.brake || 1 })}>
                  {rules.brake === 0.5 ? 'Cut by half' : 'Suspend'}
                </button>
              </div>
            </div>
            <button
              className="sim-link"
              onClick={() => {
                edit(-1)
                window.scrollTo({ top: 0 })
              }}
            >
              All settings ↗
            </button>
          </div>
          <p className="sim-caption sim-explain">
            Conditional scenario ·{' '}
            {isGrain(market)
              ? 'Grain use covers all uses. Opening stocks and production come from USDA estimates for 2024/25.'
              : 'Recorded 2024 trade at fixed prices.'}{' '}
            Fixed contracts serve exports first, without replacement, extra planting or automatic bans.{' '}
            <a className="sim-link" href="#method">
              Full rules ↓
            </a>
          </p>
          <Choice setup={setup} run={run} world={world} jump={jump} apply={apply} />
          <Topline world={world} run={run} setup={setup} show={show} />
          <div className="sim-line sim-strip">
            <span>Inspect any assumption</span>
            <button
              className="sim-link"
              onClick={() => {
                edit(-1)
                window.scrollTo({ top: 0 })
              }}
            >
              Edit all {plan.shocks.length} changes ↗
            </button>
          </div>
          <Chronicle setup={setup} run={run} world={world} jump={jump} />
          <Account {...shared} />
          <Countries frame={frame} market={market} world={world} select={select} />
          <Grid base={power[focus]} focus={focus} name={world.places[focus].name} year={year} />
          <People world={world} politics={politics} setup={setup} />
        </>
      )}
    </article>
  )
}
