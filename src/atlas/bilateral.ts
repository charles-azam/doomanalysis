import type { Side } from './data.ts'

type Direction = 'imports' | 'exports'
export type Details = Record<Direction, Record<string, [string, number][]>>
type Values = Partial<Record<Direction, number>>
export type Area = {
  iso: string
  name: string
  url?: string
  totals?: { exports: number; imports: number; partner: string }
}
export type Product = Values & { code: string; name: string }
export type Sort = 'value' | Direction | 'hs'
export type Selection = { from: string; to: string; level: 2 | 4; sort: Sort; query: string; hs: string; gaps: boolean }
export type Source = { year: number; source: string; url: string; license: string; licenseUrl: string }

// Rank the sum of recorded merchandise in both directions. A missing side
// contributes no observation and remains missing on screen and in the CSV.
export function leadingPartner({ exports, imports }: Record<Direction, Side>) {
  const sums = new Map<string, number>()
  for (const [iso, amount] of [...exports.partners, ...imports.partners]) {
    sums.set(iso, (sums.get(iso) ?? 0) + amount)
  }
  return [...sums].sort(([a, x], [b, y]) => y - x || a.localeCompare(b))[0]?.[0] ?? ''
}

export function selection({ search, areas }: { search: string; areas: Area[] }): Selection {
  const params = new URLSearchParams(search)
  const from = params.get('from')?.toUpperCase() ?? 'FRA'
  const defaultTo = params.has('from') ? areas.find((p) => p.iso === from)?.totals?.partner : 'DZA'
  const to = params.get('to')?.toUpperCase() ?? defaultTo ?? ''
  const hs = params.get('hs') ?? ''
  const sort = params.get('sort')
  return {
    from,
    to,
    hs,
    query: hs || (params.get('q') ?? ''),
    level: (hs ? hs.length === 4 : params.get('level') === '4') ? 4 : 2,
    sort: sort === 'hs' || sort === 'exports' || sort === 'imports' ? sort : 'value',
    gaps: params.get('gaps') === '1',
  }
}

export function tradeLink({ from, to, hs, level, sort, gaps, query }: Pick<Selection, 'from' | 'to'> & Partial<Selection>) {
  const params = new URLSearchParams({ from, to })
  if (hs) params.set('hs', hs)
  else {
    if (level === 4) params.set('level', '4')
    if (query) params.set('q', query)
  }
  if (sort && sort !== 'value') params.set('sort', sort)
  if (gaps) params.set('gaps', '1')
  return '/trade/?' + params.toString()
}

export function bilateral({ detail, to, goods }: { detail: Details; to: string; goods: Record<string, string> }) {
  const totals: Values = {}
  const rows: Product[] = Object.entries(goods).map(([code, name]) => {
    const row: Product = { code, name }
    for (const d of ['exports', 'imports'] as const) {
      const amount = detail[d][code]?.find(([id]) => id === to)?.[1]
      if (amount === undefined) continue
      row[d] = amount
      if (code.length === 2) totals[d] = (totals[d] ?? 0) + amount
    }
    return row
  })
  return { rows, totals }
}

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function filterProducts({ rows, view }: { rows: Product[]; view: Selection }) {
  const { query, sort, hs, gaps, level } = view
  const terms = normalize(query).trim().split(/\s+/)
  const order = (row: Product) =>
    sort === 'value' ? (row.exports ?? 0) + (row.imports ?? 0) : sort === 'hs' ? 0 : (row[sort] ?? 0)
  return rows
    .filter((row) => {
      if (hs) return row.code === hs
      if (row.code.length !== level) return false
      if (!query.trim()) return gaps || row.exports !== undefined || row.imports !== undefined
      const label = normalize(row.code + ' ' + row.name)
      return terms.every((term) => label.includes(term))
    })
    .sort((a, b) => order(b) - order(a) || a.code.localeCompare(b.code))
}

export function tradeCSV({ rows, from, to, source }: { rows: Product[]; from: Area; to: Area; source: Source }) {
  const lines = [
    ['year','status','from','from_name','to','to_name','hs_level','hs_code','product','from_to_current_usd_fob','to_from_current_usd_fob','source','url','license'],
    ...rows.map((row) => [
      source.year,'provisional',from.iso,from.name,to.iso,to.name,row.code.length,row.code,row.name,
      row.exports,row.imports,source.source,source.url,source.license,
    ]),
  ]
  return lines.map((line) => line.map((value) =>
    typeof value === 'string' ? '"' + value.replaceAll('"', '""') + '"' : value
  ).join(',')).join('\r\n') + '\r\n'
}
