import { countries, indicatorMap } from '../atlas/data.ts'
import { reported, type Country, type Location } from '../atlas/format.ts'
import { threads, type Edition, type Thread } from './story.ts'
import { finish, start } from './threshold.ts'

export type LocalMeasure = { label: string; value: string; year: number; url: string; source: string; sourceURL: string }
export type LocalContext = Record<string, Partial<Record<Thread, LocalMeasure>>>

// Prefer the indicator used in the original thematic brief. Alternatives retain
// their own label, date and unit. No figure is a probability or a story input.
const indicators: Record<Thread, string[]> = {
  fuel: ['fuel_imports', 'fuel_exports', 'ports', 'oil_electricity', 'air_freight', 'renewables'],
  compute: ['research_spending', 'researchers', 'high_tech', 'internet', 'broadband'],
  harvest: ['cereal_yield', 'food_production', 'food_imports', 'fertilizer', 'undernourishment', 'arable_per_capita'],
  exile: ['refugees_hosted', 'refugees_abroad', 'asylum_seekers', 'migrants'],
  care: ['physicians', 'health_coverage', 'hospital_beds', 'health_spending', 'life_expectancy'],
  labour: ['unemployment', 'labor_force', 'working_age'],
  water: ['water_stress', 'water_access', 'basic_water', 'freshwater_per_capita'],
  grid: ['electricity_per_capita', 'electricity_access', 'renewable_electricity'],
}

export function localMeasure({
  thread,
  place,
  series,
}: {
  thread: Thread
  place: Location
  series: Country['series']
}): LocalMeasure | undefined {
  for (const id of indicators[thread]) {
    const row = series[id]?.findLast(([year]) => year >= 2020 && year <= 2025)
    if (!row) continue
    const [year, value] = row
    const { name, unit, source, url } = indicatorMap[id]
    return {
      label: name,
      value: reported({ id, value }) + (unit === '%' ? '' : ' ') + unit,
      year,
      url: place.url + '?indicator=' + id + '&year=' + year,
      source,
      sourceURL: url,
    }
  }
}

// Keep the full atlas on the server. The player can request just the local
// measures that appear in either branch within its playback window.
export function localContext({ locations, stories }: Pick<Edition, 'locations'> & Partial<Pick<Edition, 'stories'>>): LocalContext {
  const result: LocalContext = Object.fromEntries(Object.keys(locations).map((iso) => [iso, {}]))
  for (const thread of threads) {
    const subjects = stories
      ? new Set(
          stories[thread]
            .flat()
            .filter((line) => line.year >= start && line.year <= finish)
            .flatMap((line) => [line.origin, line.other]),
        )
      : undefined
    for (const place of Object.values(locations)) {
      if (subjects && !subjects.has(place.iso)) continue
      const measure = localMeasure({ thread, place, series: countries[place.iso].series })
      if (measure) result[place.iso][thread] = measure
    }
  }
  return result
}
