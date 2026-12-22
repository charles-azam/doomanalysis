import { changesDate } from '../atlas-period.ts'
const short = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 })
const regular = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

export function amount(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return '—'
  if (value !== 0 && Math.abs(value) < 0.01) return value.toPrecision(2)
  return Math.abs(value) >= 10_000 ? short.format(value).replace('K', 'k') : regular.format(value)
}

export function total(value?: number | null) {
  if (value == null) return '—'
  return value.toLocaleString('en', { maximumFractionDigits: 3 })
}

export function mass(value?: number | null) {
  if (value == null) return '—'
  return value >= 1e9
    ? amount(value / 1e9) + ' Gt'
    : value >= 1e6
      ? amount(value / 1e6) + ' Mt'
      : value >= 1e4
        ? amount(value / 1e3) + ' kt'
        : amount(value) + ' t'
}

export function dollars(value?: number | null) {
  return value == null ? '—' : (value < 0 ? '−' : '') + '$' + amount(Math.abs(value))
}
export function fraction({ value, sum }: { value?: number | null; sum?: number | null }) {
  if (value == null || sum == null || !(sum > 0)) return '—'
  const r = (value * 100) / sum
  return (r > 0 && r < 0.1 ? '<0.1' : r.toFixed(1)) + '%'
}

export function param(key: string) {
  return typeof window === 'undefined' ? null : new URLSearchParams(location.search).get(key)
}

type Changes = { values: Record<string, string | number | null>; section?: string }
export function resourceLink({ from, values, section }: Changes & { from: URL }) {
  const url = new URL(from)
  if (section) url.hash = section
  for (const [key, value] of Object.entries(values)) {
    if (value == null) url.searchParams.delete(key)
    else url.searchParams.set(key, String(value))
  }
  return url
}
export function share(changes: Changes) {
  const url = resourceLink({ from: new URL(location.href), ...changes })
  if (url.href !== location.href) {
    history.replaceState(history.state, '', url)
    if (changesDate(changes.values)) window.dispatchEvent(new Event('atlas-position'))
  }
}
export function replace(values: Changes['values']) {
  share({ values })
}

export function valid<T extends string>({
  key,
  labels,
  fallback,
}: {
  key: string
  labels: Record<T, unknown>
  fallback: T
}): T {
  const requested = param(key)
  return requested && Object.hasOwn(labels, requested) ? (requested as T) : fallback
}
