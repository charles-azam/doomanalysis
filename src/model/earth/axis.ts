/** Keep the end years visible even if the last interval is only one year. */
export function yearTicks({ start, end, dates }: { start: number; end: number; dates?: readonly number[] }) {
  if (end <= start) return [start]
  const width = end - start
  // Leave enough space for two four-digit labels on the shared 464-unit time axis.
  const minGap = Math.ceil(width / 10)
  const stride = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100].find((s) => s >= minGap) ?? minGap
  const marks = [start]
  const sparse = dates && dates.length <= 10
  const candidates = sparse
    ? [...dates].sort((a, b) => a - b)
    : Array.from({ length: width - 1 }, (_, i) => start + 1 + i).filter((y) => y % stride === 0)
  for (const year of candidates) {
    if (year - marks.at(-1)! >= minGap && year <= end - minGap) marks.push(year)
  }
  return [...marks, end]
}
export function lineReading({ value, digits = 1 }: { value?: number | null; digits?: number }) {
  if (value == null || !Number.isFinite(value)) return '—'
  if (Math.abs(value) > 0 && Math.abs(value) < 10 ** -digits)
    return value.toLocaleString('en', { maximumSignificantDigits: 3 })
  return value.toLocaleString('en', { maximumFractionDigits: digits })
}
export function spokenYear({
  year,
  unit,
  values,
}: {
  year: number
  unit: string
  values: { label: string; value: string }[]
}) {
  return [year, ...values.map((v) => v.label + ' ' + (v.value === '—' ? 'no observation' : v.value + ' ' + unit))].join(
    ' · ',
  )
}
