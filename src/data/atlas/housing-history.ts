import series from './housing-history.json' with { type: 'json' }
import type { History, Measure } from '../../model/housing.ts'

// Read at build time only. A page loads the file of the country it shows.
export const everySeries = series as Record<string, Record<string, (number | null)[]>>
export function housingHistory({ id }: { id: string }): History {
  const rows: History = {}
  for (const [key, group] of Object.entries(everySeries)) if (group[id]) rows[key as Measure] = group[id]
  return rows
}
