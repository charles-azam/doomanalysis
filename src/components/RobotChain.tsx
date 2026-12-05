import { useState } from 'react'
import { ChartCard } from './ChartCard.tsx'
import { formatQuantity, formatShare, robotNeeds, type DomainId, type Input, type Need, type RobotFigures, type RobotInputs } from '../model/domain.ts'

/** The bars share one log scale, from a ten-thousandth of the reference to a thousand times it. */
const scaleMin = -4
const scaleMax = 3
const position = ({ share }: { share: number }): number => {
  const raw = (Math.log10(Math.max(share, 1e-12)) - scaleMin) / (scaleMax - scaleMin)
  return Math.min(1, Math.max(0, raw)) * 100
}
const ticks = [
  { share: 0.01, label: '1%' },
  { share: 1, label: '100%' },
  { share: 100, label: '100 times' },
]

function FactChips({ ids, numbers }: { ids: string[]; numbers: Record<string, number> }) {
  return (
    <span className="inline-flex gap-1 align-middle">
      {ids.map((id) => (
        <a key={id} href={`#fact-${id}`} className="tabular rounded px-1 text-[10px] leading-4 hover:underline" style={{ background: 'var(--pill)', color: 'var(--ink-2)' }} data-tip={`Fact ${numbers[id]}`}>
          {numbers[id]}
        </a>
      ))}
    </span>
  )
}

function Slider({ input, value, numbers, onChange }: { input: Input; value: number; numbers: Record<string, number>; onChange: (value: number) => void }) {
  const toSlider = (v: number): number => (input.log ? Math.log10(v) : v)
  const fromSlider = (v: number): number => (input.log ? Number((10 ** v).toPrecision(2)) : v)
  const shown = input.id === 'byYear' ? String(value) : `${formatQuantity({ value: value })}${input.unit ? ` ${input.unit}` : ''}`
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={`input-${input.id}`} className="text-sm">
          {input.label}
        </label>
        <span className="tabular text-sm font-semibold">{shown}</span>
      </div>
      <input
        id={`input-${input.id}`}
        type="range"
        className="w-full"
        style={{ accentColor: '#0b0b0b' }}
        min={toSlider(input.min)}
        max={toSlider(input.max)}
        step={input.step}
        value={toSlider(value)}
        onChange={(event) => onChange(fromSlider(Number(event.target.value)))}
      />
      <div className="flex flex-wrap items-center gap-1.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
        {input.marks.map((mark) => (
          <button key={mark.label} type="button" className="pill pill-solo !px-2 !py-0.5 !text-xs" aria-pressed={Math.abs(value - mark.value) < 1e-9 * Math.max(1, mark.value)} onClick={() => onChange(mark.value)}>
            {mark.label}
          </button>
        ))}
        <span>{input.basis}</span>
        <FactChips ids={input.factIds} numbers={numbers} />
      </div>
    </div>
  )
}

function NeedRow({ need, color, domainName, numbers }: { need: Need; color: string; domainName: string | undefined; numbers: Record<string, number> }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{need.title}</span>
        {domainName && (
          <span className="rounded px-1.5 text-[11px] leading-5" style={{ background: 'var(--pill)', color: 'var(--ink-2)' }} data-tip={`Supplied by ${domainName}`}>
            from {domainName}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="tabular text-2xl font-semibold">
          {formatQuantity({ value: need.value })} <span className="text-sm font-normal">{need.unit}</span>
        </span>
        <span className="text-sm" style={{ color: 'var(--ink-2)' }}>
          {formatShare({ share: need.share })} {need.referenceLabel}
        </span>
      </div>
      <div className="relative h-3 rounded-sm" style={{ background: 'var(--pill)' }} data-tip={`${formatShare({ share: need.share })} ${need.referenceLabel}`}>
        <div className="h-full rounded-sm" style={{ width: `${position({ share: need.share })}%`, background: color }} />
        {ticks.map((tick) => (
          <span key={tick.label} className="absolute top-[-3px] h-[18px]" style={{ left: `${position({ share: tick.share })}%`, width: tick.share === 1 ? 2 : 1, background: tick.share === 1 ? '#0b0b0b' : 'var(--ink-muted)' }} />
        ))}
      </div>
      <div className="relative h-3 text-[10px]" style={{ color: 'var(--ink-muted)' }}>
        {ticks.map((tick) => (
          <span key={tick.label} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${position({ share: tick.share })}%` }}>
            {tick.label}
          </span>
        ))}
      </div>
      <p className="tabular text-xs" style={{ color: 'var(--ink-muted)' }}>
        {need.working} <FactChips ids={need.factIds} numbers={numbers} />
      </p>
    </div>
  )
}

/** Sliders on the left, the arithmetic on the right. Every figure links to the fact it comes from. */
export function RobotChain({
  inputs,
  figures,
  defaults,
  factNumbers,
  domainNames,
  domainColors,
}: {
  inputs: Input[]
  figures: RobotFigures
  defaults: RobotInputs
  factNumbers: Record<string, number>
  domainNames: Record<DomainId, string>
  domainColors: Record<DomainId, string>
}) {
  const [values, setValues] = useState<RobotInputs>(defaults)
  const needs = robotNeeds({ inputs: values, figures: figures })
  const valueOf = (id: string): number => values[id as keyof RobotInputs]
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
      <ChartCard title="Assumptions" subtitle="Five values, yours to set · each starts from a numbered fact below" color="#0b0b0b">
        <div className="flex flex-col gap-5">
          {inputs.map((input) => (
            <Slider key={input.id} input={input} value={valueOf(input.id)} numbers={factNumbers} onChange={(value) => setValues({ ...values, [input.id]: value })} />
          ))}
          <button type="button" className="pill pill-solo self-start !text-xs" onClick={() => setValues(defaults)}>
            Reset
          </button>
        </div>
      </ChartCard>
      <ChartCard title="What it takes" subtitle="Against what the world makes today, log scale · the black line is 100%" color={domainColors.robots}>
        <div className="flex flex-col gap-6">
          {needs.map((need) => (
            <NeedRow key={need.id} need={need} color={domainColors[need.domain ?? 'robots']} domainName={need.domain ? domainNames[need.domain] : undefined} numbers={factNumbers} />
          ))}
        </div>
      </ChartCard>
    </div>
  )
}
