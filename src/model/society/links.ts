import type { Chapter } from '../atlas-sections.ts'

const snapshots = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024]
const relevant: Chapter[] = ['population', 'migration', 'relations']
export type SocialChapter = 'population' | 'migration' | 'relations'

// Keep the two observation schedules distinct. A transfer from the latest
// annual estimates opens the latest stock. Earlier dates use the last
// snapshot available by that year, with the destination date on the link.
function stockYear(year: number) {
  if (year === 2023) return 2024
  return snapshots.findLast((y) => y <= year) ?? snapshots[0]
}
function annualYear(year: number) {
  return Math.min(year, 2023)
}

function mappedYear(chapter: Chapter, year: number) {
  if (chapter === 'migration') return stockYear(year)
  if (chapter === 'population') return Math.max(1950, annualYear(year))
  return year
}
function parsedYear(query: URLSearchParams, key: string) {
  const raw = query.get(key)
  return raw && /^\d{4}$/.test(raw) ? Number(raw) : 0
}
export function referenceYear({ from, year, query }: Pick<Selection, 'from' | 'query'> & { year: number }) {
  const saved = parsedYear(query, 'referenceYear')
  return saved >= 1946 && saved <= 2026 && mappedYear(from, saved) === year ? saved : year
}

type Selection = {
  from: Chapter
  id: string
  query: URLSearchParams
  countries?: readonly { id: string }[]
}

export function societyParams({ from, to, id, query, countries }: Selection & { to: SocialChapter }) {
  const next = new URLSearchParams()
  if (!relevant.includes(from)) return next
  const partner = query.get('partner'),
    product = query.get('product'),
    flow = query.get('flow')
  if (
    partner &&
    partner !== id &&
    /^[A-Z]{3}$/.test(partner) &&
    (!countries || countries.some((c) => c.id === partner))
  )
    next.set('partner', partner)
  if (product && /^\d{4}$/.test(product)) next.set('product', product)
  if (flow === 'imports' || flow === 'exports' || flow === 'total') next.set('flow', flow)
  const year = parsedYear(query, 'year')
  const fromPopulation = from === 'population'
  const valid = (n: number) => Number.isInteger(n) && n >= 1946 && n <= 2026
  if (valid(year) && mappedYear(from, year) === year) {
    const original = referenceYear({ from, year, query })
    const selected = mappedYear(to, original)
    next.set('year', String(selected))
    if (selected !== original) next.set('referenceYear', String(original))
  }
  // The same names can describe unrelated measures on another chapter.
  const scope = query.get(from === 'migration' ? 'scope' : 'stockScope')
  const unit = query.get(from === 'migration' ? 'unit' : 'stockUnit')
  if (scope === 'destinations' || scope === 'origins' || (scope === 'global' && !next.has('partner')))
    next.set(to === 'migration' ? 'scope' : 'stockScope', scope)
  if (unit === 'share' || unit === 'people') next.set(to === 'migration' ? 'unit' : 'stockUnit', unit)
  for (const key of ['metric', 'trend', 'age', 'ages', 'gridYear', 'urbanYear', 'urbanUnit', 'urbanTopic']) {
    const alias = 'pop' + key[0].toUpperCase() + key.slice(1)
    const value = query.get(fromPopulation ? key : alias)
    if (value && /^[A-Za-z0-9]{1,28}$/.test(value)) next.set(to === 'population' ? key : alias, value)
  }
  // An annual residence change, a mid-year migrant stock and a year-end
  // protection count can all be in view at different dates for the same pair.
  const annual = parsedYear(query, 'movesYear')
  if (annual >= 2008 && annual <= 2025) next.set('movesYear', String(annual))
  const protection = parsedYear(query, 'asylumYear')
  if (protection >= 1951 && protection <= 2026) next.set('asylumYear', String(protection))
  const controls: Record<string, string[]> = {
    moves: ['arrivals', 'departures'],
    movesSource: ['register', 'eurostat'],
    movesUnit: ['people', 'share'],
    reportBy: ['local', 'partner'],
    protection: ['refugees', 'returns', 'other', 'pending'],
    asylumSide: ['hosts', 'origins'],
    asylumUnit: ['country', 'people', 'share'],
    asylumMap: ['partners', 'world'],
  }
  if (!next.has('partner') && query.get('movesScope') === 'totals') next.set('movesScope', 'totals')
  for (const [key, allowed] of Object.entries(controls)) {
    const option = query.get(key)
    if (option && allowed.includes(option)) next.set(key, option)
  }
  return next
}

export function flowRelationLink({ id, query, year, countries }: Omit<Selection, 'from'> & { year: number }) {
  const next = societyParams({ from: 'migration', to: 'relations', id, query, countries })
  next.set('year', String(year))
  next.set('movesYear', String(year))
  next.delete('referenceYear')
  return '/societies/relations/?country=' + id + '&' + next.toString()
}

export function lebanonLink({ year, section }: { year: number; section: 'history' | 'residents' }) {
  return '/societies/lebanon/' + (year >= 1975 && year <= 2026 ? '?year=' + year : '') + '#' + section
}

// The sortable table supplies its own partner and current map selection.
export function partnerContext(selection: Omit<Selection, 'from'>) {
  const fields = societyParams({ ...selection, from: 'migration', to: 'migration' })
  for (const key of ['partner', 'year', 'scope', 'unit']) fields.delete(key)
  return fields.size ? '&' + fields.toString() : ''
}

export function journeyLinks(selection: Selection) {
  const suffix = (to: SocialChapter) => {
    if (selection.from === to) return ''
    const params = societyParams({ ...selection, to })
    return params.size ? '&' + params.toString() : ''
  }
  return { population: suffix('population'), migration: suffix('migration'), relations: suffix('relations') }
}

export function stockReturn({ id, query }: { id: string; query: URLSearchParams }) {
  const fields = societyParams({ from: 'population', to: 'migration', id, query })
  const year = Number(fields.get('year')) || 2024
  return {
    year,
    href: '/societies/migration/?country=' + id + (fields.size ? '&' + fields.toString() : '') + '#stocks',
  }
}

export function annualMigrationLink({ id, query, year, countries }: Omit<Selection, 'from'> & { year: number }) {
  const fields = societyParams({ from: 'migration', to: 'population', id, query, countries })
  fields.set('metric', 'migration')
  fields.delete('trend')
  fields.delete('referenceYear')
  fields.set('year', String(annualYear(year)))
  if (year > 2023) fields.set('referenceYear', String(year))
  return '/societies/?country=' + id + '&' + fields.toString() + '#population'
}
