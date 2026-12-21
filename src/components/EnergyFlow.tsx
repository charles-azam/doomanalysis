import { useState } from 'react'
import { balanceBands, formatEnergy as fmt, unSource, type Reading } from '../model/energy.ts'

export function EnergyFlow({ world }: { world: Reading }) {
  const { sources, uses } = balanceBands(world)
  const total = world.supply!
  const [focus, set] = useState('')
  const active = [...sources, ...uses].find((r) => r[0] === focus)
  // Each ribbon meets the pool at its proportional height. Separate labels remain legible for tiny flows.
  function side(rows: typeof sources, left: boolean) {
    let sum = 0
    return rows.map(([name, value], i) => {
      const h = (value / total) * 235
      const start = left ? 0 : 600,
        mid = left ? 290 : 310
      const a = sum + 14 + i * (111 / (rows.length - 1)),
        b = sum + 64
      sum += h
      const x = (start + mid) / 2
      const path = `M${start} ${a} C${x} ${a} ${x} ${b} ${mid} ${b} v${h} C${x} ${b + h} ${x} ${a + h} ${start} ${a + h} Z`
      return (
        <g key={name} onMouseEnter={() => set(name)} onClick={() => set(name)} opacity={focus && focus !== name ? 0.45 : 1}>
          <path
            d={path}
            fill={
              left
                ? ['#34584f', '#47766a', '#69968a', '#8db1a4', '#aac5bc', '#bfd1cc'][i]
                : i < 5
                  ? ['#366f63', '#508678', '#75a495', '#93b3a9', '#adc4bc'][i]
                  : ['#b28b54', '#d4b68d', '#85642f'][i - 5]
            }
          >
            <title>{name + ' · ' + fmt(value / 1e6, 'EJ')}</title>
          </path>
        </g>
      )
    })
  }
  function labels(rows: typeof sources) {
    let sum = 0
    return (
      <div>
        {rows.map(([name, v], i) => {
          const h = (v / total) * 235
          const pos = (sum + h / 2 + 14 + (i * 111) / (rows.length - 1)) / 374
          sum += h
          return (
            <button
              style={{ top: pos * 100 + '%' }}
              type="button"
              key={name}
              onFocus={() => set(name)}
              onBlur={() => set('')}
              onMouseEnter={() => set(name)}
              onClick={() => set(name)}
              aria-pressed={name === focus}
            >
              <span>{name}</span>
              <b>{fmt(v / 1e6)}</b>
            </button>
          )
        })}
      </div>
    )
  }
  return (
    <section className="energy-flow" onMouseLeave={() => set('')}>
      <div className="en-line">
        <h2>World energy balance</h2>
        <a href={unSource}>UN Statistics · 2024 ↗</a>
      </div>
      <div className="en-line sub">
        <span>Supply · {fmt(total / 1e6, 'EJ')}</span>
        <span>Final consumption · {fmt(world.final! / 1e6, 'EJ')}</span>
      </div>
      <div className="flow-chart">
        {labels(sources)}
        <svg
          viewBox="0 0 600 374"
          preserveAspectRatio="none"
          role="img"
          aria-label="World supply by source and disposition, in exajoules"
        >
          {side(sources, true)}
          {side(uses, false)}
          <rect x="290" y="64" width="20" height="235" fill="#294e48" />
        </svg>
        {labels(uses)}
      </div>
      <div className="flow-note">
        {active ? (
          <>
            <a href={unSource}>
              {active[0]} · {fmt(active[1] / 1e6, 'EJ')} · {fmt((active[1] * 100) / total, '%')}
            </a>{' '}
            &ensp;{active[2]}
          </>
        ) : (
          <>
            {fmt((world.final! - world.materials!) / 1e6, 'EJ')} used for energy · {fmt(world.materials! / 1e6, 'EJ')} used
            for materials
          </>
        )}{' '}
        &ensp; <a href="/industries/oil/">Oil in detail →</a>
      </div>
    </section>
  )
}
