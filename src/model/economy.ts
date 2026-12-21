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
type Buyers = Iterable<[string, Purchases]>
// Each BACI flow enters the seller's and buyer's accounts once, including trade outside the mapped countries.
export function nationalAccounts({ countries, buyers }: { countries: string[]; buyers: Buyers }) {
  const accounts = new Map(countries.map((id) => [id, new Map<string, ProductAccount>()]))
  function entry(id: string, code: string) {
    const book = accounts.get(id)
    if (!book) return
    let row = book.get(code)
    if (!row) {
      row = { code, sold: 0, bought: 0 }
      book.set(code, row)
    }
    return row
  }
  for (const [buyer, items] of buyers)
    for (const [code, flows] of Object.entries(items)) {
      const imports = entry(buyer, code)
      for (const [seller, value] of flows) {
        if (value <= 0) continue
        if (imports) {
          imports.bought += value
          if (value > (imports.supplier?.value ?? 0)) imports.supplier = { id: seller, value }
        }
        const exports = entry(seller, code)
        if (exports) {
          exports.sold += value
          if (value > (exports.client?.value ?? 0)) exports.client = { id: buyer, value }
        }
      }
    }
  return new Map(
    [...accounts].map(([id, rows]) => [
      id,
      [...rows.values()].filter((r) => r.bought || r.sold).sort((a, b) => b.sold - a.sold || a.code.localeCompare(b.code)),
    ]),
  )
}
export function productAccounts({ country, buyers }: { country: string; buyers: Buyers }) {
  return nationalAccounts({ countries: [country], buyers }).get(country)!
}
export function bilateralGoods({
  country,
  partner,
  imports,
  foreign,
}: {
  country: string
  partner: string
  imports: Purchases
  foreign: Purchases
}): ProductAccount[] {
  const result: ProductAccount[] = []
  for (const code of new Set([...Object.keys(imports), ...Object.keys(foreign)])) {
    const sold = foreign[code]?.find(([id]) => id === country)?.[1] ?? 0
    const bought = imports[code]?.find(([id]) => id === partner)?.[1] ?? 0
    if (sold || bought) result.push({ code, sold, bought })
  }
  return result
}
export const concentrated = (r: ProductAccount) => (r.supplier?.value ?? 0) > r.bought / 2
export const balance = (r: ProductAccount) => r.sold - r.bought
export const orderBy = {
  total: (r: ProductAccount) => r.sold + r.bought,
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
