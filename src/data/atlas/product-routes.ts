import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { asiaNes, baciPlace, taiwan, type Purchases } from '../../model/trade-products.ts'

const root = 'src/data/atlas/'
const read = (file: string) => JSON.parse(gunzipSync(readFileSync(root + file)).toString())

export function* buyers(): Generator<[string, Purchases]> {
  for (const file of readdirSync(root + 'products').sort()) {
    if (file.endsWith('.json.gz')) yield [file.slice(0, 3), read('products/' + file)]
  }
  yield* Object.entries(read('other-buyers.json.gz') as Record<string, Purchases>)
}

function named(purchases: Purchases): Purchases {
  return Object.fromEntries(
    Object.entries(purchases).map(([code, list]) => [code, list.map(([id, value]) => [baciPlace(id), value])]),
  )
}

/** The Economy pages show BACI code 490 as Taiwan. Industry snapshots keep the BACI label. */
export function* economyBuyers(): Generator<[string, Purchases]> {
  for (const [id, purchases] of buyers()) yield [baciPlace(id), named(purchases)]
}

export function economyPurchases(id: string): Purchases | null {
  if (id === taiwan) return named(read('other-buyers.json.gz')[asiaNes])
  const file = 'products/' + id + '.json.gz'
  return existsSync(root + file) ? named(read(file)) : null
}

// Keep the 4 million seller records serialized while transposing the buyer files.
export function routeFiles() {
  const products = new Map<string, string[]>()
  for (const [buyer, items] of economyBuyers()) {
    for (const [code, list] of Object.entries(items)) {
      let parts = products.get(code)
      if (!parts) products.set(code, (parts = []))
      parts.push(JSON.stringify(buyer) + ':' + JSON.stringify(list))
    }
  }
  return products
}
