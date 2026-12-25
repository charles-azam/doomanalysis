/** The address of a country's own page, from its name as the statistics write it: "Türkiye" would be another page than "Turkey". */
export const slugOf = ({ name }: { name: string }): string =>
  name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const countryPath = ({ name }: { name: string }): string => `/countries/${slugOf({ name: name })}/`
