import { figure, keyedScale, share } from './figures.ts'

export const categories = {
  refugees: {
    label: 'Refugees',
    code: 'REF',
    column: 1,
    from: 1951,
    note: 'UNHCR mandate, including people in refugee-like situations since 2007. UNRWA has a separate register.',
  },
  pending: {
    label: 'Asylum seekers',
    code: 'ASY',
    column: 2,
    from: 2000,
    note: 'People awaiting an asylum decision. National breakdowns start in 2000.',
  },
  other: {
    label: 'Other protection needs',
    code: 'OIP',
    column: 3,
    from: 2018,
    note: 'Other people in need of international protection, separately identified since 2018.',
  },
  returns: {
    label: 'Refugee returns',
    code: 'RET',
    column: 4,
    from: 1965,
    note: 'Returns to the country of origin during the period. Asylum refers to the previous host.',
  },
} as const
export type ProtectionKind = keyof typeof categories
export type ProtectionRow = [year: number, refugees: number, pending: number, other: number | null, returns: number]
export type ProtectionSeries = Record<string, ProtectionRow[]>
export type ProtectionNote = { origin: string; host: string; dates: number[]; kind: string[]; body: string }
export type ProtectionIndex = {
  credit: { source: string; data: string; license: string; terms: string; release: string; adaptation: string }
  names: Record<string, string>
  hosts: ProtectionSeries
  origins: ProtectionSeries
  world: ProtectionRow[]
}
export type ProtectionBook = ProtectionIndex & { pairs: Record<string, ProtectionSeries>; notes: ProtectionNote[] }
export type ProtectionProfile = Pick<ProtectionBook, 'credit' | 'notes' | 'hosts' | 'origins'>
export type ProtectionSide = 'hosts' | 'origins'
export type ProtectionSelection = {
  kind: ProtectionKind
  side: ProtectionSide
  year: number
  worldShare: boolean
  partner: string
}

export function protectionIndex(data: ProtectionBook): ProtectionIndex {
  const { credit, names, hosts, origins, world } = data
  return { credit, names, hosts, origins, world }
}
export function protectionProfile({ data, id }: { data: ProtectionBook; id: string }): ProtectionProfile {
  const hosts: ProtectionSeries = {}
  for (const [host, local] of Object.entries(data.pairs)) if (local[id]) hosts[host] = local[id]
  const notes = data.notes.filter((n) => (!n.host && !n.origin) || n.host === id || n.origin === id)
  return { credit: data.credit, hosts, origins: data.pairs[id] ?? {}, notes }
}

export function protectionChoice({
  query,
  id,
  known,
}: {
  query: URLSearchParams
  id: string
  known: Set<string>
}): ProtectionSelection {
  const kind = (Object.keys(categories) as ProtectionKind[]).find((k) => query.get('protection') === k) ?? 'refugees'
  const side = query.get('asylumSide') === 'origins' ? 'origins' : 'hosts'
  const requested = query.get('asylumYear')
  const year =
    requested && /^\d{4}$/.test(requested) && Number(requested) >= categories[kind].from && Number(requested) <= 2026
      ? Number(requested)
      : kind === 'returns'
        ? 2025
        : 2026
  const code = query.get('partner') ?? ''
  const partner = code !== id && known.has(code) ? code : ''
  return { kind, side, year, worldShare: query.get('asylumUnit') === 'share', partner }
}

export function reportDate({ year, kind }: { year: number; kind: ProtectionKind }) {
  if (kind === 'returns') return year === 2026 ? '1 Jan – 30 Jun 2026' : 'Jan–Dec ' + year
  return year === 2026 ? '30 Jun 2026' : '31 Dec ' + year
}

export function recordValue({
  records,
  kind,
  year,
}: {
  records?: ProtectionRow[]
  kind: ProtectionKind
  year: number
}) {
  if (year < categories[kind].from) return undefined
  return records?.find((row) => row[0] === year)?.[categories[kind].column] ?? undefined
}

export function protectionMeasure({ count, total, percent }: { count?: number; total?: number; percent: boolean }) {
  // Sparse returns share columns. A published zero can denote rounding in
  // a very small category. Keep it in tables, omit it from trends and ranks.
  if (!count) return undefined
  return percent ? share({ count, total }) : count
}

export function protectionScale({
  worldShare,
  bilateral,
  country,
}: {
  worldShare: boolean
  bilateral: boolean
  country?: string
}) {
  if (country) return keyedScale({ unit: '% of ' + country + ' total', breaks: [0, 0.01, 0.1, 1, 10, 50, 100] })
  if (worldShare)
    return keyedScale({
      unit: '% of world total',
      breaks: bilateral ? [0, 0.001, 0.01, 0.1, 1, 10, 100] : [0, 0.1, 1, 5, 20, 50, 100],
    })
  return keyedScale({
    unit: 'People',
    breaks: bilateral
      ? [0, 10, 100, 1000, 10000, 100000, 1000000, 10000000]
      : [0, 1000, 10000, 100000, 500000, 2000000, 10000000],
  })
}

export function protectionText({
  value,
  percent = false,
  full = false,
}: {
  value?: number | null
  percent?: boolean
  full?: boolean
}) {
  if (value === 0) return '0*'
  return figure({ value, decimals: percent ? (full ? 4 : 2) : 0, abbreviated: !full, suffix: percent ? '%' : '' })
}

type Search = { year: number; origin?: string; host?: string }
export function recordLink({ year, origin, host }: Search) {
  const params = new URLSearchParams({ year: String(year), cf_type: 'ISO' })
  if (origin) params.set('coo', origin)
  if (host) params.set('coa', host)
  return 'https://api.unhcr.org/population/v1/population/?' + params
}

export function sourcePlaces({ id, side, partner }: { id: string; side: ProtectionSide; partner?: string }) {
  return side === 'hosts' ? { host: id, origin: partner } : { origin: id, host: partner }
}

// UNHCR revised the Lebanon–Syria count in June 2026. Either the numerator
// or the denominator of a share can contain that count, in either direction.
export function refugeeScopeChange({
  id,
  side,
  partner,
  countryShare,
  worldShare,
  kind,
}: {
  id: string
  side: ProtectionSide
  partner?: string
  countryShare?: boolean
  worldShare?: boolean
  kind: ProtectionKind
}) {
  if (kind !== 'refugees') return
  const { host, origin } = sourcePlaces({ id, side, partner })
  if ((!host || host === 'LBN') && (!origin || origin === 'SYR')) return 'count'
  if (countryShare && (side === 'hosts' ? id === 'LBN' : id === 'SYR')) return 'country'
  if (worldShare) return 'world'
}

export function relevantNotes({
  notes,
  origin,
  host,
  year,
  kind,
}: { notes: ProtectionNote[]; kind: ProtectionKind } & Search) {
  return notes.filter(
    (n) =>
      n.dates.includes(year) &&
      n.kind.includes(categories[kind].code) &&
      (!n.origin || n.origin === origin) &&
      (!n.host || n.host === host),
  )
}
export const protectionMethod = 'https://www.unhcr.org/refugee-statistics/methodology/'
export const protectionPeriod = 'https://www.unhcr.org/figures-at-a-glance.html'
export const protectionDoc = 'https://api.unhcr.org/docs/refugee-statistics.html'
