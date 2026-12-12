export const labels = {
  interstate: 'Between states',
  internal: 'Internal fighting',
  internationalized: 'Internal with foreign troops',
  unspecified: 'Internal · intervention unknown',
  communal: 'Between communities',
  organized: 'Organized groups',
  supporters: 'Informal supporters',
  civilians: 'Attacks on civilians',
} as const
export type Kind = keyof typeof labels
export type Filter = 'all' | 'civil' | 'groups' | Kind
export const filters = {
  all: 'All organized violence',
  civil: 'All internal state conflicts',
  groups: 'All non-state fighting',
  ...labels,
}
export type Pair = {
  a: string
  b: string
  fullA?: string
  fullB?: string
  type: '1' | '2' | '3'
  conflict: string
  idA: string
  idB: string
}
export const issues = { 1: 'Territory', 2: 'Government', 3: 'Government and territory' } as const
export type Annual = [year: number, pair: number, kind: Kind, best: number, low: number | null, high: number | null, events: number, issue: keyof typeof issues | null]
export type Site = { start: number; end: number; sourceName: string; gw: string; rows: Annual[] }
export type Archive = {
  pairs: Record<number, Pair>
  locations: Record<string, Site>
  sources: Record<'events' | 'violence' | 'groups' | 'actors' | 'dyads', string>
  license: string
}
export type Selection = { country: string; year: number; kind: Filter; q: string; pair: number }
export const years = Array.from({ length: 37 }, (_, i) => 1989 + i)
export const count = (n: number) => n.toLocaleString('en-US')
export function link({ country, year, kind = 'all', q, pair }: Partial<Selection>) {
  const p = new URLSearchParams()
  if (country) p.set('country', country)
  if (year) p.set('year', String(year))
  if (kind !== 'all') p.set('kind', kind)
  if (q) p.set('q', q)
  if (pair) p.set('pair', String(pair))
  return '/struggles/' + (p.size ? '?' + p.toString() : '')
}

export function matches({ kind, row }: { kind: Filter; row: Annual }) {
  if (kind === 'civil') return ['internal', 'internationalized', 'unspecified'].includes(row[2])
  if (kind === 'groups') return ['communal', 'organized', 'supporters'].includes(row[2])
  return kind === 'all' || kind === row[2]
}

export const legend: [number, string, string][] = [
  [0, '#d7e4df', '0'], [1, '#f8df99', '1–9'], [10, '#f5b765', '10–99'], [100, '#ec8048', '100–999'],
  [1000, '#c24133', '1,000–9,999'], [10000, '#771d39', '10,000+'],
]
export const shade = (v: number) => legend.filter(([n]) => v >= n).at(-1)![1]

export const kinds = Object.keys(labels) as Kind[]
export type CountryViolence = Pick<Site, 'start' | 'end' | 'rows'> & {
  country: string
  scope: string
  actors: Record<number, [string, string]>
}

// Only covered years start at zero. A recorded pair can have a best estimate of zero.
export function violenceYears({ start, end, rows }: Pick<Site, 'start' | 'end' | 'rows'>) {
  const panel = new Map<number, { totals: Record<Kind, number>; rows: Annual[]; deaths: number }>()
  for (let y = start; y <= end; y++) {
    const totals = Object.fromEntries(kinds.map(kind => [kind, 0])) as Record<Kind, number>
    panel.set(y, { totals, rows: [], deaths: 0 })
  }
  for (const row of rows) {
    const entry = panel.get(row[0])!
    entry.totals[row[2]] += row[3]
    entry.deaths += row[3]
    entry.rows.push(row)
  }
  for (const entry of panel.values()) entry.rows.sort((a, b) => b[3] - a[3] || b[6] - a[6] || a[1] - b[1])
  return panel
}
