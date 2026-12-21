import { sortRows } from './rank-order.ts'
// Numeric columns have a single unit. Normalize magnitude suffixes and displayed currency.
function magnitude(value: string) {
  const match = value
    .replaceAll(',', '')
    .replace('−', '-')
    .match(/^[<>≈$€£ ]*([+-]?\d+(?:\.\d+)?)\s*([kKMBT])?\b/)
  if (!match) return null
  const factor: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 }
  return Number(match[1]) * (factor[match[2]?.toUpperCase()] ?? 1)
}

export function orderRows({
  values,
  kind,
  descending,
}: {
  values: string[]
  kind: 'number' | 'text'
  descending: boolean
}) {
  const rows = values.map((value, index) => {
    const raw = value.trim()
    const key = !raw || raw === '—' ? null : kind === 'text' ? raw : magnitude(raw)
    return { key, index }
  })
  return sortRows({ rows, value: (r) => r.key, ascending: !descending }).map(({ index }) => index)
}
