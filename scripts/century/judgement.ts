import { readFileSync, writeFileSync } from 'node:fs'
import type { Judgement } from '../../src/model/century/setup.ts'
import { panelsOf } from './panels.ts'

/**
 * Takes the middle of the separate readings of what history cannot measure, keeps every reading with its reasons, and writes the panels of forecasters beside them (panels.ts).
 * node --experimental-strip-types scripts/century/judgement.ts [readings.json]     without a file, the readings kept in judgement.json stand
 */
type Reading = Judgement & { reasons: string[]; sources: string[] }
const readings = process.argv[2] ? (JSON.parse(readFileSync(process.argv[2], 'utf8')) as Reading[]) : (JSON.parse(readFileSync('src/data/century/judgement.json', 'utf8')) as { readings: Reading[] }).readings
const middle = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length % 2 === 1 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
}
const each = <Key extends string>(keys: readonly Key[], of: (reading: Reading) => Record<Key, number>): Record<Key, number> =>
  Object.fromEntries(keys.map((key) => [key, middle(readings.map((reading) => of(reading)[key]))])) as Record<Key, number>
const whole = <Key extends string>(shares: Record<Key, number>): Record<Key, number> => {
  const sum = Object.values<number>(shares).reduce((all, share) => all + share, 0)
  return Object.fromEntries(Object.entries<number>(shares).map(([key, share]) => [key, Number((share / sum).toFixed(4))])) as Record<Key, number>
}
const roads = ['steady', 'fast', 'explosive'] as const
const result: Judgement = {
  paths: whole(each(['stall', ...roads] as const, (reading) => reading.paths)),
  remoteWork: each(roads, (reading) => reading.remoteWork),
  growthBoost: each([...roads, 'yearsToPeak'] as const, (reading) => reading.growthBoost),
  robots: each(roads, (reading) => reading.robots),
  lossOfControl: each([...roads, 'terminal'] as const, (reading) => reading.lossOfControl),
  misuse: each(roads, (reading) => reading.misuse),
  nuclearUse: middle(readings.map((reading) => reading.nuclearUse)),
  nuclearScale: whole(each(['few', 'regional', 'general'] as const, (reading) => reading.nuclearScale)),
  engineeredPandemic: each(['now', 'later'] as const, (reading) => reading.engineeredPandemic),
  taiwan: middle(readings.map((reading) => reading.taiwan)),
  strait: each(['alone', 'joined', 'chips'] as const, (reading) => reading.strait),
}
writeFileSync('src/data/century/judgement.json', `${JSON.stringify({ middle: result, readings: readings, panels: panelsOf({ middle: result }) }, null, 1)}\n`)
console.log(JSON.stringify(result, null, 1))
