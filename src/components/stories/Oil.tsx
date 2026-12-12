import { useState } from 'react'
import { fuels, fuelKeys, phaseout, type OilData, type Fuel } from '../../simulation/oil.ts'
import { pct } from '../../simulation/readings.ts'
const million = (v: number) => (v / 1000).toLocaleString('en-US', { maximumFractionDigits: 2 })
const barrels = (v: number) => Math.round(v * 1000).toLocaleString('en-US')
export default function Oil({ data }: { data: OilData }) {
  const [year, setYear] = useState(2025)
  const [removed, setRemoved] = useState<Fuel[]>(['gasoline'])
  const row = data.series[year]
  const { share, lost, remaining, residual } = phaseout({ row, removed })
  const toggle = (key: Fuel) => setRemoved(removed.includes(key) ? removed.filter((f) => f !== key) : [...removed, key])
  return (
    <>
      <div className="oil-toolbar">
        <label>
          World ·{' '}
          <select value={year} aria-label="Consumption year" onChange={(ev) => setYear(Number(ev.target.value))}>
            {Object.keys(data.series)
              .reverse()
              .map((y) => (
                <option key={y}>{y}</option>
              ))}
          </select>
        </label>
        <button onClick={() => setRemoved(['gasoline'])}>Remove gasoline</button>
        <button onClick={() => setRemoved(fuelKeys)}>Remove all liquids</button>
        <button onClick={() => setRemoved([])}>Reset</button>
      </div>
      <div className="oil-compare">
        <div>
          <p className="note">Select fuels to remove · Million barrels per day</p>
          {fuelKeys.map((key) => (
            <button key={key} className="fuel" aria-pressed={removed.includes(key)} onClick={() => toggle(key)}>
              <span>{removed.includes(key) ? '−' : '+'}</span>
              <span>
                {fuels[key]}
                <i style={{ width: (row[key] / Math.max(...fuelKeys.map((k) => row[k]))) * 100 + '%' }} />
              </span>
              <b>{million(row[key])}</b>
            </button>
          ))}
        </div>
        <div className="oil-result" aria-live="polite">
          <div className="folio">Missing from daily supply</div>
          <h2>{million(lost)} million barrels</h2>
          <div className="oil-bar">
            <span style={{ width: share * 100 + '%' }} />
          </div>
          <p>
            {pct(share)} of the volume used in {year} would need to be replaced or forgone. The other fuels account for {million(remaining)}{' '}
            million barrels a day.
          </p>
          <a className="link" href="#oil-data" onClick={() => document.getElementById('oil-data')?.setAttribute('open', '')}>
            Check the figures ↓
          </a>
        </div>
      </div>
      <details id="oil-data">
        <summary>World consumption in {year} · barrels per day</summary>
        <table>
          <tbody>
            {fuelKeys.map((k) => (
              <tr key={k}>
                <td>{fuels[k]}</td>
                <td>{barrels(row[k])}</td>
              </tr>
            ))}
            <tr>
              <td>Reported total</td>
              <td>{barrels(row.total)}</td>
            </tr>
            <tr>
              <td>Reported total less sum of categories</td>
              <td>{barrels(residual)}</td>
            </tr>
            <tr>
              <td>Removed</td>
              <td>{barrels(lost)}</td>
            </tr>
            <tr>
              <td>Remaining</td>
              <td>{barrels(remaining)}</td>
            </tr>
          </tbody>
        </table>
        <p>Source values multiplied by 1,000. Each row is rounded independently.</p>
      </details>
    </>
  )
}
