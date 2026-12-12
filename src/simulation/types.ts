import type { Grain } from '../atlas/reserves.ts'
import type { Location } from '../atlas/format.ts'
export const firstYear = 2027
export const lastYear = 2050
export const calendar = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i)
export const products = {
  rice: ['Rice', 'Milled equivalent'],
  wheat: ['Wheat', 'Grain equivalent'],
  maize: ['Maize', 'Corn'],
  oil: ['Crude oil', 'HS 270900'],
  lng: ['Liquefied natural gas', 'HS 271111'],
  urea: ['Urea', 'HS 310210'],
  copper: ['Copper cathodes', 'HS 740311'],
  solar: ['Solar modules', 'HS 854143'],
  equipment: ['Chipmaking equipment', 'HS 848620'],
  processors: ['Processors & controllers', 'HS 854231'],
  memory: ['Memory chips', 'HS 854232'],
  insulin: ['Insulin in doses', 'HS 300431'],
} as const
export type Product = keyof typeof products
export const keys = Object.keys(products) as Product[]
export const isGrain = (key: Product): key is Grain => key === 'rice' || key === 'wheat' || key === 'maize'
export type Pair = [from: string, to: string, amount: number]
export type MarketNode = {
  iso: string
  imports: number
  exports: number
  harvest: number
  capacity: number
  stock: number
  use: number
  reportedUse: number
  knownIn: number
  knownOut: number
}
export type Book = {
  key: Product
  unit: 't' | 'USD'
  nodes: Record<string, MarketNode>
  routes: Pair[]
  missing: number
  observed: number
}
export type PersonYear = { population: number; older: number; adults: number; children: number }
export type Place = Omit<Location, 'url'> & { url?: string; people?: PersonYear[] }
export type World = { harvests?: import('./seasons.ts').Library; books: Record<Product, Book>; places: Record<string, Place> }
export type Change = 'exports' | 'production' | 'demand'
/** Percent changes are in percentage units. End is inclusive. */
export type Shock = { global?: boolean; key: Product; iso: string; kind: Change; start: number; end: number; pct: number }
export type Rules = {
  priority: 'home' | 'contracts'
  brake?: number
  draw: number
  reroute: number
  sow: number
  nutrition: 'fixed' | 'population'
  fertilizer: number
}
export type Plan = { seed?: number; shocks: Shock[]; rules: Rules }
export const reference: Rules = { priority: 'contracts', brake: 0, draw: 1, reroute: 0, sow: 0, nutrition: 'fixed', fertilizer: 0 }
export const adaptive: Rules = { ...reference, priority: 'home', reroute: 0.1, sow: 0.1 }
export type Ledger = {
  iso: string
  opening: number
  production: number
  imports: number
  exports: number
  target: number
  use: number
  closing: number
  unallocated: number
  lost: number
  replaced: number
  extraSales: number
  shortfall: number
  direct: number
  secondary: number
  incomingLoss: number
  brake: number
  addedHarvest: number
  sown: number
  fertilizerLoss: number
}
export type Season = {
  year: number
  rows: Record<string, Ledger>
  lost: number
  replaced: number
  shortfall: number
  direct: number
  secondary: number
  boundaryCut: number
  iterations: number
  residual: number
  /** Indexed in frozen route order. Fractions apply to baseline, extra quantities are absolute. */
  delivered: Record<string, number>
  extra: Record<number, number>
}
export type Run = Record<Product, Season[]>
