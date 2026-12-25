import type { StockAtlas, StockRows } from './migration.ts'

type Source = { name: string; url: string }

// The two research files, as far as this section reads them.
type Figure = {
  origin?: string
  group?: string
  year?: number
  percent?: number
  ratio?: number
  rate?: number
  people?: number
  expected?: number
  asked?: number
  low?: number
  high?: number
}
export type CrimeFile = {
  sources: { id: string; title: string; publisher: string; url: string; kind?: string }[]
  origins: Record<string, { name: string }>
  series: {
    id: string
    host: string
    years: string
    reference?: string
    adjustment?: string
    source: string
    figures: Figure[]
  }[]
}
type Row = [origin: string, sex: string, stay: string | null, reason: string | null, figure: number]
export type WorkFile = {
  sources: { id: string; by: string; title: string; address: string; kind: string }[]
  tables: {
    host: string
    measure: string
    generation: string
    ages: string
    year: number | string
    source: string
    rows: Row[]
  }[]
}
export type StockPairs = Pick<StockAtlas, 'years'> & { origins: Record<string, StockRows> }

export const measures = ['crime', 'men', 'women'] as const
export type Measure = (typeof measures)[number]

// One dot. For crime the value is a ratio and the rate counts people in 1,000. For work the value is a gap in
// points and the rate is the share in work, in per cent.
export type Dot = {
  host: string
  value: number
  rate?: number
  people?: number
  asked?: number
  low?: number
  high?: number
  source: number
}
export type Host = {
  id: string
  code: string
  name: string
  // What was counted, of whom, when, and who stands at the mark.
  counted: string
  of: string
  years: string
  against: string
  // Whether the ages of the group were taken into account. For work, one span of ages is.
  aged: boolean
  rate?: number
}
export type Money = { id: string; name: string; value: number; people: number }
export type SameOriginView = {
  origins: { id: string; name: string }[]
  hosts: Record<Measure, Host[]>
  dots: Record<Measure, Record<string, Dot[]>>
  sources: Source[]
  highest: { rate: number; origin: string; host: string }
  life: { host: number; group: number; source: Source }
  money: { local: number; rows: Money[]; source: Source }
}

type CrimeHost = { id: string; code: string; name: string; series: string; raw?: string; counted: string; of: string }
// The widest recent series of each host. raw: the same count for each 1,000 people, before ages are allowed for.
const crimeHosts: CrimeHost[] = [
  { id: 'CHE', code: 'CH', name: 'Switzerland', series: 'che-even', raw: 'che-raw', counted: 'convicted', of: 'citizens of that country' },
  { id: 'NOR', code: 'NO', name: 'Norway', series: 'nor-2021-first', raw: 'nor-2021-first', counted: 'charged', of: 'people born there' },
  { id: 'FIN', code: 'FI', name: 'Finland', series: 'fin-even', raw: 'fin-raw', counted: 'suspected', of: 'citizens of that country' },
  { id: 'NLD', code: 'NL', name: 'Netherlands', series: 'nld-even-first', raw: 'nld-raw-first', counted: 'suspected', of: 'men born there' },
  { id: 'DEU', code: 'DE', name: 'Germany', series: 'deu-2024', raw: 'deu-2024', counted: 'suspected', of: 'men, citizens of that country' },
  { id: 'USA', code: 'US', name: 'United States', series: 'usa-natives', counted: 'in prison or jail', of: 'men born there who came by age 15' },
]
type WorkHost = { id: string; code: string; name: string; ages: string; year: number; tables: string[]; against: string }
const local = 'people of the country without a migrant background'
const workHosts: WorkHost[] = [
  { id: 'DNK', code: 'DK', name: 'Denmark', ages: '20-64', year: 2024, tables: ['nordic-work30'], against: local },
  { id: 'FIN', code: 'FI', name: 'Finland', ages: '20-64', year: 2024, tables: ['nordic-work30'], against: local },
  { id: 'NOR', code: 'NO', name: 'Norway', ages: '20-64', year: 2024, tables: ['nordic-work30'], against: local },
  { id: 'SWE', code: 'SE', name: 'Sweden', ages: '20-64', year: 2024, tables: ['nordic-work30'], against: local },
  { id: 'NLD', code: 'NL', name: 'Netherlands', ages: '25-64', year: 2024, tables: ['cbs-84729'], against: local },
  // The census publishes 60 countries of birth by sex and age. The others are worked out from its longer list.
  { id: 'GBR', code: 'EW', name: 'England and Wales', ages: '16-64', year: 2021, tables: ['ons-60', 'ons-190-derived'], against: 'people born in the United Kingdom' },
]
const hostCountries = [...new Set([...crimeHosts, ...workHosts].map(({ id }) => id))]

