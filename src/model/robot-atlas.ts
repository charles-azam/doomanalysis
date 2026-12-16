import { milestones } from '../data/robot-atlas.ts'
import { scenarios, scaleTest } from './robotics-research.ts'

const present = milestones[milestones.length - 1]
export const skillPaths = scenarios.slice(0, 3).map(({ id, label, years }) => ({
  id, label: id === 'software' ? 'Both SI paths' : label,
  points: years.map(({ year, hours }) => ({ year, hours, score: present.score + (hours - 0.5) * 8 })),
}))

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
