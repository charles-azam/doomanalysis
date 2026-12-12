import { load, places, trade } from '../atlas/data.ts'
import { population, type Demographics } from '../atlas/population.ts'
import { eu27, type ReserveData } from '../atlas/reserves.ts'
import { archiveHarvests } from './seasons.ts'
import { network, type Corridors } from './network.ts'
import { isGrain, keys, type World, type Product, type Place, type PersonYear } from './types.ts'
const years = [2024, 2030, 2040, 2050]
const measures = ['population', 'adults', 'children', 'older'] as const
function people({ iso }: { iso: string }): PersonYear[] | undefined {
  const codes = iso === 'EU27' ? eu27 : [iso]
  const series: PersonYear[] = []
  for (const year of years) {
    const values = { population: 0, adults: 0, children: 0, older: 0 }
    for (const code of codes) {
      const row = population.countries[code]?.series.find((r: Demographics) => r.year === year)
      if (!row) return
      for (const k of measures) values[k] += row[k]
    }
    series.push(values)
  }
  return series
}
export function worldInputs(): World {
  const raw = load<{ books: Record<Product, Corridors> }>('corridors')
  const reserves = load<ReserveData>('reserves')
  const records: Record<string, Place> = Object.fromEntries(places.map((p) => [p.iso, { ...p, people: people({ iso: p.iso }) }]))
  records.EU27 = { iso: 'EU27', name: 'European Union', people: people({ iso: 'EU27' }) }
  const books = {} as World['books']
  for (const key of keys) {
    const balances = isGrain(key)
      ? Object.fromEntries(
          Object.entries(reserves.countries).flatMap(([iso, g]) => {
            const row = g[key]?.find((r) => r.year === 2024)
            return row ? [[iso, row]] : []
          }),
        )
      : {}
    const book = network({ key, source: raw.books[key], balances })
    if (isGrain(key))
      for (const n of Object.values(book.nodes))
        n.capacity = 1000 * Math.max(...reserves.countries[n.iso][key]!.filter((r) => r.year <= 2024).map((r) => r.closing))
    for (const iso of Object.keys(book.nodes))
      records[iso] ??= { iso, name: trade.names[iso] ?? reserves.names[iso] ?? iso, people: people({ iso }) }
    books[key] = book
  }
  return { places: records, books, harvests: archiveHarvests({ data: reserves }) }
}