// The share of men born in the United States who are inside: with the number asked, it gives the number expected.
const inside = 0.026
const fewest = 20
export const shownOrigins = 30
const hostsNeeded = 3
const stockYear = 2024

export function median({ values }: { values: number[] }): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

// Groups by size: the mean, over the nine hosts, of their share of everyone born abroad who lives there.
export function bySize({ stock }: { stock: StockPairs }): string[] {
  const at = stock.years.indexOf(stockYear)
  const size: Record<string, number> = {}
  for (const host of hostCountries) {
    const rows = Object.entries(stock.origins[host]).map(([id, series]) => [id, series[at] ?? 0] as const)
    const all = rows.reduce((sum, [, people]) => sum + people, 0)
    for (const [id, people] of rows) size[id] = (size[id] ?? 0) + people / all / hostCountries.length
  }
  return Object.entries(size)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id)
}

export function sameOriginView({
  crime,
  work,
  stock,
}: {
  crime: CrimeFile
  work: WorkFile
  stock: StockPairs
}): SameOriginView {
  const sources: Source[] = []
  function sourceAt({ name, url }: Source): number {
    const found = sources.findIndex((source) => source.url === url)
    return found < 0 ? sources.push({ name, url }) - 1 : found
  }
  function published({ id }: { id: string }): Source {
    const source = crime.sources.find((row) => row.id === id)!
    return { name: source.publisher, url: source.url }
  }
  const series = ({ id }: { id: string }) => crime.series.find((row) => row.id === id)!
  const dots: SameOriginView['dots'] = { crime: {}, men: {}, women: {} }
  const hosts: SameOriginView['hosts'] = { crime: [], men: [], women: [] }

  for (const { id, code, name, series: main, raw, counted, of } of crimeHosts) {
    const { figures, years, reference, adjustment, source } = series({ id: main })
    hosts.crime.push({ id, code, name, counted, of, years: years.replace('-', '–'), against: reference!, aged: adjustment!.includes('age') })
    const at = sourceAt(published({ id: source }))
    for (const { origin, ratio, people, expected, asked, low, high } of figures) {
      if (origin == null || ratio == null) continue
      // Too few people to say anything: under 20 counted, and under 20 at the rate of the host country's people.
      // Norway and Germany publish rates without counts, for large groups only.
      const usual = asked == null ? expected : asked * inside
      if (usual != null && Math.max(usual, people ?? usual * ratio) < fewest) continue
      const rate = raw && series({ id: raw }).figures.find((figure) => figure.origin === origin)?.rate
      ;(dots.crime[origin] ??= []).push({ host: id, value: ratio, source: at, ...(rate && { rate }), ...(people && { people }), ...(asked && { asked }), ...(low != null && { low, high }) })
    }
  }

  for (const { id, code, name, ages, year, tables, against } of workHosts) {
    for (const sex of ['men', 'women'] as const) {
      const find = ({ source, generation }: { source: string; generation: string }) =>
        work.tables.find((table) => table.host === id && table.measure === 'employment' && table.ages === ages && table.year === year && table.source === source && table.generation === generation)?.rows
          .filter((row) => row[1] === sex && row[2] == null && row[3] == null) ?? []
      const here = find({ source: tables[0], generation: 'no migrant background' }).find(([origin]) => origin === 'none')![4]
      hosts[sex].push({ id, code, name, counted: `in work at ${ages.replace('-', ' to ')}`, of: `${sex} born there`, years: String(year), against, aged: true, rate: here })
      for (const source of tables) {
        const { by, address } = work.sources.find((row) => row.id === source)!
        const at = sourceAt({ name: by, url: address })
        for (const [origin, , , , rate] of find({ source, generation: 'born abroad' })) {
          const known = (dots[sex][origin] ??= [])
          if (!known.some(({ host }) => host === id)) known.push({ host: id, value: Math.round((rate - here) * 10) / 10, rate, source: at })
        }
      }
    }
  }

  const names = crime.origins
  const origins = bySize({ stock })
    .filter((id) => names[id] && measures.every((measure) => (dots[measure][id]?.length ?? 0) >= hostsNeeded))
    .slice(0, shownOrigins)
    .map((id) => ({ id, name: names[id].name }))
  const kept = new Set(origins.map(({ id }) => id))
  for (const measure of measures)
    dots[measure] = Object.fromEntries(Object.entries(dots[measure]).filter(([id]) => kept.has(id)))

  const highest = Object.entries(dots.crime)
    .flatMap(([origin, row]) => row.map(({ rate, host }) => ({ rate: rate ?? 0, origin, host })))
    .reduce((most, row) => (row.rate > most.rate ? row : most))
  const cohort = series({ id: 'dnk-cohort' })
  const sentenced = ({ start }: { start: string }) =>
    cohort.figures.find(({ group, year }) => year === 1987 && group!.startsWith(start))!.percent!

  const accounts = work.tables.filter(({ source }) => source === 'dk-b2')
  const account = ({ measure, generation }: { measure: string; generation: string }) =>
    accounts.find((table) => table.measure === measure && table.generation === generation)!.rows
  const both = 'born abroad and born here'
  const people = new Map(account({ measure: 'people', generation: both }).map((row) => [row[0], row[4]]))
  const finance = work.sources.find(({ id }) => id === 'dk-b2')!
  return {
    origins,
    hosts,
    dots,
    sources,
    highest,
    life: { host: sentenced({ start: 'people of Danish' }), group: sentenced({ start: 'immigrants' }), source: published({ id: cohort.source }) },
    money: {
      local: account({ measure: 'net contribution', generation: 'no migrant background' })[0][4],
      // Groups of countries are left out: each of them adds up countries that are listed.
      rows: account({ measure: 'net contribution', generation: both })
        .filter(([id]) => names[id] || id === 'Yugoslavia')
        .map(([id, , , , value]) => ({ id, name: names[id]?.name ?? id, value, people: people.get(id)! }))
        .sort((a, b) => b.value - a.value),
      source: { name: finance.by, url: finance.address },
    },
  }
}

