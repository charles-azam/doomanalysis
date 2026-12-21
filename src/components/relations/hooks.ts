import { useEffect, useState } from 'react'

export function param(key: string) {
  return typeof window === 'undefined' ? '' : (new URLSearchParams(location.search).get(key) ?? '')
}
export function update(values: Record<string, string | number | null>) {
  const url = new URL(location.href)
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === '') url.searchParams.delete(key)
    else url.searchParams.set(key, String(value))
  }
  history.replaceState(history.state, '', url)
  window.dispatchEvent(new Event('atlas-position'))
}

export function stringChoice<T extends string>({
  key,
  allowed,
  initial,
}: {
  key: string
  allowed: readonly T[]
  initial: T
}) {
  const value = param(key) as T
  return allowed.includes(value) ? value : initial
}

export function asYear({
  key = 'year',
  min,
  max,
  initial = max,
}: {
  key?: string
  min: number
  max: number
  initial?: number
}) {
  const value = Number(param(key))
  return Number.isInteger(value) && value >= min && value <= max ? value : initial
}

export function years({ first, last }: { first: number; last: number }) {
  return Array.from({ length: last - first + 1 }, (_, i) => i + first)
}
export const count = (n: number) => n.toLocaleString('en-US')
export const compact = (n: number) => n.toLocaleString('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
export const decimal = (n: number, digits = 1) => n.toLocaleString('en-US', { maximumFractionDigits: digits })
export function strip(value: string) {
  return value
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

// Do not show the previous country's numbers below a new country name, even
// during a slow request. Rapid selection aborts the previous request.
export function useFile<T>(path: string) {
  const [result, set] = useState<{ path: string; data?: T; failed?: boolean }>()
  const [again, retry] = useState(0)
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    void fetch(path, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error(String(response.status))
        return response.json() as Promise<T>
      })
      .then((data) => {
        if (!controller.signal.aborted) set({ path, data })
      })
      .catch(() => {
        if (!controller.signal.aborted) set({ path, failed: true })
      })
    return () => controller.abort()
  }, [path, again])
  return {
    data: result?.path === path ? result.data : undefined,
    failed: result?.path === path && !!result.failed,
    reload: () => {
      set(undefined)
      retry((v) => v + 1)
    },
  }
}
