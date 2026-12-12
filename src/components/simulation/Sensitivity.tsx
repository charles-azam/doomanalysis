import { useEffect, useRef, useState } from 'react'
import { effect, sign, type Message, type Trial, type Difference } from '../../simulation/sensitivity.ts'
import { labelOf, amount, placeName } from '../../simulation/readings.ts'
import type { Setup } from '../../simulation/editions.ts'

export function Sensitivity({ trial, here, jump }: { trial: Trial; here: string; jump: (patch: Partial<Setup>) => void }) {
  const [state, set] = useState<Message>()
  const worker = useRef<Worker | null>(null)
  useEffect(
    () => () => {
      worker.current?.terminate()
    },
    [],
  )
  const start = () => {
    set({ progress: 0 })
    try {
      const w = new Worker(new URL('../../simulation/replays.worker.ts', import.meta.url), { type: 'module' })
      worker.current = w
      w.onmessage = (event: MessageEvent<Message>) => {
        if (worker.current !== w) return
        set(event.data)
        if (event.data.matrix) w.terminate()
      }
      w.onerror = () => {
        if (worker.current === w) set({ progress: -1 })
        w.terminate()
      }
      w.postMessage(trial)
    } catch {
      worker.current?.terminate()
      set({ progress: -1 })
    }
  }
  const { world, market, plan } = trial
  const matrix = state?.matrix
  const rows = matrix?.[here]
  if (!matrix || !rows)
    return (
      <div className="sim-check">
        <p>Would this decision still help with a different sequence of harvests?</p>
        {state && state.progress >= 0 ? (
          <div className="choice-picker">
            <progress max={100} value={state.progress} aria-label="Calendars completed" />
            <span>{state.progress} / 100</span>
            <button
              className="sim-link"
              onClick={() => {
                worker.current?.terminate()
                worker.current = null
                set(undefined)
              }}
            >
              Stop
            </button>
          </div>
        ) : (
          <button className="sim-border" onClick={start}>
            Test all 100 harvest calendars →
          </button>
        )}
        {state?.progress === -1 && <p role="alert">Could not complete the calendar comparison. No result was recorded.</p>}
      </div>
    )
  const lower = rows.filter((r) => sign(r) < 0).length,
    higher = rows.filter((r) => sign(r) > 0).length
  const switching = Object.keys(matrix).filter((iso) => matrix[iso].some((r) => sign(r) > 0) && matrix[iso].some((r) => sign(r) < 0))
  const magnitude = Math.max(1, ...rows.map((r) => Math.abs(effect(r))))
  const describe = (r: Difference) =>
    'Calendar ' +
    r.seed +
    ' · ' +
    (sign(r) === 0
      ? 'Same gap'
      : amount(market, Math.abs(effect(r))) + (sign(r) > 0 ? ' larger' : ' smaller') + ' gap · Peak change in ' + r.peak)
  const csv = [
    'area,grain,calendar,original_gap_t,alternative_gap_t,largest_change_year,change_in_that_year_t',
    ...Object.entries(matrix).flatMap(([iso, list]) =>
      list.map((r) => [iso, market, r.seed, r.current, r.alternative, r.peakChange ? r.peak : '', r.peakChange].join(',')),
    ),
  ].join('\r\n')
  return (
    <div className="sim-check">
      <div className="sim-line">
        <h3>
          {placeName(world, here)} · {labelOf(market)} over 100 calendars
        </h3>
        <a href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)} download={market + '-calendar-test.csv'} className="sim-link">
          All areas · tonnes ↓
        </a>
      </div>
      <p>
        {lower} smaller gaps · {higher} larger · {100 - lower - higher} unchanged
      </p>
      <div className="sim-forest" aria-label="Calendars sorted by the change in total shortfall">
        {[...rows]
          .sort((a, b) => effect(a) - effect(b))
          .map((r) => (
            <button
              key={r.seed}
              title={describe(r)}
              aria-label={describe(r)}
              onClick={() => jump({ plan: { ...plan, seed: r.seed }, year: sign(r) ? r.peak : 2027 })}
            >
              <i
                style={{
                  height: Math.max(2, (Math.abs(effect(r)) * 62) / magnitude),
                  background: sign(r) > 0 ? '#ab4529' : sign(r) < 0 ? '#25685c' : '#838b7d',
                  ...(sign(r) > 0 ? { bottom: '50%' } : { top: '50%' }),
                }}
              />
            </button>
          ))}
      </div>
      <p className="sim-fine">
        Each bar is one replay. Green below the line means less unmet use. Rust above means more. Scale to either side ·{' '}
        {amount(market, magnitude)}. Select a bar to see the year of greatest change in the original path. These counts describe the chosen
        calendars and carry no probability weights.
      </p>
      {switching.length > 0 ? (
        <details>
          <summary>Decision reverses in {switching.length} areas</summary>
          <div className="sim-factors">
            {switching.map((iso) => (
              <button key={iso} onClick={() => jump({ focus: iso })}>
                {placeName(world, iso)} ↗
              </button>
            ))}
          </div>
        </details>
      ) : (
        <p className="sim-fine">No area has both a smaller and a larger total gap across calendars.</p>
      )}
    </div>
  )
}
