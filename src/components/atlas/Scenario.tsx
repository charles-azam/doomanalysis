import { useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from 'react'
import { geoInterpolate } from 'd3-geo'
import { Globe } from '../Globe.tsx'
import { catalogue, pathFor, timeline, goods, durations, intensities, type Markets, type Shock } from '../../atlas/scenarios.ts'
import { short, numberText, type Location, type Point } from '../../atlas/format.ts'
import '../../styles/scenarios.css'

const palette = ['#d9ece7', '#f2dcaa', '#efa669', '#d9653e', '#992d34']
const ink = '#05716b'
const pct = (v: number) => (v > 0 && v < 0.001 ? '<0.1%' : (100 * v).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%')
const tonnes = (v: number) => (v >= 1e6 ? short(v / 1e6) + ' Mt' : short(v) + ' t')
const exact = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 3 })
const color = (v: number) => palette[v >= 0.5 ? 4 : v >= 0.25 ? 3 : v >= 0.1 ? 2 : v > 0 ? 1 : 0]
const listen = (f: () => void) => {
  window.addEventListener('popstate', f)
  return () => window.removeEventListener('popstate', f)
}
function otherCase({ all, current }: { all: Shock[]; current: number }) {
  const size = all.length - 1
  const limit = 2 ** 32 - (2 ** 32 % size)
  let value: number
  do {
    value = crypto.getRandomValues(new Uint32Array(1))[0]
  } while (value >= limit)
  return all[(current + (value % size)) % all.length]
}
type Props = { markets: Markets; locations: Record<string, Location> }
export function Scenario({ markets, locations }: Props) {
  const search = useSyncExternalStore(
    listen,
    () => location.search,
    () => '',
  )
  const params = new URLSearchParams(search)
  const all = useMemo(() => catalogue({ markets }), [markets])
  const shock = all[Number(params.get('case')) - 1] ?? all[0]
  const { origin, code, cut, duration } = shock
  const paths = useMemo(() => pathFor({ market: markets[shock.code], shock }), [markets, shock])
  const index = timeline.indexOf(Number(params.get('year')))
  const frame = paths[index < 0 ? 3 : index]
  const compare = params.get('response') !== 'fixed'
  const eligible = paths[1].buyers.filter((b) => b.baseline > 0)
  const iso = eligible.find((b) => b.iso === params.get('buyer'))?.iso ?? eligible[0].iso
  const row = frame.buyers.find((b) => b.iso === iso)!
  const name = (key: string) => locations[key]?.name ?? key
  const [started, start] = useState(false)
  const [playing, play] = useState(false)
  const [hover, hoverOn] = useState<string>()
  const [query, filter] = useState('')
  const [copied, copy] = useState('')
  const idAt = (id?: string) => (id ? frame.buyers.find((b) => b.baseline > 0 && locations[b.iso]?.numeric === id) : undefined)
  const hit = idAt(hover)
  const origins = all.filter((s) => s.code === code && s.cut === cut && s.duration === duration)
  function setURL({
    s = shock,
    buyer = iso,
    year = frame.year,
    response = compare,
    push = false,
    keep = false,
  }: {
    s?: Shock
    buyer?: string
    year?: number
    response?: boolean
    push?: boolean
    keep?: boolean
  }) {
    if (!keep) play(false)
    const next = new URLSearchParams({ case: String(s.id), year: String(year), response: response ? 'expand' : 'fixed' })
    if (buyer) next.set('buyer', buyer)
    history[push ? 'pushState' : 'replaceState'](null, '', '?' + next.toString())
    copy('')
    window.dispatchEvent(new Event('popstate'))
  }
  function choose(s: Shock) {
    start(false)
    filter('')
    setURL({ s, buyer: s.code === code && s.origin === origin ? iso : '', year: Math.min(2029, 2026 + s.duration), push: true })
  }
  const tick = useEffectEvent(() => {
    if (frame.year === 2035) {
      play(false)
      return
    }
    setURL({ year: frame.year + 1, keep: true })
  })
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(tick, 1500)
    return () => window.clearInterval(timer)
  }, [playing])
  const source = locations[origin]
  const target = locations[iso]
  const focus = source?.point && target?.point ? geoInterpolate(source.point, target.point)(0.5) : (source?.point ?? null)
  const fills: Record<string, string> = {}
  const dots: { point: Point; label: string; color: string }[] = []
  for (const b of frame.buyers) {
    const n = locations[b.iso]?.numeric
    if (n && b.baseline > 0) fills[n] = color((compare ? b.gap : b.loss) / b.baseline)
  }
  if (source?.numeric) fills[source.numeric] = ink
  if (source?.point) dots.push({ point: source.point, label: name(origin), color: ink })
  if (target?.point && iso !== origin) dots.push({ point: target.point, label: name(iso), color: '#162929' })
  const affected = frame.buyers.filter((b) => b.exposed > 0).sort((a, b) => b.exposed - a.exposed)
  const arcs = source?.point
    ? [row, ...affected.filter((b) => b.iso !== iso)]
        .filter((b) => b.exposed > 0)
        .slice(0, 10)
        .flatMap((b) => {
          const p = locations[b.iso]?.point
          return p ? [{ from: source.point!, to: p }] : []
        })
    : []
  const lost = compare ? row.gap : row.loss
  const sorted = [...frame.buyers]
    .filter((b) => (name(b.iso) + ' ' + b.iso).toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => (compare ? b.gap - a.gap : b.loss - a.loss) || b.exposed - a.exposed || b.baseline - a.baseline)
  const lines = paths.map((f) => [f.year, f.fraction, f.ramp, f.loss, f.replaced, f.gap])
  const csv = [
    'case,hs6,exporter,year,cut_fraction,response_fraction,global_lost_t,global_replaced_t,global_unfilled_t',
    ...lines.map((line) => [shock.id, code, origin, ...line].join(',')),
  ].join('\n')
  const selected = frame.year - 2026
  const scale = Math.max(...paths.map((p) => p.loss))
  const stage =
    frame.year === 2026
      ? 'Baseline'
      : frame.year === 2027
        ? 'Exports fall'
        : frame.fraction === 0
          ? 'Trade restored'
          : frame.fraction < cut
            ? 'Partial recovery'
            : !compare
              ? 'Export cut continues'
              : frame.ramp === 1
                ? 'Full response capacity'
                : 'Response starts'
  return (
    <div className="lab">
      <div className="between lab-kicker">
        <span>
          Trade scenarios · {shock.id} / {all.length}
        </span>
        <div className="lab-actions">
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href)
                copy('Link copied')
              } catch {
                copy('Copy the address bar')
              }
            }}
          >
            {copied || 'Copy link'}
          </button>
          <button onClick={() => choose(otherCase({ all, current: shock.id }))}>Another scenario ↗</button>
        </div>
      </div>
      <h1>
        What if {name(origin)} cuts exports of {shock.product.toLowerCase()} by {pct(cut)}?
      </h1>
      <div className="lab-controls">
        <select
          aria-label="Commodity"
          value={code}
          onChange={(e) => choose(all.find((s) => s.code === e.target.value && s.cut === cut && s.duration === duration)!)}
        >
          {goods.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select aria-label="Exporter" value={origin} onChange={(e) => choose(origins.find((s) => s.origin === e.target.value)!)}>
          {origins.map((s) => (
            <option key={s.id} value={s.origin}>
              {name(s.origin)}
            </option>
          ))}
        </select>
        <select
          aria-label="Export cut"
          value={cut}
          onChange={(e) =>
            choose(all.find((s) => s.code === code && s.origin === origin && s.cut === Number(e.target.value) && s.duration === duration)!)
          }
        >
          {[...intensities]
            .sort((a, b) => a - b)
            .map((n) => (
              <option key={n} value={n}>
                {pct(n)} cut
              </option>
            ))}
        </select>
        <select
          aria-label="Years at full cut"
          value={duration}
          onChange={(e) =>
            choose(all.find((s) => s.code === code && s.origin === origin && s.cut === cut && s.duration === Number(e.target.value))!)
          }
        >
          {[...durations]
            .sort((a, b) => a - b)
            .map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'year' : 'years'}
              </option>
            ))}
        </select>
        <a className="link" href="#rules">
          Assumptions ↓
        </a>
      </div>
      <p className="note">
        Illustration from 2027 · Provisional 2024 trade held constant · No probability attached · HS {code}{' '}
        {['100590', '100199', '120190', '100390', '100290'].includes(code) && '· Excludes seed'}
      </p>
      {code === '270900' && (
        <p className="warning">
          Check the data · BACI reports 151.7 million tonnes from the UAE to Thailand at about $97 per tonne. This unusually low unit value
          calls the volume into question. Excluding that route moves the UAE from first to sixth by tonnes. We retain the published
          estimate.
        </p>
      )}
      <div className="note">
        <a className="link" href="/trade-history/">
          Did other suppliers fill the gap in 2022–24? →
        </a>
      </div>
      <div className="lab-grid">
        <div className="lab-globe">
          <div className="between">
            <b>Unfilled share of imports</b>
            <strong>{frame.year}</strong>
          </div>
          <div className="lab-orb">
            <Globe
              marks={[]}
              news={dots}
              picked={target?.numeric}
              focus={focus}
              color="#914026"
              fills={fills}
              spin={false}
              arcs={arcs}
              onHover={(h) => hoverOn(h?.id)}
              onPick={(p) => {
                const b = idAt(p?.id)
                if (b) setURL({ buyer: b.iso })
              }}
            />
          </div>
          <div className="caption">
            {hit
              ? name(hit.iso) +
                ' · ' +
                pct((compare ? hit.gap : hit.loss) / hit.baseline) +
                ' unfilled' +
                (hit.missing.length ? ' · partial data' : '')
              : 'Drag the globe · Choose an importer'}
          </div>
          <div className="lab-scale">
            {['0%', '<10%', '10–25%', '25–50%', '≥50%'].map((l, i) => (
              <span key={l}>
                <i style={{ background: palette[i] }} />
                {l}
              </span>
            ))}
          </div>
          <small>Teal · exporter &nbsp; Grey · no measured imports</small>
        </div>
        <section className="lab-right">
          <div className="between">
            <h2>Two futures</h2>
            <button
              className="play"
              onClick={() => {
                if (!playing && (!started || frame.year === 2035)) setURL({ year: 2026 })
                start(true)
                play(!playing)
              }}
            >
              {playing ? 'Ⅱ Pause' : '▶ Play'}
            </button>
          </div>
          <p className="note">
            Global unfilled imports · {stage} · {frame.year}
          </p>
          <div className="outcomes">
            {[false, true].map((expand) => (
              <button key={String(expand)} aria-pressed={compare === expand} onClick={() => setURL({ response: expand })}>
                <span>{expand ? 'Other suppliers expand' : 'No replacement'}</span>
                <b>{tonnes(expand ? frame.gap : frame.loss)}</b>
              </button>
            ))}
          </div>
          <div className="lab-years">
            {paths.map((f, i) => (
              <button
                key={f.year}
                aria-label={'Year ' + f.year}
                aria-current={selected === i ? 'date' : undefined}
                title={f.year + ' · ' + tonnes(f.loss) + ' / ' + tonnes(f.gap)}
                onClick={() => {
                  start(true)
                  setURL({ year: f.year })
                }}
              >
                <span>
                  <i style={{ height: (100 * f.loss) / scale + '%' }} />
                  <i style={{ height: (100 * f.gap) / scale + '%' }} />
                </span>
                {String(f.year).slice(-2)}
              </button>
            ))}
          </div>
          <small>
            2026–2035 · Annual tonnes · Mt = million tonnes ·{' '}
            <a className="link" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)} download={'trade-' + shock.id + '.csv'}>
              Download ↓
            </a>
          </small>
          <div className="between buyer">
            <select aria-label="Importer" value={iso} onChange={(e) => setURL({ buyer: e.target.value })}>
              {[...eligible]
                .sort((a, b) => name(a.iso).localeCompare(name(b.iso), 'en'))
                .map((b) => (
                  <option key={b.iso} value={b.iso}>
                    {name(b.iso)}
                  </option>
                ))}
            </select>
            <b>{pct(lost / row.baseline)} unfilled</b>
          </div>
          <div className="lab-meter">
            <i style={{ width: (1 - row.loss / row.baseline) * 100 + '%' }} />
            <i style={{ width: ((compare ? row.replaced : 0) / row.baseline) * 100 + '%' }} />
          </div>
          <div className="lab-ledger">
            {[
              ['Recorded imports', row.baseline],
              ['Lost from ' + name(origin), -row.loss],
              ['Replaced', compare ? row.replaced : 0],
              ['Still missing', lost],
            ].map(([l, n]) => (
              <div key={l}>
                <span>{l}</span>
                <b>{tonnes(Number(n))}</b>
              </div>
            ))}
          </div>
          <a className="action" href="#buyer">
            See the calculation ↓
          </a>
          {row.missing.length > 0 && <small>Partial coverage · {row.missing.length} routes without weights</small>}
        </section>
      </div>
      <section className="block" id="buyer">
        <div className="between">
          <h2>
            {name(iso)} · {frame.year}
          </h2>
          {target?.url && (
            <a className="action" href={target.url}>
              Country profile →
            </a>
          )}
        </div>
        <p>
          {exact(row.exposed)} t from {name(origin)} × {pct(frame.fraction)} cut = {exact(row.loss)} t lost. {exact(row.loss)} t −{' '}
          {exact(compare ? row.replaced : 0)} t replaced = {exact(lost)} t unfilled.
        </p>
        {row.missing.length > 0 && (
          <p className="warning">
            No reported weight for shipments from {row.missing.map(name).join(', ')}. All calculations use only measured routes.
          </p>
        )}
        {code === '100630' && ['IDN', 'CAF'].includes(row.iso) && (
          <p className="warning">
            Check the data · The {row.iso === 'IDN' ? 'Singapore–Indonesia' : 'India–Central African Republic'} route has an unusually low
            implied value of about {row.iso === 'IDN' ? '$8' : '$21'} per tonne. This may indicate a weight error. The calculation retains
            the reported quantity.
          </p>
        )}
        {row.exposed === 0 && (
          <p>No positive shipment from this exporter appears in the measured network. The model applies no direct loss.</p>
        )}
        <p className="note">
          Other suppliers · {compare ? 'Extra shipments after competing requests from all buyers' : 'No replacement orders placed'} ·
          Tonnes, rounded for display
        </p>
        <div className="table-wrap supply-list">
          <table>
            <thead>
              <tr>
                <th>Supplier</th>
                <th>2024 volume</th>
                <th>Requested</th>
                <th>Extra shipped</th>
              </tr>
            </thead>
            <tbody>
              {[...row.sources]
                .sort((a, b) => b.volume - a.volume)
                .map((r) => (
                  <tr key={r.iso}>
                    <td>{locations[r.iso]?.url ? <a href={locations[r.iso].url}>{name(r.iso)}</a> : name(r.iso)}</td>
                    <td>{exact(r.volume)}</td>
                    <td>{exact(compare ? r.request : 0)}</td>
                    <td>{exact(compare ? r.extra : 0)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!row.sources.length && <p>No alternative supplier with measured shipments.</p>}
        </div>
        <small>
          Imports are one part of domestic supply.{' '}
          <a className="link" href="/stress/">
            Explore production and stock changes separately →
          </a>
        </small>
      </section>
      <section className="block">
        <div className="between">
          <h2>Across markets</h2>
          <input
            type="search"
            aria-label="Filter markets"
            placeholder="Find an importer"
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
        </div>
        <p className="note">
          {affected.length} buyers with a measured route from {name(origin)} · {frame.year} · Share of recorded imports unfilled · *
          incomplete weights
        </p>
        <div className="table-wrap supply-list">
          <table>
            <thead>
              <tr>
                <th>Importer</th>
                <th>2024 imports</th>
                <th>Lost</th>
                <th>Replaced</th>
                <th>Unfilled</th>
                <th>Share</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((b) => (
                <tr key={b.iso}>
                  <td>
                    {b.baseline > 0 ? (
                      <a
                        href={
                          '?case=' +
                          shock.id +
                          '&buyer=' +
                          b.iso +
                          '&year=' +
                          frame.year +
                          '&response=' +
                          (compare ? 'expand' : 'fixed') +
                          '#buyer'
                        }
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey) return
                          e.preventDefault()
                          setURL({ buyer: b.iso })
                          document.getElementById('buyer')?.scrollIntoView()
                        }}
                      >
                        {name(b.iso)}
                        {b.missing.length ? ' *' : ''}
                      </a>
                    ) : (
                      name(b.iso) + ' *'
                    )}
                  </td>
                  {b.baseline > 0 ? (
                    <>
                      <td>{tonnes(b.baseline)}</td>
                      <td>{tonnes(b.loss)}</td>
                      <td>{tonnes(compare ? b.replaced : 0)}</td>
                      <td>{tonnes(compare ? b.gap : b.loss)}</td>
                      <td>{pct((compare ? b.gap : b.loss) / b.baseline)}</td>
                    </>
                  ) : (
                    <td colSpan={5}>No weights available</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!sorted.length && <p>No matching markets</p>}
        </div>
        <p className="note">
          {markets[code].label} · {markets[code].flows.filter((r) => r[2] === null).length} routes excluded for missing weights ·{' '}
          {numberText(scale)} t lost at full cut
        </p>
      </section>
    </div>
  )
}
