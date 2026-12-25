import { fromQuantiles } from './draws.ts'

/** What people who arrive change in the country that takes them in (scripts/century/hosts.py), for each 1% of the people: lowest, middle, highest. */
type Range = readonly [number, number, number]
/** Where people come from: they fled a war, or left a country with less than $30,000 a person, or a richer one. */
export const groups = ['war', 'poor', 'rich'] as const
export interface Hosts {
  /** Per cent of output a person after 5 years and after 20, as if those who arrive had the ages of residents. */
  output: Record<(typeof groups)[number], { soon: Range; late: Range }>
  /** Per cent more homicides. People from rich countries change nothing. */
  homicides: Record<'war' | 'poor', Range>
}
/** What one century takes from these ranges, by group. */
export interface Hosting { soon: readonly number[]; late: readonly number[]; homicides: readonly number[] }

/** One draw says how arrivals fare at work in this century, and one what they change in homicides. Both hold for all countries and groups. */
export function hostingOf({ hosts, work, crime }: { hosts: Hosts; work: number; crime: number }): Hosting {
  const at = (u: number, [p10, p50, p90]: Range): number => fromQuantiles({ u: u, p10: p10, p50: p50, p90: p90 })
  return {
    soon: groups.map((group) => at(work, hosts.output[group].soon)), late: groups.map((group) => at(work, hosts.output[group].late)),
    homicides: groups.map((group) => (group === 'rich' ? 0 : Math.max(0, at(crime, hosts.homicides[group])))),
  }
}

/**
 * What arrivals do to output a person in one year, in logarithms. Those who came last year (`came`, a share of the people for each group) weigh on it at once, and it stays so for five years.
 * From the 6th to the 20th they win back a part. `closing` holds what each of the last twenty years wins back in a year, the newest last.
 */
export function dilution({ came, closing, hosting }: { came: readonly number[]; closing: number[]; hosting: Hosting }): number {
  closing.shift()
  closing.push(came.reduce((sum, share, k) => sum + (share * (hosting.late[k] - hosting.soon[k])) / 15, 0))
  return came.reduce((sum, share, k) => sum + share * hosting.soon[k], 0) + closing.slice(0, 15).reduce((sum, part) => sum + part, 0)
}
