import { ability, futureTests, milestones } from '../data/robot-atlas.ts'
import { scaleTest, scenarios, assumptions } from './robotics-research.ts'

const present = milestones[milestones.length - 1]
export const skillPaths = ([
  { id: 'stall', label: 'Stall' }, { id: 'steady', label: 'Steady' }, { id: 'software', label: 'With SI' },
] as const).map(({ id, label }, i) => ({
  id, label,
  points: [
    { year: present.year, score: present.score, grades: present.grades },
    ...futureTests.map(({ year, grades }) => ({ year, score: ability({ grades: grades[i] }), grades: grades[i] })),
  ],
}))
const midpoint = milestones.find(({year}) => year === 2011)!
export const pace = [[milestones[0], midpoint], [midpoint, present]].map(([start, end]) => {
  return { from: start.year, to: end.year, gain: end.score - start.score, perYear: (end.score - start.score) / (end.year - start.year) }
})

// A target for a hypothetical line. DeepMind did not report first-pass yield or reset counts.
const attempts = 1000
const successPercent = 96
const misses = attempts * (100 - successPercent) / 100
const allowedResets = 1
export const recoveryTest = {
  source: 'gemini', successPercent, attempts, misses, allowedResets,
  recoveries: misses - allowedResets, recoveryPercent: 100 * (misses - allowedResets) / misses,
  assumption: 'DeepMind reports overall success for Apollo 2 packing brackets. Suppose a new line achieves that rate on first attempts. Each miss needs either automatic recovery or one human reset. Count retry time against output.',
}

export const finger = {
  assumedForceN: 10, reachMm: 50, momentArmMm: 5, motorDiameterMm: 10,
  continuousMilliNm: 1.83, stallMilliNm: 18.4, motorSource: 'ecx',
  scope: 'One stationary joint, perpendicular fingertip force, ideal transmission. Ignore finger mass, opposing tension and losses. The motor is a size example only.',
}
const requiredMilliNm = finger.assumedForceN * finger.reachMm
export const fingerLoad = {
  requiredMilliNm,
  idealReduction: requiredMilliNm / finger.continuousMilliNm,
  netTensionN: requiredMilliNm / finger.momentArmMm,
}
export const carInputs = {
  year: 2025, cars: 78_700_000, vehicles: 96_400_000,
  model3Kg: 1760, figureKg: 61, toyotaSeconds: 60, figureSeconds: 3600,
}
export const comparisons = {
  massRatio: carInputs.model3Kg / carInputs.figureKg,
  cadenceRatio: carInputs.toyotaSeconds / carInputs.figureSeconds,
  annualRatio: scaleTest.shipped / carInputs.cars,
  rates: [2, 1, 0.5, 0.25].map((effort) => ({
    effort, robotsPerCar: 1 / effort, annual: carInputs.cars / effort,
  })),
}
export const productionMethod = [
  'ACEA puts global car production at 78.7 million in 2025. OICA reports 96.4 million motor vehicles overall. These are separate series with different scopes.',
  'Compare a Tesla Model 3 Standard RWD maximum curb mass in the China manual with Figure 03. Mass is a material-handling comparison only. Compare Toyota Texas and Figure BotQ by time between completions. Different production lines use different numbers of stations and workers.',
  'Hold total direct factory labour hours equal to one year of global car production. Divide car volume by assumed robot hours relative to car hours. This is a sensitivity test. Verified like-for-like labour hours are missing. It assumes equipped factories and unconstrained parts.',
]
export const mechanics = {
  loadKg: 5, gravity: 9.81, reaches: [0.2, 0.6],
  assumedJointYield: 0.99, independentJoints: 30,
  equations: 'Static torque = payload mass × gravity × horizontal reach. Excludes the arm itself, acceleration and transmission losses. Holding torque at a fixed ratio is proportional to current. Winding heat at fixed resistance scales with current squared.',
}
export const torque = mechanics.reaches.map((reach) => mechanics.loadKg * mechanics.gravity * reach)
export const jointSetYield = mechanics.assumedJointYield ** mechanics.independentJoints