// Marks sit in as few lanes as keep them apart, the first lane first.
export function lanes({ at, width }: { at: number[]; width: number }): number[] {
  const ends: number[] = []
  const lane = at.map(() => 0)
  for (const index of at.map((_, i) => i).sort((a, b) => at[a] - at[b])) {
    let free = ends.findIndex((end) => at[index] - width / 2 >= end)
    if (free < 0) free = ends.length
    ends[free] = at[index] + width / 2
    lane[index] = free
  }
  return lane
}

type Axis = { ticks: number[]; mark: number; position: (value: number) => number; label: (tick: number) => string }
const span = ({ value, low, high }: { value: number; low: number; high: number }) =>
  Math.min(1, Math.max(0, (value - low) / (high - low)))
// Ratios stand on a scale where twice as many and half as many are as far from 1.
export const axes: Record<'ratio' | 'gap' | 'money', Axis> = {
  ratio: {
    ticks: [0.125, 0.25, 0.5, 1, 2, 4],
    mark: 1,
    position: (value) => span({ value: Math.log2(value), low: -3.3, high: 2.7 }),
    label: (tick) => (tick < 1 ? '1/' + 1 / tick : String(tick)),
  },
  gap: {
    ticks: [-60, -40, -20, 0, 20],
    mark: 0,
    position: (value) => span({ value, low: -66, high: 22 }),
    label: (tick) => signed({ value: tick }),
  },
  money: {
    ticks: [-100, 0, 100],
    mark: 0,
    position: (value) => span({ value, low: -150, high: 110 }),
    label: (tick) => signed({ value: tick }),
  },
}

export function signed({ value }: { value: number }): string {
  return value > 0 ? '+' + value : value < 0 ? '−' + Math.abs(value) : '0'
}
export function ratio({ value }: { value: number }): string {
  return value.toFixed(value < 0.1 ? 2 : 1)
}
