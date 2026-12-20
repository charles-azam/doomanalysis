import { firstHalf, firstNineMonths, market, quarterOver, target } from '../data/robotics.ts'
import { fleetAt, requiredGrowth } from './robotics.ts'

// H1 and Q3 are shares of different shipment totals. The change is in percentage points.
export const shipmentComparison = market.map(maker => {
  const approxUnits = Number((quarterOver * maker.share / 100).toPrecision(2))
  const prior = firstHalf.shares[maker.name]
  if (!prior) return { ...maker, approxUnits, prior: '—', start: null, change: '—' }
  const difference = Number((maker.share - prior.value).toFixed(1))
  const qualifier = prior.qualifier === '>' ? '<' : prior.qualifier
  const sign = difference === 0 ? '' : difference > 0 ? '+' : '−'
  const change = qualifier + sign + (difference === 0 ? '0' : Math.abs(difference).toFixed(1))
  return { ...maker, approxUnits, prior: prior.qualifier + prior.value + '%', start: prior.value, change }
})

export const shipmentMethod = 'Q3 share × ' + quarterOver.toLocaleString('en-US') + ' units, rounded to two significant digits. The actual total was higher. Figures cover all models per maker.'

// Round the nine-month pace to one significant digit. This is a scenario, not an annual observation.
const units = Math.round(firstNineMonths * 12 / 9 / 10_000) * 10_000
export const currentScale = { base: { year: 2026, units }, end: 2050, life: 10 }
export const threshold = requiredGrowth({ ...currentScale, target })
// Keep the download's array format for the single, target-derived trajectory.
export const projections = [threshold].map((growth) => ({
  growth,
  fleet2035: fleetAt({ ...currentScale, end: 2035, growth }).fleet,
  fleet2050: fleetAt({ ...currentScale, growth }).fleet,
  shipped2050: fleetAt({ ...currentScale, growth }).shipped,
}))

export const fleetSeries = projections.map(({ growth }) => ({
  growth,
  years: Array.from({ length: currentScale.end - currentScale.base.year + 1 }, (_, index) => {
    const year = currentScale.base.year + index
    return { year, ...fleetAt({ ...currentScale, growth, end: year }) }
  }),
}))

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
export const rows = projections.map(({ growth, fleet2035, fleet2050, shipped2050 }) => ({
  growth: `≈${(growth * 100).toFixed(1)}%`,
  early: compact.format(fleet2035),
  late: compact.format(fleet2050),
  annual: compact.format(shipped2050),
}))

export const scaleTest = {
  target, threshold, shipped: projections[projections.length - 1].shipped2050,
  motorsPerUnit: [23, 43], assumedMagnetGramsPerMotor: 10,
}
export const requirements = scaleTest.motorsPerUnit.map((count) => ({
  motors: count * scaleTest.shipped,
  magnetTonnes: count * scaleTest.shipped * scaleTest.assumedMagnetGramsPerMotor / 1e6,
}))
