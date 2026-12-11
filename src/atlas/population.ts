import { readFileSync } from 'node:fs'

export type Demographics = {
  year: number
  population: number
  medianAge: number
  fertility: number
  births: number
  deaths: number
  migration: number
  children: number
  adults: number
  older: number
}
export type PopulationArea = { name: string; series: Demographics[] }
type PopulationFile = {
  source: string
  url: string
  retrieved: string
  files: { url: string; sha256: string }[]
  lastEstimate: number
  countries: Record<string, PopulationArea>
}

export const population = JSON.parse(readFileSync('src/data/atlas/population.json', 'utf8')) as PopulationFile
export const ageGroups = [
  { key: 'children', label: '0–14', color: '#b2d8cc', ink: '#123d38' },
  { key: 'adults', label: '15–64', color: '#007469', ink: '#fff' },
  { key: 'older', label: '65+', color: '#654975', ink: '#fff' },
] as const

/** Use the UN total, retaining small discrepancies between independently rounded counts. */
export function ageShares({ row }: { row: Demographics }) {
  if (row.population <= 0) throw new Error('Age shares require positive population')
  return ageGroups.map((group) => ({ ...group, value: row[group.key], percent: (100 * row[group.key]) / row.population }))
}

export function milestones({ area }: { area: PopulationArea }) {
  return [population.lastEstimate, 2050, 2100].map((year) => {
    const row = area.series.find((point) => point.year === year)
    if (!row) throw new Error('Missing WPP milestone for ' + area.name)
    return row
  })
}
