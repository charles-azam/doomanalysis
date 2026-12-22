import { useEffect, useState, useSyncExternalStore } from 'react'

function subscribe(notify: () => void) {
  window.addEventListener('society:location', notify)
  window.addEventListener('popstate', notify)
  return () => {
    window.removeEventListener('society:location', notify)
    window.removeEventListener('popstate', notify)
  }
}

export function updateQuery(values: Record<string, string | number | undefined | null>) {
  const url = new URL(location.href)
  // A new partner also changes which origin to highlight in national tables.
  if ('partner' in values && (values.partner || '') !== (url.searchParams.get('partner') ?? '')) {
    for (const key of ['frGroup', 'frBirth', 'frResidence', 'dkOrigin', 'dkAgeGroup', 'dkBirthGroup'])
      url.searchParams.delete(key)
  }
  for (const [field, value] of Object.entries(values)) {
    if (value == null || value === '') url.searchParams.delete(field)
    else url.searchParams.set(field, String(value))
  }
  if (location.href === url.href) return
  history.replaceState(history.state, '', url)
  window.dispatchEvent(new Event('society:location'))
}

export function useQuery() {
  const query = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  )
  return new URLSearchParams(query)
}

export function useData<T>(path?: string) {
  const [snapshot, store] = useState<{ path: string; data?: T; error?: boolean }>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!path) return
    const request = new AbortController()
    fetch('/atlas/society/' + path + '.json', { signal: request.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status))
        const data = (await response.json()) as T
        if (!request.signal.aborted) store({ path, data })
      })
      .catch(() => {
        if (!request.signal.aborted) store({ path, error: true })
      })
    return () => request.abort()
  }, [path, attempt])
  // Never show a previous country's observations beneath a new country title.
  return {
    data: snapshot?.path === path ? snapshot?.data : undefined,
    failed: snapshot?.path === path && !!snapshot?.error,
    retry: () => {
      store(undefined)
      retry((n) => n + 1)
    },
  }
}
