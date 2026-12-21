export type Order = { field: string; ascending: boolean }
type Key = number | string | null | undefined
const labels = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
// Keep full precision and the original order of ties. Missing measurements always come last.
export function sortRows<T>({
  rows,
  value,
  ascending,
}: {
  rows: readonly T[]
  value: (row: T) => Key
  ascending: boolean
}) {
  return rows
    .map((row) => ({ row, key: value(row) }))
    .sort(({ key: a }, { key: b }) => {
      if (a == null || b == null) return Number(a == null) - Number(b == null)
      const result = typeof a === 'number' && typeof b === 'number' ? a - b : labels.compare(String(a), String(b))
      return ascending ? result : -result
    })
    .map(({ row }) => row)
}
