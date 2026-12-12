import snapshot from '../data/atlas/struggles.json' with { type: 'json' }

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
type Pair = {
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
type Site = { start: number; end: number; sourceName: string; gw: string; rows: Annual[] }
type Archive = {
  pairs: Record<number, Pair>
  locations: Record<string, Site>
  sources: Record<'events' | 'violence' | 'groups' | 'actors' | 'dyads', string>
  license: string
}
export const { pairs, locations, sources, license } = snapshot as unknown as Archive
export const years = Array.from({ length: 37 }, (_, i) => 1989 + i)
export const count = (n: number) => n.toLocaleString('en-US')
export const placeName = (code: string) => {
  const { sourceName, start, end } = locations[code]
  if (code === 'GW666') return 'Israel & Palestinian territories'
  if (code.startsWith('GW') && end < 2025) return sourceName + ' · ' + (start === end ? end : start + '–' + end)
  return sourceName
}

export type Selection = { country: string; year: number; kind: Filter; q: string; pair: number }
export function selection({ search }: { search: string }): Selection {
  const p = new URLSearchParams(search)
  const raw = p.get('country')?.toUpperCase() ?? ''
  const country = ['ISR', 'PSE'].includes(raw) ? 'GW666' : raw
  const year = Number(p.get('year') || locations[country]?.end)
  const kind = p.get('kind') ?? ''
  const pair = Number(p.get('pair'))
  return {
    country: Object.hasOwn(locations, country) ? country : '',
    year: years.includes(year) ? year : 2025,
    kind: Object.hasOwn(filters, kind) ? kind as Filter : 'all',
    q: p.get('q') ?? '',
    pair: Object.hasOwn(pairs, pair) ? pair : 0,
  }
}

export function link({ country, year, kind = 'all', q, pair }: Partial<Selection>) {
  const p = new URLSearchParams()
  if (country) p.set('country', country)
  if (year) p.set('year', String(year))
  if (kind !== 'all') p.set('kind', kind)
  if (q) p.set('q', q)
  if (pair) p.set('pair', String(pair))
  return '/struggles/' + (p.size ? '?' + p.toString() : '')
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const searchNames = new Map(Object.entries(pairs).map(([id, p]) => [
  Number(id), normalize([p.a, p.b, p.fullA, p.fullB].join(' ')),
]))
export function matches({ kind, row }: { kind: Filter; row: Annual }) {
  if (kind === 'civil') return ['internal', 'internationalized', 'unspecified'].includes(row[2])
  if (kind === 'groups') return ['communal', 'organized', 'supporters'].includes(row[2])
  return kind === 'all' || kind === row[2]
}

function accepts({ kind, q }: Pick<Selection, 'kind' | 'q'>) {
  const terms = normalize(q).trim().split(/\s+/).filter(Boolean)
  const allowed = new Set<number>()
  for (const [id, names] of searchNames) if (terms.every(term => names.includes(term))) allowed.add(id)
  return (row: Annual) => allowed.has(row[1]) && matches({ kind, row })
}

export function byPair({ country, kind, q }: Pick<Selection, 'country' | 'kind' | 'q'>) {
  const keep = accepts({ kind, q })
  const groups = new Map<number, Map<number, number>>()
  for (const row of locations[country].rows) {
    if (!keep(row)) continue
    const [year, pair, , best] = row
    if (!groups.has(pair)) groups.set(pair, new Map())
    groups.get(pair)!.set(year, best)
  }
  return [...groups].map(([pair, values]) => ({
    pair, values, total: [...values.values()].reduce((sum, n) => sum + n, 0),
  })).sort((a, b) => b.total - a.total || a.pair - b.pair)
}

// An absent map key is an uncovered location-year. Only a covered year can have a recorded zero.
export function explore({ country, year, kind, q }: Pick<Selection, 'country' | 'year' | 'kind' | 'q'>) {
  const keep = accepts({ kind, q })
  const totals = new Map<string, number>()
  const annual = new Map<number, number>()
  const entries: { code: string; row: Annual }[] = []
  for (const [code, site] of Object.entries(locations)) {
    const local = !country || country === code
    if (year >= site.start && year <= site.end) totals.set(code, 0)
    if (local) {
      for (let y = site.start; y <= site.end; y++) if (!annual.has(y)) annual.set(y, 0)
    }
    for (const row of site.rows) {
      const [y, , , best] = row
      if ((!local && y !== year) || !keep(row)) continue
      if (local) annual.set(y, annual.get(y)! + best)
      if (y === year) {
        totals.set(code, totals.get(code)! + best)
        if (local) entries.push({ code, row })
      }
    }
  }
  entries.sort((a, b) => b.row[3] - a.row[3] || b.row[6] - a.row[6] || a.row[1] - b.row[1])
  return { totals, annual, entries }
}


export const legend: [number, string, string][] = [
  [0, '#d7e4df', '0'], [1, '#f8df99', '1–9'], [10, '#f5b765', '10–99'], [100, '#ec8048', '100–999'],
  [1000, '#c24133', '1,000–9,999'], [10000, '#771d39', '10,000+'],
]
export const shade = (v: number) => legend.filter(([n]) => v >= n).at(-1)![1]
