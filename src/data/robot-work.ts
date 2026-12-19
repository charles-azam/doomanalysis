import type { PartId } from './robot-atlas.ts'
import type { deployments } from './robotics.ts'

type TaskId = typeof deployments[number]['id']
export type Task = {
  unit: string; plural: string; batch: number; acceptance: string
  hardware: PartId; software: PartId; improvement: string; verify: string
  handlingSeconds: number; missedPercent: number; resetMinutes: number
  windowSeconds: number; otherSeconds: number; target: number
}

// Hypothetical station designs. Only the three-part fixture and its 37 s / 84 s timing
// come from Figure. A zero window means the example has no external line constraint.
export const tasks = {
  sheet: {
    unit: 'part', plural: 'parts', batch: 3, acceptance: 'All three parts correctly seated on the welding fixture.',
    hardware: 'wrist', software: 'control',
    improvement: 'Use recorded placement errors to train a correction before releasing the part. Faster wrists stop helping once loading fits inside the line’s window.',
    verify: 'Log all three placements, line stops and resets for 30 shifts. Count only loads that pass fixture inspection.',
    handlingSeconds: 50, missedPercent: 6, resetMinutes: 5, windowSeconds: 37, otherSeconds: 84 - 37, target: 900,
  },
  tote: {
    unit: 'bin', plural: 'bins', batch: 1, acceptance: 'One bin delivered upright to the correct conveyor.',
    hardware: 'power', software: 'vision',
    improvement: 'Learn to approach bins arriving off-centre. Faster recognition cannot remove the walk back or recharge the pack.',
    verify: 'Hold route length and load fixed. Report bins per scheduled hour, including charging, empty returns and blocked aisles.',
    handlingSeconds: 45, missedPercent: 4, resetMinutes: 3, windowSeconds: 0, otherSeconds: 0, target: 700,
  },
  bracket: {
    unit: 'bracket', plural: 'brackets', batch: 1, acceptance: 'One bracket placed in the right slot and orientation.',
    hardware: 'hands', software: 'model',
    improvement: 'Check the slot after each placement. A model that detects a miss can retry locally. Slipping fingers still limit each attempt.',
    verify: 'Hold the bin mix fixed. Count accepted sequences and all retries, including resets by remote operators.',
    handlingSeconds: 25, missedPercent: 8, resetMinutes: 3, windowSeconds: 0, otherSeconds: 0, target: 1200,
  },
  board: {
    unit: 'board', plural: 'boards', batch: 1, acceptance: 'One pre-cut board carried, aligned and secured to inspection standard. Cutting and finishing excluded.',
    hardware: 'motors', software: 'vision',
    improvement: 'Infer stud and tool positions without markers. Motor heating, panel damage and bracing under load still need physical tests.',
    verify: 'Change wall layout and tool positions. Log setup labour, rework and accepted boards per shift at the same board size and weight.',
    handlingSeconds: 900, missedPercent: 15, resetMinutes: 15, windowSeconds: 0, otherSeconds: 0, target: 32,
  },
} as const satisfies Record<TaskId, Task>

export const shiftInputs = {
  start: 2026, end: 2050, shiftHours: 8, shifts: 250, offlineMinutes: 90,
  installedUSD: 50_000, lifeYears: 10, serviceUSD: 5_000,
  powerKW: 0.5, electricityUSD: 0.15, supportUSD: 20, supervisionMinutes: 15,
  initialManualFraction: 0.75, minimumManualFraction: 0.05,
}

// Each rate acts on a separate physical quantity. More AI progress alone never
// increases motor speed, availability, power supply or the number of machines.
export const paths = [
  { id: 'steady', label: 'Gradual', errorYears: 16, hardwareYears: 48 },
  { id: 'software', label: 'Faster AI', errorYears: 6, hardwareYears: 48 },
  { id: 'combined', label: 'AI + hardware', errorYears: 6, hardwareYears: 24 },
] as const

export const shiftMethod = [
  'These are sensitivity tests for a hypothetical station. No producer supplied the starting speeds, miss rates, reset times, costs or rates of improvement. The published results establish that the task has been attempted. They do not calibrate the curves.',
  'Use one robot for eight scheduled hours with continuous demand. A failed attempt loses the whole batch and consumes a full cycle. A local retry needs another cycle. A human reset also stops the station for the stated time. No person finishes a unit for the robot.',
  'Expected attempts = available seconds ÷ (cycle seconds + miss fraction × manual fraction × reset seconds). Accepted units = attempts × (1 − miss fraction) × units per batch. This long-run average allows fractional batches and excludes end-of-shift effects.',
  'For sheet metal, Figure specified three parts, 37 seconds for loading and 84 seconds overall. Assume 47 seconds outside loading, no credit for finishing early and a delay if loading overruns. Other tasks assume no external wait.',
  'AI reduces misses per attempt and the share of misses requiring help. Start at 75% manual recovery. Halve the gap to a 5% floor and halve the miss rate every 16 or 6 years. Hardware halves handling time and scheduled downtime every 48 or 24 years. Multiply each starting quantity by 2^(−elapsed years ÷ halving time). These rates are assumptions, not fitted trends.',
  'A planning target is a chosen number of accepted units per shift. The crossing is the first whole year the mean reaches it. No path assumes a date for superintelligence. Better research tools could speed up learning without improving motors or charging.',
  'Per shift in constant US dollars, charge ($50,000 installed ÷ 10 years + $5,000 annual service) ÷ 250 shifts, plus 8 h × 0.5 kW × $0.15/kWh. Charge $20/h for 15 minutes of oversight plus time resetting the machine. Divide by accepted units. Excludes materials, financing, building costs, scrap and losses elsewhere on the line.',
  'Break-even minutes = cost per unit ÷ $20/h × 60. Compare with measured human-only minutes for the same accepted work. A result below this threshold favours manual work on the included costs. The calculation does not establish a staffing change.',
  'Zero misses removes all retries and resets from the 2050 Faster AI station. Keep its handling time, downtime and supervision fixed. Maximum downtime at target = 480 minutes − target × cycle seconds ÷ (batch size × 60). This bound applies only to error reduction on that machine.',
  'Rank the limits by extra accepted units at the same station when only one input improves by 20%. The tests cut handling time, missed attempts, time offline or the fraction of failures requiring a person. Gains overlap and cannot be added.',
]
