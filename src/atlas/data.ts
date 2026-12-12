import { readFileSync } from 'node:fs'
import { placeOf } from '../data/places.ts'
import { groups, type Country, type Indicator, type Location, type Point } from './format.ts'

export const load = <T>(file: string): T => JSON.parse(readFileSync('src/data/atlas/' + file + '.json', 'utf8')) as T
export const { countries, indicators, release, richWorldConsumption } = load<{
  richWorldConsumption: Point[]
  release: Record<string, string>
  countries: Record<string, Country>
  indicators: Indicator[]
}>('series')
export const indicatorMap = Object.fromEntries(indicators.map((i) => [i.id, i]))
export const world = countries.WLD
// Marker positions for places absent from placeOf. geoCentroid on world-atlas/countries-10m
// (Jersey for the combined Channel Islands series), rounded to two decimal degrees.
const extra: Record<string, Point> = { GIB: [-5.35, 36.13], CHI: [-2.13, 49.22], TUV: [178.53, -7.77], XKX: [20.87, 42.57] }
export const places: Location[] = Object.entries(countries)
  .filter(([iso]) => iso !== 'WLD')
  .map(([iso, c]) => {
    const p = placeOf({ iso3: iso })
    const name = p && !p.name.includes('.') && !['MKD', 'PSE'].includes(iso) ? p.name : c.name
    const slug =
      name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || iso.toLowerCase()
    return { iso, name, url: '/world/' + slug + '/', numeric: p?.numeric, point: p?.point ?? extra[iso] }
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))
export const byISO = Object.fromEntries(places.map((p) => [p.iso, p]))
export const families = Object.entries(groups)
  .map(([id, name]) => ({ id, name, items: indicators.filter((i) => i.group === id) }))
  .filter((g) => g.items.length)
export const observations = Object.values(countries).reduce(
  (total, c) => total + Object.values(c.series).reduce((s, v) => s + v.length, 0),
  0,
)
export function comparisons({ id, year }: { id: string; year: number }) {
  return places
    .flatMap((p) => {
      const v = countries[p.iso].series[id]?.find((v) => v[0] === year)
      return v ? [{ ...p, value: v[1] }] : []
    })
    .sort((a, b) => b.value - a.value)
}
export function commonYear({ id }: { id: string }) {
  const counts = new Map<number, number>()
  for (const p of places) for (const [year] of countries[p.iso].series[id] ?? []) counts.set(year, (counts.get(year) ?? 0) + 1)
  const threshold = Math.max(...counts.values()) * 0.8
  return Math.max(
    ...Array.from(counts.entries())
      .filter(([, n]) => n >= threshold)
      .map(([year]) => year),
  )
}
export type Quote = { source: { article: string; revision: number; date: string }; text: string }
const archive = JSON.parse(readFileSync('src/data/deep/struggles.json', 'utf8')) as {
  countries: { iso3: string; struggles: { quotes: Quote[] }[] }[]
}
export const quotes = Object.fromEntries(
  archive.countries.map((c) => [c.iso3, [...new Map(c.struggles.flatMap((s) => s.quotes).map((q) => [q.text, q])).values()]]),
) as Record<string, Quote[]>
export const keySeries = [
  'life_expectancy',
  'electricity_per_capita',
  'fertility',
  'water_access',
  'gdp_per_capita',
  'co2_per_capita',
  'energy_per_capita',
  'electricity_access',
  'population',
  'urban',
  'female_labor',
  'forest',
]
export function featured({ entity, limit }: { entity: Country; limit: number }) {
  return keySeries
    .filter((id) => entity.series[id]?.length)
    .slice(0, limit)
    .map((id) => ({ indicator: indicatorMap[id], points: entity.series[id] }))
}
export type Balance = {
  id: string
  name: string
  group: string
  unit: string
  definition: string
  source: string
  url: string
  terms: { id: string; name: string; unit?: string; formula?: string }[]
}
export type Sheet = { year: number; values: Record<string, number>; flags?: string[]; status?: Record<string, string> }
export const balances = load<{
  worldPrimaryTJ: Record<number, number>
  citations: string[]
  systems: Balance[]
  countries: Record<string, Record<string, Sheet>>
}>('balances')
// The physical sources also report areas without a WDI profile. The 50m map groups
// these French territories under France. Use centroids of the respective largest polygons.
const separate: Record<string, Point> = {
  GUF: [-53.25, 3.92], GLP: [-61.67, 16.17], MTQ: [-61.02, 14.66], REU: [55.54, -21.12],
}
const areaNames: Record<string, string> = {
  GUF:'French Guiana', GLP:'Guadeloupe', MTQ:'Martinique', REU:'Réunion',
  COK:'Cook Islands', FLK:'Falkland Islands', SPM:'Saint Pierre and Miquelon',
}
export const otherAreas: Location[] = Object.keys(balances.countries)
  .filter(iso=>iso!=='WLD' && !byISO[iso])
  .map(iso=>{
    const place = placeOf({ iso3: iso })
    const name = areaNames[iso] ?? place?.name
    const point = separate[iso] ?? place?.point
    if (!name || !point) throw Error('Review geography for ' + iso)
    return {iso, name, url:'/production/'+iso.toLowerCase()+'/', numeric:iso==='GUF'?'254':place?.numeric,
      point:iso==='ATA'?undefined:point}
  })
export const physicalPlaces = [...places,...otherAreas].sort((a,b)=>a.name.localeCompare(b.name,'en'))
export const physicalByISO = Object.fromEntries(physicalPlaces.map(p=>[p.iso,p]))
export type Side = { total: number; partners: [string, number][]; products: [string, number, string, number][] }
type Ledger = { products: Record<string, string>; countries: Record<string, { imports: Side; exports: Side }> }
export const trade = load<{
  total: number
  licenseUrl: string
  essentials?: Ledger
  year: number
  source: string
  url: string
  license: string
  names: Record<string, string>
  products: Record<string, string>
  countries: Record<string, { imports: Side; exports: Side }>
}>('trade')
export const directions = ['imports', 'exports'] as const
export const tradeName = (iso: string) => byISO[iso]?.name ?? trade.names[iso] ?? iso
export const tradeURL = (id: string) => '/goods/' + id + '/'
export function coverage({ id }: { id: string }) {
  const samples = Object.values(countries).flatMap((c) => (c.series[id] ? [c.series[id]] : []))
  return {
    n: samples.length - (world.series[id] ? 1 : 0),
    first: Math.min(...samples.map((v) => v[0][0])),
    last: Math.max(...samples.map((v) => v[v.length - 1][0])),
  }
}
