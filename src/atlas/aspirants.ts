import { load } from './data.ts'

type Packed = [string, number, number, number, number[] | null, string, number[] | null]
const file = load<{
  sources: string[]
  names: Record<string, string>
  dropped: Record<string, number>
  contests: Packed[]
}>('aspirants')

export const { names, sources, dropped } = file
export const years = Array.from({ length: 32 }, (_, i) => 1956 + i * 2)
export const contests = file.contests.map(([id, seat, incumbents, size, votes, status, links]) => {
  const year = Number(id.slice(0, 4))
  const state = names[id.slice(4, 6)]
  const district = Number(id.slice(6, 8))
  const party = id[8] === '1' ? 'D' : 'R'
  const role =
    seat === Number(id[8]) && incumbents === 1
      ? 'defended'
      : [2, 3, 4].includes(seat) && incumbents === 0
        ? 'open'
        : seat < 2 && seat !== Number(id[8]) && incumbents === 0
          ? 'opposition'
          : 'other'
  return { id, year, state, district, party, role, size, votes, status, links }
})
export type Contest = (typeof contests)[number]

export function summarize({ races }: { races: Contest[] }) {
  const count = races.length
  const entries = races.reduce((n, r) => n + r.size, 0)
  const challenged = races.filter((r) => r.size > 1).length
  return { count, entries, challenged, average: count ? entries / count : undefined }
}

export function timeline({ races }: { races: Contest[] }) {
  const observed = new Map<string, Set<number>>()
  for (const r of races) {
    if (!observed.has(r.state)) observed.set(r.state, new Set())
    observed.get(r.state)!.add(r.year)
  }
  const always = [...observed].filter(([, y]) => y.size === years.length).map(([k]) => k)
  return years.map((year) => {
    const slice = races.filter((r) => r.year === year)
    const perState = always.map((state) => summarize({ races: slice.filter((r) => r.state === state) }).average!)
    return {
      year,
      ...summarize({ races: slice }),
      states: new Set(slice.map((r) => r.state)).size,
      fixedN: always.length,
      fixed: always.length ? perState.reduce((a, b) => a + b, 0) / perState.length : undefined,
      defended: summarize({ races: slice.filter((r) => r.role === 'defended') }),
      open: summarize({ races: slice.filter((r) => r.role === 'open') }),
      opposition: summarize({ races: slice.filter((r) => r.role === 'opposition') }),
    }
  })
}

export const rules = ['absent', 'pooled', 'field', 'support', 'both'] as const
export type Rule = (typeof rules)[number]
type Prediction = Record<Rule, number>
export type Entry = {
  id: string
  index: number
  target: number
  state: string
  size: number
  votes: number
  total: number
  returned: number
  relaxed: number
}
export type Scored = Entry & { p: Prediction; event: number; train: number }

export function defeated({ races }: { races: Contest[] }) {
  return races
    .flatMap((r) => {
      const { votes, links } = r
      if (!links || !votes) return []
      const total = votes.reduce((s, n) => s + n, 0)
      return links.flatMap((v, i) =>
        v === -1
          ? []
          : [
              {
                id: r.id,
                index: i + 1,
                target: r.year + 2,
                state: r.state,
                size: r.size,
                votes: votes[i],
                total,
                returned: Number(v === 2),
                relaxed: Number(v >= 1),
              },
            ],
      )
    })
    .sort((a, b) => a.target - b.target)
}

// Each election is forecast as a batch. No outcomes in a batch update its training rates.
export function replay({
  rows,
  relaxed = false,
  omitSeam = false,
}: {
  rows: Entry[]
  relaxed?: boolean
  omitSeam?: boolean
}) {
  const groups = new Map<string, { sum: number; n: number }>()
  const scored: Scored[] = []
  const event = (row: Entry) => (relaxed ? row.relaxed : row.returned)
  const keys = (r: Entry) => {
    const field = 'f' + Math.min(4, r.size)
    const support = 's' + Math.floor((10 * r.votes) / r.total)
    return ['all', field, support, field + support]
  }
  const rate = (key: string) => {
    const g = groups.get(key)
    return g && g.sum / g.n
  }
  for (const year of [...new Set(rows.map((r) => r.target))].sort((a, b) => a - b)) {
    if (omitSeam && year === 2012) continue
    const test = rows.filter((r) => r.target === year)
    if (year >= 1990)
      for (const row of test) {
        const [pooled, field, support, both] = keys(row).map(rate)
        if (pooled === undefined) throw Error('Earlier resolved primaries required')
        const p = {
          absent: 0,
          pooled,
          field: field ?? pooled,
          support: support ?? pooled,
          both: both ?? support ?? pooled,
        }
        scored.push({ ...row, p, event: event(row), train: groups.get('all')!.n })
      }
    for (const row of test)
      for (const key of keys(row)) {
        const g = groups.get(key) ?? { sum: 0, n: 0 }
        g.n++
        g.sum += event(row)
        groups.set(key, g)
      }
  }
  return scored
}

