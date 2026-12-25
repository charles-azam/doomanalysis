const plain = (name: string): string => name.normalize('NFD').replace(/\p{M}/gu, '').replace(/^the /i, '').toLowerCase().trim()
/** What people also call a country, the pages of the site among them. */
const also: Record<string, string[]> = { COD: ['dr congo', 'drc'], USA: ['usa', 'us', 'america'], GBR: ['uk', 'britain', 'england'], ARE: ['uae'], CIV: ['ivory coast'], TUR: ['turkiye'], CZE: ['czechia', 'czech republic'], MMR: ['burma'], SWZ: ['swaziland'] }
/** The country a hand has typed: its whole name, or on Enter the first whose name begins with it, or holds it. */
export function countryOf({ typed, countries, enter }: { typed: string; countries: [string, string][]; enter: boolean }): string | null {
  const asked = plain(typed), named = countries.map(([iso3, name]) => ({ iso3: iso3, name: plain(name) }))
  if (asked === '') return null
  const whole = named.find((entry) => entry.name === asked || (enter && also[entry.iso3]?.includes(asked)))
  // "Niger" may still become "Nigeria" under the hand.
  if (whole && (enter || !named.some((entry) => entry !== whole && entry.name.startsWith(asked)))) return whole.iso3
  return enter ? ((whole ?? named.find((entry) => entry.name.startsWith(asked)) ?? named.find((entry) => entry.name.includes(asked)))?.iso3 ?? null) : null
}
