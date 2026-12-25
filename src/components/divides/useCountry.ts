import { useSyncExternalStore } from 'react'

function subscribe(changed: () => void): () => void {
  window.addEventListener('popstate', changed)
  return () => window.removeEventListener('popstate', changed)
}
const requested = (): string => new URL(location.href).searchParams.get('country') ?? ''

/** The country named in the address, empty while the page is still the static one. */
export const useCountry = (): string => useSyncExternalStore(subscribe, requested, () => '')