export function score({ rows, rule }: { rows: Scored[]; rule: Rule }) {
  if (!rows.length) throw Error('No eligible observations')
  const n = rows.length
  const events = rows.reduce((s, r) => s + r.event, 0)
  return {
    n,
    events,
    observed: events / n,
    expected: rows.reduce((s, r) => s + r.p[rule], 0) / n,
    loss: rows.reduce((s, r) => s + (r.p[rule] - r.event) ** 2, 0) / n,
  }
}

export function uncertainty({ rows, cluster }: { rows: Scored[]; cluster: 'state' | 'target' }) {
  const delta = score({ rows, rule: 'support' }).loss - score({ rows, rule: 'both' }).loss
  const totals = new Map<string | number, number>()
  for (const r of rows) {
    const d = (r.p.support - r.event) ** 2 - (r.p.both - r.event) ** 2
    totals.set(r[cluster], (totals.get(r[cluster]) ?? 0) + d - delta)
  }
  const groups = totals.size
  if (groups < 2) throw Error('At least two clusters required')
  const width =
    (1.96 * Math.sqrt((groups / (groups - 1)) * [...totals.values()].reduce((s, v) => s + v * v, 0))) / rows.length
  return { groups, delta, low: delta - width, high: delta + width }
}
export function calibration({ rows }: { rows: Scored[] }) {
  const cuts = [0, 0.05, 0.1, 0.15, 0.2, 0.3, 1]
  return cuts.slice(1).map((max, i) => {
    const min = cuts[i]
    const subset = rows.filter((r) => r.p.both >= min && (max === 1 || r.p.both < max))
    return { min, max, stats: subset.length ? score({ rows: subset, rule: 'both' }) : undefined }
  })
}

export function comparisons({ rows }: { rows: Entry[] }) {
  return [2, 3, 4].map((size) => {
    const entries = rows.filter((r) => Math.min(r.size, 4) === size)
    const matches = entries.filter((r) => r.returned)
    return {
      size,
      entrants: entries.length,
      returned: matches.length,
      races: new Set(entries.map((r) => r.id)).size,
      any: new Set(matches.map((r) => r.id)).size,
    }
  })
}

export function evidence() {
  const cases = defeated({ races: contests })
  const key = (entry: Entry) => entry.id + '_' + entry.index
  const trials = [
    replay({ rows: cases }),
    replay({ rows: cases, relaxed: true }),
    replay({ rows: cases, omitSeam: true }),
  ].map((batch) => new Map(batch.map((row) => [key(row), row])))
  const headers = [
    'source_file',
    'raceid',
    'year',
    'state',
    'district',
    'party',
    'role',
    'entries',
    'entry_in_source_order',
    'votes',
    'pair_status',
    'loser_in_pair',
    'target',
    'exact_match',
    'short_match',
    'train',
    ...['exact', 'short', 'no_seam'].flatMap((label) => rules.map((rule) => label + '_' + rule)),
  ]
  const output = [headers.join(',')]
  for (const r of contests)
    for (let i = 0; i < r.size; i++) {
      const link = r.links?.[i]
      const paired = link !== undefined && link >= 0
      const predictions = trials.map((trial) => trial.get(r.id + '_' + (i + 1)))
      output.push(
        [
          r.year <= 2010 ? 4271583 : 4203066,
          r.id,
          r.year,
          r.state,
          r.district,
          r.party,
          r.role,
          r.size,
          i + 1,
          r.votes?.[i],
          r.status,
          link === undefined ? undefined : Number(paired),
          paired ? r.year + 2 : undefined,
          paired ? Number(link === 2) : undefined,
          paired ? Number(link >= 1) : undefined,
          predictions[0]?.train,
          ...predictions.flatMap((row) => rules.map((rule) => row?.p[rule])),
        ].join(','),
      )
    }
  return output.join('\n') + '\n'
}
