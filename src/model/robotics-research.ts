import { firstNineMonths, target } from '../data/robotics.ts'
import { fleetAt, requiredGrowth } from './robotics.ts'

// Round the nine-month pace to one significant digit. This is a scenario, not an annual observation.
const units = Math.round(firstNineMonths * 12 / 9 / 10_000) * 10_000
export const currentScale = { base: { year: 2026, units }, end: 2050, life: 10 }
export const threshold = requiredGrowth({ ...currentScale, target })
export const projections = [0.2, 0.3, 0.4, threshold].map((growth) => ({
  growth,
  fleet2035: fleetAt({ ...currentScale, end: 2035, growth }).fleet,
  fleet2050: fleetAt({ ...currentScale, growth }).fleet,
  shipped2050: fleetAt({ ...currentScale, growth }).shipped,
}))

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
export const rows = projections.map(({ growth, fleet2035, fleet2050, shipped2050 }) => ({
  growth: growth === threshold ? `≈${(growth * 100).toFixed(1)}%` : `${growth * 100}%`,
  early: compact.format(fleet2035),
  late: compact.format(fleet2050),
  annual: compact.format(shipped2050),
}))

// Illustrations only. No path is assigned a likelihood. Keep shift output separate from single-task success.
export const assumptions = {
  ...currentScale,
  initialGrowth: 0.30,
  siYear: 2035,
  factoryYear: 2040,
  shiftHours: 8,
  shiftsPerYear: 250,
  workingShare: 0.5,
  averageGridKW: 0.5,
  hourlyValueUSD: 20,
  // ILO Employment and Social Trends 2026, overview. Both inputs are rounded.
  informalWorkers: 2.1e9,
  informalShare: 0.577,
}

export const paths = [
  { id: 'stall', label: 'Stalled', si: false, growthAfter2035: 0, growthAfter2040: 0, hours2040: 2, hours2050: 2 },
  { id: 'steady', label: 'Steady gains', si: false, growthAfter2035: 0.3, growthAfter2040: 0.3, hours2040: 3, hours2050: 4 },
  { id: 'software', label: 'SI only', si: true, growthAfter2035: 0.3, growthAfter2040: 0.3, hours2040: 5, hours2050: 7 },
  { id: 'factories', label: 'SI + factories', si: true, growthAfter2035: 0.3, growthAfter2040: 0.5, hours2040: 5, hours2050: 7 },
] as const

export const method = [
  'Illustrations only. SI means superintelligence from 2035. Neither the starting capability nor any future point is measured.',
  'Use the same eight-hour mix of picking, packing and loading in every year. Count only accepted work completed unaided, timed at human pace. Cap credit at eight hours.',
  'Interpolate linearly between assumed hours per shift in 2026, 2035, 2040 and 2050. SI speeds up learning new tasks and recovery from mistakes. Only the last case adds faster factory expansion after 2040.',
  '2050 software scenario. Start with four productive hours out of eight. Assume new item handling recovers two hours, and fault recovery adds another hour. One hour remains lost. These assumptions are independent of the ability index.',
  'Annual shipments compound at 30% through 2035. Each later rate starts the year after its named boundary. The fleet sums up to ten shipment cohorts starting in 2026. Each year uses the same average skill across all vintages.',
  'Half of the year-end fleet works 250 shifts per year. Annual capacity = working fleet × 250 × unaided hours. Divide by 2,000 hours per work year. These are annualised gross equivalents. Jobs, demand and the distribution of gains are outside the calculation.',
  'World scale = work years divided by approximately 3.64 billion people employed in 2025, inferred from the ILO estimate of 2.1 billion informal workers at 57.7% of employment. This is a fixed headcount comparison.',
  'Electricity = working fleet × 2,000 scheduled hours × 0.5 kW at the wall. Excludes manufacturing, training and the rest of the fleet. Gross value per working robot = unaided hours × 250 × $20 per hour before equipment, energy and support costs.',
]

type Path = typeof paths[number]
export function workSeries({ path }: { path: Path }) {
  const a = assumptions
  const knots = [
    { year: a.base.year, hours: 0.5 }, { year: a.siYear, hours: 2 },
    { year: a.factoryYear, hours: path.hours2040 }, { year: a.end, hours: path.hours2050 },
  ]
  let shipped = a.base.units
  const shipments: number[] = []
  const years = Array.from({ length: a.end - a.base.year + 1 }, (_, index) => {
    const year = a.base.year + index
    const growth = year <= a.siYear ? a.initialGrowth : year <= a.factoryYear ? path.growthAfter2035 : path.growthAfter2040
    if (index) shipped *= 1 + growth
    shipments.push(shipped)
    const fleet = shipments.slice(-a.life).reduce((sum, units) => sum + units, 0)
    const right = knots.findIndex((point) => point.year >= year)
    const from = knots[Math.max(right - 1, 0)]
    const to = knots[right]
    const hours = index ? from.hours + (to.hours - from.hours) * (year - from.year) / (to.year - from.year) : from.hours
    const working = fleet * a.workingShare
    const annualHours = working * a.shiftsPerYear * hours
    const workYears = annualHours / (a.shiftHours * a.shiftsPerYear)
    return {
      year, shipped, fleet, hours, working, annualHours, workYears,
      worldShare: workYears / (a.informalWorkers / a.informalShare),
      electricityTWh: working * a.shiftsPerYear * a.shiftHours * a.averageGridKW / 1e9,
      grossValueUSD: hours * a.shiftsPerYear * a.hourlyValueUSD,
    }
  })
  return { ...path, knots, years, last: years[years.length - 1] }
}

export const scenarios = paths.map((path) => workSeries({ path }))
export const scaleTest = {
  target, threshold, shipped: projections[projections.length - 1].shipped2050,
  motorsPerUnit: [23, 43], assumedMagnetGramsPerMotor: 10,
}
export const requirements = scaleTest.motorsPerUnit.map((count) => ({
  motors: count * scaleTest.shipped,
  magnetTonnes: count * scaleTest.shipped * scaleTest.assumedMagnetGramsPerMotor / 1e6,
}))

export const outcomes = scenarios.map(({ id, label, growthAfter2035, growthAfter2040, last }) => ({
  id, label, growth: growthAfter2035 === growthAfter2040 ? growthAfter2035 * 100 + '%' : growthAfter2035 * 100 + '% → ' + growthAfter2040 * 100 + '%',
  fleet: compact.format(last.fleet), hours: last.hours + ' h', workYears: compact.format(last.workYears),
  world: (last.worldShare * 100).toPrecision(2) + '%', electricity: last.electricityTWh.toPrecision(3),
  value: '$' + compact.format(last.grossValueUSD),
}))

// Fixed demand. In this example all robots work. Charge human support against the gross time saved.
export const warehouse = { workers: 100, robots: 20, shiftsPerWeek: 5, supportHoursPerShift: 1 }
export const siteCases = [scenarios[0], scenarios[2]].map(({ hours2050 }) => {
  const netPerShift = hours2050 - warehouse.supportHoursPerShift
  const weeklyHours = netPerShift * warehouse.robots * warehouse.shiftsPerWeek
  return {
    hours2050, netPerShift, weeklyHours, hoursPerWorker: weeklyHours / warehouse.workers,
    positions: weeklyHours / (assumptions.shiftHours * warehouse.shiftsPerWeek),
    labourBudgetUSD: netPerShift * assumptions.shiftsPerYear * assumptions.hourlyValueUSD,
  }
})
