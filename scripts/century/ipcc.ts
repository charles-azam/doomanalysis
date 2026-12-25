import { warmingFrom } from '../../src/model/century/climate.ts'
import type { Parameter } from '../../src/model/century/world-files.ts'

/**
 * Carbon dioxide from fuel, industry and land in billion tonnes a year, 2020 to 2100, one number every ten years (RCMIP protocol 5.1.0, https://doi.org/10.5281/zenodo.4589756),
 * and the IPCC's best estimate of the warming of 2081 to 2100 (AR6, Working Group I, Table SPM.1). The first three set the numbers of the engine, the last two did not.
 */
const scenarios: { name: string; carbon: number[]; warming: number; set: boolean }[] = [
  { name: 'SSP1-2.6', carbon: [39.8, 34.73, 26.51, 17.96, 10.53, 4.48, -3.29, -8.39, -8.62], warming: 1.8, set: true },
  { name: 'SSP2-4.5', carbon: [40.65, 43.48, 44.25, 43.46, 40.2, 35.24, 26.84, 16.32, 9.68], warming: 2.7, set: true },
  { name: 'SSP3-7.0', carbon: [44.81, 52.85, 58.5, 62.9, 66.57, 70.04, 73.41, 77.8, 82.73], warming: 3.6, set: true },
  { name: 'SSP1-1.9', carbon: [39.69, 22.85, 10.48, 2.05, -1.53, -4.48, -7.31, -10.57, -13.89], warming: 1.4, set: false },
  { name: 'SSP5-8.5', carbon: [43.71, 55.3, 68.78, 83.3, 100.34, 116.81, 129.65, 130.58, 126.29], warming: 4.4, set: false },
]
/** The engine's warming equation, with the middle numbers of parameters.json, fed with the carbon of each scenario: the average of 2081 to 2100. `carbon` is the total from 2026 to 2100. */
export function besideIpcc({ numbers }: { numbers: Record<string, Pick<Parameter, 'value'>> }): { name: string; carbon: number; engine: number; warming: number; set: boolean }[] {
  const middle = (id: string): number => numbers[id].value
  return scenarios.map(({ name, carbon, warming, set }) => {
    let all = 0, late = 0
    for (let year = 2026; year <= 2100; year++) {
      const at = Math.min(7, Math.floor((year - 2020) / 10)), share = (year - 2020 - 10 * at) / 10
      all += carbon[at] * (1 - share) + carbon[at + 1] * share
      const reached = middle('warming-today') + warmingFrom({ carbon: all, years: year - 2025, sensitivity: middle('warming-per-1000-gtco2'), others: { each: middle('warming-other-gases'), most: middle('warming-other-gases-most'), luck: 0 } })
      if (year > 2080) late += reached / 20
    }
    return { name: name, carbon: all, engine: late, warming: warming, set: set }
  })
}
