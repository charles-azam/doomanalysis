import type { Purchases } from './trade-products.ts'
export type Partner = { id: string; value: number }
export type ProductAccount = { code: string; sold: number; bought: number; client?: Partner; supplier?: Partner }
export type Production = {
  slug: string
  code: string
  title: string
  period: string
  unit: string
  value: number
  rank: number
  source: string
}
export type Account = { goods: ProductAccount[]; output: Production[] }
export function productAccounts({ country, buyers }: { country: string; buyers: Iterable<[string, Purchases]> }) {
  const accounts = new Map<string, ProductAccount>()
  for (const [buyer, items] of buyers)
    for (const [code, flows] of Object.entries(items)) {
      for (const [seller, value] of flows) {
        if (value <= 0 || (buyer !== country && seller !== country)) continue
        let row = accounts.get(code)
        if (!row) {
          row = { code, sold: 0, bought: 0 }
          accounts.set(code, row)
        }
        if (buyer === country) {
          row.bought += value
          if (value > (row.supplier?.value ?? 0)) row.supplier = { id: seller, value }
        } else {
          row.sold += value
          if (value > (row.client?.value ?? 0)) row.client = { id: buyer, value }
        }
      }
    }
  return [...accounts.values()].sort((a, b) => b.sold - a.sold || a.code.localeCompare(b.code))
}
export const concentrated = (r: ProductAccount) => (r.supplier?.value ?? 0) > r.bought / 2
export const balance = (r: ProductAccount) => r.sold - r.bought
export const orderBy = {
  exports: (r: ProductAccount) => r.sold,
  imports: (r: ProductAccount) => r.bought,
  surplus: balance,
  deficit: (r: ProductAccount) => -balance(r),
  majority: (r: ProductAccount) => (concentrated(r) ? r.bought : 0),
}
export type TradeOrder = keyof typeof orderBy
export function sortProducts({ goods, order }: { goods: ProductAccount[]; order: TradeOrder }) {
  const key = orderBy[order]
  return goods.filter((g) => key(g) > 0).sort((a, b) => key(b) - key(a))
}
