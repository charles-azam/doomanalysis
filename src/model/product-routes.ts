import type { Purchases } from './trade-products.ts'
import type { Trade } from '../data/atlas/metrics.ts'
export type ProductRoutes = Record<string, Purchases[string]>
export type Direction = 'exports' | 'imports' | 'total'
export type PartnerTrade = Pick<Trade, 'exports' | 'imports'>
export function routeTrade({ routes, id }: { routes: ProductRoutes; id: string }): PartnerTrade {
  const imports: Record<string, number> = {},
    exports: Record<string, number> = {}
  let sold = 0,
    bought = 0
  for (const [supplier, v] of routes[id] ?? []) {
    if (v <= 0) continue
    imports[supplier] = v
    bought += v
  }
  for (const [buyer, suppliers] of Object.entries(routes)) {
    const value = suppliers.find(([supplier]) => supplier === id)?.[1]
    if (!value) continue
    exports[buyer] = value
    sold += value
  }
  imports.G001 = bought
  exports.G001 = sold
  return { exports, imports }
}

export function routeShare({ trade, partner, sort }: { trade: PartnerTrade; partner: string; sort: Direction }) {
  const value = (key: string) =>
    (sort === 'imports' ? 0 : (trade.exports[key] ?? 0)) + (sort === 'exports' ? 0 : (trade.imports[key] ?? 0))
  const total = value('G001')
  return total > 0 ? (100 * value(partner)) / total : undefined
}
export function routeFile(code: string) {
  return '/atlas/routes/' + code + '.json'
}

export function exchange({ routes, home, peer }: { routes: ProductRoutes; home: string; peer: string }) {
  const accounts = new Map([home, peer].map((id) => [id, routeTrade({ routes, id })]))
  return [
    [home, peer],
    [peer, home],
  ]
    .flatMap(([seller, buyer]) => {
      const supply = accounts.get(seller)!,
        demand = accounts.get(buyer)!
      const value = supply.exports[buyer]
      if (!value) return []
      return [
        {
          seller,
          buyer,
          value,
          exportShare: routeShare({ trade: supply, partner: buyer, sort: 'exports' })!,
          importShare: routeShare({ trade: demand, partner: seller, sort: 'imports' })!,
          totalExports: supply.exports.G001,
          totalImports: demand.imports.G001,
        },
      ]
    })
    .sort((a, b) => b.value - a.value)
}

/** IMF directions can be missing. BACI balances treat an unrecorded side as zero only for observed pairs. */
export function tradeTotals({ trade, partner, product }: { trade?: PartnerTrade; partner: string; product: string }) {
  const key = partner || 'G001'
  const sold = trade?.exports[key]
  const bought = trade?.imports[key]
  const recorded = sold != null || bought != null
  const balance = recorded && (product || (sold != null && bought != null)) ? (sold ?? 0) - (bought ?? 0) : undefined
  return { sold, bought, balance, recorded }
}
