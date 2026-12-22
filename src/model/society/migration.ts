import { figure, keyedScale, share } from './figures.ts'

export function tradeSelection({ query }: { query: URLSearchParams }) {
  const product = query.get('product'),
    flow = query.get('flow')
  const hs = product && /^\d{4}$/.test(product) ? '&product=' + product : ''
  return hs + (flow === 'imports' || flow === 'exports' || flow === 'total' ? '&flow=' + flow : '')
}

export type StockSeries = (number | null)[]
export type StockRows = Record<string, StockSeries>
export type StockPlace = {
  name: string
  region: string
  code: number
  basis: string
  coverage: string
  boundary: string
  population: StockSeries
  residents: StockSeries
  abroad: StockSeries
  residentWomen: StockSeries
  abroadWomen: StockSeries
}
export type StockAtlas = {
  years: number[]
  places: Record<string, StockPlace>
}
export type StockBook = StockAtlas & {
  origins: Record<string, StockRows>
  women: Record<string, StockRows>
}
export type StockProfile = {
  years: number[]
  origins: StockRows
  destinations: StockRows
  originWomen: StockRows
  destinationWomen: StockRows
}

// Keep omitted pairs absent. A published numeric zero is a different observation.
export function stockProfile({ book, id }: { book: StockBook; id: string }): StockProfile {
  const destinations: StockRows = {}
  const destinationWomen: StockRows = {}
  for (const [location, origins] of Object.entries(book.origins)) {
    if (origins[id]) {
      destinations[location] = origins[id]
      destinationWomen[location] = book.women[location][id]
    }
  }
  return {
    years: book.years,
    origins: book.origins[id] ?? {},
    destinations,
    originWomen: book.women[id] ?? {},
    destinationWomen,
  }
}

export const internationalStock = 'https://www.un.org/development/desa/pd/content/international-migrant-stock'
const unFiles =
  'https://www.un.org/development/desa/pd/sites/www.un.org.development.desa.pd/files/undesa_pd_2024_ims_stock_by_sex'
export const stockSources = {
  origins: unFiles + '_and_origin.xlsx',
  destinations: unFiles + '_and_destination.xlsx',
  pairs: unFiles + '_destination_and_origin.xlsx',
}
export const stockArchives = {
  origins: 'https://snapshots.owid.io/20/391e8fa667aad661f68a5a045ddbfa',
  destinations: 'https://snapshots.owid.io/82/d3edb8acd1c608e77b77390719418d',
  pairs: 'https://snapshots.owid.io/ed/f2157cf0b0bf3baee88a3c117bfcaa',
}
export type Scope = 'origins' | 'destinations' | 'global'
export type Unit = 'people' | 'share'

export function stockScale({ scope, unit }: { scope: Scope; unit: Unit }) {
  const global = scope === 'global'
  if (unit === 'share') {
    return keyedScale({
      unit: '% of destination population',
      breaks: global ? [0, 2, 5, 15, 30, 100] : [0, 0.01, 0.1, 1, 10, 100],
    })
  }
  return keyedScale({
    unit: 'people',
    breaks: global ? [0, 50000, 500000, 2000000, 10000000, 60000000] : [0, 1000, 10000, 100000, 1000000, 12000000],
  })
}

export function stockFigure(value: number | null | undefined, unit: Unit, full = false) {
  return figure({
    value,
    decimals: unit === 'people' ? 0 : full ? 4 : 2,
    abbreviated: !full,
    suffix: unit === 'people' ? '' : '%',
  })
}

export function basis({ code }: { code?: string }) {
  if (!code) return 'No separate estimate'
  const method = code.includes('I')
    ? 'Imputed'
    : code.includes('B') && code.includes('C')
      ? 'Birthplace & citizenship'
      : code.includes('B')
        ? 'Birthplace'
        : code.includes('C')
          ? 'Citizenship'
          : 'Unspecified'
  return method + (code.includes('R') ? ' + displacement records' : '')
}

export type Measurement = {
  count?: number | null
  female?: number | null
  population?: number | null
  percentage?: number
  basis?: string
}

export function measureStock({
  place,
  series,
  females,
  index,
}: {
  place?: StockPlace
  series?: StockSeries
  females?: StockSeries
  index: number
}): Measurement {
  const count = series?.[index]
  const population = place?.population[index]
  return {
    count,
    population,
    female: females?.[index],
    basis: place?.basis,
    percentage: share({ count, total: population }),
  }
}

export function pairStock({
  atlas,
  profile,
  id,
  partner,
  index,
}: {
  atlas: StockAtlas
  profile: StockProfile
  id: string
  partner: string
  index: number
}) {
  return {
    origins: measureStock({
      place: atlas.places[id],
      series: profile.origins[partner],
      females: profile.originWomen[partner],
      index,
    }),
    destinations: measureStock({
      place: atlas.places[partner],
      series: profile.destinations[partner],
      females: profile.destinationWomen[partner],
      index,
    }),
  }
}

export function countryStock({ atlas, id, index }: { atlas: StockAtlas; id: string; index: number }) {
  const place = atlas.places[id]
  return {
    origins: measureStock({ place, series: place?.residents, females: place?.residentWomen, index }),
    // The global stock from one place has no single destination denominator.
    destinations: measureStock({ series: place?.abroad, females: place?.abroadWomen, index }),
  }
}

export function valueOf({ cell, unit }: { cell: Measurement; unit: Unit }) {
  return (unit === 'people' ? cell.count : cell.percentage) ?? undefined
}

export function numberOf({ cell }: { cell: Measurement }) {
  if (cell.count == null) return 'No separate estimate'
  if (cell.percentage == null) return stockFigure(cell.count, 'people', true) + ' people'
  return (
    stockFigure(cell.count, 'people', true) +
    ' ÷ ' +
    stockFigure(cell.population, 'people', true) +
    ' = ' +
    stockFigure(cell.percentage, 'share', true)
  )
}

export type StockPartner = ReturnType<typeof pairStock> & {
  name: string
  region: string
  id: string
}

export function reportedPartners({
  atlas,
  profile,
  id,
  index,
  names,
}: {
  atlas: StockAtlas
  profile: StockProfile
  id: string
  index: number
  names: Map<string, string>
}): StockPartner[] {
  const ids = new Set([...Object.keys(profile.origins), ...Object.keys(profile.destinations)])
  return Array.from(ids, (partner) => ({
    id: partner,
    name: names.get(partner) ?? atlas.places[partner].name,
    region: atlas.places[partner].region,
    ...pairStock({ atlas, profile, id, partner, index }),
  }))
}

export function reportedTotal({ cells }: { cells: Measurement[] }) {
  const observations = cells.filter((cell) => cell.count != null)
  return {
    total: observations.length ? observations.reduce((sum, cell) => sum + cell.count!, 0) : undefined,
    covered: observations.length,
    represented: cells.length,
  }
}
