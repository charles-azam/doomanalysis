import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { Purchases } from '../../src/model/trade-products.ts'

/**
 * Who sells the goods whose loss hurts, and who buys them from whom, from the same trade snapshot as the World pages (BACI, 2024).
 * node --experimental-strip-types scripts/century/goods.ts <temperature.csv> <folder of output in dollars>
 */
const goods: Record<string, { name: string; codes: string[] }> = {
  oil: { name: 'oil', codes: ['2709', '2710'] },
  gas: { name: 'natural gas', codes: ['2711'] },
  grain: { name: 'grain', codes: ['1001', '1003', '1005', '1006'] },
  fertilizer: { name: 'fertilizer', codes: ['3102', '3103', '3104', '3105'] },
  chips: { name: 'chips', codes: ['8542'] },
  copper: { name: 'copper', codes: ['2603', '7403'] },
  magnets: { name: 'rare earths and magnets', codes: ['2846', '2805', '8505'] },
  batteries: { name: 'batteries', codes: ['8507'] },
  medicine: { name: 'medicines', codes: ['3003', '3004'] },
}
const known = new Set((JSON.parse(readFileSync('src/data/century/starts/2025.json', 'utf8')) as { countries: { iso3: string }[] }).countries.map((country) => country.iso3))
const round = (value: number): number => Number(value.toFixed(4))
const bought = Object.fromEntries(
  readdirSync('src/data/atlas/products').filter((file) => known.has(file.slice(0, 3))).map((file) => [file.slice(0, 3), JSON.parse(gunzipSync(readFileSync(`src/data/atlas/products/${file}`)).toString()) as Purchases]),
)
const out = Object.entries(goods).map(([id, good]) => {
  const sold = new Map<string, number>()
  const buyers: Record<string, [string, number][]> = {}
  const spent: Record<string, number> = {}
  let world = 0
  for (const [buyer, purchases] of Object.entries(bought)) {
    const from = new Map<string, number>()
    let total = 0
    for (const code of good.codes) for (const [origin, usd] of purchases[code] ?? []) {
      // The trade source files Taiwan under "Other Asia, not elsewhere specified".
      const seller = origin === 'S19' ? 'TWN' : origin
      from.set(seller, (from.get(seller) ?? 0) + usd)
      sold.set(seller, (sold.get(seller) ?? 0) + usd)
      total += usd
      world += usd
    }
    if (total === 0) continue
    spent[buyer] = total
    buyers[buyer] = [...from].filter(([seller, usd]) => known.has(seller) && usd / total >= 0.05).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([seller, usd]) => [seller, round(usd / total)])
  }
  const sellers = [...sold].filter(([seller, usd]) => known.has(seller) && usd / world >= 0.01).sort((a, b) => b[1] - a[1]).map(([seller, usd]) => [seller, round(usd / world)] as [string, number])
  // Net purchases in dollars: what a price rise takes from a buyer, or gives to a seller.
  const net = Object.fromEntries([...known].map((iso3) => [iso3, Math.round(((spent[iso3] ?? 0) - (sold.get(iso3) ?? 0)) / 1e6)]).filter(([, value]) => value !== 0))
  return { id: id, name: good.name, world: Math.round(world / 1e6), sellers: sellers, buyers: buyers, net: net }
})
// Average yearly temperature over land, 2015 to 2024 (ERA5 through Our World in Data).
const sums = new Map<string, { sum: number; count: number }>()
for (const line of readFileSync(process.argv[2], 'utf8').split('\n').slice(1)) {
  const [, code, month, value] = line.split(',')
  if (!known.has(code) || month < '2015' || month >= '2025') continue
  const entry = sums.get(code) ?? { sum: 0, count: 0 }
  sums.set(code, { sum: entry.sum + Number(value), count: entry.count + 1 })
}
// That table leaves out four countries. Theirs are the averages of 1995 to 2014 from the same ERA5 data (World Bank, Climate Change Knowledge Portal). Kosovo takes a neighbour's in the engine.
const temperature = { ...Object.fromEntries([...sums].map(([code, { sum, count }]) => [code, Number((sum / count).toFixed(1))])), MDV: 27.2, MLT: 19.3, SGP: 27, TWN: 20.3 } as Record<string, number>
// Trade is counted in dollars and output at the prices of its own country. What a unit of output is worth in dollars: output in dollars of 2024 (World Bank, NY.GDP.MKTP.CD), or of the last year it has, over the panel's output of that year.
// The World Bank lacks five places. Four take the International Monetary Fund's figure (April 2025), and North Korea the middle of all countries.
type Listed = { countryiso3code: string; date: string; value: number | null }
type Doc = { period: string[]; value: (number | string)[]; dimensions: { 'weo-country': string } }
const { countries: record } = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as { countries: Record<string, { gdp: (number | null)[]; pop: (number | null)[] }> }
const listed = (JSON.parse(readFileSync(`${process.argv[3]}/w.json`, 'utf8')) as [unknown, Listed[]])[1]
const fund = (JSON.parse(readFileSync(`${process.argv[3]}/imf.json`, 'utf8')) as { series: { docs: Doc[] } }).series.docs
const usd = [...listed.map((row) => ({ iso3: row.countryiso3code, year: Number(row.date), value: row.value })), ...fund.flatMap((doc) => doc.period.map((year, k) => ({ iso3: doc.dimensions['weo-country'], year: Number(year), value: typeof doc.value[k] === 'number' ? doc.value[k] * 1e9 : null })))]
  .filter((row): row is { iso3: string; year: number; value: number } => known.has(row.iso3) && row.value !== null && row.year >= 2019 && row.year <= 2024).sort((a, b) => a.year - b.year)
const dollars: Record<string, number> = {}
for (const { iso3, year, value } of usd) {
  const { gdp, pop } = record[iso3], [income, people] = [gdp[year - 1960], pop[year - 1960]]
  if (income !== null && people !== null) dollars[iso3] = round(value / (income * people))
}
const middle = Object.values(dollars).sort((a, b) => a - b)[Math.floor(Object.keys(dollars).length / 2)]
for (const iso3 of known) dollars[iso3] ??= middle
writeFileSync('src/data/century/goods.json', `${JSON.stringify({ year: 2024, goods: out, temperature: temperature, dollars: dollars })}\n`)
for (const good of out) console.log(good.name, `$${Math.round(good.world / 1000)}bn`, good.sellers.slice(0, 5).map(([seller, share]) => `${seller} ${Math.round(share * 100)}%`).join(' '))
console.log('no temperature:', [...known].filter((iso3) => temperature[iso3] === undefined).join(' '), '| COL', temperature.COL, 'FRA', temperature.FRA, 'NGA', temperature.NGA)
