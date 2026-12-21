export const grids = { DEU: ['Germany', 'de'], FRA: ['France', 'fr'], ESP: ['Spain', 'es'] } as const
export type Grid = keyof typeof grids
export const gridSource = (id: Grid) =>
  'https://api.energy-charts.info/public_power?country=' + grids[id][1] + '&start=2024-01-01&end=2024-12-31'
export type Hour = [load: number, wind: number, solar: number, nuclear: number]
export type Week = { start: number; hours: Hour[]; share: number }
export type Windows = { low: Week; high: Week; count: number }
export type Observations = { unix_seconds: number[]; production_types: { name: string; data: (number | null)[] }[] }

// Compare complete 168-hour intervals starting at midnight UTC. Share is a ratio of sums.
export function gridWeeks({ data, id }: { data: Observations; id: Grid }): Windows {
  const times = data.unix_seconds
  const step = times[1] - times[0]
  if (![900, 3600].includes(step) || times.some((t, i) => t !== times[0] + step * i))
    throw Error('Irregular grid series')
  const perHour = 3600 / step
  const columns = new Map(data.production_types.map((r) => [r.name, r.data]))
  const fields = [
    'Load',
    'Wind onshore',
    'Solar',
    ...(id === 'DEU' ? [] : ['Nuclear']),
    ...(id === 'ESP' ? [] : ['Wind offshore']),
  ]
  const series = fields.map((k) => {
    const values = columns.get(k)
    if (values?.length !== times.length) throw Error(id + ' missing ' + k)
    return values
  })
  const hourly = new Map<number, Hour>()
  for (let i = 0; i + perHour <= times.length; i += perHour) {
    const mw = series.map((col) => {
      const values = col.slice(i, i + perHour)
      if (values.some((v) => !Number.isFinite(v))) return NaN
      return values.reduce<number>((s, n) => s + n!, 0) / perHour
    })
    if (!mw.every(Number.isFinite) || mw[0] <= 0) continue
    hourly.set(times[i], [mw[0], mw[1] + (id === 'ESP' ? 0 : mw.at(-1)!), mw[2], id === 'DEU' ? 0 : mw[3]])
  }
  let low: Week | undefined,
    high: Week | undefined,
    count = 0
  for (const start of hourly.keys()) {
    if (start % 86400) continue
    const hours = Array.from({ length: 168 }, (_, i) => hourly.get(start + i * 3600))
    if (!hours.every((v): v is Hour => !!v)) continue
    const share = hours.reduce((n, r) => n + r[1] + r[2], 0) / hours.reduce((n, r) => n + r[0], 0)
    count++
    if (!low || share < low.share) low = { start, hours, share }
    if (!high || share > high.share) high = { start, hours, share }
  }
  if (!low || !high) throw Error('No complete week')
  return { low, high, count }
}
