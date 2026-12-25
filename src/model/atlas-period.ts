import { chapterPath, type Chapter } from './atlas-sections.ts'

export type DatedSection = Chapter | 'world'
type Window = readonly [number, number]

// The primary annual comparison on each landing page. Other panels retain
// their own survey waves, inventory dates and climate normals.
const annual: Partial<Record<DatedSection, Window>> = {
  world: [1960, 2025],
  climate: [1901, 2025],
  emissions: [1750, 2025],
  exposure: [1902, 2024],
  water: [1961, 2023],
  land: [1961, 2024],
  oceans: [1950, 2024],
  fuels: [1980, 2025],
  population: [1950, 2023],
  politics: [2013, 2026],
  relations: [1946, 2026],
  conflict: [1989, 2025],
  lebanon: [1975, 2026],
}
export const forestYears = [2025, 2020, 2015, 2010, 2000, 1990]
export const stockYears = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024]

export function acceptsYear({ key, year }: { key: DatedSection; year: number }) {
  if (!Number.isInteger(year)) return false
  if (key === 'forests') return forestYears.includes(year)
  if (key === 'migration') return stockYears.includes(year)
  const bounds = annual[key]
  return !!bounds && year >= bounds[0] && year <= bounds[1]
}

// Independent panels sometimes refer to different years on one page. The
// active fragment identifies which record a shared link opens.
const datedPanels: Partial<Record<DatedSection, Record<string, readonly [string, number, number]>>> = {
  land: { '#harvest': ['harvest', 2000, 2024] },
  water: { '#irrigation': ['irrYear', 2017, 2020] },
  emissions: { '#atmosphere': ['airYear', 1979, 2025], '#budget': ['budgetYear', 1959, 2025] },
  oceans: { '#fleet': ['sample', 1950, 2024] },
  forests: {
    '#inventory': ['inventory', 1990, 2025],
    '#removals': ['wood', 1961, 2025],
    '#timber': ['timberYear', 1990, 2025],
  },
  migration: {
    '#flows': ['movesYear', 2008, 2025],
    '#births': ['birthYear', 2008, 2024],
    '#refugees': ['asylumYear', 1951, 2026],
    '#displacement': ['displacedYear', 2008, 2025],
    '#euro-register': ['euroYear', 2019, 2025],
  },
  population: {
    '#settlement': ['gridYear', 1975, 2020],
    '#cities': ['cityYear', 1975, 2025],
    '#urban': ['urbanYear', 1950, 2025],
  },
  conflict: { '#records': ['records', 1946, 2025] },
  relations: { '#institutions': ['bankYear', 2018, 2026], '#vote-rights': ['bankYear', 2018, 2026] },
}
export function datedPanel({ key, hash, year }: { key: DatedSection; hash: string; year: number }) {
  const panel = datedPanels[key]?.[hash]
  if (!panel || !Number.isInteger(year) || year < panel[1] || year > panel[2]) return
  const field = panel[0]
  if (field === 'inventory' && !forestYears.includes(year)) return
  if (field === 'gridYear' && ![1975, 1990, 2000, 2010, 2020].includes(year)) return
  if (field === 'cityYear' && year % 5 !== 0) return
  return field
}
// A reader can adjust an inventory while the national comparison on the same
// page has another date. Name the panel they just changed in the share URL.
export function datedAnchor({ url, changes }: { url: URL; changes: Record<string, unknown> }) {
  for (const key of ['water', 'land', 'forests', 'emissions'] as const) {
    if (url.pathname !== chapterPath({ key })) continue
    const panels = datedPanels[key]!
    for (const [anchor, [field]] of Object.entries(panels)) {
      if (field in changes && changes[field] != null) return anchor
    }
    if ('year' in changes && Object.hasOwn(panels, url.hash))
      return {
        water: '#account',
        land: '#land-account',
        forests: '#forest-comparison',
        emissions: '#emissions-comparison',
      }[key]
  }
  return url.hash
}

export function changesDate(changes: Record<string, unknown>) {
  return Object.keys(changes).some(
    (key) =>
      key.endsWith('Year') ||
      ['year', 'risk', 'layer', 'measure', 'wood', 'inventory', 'sample', 'harvest'].includes(key),
  )
}

// Only transport a date explicitly present in the reader's URL. Never take
// the date of the latest production table as a request to change other series.
export function selectedYear({
  from,
  query,
  hash = '',
}: {
  from: DatedSection
  query: URLSearchParams
  hash?: string
}) {
  const read = (key: string) => {
    const v = query.get(key)
    return v && /^\d{4}$/.test(v) ? Number(v) : 0
  }
  const year = read('year')
  const panels = datedPanels[from] ?? {}
  const dates = new Set<number>()
  for (const [anchor, [field]] of Object.entries(panels)) {
    const requested = read(field)
    if (datedPanel({ key: from, year: requested, hash: anchor })) {
      if (hash === anchor) return requested
      dates.add(requested)
    }
  }
  if (!year && dates.size === 1) return [...dates][0]
  if (from === 'climate' && query.get('layer') === 'humidity') {
    const air = read('airYear')
    if (air >= 1973 && air <= 2024) return air
  }
  if (from === 'forests' && query.has('measure') && year >= 1961 && year <= 2025) return year
  if (from === 'exposure' && query.get('risk')?.startsWith('tm') && year >= 1979 && year <= 2025) return year
  if (from === 'politics' && year >= 1946 && year <= 2026) return year
  if (
    from === 'energy' &&
    ['generation', 'installed'].includes(query.get('measure') ?? '') &&
    year >= 2016 &&
    year <= (query.get('measure') === 'generation' ? 2024 : 2025)
  )
    return year
  return acceptsYear({ key: from, year }) ? year : 0
}

export function yearSuffix({ to, year }: { to: DatedSection; year: number }) {
  if (!acceptsYear({ key: to, year })) return ''
  return (to === 'lebanon' ? '?' : '&') + 'year=' + year + (to === 'forests' ? '&inventory=' + year : '')
}

export const sharedMap: readonly string[] = [
  'climate',
  'water',
  'storage',
  'emissions',
  'land',
  'forests',
  'exposure',
  'energy',
  'population',
]
export function positionSuffix({ query }: { query: URLSearchParams }) {
  const lat = query.get('lat')?.trim(),
    lon = query.get('lon')?.trim()
  const view = query.get('view') ?? ''
  const values = new URLSearchParams()
  if (lat && lon && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lon)) <= 180) {
    values.set('lat', lat)
    values.set('lon', lon)
  }
  const parts = view.split(',').map(Number)
  if (/^[\d.,-]+$/.test(view) && parts.length === 3 && parts.every(Number.isFinite) && parts[0] >= 1 && parts[0] <= 32)
    values.set('view', view)
  return values.size ? '&' + values.toString() : ''
}

export function localMaps({ id, query, year = 0 }: { id: string; query: URLSearchParams; year?: number }) {
  const where = positionSuffix({ query })
  return (
    key:
      | 'forests'
      | 'storage'
      | 'land'
      | 'exposure'
      | 'water'
      | 'population'
      | 'emissions'
      | 'climate'
      | 'energy'
      | 'fuels',
    targetYear = year,
  ) => chapterPath({ key, id }) + (sharedMap.includes(key) ? where : '') + yearSuffix({ to: key, year: targetYear })
}
