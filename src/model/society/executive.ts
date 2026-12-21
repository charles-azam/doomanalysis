// EPR is kept separate from census and individual-level measures. Its periods
// describe access to the national executive by representatives, never populations.
export const roles = {
  MONOPOLY: ['Monopoly', 'Executive control is confined to this group’s representatives.', '#173f46'],
  DOMINANT: ['Dominant', 'Other representatives participate with little influence on decisions.', '#27585e'],
  'SENIOR PARTNER': ['Senior partner', 'Representatives share executive power in senior roles.', '#237c76'],
  'JUNIOR PARTNER': ['Junior partner', 'Representatives share executive power in junior roles.', '#79b9a2'],
  POWERLESS: [
    'No influence',
    'EPR finds no effective national executive influence and no targeted exclusion.',
    '#e4ceb1',
  ],
  DISCRIMINATED: ['Discriminated', 'EPR identifies deliberate exclusion from political power by the state.', '#b88243'],
  'SELF-EXCLUSION': ['Self-exclusion', 'Representatives control territory they declared independent.', '#886442'],
  IRRELEVANT: [
    'Not politicized',
    'Outside the political relevance criterion in this period, sometimes a placeholder.',
    '#d7dbda',
  ],
  'STATE COLLAPSE': ['Unassessed', 'EPR could not assess the executive during institutional collapse.', '#74797a'],
} as const
export type Role = keyof typeof roles
export type AccessPeriod = {
  start: number
  end: number
  status: Role
  regional: boolean | null
  umbrella: string | null
}
export type Group = { name: string; periods: AccessPeriod[]; matches: string[] }
export type EprState = { name: string; place: string | null; groups: Record<string, Group> }
export type ExecutiveBook = {
  credit: Record<
    | 'title'
    | 'authors'
    | 'publication'
    | 'article'
    | 'source'
    | 'csv'
    | 'codebook'
    | 'tek'
    | 'matches'
    | 'atlas'
    | 'tekMethod'
    | 'license'
    | 'changes'
    | 'notice',
    string
  >
  states: Record<string, EprState>
  labels: Record<string, [page: number, name: string]>
}

// Each menu item opens the original polity in its own, dated frame, without
// treating an older coding as a value for the present country's boundaries.
const additional: Record<string, string[]> = {
  '265': ['DEU'],
  '315': ['CZE', 'SVK'],
  '345': ['SRB', 'MNE', 'HRV', 'SVN', 'BIH', 'XKX', 'MKD'],
  '511': ['TZA'],
  '680': ['YEM'],
  '711': ['CHN'],
  '817': ['VNM'],
}

export function timeWindow({ state }: { state: EprState }) {
  const all = Object.values(state.groups).flatMap((g) => g.periods)
  const start = Math.min(...all.map((r) => r.start))
  const end = Math.max(...all.map((r) => r.end))
  return { start, end, length: end - start + 1 }
}

export function atYear({ record, year }: { record: Group; year: number }) {
  return record.periods.find((p) => p.start <= year && p.end >= year)
}

export function accessRows({ state, year }: { state: EprState; year: number }) {
  return Object.entries(state.groups).map(([id, group]) => ({
    ...group,
    id,
    period: atYear({ record: group, year }),
  }))
}

export function accessFor({ book, id, query }: { book: ExecutiveBook; id: string; query: URLSearchParams }) {
  const direct = Object.keys(book.states).find((key) => book.states[key].place === id)
  if (!direct) return
  const choices = [direct, ...Object.keys(additional).filter((key) => additional[key].includes(id))]
  const selected = choices.find((key) => query.get('accessState') === key) ?? direct
  const state = book.states[selected]
  const span = timeWindow({ state })
  const requested = Number(query.get('accessYear'))
  const year = Number.isInteger(requested) && requested >= span.start && requested <= span.end ? requested : span.end
  const rows = accessRows({ state, year })
  const focus = rows.find((g) => g.id === query.get('accessGroup'))
  const active = rows.filter((g) => g.period)
  const unassessed = active.length > 0 && active.every((g) => g.period?.status === 'STATE COLLAPSE')
  const inactive = active.length > 0 && active.every((g) => g.period?.status === 'IRRELEVANT')
  const visible = focus ? [focus] : rows
  return { choices, selected, state, span, year, focus, active, unassessed, inactive, visible }
}

export type AccessView = NonNullable<ReturnType<typeof accessFor>>

export function matchElsewhere({
  book,
  selected,
  group,
  year,
}: {
  book: ExecutiveBook
  selected: string
  group: Group
  year: number
}) {
  if (!atYear({ record: group, year })) return []
  return group.matches.map((code) => {
    const peers = Object.entries(book.states).flatMap(([key, state]) => {
      if (key === selected) return []
      return Object.entries(state.groups).flatMap(([id, record]) => {
        if (!record.matches.includes(code)) return []
        const period = atYear({ record, year })
        if (!period) return []
        return [{ id, name: record.name, period, source: state.name, place: state.place }]
      })
    })
    return { code, label: book.labels[code]?.[1], page: book.labels[code]?.[0], peers }
  })
}

export function regional(value?: boolean | null) {
  return value == null ? '—' : value ? 'Yes' : 'No'
}

export function spanLabel(period: { start: number; end: number }) {
  return period.start === period.end ? String(period.start) : period.start + '–' + period.end
}
