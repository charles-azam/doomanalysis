// Build-only join. The browser requests one product at a time.
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join } from 'node:path'
import iso from 'i18n-iso-countries'
import observations from './observations.json' with { type: 'json' }
import definitions from './product-names.json' with { type: 'json' }
import {
  market,
  ranking,
  isFarm,
  crops,
  farmInputs,
  staples,
  type Harvest,
  type Route,
  type Geography,
} from '../../model/agriculture.ts'
import { farmLabels } from './farm-labels.ts'
import { type Purchases } from '../../model/trade-products.ts'
const folder = 'src/data/atlas'
const read = <T>(path: string): T => JSON.parse(gunzipSync(readFileSync(join(folder, path))).toString())
const harvest = read<Record<string, Record<string, Harvest>>>('harvest.json.gz')
const paths: Record<string, Route[]> = {}
function add(buyer: string, purchases: Purchases) {
  for (const [code, list] of Object.entries(purchases)) {
    if (!isFarm(code)) continue
    const rows = (paths[code] ??= [])
    for (const [seller, value] of list) if (value > 0) rows.push([seller, buyer, value])
  }
}
for (const file of readdirSync(join(folder, 'products')).sort()) {
  if (file.endsWith('.json.gz')) add(file.slice(0, 3), read<Purchases>('products/' + file))
}
for (const [id, purchases] of Object.entries(read<Record<string, Purchases>>('other-buyers.json.gz'))) add(id, purchases)
export const countries: Record<string, Geography> = Object.fromEntries(
  observations.rows.map(({ id, name, numeric, point }) => [
    id,
    { id, name, numeric, point: point as Geography['point'], inAtlas: true },
  ]),
)
export const markets = Object.fromEntries(
  Object.entries(paths).map(([code, routes]) => [code, market({ code, routes, harvest: harvest[code] })]),
)
export const goods = Object.values(markets)
  .map((m) => {
    const code = m.code
    const full = (definitions as Record<string, string>)[code]
    const name = crops[code]?.[1] ?? farmInputs[code] ?? farmLabels[code] ?? full
    for (const { id } of m.countries)
      if (!countries[id])
        countries[id] = {
          id,
          numeric: iso.alpha3ToNumeric(id) ?? id,
          name: id === 'S19' ? 'Other Asia, nes' : (iso.getName(id, 'en', { select: 'alias' }) ?? id),
        }
    const top = (lens: 'tonnes' | 'exports' | 'imports') => ranking({ data: m, lens })[0]
    return {
      code,
      name,
      full,
      tonnes: m.world?.tonnes.at(-1),
      trade: m.trade,
      producer: top('tonnes') ?? null,
      seller: top('exports'),
      buyer: top('imports'),
    }
  })
  .sort((a, b) => {
    const priority = (code: string) =>
      staples.includes(code) ? staples.indexOf(code) : crops[code] ? 10 : farmInputs[code] ? 20 : 30
    return priority(a.code) - priority(b.code) || b.trade - a.trade
  })
export type Product = (typeof goods)[number]