// Assumptions for comparable, reproducible engineering tests. The examples describe different machines.
const shift = assumptions.shiftHours
const packWh = 2300
const ratedHours = 5
const averageW = packWh / ratedHours
const reachMm = 600
const twistDegrees = 0.1
const tuningPercent = 95
const steps = 20
export const stressInputs = { packWh, ratedHours, reachMm, twistDegrees, tuningPercent, steps, shift }
export const engineeringTests = [
  { id: 'power', name: 'Endurance', fact: 'Figure • 2.3 kWh, 5 h claimed', source: 'pack',
    result: (averageW * shift / 1000).toFixed(2) + ' kWh',
    math: '2,300 Wh ÷ 5 h = ' + averageW + ' W. At constant draw, an eight-hour shift needs 60% more usable energy.',
    fix: 'Adding cells adds mass. Test lighter packs or automatic swaps on the same route, including time lost at the dock.' },
  { id: 'compute', name: 'Onboard inference', fact: 'Jetson AGX Thor • 40–130 W', source: 'thorSpec',
    result: ((130-40)*shift/1000).toFixed(2) + ' kWh',
    math: 'Moving from 40 W to 130 W adds 90 W × 8 h per shift. The heat must leave the enclosure.',
    fix: 'Run a small controller continuously and call a larger model for planning. Compare reaction time after the computer warms up.' },
  { id: 'vision', name: 'A moving target', fact: 'Figure 03 • lower camera latency', source: 'figure',
    result: '50 mm → 10 mm',
    math: 'At 1 m/s an object travels 50 mm in 50 ms. A 10 ms sensing-to-motion delay leaves 10 mm of travel. Both delays are assumptions.',
    fix: 'A faster camera only shortens part of the delay. Timestamp each image, predict contact and measure where the gripper actually lands.' },
  { id: 'gears', name: 'Tool alignment', fact: 'Harmonic Drive • miniature gears', source: 'mini',
    result: (reachMm*Math.sin(twistDegrees*Math.PI/180)).toFixed(2) + ' mm',
    math: 'Assume a loaded joint twists 0.1°. At 600 mm reach, sideways error = 600 × sin(0.1°). This alone exceeds a 0.5 mm tolerance.',
    fix: 'The motor can reach its target while the tool misses. Measure the output under load and correct with vision or contact force.' },
  { id: 'model', name: 'Long sequences', fact: 'NVIDIA • 95% across adapted tasks', source: 'gr2',
    result: (100*(tuningPercent/100)**steps).toFixed(0) + '%',
    math: 'Suppose each of 20 independent steps succeeds 95% of the time. Without retries, 0.95²⁰ ≈ 36% of sequences finish. NVIDIA measured whole tasks.',
    fix: 'Detect a failed step, undo it and resume. Test uninterrupted runs because persistent faults can defeat every retry.' },
  { id: 'assembly', name: 'Factory yield', fact: 'Figure • over 80% first pass', source: 'botq',
    result: 'Up to 25% more',
    math: 'Start at an assumed 80 good units per 100 first passes. Even perfect yield only raises that to 100 ÷ 80 = 1.25× at fixed starts.',
    fix: 'Inspect earlier to cut rework. Sustained growth beyond this limit requires more starts, faster stations or parallel lines.' },
] as const

export const offers = [
  { product: 'Unitree G1', price: '$13,500', scope: 'Base hardware. Unitree quotes the programmable EDU version separately.', source: 'g1Price' },
  { product: '1X NEO', price: '$20,000', scope: 'Early access ownership. A separate subscription lists at $499/month. The offer includes scheduled Expert Mode.', source: 'neo' },
] as const
export const costInputs = {
  installedUSD: 50_000, lifeYears: 10, fixedUSD: 5_000, supportHours: 1, supportUSD: 20,
  gridKW: assumptions.averageGridKW, electricityUSD: 0.15, shifts: assumptions.shiftsPerYear, shiftHours: shift,
}
const c = costInputs
const annualCost = c.installedUSD / c.lifeYears + c.fixedUSD +
  c.shifts * (c.supportHours * c.supportUSD + c.gridKW * c.shiftHours * c.electricityUSD)
export const usefulCost = scenarios.slice(0,3).map(({ label, hours2050 }) => ({
  label, hours2050, annualCost, perHour: annualCost / (hours2050 * c.shifts),
}))
export const costMethod = 'Illustrative 2050 warehouse in constant US dollars. Annual cost = $50,000 installed ÷ 10 years + $5,000 service and software + 250 shifts × (1 support hour × $20 + 8 h × 0.5 kW × $0.15/kWh). Divide by accepted human-equivalent hours. Excludes finance and resale. Hold costs fixed to isolate skill.'
export const lineExample = 'Suppose final testing takes 60 minutes. One bay clears one robot per hour. With staggered starts, 60 identical bays clear one per minute after filling, provided every other stage keeps up. Test time per robot stays the same.'
