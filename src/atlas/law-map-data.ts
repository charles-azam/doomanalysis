import { places } from './data.ts'
import { religion } from './religion.ts'
import { rights } from './rights.ts'
import type { LawMapData } from './law-map.ts'

// Send only the individual outcomes for map colours. Legal references are already
// available in the country endpoint and load only when a visitor selects a place.
export function lawMapData(): LawMapData {
  const { questions, countries, download, method } = rights
  const iso = 'EGY'
  return {
    questions,
    places: places.map((place) => {
      const row = countries[place.iso]
      const group = religion.countries[place.iso]
      return {
        ...place,
        results: row ? questions.map(({ id }) => row.answers[id].value) : null,
        affiliation: group ? { label: group.label, percent: group.percent, page: group.page } : null,
      }
    }),
    initial: { iso, laws: countries[iso].answers },
    workbook: download,
    method,
    report: religion.report,
  }
}
