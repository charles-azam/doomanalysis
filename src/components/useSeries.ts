import { useEffect, useState } from 'react'
import { seriesPath, type SeriesFile } from '../model/atlas-history.ts'

const cache = new Map<string, Promise<SeriesFile>>()

function load(code: string) {
  const known = cache.get(code)
  if (known) return known
  const request = fetch(seriesPath({ code })).then((response) => {
    if (!response.ok) throw Error('Missing series ' + code)
    return response.json() as Promise<SeriesFile>
  })
  cache.set(code, request)
  request.catch(() => cache.delete(code))
  return request
}

/** The whole record of one measure, asked for only once a reader goes before the years of the page. */
export function useSeries(code?: string) {
  const [state, set] = useState<{ code: string; file?: SeriesFile }>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!code) return
    let current = true
    load(code)
      .then((file) => {
        if (current) set({ code, file })
      })
      .catch(() => {
        if (current) set({ code })
      })
    return () => {
      current = false
    }
  }, [code, attempt])
  const settled = !!code && state?.code === code
  return {
    file: settled ? state.file : undefined,
    failed: settled && !state.file,
    retry: () => {
      set(undefined)
      retry((n) => n + 1)
    },
  }
}
