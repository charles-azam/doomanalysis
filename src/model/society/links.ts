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
  if (flow === 'imports' || flow === 'exports') next.set('flow', flow)
  const parsedYear = (key: string) => {
    const raw = query.get(key)
    return raw && /^\d{4}$/.test(raw) ? Number(raw) : 0
  }
  const year = parsedYear('year')
  const saved = parsedYear('referenceYear')
  const fromPopulation = from === 'population'
  const valid = (n: number) => Number.isInteger(n) && n >= 1946 && n <= 2026
  if (valid(year) && mappedYear(from, year) === year) {
    const original = valid(saved) && mappedYear(from, saved) === year ? saved : year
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
  return next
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
