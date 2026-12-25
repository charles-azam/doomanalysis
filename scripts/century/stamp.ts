import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'

/**
 * Which engine made a file of results. The stamp is a short digest of what the engine gives for a few futures, three from 2025 and one from each past start.
 * It changes with the rules and with the data, and not with a word in a comment. `tests/century-fresh.test.ts` fails when a published file carries another stamp than the engine of today.
 */
const file = 'src/data/century/stamps.json', starts = [2025, 2025, 2025, 1980, 1985, 1990, 1995, 2000, 2005, 2010] as const

export function stamp(): string {
  const said = starts.map((from, at) => century({ setup: loadSetup({ from: from }), seed: 1 + at, to: from === 2025 ? 2100 : 2025, quiet: true }).world.map((year) => Object.values(year).map((value) => (typeof value === 'number' ? value.toPrecision(9) : JSON.stringify(value)))))
  return createHash('sha256').update(JSON.stringify(said)).digest('hex').slice(0, 12)
}
export const stamps = (): Record<string, string> => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>) : {})
/** Written by each script beside its results. */
export function stamped({ results }: { results: string[] }): void {
  const now = stamp(), all = { ...stamps(), ...Object.fromEntries(results.map((name) => [name, now])) }
  writeFileSync(file, `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b))), null, 1)}\n`)
}
