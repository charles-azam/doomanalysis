import { scaleTest } from './robotics-research.ts'

// Independent design examples. Each result uses the same annual production scenario.
const annual = 100_000_000
const motors = scaleTest.motorsPerUnit.map(count => count * annual)
const magnetTonnes = motors.map(count => count * scaleTest.assumedMagnetGramsPerMotor / 1e6)
const packWh = 2300
const cellGWh = annual * packWh / 1e9
const capacityFloorGWh = 4000

export const supplyStress = {
  annual, motors, magnetTonnes, cellGWh, packKWh: packWh / 1000, capacityFloorGWh,
  capacityShareBelowPercent: 100 * cellGWh / capacityFloorGWh,
  gramsPerMotor: scaleTest.assumedMagnetGramsPerMotor,
  motorsPerUnit: scaleTest.motorsPerUnit,
  scope: 'Hypothetical annual production. Independent examples from different robots, one pack each. Excludes spares and manufacturing losses. Nameplate capacity includes other applications and says nothing about spare capacity.',
}
