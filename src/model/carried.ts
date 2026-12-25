/** The pages about two countries at once. */
const pairs: readonly string[] = ['/societies/', '/societies/migration/', '/societies/relations/', '/economy/']

/** The country of an address: in its query, or in the path of a page about what divides one country. */
const countryOf = ({ searchParams, pathname }: URL): string | null =>
  searchParams.get('country') ?? /^\/societies\/divides\/([a-z]{3})\/$/.exec(pathname)?.[1].toUpperCase() ?? null

/** The address of another subject with the country the reader is looking at, and with its partner where both pages show a pair. */
export function carried({ from, to }: { from: URL; to: URL }): URL {
  const next = new URL(to), country = countryOf(from)
  const kept = {
    country: country,
    partner: country !== null && pairs.includes(from.pathname) && pairs.includes(to.pathname) ? from.searchParams.get('partner') : null,
  }
  for (const [key, value] of Object.entries(kept)) {
    if (value === null) next.searchParams.delete(key)
    else next.searchParams.set(key, value)
  }
  return next
}
