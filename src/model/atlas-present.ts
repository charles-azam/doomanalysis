import { firstYear, lastYear, type Economy, type Series, type Trade } from '../data/atlas/metrics.ts'

export const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => i + firstYear)
// Keep the published download intact. Withhold from charts and ranks only readings that the
// measure itself rules out, whatever the country, and accept corrected values in future releases.
const accounts = /^(NV\.(AGR\.TOTL|IND\.MANF|SRV\.TOTL)|NE\.(GDI\.TOTL|EXP\.GNFS|IMP\.GNFS))\.(ZS|CD)$/
const energyUse = ['EG.USE.ELEC.KH.PC', 'EG.USE.PCAP.KG.OE', 'EG.USE.COMM.FO.ZS']
const beyondWhole = (value: number) => value > 100.01
const isZero = (value: number) => value === 0
export function impossible(code: string): ((value: number) => boolean) | undefined {
  // A share of goods trade, or of GDP spent on research, above the whole.
  if (code === 'GB.XPD.RSDV.GD.ZS' || /^T[XM]\.VAL\.\w+\.ZS\.UN$/.test(code)) return beyondWhole
  // Zeros standing for missing national accounts and energy balances.
  if (accounts.test(code) || energyUse.includes(code)) return isZero
}
export function displaySeries(series: Record<string, Series>) {
  const kept = { ...series }
  for (const [code, values] of Object.entries(series)) {
    const rule = impossible(code)
    if (rule && values.some((v) => v != null && rule(v))) kept[code] = values.map((v) => (v != null && rule(v) ? null : v))
  }
  return kept
}
export function displayEconomy(row: Economy): Economy {
  return { ...row, series: displaySeries(row.series) }
}
export function ranked({
  rows,
  code,
  year,
  start = firstYear,
}: {
  rows: Economy[]
  code: string
  year: number
  start?: number
}) {
  return rows
    .flatMap((row) => {
      const value = row.series[code]?.[year - start]
      return value == null ? [] : [{ ...row, value }]
    })
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'en'))
}
// Compare like years. Avoid using a very sparse new release by default.
export function referenceYear({ rows, code }: { rows: Economy[]; code: string }) {
  const counts = years.map((_, i) => rows.filter((r) => r.series[code]?.[i] != null).length)
  return years[counts.findLastIndex((n) => n >= 0.8 * Math.max(...counts))]
}
export function latest({ series }: { series?: Series }) {
  const i = series?.findLastIndex((v) => v != null) ?? -1
  return i < 0 ? null : { year: firstYear + i, value: series![i]! }
}
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
const regular = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
export function amount({
  value,
  unit = '',
  full = false,
}: {
  value: number | null | undefined
  unit?: string
  full?: boolean
}) {
  if (value == null) return '—'
  const absolute = Math.abs(value)
  const n =
    absolute >= 100000 && !full
      ? compact.format(absolute)
      : absolute > 0 && absolute < 0.01
        ? absolute.toPrecision(2)
        : regular.format(absolute)
  return (value < 0 ? '−' : '') + (unit === 'USD' ? '$' : '') + n + (unit.startsWith('%') ? '%' : '')
}
// `amount` already prints the sign of a percentage or a dollar figure. Every other unit follows the number.
export function unitAfter({ unit }: { unit: string }) {
  return unit.startsWith('%') || unit === 'USD' ? '' : ' ' + unit
}
export function partners({
  trade,
  sort,
}: {
  trade: Pick<Trade, 'exports' | 'imports'>
  sort: 'exports' | 'imports' | 'total'
}) {
  return [...new Set([...Object.keys(trade.exports), ...Object.keys(trade.imports)])]
    .filter((id) => id !== 'G001')
    .map((id) => {
      const x = trade.exports[id],
        m = trade.imports[id]
      return { id, exports: x, imports: m, total: (x ?? 0) + (m ?? 0) }
    })
    .sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1))
}
export function matchName({ row, text }: { row: Economy; text: string }) {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
  const aliases: Record<string, string> = {
    GBR: 'UK Britain',
    USA: 'America',
    ARE: 'UAE',
    TUR: 'Türkiye',
    CIV: 'Ivory Coast',
    COD: 'Democratic Republic of the Congo',
  }
  const term = norm(text.trim())
  return (
    norm(row.name + ' ' + (aliases[row.id] ?? '')).includes(term) ||
    row.id.toLowerCase().startsWith(term) ||
    row.iso2.toLowerCase() === term
  )
}

// A country on the map is a highlight. A country link opens its profile by default.
export function atlasDestination({ url, places }: { url: URL; places: ReadonlyMap<string, Economy> }) {
  const country = url.searchParams.get('country') ?? ''
  const id = places.has(country) ? country : ''
  return { id, map: !id || url.searchParams.get('view') === 'map' || url.hash === '#atlas' }
}

export function atlasLink({ url, id, map }: { url: URL; id: string; map: boolean }) {
  const next = new URL(url)
  next.hash = ''
  if (id) next.searchParams.set('country', id)
  else next.searchParams.delete('country')
  if (map && id) next.searchParams.set('view', 'map')
  else next.searchParams.delete('view')
  return next
}
