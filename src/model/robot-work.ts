import { deployments } from '../data/robotics.ts'
import { paths, shiftInputs as inputs, tasks, type Task } from '../data/robot-work.ts'

const electricity = inputs.shiftHours * inputs.powerKW * inputs.electricityUSD
function annualCost({ installedUSD }: { installedUSD: number }) {
  return installedUSD / inputs.lifeYears + inputs.serviceUSD + electricity * inputs.shifts
}

export const labourThreshold = {
  basis: 'Annual human hours saved at equal output and quality, after subtracting human supervision, resets and rework. Value all hours at the same labour cost. These are hypothetical costs. No staffing change is assumed.',
  rows: [20_000, inputs.installedUSD, 100_000].map(installedUSD => {
    const annualUSD = annualCost({ installedUSD })
    return { installedUSD, annualUSD, rates: [10, inputs.supportUSD, 40].map(hourlyUSD => ({
      hourlyUSD, netHours: annualUSD / hourlyUSD,
    })) }
  }),
}

type Settings = {
  handlingSeconds: number; offlineMinutes: number; miss: number; manual: number
}

export function station({ task, settings }: { task: Task; settings: Settings }) {
  const { handlingSeconds, offlineMinutes, miss, manual } = settings
  const cycle = task.otherSeconds + Math.max(task.windowSeconds, handlingSeconds)
  const available = inputs.shiftHours * 60 - offlineMinutes
  const attempts = available * 60 / (cycle + miss * manual * task.resetMinutes * 60)
  const units = attempts * (1 - miss) * task.batch
  const stops = attempts * miss * manual
  const humanMinutes = inputs.supervisionMinutes + stops * task.resetMinutes
  const costUSD = annualCost(inputs) / inputs.shifts + humanMinutes * inputs.supportUSD / 60
  const costPerUnit = costUSD / units
  return { settings, cycle, available, attempts, units, stops, humanMinutes, costUSD, costPerUnit,
    breakEvenMinutes: costPerUnit * 60 / inputs.supportUSD }
}

function project({ task, path }: { task: Task; path: typeof paths[number] }) {
  const years = Array.from({ length: inputs.end - inputs.start + 1 }, (_, elapsed) => {
    const software = 2 ** (-elapsed / path.errorYears)
    const hardware = 2 ** (-elapsed / path.hardwareYears)
    const settings = {
      handlingSeconds: task.handlingSeconds * hardware,
      offlineMinutes: inputs.offlineMinutes * hardware,
      miss: task.missedPercent / 100 * software,
      manual: inputs.minimumManualFraction + (inputs.initialManualFraction - inputs.minimumManualFraction) * software,
    }
    return { year: inputs.start + elapsed, ...station({ task, settings }) }
  })
  return { ...path, years, firstYear: years.find(row => row.units >= task.target)?.year ?? null }
}

const limits = [
  ['handlingSeconds', 'Handling time'], ['offlineMinutes', 'Downtime'],
  ['miss', 'Miss rate'], ['manual', 'Share needing help'],
] as const

export const studies = deployments.map(deployment => {
  const task = tasks[deployment.id]
  const series = paths.map(path => project({ task, path }))
  const baseline = series.find(path => path.id === 'software')!.years.at(-1)!
  const ranked = limits.map(([key, label]) => {
    const settings = { ...baseline.settings, [key]: baseline.settings[key] * 0.8 }
    const gain = station({ task, settings }).units - baseline.units
    return { key, label, gain }
  }).sort((a, b) => b.gain - a.gain)
  // Hold the 2050 Faster AI machine fixed. Only eliminate misses and their resets.
  const faultless = station({ task, settings: { ...baseline.settings, miss: 0 } })
  const ceiling = {
    units: faultless.units, extra: faultless.units - baseline.units,
    maxOfflineMinutes: inputs.shiftHours * 60 - task.target * faultless.cycle / (task.batch * 60),
    meetsTarget: faultless.units >= task.target,
  }
  return { deployment, task, series, ranked, ceiling }
})
