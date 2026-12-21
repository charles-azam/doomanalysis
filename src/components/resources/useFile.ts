import { useEffect, useState } from 'react'

/** Keep the previous response out of view during a rapid change of country or area. */
export function useFile<T>(url?: string): T | null | undefined {
  const [result, set] = useState<{ url: string; data: T | null }>()
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error('Missing data')
        return r.json()
      })
      .then((data) => {
        if (!controller.signal.aborted) set({ url, data })
      })
      .catch(() => {
        if (!controller.signal.aborted) set({ url, data: null })
      })
    return () => controller.abort()
  }, [url])
  return result && url === result.url ? result.data : undefined
}
