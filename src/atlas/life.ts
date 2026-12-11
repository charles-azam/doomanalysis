import type { Country, Location, Point } from './format.ts'

export const lifeYears = [2019, 2020, 2021, 2022, 2023, 2024] as const

/** Use one complete sample across every column. Compare unrounded source values. */
export function lifeWindow({ points }: { points: Point[] }) {
  const series = new Map(points)
  const values: number[] = []
  for (const year of lifeYears) {
    const value = series.get(year)
    if (value === undefined || !Number.isFinite(value)) return
    values.push(value)
  }
  const changes = values.map((value) => value - values[0])
  const rebound = lifeYears.find((year, i) => year > 2021 && changes[i] >= 0)
  return { values, changes, change: changes[2], rebound: changes[2] < 0 ? rebound : undefined }
}

/** Hold 2019 population shares constant to separate country changes from population shifts. */
export function lifeComparison({ countries, places }: { countries: Record<string, Country>; places: Location[] }) {
  const complete = places.flatMap((place) => {
    if (place.iso === 'WLD') throw Error('World aggregate cannot enter the country sample')
    const { life_expectancy, population } = countries[place.iso].series
    const window = lifeWindow({ points: life_expectancy ?? [] })
    const people = population?.find(([year]) => year === 2019)?.[1]
    return window && people !== undefined && Number.isFinite(people) && people > 0 ? [{ ...place, ...window, people }] : []
  })
  const total = complete.reduce((sum, p) => sum + p.people, 0)
  if (!total) throw Error('No places with life expectancy and 2019 population')
  const rows = complete.map((p) => ({ ...p, weighted: p.change * (p.people / total) })).sort((a, b) => a.change - b.change)
  const declined = rows.filter((p) => p.change < 0)
  const below = lifeYears.flatMap((year, i) => year >= 2021 ? [{ year, places: declined.filter((p) => p.changes[i] < 0) }] : [])
  return {
    rows,
    total,
    below,
    weightedChange: rows.reduce((sum, p) => sum + p.weighted, 0),
    byWeight: declined.toSorted((a, b) => a.weighted - b.weighted),
  }
}
