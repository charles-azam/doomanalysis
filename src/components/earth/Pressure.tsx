import {
  localRatio,
  lowDemand,
  lowDemandColor,
  noRatio,
  noRatioColor,
  pressures,
  pressureSources,
  pressureScale,
  pressureMonths,
  pressureCSV,
  pressureText,
  ratioKeys,
  ratioWords,
  scarce,
  stride,
  type Pressure,
  type WaterRatio,
} from '../../model/earth/pressure.ts'
import '../../styles/earth-pressure.css'

export function PressureLegend({ indicator }: { indicator: Pressure }) {
  const scale = pressureScale(indicator)
  const units = indicator === 'dryMonths' ? 'months' : '%'
  return (
    <>
      <div className="earth-key">
        <div>
          <div
            className="earth-band"
            style={{ background: 'linear-gradient(to right,' + scale.map((pair) => pair[1]).join(',') + ')' }}
          />
          <div className="earth-ticks">
            {scale.map(([tick], i) => (
              <span key={tick} style={{ left: (i * 100) / (scale.length - 1) + '%' }}>
                {tick}
                {i === scale.length - 1 && indicator === 'variability' ? '+' : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="aqueduct-legend">
        <span>{units === '%' ? ratioWords[indicator as WaterRatio] + ' (%)' : 'Months at high or extreme stress'}</span>
        {indicator !== 'variability' && (
          <small>
            <i style={{ background: lowDemandColor }} />
            Arid · low demand
          </small>
        )}
        <small>
          <i style={{ background: noRatioColor }} />
          No data
        </small>
      </div>
    </>
  )
}
const labels: Record<WaterRatio, string> = { stress: 'Stress', depletion: 'Use', variability: 'Variation' }
export function PressureTable({
  row,
  table,
  failed,
  indicator,
  month,
  change,
}: {
  row?: number
  table?: Float32Array
  failed?: boolean
  indicator: Pressure
  month: number
  change: (k: Pressure, m: number) => void
}) {
  if (failed) return <p role="alert">Water pressure data unavailable.</p>
  if (row === undefined || !table) return <p role="status">Loading monthly profiles…</p>
  const code = table[row * stride]
  if (!code) return <p className="sub">No sub-basin at this pin. Choose a land cell with data.</p>
  const id = indicator === 'dryMonths' ? 'stress' : indicator
  const yearly = indicator === 'dryMonths'
  const sources = pressureSources
  return (
    <div className="aqueduct-profile">
      <div className="aqueduct-download">
        <a href={sources.dictionary} title="Aqueduct 4.0 · pfaf_id">
          Sub-basin {code} ↗
        </a>
        <a
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(pressureCSV({ row, table })!)}
          download={'aqueduct4-' + code + '.csv'}
          title="WRI Aqueduct 4.0 · Annual and monthly raw ratios and flags"
        >
          CSV ↓
        </a>
      </div>
      <table aria-label={'Monthly water stress, consumption and supply variation in sub-basin ' + code}>
        <thead>
          <tr>
            <th scope="col">%</th>
            {ratioKeys.map((k) => (
              <th key={k} scope="col" aria-current={k === id}>
                <button type="button" onClick={() => change(k, month)} title={ratioWords[k]}>
                  {labels[k]}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pressureMonths.map((label, i) => (
            <tr key={label} aria-current={!yearly && i === month}>
              <th scope="row">
                <button type="button" aria-label={'Map ' + label + ' · ' + pressures[id]} onClick={() => change(id, i)}>
                  {label}
                </button>
              </th>
              {ratioKeys.map((k) => {
                const raw = localRatio({ table, row, indicator: k, month: i })
                const value = pressureText({ raw, indicator: k, compact: true })
                const high = raw === scarce || (k !== 'variability' && raw > 1)
                const name = label + ' · ' + ratioWords[k] + ' · ' + (raw === scarce ? 'Severe scarcity' : value)
                return (
                  <td key={k}>
                    {raw !== noRatio && raw !== lowDemand && (
                      <i
                        aria-hidden="true"
                        style={{
                          width: Math.min(1, raw / (k === 'variability' ? 2 : 1)) * 88 + '%',
                          background: high ? '#b64626' : k === 'variability' ? '#6599ae' : '#ba772d',
                        }}
                      />
                    )}
                    <button type="button" title={name} aria-label={'Map ' + name} onClick={() => change(k, i)}>
                      {value}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        Use excludes return flows. Variation compares the same month across years. Select a value to map it.
      </small>
    </div>
  )
}

export function PressureMethod() {
  const s = pressureSources
  return (
    <details className="earth-method">
      <summary>Monthly stress, scarcity codes and source values</summary>
      <p>
        <a href={s.method}>Kuzma et al. (2023), pp. 7–15</a>. WRI uses PCR-GLOBWB 2 for 1979–2019 and fits trends for
        demand and supply. Each month represents the modelled baseline. The count covers a typical seasonal cycle.
      </p>
      <p>
        Stress includes all demand from households, industry, irrigation and livestock. Use counts only water consumed.
        Both divide by available renewable surface and groundwater after upstream consumption. WRI pools delta supplies
        and weights annual stress by demand. Variation divides the standard deviation of supply by its mean. National
        FAO stress below also sets aside environmental flows.
      </p>
      <p>
        <a href={s.codes}>WRI’s codes</a> distinguish severe scarcity (9999), low use in arid areas and missing data
        (−9999). The count includes the high and extremely high classes, including severe scarcity. Arid areas with low
        demand have no count. The method caps stress at 100%, yet <a href={s.archive}>the source tables</a> contain
        higher ratios. The last colour includes these values and severe scarcity. No amount of unmet demand can be
        inferred from that colour.
      </p>
      <p>
        15,828 of 15,833 sub-basins have a mapped cell. The 5′ display uses the sub-basin covering each cell centre.
        Small areas can disappear, and boundaries can differ from FAO drainage outlines.{' '}
        <a href={s.profiles} download>
          Annual & monthly values ↓
        </a>{' '}
        · <a href="/atlas/earth/readme.txt">Encoding & checks</a> ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </p>
    </details>
  )
}
