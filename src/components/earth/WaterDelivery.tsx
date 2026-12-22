import { useState } from 'react'
import { quantity } from '../../model/earth/observations.ts'
import {
  annualEnergy,
  benchmark,
  plantDefaults,
  productionRate,
  reuse,
  supply,
  type SupplyInputs,
} from '../../model/earth/water.ts'
import { updateSearch } from '../../model/earth/field.ts'
const assumptions: [keyof SupplyInputs, string, string, number, number][] = [
  ['volume', 'Delivered volume', 'km³/yr', 0.001, 100],
  ['power', 'Electricity', '$/MWh', 0, 1000],
  ['head', 'Lift', 'metres', 0, 5000],
  ['efficiency', 'Pump efficiency', '%', 1, 100],
  ['uptime', 'Plant utilisation', '%', 1, 100],
]
const small = (n: number, d: number) => n > 0 && n < 10 ** (1 - d)
const money = (n: number, d = 2) =>
  '$' + (small(n, d) ? quantity(n, 3) : n.toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d }))
const num = (n: number, d = 2) => (small(n, d) ? quantity(n, 3) : n.toLocaleString('en', { maximumFractionDigits: d }))
const plantSource = benchmark + '#page=28'
function initial() {
  const q = new URL(location.href).searchParams
  const x = { ...plantDefaults }
  for (const [k, , , min, max] of assumptions) {
    const n = Number(q.get(k))
    if (q.has(k) && q.get(k) !== '' && Number.isFinite(n) && n >= min && n <= max) x[k] = n
  }
  return Object.fromEntries(assumptions.map(([k]) => [k, String(x[k])])) as Record<keyof SupplyInputs, string>
}
export function WaterDelivery({ base }: { base?: number }) {
  const [inputs, set] = useState(initial)
  const values = { ...plantDefaults }
  for (const [k, , , min, max] of assumptions) {
    const n = Number(inputs[k])
    values[k] = inputs[k] !== '' && n >= min && n <= max ? n : NaN
  }
  const result = supply(values)
  const basis = result?.powerOnly ? 'Plant + lift power only' : '2016 plant cost + lift'
  function edit(k: keyof SupplyInputs, v: string) {
    set({ ...inputs, [k]: v })
    const [, , , min, max] = assumptions.find(([name]) => name === k)!
    if (v !== '' && Number(v) >= min && Number(v) <= max) updateSearch({ [k]: Number(v) })
  }
  function reset() {
    updateSearch(Object.fromEntries(assumptions.map(([k]) => [k, undefined])))
    set(initial())
  }
  return (
    <section id="delivery" className="earth-block earth-delivery">
      <header>
        <h2>Egypt · Desalination and delivery</h2>
        <a href={plantSource}>World Bank · table 4 ↗</a>
      </header>
      <p className="sub">
        Illustrative seawater desalination and uphill delivery · 2016 plant benchmark · USD at the same price basis
      </p>
      <div className="delivery-grid">
        <div>
          <div className="delivery-line">
            <h3>Assumptions</h3>
            <button type="button" onClick={reset}>
              Reset
            </button>
          </div>
          {assumptions.map(([k, label, units, min, max]) => (
            <label key={k}>
              <span>{label}</span>
              <input
                type="number"
                step="any"
                min={min}
                max={max}
                inputMode="decimal"
                value={inputs[k]}
                onChange={(e) => edit(k, e.target.value)}
                aria-invalid={!Number.isFinite(values[k])}
              />
              <span>{units}</span>
            </label>
          ))}
        </div>
        {result ? (
          <div>
            <div className="delivery-line">
              <h3>Plant to farm gate</h3>
              <b>Per m³</b>
            </div>
            <div className="delivery-line">
              <span>{result.powerOnly ? 'Desalination power' : 'Plant outlet · 2016'}</span>
              <a href={plantSource}>
                {result.powerOnly
                  ? money(result.electricityPerM3[0], 3) + '–' + money(result.electricityPerM3[1], 3)
                  : '$0.80–1.20'}
              </a>
            </div>
            <div className="delivery-line">
              <span>Power for lift alone</span>
              <a
                href="#pump"
                onClick={() => {
                  const method = document.getElementById('pump')
                  if (method instanceof HTMLDetailsElement) method.open = true
                }}
              >
                +{money(result.liftCost, 3)}
              </a>
            </div>
            <div className="delivery-line">
              <strong>{basis}</strong>
              <strong>
                {money(result.priceAtGate[0])}–{money(result.priceAtGate[1])}
              </strong>
            </div>
            {result.powerOnly && (
              <p role="status" className="sub">
                At {money(values.power)}/MWh, electricity alone exceeds{' '}
                {result.electricityPerM3[0] > 1.2 ? 'the entire ' : 'the low end of the '}
                <a href={plantSource}>2016 plant range of $0.80–1.20/m³</a>. Only power costs are shown.
              </p>
            )}
            <svg viewBox="0 0 462 67" aria-label={basis + ' · cost per cubic metre'} role="img">
              {result.priceAtGate.map((price, i) => {
                const scale = 325 / result.priceAtGate[1]
                return (
                  <g transform={'translate(0 ' + (3 + i * 31) + ')'} key={price}>
                    <text x="0" y="16">
                      {i ? 'Upper' : 'Lower'}
                    </text>
                    <rect x={58} width={(price - result.liftCost) * scale} height={19} fill="#296a76" />
                    <rect
                      x={58 + (price - result.liftCost) * scale}
                      width={result.liftCost * scale}
                      height={19}
                      fill="#bc7e44"
                    />
                    <text x={461} y={16} textAnchor="end">
                      {money(price, 3)}
                    </text>
                  </g>
                )
              })}
            </svg>
            <small>
              Blue · {result.powerOnly ? 'desalination power' : 'plant cost'} · Brown · extra lift power. Pipe
              construction, friction, losses and distribution are excluded.
            </small>
          </div>
        ) : (
          <p role="alert">Use positive volume, efficiency and utilisation. Check the marked inputs and their limits.</p>
        )}
      </div>
      {result && (
        <>
          <div className="earth-pair">
            <div>
              <h3>Annual electricity</h3>
              <div className="delivery-line">
                <a href={plantSource}>Desalination · 3.5–4 kWh/m³</a>
                <b>{annualEnergy(result.low, result.high)}</b>
              </div>
              <div className="delivery-line">
                <a
                  href="#pump"
                  onClick={() => {
                    const method = document.getElementById('pump')
                    if (method instanceof HTMLDetailsElement) method.open = true
                  }}
                >
                  Lift · {num(result.lift)} kWh/m³
                </a>
                <b>{annualEnergy(result.annualPump)}</b>
              </div>
              <div className="delivery-line">
                <strong>Electricity alone</strong>
                <strong>
                  {money((result.low + result.annualPump) * values.power, 1)}–
                  {money((result.high + result.annualPump) * values.power, 1)}m
                </strong>
              </div>
            </div>
            <div>
              <h3>Plant capacity</h3>
              <div className="delivery-line">
                <span>Required nameplate</span>
                <b>{productionRate(result.plant)}</b>
              </div>
              <div className="delivery-line">
                <a href={benchmark + '#page=26'}>Egypt · installed in 2022</a>
                <a href={benchmark + '#page=26'}>0.917m m³/day</a>
              </div>
              <div className="delivery-line">
                <strong>Multiple of that capacity</strong>
                <strong>{num(result.ratio)}×</strong>
              </div>
              {base != null && (
                <div className="delivery-line">
                  <a href="#plants">Volume ÷ seawater output in 2023/24 ↑</a>
                  <b title={num(values.volume * 1000, 3) + ' ÷ ' + num(base) + ' million m³'}>
                    {num((values.volume * 1000) / base, 3)}×
                  </b>
                </div>
              )}
            </div>
          </div>
          <details className="earth-method" id="pump">
            <summary>
              {basis} · {money(result.totalCost[0], 3)}–{money(result.totalCost[1], 3)}bn per year
            </summary>
            <p>
              {num(values.volume, 3)} km³ = {num(values.volume, 3)} billion m³. Divide by 365 and {values.uptime}%
              utilisation to size the plant, assuming no distribution losses. Lift and price are illustrative inputs.
              They describe no particular route.
            </p>
            <p>
              Lift electricity = 1,000 kg/m³ × 9.80665 m/s² × {num(values.head, 4)} m ÷ {num(values.efficiency, 3)}% ÷
              3.6 million joules per kWh = {num(result.lift, 4)} kWh/m³. At {money(values.power)}/MWh, the lift costs{' '}
              {money(result.annualPump * values.power, 2)} million per year.
            </p>
            <p>
              Desalination electricity by itself costs {money(result.low * values.power, 2)}–
              {money(result.high * values.power, 2)} million a year. It is already part of the plant cost. Changing the
              power price recalculates electricity and the extra lift, leaving the published 2016 plant range fixed.
            </p>
            <p>
              Full delivery cost requires a location, water specification, pipe route, pumping stations, finance,
              maintenance, environmental mitigation and brine handling. Doubling the volume here assumes identical
              plants with no site or supply constraint.
            </p>
          </details>
        </>
      )}
      <details className="earth-method">
        <summary>Drainage reuse and irrigation savings</summary>
        <p>
          Egypt reports capacity for <a href={reuse}>5.6 million m³/day at Bahr El-Baqar</a>. At full use that would
          treat 2.04 km³ of drainage water a year. Throughput depends on feedwater. It cannot be counted again as newly
          renewed water.
        </p>
        <p>
          Irrigation upgrades can reduce withdrawals. The net saving depends on how much{' '}
          <a href="https://www.fao.org/aquastat/en/overview/methodology/water-use">water would have returned</a>{' '}
          downstream. These options require comparable quality, reliability and destination before ranking by cost.
        </p>
      </details>
    </section>
  )
}
