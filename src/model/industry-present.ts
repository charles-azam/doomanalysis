import { sectors } from '../data/atlas/industries.ts'
import { firstYear, metrics, sourceFor, type Economy } from '../data/atlas/metrics.ts'
import observations from '../data/atlas/observations.json' with { type: 'json' }
import tables from '../data/world/tables.json' with { type: 'json' }
import { ranked, referenceYear } from './atlas-present.ts'
import type { WorldTable } from './tables.ts'

const economies = observations.rows as unknown as Economy[]
const country = new Map(economies.map((r) => [r.id, r]))

type Entry = { name: string; id?: string; value: number; share?: number }
export type Measure = {
  title: string
  code: string
  period: string
  unit: string
  source: string
  publisher: string
  total?: number
  company?: boolean
  entries: Entry[]
  places: { id: string; point?: [number, number]; numeric: string; name: string; value: number }[]
}
function measure({ title, code, period }: { title: string; code: string; period?: string }): Measure {
  const table = (tables.tables as unknown as WorldTable[]).find((t) => t.spec.id === code)
  const company = ['compute-foundries', 'compute-dram', 'compute-hbm'].includes(code)
  let unit: string, source: string, publisher: string, total: number | undefined, entries: Entry[]
  if (table) {
    publisher = 'Wikipedia'
    source = 'https://en.wikipedia.org/w/index.php?oldid=' + table.spec.source.revision
    total = table.total
    unit = table.spec.unit
    const scale = unit.startsWith('thousand ') ? 1e3 : unit.startsWith('million ') && !company ? 1e6 : 1
    if (scale !== 1)
      unit = unit
        .replace(/^(thousand|million) /, '')
        .replace('cubic metres', 'm³')
        .replace('m3', 'm³')
    total *= scale
    entries = table.rows.map((row) => {
      const id = row.iso3 === 'XKK' ? 'XKX' : (row.iso3 ?? undefined)
      return {
        id,
        name: (!company && id && country.get(id)?.name) || row.name,
        value: row.value * scale,
        share: row.share * 100,
      }
    })
  } else {
    publisher = 'World Bank'
    const change = code === 'forest-change'
    const key = change ? 'AG.LND.FRST.K2' : code
    source = sourceFor({ code: key })
    const meta = metrics.find(([id]) => id === key)
    if (!meta) throw Error('Missing indicator ' + key)
    unit = meta[2]
    const year = period ? Number(period) : referenceYear({ rows: economies, code: key })
    period = change ? firstYear + '–' + year : String(year)
    if (['AG.PRD.CREL.MT', 'IS.SHP.GOOD.TU', 'IS.AIR.PSGR'].includes(code))
      total = (observations.world as Record<string, (number | null)[]>)[code]?.[year - firstYear] ?? undefined
    entries = ranked({ rows: economies, code: key, year }).flatMap(({ id, name, value, series }) => {
      const start = series[key][0]
      if (change && start == null) return []
      return [{ id, name, value: change ? value - start! : value, share: total ? (100 * value) / total : undefined }]
    })
  }
  entries.sort((a, b) => b.value - a.value)
  const origins = new Map<string, number>()
  for (const entry of entries) {
    if (!entry.id || !country.has(entry.id)) continue
    origins.set(entry.id, (origins.get(entry.id) ?? 0) + (company ? entry.share! : entry.value))
  }
  const places = [...origins]
    .map(([id, value]) => {
      const { numeric, name, point } = country.get(id)!
      return { id, value, numeric, name, point }
    })
    .sort((a, b) => b.value - a.value)
  if (!period || !entries.length || !places.length) throw Error('Incomplete ranking ' + code)
  return { title, code, period, unit, source, publisher, total, company, entries, places }
}
export const industries = sectors.map((sector) => ({
  ...sector,
  measures: sector.measures.map(([title, code, period]) => measure({ title, code, period })),
}))
