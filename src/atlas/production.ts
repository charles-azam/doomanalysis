import type { Balance, Sheet } from './data.ts'

export function physicalPair({ s, row }: { s: Balance; row: Sheet }) {
  const field = (id: string) => {
    const value = row.values[id],
      term = s.terms.find((t) => t.id === id)
    if (!term || value == null) return
    if (term.unit && term.unit !== s.unit) throw new Error('Different units for ' + s.id)
    return { value, flagged: value < 0, name: term.name, status: row.status?.[id] }
  }
  const production = field(s.id === 'electricity' ? 'generation' : 'production')
  const use = field(s.id === 'electricity' ? 'demand' : s.group === 'food' ? 'supply' : s.group === 'materials' ? 'use' : 'consumption')
  if (!production && !use) return
  const max = Math.max(production?.value ?? 0, use?.value ?? 0)
  return { id: s.id, group: s.group, name: s.name, year: row.year, unit: s.unit, production, use, max }
}

export type Physical = { account: Balance; entries: Record<string, Sheet>; annual?: Record<string, Sheet[]> }
export const relatedGoods: Record<string, string[]> = {
  wheat: ['1001', '1101'],
  rice: ['1006'],
  maize: ['1005'],
  gas: ['2711'],
  oil: ['2709', '2710'],
  coal: ['2701'],
  electricity: ['2716'],
  nitrogen: ['3102'],
  phosphate: ['3103'],
  potash: ['3104'],
}
const namedStatus: Record<string, string> = { A: 'Official', I: 'Imputed', E: 'Estimated', P: 'Provisional', X: 'External' }
export function statusOf({ row, id }: { row: Sheet; id: string }) {
  const code = row.status?.[id]
  return code ? (namedStatus[code] ?? code) : ''
}
export function exclusion({ id, value, row }: { id: string; value: number; row: Sheet }) {
  if (['agricultureShare', 'industryShare', 'domesticShare'].includes(id) && row.flags?.length) return 'inconsistent sector shares'
  return value < 0 && ['production', 'supply', 'consumption', 'generation', 'demand', 'use'].includes(id)
    ? 'negative value excluded from map'
    : ''
}
export function accountSeries({ entries, annual, id }: Pick<Physical, 'entries' | 'annual'> & { id: string }) {
  const series: Record<string, [number, number][]> = {}
  for (const [iso, latest] of Object.entries(entries)) {
    for (const row of annual?.[iso] ?? [latest]) {
      const value = row.values[id]
      if (value != null && !exclusion({ id, value, row })) (series[iso] ??= []).push([row.year, value])
    }
  }
  return series
}
export function accountMetrics({ account, entries, annual }: Physical) {
  return account.terms.flatMap((t) => {
    const counts = new Map<number, number>()
    for (const [iso, points] of Object.entries(accountSeries({ entries, annual, id: t.id }))) {
      for (const [year] of points) if (iso !== 'WLD') counts.set(year, (counts.get(year) ?? 0) + 1)
    }
    const ranked = [...counts].sort(([year, n], [other, k]) => k - n || other - year)
    const best = annual && ranked.length ? ranked.filter(([, n]) => n >= ranked[0][1] * 0.8).sort(([a], [b]) => b - a)[0] : ranked[0]
    return best
      ? [{ id: t.id, name: t.name, source: account.source, unit: t.unit ?? account.unit, group: account.group, year: best[0] }]
      : []
  })
}
export function physicalCSV({ account, entries, annual }: Physical) {
  const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"'
  const records = Object.entries(entries).flatMap(([iso, latest]) =>
    (annual?.[iso] ?? [latest]).flatMap((row) =>
      account.terms.flatMap((t) => {
        const value = row.values[t.id]
        if (value == null) return []
        return [
          [
            iso,
            account.id,
            quote(account.name),
            row.year,
            t.id,
            quote(t.name),
            value,
            quote(t.unit ?? account.unit),
            quote(row.status?.[t.id] ?? ''),
            quote(statusOf({ row, id: t.id })),
            quote(row.flags?.join(' / ') ?? ''),
            exclusion({ id: t.id, value, row }),
            quote(t.formula ?? ''),
            quote(account.source),
            quote(account.url),
          ].join(','),
        ]
      }),
    ),
  )
  return (
    ['iso,account,resource,year,component,name,value,unit,status_code,status,flags,exclusion,formula,source,url', ...records].join('\r\n') +
    '\r\n'
  )
}
