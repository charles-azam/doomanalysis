import type { Location } from './format.ts'
import type { RightAnswer, RightQuestion } from './rights.ts'

export type Affiliation = { label: string; percent: number; page: number }
export type LawPlace = Location & {
  affiliation: Affiliation | null
  // Same order as questions. Absence of an entire place differs from a missing test.
  results: (boolean | null)[] | null
}
export type LegalRecord = { iso: string; laws: Record<string, RightAnswer> }
export type LawMapData = {
  places: LawPlace[]
  questions: RightQuestion[]
  initial: LegalRecord
  workbook: string
  method: string
  report: string
}
export const missingGroup = 'No Pew estimate'
export const plurality = 'No majority'
export const allGroups = 'All places'

export function majorityGroup({ affiliation }: Pick<LawPlace, 'affiliation'>) {
  if (!affiliation) return missingGroup
  return affiliation.percent > 50 ? affiliation.label : plurality
}

export function groupChoices({ places }: Pick<LawMapData, 'places'>) {
  const counts = new Map<string, number>()
  for (const place of places) {
    const group = majorityGroup(place)
    counts.set(group, (counts.get(group) ?? 0) + 1)
  }
  const main = [...counts.keys()].filter((group) => group !== missingGroup && group !== plurality).sort()
  return [
    { group: allGroups, count: places.length },
    ...[...main, plurality, missingGroup].flatMap((group) => {
      const count = counts.get(group)
      return count ? [{ group, count }] : []
    }),
  ]
}

export function lawAnswer({ results, index }: Pick<LawPlace, 'results'> & { index: number }) {
  const value = results?.[index]
  return value == null ? 'No data' : value ? 'Yes' : 'No'
}

export function lawView({ data, iso, test, group }: { data: LawMapData; iso: string; test: string; group: string }) {
  const choices = groupChoices(data)
  const filter = choices.some((item) => item.group === group) ? group : allGroups
  const included = filter === allGroups ? data.places : data.places.filter((p) => majorityGroup(p) === filter)
  const selected = included.find((p) => p.iso === iso) ?? included.find((p) => p.results !== null) ?? included[0]
  const question = data.questions.find((q) => q.id === test) ?? data.questions.find((q) => q.id === 'inheritance')!
  const index = data.questions.indexOf(question)
  const counts = { Yes: 0, No: 0, 'No data': 0 }
  for (const { results } of included) counts[lawAnswer({ results, index })]++
  return { choices, filter, included, selected, question, index, counts }
}

export function readLawMap({ data, search }: { data: LawMapData; search: string }) {
  const params = new URLSearchParams(search)
  const iso = params.get('country')?.toUpperCase()
  return lawView({
    data,
    iso: iso && data.places.some((p) => p.iso === iso) ? iso : data.initial.iso,
    test: params.get('test') ?? 'inheritance',
    group: params.get('majority') ?? allGroups,
  })
}

export function lawMapLink({ selected, question, filter }: Pick<ReturnType<typeof lawView>, 'selected' | 'question' | 'filter'>) {
  const params = new URLSearchParams({ country: selected.iso, test: question.id })
  if (filter !== allGroups) params.set('majority', filter)
  return '/women/?' + params + '#map'
}
