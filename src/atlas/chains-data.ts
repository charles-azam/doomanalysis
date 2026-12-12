import { balances, physicalByISO as byISO, load, trade, tradeName } from './data.ts'
import { diagram } from './chains.ts'
import { companies, examples, sources } from './companies.ts'
import type { OilData } from '../simulation/oil.ts'

type Route = [string, string, number]
export const networks = load<{
  year: number
  release: string
  sha256: string
  products: Record<string, { label: string; years: Record<number, Route[]> }>
}>('networks')

type Amount = { iso: string; value: number; buyer?: string; amount?: number }
type Measure = {
  basis: string
  title: string
  year: number
  total: number
  rows: Amount[]
  history: { year: number; total: number; values: Record<string, number> }[]
  unit: string
  source: string
  url: string
  path?: string
}

export function aggregateExports({ routes }: { routes: Route[] }) {
  const suppliers = new Map<string, Amount>()
  for (const [iso, buyer, amount] of routes) {
    const row = suppliers.get(iso) ?? { iso, value: 0 }
    row.value += amount
    if (amount > (row.amount ?? 0) || (amount === row.amount && buyer < row.buyer!)) {
      row.amount = amount
      row.buyer = buyer
    }
    suppliers.set(iso, row)
  }
  return [...suppliers.values()]
}

function exportsFor({ hs }: { hs: string }): Measure {
  const product = networks.products[hs]
  const set = trade.essentials!
  const rows = product ? aggregateExports({ routes: product.years[trade.year] }) :
    Object.entries(set.countries).flatMap(([iso, c]) => {
      const row = c.exports.products.find(([id]) => id === hs)
      return row ? [{ iso, value: row[1], buyer: row[2], amount: row[3] }] : []
    })
  const history = product ? Object.entries(product.years).filter(([year]) => Number(year) < trade.year).map(([year, routes]) => {
    const annual = aggregateExports({ routes })
    return { year: Number(year), total: annual.reduce((sum, r) => sum + r.value, 0), values: Object.fromEntries(annual.map((r) => [r.iso, r.value])) }
  }) : []
  return {
    basis: 'Exports', title: product?.label ?? set.products[hs], year: trade.year,
    total: rows.reduce((sum, r) => sum + r.value, 0), rows, history,
    unit: 'US$', source: trade.source, url: trade.url, path: product ? undefined : '/goods/' + hs + '/',
  }
}

function physical({ balance }: { balance: [string, string, string] }): Measure {
  const [id, field, basis] = balance
  const system = balances.systems.find((s) => s.id === id)!
  const term = system.terms.find((t) => t.id === field)!
  const { year, values } = balances.countries.WLD[id]
  const rows = Object.entries(balances.countries).flatMap(([iso, sheets]) => {
    const sheet = sheets[id]
    if (!byISO[iso] || sheet?.year !== year || sheet.values[field] == null) return []
    return [{ iso, value: sheet.values[field] }]
  })
  return {
    basis, title: system.name + ' · ' + term.name, year, total: values[field], rows, history: [],
    unit: term.unit ?? system.unit, source: system.source, url: system.url, path: '/balance/' + id + '/?metric=' + field + '&year=' + year,
  }
}

const oil = load<OilData>('oil')
function worldUse({ fuel }: { fuel: keyof OilData['series'][number] }) {
  const year = Math.max(...Object.keys(oil.series).map(Number))
  const value = oil.series[year][fuel]
  return {
    fact: (value / 1000).toFixed(2) + 'M',
    basis: 'World use · barrels/day',
    period: String(year),
    scope: `Annual average consumption across all sources. EIA reports this series in ${oil.unit} and marks it “${oil.status}”.`,
    reference: ['U.S. EIA · Annual petroleum CSV · ' + oil.source.release, oil.source.url] as const,
    site: false,
  }
}

export function chainData({ slug }: { slug: string }) {
  const { nodes, title, note, edges } = diagram({ slug })
  const sites = companies.filter((r) => r.chain === slug).map(({ stage, company, facility, url, iso, gas, kind }) =>
    ({ stage, company, facility, url, iso, gas, kind }))
  const pathway = examples[slug]
  const example = pathway && {
    ...pathway,
    parts: pathway.parts.map((part) => ({ ...part, reference: sources[part.source] })),
  }
  const places = new Set([...Object.keys(byISO), ...Object.keys(trade.names)])
  const steps = nodes.map((node) => {
    const measure = node.hs ? exportsFor({ hs: node.hs }) : node.balance ? physical({ balance: node.balance }) : undefined
    measure?.rows.sort((a, b) => b.value - a.value || a.iso.localeCompare(b.iso, 'en'))
    for (const row of measure?.rows ?? []) {
      places.add(row.iso)
      if (row.buyer) places.add(row.buyer)
    }
    return { ...node, measure, context: node.fuel ? worldUse({ fuel: node.fuel }) : node.context }
  })
  const locations = Object.fromEntries([...places].map((iso) => [iso, { name: byISO[iso]?.name ?? tradeName(iso), url: byISO[iso]?.url }]))
  return { slug, title, note, edges, steps, locations, sites, example }
}
export type ChainData = ReturnType<typeof chainData>
export type Step = ChainData['steps'][number]
