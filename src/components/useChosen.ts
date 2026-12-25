import { useLayoutEffect, useState } from 'react'

const inAddress = (countries: readonly { id: string }[]) => {
  const requested = new URLSearchParams(location.search).get('country')
  return countries.find((country) => country.id === requested)?.id ?? ''
}
/** The page is served on the world. A script in it hides that map while the country of the address is being restored. */
export const revealStart = () =>
  document.querySelector('.today[data-restoring]')?.removeAttribute('data-restoring')

/** The country in the address, and none until the reader chooses one. */
export function useChosen({ countries }: { countries: readonly { id: string }[] }) {
  const [id, select] = useState('')
  useLayoutEffect(() => {
    const restore = () => select(inAddress(countries))
    restore()
    revealStart()
    addEventListener('popstate', restore)
    return () => removeEventListener('popstate', restore)
  }, [countries])
  return [id, select] as const
}
