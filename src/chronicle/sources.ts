import source from '../../research/astra/national/sources.json' with { type: 'json' }

// World Bank and UN estimates can share inputs. The UN projection years never enter the check.
export const mortalitySource = source
const countries: Record<string, { name: string; life: number[] }> = source.countries

/** life holds consecutive annual WDI estimates starting in 2020, as in the frozen national packet. */
export function compareMortality({ iso, life }: { iso: string; life: readonly (number | null)[] }) {
  if (!Object.hasOwn(countries, iso)) return []
  return source.years.flatMap((year, i) => {
    const wpp = countries[iso].life[i]
    const wdi = life[year - 2020]
    if (wdi == null || !Number.isFinite(wdi) || !Number.isFinite(wpp)) return []
    return [{ year, wdi, wpp, difference: wdi - wpp }]
  })
}
