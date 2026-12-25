import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import iso from 'i18n-iso-countries'
import { places } from './energy.ts'
import {
  firstFlag,
  metricYear,
  isTransportSector,
  sectors,
  series,
  sources,
  worldTotals,
  type Dataset,
  type Sector,
} from '../../model/sector.ts'
export const { history, trade } = JSON.parse(
  gunzipSync(readFileSync('src/data/atlas/sectors.json.gz')).toString(),
) as Dataset
const flags: NonNullable<Dataset['flags']> = {}
for (const path of ['materials', 'processes', 'generation', 'transport', 'medicine']) {
  const materials = JSON.parse(gunzipSync(readFileSync('src/data/atlas/' + path + '.json.gz')).toString()) as Dataset
  for (const [id, annual] of Object.entries(materials.history)) {
    const country = (history[id] ??= {})
    for (const [year, row] of Object.entries(annual)) Object.assign((country[+year] ??= {}), row)
  }
  for (const [id, book] of Object.entries(materials.trade)) Object.assign((trade[id] ??= {}), book)
  for (const [id, marks] of Object.entries(materials.flags ?? {})) Object.assign((flags[id] ??= {}), marks)
}
/** The value was filled in by FAO. No country reported it. */
export const imputed = ({ id, key, year }: { id: string; key: string; year: number }) =>
  flags[id]?.[key]?.[year - firstFlag] === 'I'
for (const years of Object.values(history))
  for (const r of Object.values(years))
    for (const k of ['solar', 'wind']) {
      if (r[k] != null && r.power > 0) r[k + 'Share'] = (100 * r[k]) / r.power
    }
const known = new Set(places.map((p) => p.id))
export const other = Object.fromEntries(
  Object.keys(trade)
    .filter((id) => id !== 'WLD' && !known.has(id))
    .map((id) => [id, id === 'S19' ? 'Other Asia, nes' : (iso.getName(id, 'en', { select: 'alias' }) ?? id)]),
)
export function snapshot(slug: Sector) {
  const { metrics } = sectors[slug]
  const selected = (id: string) =>
    Object.fromEntries(
      metrics.flatMap((k) => {
        const v = history[id]?.[metricYear(k)]?.[k]
        return v == null ? [] : [[k, v]]
      }),
    )
  const countries = places.map(({ id, name, point, numeric }) => ({
    id,
    name,
    point,
    numeric,
    current: selected(id),
    imputed: metrics.filter((key) => imputed({ id, key, year: metricYear(key) })),
  }))
  if (
    isTransportSector(slug) ||
    [
      'semiconductors',
      'medicine',
      'plastics',
      'copper',
      'aluminium',
      'cement',
      'solar',
      'wind',
      'batteries',
      'nuclear',
    ].includes(slug)
  )
    for (const [id, name] of Object.entries(other))
      countries.push({ id, name, point: undefined, numeric: '', current: selected(id), imputed: [] })
  return countries
}
export const directory = (Object.keys(sectors) as Sector[]).map((slug) => {
  const entry = sectors[slug],
    m = entry.metrics[0],
    [title, , , provider] = series[m]
  const ranked = snapshot(slug)
    .filter((p) => p.current[m] != null)
    .sort((a, b) => b.current[m] - a.current[m])
  const top = ranked[0]
  // A country's share stays within one source.
  const total = worldTotals[m]
    ? ranked.reduce((sum, p) => sum + p.current[m], 0)
    : history.WLD[metricYear(m)][m]
  return {
    ...entry,
    slug,
    title: slug === 'semiconductors' ? 'IC exports' : slug === 'fertilizers' ? 'Nitrogen output' : title,
    source: sources[provider],
    leader: top.name,
    year: metricYear(m),
    share: (100 * top.current[m]) / total,
  }
})
