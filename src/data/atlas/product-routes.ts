import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { Purchases } from '../../model/trade-products.ts'

export function* buyers(): Generator<[string, Purchases]> {
  const root = 'src/data/atlas/'
  const read = (file: string) => JSON.parse(gunzipSync(readFileSync(root + file)).toString())
  for (const file of readdirSync(root + 'products').sort()) {
    if (file.endsWith('.json.gz')) yield [file.slice(0, 3), read('products/' + file)]
  }
  yield* Object.entries(read('other-buyers.json.gz') as Record<string, Purchases>)
}

// Keep the 4 million seller records serialized while transposing the buyer files.
export function routeFiles() {
  const products = new Map<string, string[]>()
  for (const [buyer, items] of buyers()) {
    for (const [code, list] of Object.entries(items)) {
      let parts = products.get(code)
      if (!parts) products.set(code, (parts = []))
      parts.push(JSON.stringify(buyer) + ':' + JSON.stringify(list))
    }
  }
  return products
}
