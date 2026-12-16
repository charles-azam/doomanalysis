import { ability, futureTests, milestones } from '../data/robot-atlas.ts'
import { scaleTest } from './robotics-research.ts'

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
