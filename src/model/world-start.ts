/** What the world map of a page shades before the reader chooses a country. */
export type WorldMeasure = {
  title: string
  unit: string
  /** The year or years of the figures. */
  when: string
  source: { label: string; href: string }
  values: Record<string, number>
  /** A word that goes with the figure of a country, such as the name of its largest supplier. */
  words?: Record<string, string>
  /** The steps of the key. Without them the key follows the values. */
  ticks?: number[]
  /** What the address keeps once a country is chosen, for the page to open on the same measure. */
  keep?: Record<string, string>
}

/** The countries offered beside the picker, the same for every reader. */
export const quickCountries = ['USA', 'CHN', 'IND', 'NGA', 'BRA'] as const

/** Those of them that the page has, in that order. */
export function quickLinks<T extends { id: string }>({ countries }: { countries: T[] }): T[] {
  return quickCountries.flatMap((id) => countries.filter((country) => country.id === id))
}
