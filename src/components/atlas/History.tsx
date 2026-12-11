import { useSyncExternalStore } from 'react'
import { isWaterShare, reported, short, type Point } from '../../atlas/format.ts'

type Trace = { iso: string; name: string; points: Point[] }
const colors = ['#006c66', '#ac501b', '#415793']

function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener)
  return () => window.removeEventListener('popstate', listener)
}

/** Linear, shared scales across places. A missing year breaks the line. */
export function History({ traces, id, unit }: { traces: Trace[]; id: string; unit: string }) {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  )
  const params = new URLSearchParams(search)
  const find = (iso: string | null) => traces.find((t) => t.iso === iso)
  const first = (find(params.get('place')) ?? find('FRA') ?? traces[0]).iso
  const second = find(params.get('compare'))?.iso ?? ''
  const selected = [...new Set([first, second])].flatMap((iso) => {
    const trace = traces.find((t) => t.iso === iso)
    return trace ? [{ ...trace, points: trace.points.filter(([, v]) => !isWaterShare(id) || (v >= 0 && v <= 100)) }] : []
  })
  const values = selected.flatMap((t) => t.points.map((p) => p[1]))
  const years = selected.flatMap((t) => t.points.map((p) => p[0]))
  const lo = Math.min(...values),
    hi = Math.max(...values),
    from = Math.min(...years),
    to = Math.max(...years)
  const x = (year: number) => (from === to ? 397 : 86 + ((year - from) / (to - from)) * 622)
  const y = (value: number) => (hi === lo ? 130 : 240 - (220 * (value - lo)) / (hi - lo))
  const ticks = Array.from(new Set([lo, lo + (hi - lo) * 0.25, lo + (hi - lo) * 0.5, lo + (hi - lo) * 0.75, hi]))
  const labels = Array.from(new Set([from, Math.round((from + to) / 2), to]))
  function choose({ primary, secondary }: { primary: string; secondary: string }) {
    const params = new URLSearchParams({ place: primary })
    if (secondary) params.set('compare', secondary)
    history.replaceState(null, '', '?' + params.toString() + '#history')
    window.dispatchEvent(new Event('popstate'))
  }
  const opts = traces.map((t) => (
    <option key={t.iso} value={t.iso}>
      {t.name}
    </option>
  ))
  return (
    <section className="block" id="history">
      <div className="between">
        <h2>History</h2>
        <div className="tabs">
          <select aria-label="First country" value={first} onChange={(e) => choose({ primary: e.target.value, secondary: second })}>
            {opts}
          </select>
          <select aria-label="Comparison country" value={second} onChange={(e) => choose({ primary: first, secondary: e.target.value })}>
            <option value="">Compare with…</option>
            {opts}
          </select>
        </div>
      </div>
      <p className="note">
        {unit} · Shared scale · Gaps in the line indicate missing years
        {id === 'undernourishment' && ' · Observations at or below 2.5% are plotted at the reporting floor.'}
      </p>
      {!values.length ? (
        <p>No usable values.</p>
      ) : (
        <div className="trend-layout">
          <div>
            <div className="tabs">
              {selected.map((t, i) => (
                <b key={t.iso} style={{ color: colors[i], marginRight: 16 }}>
                  {t.name}
                </b>
              ))}
            </div>
            <svg
              viewBox="0 0 740 280"
              className="trend"
              role="img"
              aria-label={'Historical comparison in ' + unit + ' for ' + selected.map((t) => t.name).join(', ')}
            >
              {ticks.map((n) => (
                <g key={n}>
                  <text x="75" y={y(n) + 6} textAnchor="end">
                    {short(n)}
                  </text>
                  <line x1="86" y1={y(n)} x2="708" y2={y(n)} stroke="#dbe3df" />
                </g>
              ))}
              {labels.map((n) => (
                <text x={x(n)} y={270} key={n} textAnchor="middle">
                  {n}
                </text>
              ))}
              {selected.map((t, j) => (
                <g key={t.iso} fill={colors[j]}>
                  <path
                    stroke={colors[j]}
                    strokeWidth={2.6}
                    fill="none"
                    strokeDasharray={t.iso === 'WLD' ? '6 5' : undefined}
                    d={t.points.map(([yr, v], i) => (i > 0 && t.points[i - 1][0] === yr - 1 ? 'L' : 'M') + x(yr) + ',' + y(v)).join('')}
                  />
                  {t.points.map(([yr, v]) => (
                    <circle key={yr} cx={x(yr)} cy={y(v)} r="3.3">
                      <title>{t.name + ' · ' + yr + ' · ' + reported({ id, value: v }) + ' ' + unit}</title>
                    </circle>
                  ))}
                </g>
              ))}
            </svg>
          </div>
          <div className="table-wrap trend-data" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Year</th>
                  {selected.map((t) => (
                    <th key={t.iso}>{t.iso === 'WLD' ? 'World' : t.iso}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...new Set(years)]
                  .sort((a, b) => b - a)
                  .map((yr) => (
                    <tr key={yr}>
                      <td>{yr}</td>
                      {selected.map((t) => {
                        const pair = t.points.find((p) => p[0] === yr)
                        return <td key={t.iso}>{pair ? reported({ id, value: pair[1] }) : '—'}</td>
                      })}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
